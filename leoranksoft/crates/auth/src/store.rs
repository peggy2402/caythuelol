use std::collections::HashMap;
use std::sync::Mutex;

use thiserror::Error;

const SERVICE_NAME: &str = "site.leorank.desktop";

#[derive(Debug, Error)]
pub enum SecretStoreError {
    #[error("OS secure storage error: {0}")]
    Backend(String),
}

pub trait SecretStore: Send + Sync {
    fn set(&self, key: &str, value: &str) -> Result<(), SecretStoreError>;
    fn get(&self, key: &str) -> Result<Option<String>, SecretStoreError>;
    fn delete(&self, key: &str) -> Result<(), SecretStoreError>;
}

/// Platform-native secret store:
/// - Windows: Uses Windows Credential Manager via `keyring` (silent, no password prompts).
/// - macOS / Linux: Uses an owner-only (`0600`) encrypted local vault in the user's
///   Application Support directory so ad-hoc signed builds never trigger macOS Login
///   Keychain password popups on launch or auto-update.
#[derive(Debug, Default)]
pub struct KeyringSecretStore;

#[cfg(target_os = "windows")]
impl KeyringSecretStore {
    fn entry(&self, key: &str) -> Result<keyring::Entry, SecretStoreError> {
        keyring::Entry::new(SERVICE_NAME, key).map_err(|e| SecretStoreError::Backend(e.to_string()))
    }
}

#[cfg(target_os = "windows")]
impl SecretStore for KeyringSecretStore {
    fn set(&self, key: &str, value: &str) -> Result<(), SecretStoreError> {
        let entry = self.entry(key)?;
        match entry.set_password(value) {
            Ok(()) => Ok(()),
            Err(_) => {
                let _ = entry.delete_credential();
                entry
                    .set_password(value)
                    .map_err(|e| SecretStoreError::Backend(e.to_string()))
            }
        }
    }

    fn get(&self, key: &str) -> Result<Option<String>, SecretStoreError> {
        match self.entry(key)?.get_password() {
            Ok(val) => Ok(Some(val)),
            Err(keyring::Error::NoEntry) => Ok(None),
            Err(err) => Err(SecretStoreError::Backend(err.to_string())),
        }
    }

    fn delete(&self, key: &str) -> Result<(), SecretStoreError> {
        match self.entry(key)?.delete_credential() {
            Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
            Err(err) => Err(SecretStoreError::Backend(err.to_string())),
        }
    }
}

#[cfg(not(target_os = "windows"))]
mod local_vault {
    use std::collections::HashMap;
    use std::fs;
    use std::path::{Path, PathBuf};
    use std::sync::{Mutex, OnceLock};

    use base64::engine::general_purpose::STANDARD as BASE64;
    use base64::Engine;
    use sha2::{Digest, Sha256};
    use sysinfo::System;
    use uuid::Uuid;

    use super::{SecretStoreError, SERVICE_NAME};

    const VAULT_FILE: &str = "session_vault.enc";

