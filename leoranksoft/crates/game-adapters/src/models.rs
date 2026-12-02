use std::path::PathBuf;

use serde::{Deserialize, Serialize};
use thiserror::Error;

#[derive(Debug, Error)]
pub enum GameError {
    #[error("Unknown game adapter: {0}")]
    UnknownGame(String),

    #[error("Game installation not found for {game_id}")]
    NotInstalled { game_id: String },

    #[error("Invalid installation path: {0}")]
    InvalidPath(String),

    #[error("Executable lacks execute permissions; please verify installation manually")]
    NotExecutable,

    #[error("Feature unsupported for {game_id}: {reason}")]
    Unsupported { game_id: String, reason: String },

    #[error("Spectator parameter validation failed: {0}")]
    InvalidSpectatorParams(String),

    #[error("Launch blocked or failed: {0}")]
    LaunchFailed(String),
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum DetectionSource {
    AutoDetected,
    ManualOverride,
    NotFound,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum SpectatorSupport {
    /// Spectator-V5 live match status available; native client launch requires verified Vanguard compatibility.
    LiveStatusWithExperimentalLaunch,
    /// Game does not expose a supported spectator workflow.
    Unsupported,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameInstallation {
    pub game_id: String,
    pub display_name: String,
    pub installed: bool,
    pub source: DetectionSource,
    pub install_dir: Option<PathBuf>,
    pub executable_path: Option<PathBuf>,
    pub bundle_version: Option<String>,
    pub spectator_support: SpectatorSupport,
    pub notes: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameStatus {
    pub game_id: String,
    pub is_running: bool,
    pub client_running: bool,
    pub active_process_names: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SpectatorLaunchMetadata {
    pub platform_id: String,
    pub spectator_host: String,
    pub game_id: String,
    pub encryption_key: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameLaunchRequest {
    pub game_id: String,
    pub mode: LaunchMode,
    pub allow_experimental_direct_launch: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum LaunchMode {
    Spectate { metadata: SpectatorLaunchMetadata },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LaunchValidation {
    pub can_launch_directly: bool,
    pub requires_manual_fallback: bool,
    pub reason: String,
    pub fallback_instructions: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameLaunchResult {
    pub launched: bool,
    pub used_fallback: bool,
    pub message: String,
    pub fallback_instructions: Option<String>,
}
