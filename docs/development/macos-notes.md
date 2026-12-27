# macOS 対応ノート

macOS 版はソースからのローカルビルドだけを対象にする（リリース CI・配布・署名・公証・自動更新は対象外）。ここには、コードだけでは分からない設計判断・不採用案・落とし穴と、実機で確かめていない事項を記録する。

## ログイン領域（アカウントごとのセッション分離）

- **WKWebView は `data_directory` を無視する。** 指定しなくても全 WebView が `defaultDataStore` を共有するため、何もしないと 2 つ目のアカウントのログインが 1 つ目の Cookie を上書きし、全カラムが同じアカウントになる。
- **方式**: アカウントの `data_directory` 文字列から uuid v5 で決定的な 16 バイトの ID を作り、WebView の `profile_identifier`（macOS 14 以上の `WKWebsiteDataStore(forIdentifier:)`）に渡す（`commands/webview/profile_id.rs`）。設定ファイル・TS・バックアップの形式を変えずに済み、`data_directory` を使う全経路（カラム・ポップアップ・コンポーズ・ログイン窓・再認証窓・外部サイトカラム）が同じ ID を自動的に共有する。
- **不採用案**:
  - `data_store_identifier`: tauri 2.13 で非推奨（`profile_identifier` に置き換え済み）。
  - 設定に `profileId` を持たせる: 設定・バックアップ・TS・既定値の契約を 3 箇所更新する必要があり、得るものが無い。
- **名前空間 UUID（`PROFILE_NAMESPACE`）を変えると、全アカウントのログイン領域が別物になりログインが消える。** 一度決めたら変えない。
- **Windows で `profile_identifier` を付けてはいけない。** WebView2 のプロファイル構成が変わり、既存ユーザーのログインが消える。付与は `#[cfg(target_os = "macos")]` の 2 関数（`apply_macos_profile_window` / `apply_macos_profile_webview`）に閉じ、契約テストが他の場所に `profile_identifier` / `incognito` が無いことを検査する。
- **`data_directory` が空（アカウントを特定できない）なら `incognito(true)`**（保存しない一時領域）にする。ID を作れないまま共有ストアに落ちるより安全なため。
- メディア拡大表示（`incognito`）は元からセッション分離の対象外。拡張機能ページには付けない。
- macOS 版を配布したことは無いので、共有ストア（`defaultDataStore`）からの移行処理は無い。開発中に作ったアカウントは再ログインが必要。
- 復元ではアカウントの `data_directory` が変わらないので、ログイン状態は復元後も保たれる。外部サイトカラムは復元で新しいカラムになるためログアウト状態になり、旧カラムのログイン領域は残る（Windows / Linux が旧フォルダを消さないのと同じ）。

## 最低 macOS 14

`profile_identifier` は macOS 14 未満では**黙って共有ストアに戻る**（エラーにならず、上記のセッション混在が再発する）。そのため `tauri.macos.conf.json` の `minimumSystemVersion = "14.0"` で、OS が起動を拒否するようにしている。macOS 14 未満の実機が無いため、設定値の契約テスト（`bundle_config_contract.rs`）で代えている。

なお `inject-ipc-shortcuts-notes.md` の `:has()` 対応表にある「macOS 12.3 以降」は CSS の下限で、アプリの最低 OS はこちらが優先される。

## 削除（フォルダとログイン領域）

- macOS の削除は「データフォルダ」と「ログイン領域」の**両方**を毎回試し、両方成功したときだけ成功とする。片方だけ成功で終わらせると、Cookie が残る・フォルダが残るのどちらかを取りこぼす。フォルダが無くてもログイン領域の削除は行う。
- ログイン領域は `fetch_profile_identifiers()` の一覧に無ければ**削除済みとして成功**にする（存在しない ID を `remove_profile` に渡したときの挙動は実機未確認のため、一覧で先に確かめる）。
- **使用中（その領域の WebView が生きている）の領域は削除に失敗する。** 失敗は既存のリトライと「削除予定」（`pendingDataDirectoryDeletions`、次回起動時に再実行）に載せる。
- **`remove_profile` / `fetch_profile_identifiers` は async コマンドの中で await する。メインスレッドで await するとデッドロックする**（指示書の方針。実機での再現は未確認）。
- **アカウント削除時は、そのアカウントのポップアップと常駐コンポーズを先に閉じる**（macOS だけ）。ログイン領域は使用中だと消せず、ポップアップ・コンポーズは常駐してその領域を握り続けるため。Windows / Linux はフォルダ削除だけで足りるので挙動を変えていない。再認証も、失敗・不一致のときに再認証窓を閉じてから削除する。
- 対象外: アカウント追加をキャンセルしたときの Cookie の削除（Windows も現状削除しない）、孤立した領域の掃除、アンインストール時に WebKit 側に残るデータ。

