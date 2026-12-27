/** キー入力の修飾キーの状態（KeyboardEvent の一部） */
export interface ShortcutModifierState {
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
}

/**
 * ショートカットとしての扱い。
 * - primary: 主修飾キー併用（macOS は ⌘、それ以外は Ctrl）
 * - plain: 修飾キー無しのショートカット（r / ?）として扱う
 * - none: ショートカットとして扱わない
 */
export type ShortcutScope = "primary" | "plain" | "none";

/**
 * 修飾キーの状態からショートカットの扱いを決める。
 * macOS: Ctrl が押されていれば何もしない。⌘（Ctrl 無し）が主修飾。
 *   修飾キー無し扱いは Ctrl・⌘・Option のいずれも押していないときだけ。
 * macOS 以外: Ctrl が主修飾、それ以外は修飾キーを見ずに plain（従来どおり）。
 * inject の keyboard_shortcut.ts に同じ判定の複製がある。変更するときは両方そろえる。
 */
export function resolveShortcutScope(
  mods: ShortcutModifierState,
  isMac: boolean,
): ShortcutScope {
  if (!isMac) return mods.ctrlKey ? "primary" : "plain";
  if (mods.ctrlKey) return "none";
  if (mods.metaKey) return "primary";
  return mods.altKey ? "none" : "plain";
}
