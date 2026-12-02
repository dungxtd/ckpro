mod ai;
mod cli;
mod cluster;
mod commands;
mod demo;
mod error;
mod lab;
mod menu;
mod observability;
mod platform;
mod runtime;
mod store;
mod studio;
mod sync;
mod telemetry;
mod update;

use runtime::model::{Env, EnvState};
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use tauri::{Manager, RunEvent};
use tauri_specta::Event;

/// Pushed to the UI on every exam state change.
#[derive(Clone, Debug, Serialize, Deserialize, specta::Type, tauri_specta::Event)]
pub struct ExamChanged(lab::exam::ExamState);

/// A long operation started or moved on (without its log).
#[derive(Clone, Debug, Serialize, Deserialize, specta::Type, tauri_specta::Event)]
pub struct ActivityChanged(runtime::activity::Activity);

/// A log line of a long operation.
#[derive(Clone, Debug, Serialize, Deserialize, specta::Type, tauri_specta::Event)]
pub struct ActivityLog {
    pub id: u32,
    pub line: String,
}

/// Something changed the running attempt's environment outside ckpro.
#[derive(Clone, Debug, Serialize, Deserialize, specta::Type, tauri_specta::Event)]
pub struct GuardNotice(String);

/// A Create conversation's exam is being proven: where it is (none: done).
#[derive(Clone, Debug, Serialize, Deserialize, specta::Type, tauri_specta::Event)]
pub struct StudioProof {
    pub session: i32,
    pub proof: Option<studio::proof::Proof>,
}

/// Claude changed a Create conversation's draft exam.
#[derive(Clone, Debug, Serialize, Deserialize, specta::Type, tauri_specta::Event)]
pub struct StudioDraft {
    pub session: i32,
    pub draft: studio::draft::ExamDraft,
}

/// The candidate's study changed: an attempt finished, a plan or the target
/// changed, or (`catalog`) the exams themselves (one saved or deleted).
/// What the screens read of it (history, plans, readiness, the exams) is
/// read again on it, not polled
#[derive(Clone, Debug, Serialize, Deserialize, specta::Type, tauri_specta::Event)]
pub struct StudyChanged {
    pub catalog: bool,
}

/// Tell the screens the study changed (`catalog`: the exams too)
pub fn study_changed(app: &tauri::AppHandle, catalog: bool) {
    let _ = StudyChanged { catalog }.emit(app);
}

/// Where updates are: checked, downloading, ready, required, by hand.
#[derive(Clone, Debug, Serialize, Deserialize, specta::Type, tauri_specta::Event)]
pub struct UpdateChanged(update::UpdateInfo);

/// What an update waits for (an attempt, a proof, a long operation), read
/// when the updater asks
fn busy(app: &tauri::AppHandle) -> update::policy::Busy {
    use lab::exam::ExamState as S;
    let mut busy = update::policy::Busy::default();
    if let Some(exams) = app.try_state::<Arc<lab::exam::Exams>>() {
        match exams.state() {
            S::Preparing { attempt, .. }
            | S::Resuming { attempt, .. }
            | S::Running { attempt, .. }
            | S::Grading { attempt, .. }
            | S::Ending { attempt, .. } => busy.attempt = Some(attempt.mode),
            S::Paused { .. } | S::Failed { resumable: true, .. } => busy.kept = true,
            _ => {}
        }
    }
    busy.proving = app.try_state::<studio::proof::Proofs>().is_some_and(|p| !p.list().is_empty());
    busy.activity = app
        .try_state::<Arc<runtime::activity::Activities>>()
        .is_some_and(|a| a.list().iter().any(|a| a.status == runtime::activity::ActivityStatus::Running));
    busy
}

/// What holds an update back may have moved (an attempt, a proof, an
/// activity): the updater reads it again, off the caller's locks
fn update_moved(app: &tauri::AppHandle) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        if let Some(updater) = app.try_state::<Arc<update::Updater>>() {
            updater.refresh();
        }
    });
}

/// Before CKPro goes to install an update (the Windows installer ends it
/// at once, past the app's exit): the guard stops watching, Create's
/// proof clusters go; the environment stays for the app coming back
pub(crate) fn prepare_restart(app: &tauri::AppHandle) {
    app.state::<Arc<runtime::guard::Guard>>().suspend();
    app.state::<studio::proof::Proofs>().on_exit();
    app.cleanup_before_exit();
}

