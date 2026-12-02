pub mod session;
pub mod validation;

pub use session::{
    SpectatorCoordinator, SpectatorLifecycleState, SpectatorSessionError, SpectatorStateSnapshot,
};
pub use validation::{
    validate_encryption_key, validate_session_id, RiotPlatform, SpectatorValidationError,
    ValidatedSpectatorParams,
};

#[cfg(test)]
mod tests {
    use chrono::{Duration, Utc};

    use super::*;

    #[test]
    fn accepts_valid_riot_spectator_parameters() {
        let params = ValidatedSpectatorParams::validate(
            "VN2",
            "spectator.vn2.lol.pvp.net:8080",
            "1659181813",
            "p1l4yHkYASQOU5/u7AVq1Np/m9Gpszl9",
        );
        assert!(params.is_ok());
        if let Ok(params) = params {
            assert_eq!(
                params.to_client_argument(),
                "spectator spectator.vn2.lol.pvp.net:8080 p1l4yHkYASQOU5/u7AVq1Np/m9Gpszl9 1659181813 VN2"
            );
        }
    }

    #[test]
    fn rejects_disallowed_spectator_host_and_shell_injection() {
        let bad_host = ValidatedSpectatorParams::validate(
            "VN2",
            "evil.example.com:8080",
            "1659181813",
            "p1l4yHkYASQOU5/u7AVq1Np/m9Gpszl9",
        );
        assert_eq!(bad_host, Err(SpectatorValidationError::DisallowedHost));

        let injection = ValidatedSpectatorParams::validate(
            "VN2",
            "spectator.vn2.lol.pvp.net:8080",
            "1659181813; rm -rf /",
            "p1l4yHkYASQOU5/u7AVq1Np/m9Gpszl9",
        );
        assert_eq!(injection, Err(SpectatorValidationError::InvalidGameId));

        let bad_key = ValidatedSpectatorParams::validate(
            "VN2",
            "spectator.vn2.lol.pvp.net:8080",
            "1659181813",
            "$(whoami)&&evil",
        );
        assert_eq!(bad_key, Err(SpectatorValidationError::InvalidEncryptionKey));
    }

    #[test]
    fn coordinator_blocks_replay_and_expired_sessions() {
        let mut coord = SpectatorCoordinator::default();
        let valid_id = "sess_0123456789abcdef";

        assert!(coord
            .begin_session(valid_id, Some(Utc::now() + Duration::seconds(60)))
            .is_ok());
        assert_eq!(
            coord.begin_session(valid_id, Some(Utc::now() + Duration::seconds(60))),
            Err(SpectatorSessionError::ReplayDetected)
        );

        let expired_id = "sess_fedcba9876543210";
        assert_eq!(
            coord.begin_session(expired_id, Some(Utc::now() - Duration::seconds(5))),
            Err(SpectatorSessionError::Expired)
        );
    }
}
