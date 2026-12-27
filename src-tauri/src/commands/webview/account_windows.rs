//! アカウント削除時に、そのアカウントのログイン領域を使うポップアップと常駐の投稿ウィンドウを閉じる。
//! macOS ではログイン領域を使用中のウィンドウが残ると削除に失敗するため、削除の前に閉じる。
#![cfg_attr(not(target_os = "macos"), allow(dead_code))]
use crate::ipc_constants::labels;
#[cfg(target_os = "macos")]
use crate::state::AppState;
#[cfg(target_os = "macos")]
use tauri::Manager;
use tauri::{AppHandle, Webview};

/// 閉じる対象のラベル。
#[derive(Debug, PartialEq, Eq, Default)]
pub(crate) struct AccountWindowsToClose {
    /// `close()` で閉じるポップアップ。
    pub(crate) close: Vec<String>,
    /// `destroy()` で破棄する常駐の投稿ウィンドウ（`prevent_close` で `close()` が効かない）。
    pub(crate) destroy: Vec<String>,
}

/// 開いているウィンドウ（ラベルと data_directory の組）から、`data_dir` のアカウントのものだけを選ぶ純粋関数。
/// ポップアップ（`popup-`）と投稿ウィンドウ（`compose-`）以外と、他アカウントのものは対象にしない。
/// `data_dir` が空のときは何も選ばない（アカウントを特定できないため）。結果はラベル順。
pub(crate) fn account_windows_to_close<'a>(
    windows: impl IntoIterator<Item = (&'a str, &'a str)>,
    data_dir: &str,
) -> AccountWindowsToClose {
    let mut plan = AccountWindowsToClose::default();
    if data_dir.trim().is_empty() {
        return plan;
    }
    for (label, dir) in windows {
        if dir != data_dir {
            continue;
        }
        if label.starts_with(labels::COMPOSE_PREFIX) {
            plan.destroy.push(label.to_string());
        } else if label.starts_with(labels::POPUP_PREFIX) {
            plan.close.push(label.to_string());
        }
    }
    plan.close.sort();
    plan.destroy.sort();
    plan
}

/// 独立ウィンドウを作るときに、ラベルと data_directory を記録する。
#[cfg(target_os = "macos")]
pub(super) fn record_account_window(app: &AppHandle, label: &str, data_dir: &std::path::Path) {
    let state = app.state::<AppState>();
    state
        .account_window_dirs
        .lock()
        .expect("account_window_dirs mutex poisoned")
        .insert(label.to_string(), data_dir.to_string_lossy().to_string());
}

/// アカウントの data_directory を使うポップアップと常駐の投稿ウィンドウを閉じる（macOS のみ。それ以外は何もしない）。
/// ログイン領域は使用中だと削除できないため、アカウント削除の前に呼ぶ。
#[tauri::command]
pub async fn close_account_windows(
    caller: Webview,
    app: AppHandle,
    data_directory: String,
) -> Result<(), String> {
    crate::commands::require_main_caller(&caller)?;
    #[cfg(target_os = "macos")]
    {
        let state = app.state::<AppState>();
        let plan = {
            let mut dirs = state
                .account_window_dirs
                .lock()
                .expect("account_window_dirs mutex poisoned");
            // 既に閉じられたウィンドウの記録は取り除く
            dirs.retain(|label, _| app.get_webview_window(label).is_some());
            account_windows_to_close(
                dirs.iter().map(|(l, d)| (l.as_str(), d.as_str())),
                &data_directory,
            )
        };
        for label in &plan.destroy {
            // 閉じた常駐の投稿ウィンドウが再利用されないよう、常駐状態も外す
            let mut compose = state.compose.lock().expect("compose mutex poisoned");
            if compose.as_ref().is_some_and(|s| &s.label == label) {
                *compose = None;
            }
            drop(compose);
            if let Some(w) = app.get_webview_window(label) {
                w.destroy().map_err(|e| e.to_string())?;
            }
        }
        for label in &plan.close {
            if let Some(w) = app.get_webview_window(label) {
                w.close().map_err(|e| e.to_string())?;
            }
        }
        let mut dirs = state
            .account_window_dirs
            .lock()
            .expect("account_window_dirs mutex poisoned");
        for label in plan.destroy.iter().chain(plan.close.iter()) {
            dirs.remove(label);
        }
    }
    #[cfg(not(target_os = "macos"))]
    let _ = (app, data_directory);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn windows() -> Vec<(&'static str, &'static str)> {
        vec![
            ("popup-a1", "/data/accounts/a"),
            ("compose-a1", "/data/accounts/a"),
            ("popup-b1", "/data/accounts/b"),
            ("compose-b1", "/data/accounts/b"),
            ("column-a1", "/data/accounts/a"),
            ("add-account-a1", "/data/accounts/a"),
            ("main", "/data/accounts/a"),
        ]
    }

    #[test]
    fn アカウントaを削除するとaのポップアップと投稿ウィンドウだけを閉じる対象にする() {
        let plan = account_windows_to_close(windows(), "/data/accounts/a");
        assert_eq!(plan.close, vec!["popup-a1"]);
        assert_eq!(plan.destroy, vec!["compose-a1"]);
    }

    #[test]
    fn 該当するウィンドウが無ければ何も閉じない() {
        let plan = account_windows_to_close(windows(), "/data/accounts/c");
        assert_eq!(plan, AccountWindowsToClose::default());
    }

    #[test]
    fn data_directoryが空のときは何も閉じない() {
        let plan = account_windows_to_close([("popup-x", "")], "");
        assert_eq!(plan, AccountWindowsToClose::default());
    }
}
