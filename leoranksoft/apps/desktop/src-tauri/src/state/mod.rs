use std::collections::VecDeque;
use std::sync::Arc;

use chrono::{DateTime, Utc};
use leorank_api_client::LeoRankApiClient;
use leorank_auth::{KeyringSecretStore, SessionManager};
use leorank_core::{redact_sensitive, AppConfig, CoreError};
use leorank_game_adapters::GameManager;
use leorank_spectator::SpectatorCoordinator;
use tokio::sync::{Mutex, RwLock};

const MAX_DIAGNOSTIC_EVENTS: usize = 100;

/// In-memory PKCE state for an active Google OAuth login attempt.
/// `code_verifier` NEVER leaves Rust memory.
#[derive(Debug, Clone)]
pub struct PendingGoogleAuth {
    pub state: String,
    pub code_verifier: String,
    pub remember_me: bool,
    pub expires_at: DateTime<Utc>,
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
            #[cfg(feature = "signed-updater")]
            pending_update: Mutex::new(None),
            diagnostic_events: RwLock::new(VecDeque::with_capacity(MAX_DIAGNOSTIC_EVENTS)),
        };

        Ok(state)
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
