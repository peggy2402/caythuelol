use std::path::PathBuf;

use async_trait::async_trait;

use crate::models::{
    GameError, GameInstallation, GameLaunchRequest, GameLaunchResult, GameStatus, LaunchValidation,
    SpectatorSupport,
};

#[async_trait]
pub trait GameAdapter: Send + Sync {
    fn game_id(&self) -> &'static str;

    fn display_name(&self) -> &'static str;

    fn spectator_support(&self) -> SpectatorSupport;

    async fn detect_installation(&self) -> Result<GameInstallation, GameError>;

    async fn set_manual_path(&self, path: Option<PathBuf>) -> Result<GameInstallation, GameError>;

    async fn get_game_status(&self) -> Result<GameStatus, GameError>;

    async fn validate_launch(
        &self,
        request: GameLaunchRequest,
    ) -> Result<LaunchValidation, GameError>;
}

#[async_trait]
pub trait SpectatorProvider: Send + Sync {
    fn game_id(&self) -> &'static str;

    fn support_level(&self) -> SpectatorSupport;

    async fn launch_spectator(
        &self,
        request: GameLaunchRequest,
    ) -> Result<GameLaunchResult, GameError>;
}
