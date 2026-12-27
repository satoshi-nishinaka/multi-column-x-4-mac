#!/usr/bin/env bash
# アプリを正常終了させ、プロセスが消えるまで待つ（強制終了はしない）。
#   使い方: mac-closewait.sh <pid> [timeout秒（既定 30）] [--quit]
#   既定は主窓の閉じるボタン（赤）を押す（System Events。対象は <pid> のプロセスだけ）。
#   --quit は `tell application id "com.natsuyasai.multicolumnx" to quit`（⌘Q 相当の終了要求。.app 起動のときに有効）。
#   経過秒と残存プロセスを出す。残っていれば exit 1。アクセシビリティの許可が必要。
set -euo pipefail
pid="${1:?usage: mac-closewait.sh <pid> [timeout] [--quit]}"
timeout="${2:-30}"
mode=close
for a in "$@"; do [ "$a" = "--quit" ] && mode=quit; done
case "$timeout" in --quit) timeout=30 ;; esac

t0=$(date +%s)
if [ "$mode" = quit ]; then
  osascript -e 'tell application id "com.natsuyasai.multicolumnx" to quit'
else
  osascript <<OSA
tell application "System Events"
  tell (first process whose unix id is $pid)
    click button 1 of window 1
  end tell
end tell
OSA
fi
gone=false
for _ in $(seq 1 $((timeout * 2))); do
  sleep 0.5
  if ! kill -0 "$pid" 2>/dev/null && ! pgrep -x multicolumnx >/dev/null; then gone=true; break; fi
done
echo "gone=$gone elapsed=$(( $(date +%s) - t0 ))s mode=$mode"
if [ "$gone" != true ]; then
  kill -0 "$pid" 2>/dev/null && echo "REMAIN pid=$pid"
  pgrep -x multicolumnx | sed 's/^/REMAIN pid=/' || true
  exit 1
fi