/// Pushed to the UI on every environment change.
#[derive(Clone, Debug, Serialize, Deserialize, specta::Type, tauri_specta::Event)]
pub struct EnvChanged(EnvState);

/// Typed IPC: debug builds regenerate `desktop/src/tauri/bindings.ts`.
fn specta_builder() -> tauri_specta::Builder<tauri::Wry> {
    tauri_specta::Builder::<tauri::Wry>::new()
        .events(tauri_specta::collect_events![
            EnvChanged,
            ExamChanged,
            ActivityChanged,
            ActivityLog,
            GuardNotice,
            StudioDraft,
            StudioProof,
            StudyChanged,
            UpdateChanged,
            menu::UpdateCheckAsked
        ])
        .commands(tauri_specta::collect_commands![
            commands::env_state,
            commands::studio_sessions,
            commands::studio_new,
            commands::studio_open,
            commands::studio_ask,
            commands::studio_delete,
            commands::studio_remove,
            commands::studio_edit,
            commands::studio_plan,
            commands::studio_verify,
            commands::studio_proofs,
            commands::studio_stop_proof,
            commands::studio_stop,
            commands::studio_save,
            commands::env_retry,
            commands::env_build_images,
            commands::env_clear_cache,
            commands::env_watch_nodes,
            commands::delete_cluster,
            commands::repair_cluster,
            commands::list_exams,
            commands::delete_exam,
            commands::plans_between,
            commands::plan_add,
            commands::plan_remove,
            commands::readiness,
            commands::exam_state,
            commands::desktop_session,
            commands::desktop_reset,
            commands::desktop_open_url,
            commands::coach_status,
            commands::app_info,
            commands::telemetry_configure,
            commands::agent_settings,
            commands::save_agent_settings,
            commands::coach_runtime,
            commands::coach_history,
            commands::coach_ask,
            commands::coach_cancel,
            commands::coach_permit,
            commands::coach_account,
            commands::coach_sign_in,
            commands::coach_sign_in_input,
            commands::coach_sign_in_cancel,
            commands::coach_clear,
            commands::coach_new_session,
            commands::coach_open_session,
            commands::coach_transcripts,
            commands::coached_attempts,
            commands::coach_sessions,
            commands::coach_rename,
            commands::coach_models,
            commands::coach_efforts,
            commands::study_stats,
            commands::open_in_browser,
            commands::activities,
            commands::exam_progress,
            commands::save_exam_progress,
            commands::settings,
            commands::save_settings,
            commands::start_exam,
            commands::submit_exam,
            commands::retry_exam,
            commands::pause_exam,
            commands::resume_exam,
            commands::end_exam,
            commands::check_question,
            commands::question_solution,
            commands::exam_history,
            commands::start_set,
            commands::delete_attempt,
            commands::update_state,
            commands::update_check,
            commands::update_restart,
            commands::update_dismiss,
        ])
}

/// Bindings are exported by debug builds (and checked by a test)
#[cfg(debug_assertions)]
fn typescript() -> specta_typescript::Typescript {
    specta_typescript::Typescript::default().header("// @ts-nocheck")
}

/// The app's folder in the system's local data directory, named after the
/// product, not the bundle identifier:
/// `~/Library/Application Support/ckpro`, `~/.local/share/ckpro`,
/// `%LOCALAPPDATA%\ckpro`. tauri.conf.json's `appDirectoriesOverride` gives
/// Tauri the same folder (the webview's data, the logs, the plugins'), so
/// everything CKPro keeps is in one place
pub const DATA_FOLDER: &str = "ckpro";
/// The database, in the data directory (store.rs)
pub const DATABASE: &str = "ckpro.db";

/// Another data directory, to look at the app with other data (`ckpro
/// demo`): in development builds only, so a release reads no other database
fn other_data_dir() -> Option<std::path::PathBuf> {
    std::env::var_os("CKPRO_DATA_DIR").filter(|d| cfg!(debug_assertions) && !d.is_empty()).map(std::path::PathBuf::from)
}

