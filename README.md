# DSH Sidebar

A VS Code extension that embeds the DSH Web UI inside the right-hand
**Secondary Sidebar** (the same area used by Copilot Chat). The webview is
constrained to a narrow canvas so the existing responsive DSH frontend
renders in its compact layout.

## What it does

- Contributes a `DSH Sidebar` view container to the **Secondary Sidebar**
  on VS Code 1.106+, with an automatic Activity Bar fallback for older
  versions.
- On load, the extension pings `dshSidebar.url` from the Node side:
  - If the DSH web server is reachable, the webview renders a narrow-width
    iframe loading the real DSH Web UI. The DSH frontend already adapts to
    narrow viewports.
  - If the server is not reachable, the webview renders a static
    sidebar-format shell (header / chat / composer / pills) so the layout
    can be reviewed without a running server.
- View title actions: reload and open in browser.

## Run

```bash
npm install -g @vscode/vsce   # only needed to package
vsce package                   # produces dsh-sidebar-0.0.1.vsix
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

## Layout approach

The sidebar viewport itself is already narrow, so the extension:

1. Centers a `max-width` canvas in the webview.
2. Fills it with a 100% height iframe pointing at DSH Web.
3. Lets DSH Web's own responsive CSS switch into the compact layout.

No fork of the DSH frontend is required; a production version can reuse
this shell and add authentication, theme bridging, and keyboard shortcuts
on top.
