use std::collections::VecDeque;
use std::sync::Arc;

use leorank_api_client::LeoRankApiClient;
use leorank_auth::{KeyringSecretStore, SessionManager};
use leorank_core::{redact_sensitive, AppConfig, CoreError};
use leorank_game_adapters::GameManager;
use leorank_spectator::SpectatorCoordinator;
use tokio::sync::RwLock;

const MAX_DIAGNOSTIC_EVENTS: usize = 100;

pub struct AppState {
    pub config: AppConfig,
    pub api: LeoRankApiClient,
    pub session: SessionManager,
    pub games: GameManager,
    pub spectator: RwLock<SpectatorCoordinator>,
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
