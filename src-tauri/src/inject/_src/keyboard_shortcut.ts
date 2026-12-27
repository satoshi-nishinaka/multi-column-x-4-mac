// src-tauri/src/inject/_src/keyboard_shortcut.ts
// コマンド名定数の一覧は constants.ts を参照
const REPORT_KEYBOARD_SHORTCUT = "report_keyboard_shortcut";

// 修飾キー無しのショートカット（r / ?）はタイピングと衝突するため、
// input / textarea / contentEditable にフォーカス中は発火させない。
// 主修飾キー併用のショートカットは通常のテキスト入力と衝突しないため対象外とする。
function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.isContentEditable
  );
}

// 主修飾キー（macOS は ⌘、それ以外は Ctrl）併用のショートカット。キーは e.key.toLowerCase() で判定する。
// 主修飾+Shift+A と主修飾+1〜9 は表に入らない特別扱いのため resolveShortcutKey 内に残す。
const PRIMARY_SHORTCUTS: Record<string, string> = {
  t: "compose_tweet",
  l: "open_link_popup",
  n: "add_column",
  ",": "app_settings",
  b: "toggle_top_bar",
};

// 修飾キー無しのショートカット。
// r は Shift+r（"R"）でも発火させるため小文字化して判定するが、
// ? は小文字化しても値が変わらないため、同じ e.key.toLowerCase() のキーで
// 両方を引ける（r の大文字小文字を区別しない・? はそのまま、という現状の違いを保つ）。
const PLAIN_SHORTCUTS: Record<string, string> = {
  r: "reload_column",
  "?": "show_shortcut_help",
};

// 修飾キーの扱い。src/lib/shortcutModifier.ts の resolveShortcutScope と同じ判定
// （inject は別ビルドの IIFE のため複製している。変更するときは両方そろえる）。
// macOS: Ctrl が押されていれば何もしない。⌘（Ctrl 無し）が主修飾。
//   修飾キー無し扱いは Ctrl・⌘・Option のいずれも押していないときだけ。
// macOS 以外: Ctrl が主修飾、それ以外は修飾キーを見ずに修飾キー無し扱い（従来どおり）。
function resolveScope(
  e: KeyboardEvent,
  isMac: boolean,
): "primary" | "plain" | "none" {
  if (!isMac) return e.ctrlKey ? "primary" : "plain";
  if (e.ctrlKey) return "none";
  if (e.metaKey) return "primary";
  return e.altKey ? "none" : "plain";
}

function resolveShortcutKey(e: KeyboardEvent): string | null {
  // Rust が macOS のときだけ window.__mcxIsMac = true を埋め込む
  const isMac = window.__mcxIsMac === true;
  const scope = resolveScope(e, isMac);
  if (scope === "primary") {
    const key = e.key.toLowerCase();
    if (isMac && key === "r") return "reload_column";
    if (key === "a" && e.shiftKey) return "account_manager";
    if (key >= "1" && key <= "9") return "jump_column_" + key;
    return PRIMARY_SHORTCUTS[key] ?? null;
  }
  if (scope === "none") return null;
  if (isEditableTarget(e.target)) return null;
  return PLAIN_SHORTCUTS[e.key.toLowerCase()] ?? null;
}

(function () {
  window.addEventListener(
    "keydown",
    function (e: KeyboardEvent) {
      const shortcutKey = resolveShortcutKey(e);
      if (!shortcutKey) return;
      e.preventDefault();
      const invoke = window.__TAURI__?.core?.invoke ?? window.__TAURI__?.invoke;
      if (invoke) {
        invoke(REPORT_KEYBOARD_SHORTCUT, { key: shortcutKey }).catch(
          function () {},
        );
      }
    },
    true,
  );
})();
