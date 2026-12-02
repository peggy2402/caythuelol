#[cfg(not(target_os = "macos"))]
use std::path::Path;
use std::path::PathBuf;

use async_trait::async_trait;
use tokio::sync::RwLock;

use crate::models::{
    DetectionSource, GameError, GameInstallation, GameLaunchRequest, GameStatus, LaunchValidation,
    SpectatorSupport,
};
use crate::process::find_running_processes;
use crate::traits::GameAdapter;

/// Future-ready Valorant adapter: supports honest installation & process detection
/// without fabricating unsupported Riot Spectator features.
pub struct ValorantAdapter {
    manual_path: RwLock<Option<PathBuf>>,
}

impl Default for ValorantAdapter {
    fn default() -> Self {
        Self::new()
    }
}

impl ValorantAdapter {
    pub fn new() -> Self {
        Self {
            manual_path: RwLock::new(None),
        }
    }

    #[cfg(not(target_os = "macos"))]
    fn candidate_install_roots() -> Vec<PathBuf> {
        #[allow(unused_mut)]
        let mut paths = Vec::new();

        #[cfg(target_os = "windows")]
        {
            for drive in ["C", "D", "E", "F"] {
                paths.push(PathBuf::from(format!(
                    "{drive}:\\Riot Games\\VALORANT\\live"
                )));
            }
        }

        paths
    }

    #[cfg(not(target_os = "macos"))]
    fn resolve_executable(root: &Path) -> Option<PathBuf> {
        #[cfg(target_os = "windows")]
        {
            let candidates = [
                root.join("VALORANT.exe"),
                root.join("ShooterGame\\Binaries\\Win64\\VALORANT-Win64-Shipping.exe"),
                root.to_path_buf(),
            ];
            return candidates.into_iter().find(|p| p.is_file());
        }

        #[cfg(not(target_os = "windows"))]
        {
            let _ = root;
            None
        }
    }

    fn detect_sync(manual_override: Option<PathBuf>) -> GameInstallation {
        #[cfg(target_os = "macos")]
        {
            let _ = manual_override;
            GameInstallation {
                game_id: "valorant".to_string(),
                display_name: "VALORANT".to_string(),
                installed: false,
                source: DetectionSource::NotFound,
                install_dir: None,
                executable_path: None,
                bundle_version: None,
                spectator_support: SpectatorSupport::Unsupported,
                notes: Some(
                    "VALORANT hiện không hỗ trợ chạy native trên macOS và chưa có Spectator API công khai."
                        .to_string(),
                ),
            }
        }

        #[cfg(not(target_os = "macos"))]
        {
            if let Some(ref manual) = manual_override {
                if let Some(exe) = Self::resolve_executable(manual) {
                    return GameInstallation {
                        game_id: "valorant".to_string(),
                        display_name: "VALORANT".to_string(),
                        installed: true,
                        source: DetectionSource::ManualOverride,
                        install_dir: Some(manual.clone()),
                        executable_path: Some(exe),
                        bundle_version: None,
                        spectator_support: SpectatorSupport::Unsupported,
                        notes: Some(
                            "Riot chưa cung cấp Spectator API công khai cho VALORANT.".to_string(),
                        ),
                    };
                }
            }

            for root in Self::candidate_install_roots() {
                if root.exists() {
                    if let Some(exe) = Self::resolve_executable(&root) {
                        return GameInstallation {
                            game_id: "valorant".to_string(),
                            display_name: "VALORANT".to_string(),
                            installed: true,
                            source: DetectionSource::AutoDetected,
                            install_dir: Some(root),
                            executable_path: Some(exe),
                            bundle_version: None,
                            spectator_support: SpectatorSupport::Unsupported,
                            notes: Some(
                                "Riot chưa cung cấp Spectator API công khai cho VALORANT."
                                    .to_string(),
                            ),
                        };
                    }
                }
            }

            GameInstallation {
                game_id: "valorant".to_string(),
                display_name: "VALORANT".to_string(),
                installed: false,
                source: DetectionSource::NotFound,
                install_dir: None,
                executable_path: None,
                bundle_version: None,
                spectator_support: SpectatorSupport::Unsupported,
                notes: Some("Chưa phát hiện cài đặt VALORANT trên thiết bị này.".to_string()),
            }
        }
    }
}

#[async_trait]
impl GameAdapter for ValorantAdapter {
    fn game_id(&self) -> &'static str {
        "valorant"
    }

    fn display_name(&self) -> &'static str {
        "VALORANT"
    }

    fn spectator_support(&self) -> SpectatorSupport {
        SpectatorSupport::Unsupported
    }

    async fn detect_installation(&self) -> Result<GameInstallation, GameError> {
        let manual = self.manual_path.read().await.clone();
        tokio::task::spawn_blocking(move || Self::detect_sync(manual))
            .await
            .map_err(|e| GameError::LaunchFailed(e.to_string()))
    }

    async fn set_manual_path(&self, path: Option<PathBuf>) -> Result<GameInstallation, GameError> {
        if let Some(ref p) = path {
            if !p.exists() {
                return Err(GameError::InvalidPath(format!(
                    "Đường dẫn không tồn tại: {}",
                    p.display()
                )));
            }
        }

        {
            let mut guard = self.manual_path.write().await;
            *guard = path;
        }

        self.detect_installation().await
    }

    async fn get_game_status(&self) -> Result<GameStatus, GameError> {
        let active = tokio::task::spawn_blocking(|| {
            find_running_processes(&["valorant", "valorant-win64-shipping"])
        })
        .await
        .map_err(|e| GameError::LaunchFailed(e.to_string()))?;

        Ok(GameStatus {
            game_id: self.game_id().to_string(),
            is_running: !active.is_empty(),
            client_running: !active.is_empty(),
            active_process_names: active,
        })
    }

    async fn validate_launch(
        &self,
        _request: GameLaunchRequest,
    ) -> Result<LaunchValidation, GameError> {
        Ok(LaunchValidation {
            can_launch_directly: false,
            requires_manual_fallback: true,
            reason: "VALORANT chưa hỗ trợ chế độ xem trận trực tiếp (Spectator) từ bên ngoài."
                .to_string(),
            fallback_instructions: Some(
                "Theo dõi tiến độ đơn VALORANT trực tiếp trên bảng đơn hàng LeoRank.".to_string(),
            ),
        })
    }
}