/// Where the app keeps kind, kubeconfigs and the jumphost files: the same
/// directory for the app and the CLI.
/// Kubeconfigs, keys and the database are the user's only: the directory is
/// made private before anything goes in, whichever runs first.
pub fn data_dir() -> std::path::PathBuf {
    let dir = other_data_dir().unwrap_or_else(|| dirs::data_local_dir().unwrap_or_else(std::env::temp_dir).join(DATA_FOLDER));
    let _ = std::fs::create_dir_all(&dir);
    if let Err(e) = platform::make_private(&dir) {
        tracing::warn!(dir = %dir.display(), error = %e, "the data directory could not be made private");
    }
    dir
}

/// The bundled lab pack: from the source tree in development, from the app
/// resources in a release build. Lint problems are logged, not fatal.
pub(crate) fn load_pack(resource_dir: Option<std::path::PathBuf>) -> lab::load::LoadedPack {
    let root = if cfg!(debug_assertions) {
        std::path::PathBuf::from(concat!(env!("CARGO_MANIFEST_DIR"), "/../../packs/core"))
    } else {
        resource_dir.unwrap_or_default().join("packs/core")
    };
    let (pack, mut findings) = lab::load::load(&root);
    if let Some(pack) = &pack {
        findings.extend(lab::lint::lint(pack));
    }
    for f in &findings {
        tracing::warn!(file = %f.file, "{}", f.message);
    }
    pack.unwrap_or_else(|| lab::load::LoadedPack {
        root,
        pack: lab::model::Pack { id: "none".into(), title: "No pack".into(), version: "0".into(), certifications: Default::default() },
        questions: Default::default(),
        exams: Default::default(),
    })
}