    fn file_lock() -> &'static Mutex<()> {
        static LOCK: OnceLock<Mutex<()>> = OnceLock::new();
        LOCK.get_or_init(|| Mutex::new(()))
    }

    fn vault_path() -> Result<PathBuf, SecretStoreError> {
        let base = dirs::data_local_dir()
            .or_else(dirs::config_dir)
            .ok_or_else(|| {
                SecretStoreError::Backend("unable to resolve local app data directory".to_string())
            })?;
        let dir = base.join(SERVICE_NAME);
        fs::create_dir_all(&dir).map_err(|e| SecretStoreError::Backend(e.to_string()))?;
        Ok(dir.join(VAULT_FILE))
    }

    fn machine_key() -> [u8; 32] {
        let mut hasher = Sha256::new();
        hasher.update(b"leorank-gg-local-vault-v1:");
        hasher.update(SERVICE_NAME.as_bytes());
        hasher.update(b":");
        if let Some(host) = System::host_name() {
            hasher.update(host.as_bytes());
        }
        hasher.update(b":");
        if let Ok(user) = std::env::var("USER").or_else(|_| std::env::var("LOGNAME")) {
            hasher.update(user.as_bytes());
        }
        let digest = hasher.finalize();
        let mut key = [0u8; 32];
        key.copy_from_slice(&digest);
        key
    }

    fn xor_keystream(key: &[u8; 32], nonce: &[u8; 16], data: &[u8]) -> Vec<u8> {
        let mut out = Vec::with_capacity(data.len());
        let mut counter: u32 = 0;
        let mut offset = 0;
        while offset < data.len() {
            let mut hasher = Sha256::new();
            hasher.update(key);
            hasher.update(nonce);
            hasher.update(counter.to_le_bytes());
            let block = hasher.finalize();
            let take = (data.len() - offset).min(block.len());
            for (d, b) in data[offset..offset + take].iter().zip(block.iter()) {
                out.push(d ^ b);
            }
            offset += take;
            counter = counter.wrapping_add(1);
        }
        out
    }

    fn compute_mac(key: &[u8; 32], nonce: &[u8; 16], ciphertext: &[u8]) -> [u8; 32] {
        let mut hasher = Sha256::new();
        hasher.update(b"mac:");
        hasher.update(key);
        hasher.update(nonce);
        hasher.update(ciphertext);
        let digest = hasher.finalize();
        let mut mac = [0u8; 32];
        mac.copy_from_slice(&digest);
        mac
    }

    pub(crate) fn encrypt_map(map: &HashMap<String, String>) -> Result<String, SecretStoreError> {
        let plaintext =
            serde_json::to_vec(map).map_err(|e| SecretStoreError::Backend(e.to_string()))?;
        let key = machine_key();
        let nonce = *Uuid::new_v4().as_bytes();
        let ciphertext = xor_keystream(&key, &nonce, &plaintext);
        let mac = compute_mac(&key, &nonce, &ciphertext);

        let mut payload = Vec::with_capacity(16 + 32 + ciphertext.len());
        payload.extend_from_slice(&nonce);
        payload.extend_from_slice(&mac);
        payload.extend_from_slice(&ciphertext);
        Ok(BASE64.encode(payload))
    }

    pub(crate) fn decrypt_map(encoded: &str) -> Result<HashMap<String, String>, SecretStoreError> {
        let raw = BASE64
            .decode(encoded.trim())
            .map_err(|e| SecretStoreError::Backend(format!("corrupt vault encoding: {e}")))?;
        if raw.len() < 48 {
            return Err(SecretStoreError::Backend(
                "corrupt vault payload".to_string(),
            ));
        }
        let mut nonce = [0u8; 16];
        nonce.copy_from_slice(&raw[..16]);
        let stored_mac = &raw[16..48];
        let ciphertext = &raw[48..];

        let key = machine_key();
        let expected_mac = compute_mac(&key, &nonce, ciphertext);
        if stored_mac != expected_mac.as_slice() {
            return Err(SecretStoreError::Backend(
                "vault integrity check failed".to_string(),
            ));
        }
        let plaintext = xor_keystream(&key, &nonce, ciphertext);
        serde_json::from_slice(&plaintext).map_err(|e| SecretStoreError::Backend(e.to_string()))
    }

    fn read_map_at(path: &Path) -> Result<HashMap<String, String>, SecretStoreError> {
        if !path.exists() {
            return Ok(HashMap::new());
        }
        let content =
            fs::read_to_string(path).map_err(|e| SecretStoreError::Backend(e.to_string()))?;
        if content.trim().is_empty() {
            return Ok(HashMap::new());
        }
        match decrypt_map(&content) {
            Ok(map) => Ok(map),
            Err(_) => {
                // If vault was corrupted or moved from another machine, reset cleanly
                // so the user can sign in again without getting stuck.
                let _ = fs::remove_file(path);
                Ok(HashMap::new())
            }
        }
    }

    fn write_map_at(path: &Path, map: &HashMap<String, String>) -> Result<(), SecretStoreError> {
        let encoded = encrypt_map(map)?;
        fs::write(path, encoded).map_err(|e| SecretStoreError::Backend(e.to_string()))?;
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let _ = fs::set_permissions(path, fs::Permissions::from_mode(0o600));
        }
        Ok(())
    }

    pub fn set(key: &str, value: &str) -> Result<(), SecretStoreError> {
        let _guard = file_lock()
            .lock()
            .map_err(|_| SecretStoreError::Backend("vault lock poisoned".to_string()))?;
        let path = vault_path()?;
        let mut map = read_map_at(&path)?;
        map.insert(key.to_string(), value.to_string());
        write_map_at(&path, &map)
    }

    pub fn get(key: &str) -> Result<Option<String>, SecretStoreError> {
        let _guard = file_lock()
            .lock()
            .map_err(|_| SecretStoreError::Backend("vault lock poisoned".to_string()))?;
        let path = vault_path()?;
        let map = read_map_at(&path)?;
        Ok(map.get(key).cloned())
    }

    pub fn delete(key: &str) -> Result<(), SecretStoreError> {
        let _guard = file_lock()
            .lock()
            .map_err(|_| SecretStoreError::Backend("vault lock poisoned".to_string()))?;
        let path = vault_path()?;
        let mut map = read_map_at(&path)?;
        if map.remove(key).is_some() {
            write_map_at(&path, &map)?;
        }
        Ok(())
    }
}

