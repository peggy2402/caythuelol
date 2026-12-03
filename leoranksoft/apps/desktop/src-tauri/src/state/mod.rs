use std::collections::VecDeque;
use std::path::PathBuf;
use std::sync::Arc;

use chrono::{DateTime, Utc};
use leorank_api_client::LeoRankApiClient;
use leorank_auth::{KeyringSecretStore, SessionManager};
use leorank_core::{redact_sensitive, AppConfig, CoreError};
use leorank_game_adapters::GameManager;
use leorank_spectator::SpectatorCoordinator;
use serde::{Deserialize, Serialize};
use tokio::sync::{Mutex, RwLock};

const MAX_DIAGNOSTIC_EVENTS: usize = 100;

/// PKCE state for an active Google OAuth login attempt.
/// Persisted briefly to an app-private cache file (deleted immediately after consume/expiry)
/// so macOS/Windows cross-instance deep-link handoff never loses the active PKCE verifier.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PendingGoogleAuth {
    pub state: String,
    pub code_verifier: String,
    pub remember_me: bool,
    pub expires_at: DateTime<Utc>,
}

fn pending_oauth_file_path() -> Option<PathBuf> {
    let dir = dirs::cache_dir()?.join("site.leorank.desktop");
    Some(dir.join("pending_google_oauth.json"))
}

#[cfg(feature = "signed-updater")]
pub struct PendingAppUpdate {
    pub update: tauri_plugin_updater::Update,
    pub downloaded_bytes: Option<Vec<u8>>,
}

pub struct AppState {
    pub config: AppConfig,
    pub api: LeoRankApiClient,
    pub session: SessionManager,
    pub games: GameManager,
    pub spectator: RwLock<SpectatorCoordinator>,
    pub pending_google_auth: RwLock<Option<PendingGoogleAuth>>,
    pub google_auth_lock: Mutex<()>,
    #[cfg(feature = "signed-updater")]
    pub pending_update: Mutex<Option<PendingAppUpdate>>,
    diagnostic_events: RwLock<VecDeque<String>>,
}

impl AppState {
    pub fn initialize() -> Result<Self, CoreError> {
        let config = AppConfig::from_env()?;
        let api =
            LeoRankApiClient::new(&config).map_err(|e| CoreError::InvalidConfig(e.to_string()))?;
        let store = Arc::new(KeyringSecretStore);
        let session = SessionManager::new(store, env!("CARGO_PKG_VERSION"));
        let games = GameManager::with_defaults();

        let state = Self {
            config,
            api,
            session,
            games,
            spectator: RwLock::new(SpectatorCoordinator::default()),
            pending_google_auth: RwLock::new(None),
            google_auth_lock: Mutex::new(()),
            #[cfg(feature = "signed-updater")]
            pending_update: Mutex::new(None),
            diagnostic_events: RwLock::new(VecDeque::with_capacity(MAX_DIAGNOSTIC_EVENTS)),
        };

        Ok(state)
    }

    pub async fn save_pending_google_auth(&self, pending: PendingGoogleAuth) {
        if let Some(path) = pending_oauth_file_path() {
            if let Some(parent) = path.parent() {
                let _ = std::fs::create_dir_all(parent);
            }
            if let Ok(json) = serde_json::to_string(&pending) {
                let _ = std::fs::write(&path, json);
                #[cfg(unix)]
                {
                    use std::os::unix::fs::PermissionsExt;
                    let _ = std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o600));
                }
            }
        }
        let mut guard = self.pending_google_auth.write().await;
        *guard = Some(pending);
    }

    pub async fn load_pending_google_auth(&self) -> Option<PendingGoogleAuth> {
        if let Some(in_mem) = self.pending_google_auth.read().await.clone() {
            return Some(in_mem);
        }
        let path = pending_oauth_file_path()?;
        let raw = std::fs::read_to_string(&path).ok()?;
        let parsed: PendingGoogleAuth = serde_json::from_str(&raw).ok()?;
        if Utc::now() >= parsed.expires_at {
            let _ = std::fs::remove_file(&path);
            return None;
        }
        let mut guard = self.pending_google_auth.write().await;
        *guard = Some(parsed.clone());
        Some(parsed)
    }

    pub async fn clear_pending_google_auth(&self) {
        {
            let mut guard = self.pending_google_auth.write().await;
            *guard = None;
        }
        if let Some(path) = pending_oauth_file_path() {
            let _ = std::fs::remove_file(path);
        }
    }

    pub async fn record_event(&self, event: impl AsRef<str>) {
        let safe_line = format!(
            "[{}] {}",
            chrono::Utc::now().to_rfc3339(),
            redact_sensitive(event.as_ref())
        );
        let mut guard = self.diagnostic_events.write().await;
        if guard.len() >= MAX_DIAGNOSTIC_EVENTS {
            guard.pop_front();
        }
        guard.push_back(safe_line);
    }

    pub async fn snapshot_events(&self) -> Vec<String> {
        self.diagnostic_events
            .read()
            .await
            .iter()
            .cloned()
            .collect()
    }
}
