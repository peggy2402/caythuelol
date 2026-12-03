use std::path::{Path, PathBuf};

use async_trait::async_trait;
use leorank_spectator::ValidatedSpectatorParams;
use tokio::sync::RwLock;
use tracing::{info, warn};

#[cfg(target_os = "macos")]
use crate::detection::inspect_macos_bundle;
use crate::detection::validate_executable_file;
use crate::models::{
    DetectionSource, GameError, GameInstallation, GameLaunchRequest, GameLaunchResult, GameStatus,
    LaunchMode, LaunchValidation, SpectatorSupport,
};
use crate::process::find_running_processes;
use crate::traits::{GameAdapter, SpectatorProvider};

pub struct LeagueOfLegendsAdapter {
    manual_path: RwLock<Option<PathBuf>>,
}

impl Default for LeagueOfLegendsAdapter {
    fn default() -> Self {
        Self::new()
    }
}

impl LeagueOfLegendsAdapter {
    pub const GAME_ID: &'static str = "league-of-legends";

    pub fn new() -> Self {
        Self {
            manual_path: RwLock::new(None),
        }
    }

    fn candidate_install_roots() -> Vec<PathBuf> {
        let mut paths = Vec::new();

        #[cfg(target_os = "macos")]
        {
            paths.push(PathBuf::from("/Applications/League of Legends.app"));
            if let Some(home) = dirs::home_dir() {
                paths.push(home.join("Applications/League of Legends.app"));
            }
        }

        #[cfg(target_os = "windows")]
        {
            for drive in ["C", "D", "E", "F"] {
                paths.push(PathBuf::from(format!(
                    "{drive}:\\Riot Games\\League of Legends"
                )));
                paths.push(PathBuf::from(format!(
                    "{drive}:\\Program Files\\Riot Games\\League of Legends"
                )));
            }
        }

        paths
    }

    /// Resolves the actual League game executable inside an installation directory or `.app` bundle.
    fn resolve_game_executable(root: &Path) -> Option<(PathBuf, Option<String>)> {
        #[cfg(target_os = "macos")]
        {
            let bundle_meta = inspect_macos_bundle(root);
            let candidates = [
                root.join("Contents/LoL/Game/LeagueofLegends.app/Contents/MacOS/LeagueofLegends"),
                root.join("Contents/MacOS/LeagueofLegends"),
                root.to_path_buf(),
            ];
            for candidate in candidates {
                if candidate.is_file() {
                    return Some((candidate, bundle_meta.and_then(|m| m.short_version)));
                }
            }
            None
        }

        #[cfg(target_os = "windows")]
        {
            let candidates = [
                root.join("Game\\League of Legends.exe"),
                root.join("League of Legends.exe"),
                root.to_path_buf(),
            ];
            for candidate in candidates {
                if candidate.is_file() {
                    return Some((candidate, None));
                }
            }
            None
        }

        #[cfg(not(any(target_os = "macos", target_os = "windows")))]
        {
            let _ = root;
            None
        }
    }

    fn detect_sync(manual_override: Option<PathBuf>) -> GameInstallation {
        if let Some(ref manual) = manual_override {
            if let Some((exe, version)) = Self::resolve_game_executable(manual) {
                return GameInstallation {
                    game_id: "league-of-legends".to_string(),
                    display_name: "League of Legends".to_string(),
                    installed: true,
                    source: DetectionSource::ManualOverride,
                    install_dir: Some(manual.clone()),
                    executable_path: Some(exe),
                    bundle_version: version,
                    spectator_support: SpectatorSupport::LiveStatusWithExperimentalLaunch,
                    notes: None,
                };
            }
        }

        for root in Self::candidate_install_roots() {
            if root.exists() {
                if let Some((exe, version)) = Self::resolve_game_executable(&root) {
                    return GameInstallation {
                        game_id: "league-of-legends".to_string(),
                        display_name: "League of Legends".to_string(),
                        installed: true,
                        source: DetectionSource::AutoDetected,
                        install_dir: Some(root),
                        executable_path: Some(exe),
                        bundle_version: version,
                        spectator_support: SpectatorSupport::LiveStatusWithExperimentalLaunch,
                        notes: None,
                    };
                }
            }
        }

        GameInstallation {
            game_id: "league-of-legends".to_string(),
            display_name: "League of Legends".to_string(),
            installed: false,
            source: DetectionSource::NotFound,
            install_dir: None,
            executable_path: None,
            bundle_version: None,
            spectator_support: SpectatorSupport::LiveStatusWithExperimentalLaunch,
            notes: Some(
                "Không tự động phát hiện thấy thư mục cài đặt Liên Minh Huyền Thoại. Bạn có thể chọn thủ công trong Thư viện Game."
                    .to_string(),
            ),
        }
    }

