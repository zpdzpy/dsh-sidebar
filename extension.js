const vscode = require('vscode');
const http = require('http');
const https = require('https');

const VIEW_IDS = ['dshSidebar.chatView', 'dshSidebar.chatViewSecondary'];
const DEFAULT_URL = 'http://127.0.0.1:3080';

function versionAtLeast(version, major, minor) {
  const parts = version.split('.');
  const vMajor = parseInt(parts[0] || '0', 10);
  const vMinor = parseInt(parts[1] || '0', 10);
  if (vMajor > major) {
    return true;
  }
  if (vMajor < major) {
    return false;
  }
  return vMinor >= minor;
}

function getNonce() {
  let text = '';
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < 32; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}

function ping(url) {
  return new Promise((resolve) => {
    let target;
    try {
      target = new URL(url);
    } catch (err) {
      resolve(false);
      return;
    }
    const lib = target.protocol === 'https:' ? https : http;
    const req = lib.get(target, (res) => {
      res.resume();
      const code = res.statusCode || 0;
      resolve(code > 0 && code < 500);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1500, () => {
      req.destroy();
      resolve(false);
    });
  });
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

class DshSidebarProvider {
  constructor() {
    this.view = undefined;
    this.url = DEFAULT_URL;
    this.mode = 'mock';
  }

  resolveWebviewView(webviewView) {
    this.view = webviewView;
    webviewView.webview.options = {
      enableScripts: true,
      retainContextWhenHidden: true
    };
    webviewView.webview.onDidReceiveMessage((message) => {
      if (message.type === 'reload') {
        this.render();
      }
      if (message.type === 'open-browser') {
        vscode.env.openExternal(vscode.Uri.parse(this.url));
      }
    });
    this.render();
  }

  async render() {
    const config = vscode.workspace.getConfiguration('dshSidebar');
    this.url = config.get('url', DEFAULT_URL);
    const maxWidth = Number(config.get('maxWidth', 430));
    const serverUp = await ping(this.url);
    this.mode = serverUp ? 'iframe' : 'mock';
    if (this.view) {
      this.view.webview.html = this.getHtml(this.view.webview, maxWidth);
    }
  }

  getHtml(webview, maxWidth) {
    const nonce = getNonce();
    const frameSrc = this.url;
    const csp = [
      "default-src 'none'",
      "img-src " + webview.cspSource + " data: https:",
      "style-src 'unsafe-inline'",
      "script-src 'nonce-" + nonce + "'",
      "frame-src " + frameSrc,
      "connect-src " + frameSrc
    ].join('; ');

    const baseCss = [
      'html,body{margin:0;padding:0;height:100%;overflow:hidden;background:var(--vscode-sideBar-background,#1e1e1e);color:var(--vscode-foreground,#cccccc);font-family:var(--vscode-font-family,Segoe UI,sans-serif);font-size:13px}',
      '.canvas{height:100%;width:100%;max-width:' + maxWidth + 'px;margin:0 auto;display:flex;flex-direction:column;overflow:hidden}',
      '.canvas iframe{flex:1;border:0;width:100%;height:100%}'
    ].join('\n');

    if (this.mode === 'iframe') {
      return this.getIframeHtml(webview, nonce, csp, baseCss);
    }
    return this.getMockHtml(webview, nonce, csp, maxWidth);
  }

  getIframeHtml(webview, nonce, csp, baseCss) {
    const urlAttr = escapeHtml(this.url);
    return [
      '<!DOCTYPE html>\n<html lang="en">',
      '<head>',
      '<meta charset="UTF-8">',
      '<meta http-equiv="Content-Security-Policy" content="' + csp + '">',
      '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
      '<style>' + baseCss + '</style>',
      '</head>',
      '<body>',
      '<div class="canvas"><iframe src="' + urlAttr + '" title="DSH Web" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"></iframe></div>',
      '</body>',
      '</html>'
    ].join('\n');
  }

  getMockHtml(webview, nonce, csp, maxWidth) {
    const css = [
      '*{box-sizing:border-box}',
      'html,body{height:100%;margin:0;padding:0;background:var(--vscode-sideBar-background,#1e1e1e);color:var(--vscode-foreground,#d6d6d6);font-family:var(--vscode-font-family,Segoe UI,sans-serif);font-size:13px;overflow:hidden}',
      '.canvas{height:100%;max-width:' + maxWidth + 'px;margin:0 auto;display:flex;flex-direction:column;background:#111827;border-left:1px solid #262c3b;border-right:1px solid #262c3b}',
      '.status{display:flex;align-items:center;gap:6px;padding:6px 12px;background:#0b1220;color:#8b98b8;font-size:11px;flex-shrink:0;border-bottom:1px solid #1e2636}',
      '.dot{width:8px;height:8px;border-radius:50%;background:#f59e0b;display:inline-block}',
      '.header{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid #1e2636;flex-shrink:0}',
      '.menu-btn,.icon-btn{background:#111827;color:#d6d6d6;border:1px solid #2a3348;border-radius:10px;width:34px;height:34px;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:16px}',
      '.title{flex:1;font-size:15px;font-weight:600;color:#f3f4f6}',
      '.sub{font-size:11px;color:#7c8bab;font-weight:400}',
      '.chat{flex:1;overflow-y:auto;padding:14px 12px 8px;display:flex;flex-direction:column;gap:12px}',
      '.msg{max-width:86%;padding:10px 12px;border-radius:14px;line-height:1.5;font-size:13px}',
      '.msg.user{align-self:flex-end;background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#fff;border-bottom-right-radius:4px}',
      '.msg.assistant{align-self:flex-start;background:#1a2332;border:1px solid #283246;border-bottom-left-radius:4px;color:#dbe4f5}',
      '.chips{display:flex;gap:8px;flex-wrap:wrap;align-self:flex-start}',
      '.chip{background:#111827;border:1px solid #2a3348;color:#9fb0d0;border-radius:999px;padding:5px 10px;font-size:11px;display:flex;align-items:center;gap:5px}',
      '.chip.ok{color:#34d399;border-color:#14532d}',
      '.code{display:block;background:#0b1220;border:1px solid #1f2937;border-radius:10px;padding:9px 10px;margin-top:8px;font-family:var(--vscode-editor-font-family,monospace);font-size:12px;color:#cbd5e1;overflow-x:auto}',
      '.composer{flex-shrink:0;padding:10px 12px 14px;border-top:1px solid #1e2636;background:#111827}',
      '.input-row{display:flex;align-items:center;gap:8px}',
      '.input{flex:1;height:40px;border:1px solid #2a3348;border-radius:20px;background:#0b1220;color:#e5e7eb;padding:0 14px;font-size:13px;outline:none}',
      '.input:focus{border-color:#2563eb}',
      '.send{width:40px;height:40px;border-radius:50%;background:#2563eb;color:#fff;border:0;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:16px}',
      '.toolbar{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}',
      '.pill{background:#111827;border:1px solid #2a3348;color:#9fb0d0;border-radius:999px;padding:5px 10px;font-size:11px;cursor:pointer}',
      '.pill.active{background:#1d4ed8;border-color:#1d4ed8;color:#fff}',
      '.actions{display:flex;gap:8px;padding:0 12px 14px;flex-shrink:0}',
      '.reload-btn{flex:1;background:#1f2937;border:1px solid #2a3348;color:#d6d6d6;border-radius:12px;padding:9px 0;font-size:12px;cursor:pointer}'
    ].join('\n');

    const js = [
      '(function(){',
      '  var form = document.getElementById("composer");',
      '  var input = document.getElementById("input");',
      '  var chat = document.getElementById("chat");',
      '  var reload = document.getElementById("reload");',
      '  var browser = document.getElementById("browser");',
      '  if (reload) { reload.addEventListener("click", function(){ vscode.postMessage({type:"reload"}); }); }',
      '  if (browser) { browser.addEventListener("click", function(){ vscode.postMessage({type:"open-browser"}); }); }',
      '  if (form) {',
      '    form.addEventListener("submit", function(e){',
      '      e.preventDefault();',
      '      var text = input.value;',
      '      if (text === "") { return; }',
      '      var div = document.createElement("div");',
      '      div.className = "msg user";',
      '      div.textContent = text;',
      '      chat.appendChild(div);',
      '      input.value = "";',
      '      chat.scrollTop = chat.scrollHeight;',
      '    });',
      '  }',
      '})();'
    ].join('\n');

    return [
      '<!DOCTYPE html>\n<html lang="en">',
      '<head>',
      '<meta charset="UTF-8">',
      '<meta http-equiv="Content-Security-Policy" content="' + csp + '">',
      '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
      '<style>' + css + '</style>',
      '</head>',
      '<body>',
      '<div class="canvas">',
      '<div class="status"><span class="dot"></span><span>DSH server unreachable - static sidebar shell (demo)</span></div>',
      '<div class="header">',
      '<button class="menu-btn" type="button">&#9776;</button>',
      '<div class="title">DeepSeek Harness<span class="sub"> / sidebar</span></div>',
      '<button class="icon-btn" id="browser" type="button" title="Open in browser">&#8599;</button>',
      '</div>',
      '<div class="chat" id="chat">',
      '<div class="msg user">Build a VS Code sidebar demo that follows the DSH compact layout.</div>',
      '<div class="msg assistant">',
      'This is a static sidebar-format shell for the demo. When the DSH server at ' + escapeHtml(this.url) + ' is reachable the same viewport automatically loads the real DSH Web UI inside this narrow canvas.',
      '<div class="code">npm run package<br>F5 in VS Code<br>View: DSH Sidebar</div>',
      '</div>',
      '<div class="chips">',
      '<span class="chip ok">&#10003; narrow width 390px</span>',
      '<span class="chip">model: deepseek-chat</span>',
      '<span class="chip">plan mode: off</span>',
      '</div>',
      '<div class="msg assistant">',
      'The real DSH Web is responsive: at this narrow width it already renders the compact layout. The demo just constrains the canvas to a narrow width and lets the DSH frontend do the rest.',
      '</div>',
      '</div>',
      '<div class="composer">',
      '<form id="composer" class="input-row">',
      '<button class="icon-btn" type="button" title="Slash commands">/</button>',
      '<input id="input" class="input" type="text" placeholder="Message DSH..." autocomplete="off">',
      '<button class="send" type="submit" title="Send">&#10148;</button>',
      '</form>',
      '<div class="toolbar">',
      '<span class="pill active">thinking: high</span>',
      '<span class="pill">permission: read-only</span>',
      '<span class="pill">goal</span>',
      '</div>',
      '</div>',
      '<div class="actions">',
      '<button class="reload-btn" id="reload" type="button">Retry connection</button>',
      '</div>',
      '</div>',
      '<script nonce="' + nonce + '">' + js + '</script>',
      '</body>',
      '</html>'
    ].join('\n');
  }
}

function activate(context) {
  const supportsSecondarySidebar = versionAtLeast(vscode.version, 1, 106);
  vscode.commands.executeCommand('setContext', 'dshSidebar.supportsSecondarySidebar', supportsSecondarySidebar);

  const provider = new DshSidebarProvider();

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(VIEW_IDS[0], provider, { webviewOptions: { retainContextWhenHidden: true } }),
    vscode.window.registerWebviewViewProvider(VIEW_IDS[1], provider, { webviewOptions: { retainContextWhenHidden: true } }),
    vscode.commands.registerCommand('dshSidebar.reload', () => provider.render()),
    vscode.commands.registerCommand('dshSidebar.openSidebar', async () => {
      await vscode.commands.executeCommand('workbench.view.extension.dsh-sidebar-secondary');
    }),
    vscode.commands.registerCommand('dshSidebar.openInBrowser', () => {
      vscode.env.openExternal(vscode.Uri.parse(provider.url));
    })
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
