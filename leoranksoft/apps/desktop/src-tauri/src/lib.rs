pub mod commands;
pub mod events;
pub mod security;
pub mod state;

use leorank_core::init_tracing;
use tauri::{Emitter, Manager};
use tauri_plugin_deep_link::DeepLinkExt;
use tracing::{error, info, warn};

use crate::events::{
    DeepLinkAuthCallbackPayload, DeepLinkSpectatePayload, EVENT_DEEP_LINK_AUTH_CALLBACK,
    EVENT_DEEP_LINK_SPECTATE,
};
use crate::security::{parse_deep_link, ParsedDeepLink};
use crate::state::AppState;

fn handle_deep_link_urls(app: &tauri::AppHandle, urls: Vec<url::Url>) {
    for url in urls {
        match parse_deep_link(url.as_str()) {
            Ok(ParsedDeepLink::Spectate { session_id }) => {
                info!("Dispatched validated spectator deep link to frontend");
                let _ = app.emit(
                    EVENT_DEEP_LINK_SPECTATE,
                    DeepLinkSpectatePayload { session_id },
                );
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.set_focus();
                }
            }
            Ok(ParsedDeepLink::AuthCallback { code, state }) => {
                info!("Dispatched validated Google OAuth deep link callback to frontend");
                let _ = app.emit(
                    EVENT_DEEP_LINK_AUTH_CALLBACK,
                    DeepLinkAuthCallbackPayload { code, state },
                );
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.set_focus();
                }
            }
            Err(reason) => {
                warn!(%reason, "Rejected invalid deep link");
            }
        }
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    init_tracing(false);
    info!(
        version = env!("CARGO_PKG_VERSION"),
        "Starting LeoRank Desktop"
    );

    let app_state = match AppState::initialize() {
        Ok(s) => s,
        Err(err) => {
            error!(error = %err, "Failed to initialize LeoRank Desktop state");
            return;
        }
    };

    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
            let parsed_urls: Vec<url::Url> = argv
                .iter()
                .skip(1)
                .filter_map(|arg| url::Url::parse(arg).ok())
                .collect();
            if !parsed_urls.is_empty() {
                handle_deep_link_urls(app, parsed_urls);
            } else if let Some(window) = app.get_webview_window("main") {
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_process::init());

    #[cfg(feature = "signed-updater")]
    let builder = builder.plugin(tauri_plugin_updater::Builder::new().build());

    let builder = builder
        .manage(app_state)
        .setup(|app| {
            let handle = app.handle().clone();
            app.deep_link().on_open_url(move |event| {
                handle_deep_link_urls(&handle, event.urls());
            });

            if let Ok(Some(startup_urls)) = app.deep_link().get_current() {
                handle_deep_link_urls(app.handle(), startup_urls);
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_app_info,
            commands::get_auth_state,
            commands::login,
            commands::start_google_login,
            commands::poll_google_login,
            commands::complete_google_login,
            commands::cancel_google_login,
            commands::logout,
            commands::list_devices,
            commands::revoke_device,
            commands::list_orders,
            commands::detect_games,
            commands::get_game_status,
            commands::set_manual_game_path,
            commands::get_spectator_state,
            commands::consume_spectator_session,
            commands::start_order_spectator,
            commands::validate_deep_link,
            commands::export_diagnostics,
            commands::open_external_url,
            commands::check_for_update,
            commands::download_update,
            commands::restart_to_update,
            commands::get_network_traces,
            commands::clear_network_traces,
            commands::get_debug_events,
        ]);

    if let Err(err) = builder.run(tauri::generate_context!()) {
        error!(error = %err, "LeoRank Desktop terminated with error");
    }
}
