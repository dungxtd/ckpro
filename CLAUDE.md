# CKPro

Tauri v2 desktop app for practising the CKA/CKAD/CKS exams on local kind
clusters: Rust core in `desktop/src-tauri`, React 19 interface in
`desktop/src`, UI kit in `packages/ckpro-ui`, question bank in `packs/core`.
Architecture: `docs/ARCHITECTURE.md`.

## Invariants

- **Exam mode is AI-free.** Every assistant command and MCP tool refuses
  while an exam-mode attempt runs; Agent (commands) is practice-only.
- **The host needs only Docker.** Clusters, task host, desktop and mirror run
  in Docker under the `ckpro` compose project; kind and kubeconfigs stay in
  the data directory. The optional host tools are the agent CLIs (Claude
  Code, with Node.js for its adapter), used with their own logins. During an
  attempt the guard keeps the
  environment as set up.
- **State lives in SQLite** (`store/`): settings, attempts, history, coach
  sessions, encrypted (SQLCipher) with a key bound to this computer
  (`store/key.rs`). New fields get `#[serde(default)]`; schema changes are new
  migrations, never edits to old ones.
- **Rust owns the truth**; the interface renders events and never polls.
- **Errors are typed** (`AppError`) where they happen; the interface branches
  on `code`.
- **One place knows the system**: what differs between macOS, Linux and
  Windows is a `Platform` method (`src-tauri/src/platform/`), implemented
  per system; no `cfg` on the system outside it (tests that need a Unix
  shell aside).
- **Programs, not shells**: every program the app starts goes through
  `platform::command`, its arguments as a list, never a shell line; one
  that starts others runs in a `platform::ProcessTree`, so they all stop
  together. What a script would do on the host is Rust (the `docker`
  stand-in kind runs is the app itself).

## The name

**CKPro** wherever the product is named for people: the window, the Dock
and the app bundle (`productName`), the interface's prose (labels, notes,
errors, the guard's notes, "Welcome to CKPro."), README and docs prose,
the GitHub description. **CKPRO** only where capitals are the style: a
certificate, a seal, a line set in capitals beside CKA, CKAD and CKS.
**ckpro**, lower case, where it is an identifier: the CLI and its binary
(`mainBinaryName`), the repo, the Homebrew cask, the data folder (`ckpro`
in the system's local data directory), container and image names
(`ckpro-…`), the compose project, file names, code. The bundle identifier
is `dev.ckpro.CKPro`: the domain reversed, then the product. Never CKpro
or CK-pro.

## Interface rules

- **Where components live** (`desktop/src/components/`): `exam/` the exam
  desk, `assistant/` everything Claude (pane, composer, answers, sign-in),
  `text/` what the candidate reads (Markdown, click-to-copy values and code,
  documentation links), `shell/` the window's chrome (sidebar, title bar,
  capsule), `study/` what Home and the Calendar share (figures),
  then one folder per screen (`home/`, `calendar/`, `create/`, `catalog/`,
  `history/`, `environment/`, `settings/`, `activity/`, `onboarding/` the first launch). Shared across screens means the
  kit, not another screen's folder.

- **The kit first.** `@ckpro/ui` (`@ckpro/ui/components/<name>`) owns every
  control and surface: `Button`, `IconButton` (its label is the tooltip),
  `SegmentedControl`, `Stepper`, `Select`, `Switch`, `Popover` with the
  `menu` classes, `DropdownMenu` (submenus), `Dialog`/`AlertDialog`,
  `ConfirmDialog`, `Tooltip`, `Truncated`, `Card` (`CardHeader`, `CardTitle`, `CardDescription`), `Alert`, `CodeBlock`,
  `Badge`, `Checkbox` (a real one, drawn as macOS does), `CheckNote` (nothing left to do: quiet words after a check), `Chip` (a pressable label beside its ×), `StatusChip` (a status in a bar's corner, its words sliding out), `StatusDot`, `Sidebar`, `Capsule`, `Stat`, `Terminal` (`Terminal.Prompt`), `Placeholder`, `Progress` (`marker`, `segments`: the parts of a whole), `ProgressRing`, `ResizeHandle`, `Splitter` (`usePanelSize`), `SplitButton` (an action and a ▾ with those that go with it), `SelectionBar` (what is picked in a list, floating at its page's bottom), `Spinner`, `Loading`,
  `MenuItem`, `DisclosureButton`, `InlineCode`, `Swatch`, `FadeScroll`, `RowCover` (a list row pressed as a whole), `UsageBar` (how a whole is used, as macOS Storage), `AppMark` (the icon's mark, inside a picture), `DateField` (a day typed dd/mm/yyyy in one field; no calendar picker anywhere). A hand-rolled control or a class
  string used twice becomes a kit component or variant.
- **Kit helpers**: `useElementSize` (an element's size as it changes),
  `useDragOrder`, `useCountUp` (a number counted in), `useSequence` (animations in steps, cancelled when the component goes; curves `easeDrop`, `easeGlide`). Entrances are kit
  utilities: `animate-enter`, `animate-rise`, `animate-pop`, `animate-swap` (content replaced in place), `animate-slide` (pages in a sequence, `--slide`), placed with
  `animate-delay-<ms>`, `enter-stagger` for a column; no screen keeps its own.
- **The design system, live**: `desktop/kit.html` (`pnpm exec vite`, then
  `/kit.html`). New components and variants go there.
- **Tokens, not colours**: the kit's theme tokens (`background`, `card`,
  `muted`, `border`, `highlight`, `assistant`, …) and app tokens in
  `desktop/src/index.css` (`exam-value`, `exam-concept`; `claude` only
  beside Claude Code's own logo). No hex values in classNames.
- **Nothing selects but content**: the body is `select-none`; what is
  there to read or copy opts in with `select-text` (Markdown, `CodeBlock`,
  `Terminal`, messages, `Alert`), and inputs select as they type.
- **Accessible names** on icon-only controls; `sr-only`, not `hidden`.
- Areas that stop pointer events (the VNC canvas) register with
  `useDismissSurface` so menus still close.

## Commits

Conventional Commits: `type(scope): subject`, imperative, lower case, no
period, at most 72 characters; a body of plain prose for the why. No
trailers, no references to other projects. Local only until asked to
push.

Commit only what is settled: a change the user has agreed to keep, as one
commit per finished piece of work. Not after every exchange; work still
being tried or reviewed stays uncommitted until it is settled.

## Checks

```bash
cd desktop && pnpm typecheck && pnpm test   # the kit too; unit tests (vitest) beside the code
pnpm e2e                              # Playwright, a stand-in Rust side (e2e/backend.ts)
(cd .. && pnpm exec biome check . --write)   # from the repo root, as CI runs it
cd src-tauri && cargo fmt --check && cargo clippy --all-targets -- -D warnings
cargo test                            # unit tests; e2e: cargo test -- --ignored
cargo run -- lab lint ../../packs/core
```

Commands or types changed: regenerate the bindings with
`cargo test bindings_export` and copy `$TMPDIR/ckpro-bindings.ts` to
`desktop/src/tauri/bindings.ts`. Image files changed: regenerate the manifest
with `cargo run -- images > resources/images.json`. Icon changed: `pnpm
tauri icon src-tauri/icons/source.svg` (macOS's grid, a margin round the
tile), then from `source-windows.svg` (the same tile, no margin: Windows
draws icons to the edge of their box) keep only `icon.ico`, `Square*Logo.png` and
`StoreLogo.png`.
