# Architecture

CKPro is a Tauri v2 app: a Rust core that owns the environment,
the exam, the study plan and the assistant, and a React 19 interface that
shows their state. Everything runs in the host's Docker engine; the app
keeps its state in one SQLite database in its data directory. Every feature
works without AI; the assistant is turned on in Settings, and never runs in
exam mode.

## Layout

```
desktop/
  src/                    React 19, Vite, Tailwind v4, Zustand
    tauri/                the only module that talks to Rust (api.ts, generated bindings.ts)
    stores/               exam, environment, activity, settings, study, coach, studio
    routes/               home, calendar, create, catalog (exams), exam, history,
                          environment, settings
    components/           exam/ (the desk), assistant/, text/, shell/ (sidebar,
                          title bar, capsule), study/ (shared by Home and Calendar),
                          then one folder per screen
    kit/gallery.tsx       the design system, live (desktop/kit.html)
  src-tauri/src/
    runtime/              the environment: Docker, live state, infra, guard, activities
    cluster/              kind clusters: create, repair, delete (one job per cluster);
                          docker_shim.rs, the app started as the `docker` kind
                          runs, which labels its node containers
    lab/                  packs, checks, lint, verify, the candidate's own pack (mine)
      exam/               the exam engine: draw, prepare, grade, plans, readiness
    studio/               Create: the draft exam, its script rules, proofs, save
    ai/                   the assistant: ACP client, agent, sessions, permissions,
                          login, MCP tools (coach and Create), policy
    store/                SQLite: schema, attempts and history, settings, plans,
                          coach and Create conversations
    platform/             what differs by system, behind one `Platform` trait
                          (macos.rs, linux.rs, windows.rs; unix.rs shared):
                          finding programs, starting them without a shell or a
                          console window, process trees (a process group, a job
                          object), links, file modes. Nothing else branches on
                          the system
    commands.rs           the commands the interface calls
    lib.rs                setup, managed state, events
    error.rs              AppError, the typed error contract
    update/               updates: the release's latest.json checked, a newer
                          version downloaded (signature checked) and kept,
                          installed at a restart or as the app quits
    telemetry.rs          the core's errors to PostHog (beside analytics.ts)
    observability.rs      the log (`CKPRO_LOG`), to the data directory
    cli.rs                `ckpro lab …`, `ckpro images`, `ckpro schema`,
                          `ckpro demo`, `ckpro quit` (the app's own, on quit:
                          the containers stopped, then a Windows update run)
    e2e.rs                end-to-end tests on Docker (opt-in)
  src-tauri/resources/    images: desktop, task host (jumphost), nodes
packages/ckpro-ui/        the UI kit (Radix, cva)
packs/core/               the question bank (YAML) and its JSON Schemas
```

## Environment (`runtime/`, `cluster/`)

- `docker.rs` finds the engine (OrbStack or Docker Desktop; Colima and
  Rancher sockets are tried too) and keeps one client while it answers. The
  host needs nothing else: kind is downloaded into the data directory, and
  kubeconfigs stay there.
- `model.rs` holds `EnvState`, the single source of truth pushed to the
  interface on change: the engine, clusters and nodes, shared services.
- `monitor.rs` follows Docker events (container, network, volume), pings
  every 30 s and re-syncs every 5 min; node watches run only while shown. It
  backs off while Docker is down and retries on request.
- `infra.rs` runs the registry mirror and pulls (or builds) the images listed
  in `resources/images.json` (tags are hashes of their files; CI publishes
  them); `jumphost.rs` and `desktop.rs` run the task host and the exam
  desktop. The desktop is XFCE over VNC (noVNC in the app): it has no logout,
  a session that ends anyway is started again, and it takes a new size only
  once a window or panel resize has stopped.
- `preflight.rs` sizes an exam against the engine's memory before it starts,
  using what nodes were measured to take on this machine, and against what
  Docker's machine has available then (`/proc/meminfo`, read in the image
  mirror: with Docker Engine on Linux, the computer's own programs take
  their part). It is the only judge of whether an exam fits; the
  interface's memory hint is a display. What to do when memory is short is
  the platform's to say (`DOCKER_MEMORY`).
- `guard.rs` keeps a running attempt's environment as it was set up: the
  control planes drop the host's API traffic, containers stopped or paused
  outside the app are started again, outside `docker exec`s and network
  changes are recorded and shown on the result. The app's own execs (checks,
  the agent's commands) are registered so they are not counted.
- `activity.rs` is every long operation the user waits on (preparing,
  grading, creating or repairing clusters): its steps, elapsed time and log,
  shown the same way everywhere and kept for the Activity list.
- `reconcile.rs` restarts what an app quit left stopped.

## Exam engine (`lab/`)

- A pack is YAML validated against generated JSON Schemas (`ckpro lab lint`);
  every question is proven on real clusters (`ckpro lab verify`): its checks
  fail after setup and pass after the solution.
