#!/usr/bin/env bash
# macOS のアプリ窓の情報取得・前面化・移動・サイズ変更（osascript + System Events）。
#   使い方: mac-window.sh <コマンド> [引数]
#     info                 主窓（先頭の窓）の名前 / 座標 / サイズ と窓の数を出す（論理ポイント）
#     front                アプリを前面にする
#     move <x> <y>         主窓を移動する
#     resize <w> <h>       主窓のサイズを変える
#     bounds               `x,y,w,h`（mac-shot.sh が使う形式）だけを出す
#   対象プロセスは環境変数 MCX_PID、無ければ `pgrep -x multicolumnx` の先頭。
#   前提: システム設定 → プライバシーとセキュリティ → アクセシビリティで、実行元のターミナルを許可する。
#   カラムは子 WebView なので窓としては写らない（主窓だけ）。カラムの位置は Web インスペクタの DOM で読む。
set -euo pipefail

cmd="${1:-}"
pid="${MCX_PID:-$(pgrep -x multicolumnx | head -n1 || true)}"
if [ -z "$cmd" ]; then
  echo "usage: mac-window.sh <info|front|move x y|resize w h|bounds>" >&2
  exit 2
fi
if [ -z "$pid" ]; then
  echo "multicolumnx が起動していない" >&2
  exit 1
fi

# $1: 窓に対する AppleScript の式（`w` が主窓）
run() {
  osascript <<OSA
tell application "System Events"
  set p to first process whose unix id is $pid
  set w to window 1 of p
  $1
end tell
OSA
}

case "$cmd" in
  info)
    run 'set pos to position of w
set sz to size of w
return "name=" & (name of w) & " x=" & (item 1 of pos) & " y=" & (item 2 of pos) & " w=" & (item 1 of sz) & " h=" & (item 2 of sz) & " windows=" & (count of windows of p)'
    ;;
  bounds)
    run 'set pos to position of w
set sz to size of w
return (item 1 of pos) & "," & (item 2 of pos) & "," & (item 1 of sz) & "," & (item 2 of sz)'
    ;;
  front)
    osascript -e "tell application \"System Events\" to set frontmost of (first process whose unix id is $pid) to true"
    ;;
  move)
    x="${2:?usage: mac-window.sh move <x> <y>}"; y="${3:?usage: mac-window.sh move <x> <y>}"
    run "set position of w to {$x, $y}"
    ;;
  resize)
    w="${2:?usage: mac-window.sh resize <w> <h>}"; h="${3:?usage: mac-window.sh resize <w> <h>}"
    run "set size of w to {$w, $h}"
    ;;
  *)
    echo "不明なコマンド: $cmd" >&2
    exit 2
    ;;
esac
