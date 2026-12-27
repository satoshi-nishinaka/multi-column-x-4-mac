/**
 * 主修飾キー併用のショートカットの表記を作る。
 * macOS は "⌘T" / "⌘⇧A"、それ以外は従来どおり "Ctrl+T" / "Ctrl+Shift+A"。
 * key は "T" "," "1〜9" のようにキー部分だけを渡す。
 */
export function formatPrimaryShortcut(
  key: string,
  isMac: boolean,
  shift = false,
): string {
  if (isMac) return `⌘${shift ? "⇧" : ""}${key}`;
  return `Ctrl+${shift ? "Shift+" : ""}${key}`;
}
