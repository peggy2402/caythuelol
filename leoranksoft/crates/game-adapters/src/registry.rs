use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Arc;

use crate::lol::LeagueOfLegendsAdapter;
use crate::models::{
    GameError, GameInstallation, GameLaunchRequest, GameLaunchResult, GameStatus, LaunchValidation,
};
use crate::traits::{GameAdapter, SpectatorProvider};
use crate::valorant::ValorantAdapter;

#[derive(Default)]
pub struct GameRegistry {
    adapters: HashMap<String, Arc<dyn GameAdapter>>,
    spectators: HashMap<String, Arc<dyn SpectatorProvider>>,
}

impl GameRegistry {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn with_default_adapters() -> Self {
        let mut registry = Self::new();
        let lol = Arc::new(LeagueOfLegendsAdapter::new());
        registry.register(lol.clone());
        registry.register_spectator(lol);
        registry.register(Arc::new(ValorantAdapter::new()));
        registry
    }

    pub fn register(&mut self, adapter: Arc<dyn GameAdapter>) {
        self.adapters.insert(adapter.game_id().to_string(), adapter);
    }

    pub fn register_spectator(&mut self, provider: Arc<dyn SpectatorProvider>) {
        self.spectators
            .insert(provider.game_id().to_string(), provider);
    }

    pub fn get(&self, game_id: &str) -> Result<Arc<dyn GameAdapter>, GameError> {
        let normalized = normalize_game_id(game_id);
        self.adapters
            .get(normalized)
            .cloned()
            .ok_or_else(|| GameError::UnknownGame(game_id.to_string()))
    }

    pub fn get_spectator(&self, game_id: &str) -> Result<Arc<dyn SpectatorProvider>, GameError> {
        let normalized = normalize_game_id(game_id);
        self.spectators
            .get(normalized)
            .cloned()
            .ok_or_else(|| GameError::Unsupported {
                game_id: game_id.to_string(),
                reason: "Tựa game này chưa hỗ trợ khởi chạy Spectator.".to_string(),
            })
    }

    pub fn list_ids(&self) -> Vec<String> {
        let mut ids: Vec<String> = self.adapters.keys().cloned().collect();
        ids.sort();
        ids
    }

    pub fn all(&self) -> Vec<Arc<dyn GameAdapter>> {
        let mut list: Vec<Arc<dyn GameAdapter>> = self.adapters.values().cloned().collect();
        list.sort_by_key(|a| a.game_id());
        list
    }
}

pub struct GameManager {
    registry: GameRegistry,
}

impl GameManager {
    pub fn new(registry: GameRegistry) -> Self {
        Self { registry }
    }

    pub fn with_defaults() -> Self {
        Self::new(GameRegistry::with_default_adapters())
    }

    pub fn supported_game_ids(&self) -> Vec<String> {
        self.registry.list_ids()
    }

    pub async fn detect_all(&self) -> Vec<GameInstallation> {
        let adapters = self.registry.all();
        let mut results = Vec::with_capacity(adapters.len());
        for adapter in adapters {
            if let Ok(inst) = adapter.detect_installation().await {
                results.push(inst);
            }
        }
        results
    }

    pub async fn set_manual_path(
        &self,
        game_id: &str,
        path: Option<PathBuf>,
    ) -> Result<GameInstallation, GameError> {
        let adapter = self.registry.get(game_id)?;
        adapter.set_manual_path(path).await
    }

    pub async fn get_status(&self, game_id: &str) -> Result<GameStatus, GameError> {
        let adapter = self.registry.get(game_id)?;
        adapter.get_game_status().await
    }

    pub async fn validate_launch(
        &self,
        request: GameLaunchRequest,
    ) -> Result<LaunchValidation, GameError> {
        let adapter = self.registry.get(&request.game_id)?;
        adapter.validate_launch(request).await
    }

    pub async fn launch_spectator(
        &self,
        request: GameLaunchRequest,
    ) -> Result<GameLaunchResult, GameError> {
        let provider = self.registry.get_spectator(&request.game_id)?;
        provider.launch_spectator(request).await
    }
}

fn normalize_game_id(raw: &str) -> &str {
    match raw.trim().to_ascii_lowercase().as_str() {
        "lol" | "league" | "league-of-legends" | "league_of_legends" => "league-of-legends",
        "val" | "valorant" => "valorant",
        _ => raw.trim(),
    }
}
