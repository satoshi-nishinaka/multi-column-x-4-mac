//! macOS の WKWebView は `data_directory` を無視して全 WebView で Cookie を共有する。
//! アカウントごとにログイン領域（`WKWebsiteDataStore` の識別子）を分けるため、
//! アカウントの data_directory 文字列から決定的な 16 バイトの識別子を作る。
#![cfg_attr(not(target_os = "macos"), allow(dead_code))]
use std::path::Path;
use uuid::Uuid;

/// ログイン領域の識別子を作るための名前空間 UUID。
/// 値を変えると既存アカウントのログイン領域がすべて別物になりログインが消えるため、一度決めたら変えない。
const PROFILE_NAMESPACE: Uuid = Uuid::from_u128(0x6d63_785f_7072_6f66_696c_655f_6e73_0001);

/// data_directory 文字列からログイン領域の識別子を作る。
/// 同じ文字列からは常に同じ識別子、違う文字列からは違う識別子になる。
/// 空（空白のみを含む）の場合はアカウントを特定できないため None を返す。
pub(crate) fn profile_id_for_data_dir(data_dir: &str) -> Option<[u8; 16]> {
    if data_dir.trim().is_empty() {
        return None;
    }
    Some(Uuid::new_v5(&PROFILE_NAMESPACE, data_dir.as_bytes()).into_bytes())
}

/// Path 版。文字列への変換経路を 1 つにするため、必ず文字列版を通す。
pub(crate) fn profile_id_for_path(data_dir: &Path) -> Option<[u8; 16]> {
    profile_id_for_data_dir(&data_dir.to_string_lossy())
}

// 以下は macOS 限定。Windows で `profile_identifier` を付けると WebView2 のプロファイル構成が変わり
// 既存ユーザーのログインが消えるため、`profile_identifier` / `incognito` はこの 2 関数の外に書かない。
// 識別子があればアカウントごとのログイン領域、無ければ（アカウントを特定できない）保存しない一時領域にする。

/// 独立ウィンドウ（ポップアップ / コンポーズ / ログイン画面）にログイン領域を付ける。
#[cfg(target_os = "macos")]
pub(crate) fn apply_macos_profile_window<'a>(
    builder: tauri::WebviewWindowBuilder<'a, tauri::Wry, tauri::AppHandle>,
    profile_id: Option<[u8; 16]>,
) -> tauri::WebviewWindowBuilder<'a, tauri::Wry, tauri::AppHandle> {
    match profile_id {
        Some(id) => builder.profile_identifier(id),
        None => builder.incognito(true),
    }
}

/// カラムの子 WebView にログイン領域を付ける。
#[cfg(target_os = "macos")]
pub(crate) fn apply_macos_profile_webview(
    builder: tauri::WebviewBuilder<tauri::Wry>,
    profile_id: Option<[u8; 16]>,
) -> tauri::WebviewBuilder<tauri::Wry> {
    match profile_id {
        Some(id) => builder.profile_identifier(id),
        None => builder.incognito(true),
    }
}

/// この data_directory のログイン領域を削除する。識別子の一覧に無ければ削除済みとして成功にする。
/// 使用中の領域は削除に失敗する。async コマンドの中から await すること（メインスレッドで await するとデッドロックする）。
#[cfg(target_os = "macos")]
pub(crate) async fn remove_login_area_of(
    app: &tauri::AppHandle,
    data_dir: &Path,
) -> Result<(), String> {
    crate::commands::account::remove_login_area_if_exists(
        profile_id_for_path(data_dir),
        || async {
            app.fetch_profile_identifiers()
                .await
                .map_err(|e| e.to_string())
        },
        |id| async move { app.remove_profile(id).await.map_err(|e| e.to_string()) },
    )
    .await
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    #[test]
    fn 同じアカウントからは常に同じログイン領域が決まる() {
        let a = profile_id_for_data_dir("/data/accounts/account-a");
        let b = profile_id_for_data_dir("/data/accounts/account-a");
        assert!(a.is_some());
        assert_eq!(a, b);
    }

    #[test]
    fn 違うアカウントは違うログイン領域を使う() {
        let a = profile_id_for_data_dir("/data/accounts/account-a");
        let b = profile_id_for_data_dir("/data/accounts/account-b");
        assert!(a.is_some() && b.is_some());
        assert_ne!(a, b);
    }

    #[test]
    fn アカウントを特定できない空の保存先にはログイン領域を作らない() {
        assert_eq!(profile_id_for_data_dir(""), None);
        assert_eq!(profile_id_for_data_dir("  \t\n"), None);
        assert_eq!(profile_id_for_path(&PathBuf::new()), None);
    }

    #[test]
    fn パス版は文字列版と同じログイン領域になる() {
        let s = "/data/accounts/account-a";
        assert_eq!(
            profile_id_for_path(&PathBuf::from(s)),
            profile_id_for_data_dir(s)
        );
    }

    mod properties {
        use super::*;
        use proptest::prelude::*;

        proptest! {
            /// 空白だけでない文字列からは必ず識別子ができ、何度求めても同じになる（決定性）。
            #[test]
            fn 識別子は決定的に決まる(s in "\\PC*[^\\s]\\PC*") {
                let first = profile_id_for_data_dir(&s);
                prop_assert!(first.is_some());
                prop_assert_eq!(first, profile_id_for_data_dir(&s));
            }

            /// 異なる文字列からは異なる識別子ができる（単射性の近似）。
            #[test]
            fn 異なる保存先は異なる識別子になる(a in "\\PC*[^\\s]\\PC*", b in "\\PC*[^\\s]\\PC*") {
                prop_assume!(a != b);
                prop_assert_ne!(profile_id_for_data_dir(&a), profile_id_for_data_dir(&b));
            }

            /// 空白だけの文字列からは識別子を作らない。
            #[test]
            fn 空白だけの保存先は識別子にならない(s in "[ \\t\\n\\r]*") {
                prop_assert_eq!(profile_id_for_data_dir(&s), None);
            }
        }
    }
}
