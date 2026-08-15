# DSH Sidebar

A VS Code extension that embeds the DSH Web UI inside the right-hand
**Secondary Sidebar** (the same area used by Copilot Chat). The webview is
constrained to a narrow canvas so the existing responsive DSH frontend
renders in its compact layout.

## What it does

- Contributes a `DSH Sidebar` view container to the **Secondary Sidebar**
  (VS Code 1.106+). It does not appear in the left Activity Bar.
- On load, the extension pings `dshSidebar.url` from the Node side:
  - If the DSH web server is reachable, the webview renders a narrow-width
    iframe loading the real DSH Web UI.
  - If the server is not reachable, the webview renders a static
    sidebar-format shell (header / chat / composer / pills) so the layout
    can be reviewed without a running server.
- View title actions: reload and open in browser.

## Run

```bash
npm install -g @vscode/vsce   # only needed to package
vsce package                   # produces dsh-sidebar-0.0.2.vsix
```

Install the resulting `.vsix` in VS Code, then open the Secondary Side Bar
(`Ctrl+Alt+B` on Windows/Linux, `Cmd+Ctrl+B` on macOS) and select the
`DSH Sidebar` tab.

For development, open this folder in VS Code and press `F5`.

## Configuration

- `dshSidebar.url`: DSH web server URL, default `http://127.0.0.1:3080`.
- `dshSidebar.maxWidth`: maximum canvas width in px, default `430`.
  Sidebars narrower than this fill the width; wider sidebars center the
  canvas with side rails.

## DSH Web narrow-layout patch

The DSH Web toolbar rows (session header actions and the composer row with
add / permission / model buttons) can overlap at sidebar width. A small
patch script adds flex wrapping to those rows in the local DSH frontend:

```bash
python3 scripts/patch-dsh-web-wrap.py
```

Run it once after installing or updating DSH, then refresh the DSH Web view
(or restart `dsh web`).
