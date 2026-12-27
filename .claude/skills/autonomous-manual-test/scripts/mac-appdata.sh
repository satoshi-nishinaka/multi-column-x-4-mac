#!/usr/bin/env bash
# macOS のアプリデータ（~/Library/Application Support/com.natsuyasai.multicolumnx）の場所表示・退避・比較・復元。
#   使い方: mac-appdata.sh <コマンド> [<退避先ディレクトリ>] [オプション]
#   path                                 データの場所と、settings.json の有無・サイズを表示（副作用なし）
#   backup <dir>                         データ全体を <dir>/<識別子>/ へコピー
#   diff <dir> [--ignore-window-bounds]  settings.json を退避と意味比較（json-diff.cjs）。差分があれば exit 1
#   restore-settings <dir>               settings.json だけを退避から戻す
#   restore-all <dir>                    データ全体を退避へ戻す（破壊的。試験で増えたファイルは消える）
#   環境変数: MCX_DATA_DIR（既定 ~/Library/Application Support/com.natsuyasai.multicolumnx）
#   アプリ起動中（multicolumnx プロセスあり）は backup / restore を拒否する（path / diff は可）。
#   注意: ログイン領域（WKWebsiteDataStore）の実体はこのフォルダの外（~/Library/WebKit 配下と思われるが実機未確認）にあり、
#   このスクリプトの退避対象外。ログインを保ったまま試験したい項目では、領域を消す操作（アカウント削除など）を行わない。
set -euo pipefail

id="com.natsuyasai.multicolumnx"
data="${MCX_DATA_DIR:-$HOME/Library/Application Support/$id}"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cmd="${1:-}"
if [ -z "$cmd" ]; then
  echo "usage: mac-appdata.sh <path|backup|diff|restore-settings|restore-all> [<dir>] [--ignore-window-bounds]" >&2
  exit 2
fi
shift

if [ "$cmd" = path ]; then
  echo "data: $data"
  if [ -d "$data" ]; then
    echo "settings.json: $([ -f "$data/settings.json" ] && stat -f '%z bytes, %Sm' "$data/settings.json" || echo '無い')"
    echo "size: $(du -sh "$data" | cut -f1)"
  else
    echo "データフォルダがまだ無い（アプリを一度も起動していない）"
  fi
  echo "WebKit のログイン領域は上記フォルダの外にあり退避対象外（場所は実機未確認。候補: $HOME/Library/WebKit/${id}）"
  exit 0
fi

dir="${1:-}"
if [ -z "$dir" ]; then
  echo "退避先ディレクトリが必要: mac-appdata.sh $cmd <dir>" >&2
  exit 2
fi
shift
bk="$dir/$id"

refuse_if_running() {
  if pgrep -x multicolumnx >/dev/null; then
    echo "multicolumnx が起動中。正常終了させてから実行する（PID: $(pgrep -x multicolumnx | tr '\n' ' ')）" >&2
    exit 1
  fi
}

case "$cmd" in
  backup)
    refuse_if_running
    [ -d "$data" ] || { echo "データフォルダが無い: $data" >&2; exit 1; }
    if [ -e "$bk" ]; then echo "退避先が既にある: $bk（上書きしない。別の場所を指定する）" >&2; exit 1; fi
    mkdir -p "$dir"
    cp -a "$data" "$bk"
    echo "退避完了: $bk ($(du -sh "$bk" | cut -f1))"
    ;;
  diff)
    ign=""
    for a in "$@"; do [ "$a" = "--ignore-window-bounds" ] && ign="--ignore=windowBounds"; done
    node "$here/json-diff.cjs" "$bk/settings.json" "$data/settings.json" ${ign:+"$ign"}
    ;;
  restore-settings)
    refuse_if_running
    cp -a "$bk/settings.json" "$data/settings.json"
    echo "settings.json を復元した"
    ;;
  restore-all)
    refuse_if_running
    [ -d "$bk" ] || { echo "退避が無い: $bk" >&2; exit 1; }
    mkdir -p "$data"
    rsync -a --delete "$bk/" "$data/"
    echo "全体を復元した: $data"
    ;;
  *)
    echo "不明なコマンド: $cmd" >&2
    exit 2
    ;;
esac
