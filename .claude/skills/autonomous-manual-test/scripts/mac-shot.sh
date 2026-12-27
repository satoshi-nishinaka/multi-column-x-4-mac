#!/usr/bin/env bash
# macOS のスクリーンショットを PNG で保存する（screencapture）。
#   使い方: mac-shot.sh <out.png> [--root]
#   既定は主窓の範囲（mac-window.sh bounds）を切り出す。--root は全画面。
#   前提: システム設定 → プライバシーとセキュリティ → 画面収録（screencapture）とアクセシビリティ（窓の範囲の取得）で
#   実行元のターミナルを許可する。許可が無いと壁紙だけが写ることがある。
#   窓の範囲を切り出すため、他のウィンドウが主窓に重なっていればそれも写る。WebView 単位の画像は Web インスペクタで取る。
set -euo pipefail
out="${1:?usage: mac-shot.sh <out.png> [--root]}"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [ "${2:-}" = "--root" ]; then
  screencapture -x "$out"
else
  rect="$(bash "$here/mac-window.sh" bounds | tr -d ' ')"
  screencapture -x -R "$rect" "$out"
fi
echo "$out ($(sips -g pixelWidth -g pixelHeight "$out" 2>/dev/null | awk '/pixel/{printf "%s ", $2}'))"
