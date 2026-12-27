import { listen } from "@tauri-apps/api/event";
import { useEffect } from "react";
import { resolveShortcutScope } from "@/lib/shortcutModifier";
import { IPC_EVENTS } from "../constants/ipc";

const NOOP = () => {};
const NOOP_INDEX = (_index: number) => {};

interface KeyboardShortcutsOptions {
  onComposeTweet: () => void;
  onOpenLinkPopup?: () => void;
  onAddColumn?: () => void;
  onAccountManager?: () => void;
  onAppSettings?: () => void;
  onToggleTopBar?: () => void;
  onJumpToColumn?: (index: number) => void;
  onReloadColumn?: () => void;
  onToggleHelp?: () => void;
  disabled?: boolean;
  /** macOS か。true のとき主修飾は ⌘（Ctrl は無効）。既定は false */
  isMac?: boolean;
}

/** 入力中の要素（input / textarea / contentEditable）かどうかを判定する。
 * 修飾キー無しのショートカット（r / ?）はタイピングと衝突するためこのガードが必要。
 * 主修飾キー併用のショートカットは通常のテキスト入力と衝突しないため対象外とする。 */
function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.isContentEditable
  );
}

type ShortcutHandlers = Required<
  Omit<KeyboardShortcutsOptions, "disabled" | "isMac">
>;

/** 修飾キー無しのショートカット（r / ?）。入力中はタイピングと衝突するため無視する。 */
function handlePlainShortcut(
  e: KeyboardEvent,
  handlers: ShortcutHandlers,
): void {
  if (isEditableTarget(e.target)) return;
  if (e.key.toLowerCase() === "r") {
    handlers.onReloadColumn();
    return;
  }
  if (e.key === "?") {
    handlers.onToggleHelp();
  }
}

/** 主修飾キー（macOS は ⌘、それ以外は Ctrl）併用のショートカット。 */
function handlePrimaryShortcut(
  e: KeyboardEvent,
  handlers: ShortcutHandlers,
  isMac: boolean,
): void {
  const key = e.key.toLowerCase();
  if (isMac && key === "r") {
    handlers.onReloadColumn();
    return;
  }
  if (key === "t") {
    handlers.onComposeTweet();
    return;
  }
  if (key === "l") {
    handlers.onOpenLinkPopup();
    return;
  }
  if (key === "n") {
    handlers.onAddColumn();
    return;
  }
  if (key === "a" && e.shiftKey) {
    handlers.onAccountManager();
    return;
  }
  if (key === ",") {
    handlers.onAppSettings();
    return;
  }
  if (key === "b") {
    handlers.onToggleTopBar();
    return;
  }
  const digit = parseInt(e.key, 10);
  if (digit >= 1 && digit <= 9) {
    handlers.onJumpToColumn(digit - 1);
  }
}

export function useKeyboardShortcuts({
  onComposeTweet,
  onOpenLinkPopup = NOOP,
  onAddColumn = NOOP,
  onAccountManager = NOOP,
  onAppSettings = NOOP,
  onToggleTopBar = NOOP,
  onJumpToColumn = NOOP_INDEX,
  onReloadColumn = NOOP,
  onToggleHelp = NOOP,
  disabled = false,
  isMac = false,
}: KeyboardShortcutsOptions): void {
  useEffect(() => {
    if (disabled) return;
    const handlers: ShortcutHandlers = {
      onComposeTweet,
      onOpenLinkPopup,
      onAddColumn,
      onAccountManager,
      onAppSettings,
      onToggleTopBar,
      onJumpToColumn,
      onReloadColumn,
      onToggleHelp,
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      const scope = resolveShortcutScope(e, isMac);
      if (scope === "primary") {
        handlePrimaryShortcut(e, handlers, isMac);
      } else if (scope === "plain") {
        handlePlainShortcut(e, handlers);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    onComposeTweet,
    onOpenLinkPopup,
    onAddColumn,
    onAccountManager,
    onAppSettings,
    onToggleTopBar,
    onJumpToColumn,
    onReloadColumn,
    onToggleHelp,
    disabled,
    isMac,
  ]);

  useEffect(() => {
    if (disabled) return;
    let active = true;
    const unlisten = listen<string>(
      IPC_EVENTS.WEBVIEW_KEYBOARD_SHORTCUT,
      (e) => {
        if (!active) return;
        if (e.payload.startsWith("jump_column_")) {
          const digit = parseInt(e.payload.slice("jump_column_".length), 10);
          if (digit >= 1 && digit <= 9) {
            onJumpToColumn(digit - 1);
          }
          return;
        }
        switch (e.payload) {
          case "compose_tweet":
            onComposeTweet();
            break;
          case "open_link_popup":
            onOpenLinkPopup();
            break;
          case "add_column":
            onAddColumn();
            break;
          case "account_manager":
            onAccountManager();
            break;
          case "app_settings":
            onAppSettings();
            break;
          case "toggle_top_bar":
            onToggleTopBar();
            break;
          case "reload_column":
            onReloadColumn();
            break;
          case "show_shortcut_help":
            onToggleHelp();
            break;
        }
      },
    );
    return () => {
      active = false;
      unlisten.then((fn) => fn());
    };
  }, [
    onComposeTweet,
    onOpenLinkPopup,
    onAddColumn,
    onAccountManager,
    onAppSettings,
    onToggleTopBar,
    onJumpToColumn,
    onReloadColumn,
    onToggleHelp,
    disabled,
  ]);
}
