// src-tauri/src/bundle_config_contract.rs
//
// バンドル設定の契約テスト。
// macOS 用の tauri.macos.conf.json が tauri.conf.json（Windows / Linux 向け）へ
// JSON Merge Patch で重ねられても、既存 OS の設定が変わらないことを検証する。

#[cfg(test)]
mod tests {
    fn bundle_of(src: &str) -> serde_json::Value {
        let json: serde_json::Value =
            serde_json::from_str(src).expect("設定ファイルの JSON パースに失敗した");
        json["bundle"].clone()
    }

    #[test]
    fn macos設定のバンドル対象はappとdmgのみである() {
        let bundle = bundle_of(include_str!("../tauri.macos.conf.json"));
        assert_eq!(bundle["targets"], serde_json::json!(["app", "dmg"]));
    }

    #[test]
    fn macos設定は更新用成果物を作らない() {
        let bundle = bundle_of(include_str!("../tauri.macos.conf.json"));
        assert_eq!(bundle["createUpdaterArtifacts"], serde_json::json!(false));
    }

    #[test]
    fn macos設定の最低対応バージョンは14_0である() {
        let bundle = bundle_of(include_str!("../tauri.macos.conf.json"));
        assert_eq!(
            bundle["macOS"]["minimumSystemVersion"],
            serde_json::json!("14.0")
        );
    }

    #[test]
    fn 共通設定のバンドル対象はnsisとappimageとdebのままである() {
        let bundle = bundle_of(include_str!("../tauri.conf.json"));
        assert_eq!(
            bundle["targets"],
            serde_json::json!(["nsis", "appimage", "deb"])
        );
    }

    #[test]
    fn 共通設定は更新用成果物を作る() {
        let bundle = bundle_of(include_str!("../tauri.conf.json"));
        assert_eq!(bundle["createUpdaterArtifacts"], serde_json::json!(true));
    }
}