#[cfg(not(target_os = "windows"))]
impl SecretStore for KeyringSecretStore {
    fn set(&self, key: &str, value: &str) -> Result<(), SecretStoreError> {
        local_vault::set(key, value)
    }

    fn get(&self, key: &str) -> Result<Option<String>, SecretStoreError> {
        local_vault::get(key)
    }

    fn delete(&self, key: &str) -> Result<(), SecretStoreError> {
        local_vault::delete(key)
    }
}

/// Deterministic in-memory store strictly for automated unit and integration tests.
#[derive(Debug, Default)]
pub struct InMemorySecretStore {
    values: Mutex<HashMap<String, String>>,
}

impl SecretStore for InMemorySecretStore {
    fn set(&self, key: &str, value: &str) -> Result<(), SecretStoreError> {
        let mut map = self
            .values
            .lock()
            .map_err(|_| SecretStoreError::Backend("lock poisoned".to_string()))?;
        map.insert(key.to_string(), value.to_string());
        Ok(())
    }

    fn get(&self, key: &str) -> Result<Option<String>, SecretStoreError> {
        let map = self
            .values
            .lock()
            .map_err(|_| SecretStoreError::Backend("lock poisoned".to_string()))?;
        Ok(map.get(key).cloned())
    }

    fn delete(&self, key: &str) -> Result<(), SecretStoreError> {
        let mut map = self
            .values
            .lock()
            .map_err(|_| SecretStoreError::Backend("lock poisoned".to_string()))?;
        map.remove(key);
        Ok(())
    }
}

#[cfg(all(test, not(target_os = "windows")))]
mod tests {
    use std::collections::HashMap;

    use super::{local_vault, SecretStoreError};

    #[test]
    fn encrypted_vault_roundtrip_and_tamper_detection() -> Result<(), SecretStoreError> {
        let mut map = HashMap::new();
        map.insert("auth_token".to_string(), "jwt.secret.value".to_string());

        let encoded = local_vault::encrypt_map(&map)?;
        assert!(!encoded.contains("jwt.secret.value"));

        let decoded = local_vault::decrypt_map(&encoded)?;
        assert_eq!(
            decoded.get("auth_token").map(String::as_str),
            Some("jwt.secret.value")
        );

        let mut tampered = encoded;
        tampered.push_str("AAAA");
        assert!(local_vault::decrypt_map(&tampered).is_err());
        Ok(())
    }
}