    fn manual_fallback_guide() -> String {
        "Trên phiên bản LMHT có Riot Vanguard, việc mở trực tiếp binary Spectator bên ngoài Riot Client có thể bị chặn. Bạn có thể theo dõi trạng thái trận trực tiếp ngay trên LeoRank Desktop hoặc mở League Client chính thức để xem."
            .to_string()
    }
}

#[async_trait]
impl GameAdapter for LeagueOfLegendsAdapter {
    fn game_id(&self) -> &'static str {
        "league-of-legends"
    }

    fn display_name(&self) -> &'static str {
        "League of Legends"
    }

    fn spectator_support(&self) -> SpectatorSupport {
        SpectatorSupport::LiveStatusWithExperimentalLaunch
    }

    async fn detect_installation(&self) -> Result<GameInstallation, GameError> {
        let manual = self.manual_path.read().await.clone();
        let installation = tokio::task::spawn_blocking(move || Self::detect_sync(manual))
            .await
            .map_err(|e| GameError::LaunchFailed(e.to_string()))?;
        Ok(installation)
    }

    async fn set_manual_path(&self, path: Option<PathBuf>) -> Result<GameInstallation, GameError> {
        if let Some(ref p) = path {
            if !p.exists() {
                return Err(GameError::InvalidPath(format!(
                    "Đường dẫn không tồn tại: {}",
                    p.display()
                )));
            }
            if Self::resolve_game_executable(p).is_none() {
                return Err(GameError::InvalidPath(
                    "Thư mục đã chọn không chứa tệp thực thi Liên Minh Huyền Thoại hợp lệ."
                        .to_string(),
                ));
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
            find_running_processes(&["league of legends", "leagueclient", "leagueoflegends"])
        })
        .await
        .map_err(|e| GameError::LaunchFailed(e.to_string()))?;

        let client_running = active
            .iter()
            .any(|p| p.to_ascii_lowercase().contains("leagueclient"));
        let is_running = active.iter().any(|p| {
            let l = p.to_ascii_lowercase();
            l.contains("league of legends") || l.contains("leagueoflegends")
        });

        Ok(GameStatus {
            game_id: Self::GAME_ID.to_string(),
            is_running,
            client_running,
            active_process_names: active,
        })
    }

    async fn validate_launch(
        &self,
        request: GameLaunchRequest,
    ) -> Result<LaunchValidation, GameError> {
        let LaunchMode::Spectate { metadata } = request.mode;

        ValidatedSpectatorParams::validate(
            &metadata.platform_id,
            &metadata.spectator_host,
            &metadata.game_id,
            &metadata.encryption_key,
        )
        .map_err(|e| GameError::InvalidSpectatorParams(e.to_string()))?;

        let installation = self.detect_installation().await?;
        if !installation.installed {
            return Ok(LaunchValidation {
                can_launch_directly: false,
                requires_manual_fallback: true,
                reason: "Chưa tìm thấy bản cài đặt Liên Minh Huyền Thoại trên máy.".to_string(),
                fallback_instructions: Some(Self::manual_fallback_guide()),
            });
        }

        if let Some(exe) = installation.executable_path.as_deref() {
            if let Err(err) = validate_executable_file(exe) {
                return Ok(LaunchValidation {
                    can_launch_directly: false,
                    requires_manual_fallback: true,
                    reason: err.to_string(),
                    fallback_instructions: Some(Self::manual_fallback_guide()),
                });
            }
        }

        // Honest Riot Vanguard guardrail: direct binary spectator launching is gated behind
        // explicit opt-in after device verification; safe fallback is always available.
        if !request.allow_experimental_direct_launch {
            return Ok(LaunchValidation {
                can_launch_directly: false,
                requires_manual_fallback: true,
                reason: "Chế độ mở trực tiếp binary Spectator đang tạm khóa mặc định để tương thích Riot Vanguard."
                    .to_string(),
                fallback_instructions: Some(Self::manual_fallback_guide()),
            });
        }

        Ok(LaunchValidation {
            can_launch_directly: true,
            requires_manual_fallback: false,
            reason: "Đủ điều kiện khởi chạy Spectator (chế độ thử nghiệm).".to_string(),
            fallback_instructions: Some(Self::manual_fallback_guide()),
        })
    }
}