- `exam/` draws an attempt (random draws favour unseen and unsolved
  questions), prepares clusters, task host and desktop, runs the timer,
  grades with the checks and keeps history. A running attempt survives
  quitting the app, paused: nothing starts until it is resumed. One can be paused: its time stops and its clusters,
  task host and desktop are stopped, the work on them kept, the app free
  meanwhile (one attempt at a time still: another starts once it is
  resumed and ended, or closed). It also remembers what the candidate saw during the
  attempt ("Check my work" results, solutions opened), which is what the
  coach may be told. Some of an exam's questions can be practised alone
  (`start_set`): an exam's questions are written to share its clusters, so a
  set is always of one exam's, always in practice mode, kept apart from the
  exam's own attempts.
- `exam/plan.rs` is the study plan, worked out from the history without AI:
  plans (an exam on a day, as an exam or as practice) and readiness for the
  target exam. A score is predicted only once enough of the exam is measured
  (`predict_at`). Days are the candidate's own: this computer's UTC offset,
  read where it is used (the Calendar sends its own too).
- `mine.rs` is the candidate's own pack (`packs/mine` in the data
  directory), merged with the bundled one: questions written in Create, an
  exam per certification of them all, and exams built in Create
  (`exams/custom`). A save writes its files as one step: when any part
  fails, what was written is removed.

## Study (Home, Calendar)

- Home: a grid of modules the candidate arranges (`components/home/`, one
  file per module under `modules/`, the figures from `useHomeData`): today's
  plans, the exam days, readiness, the practice map, the retry list, the
  week, the domains, the latest attempts and, with the assistant on, Claude.
- Calendar: the preparation as a map by best score (a lane per exam), then
  the week of the day picked as 7 columns, each day's exam, attempts and
  plans; a plan is started from its line or removed (with Undo).
- `ExamMenu` (beside both titles) picks the exam shown (one, or all) and
  changes or adds the exams aimed at (`TargetEditor`: the day, the days kept
  free). `PlanPicker` plans a day: a menu of the exams, that day's planned
  ones ticked (pressed again, unplanned), as an exam or as practice.
- Both read the same figures (`stores/study.ts`: `useShownStudy` for the
  exams shown, `usePlans` for a range of plans; `components/study/`), read
  again when Rust says the study changed (`StudyChanged`): an attempt ends, a
  plan or the target changes, an exam is deleted or saved.

## Create (`studio/`, `ai/studio*.rs`)

- A conversation builds an exam: Claude reads what the app knows through
  read-only MCP tools (`ai/studio_tools.rs`: the target, readiness, attempts
  and their failed checks, plans, exams, questions) and changes only the
  draft. It runs nothing.
- `studio/draft.rs` checks each question as it comes (format,
  certification, the proof cluster's shape, no twin of an existing
  question, lint, and the script rules of `rules.rs`, enforced in code). One
  question at most changes the nodes, and it runs last. Every change to the
  draft goes through `studio::edit`, refused while the exam is being
  proven.
- `studio/proof.rs` proves the whole exam as an exam runs it: a cluster as
  big as the exam needs, made for the proof and removed after it. Only
  questions added or changed since their last proof run again. Proofs stop
  when an exam-mode attempt starts.
- Save is the candidate's, once every new question is proven: the questions
  and the exam go into `mine`, and the catalog reads them again.
- Works with the assistant off too: the screen says so instead of a chat.

## Assistant (`ai/`)

- `acp.rs` is an Agent Client Protocol client over stdio; `agent.rs` runs the
  Claude adapter through npx on the computer's Claude CLI (found, or a path set in
  Settings) and its existing login; `account.rs` reads that login and signs
  in with the CLI when there is none. One switch turns the assistant on or
  off (`policy::AgentSettings`); off, nothing asks an agent. The adapter
  stops after a while unused.
- `sessions.rs`: coach sessions are per question, several each (New Session
  keeps the earlier ones; History reads a finished attempt's back),
  renamable and kept in SQLite, named by a quick model from their first
  question. `prompt.rs` holds what the coach is told; only what the
  candidate saw goes with a question (checks run, a solution opened).
- Ask profile: no tools. Agent profile (practice only): Claude's built-in
  tools stay off; the session gets the app's own MCP server (`mcp_http.rs`:
  Streamable HTTP on the loopback, one token per run) with `run_command`
  (bash on the task host with the task cluster's kubeconfig, a time limit and
  an output cap) and `check_my_work` (`mcp.rs`). Each call is an ACP
  permission request (`permissions.rs`) shown as a card; `policy.rs` and
  Settings > Assistant > Tool access decide what runs unasked and what never
  runs. Privacy settings decide whether the last check and a cluster
  snapshot go with a question. A question the agent touched shows "Claude
  helped" on the result.
- What a question is and the rules it is proven against, with the question
  schema, are what Create's conversation is told (`studio/rules.rs`).

## Rules the core keeps

