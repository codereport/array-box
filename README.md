# <p align="center">⬢ ArrayBox</p>

<p align="center">
    <a href="https://github.com/codereport/array-box/issues" alt="contributions welcome">
        <img src="https://img.shields.io/badge/contributions-welcome-brightgreen.svg?style=flat" /></a>
    <a href="https://lbesson.mit-license.org/" alt="MIT license">
        <img src="https://img.shields.io/badge/License-MIT-blue.svg" /></a>        
    <a href="https://github.com/codereport?tab=followers" alt="GitHub followers">
        <img src="https://img.shields.io/github/followers/codereport.svg?style=social&label=Follow" /></a>
    <a href="https://GitHub.com/codereport/array-box/stargazers/" alt="GitHub stars">
        <img src="https://img.shields.io/github/stars/codereport/array-box.svg?style=social&label=Star" /></a>
    <a href="https://twitter.com/code_report" alt="Twitter">
        <img src="https://img.shields.io/twitter/follow/code_report.svg?style=social&label=@code_report" /></a>
</p>

<img width="2560" height="1440" alt="image" src="https://github.com/user-attachments/assets/9ecdee78-7cf6-4458-841f-f9f347043d02" />

A code editor and runner for array programming languages: **BQN**, **APL**, **J**, **Uiua**, **Kap**, and **TinyAPL**.

## Features

- Syntax highlighting for BQN, APL, J, Uiua, Kap, and TinyAPL
- Keyboard mappings for typing special characters (BQN: `\` prefix, APL/Kap/TinyAPL: `` ` `` prefix)
- Visual keyboard overlay with glyph documentation
- Primitive search combo box with fuzzy matching
- Code formatting and comment toggling
- Input history navigation
- Permalinks for sharing code snippets
- Copy code as vertical image to clipboard
- Inline documentation tooltips for glyphs
- Interactive function trees for TinyAPL trains and derived functions, including
  named function results, with syntax colors, hover explanations, and image export.
  Branches tighten into unused space in normal and Advent of Code modes.
- Primitive translation when switching languages
- Dark theme (Dracula-style palette)
- Advent of Code mode with separate example/full inputs, text-file import,
  expected-answer checks, and saved work per puzzle and language

### Advent of Code mode