#[async_trait]
impl SpectatorProvider for LeagueOfLegendsAdapter {
    fn game_id(&self) -> &'static str {
        "league-of-legends"
    }

    fn support_level(&self) -> SpectatorSupport {
        SpectatorSupport::LiveStatusWithExperimentalLaunch
    }

    async fn launch_spectator(
        &self,
        request: GameLaunchRequest,
    ) -> Result<GameLaunchResult, GameError> {
        let validation = self.validate_launch(request.clone()).await?;
        if !validation.can_launch_directly {
            return Ok(GameLaunchResult {
                launched: false,
                used_fallback: true,
                message: validation.reason,
                fallback_instructions: validation.fallback_instructions,
            });
        }

        let LaunchMode::Spectate { metadata } = request.mode;
        let validated = ValidatedSpectatorParams::validate(
            &metadata.platform_id,
            &metadata.spectator_host,
            &metadata.game_id,
            &metadata.encryption_key,
        )
        .map_err(|e| GameError::InvalidSpectatorParams(e.to_string()))?;

        let installation = self.detect_installation().await?;
        let exe_path = installation
            .executable_path
            .ok_or_else(|| GameError::NotInstalled {
                game_id: Self::GAME_ID.to_string(),
            })?;
        let canonical_exe = validate_executable_file(&exe_path)?;
        let working_dir = canonical_exe
            .parent()
            .map(Path::to_path_buf)
            .ok_or_else(|| {
                GameError::InvalidPath("Không xác định được thư mục làm việc của game.".to_string())
            })?;

        info!(
            game_id = Self::GAME_ID,
            platform = validated.platform.as_code(),
            match_id = validated.game_id,
            "Spawning validated League Spectator client without shell"
        );

        // Zero shell invocation: direct argv array only, never auto-chmod.
        let mut cmd = tokio::process::Command::new(&canonical_exe);
        cmd.current_dir(&working_dir)
            .env("riot_launched", "true")
            .arg(validated.to_client_argument())
            .arg("-UseRads")
            .arg("-GameBaseDir=..");

        match cmd.spawn() {
            Ok(_child) => Ok(GameLaunchResult {
                launched: true,
                used_fallback: false,
                message: "Đã gửi yêu cầu khởi chạy League of Legends Spectator.".to_string(),
                fallback_instructions: None,
            }),
            Err(err) => {
                warn!(error = %err, "Failed to spawn League Spectator binary");
                Ok(GameLaunchResult {
                    launched: false,
                    used_fallback: true,
                    message: "Không thể khởi chạy trực tiếp Spectator (có thể do Riot Vanguard hoặc quyền hệ thống)."
                        .to_string(),
                    fallback_instructions: Some(Self::manual_fallback_guide()),
                })
            }
        }
    }
}