/// kind's `docker` stand-in, or CLI subcommands, run headless; otherwise
/// start the app.
pub fn main() -> std::process::ExitCode {
    if let Some(code) = cluster::docker_shim::run_if_started_as_docker() {
        return code;
    }
    let args: Vec<String> = std::env::args().collect();
    if cli::is_cli(&args) {
        return cli::main();
    }
    run();
    std::process::ExitCode::SUCCESS
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = specta_builder();
    #[cfg(debug_assertions)]
    builder.export(typescript(), concat!(env!("CARGO_MANIFEST_DIR"), "/../src/tauri/bindings.ts")).expect("exporting typescript bindings");

    tauri::Builder::default()
        // The window opens where and as large as it was left, maximized if it
        // was; never full screen by itself (the candidate puts it there)
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(
                    tauri_plugin_window_state::StateFlags::SIZE
                        | tauri_plugin_window_state::StateFlags::POSITION
                        | tauri_plugin_window_state::StateFlags::MAXIMIZED,
                )
                .build(),
        )
        // Links open in the system browser (`open_in_browser`)
        .plugin(tauri_plugin_opener::init())
        // Updates, driven from Rust (update/): no permission for the interface
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(ai::Coach::new())
        .invoke_handler({
            let handler = builder.invoke_handler();
            // Each command the interface calls, by name (debug: `CKPRO_LOG`)
            move |invoke: tauri::ipc::Invoke| {
                tracing::debug!(command = invoke.message.command(), "command");
                handler(invoke)
            }
        })
        .setup(move |app| {
            if let Ok(dir) = app.path().app_log_dir() {
                observability::init(&dir);
            }
            builder.mount_events(app);
            let data_dir = data_dir();
            telemetry::watch_panics(data_dir.clone());
            let kind = Arc::new(cluster::kind::Kind::new(data_dir.clone()));
            let infra = Arc::new(runtime::infra::Infra::new(data_dir.clone()));
            // Building an exam image takes minutes: the candidate decides
            infra.ask_before_building();
            app.manage(infra.clone());
            let proving = app.handle().clone();
            app.manage(studio::proof::Proofs::new(move |session, proof| {
                let _ = StudioProof { session, proof: proof.cloned() }.emit(&proving);
                update_moved(&proving);
            }));
            app.manage(Arc::new(runtime::jumphost::Jumphost::app(&data_dir)));
            let (changed, line) = (app.handle().clone(), app.handle().clone());
            let activities = runtime::activity::Activities::new(
                move |activity| {
                    let _ = ActivityChanged(activity.clone()).emit(&changed);
                    update_moved(&changed);
                },
                move |id, text| {
                    let _ = ActivityLog { id, line: text.to_string() }.emit(&line);
                },
            );
            app.manage(activities.clone());
            let handle = app.handle().clone();
            let env = Arc::new(Env::new(move |state| {
                let _ = EnvChanged(state.clone()).emit(&handle);
            }));
            {
                let (env, activities) = (env.clone(), activities.clone());
                infra.report_images(move |missing, downloading, unavailable| {
                    // All here, however they came (startup, an exam, a proof):
                    // a failed try to get them has nothing left to retry
                    if missing.is_empty() && !downloading {
                        activities.clear_retry();
                    }
                    env.update(|s| {
                        s.images_missing = missing;
                        s.images_downloading = downloading;
                        s.images_checked = true;
                        s.images_unavailable = unavailable;
                    });
                });
            }
            let notices = app.handle().clone();
            let guard = runtime::guard::Guard::new(move |what| {
                let _ = GuardNotice(what.to_string()).emit(&notices);
            });
            app.manage(guard.clone());
            let jumphost = app.state::<Arc<runtime::jumphost::Jumphost>>().inner().clone();
            // Everything kept between runs
            let key = store::key::database_key(&data_dir)?;
            let store = Arc::new(store::Store::open_encrypted(&data_dir.join(DATABASE), &key)?);
            // Updates: a download kept from before is ready again, an update
            // just installed is said once; checks start once all is up
            let updater = {
                let handle = app.handle().clone();
                let current = app.package_info().version.clone();
                // Another latest.json, to try updates in development
                let endpoint = std::env::var("CKPRO_UPDATE_URL").ok().filter(|_| cfg!(debug_assertions)).and_then(|u| u.parse().ok());
                // A release build signed for (dry runs are 0.0.0), or a development
                // build pointed elsewhere
                let checks = (!cfg!(debug_assertions) || endpoint.is_some())
                    && current != semver::Version::new(0, 0, 0)
                    && !update::source::public_key().is_empty();
                // The AppImage this runs from, as its runtime says (what Tauri's
                // Linux-only `Env::appimage` holds); unset anywhere else
                let appimage = std::env::var_os("APPIMAGE").map(std::path::PathBuf::from);
                let locate = move || update::policy::install(&update::place(appimage.as_deref()));
                let source = update::source::Release::new(handle.clone(), endpoint);
                let updater =
                    update::Updater::new(Box::new(source), locate, current.clone(), data_dir.join(update::UPDATES), checks, move |info| {
                        menu::show(&handle, info);
                        let _ = UpdateChanged(info.clone()).emit(&handle);
                    });
                let previous: Option<String> = store.setting(update::LAST_VERSION).unwrap_or_default();
                if let Err(e) = store.save_setting(update::LAST_VERSION, &current.to_string()) {
                    tracing::warn!(error = %e, "keeping the version that ran");
                }
                updater.restore(previous.as_deref());
                app.manage(updater.clone());
                // Check for Updates… and the update, in the app's menu
                if let Err(e) = menu::install(app.handle(), &updater.state()) {
                    tracing::warn!(error = %e, "adding the update items to the menu");
                }
                updater
            };
            // The assistant runs where its settings say
            app.state::<ai::Coach>().apply(&ai::policy::AgentSettings::load_or_guarded(&store));
            // Docker, the clusters and the guard; the kept attempt's clusters,
            // task host and desktop stay stopped: its resume starts them
            let resuming = lab::exam::kept_clusters(&store);
            let jobs = Arc::new(cluster::jobs::Jobs::new(env.clone()));
            app.manage(jobs.clone());
            runtime::monitor::start(env.clone(), kind.clone(), infra.clone(), activities.clone(), guard.clone(), jobs, resuming);
            app.manage(store.clone());
            let exams_handle = app.handle().clone();
            let pack = lab::mine::merged(load_pack(app.path().resource_dir().ok()), &data_dir);
            let exams = Arc::new(lab::exam::Exams::new(
                pack,
                kind.clone(),
                infra,
                jumphost,
                runtime::desktop::NAME,
                store.clone(),
                move |state| {
                    let _ = ExamChanged(state.clone()).emit(&exams_handle);
                    update_moved(&exams_handle);
                    // A result in, or an attempt gone: the history moved
                    if matches!(state, lab::exam::ExamState::Finished { .. } | lab::exam::ExamState::Idle) {
                        study_changed(&exams_handle, false);
                    }
                },
                activities,
                guard,
            ));
            exams.restore();
            // No new attempt while a newer CKPro is required; no restart while
            // anything would be cut short
            exams.gate_starts({
                let updater = updater.clone();
                Arc::new(move || updater.allow_start())
            });
            {
                let handle = app.handle().clone();
                updater.watch(move || busy(&handle));
            }
            updater.start();
            // The agent sessions' tools, served to the agent on the loopback
            {
                let (handle, store) = (app.handle().clone(), store.clone());
                let drafts = app.handle().clone();
                let proofs = app.handle().clone();
                let studio = Arc::new(ai::studio_tools::Tools::new(
                    exams.clone(),
                    store.clone(),
                    data_dir.clone(),
                    move |session, draft| {
                        let _ = StudioDraft { session, draft: draft.clone() }.emit(&drafts);
                    },
                    move |session| proofs.state::<studio::proof::Proofs>().proving(session),
                ));
                let practice = exams.clone();
                let allowed: ai::mcp::Allowed = Arc::new(move || practice.agent_tools_allowed());
                tauri::async_runtime::spawn(async move {
                    match ai::mcp_http::McpHttp::start(store, allowed, Some(studio)).await {
                        Ok(server) => handle.state::<ai::Coach>().serve_tools(server),
                        Err(e) => tracing::warn!(error = %e, "the agent's tools are unavailable"),
                    }
                    // The adapter does not stay up unused
                    loop {
                        tokio::time::sleep(std::time::Duration::from_secs(15)).await;
                        handle.state::<ai::Coach>().stop_if_idle().await;
                    }
                });
            }
            app.manage(exams);
            app.manage(kind);
            app.manage(env);
            tracing::info!(version = env!("CARGO_PKG_VERSION"), "ckpro started");
            Ok(())
        })
        .build({
            let mut context = tauri::generate_context!();
            // Another data directory (development): Tauri's own follow it
            if let Some(dir) = other_data_dir() {
                context.config_mut().app.app_directories_override = Some(tauri::utils::config::AppDirectoriesOverride::Root(dir));
            }
            context
        })
        .expect("error while building tauri application")
        .run(|app, event| {
            if let RunEvent::Exit = event {
                // ckpro stops the containers itself now: not for the guard to restart
                app.state::<Arc<runtime::guard::Guard>>().suspend();
                // A running attempt waits, paused, for the candidate to resume it
                if let Some(exams) = app.try_state::<Arc<lab::exam::Exams>>() {
                    exams.pause_on_exit();
                }
                let updater = app.state::<Arc<update::Updater>>();
                // A downloaded update installs as CKPro quits, when nothing is
                // cut short: in place now, or by `ckpro quit` once the app is gone
                let on_quit = updater.on_quit();
                // Clusters stop until the next start; not for a restart onto an
                // update, which finds them running
                if !updater.restarting() {
                    let after = match &on_quit {
                        Some(update::OnQuit::After(version)) => Some(version.as_str()),
                        _ => None,
                    };
                    runtime::reconcile::on_exit(&app.state::<Arc<cluster::kind::Kind>>(), after);
                }
                // Exams being proven in Create: their clusters go
                app.state::<studio::proof::Proofs>().on_exit();
                if let Some(update::OnQuit::Now(staged)) = on_quit {
                    updater.install_now(&staged);
                }
            }
        });
}

#[cfg(test)]
mod e2e;

#[cfg(test)]
mod tests {
    /// Tauri and the app (and the CLI, which has no Tauri) keep one folder
    #[test]
    fn tauri_and_the_app_keep_one_folder() {
        let config: serde_json::Value = serde_json::from_str(include_str!("../tauri.conf.json")).unwrap();
        assert_eq!(config["app"]["appDirectoriesOverride"], format!("$LOCALDATA/{}", super::DATA_FOLDER));
        assert_eq!(config["identifier"], "dev.ckpro.CKPro");
    }
}
