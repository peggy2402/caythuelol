use std::path::{Path, PathBuf};

use crate::models::GameError;

/// Metadata extracted from a macOS `.app` bundle's `Contents/Info.plist`.
#[derive(Debug, Clone, Default)]
pub struct MacBundleMetadata {
    pub bundle_id: Option<String>,
    pub short_version: Option<String>,
}

/// Reads `Contents/Info.plist` for a macOS application bundle if present.
pub fn inspect_macos_bundle(app_bundle: &Path) -> Option<MacBundleMetadata> {
    let plist_path = app_bundle.join("Contents").join("Info.plist");
    if !plist_path.is_file() {
        return None;
    }

    let val = plist::Value::from_file(&plist_path).ok()?;
    let dict = val.as_dictionary()?;

    let bundle_id = dict
        .get("CFBundleIdentifier")
        .and_then(plist::Value::as_string)
        .map(ToString::to_string);
    let short_version = dict
        .get("CFBundleShortVersionString")
        .or_else(|| dict.get("CFBundleVersion"))
        .and_then(plist::Value::as_string)
        .map(ToString::to_string);

    Some(MacBundleMetadata {
        bundle_id,
        short_version,
    })
}

/// Validates that a candidate executable exists on disk and is a regular file.
/// Never alters file permissions automatically.
pub fn validate_executable_file(path: &Path) -> Result<PathBuf, GameError> {
    if !path.exists() {
        return Err(GameError::InvalidPath(format!(
            "Không tìm thấy tệp thực thi tại: {}",
            path.display()
        )));
    }
    if !path.is_file() {
        return Err(GameError::InvalidPath(format!(
            "Đường dẫn không phải tệp thực thi hợp lệ: {}",
            path.display()
        )));
    }

    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let meta = std::fs::metadata(path)
            .map_err(|e| GameError::InvalidPath(format!("Không thể đọc quyền tệp: {e}")))?;
        if meta.permissions().mode() & 0o111 == 0 {
            return Err(GameError::NotExecutable);
        }
    }

    path.canonicalize()
        .map_err(|e| GameError::InvalidPath(format!("Không thể chuẩn hóa đường dẫn: {e}")))
}