Run `npm run serve:local` and open
[the local AoC workspace](http://localhost:8000/?aoc=1&lang=bqn).
Use **Ctrl+Shift+A** to enter or leave the workspace. Select a year, day,
and part, then paste data into **Example input** or **Full input**, or import a
text file. Both parts share the same solution code. Use the **P1 / P2** buttons
or **Ctrl+Left / Ctrl+Right** to select a part, and enter each part's optional
expected example answer in its own field at the top.
Click **Run example** or **Run full input**. `Enter` in the solution editor also evaluates
the selected dataset; `Ctrl+Enter` runs from the data panel.
Once inputs are ready, **Minimize** keeps the puzzle summary, part buttons, both
expected-answer fields, input tabs, Run button, and result status visible.
**Edit inputs** expands the panel again. The minimized view is remembered in
this browser.

Train trees get blinking white, red, and green Christmas lights and swooping gold
tinsel garlands in Advent of Code mode. Lights stay lit without blinking when
reduced motion is enabled.
A faint, symmetric evergreen silhouette aligns its tip and trunk with the top
train-tree glyph and uses matching branch points throughout.
The background may extend past the output area without moving or resizing the diagram.
Evaluating a train tree leaves the previous answer-check status in place.

Solutions receive `input` (the original text) and `lines` (a vector of strings;
boxed in APL, J, Kap, and Uiua). Uiua uses `Input` and `Lines`. Whitespace and
interior blank lines are preserved. `lines` normalizes line endings and removes
one final line terminator, while `input` retains the original text. **Use starter**
inserts a solution that counts lines.

Inputs, expected answers, and solutions are saved in this browser per puzzle,
with separate expected answers for each part. Both parts share a solution, saved
separately by language. **Ctrl+L** shares the solution, language, AoC mode, year,
day, part, and selected background. Inputs, expected answers, and AoC results
stay out of the link. Shared AoC work opens with the panel minimized, separately
from your saved puzzles; changes to it stay in that tab. No AoC account connection
is needed.

The local preview serves TinyAPL's pinned WASI dependency from `node_modules`,
so run `npm install` first if dependencies are missing. All six interpreters
run in the browser. Run `npm run setup:apl` once to prepare Dyalog's files.
The preview overrides backend configuration for optional services to use
localhost, without changing `config.js`.
Set `PORT` to choose a different preview port.

### Keyboard Shortcuts

#### Box Mode

| Shortcut             | Action                           |
| -------------------- | -------------------------------- |
| `Enter`              | Evaluate code                    |
| `Shift+Enter`        | Insert newline                   |
| `Ctrl+Shift+Enter`   | TinyAPL evaluation tree (selection or all code) |
| `Ctrl+Shift+E`       | Expand all in the visible evaluation tree |
| `Ctrl+Shift+R`       | Reset the visible evaluation tree |
| `Ctrl+Shift+A`       | Toggle Advent of Code mode       |
| `Ctrl+Left/Right`    | Select AoC part 1 / part 2        |
| `Ctrl+Up/Down`       | Switch language                  |
| `Ctrl+K`             | Toggle keyboard overlay          |
| `Ctrl+H`             | Toggle help screen               |
| `Ctrl+B`             | Show fonts                       |
| `Ctrl+Space`         | Open primitive search            |
| `Ctrl+L`             | Create permalink (copy URL)      |
| `Ctrl+I`             | Copy vertical image to clipboard |
| `Ctrl+F`             | Format code (no evaluation)      |
| `Ctrl+/`             | Toggle comment                   |
| `Ctrl+X`             | Cut selection or current line    |
| `Ctrl+Shift+Up/Down` | Add cursor above/below           |
| `Ctrl+Shift+Left/Right` | Select words at every cursor  |
| Tap `Shift` with text selected | Edit every exact match |
| `Escape`             | Return to one cursor             |
| `Alt+Up/Down`        | Cycle through input history      |
| `F1`                 | Show docs for glyph at cursor    |

Permalinks remember the selected background in both Box and Advent of Code modes.

With multiple cursors, typing, glyph prefixes, deletion, and pasting edit every
selection. Arrow keys move every cursor; hold `Shift` to select or `Ctrl` to move
by word. `Ctrl+Z` undoes a multi-cursor edit and `Ctrl+Shift+Z` or `Ctrl+Y` redoes it.

Select text, then tap and release `Shift` to select every exact, case-sensitive
occurrence in the editor. The selections switch from white text on red to red
text on white. Typing, `Backspace`, `Delete`, and `Ctrl+V` edit all matches, and
continued typing stays linked at every location. Press `Escape` or click in the
editor to return to normal editing. Shift shortcuts still work normally.

#### Keyboard Mode

| Shortcut    | Action              |
| ----------- | ------------------- |
| `S` or type | Search primitives   |
| `Up/Down`   | Navigate keys       |
| `Shift`     | Cycle through docs  |
| `F1`        | Open full docs link |

## Running the Demo

```bash
npm install
npm run setup:apl
npm run serve:local
```

Open the printed localhost address. APL starts on its first evaluation; no
local Dyalog installation, APL server, or tunnel is needed. The optional
server manager (`node servers/server-manager.cjs`) provides the dashboard,
short permalinks, and the legacy hosted APL runner.

### Browser Dyalog APL

APL uses Dyalog 21.0 running in a Linux WebAssembly environment supplied by
[unkernel](https://github.com/pithings/unkernel), adapted from
[ride-dyalog](https://github.com/abrudz/ride-dyalog). ArrayBox keeps its own
editor. A saved VM snapshot starts the interpreter in a few seconds on a
typical desktop; if restoring fails, it boots from scratch, which takes longer.
The first evaluation downloads roughly 19 MiB; additional disk blocks are
fetched from the static host on demand. Code and AoC inputs stay in the tab.
Guest networking is disabled.

Use a browser with WebAssembly JSPI (Chrome/Edge 137+, Firefox 153+, or Safari
27+). Cross-origin isolation is required: the local preview sends COOP/COEP
headers, and static hosts such as GitHub Pages use `coi-serviceworker.js`,
which reloads the first visit once before the editor starts. Serve the site
over HTTPS or localhost; opening `index.html` as a file does not work.

Each evaluation uses a fresh namespace. Multiline dfns, function trees, and
AoC's `input` and `lines` bindings work locally. Interactive input (`⎕`, `⍞`),
debugger/editor windows, and desktop GUI features are not supported. An
evaluation that exceeds ten seconds stops its VM; the next run starts a new one.
Files in the VM are temporary and are discarded when the page is reloaded.

With Node.js 24 or newer, `npm run setup:apl` downloads about 166 MiB of guest disks and the snapshot
to the ignored `wasm/apl/` directory and copies the pinned SDK from
`node_modules`. Downloads are checked against `scripts/apl-runtime-lock.json`.
The disk images and snapshot must be updated together. The pinned prebuilt
images currently come from ride-dyalog's published site; if it replaces them,
updating the lock file requires verifying a matching set again.

Run `npm run build:site` to stage the deployable site in `dist/`. Publish the
entire directory, including `wasm/apl/`, its third-party licences, and
`.nojekyll` (the SDK uses paths beginning with `_`). The host must support HTTP
Range requests with stable ETags, as GitHub Pages does. Generated files are
not committed. `npm run test:apl` runs real Chromium VM checks, including
static hosting without isolation headers, error recovery, and timeouts.

To use the previous APL backend, set `ArrayBoxConfig.APL_RUNTIME = 'server'`
in `config.local.js` (or change `config.js` for a deployment), then start
`node servers/apl-server.cjs 8081 --no-sandbox`. That path requires a local
[Dyalog 21.0 Unicode installation](https://www.dyalog.com/download-zone.htm?p=download).
On Linux, ArrayBox checks `dyalog` on `PATH`, then
`/opt/mdyalog/21.0/64/unicode/mapl`, with older and `~/dyalog/mapl`
installations as fallbacks.

### Optional backend services

Run `npm run serve:public` to start the backend, API gateway, and a Cloudflare
quick tunnel. It reuses healthy backend servers and the API gateway, refuses to
start while a Cloudflare tunnel process is running, and stops only the processes
it starts when it exits. Stop the existing backend before relaunching to load
backend code changes. By default it updates, commits, and pushes `config.js`;
use `-- --no-deploy` to skip deployment or `-- --check` for read-only checks.
Checks work even with unpublished commits or edits to `config.js`. If a previous
deployment left only generated tunnel URL commits unpublished, the next launch
creates a fresh URL and retries the push. Other unpublished changes must be
synchronized with the upstream branch before automatic deployment.

The dashboard checks availability every 15 seconds. **APL** describes the
optional backend runner and turns green only when
both the local APL server and the published website's APL health route respond
successfully, so a disconnected tunnel turns it red even if Dyalog is running.
**Site** also checks that `arraybox.dev/config.js` matches the local `config.js`
and that the public metrics route is healthy. **Live** describes the dashboard's
statistics connection. Hover over a server indicator for the specific failure;
a timed-out dashboard health request marks availability as unconfirmed. For a
different public deployment, set `ARRAYBOX_PUBLIC_CONFIG_URL` before starting the
server manager.

**Note:** 
- **BQN**, **Uiua**, **J**, **Kap**, and **TinyAPL** run entirely in the browser (no server required)
  - BQN uses [CBQN](https://github.com/dzaima/CBQN) compiled to WASM for client-side execution
  - J uses WASM for client-side execution
  - Kap uses Kotlin/JS for client-side execution
  - TinyAPL and Uiua use WASM for client-side execution
- **APL** runs Dyalog in the browser via unkernel by default; the local/hosted
  server is available with `APL_RUNTIME: 'server'`.

## Docker Sandbox Mode (Recommended for Shared Use)

For the optional hosted APL runner, you can run the APL server in a Docker container
with strict isolation. The container mounts the host's Dyalog installation;
it does not download an interpreter. Restart the backend after upgrading
Dyalog so its warm containers use the new installation.

```bash
# Build the APL sandbox image (one-time setup)
cd docker && ./build.sh

# Run with sandbox mode enabled
node servers/server-manager.cjs --sandbox
```

**Sandbox security features:**
- Read-only filesystem
- No network access
- CPU and memory limits
- Unprivileged user
- 10-second execution timeout
- Process limits
- Application-level sandboxing via Safe3.dyalog (token whitelisting)

## Using as a Library

ArrayBox can be used as a reusable library in your own projects.

### Installation

```bash
# Via npm (when published)
npm install array-box (it isn't published yet)

# Or as a git submodule
git submodule add https://github.com/codereport/array-box
```

### ES Module Usage

```javascript
// Keyboard mappings
import { createKeyboardHandler, bqnKeymap, aplKeymap, kapKeymap, tinyaplKeymap } from 'array-box/keymap';

// Syntax highlighting
import { syntaxRules, highlightCode } from 'array-box/syntax';

// Visual keyboard overlay
import { ArrayKeyboard } from 'array-box/keyboard';

// Theme CSS (import in your CSS or HTML)
import 'array-box/theme.css';
```

### Example: Add BQN keyboard support to an input

```javascript
import { createKeyboardHandler } from 'array-box/keymap';

const input = document.getElementById('myInput');
const cleanup = createKeyboardHandler(input, 'bqn');

// Later, to remove the handler:
cleanup();
```

### Example: Syntax highlighting

```javascript
import { highlightCode } from 'array-box/syntax';

const code = '+´⥊5‿5';
const html = highlightCode(code, 'bqn');
element.innerHTML = html;
```

### Available Exports

**`array-box/keymap`**
- `bqnKeymap` - BQN character mappings
- `aplKeymap` - APL character mappings
- `kapKeymap` - Kap character mappings
- `tinyaplKeymap` - TinyAPL character mappings
- `createKeyboardHandler(element, language)` - Attach keyboard handler
- `getKeymapInfo(language)` - Get keymap metadata
- `insertText(element, text)` - Insert text at cursor

**`array-box/syntax`**
- `syntaxRules` - Token classifications for each language
- `highlightCode(text, language)` - Returns HTML with syntax spans
- `escapeHtml(text)` - Escape HTML special characters
- `getSyntaxClass(token)` - Get CSS class for a syntax token

**`array-box/keyboard`**
- `ArrayKeyboard` - Visual keyboard overlay component
- `bqnGlyphNames`, `aplGlyphNames`, `jGlyphNames`, `uiuaGlyphNames`, `kapGlyphNames`, `tinyaplGlyphNames` - Glyph name mappings
- `bqnGlyphDocs`, `aplGlyphDocs`, `jGlyphDocs`, `uiuaGlyphDocs`, `kapGlyphDocs`, `tinyaplGlyphDocs` - Glyph documentation

**`array-box/bqn-docs`**, **`array-box/uiua-docs`**, **`array-box/j-docs`**
- Glyph documentation and hover content for each language

**`array-box/theme.css`**
- CSS variables for the dark theme
- Syntax highlighting classes (`.syntax-function`, `.syntax-monadic`, etc.)
- Font-face declarations for array language fonts

## Keeping primitives and hover docs current

Run `npm run sync:primitives` to refresh Uiua, TinyAPL, and BQN hover docs, add newly
documented glyphs to keyboard search, and compare Kap's reference page with the
local docs. It also syncs Uiua's bundled font and TinyAPL's keyboard layout.
Then run `python3 scripts/check-missing-primitives.py` to check the
local keyboard, syntax, name, and hover-doc tables. The sync needs internet
access and Node 22. Its sources are [Uiua's primitive JSON](https://github.com/uiua-lang/uiua/blob/main/site/primitives.json),
[TinyAPL's beta MDX pages](https://github.com/RubenVerg/TinyAPL/tree/beta/docs/pages),
[BQN's help index](https://mlochbaum.github.io/BQN/help/), and
[Kap's reference source](https://codeberg.org/loke/array/src/branch/master/docs/reference.asciidoc).

The [scheduled workflow](.github/workflows/sync-upstream-primitives.yml) runs
daily and opens or updates a review PR when tracked files change. It uses the
same `PAT_REPO` secret as the language update workflows. Uiua's structured
classes support automatic search and syntax categories. TinyAPL's MDX pages
support automatic hover docs and search labels, and its keyboard table updates
input mappings. New TinyAPL syntax categories still need review. Kap's reference
has no structured primitive feed: the sync adds simple entries for new
single-glyph headings, links hover text to the reference source, and flags text
changes through a reference fingerprint. Review Kap's hand-written
descriptions when that fingerprint changes.

Uiua `main` and TinyAPL `beta` may be newer than the bundled runtimes, so
review generated PRs against the runtime version before merging.

BQN help pages have HTML parsing, so review generated doc changes. The J wiki
currently returns HTTP 403 to its scraper (`npm run scrape:j`), so J docs need
manual review until a machine-readable or accessible source is available.
Dyalog APL docs are hand-written here and have no automated upstream sync.
Runtime version updates are handled by the separate language update workflow.

## Project Structure

```
array-box/
├── src/
│   ├── keymap.js              # ES module - keyboard mappings
│   ├── syntax.js              # ES module - syntax highlighting
│   ├── keyboard.js            # ES module - visual keyboard overlay
│   ├── editor-features.js     # Code formatting, comments, history
│   ├── primitive-translate.js # Cross-language primitive translation
│   ├── theme.css              # CSS variables and syntax classes
│   └── *-docs.js              # Glyph docs (bqn, apl, j, uiua, kap, tinyapl)
├── fonts/                     # Array language fonts (BQN, APL, Uiua, TinyAPL, Kap)
├── assets/                    # Language logos
├── wasm/
│   ├── apl/                   # Generated browser Dyalog VM and SDK (setup:apl)
│   ├── bqn/                   # CBQN WASM build
│   ├── tinyapl/               # TinyAPL WASM build
│   ├── kap/                   # Kap Kotlin/JS build
│   ├── j/                     # J WASM build
│   └── uiua_wasm.*            # Uiua WASM build
├── servers/
│   ├── server-manager.cjs     # Main orchestrator (starts APL, permalink, dashboard)
│   ├── apl-server.cjs         # APL language server (Dyalog)
│   ├── permalink-server.cjs   # Permalink and OG meta server
│   ├── dashboard-server.cjs   # Real-time usage statistics dashboard
│   ├── api-gateway.cjs        # Reverse proxy for remote deployment
│   ├── og-generator.cjs       # Open Graph preview image generator
│   ├── sandbox.cjs            # Docker sandbox execution runner (APL)
│   └── stats.cjs              # Usage stats persistence
├── docker/                    # Dockerfile for sandboxed APL execution
├── scripts/                   # Build, update, and doc scraping scripts
├── storage/                   # Permalinks and OG image storage
├── config.js                  # Backend URL configuration (local vs remote)
├── index.html                 # Demo site (imports from src/)
└── package.json               # npm package configuration
```

## License

MIT