## キーボードショートカット

- 主修飾キーの判定は macOS が `metaKey && !ctrlKey`、それ以外は従来どおり `ctrlKey`。⌘ と Ctrl が同時に押されたものは主修飾として扱わない。
- 修飾キーなしで効く `r` / `?` は、macOS では Ctrl・⌘・Alt のいずれかが押されていれば無効にする（⌘R などと衝突させないため）。ほかの OS は修飾キーを見ない従来の挙動のまま。
- **⌘R は入力欄でもカラム更新**にする。macOS の WebView には既定の再読み込みが無く、割り当てても衝突しない。
- 判定は `src/lib/shortcutModifier.ts`（アプリ本体）と `inject/_src/keyboard_shortcut.ts`（inject）の 2 か所に複製があるので、変更時は両方そろえる。
- **inject への OS の渡し方**: Rust が macOS のときだけ `window.__mcxIsMac = true;` を埋め込む（詳細は `inject-ipc-shortcuts-notes.md`）。`config_script` の配列長・キー順を固定する既存テストを壊さないよう、`__mcxLang` と同じ別グローバルにした。
- 表記は macOS のメニュー慣例に合わせ、修飾キー記号を詰めて書く（`⌘⇧A`、`⌘T`）。macOS 以外の表示文字列は 1 文字も変えない。

## 自動更新を無効にした理由

- ローカルビルド運用のため、アプリ内の更新に頼らず、ソースから再ビルドして更新する。
- 配信元（本家の `latest.json`）に darwin の項目は無い。将来載った場合、本家の（署名・公証の無い）ビルドで手元のビルドが上書きされうる。
- macOS では更新の確認が常に「更新なし」になり、設定画面の更新欄は「ソースから再ビルドして更新」の案内に置き換わる。

## 未読バッジ（カラムのフォーカス）

Windows（WebView2）・Linux（GTK）はネイティブのフォーカス検知があるが、macOS には無い。代わりに inject が window の `focus` を拾って `report_column_focus` を呼ぶ。

- **Rust 側は引数のカラム ID を信用せず、呼び出し元の WebView のラベルで解決する。** 別のカラムの inject から他カラムのバッジを消せないようにするため。`column-` 接頭辞で registry に登録済みのときだけ `COLUMN_WEBVIEW_FOCUSED` を emit し、ポップアップ・コンポーズ・メイン・未登録・外部サイトカラムでは何もしない。
- inject 側は macOS のときだけ呼ぶ。Windows / Linux でも呼ぶと二重に emit される。

## Universal ローカルビルド

- `pnpm tauri:build:mac`（`tauri build --target universal-apple-darwin`）。`tauri.macos.conf.json` が macOS ビルド時だけ自動でマージされ、`targets` を `app` / `dmg` にし、`createUpdaterArtifacts` を無効にする。**Windows / Linux の設定は変えない**。`createUpdaterArtifacts` が有効のままだと更新用署名鍵（`TAURI_SIGNING_PRIVATE_KEY`）が無く、最後に失敗する。
- **rustup が必須。** Universal には `x86_64-apple-darwin` と `aarch64-apple-darwin` の両ターゲットが要り、Homebrew の Rust では `rustup target add` ができない。
- 署名なし（ad-hoc）でも、Apple M3 で arm64 として起動することは確かめた。
- 成果物: `src-tauri/target/universal-apple-darwin/release/bundle/macos/MultiColumnX.app` と `.../bundle/dmg/*.dmg`。
- ディスク容量の目安: debug の clippy・テストだけで `src-tauri/target` が約 6.5GB（実測）。Universal は 2 アーキ分のリリースビルドが加わる（未実測）ので、10GB 以上の空きを見ておく。

## 実機で確認していない事項

実機（Apple M3）で次を確かめていない。コード上の根拠だけで「動く」と書かないこと。確かめたらここを更新する。

- X へのログイン（WKWebView を弾かれないか）。Google / Apple アカウントでのログインが動くか（動かなければ別対応）
- `remove_profile` の実挙動と、存在しない ID を渡したときの挙動
- 使用中のログイン領域の削除が失敗し、削除予定に載って次回起動で消えること
- カラムの focus イベントが（背面・隠れた状態からの復帰を含め）届くこと
- ⌘ ショートカット（`⌘,` `⌘N` `⌘T` `⌘L` `⌘B` `⌘⇧A` `⌘1`〜`⌘9`）が既定メニューや WebView に横取りされないこと
- ⌘Q で終了したときのウィンドウ位置保存
- カラムのデスクトップ通知（.app にバンドルしないと出ない）
- 動画ダウンロード（保存ダイアログ）
- メディア拡大表示の座標（Retina と非 Retina の混在環境。`media-preview-notes.md` を参照）
- 自動更新（カラムのリロード）タイマーが、隠れた・背面のカラムで止められないか
