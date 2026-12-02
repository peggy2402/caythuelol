pub mod detection;
pub mod lol;
pub mod models;
pub mod process;
pub mod registry;
pub mod traits;
pub mod valorant;

pub use lol::LeagueOfLegendsAdapter;
pub use models::{
    DetectionSource, GameError, GameInstallation, GameLaunchRequest, GameLaunchResult, GameStatus,
    LaunchMode, LaunchValidation, SpectatorLaunchMetadata, SpectatorSupport,
};
pub use registry::{GameManager, GameRegistry};
pub use traits::{GameAdapter, SpectatorProvider};
pub use valorant::ValorantAdapter;

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn registry_resolves_lol_and_valorant_aliases() {
        let manager = GameManager::with_defaults();
        let ids = manager.supported_game_ids();
        assert_eq!(ids, vec!["league-of-legends", "valorant"]);

        let status = manager.get_status("LOL").await;
        assert!(status.is_ok());

        let unknown = manager.get_status("nonexistent-game").await;
        assert!(matches!(unknown, Err(GameError::UnknownGame(_))));
    }

    #[tokio::test]
    async fn valorant_adapter_honestly_reports_unsupported_spectator() {
        let manager = GameManager::with_defaults();
        let validation = manager
            .validate_launch(GameLaunchRequest {
                game_id: "VALORANT".to_string(),
                mode: LaunchMode::Spectate {
                    metadata: SpectatorLaunchMetadata {
                        platform_id: "VN2".to_string(),
                        spectator_host: "spectator.vn2.lol.pvp.net:8080".to_string(),
                        game_id: "12345".to_string(),
                        encryption_key: "p1l4yHkYASQOU5/u7AVq1Np/m9Gpszl9".to_string(),
                    },
                },
                allow_experimental_direct_launch: false,
            })
            .await;

        assert!(validation.is_ok());
        if let Ok(v) = validation {
            assert!(!v.can_launch_directly);
            assert!(v.requires_manual_fallback);
        }
    }

    #[tokio::test]
    async fn lol_adapter_rejects_invalid_manual_path() {
        let manager = GameManager::with_defaults();
        let res = manager
            .set_manual_path(
                "league-of-legends",
                Some(std::path::PathBuf::from("/definitely/does/not/exist")),
            )
            .await;
        assert!(matches!(res, Err(GameError::InvalidPath(_))));
    }
}
