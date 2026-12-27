#!/usr/bin/env bash
# macOS でアプリを起動する。.app（Contents/MacOS/multicolumnx を直接実行）か、dev ビルドのバイナリを指定する。
#   使い方: mac-launch.sh <MultiColumnX.app またはバイナリ> [--pid-file <file>] [--log <file>]
#   起動した PID を標準出力の `PID=<n>` に出し、--pid-file にも書く。
#   二重起動（multicolumnx が既にある）は拒否する。起動後はアプリ本体を直接実行するため、.app のダブルクリック起動
#   （LaunchServices 経由）とは通知の権限などが異なる可能性がある（実機未確認）。
#   WebView の検査: macOS は CDP が無い。Safari の「開発」メニュー → このMac名 → アプリの WebView で Web インスペクタを使う
#   （Safari の設定 → 詳細 → 「Web 開発者向け機能を表示」が必要。reference.md「macOS スクリプト」参照）。
#   アプリは X に実アクセスする。ユーザーの許可を得てから起動すること。
set -euo pipefail

pid_file=""
log_file=""
target=""
while [ $# -gt 0 ]; do
  case "$1" in
    --pid-file) pid_file="$2"; shift ;;
    --log) log_file="$2"; shift ;;
    -*) echo "不明なオプション: $1" >&2; exit 2 ;;
    *) target="$1" ;;
  esac
  shift
done
if [ -z "$target" ]; then
  echo "usage: mac-launch.sh <MultiColumnX.app またはバイナリ> [--pid-file <file>] [--log <file>]" >&2
  exit 2
fi
if [ -d "$target" ]; then
  bin="$target/Contents/MacOS/multicolumnx"
else
  bin="$target"
fi
if [ ! -x "$bin" ]; then
  echo "実行ファイルが無い: $bin" >&2
  exit 2
fi
log_file="${log_file:-${TMPDIR:-/tmp}/mcx-launch-$$.log}"

if pgrep -x multicolumnx >/dev/null; then
  echo "multicolumnx が既に起動している（PID: $(pgrep -x multicolumnx | tr '\n' ' ')）。正常終了させてから起動する" >&2
  exit 1
fi

nohup "$bin" </dev/null >"$log_file" 2>&1 &
pid=$!
[ -n "$pid_file" ] && echo "$pid" >"$pid_file"
echo "PID=$pid log=$log_file"

# 主窓が出るまで待つ（最大 30 秒）。窓の確認には mac-window.sh（アクセシビリティの許可が必要）を使う
for _ in $(seq 1 60); do
  if ! kill -0 "$pid" 2>/dev/null; then
    echo "起動直後にプロセスが終了した。ログ: $log_file" >&2
    exit 1
  fi
  sleep 0.5
done
echo "起動を確認（30 秒経過しても生存）。窓は mac-window.sh info で確認する"