- **One guard for the assistant**: `Exams::assistant_allowed()` refuses
  every assistant command and MCP tool while an exam-mode attempt starts or
  runs (`AppError::ExamMode`), judged again where each answer and proof
  begins, under the lock its stop takes; `Store::assistant_enabled` is the
  one reading of the assistant switch (off when the settings cannot be
  read), and every assistant entry refuses while it is off (`AssistantOff`). Every agent session runs in the
  permission mode that asks, whatever the candidate's own Claude settings
  say.
- **Errors are typed** where they happen (`AppError`: `DockerUnavailable`,
  `Busy`, `ExamMode`, `AssistantOff`, `Preflight`, `ClustersExist`, …) and
  reach the interface as `{ code, message }`; it branches on `code`.
- **Events, not polling**: Rust pushes `EnvChanged`, `ExamChanged`,
  `ActivityChanged` and `ActivityLog`, `GuardNotice`, `StudyChanged`,
  `StudioDraft`, `StudioProof` and `UpdateChanged`; the stores follow them for the life of
  the app. A wait Rust can answer (the exam desktop coming up) is one long
  call, not a loop.
- **State lives in SQLite** (`store/`): new fields get `#[serde(default)]`;
  schema changes are new migrations.

## Updates (`update/`)

- Every release carries `latest.json` (written by `release.yml` from each
  bundle's signature, all platforms or the release is not published) and
  the bundles the updater installs, signed with the key whose public half
  is the updater's `pubkey` in `tauri.conf.json`; signed for their version,
  so an older package cannot pass for a newer one.
- `Updater` checks a minute after start, then every 6 hours by the clock
  (quiet when it fails; said when the candidate asked), downloads a newer
  version by itself into `updates/<version>/` in the data directory (kept
  across runs, whole or not at all) and pushes its state (`UpdateChanged`).
  `policy.rs` holds what it decides, tested alone; `source.rs` the plugin.
- How a copy installs is its bundle's (`policy::install`): a macOS app or
  an AppImage is replaced in place, at a restart or as the app quits when
  its folder can be written; the Windows installer runs at a restart, or
  from `ckpro quit` once the app is gone and its containers are stopped,
  its signature checked again; a .deb asks for the password (pkexec), so
  only at a restart; what cannot update itself (a read-only folder, a copy
  run from the disk image, no way to ask for the password) says how to
  install it by hand.
- Never while anything would be cut short: an attempt from its start to
  its result (or kept to be resumed), a proof, a long operation. A restart
  then is refused (`Busy`) and quitting installs nothing, so an attempt
  resumes on the version that started it.
- A restart onto an update leaves the environment running (no `ckpro
  quit`): the app is back in a moment and finds the clusters as they were.
- A release can require its version (`minimum_version`, from
  `.github/release/minimum-version`): no new attempt starts until it runs
  (`AppError::UpdateRequired`); the running one finishes.
- The interface: a chip in the title bar's corner (none while up to date;
  it slides out once when an update is ready; its words restart onto it,
  its × puts it away), a banner where exams start when one is required,
  and Settings > Updates. On macOS the app menu has them under About
  CKPro (`menu.rs`): Check for Updates… (the check, what it finds said in a
  toast, not over an attempt), and the update itself, there only while
  there is one (restart onto it, or download it by hand; dimmed, saying
  what it waits for, while something holds it back). Nothing about updates
  while an exam-mode attempt runs, nor on the exam desk.

## Telemetry

- Product analytics (`desktop/src/analytics.ts`, PostHog): anonymous usage
  events, errors and replays of the interface; what the candidate writes to
  the assistant and its answers are masked (`ph-mask`), fields too, and the
  remote desktop is not recorded. The core's warnings, errors, failed
  activities and panics go to the same project (`telemetry.rs`). On unless
  turned off in Settings > About; nothing leaves when the build has no key.

## Interface

- One rule for controls: the kit first (`@ckpro/ui`); a pattern used twice
  becomes a kit component or variant, shown in the gallery.
- Layout is CSS: the shell's state is a few data attributes on its root
  (`data-folded`, `data-moving`, `data-inspecting`) and CSS variables; script only
  decides what CSS cannot (whether the capsule fits whole or as a dock).
- Each view subscribes to the fields it reads from a store, not the whole
  store.
- Settings (⌘,): a list of its parts, each row with where it stands, each
  opening its page (/settings/<part>): Appearance (the theme, picked from
  small windows), Exam desk, Assistant (the one switch; the agent's CLI,
  account, model and effort; Tool access and Privacy), Updates, About (the
  data folder, analytics, the version). The agents' settings are one store
  (`stores/agent-settings.ts`) that Settings and the assistant share. Layout, panel
  sizes, the sidebar and desk settings are kept in the database; the window
  keeps its size and place.
- Starting an exam whose clusters exist asks first, from any screen; a start
  that fails says why in a toast.
- Areas that stop pointer events (the VNC canvas) register with the kit's
  `useDismissSurface`, so menus still close on a press there.
