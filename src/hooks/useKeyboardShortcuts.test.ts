import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { useKeyboardShortcuts } from "./useKeyboardShortcuts";

type ListenCallback = (event: { payload: unknown }) => void;
let capturedListenCallback: ListenCallback | null = null;
const mockUnlisten = vi.fn();

vi.mock("@tauri-apps/api/event", () => ({
  listen: vi.fn((_event: string, cb: ListenCallback) => {
    capturedListenCallback = cb;
    return Promise.resolve(mockUnlisten);
  }),
}));

function makeProps(
  overrides: Partial<{
    onComposeTweet: () => void;
    onOpenLinkPopup: () => void;
    onAddColumn: () => void;
    onAccountManager: () => void;
    onAppSettings: () => void;
    onToggleTopBar: () => void;
    onJumpToColumn: (index: number) => void;
    onReloadColumn: () => void;
    onToggleHelp: () => void;
    disabled: boolean;
    isMac: boolean;
  }> = {},
) {
  return {
    onComposeTweet: vi.fn(),
    onOpenLinkPopup: vi.fn(),
    onAddColumn: vi.fn(),
    onAccountManager: vi.fn(),
    onAppSettings: vi.fn(),
    onToggleTopBar: vi.fn(),
    onJumpToColumn: vi.fn(),
    onReloadColumn: vi.fn(),
    onToggleHelp: vi.fn(),
    disabled: false,
    ...overrides,
  };
}

describe("useKeyboardShortcuts", () => {
  beforeEach(() => {
    capturedListenCallback = null;
    mockUnlisten.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("Ctrl+T を押すと onComposeTweet が呼ばれる", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "t", ctrlKey: true }),
    );
    expect(props.onComposeTweet).toHaveBeenCalledOnce();
  });

  it("Ctrl+T（大文字T）を押すと onComposeTweet が呼ばれる", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "T", ctrlKey: true }),
    );
    expect(props.onComposeTweet).toHaveBeenCalledOnce();
  });

  it("T キーだけでは onComposeTweet が呼ばれない", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "t", ctrlKey: false }),
    );
    expect(props.onComposeTweet).not.toHaveBeenCalled();
  });

  it("Ctrl+A では onComposeTweet が呼ばれない", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "a", ctrlKey: true }),
    );
    expect(props.onComposeTweet).not.toHaveBeenCalled();
  });

  it("アンマウント後は Ctrl+T を押しても onComposeTweet が呼ばれない", () => {
    const props = makeProps();
    const { unmount } = renderHook(() => useKeyboardShortcuts(props));
    unmount();
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "t", ctrlKey: true }),
    );
    expect(props.onComposeTweet).not.toHaveBeenCalled();
  });

  it("WebView から webview-keyboard-shortcut イベントを受信すると onComposeTweet が呼ばれる", async () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    await act(async () => {
      capturedListenCallback?.({ payload: "compose_tweet" });
    });
    expect(props.onComposeTweet).toHaveBeenCalledOnce();
  });

  it("アンマウント後は webview-keyboard-shortcut イベントを受信しても onComposeTweet が呼ばれない", async () => {
    const props = makeProps();
    const { unmount } = renderHook(() => useKeyboardShortcuts(props));
    unmount();
    await act(async () => {
      capturedListenCallback?.({ payload: "compose_tweet" });
    });
    expect(props.onComposeTweet).not.toHaveBeenCalled();
  });

  it("disabled=true のとき Ctrl+T を押しても onComposeTweet が呼ばれない", () => {
    const props = makeProps({ disabled: true });
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "t", ctrlKey: true }),
    );
    expect(props.onComposeTweet).not.toHaveBeenCalled();
  });

  it("disabled=true のとき webview イベントを受信しても onComposeTweet が呼ばれない", async () => {
    const props = makeProps({ disabled: true });
    renderHook(() => useKeyboardShortcuts(props));
    await act(async () => {
      capturedListenCallback?.({ payload: "compose_tweet" });
    });
    expect(props.onComposeTweet).not.toHaveBeenCalled();
  });

  it("Ctrl+L を押すと onOpenLinkPopup が呼ばれる", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "l", ctrlKey: true }),
    );
    expect(props.onOpenLinkPopup).toHaveBeenCalledOnce();
  });

  it("WebView から open_link_popup イベントを受信すると onOpenLinkPopup が呼ばれる", async () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    await act(async () => {
      capturedListenCallback?.({ payload: "open_link_popup" });
    });
    expect(props.onOpenLinkPopup).toHaveBeenCalledOnce();
  });

  it("Ctrl+N を押すと onAddColumn が呼ばれる", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "n", ctrlKey: true }),
    );
    expect(props.onAddColumn).toHaveBeenCalledOnce();
  });

  it("WebView から add_column イベントを受信すると onAddColumn が呼ばれる", async () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    await act(async () => {
      capturedListenCallback?.({ payload: "add_column" });
    });
    expect(props.onAddColumn).toHaveBeenCalledOnce();
  });

  it("Ctrl+Shift+A を押すと onAccountManager が呼ばれる", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "a", ctrlKey: true, shiftKey: true }),
    );
    expect(props.onAccountManager).toHaveBeenCalledOnce();
  });

  it("Ctrl+A（Shift なし）では onAccountManager が呼ばれない", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "a",
        ctrlKey: true,
        shiftKey: false,
      }),
    );
    expect(props.onAccountManager).not.toHaveBeenCalled();
  });

  it("WebView から account_manager イベントを受信すると onAccountManager が呼ばれる", async () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    await act(async () => {
      capturedListenCallback?.({ payload: "account_manager" });
    });
    expect(props.onAccountManager).toHaveBeenCalledOnce();
  });

  it("Ctrl+, を押すと onAppSettings が呼ばれる", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: ",", ctrlKey: true }),
    );
    expect(props.onAppSettings).toHaveBeenCalledOnce();
  });

  it("WebView から app_settings イベントを受信すると onAppSettings が呼ばれる", async () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    await act(async () => {
      capturedListenCallback?.({ payload: "app_settings" });
    });
    expect(props.onAppSettings).toHaveBeenCalledOnce();
  });

  it("Ctrl+B を押すと onToggleTopBar が呼ばれる", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "b", ctrlKey: true }),
    );
    expect(props.onToggleTopBar).toHaveBeenCalledOnce();
  });

  it("WebView から toggle_top_bar イベントを受信すると onToggleTopBar が呼ばれる", async () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    await act(async () => {
      capturedListenCallback?.({ payload: "toggle_top_bar" });
    });
    expect(props.onToggleTopBar).toHaveBeenCalledOnce();
  });

  it("Ctrl+1 を押すと onJumpToColumn(0) が呼ばれる", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "1", ctrlKey: true }),
    );
    expect(props.onJumpToColumn).toHaveBeenCalledWith(0);
  });

  it("Ctrl+5 を押すと onJumpToColumn(4) が呼ばれる", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "5", ctrlKey: true }),
    );
    expect(props.onJumpToColumn).toHaveBeenCalledWith(4);
  });

  it("Ctrl+9 を押すと onJumpToColumn(8) が呼ばれる", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "9", ctrlKey: true }),
    );
    expect(props.onJumpToColumn).toHaveBeenCalledWith(8);
  });

  it("WebView から jump_column_1 イベントを受信すると onJumpToColumn(0) が呼ばれる", async () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    await act(async () => {
      capturedListenCallback?.({ payload: "jump_column_1" });
    });
    expect(props.onJumpToColumn).toHaveBeenCalledWith(0);
  });

  it("WebView から jump_column_9 イベントを受信すると onJumpToColumn(8) が呼ばれる", async () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    await act(async () => {
      capturedListenCallback?.({ payload: "jump_column_9" });
    });
    expect(props.onJumpToColumn).toHaveBeenCalledWith(8);
  });

  it("WebView から jump_column_0 イベントを受信しても onJumpToColumn が呼ばれない", async () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    await act(async () => {
      capturedListenCallback?.({ payload: "jump_column_0" });
    });
    expect(props.onJumpToColumn).not.toHaveBeenCalled();
  });

  it("disabled=true のとき jump_column_1 イベントを受信しても onJumpToColumn が呼ばれない", async () => {
    const props = makeProps({ disabled: true });
    renderHook(() => useKeyboardShortcuts(props));
    await act(async () => {
      capturedListenCallback?.({ payload: "jump_column_1" });
    });
    expect(props.onJumpToColumn).not.toHaveBeenCalled();
  });

  it("Ctrl+0 では onJumpToColumn が呼ばれない", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "0", ctrlKey: true }),
    );
    expect(props.onJumpToColumn).not.toHaveBeenCalled();
  });

  it("r キーを押すと onReloadColumn が呼ばれる", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "r", ctrlKey: false }),
    );
    expect(props.onReloadColumn).toHaveBeenCalledOnce();
  });

  it("r キー（大文字R）を押すと onReloadColumn が呼ばれる", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "R", ctrlKey: false }),
    );
    expect(props.onReloadColumn).toHaveBeenCalledOnce();
  });

  it("Ctrl+r では onReloadColumn が呼ばれない", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "r", ctrlKey: true }),
    );
    expect(props.onReloadColumn).not.toHaveBeenCalled();
  });

  it("input要素にフォーカス中は r キーを押しても onReloadColumn が呼ばれない", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "r", ctrlKey: false, bubbles: true }),
    );
    expect(props.onReloadColumn).not.toHaveBeenCalled();
    document.body.removeChild(input);
  });

  it("textarea要素にフォーカス中は r キーを押しても onReloadColumn が呼ばれない", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    const textarea = document.createElement("textarea");
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.dispatchEvent(
      new KeyboardEvent("keydown", { key: "r", ctrlKey: false, bubbles: true }),
    );
    expect(props.onReloadColumn).not.toHaveBeenCalled();
    document.body.removeChild(textarea);
  });

  it("disabled=true のとき r キーを押しても onReloadColumn が呼ばれない", () => {
    const props = makeProps({ disabled: true });
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "r", ctrlKey: false }),
    );
    expect(props.onReloadColumn).not.toHaveBeenCalled();
  });

  it("WebView から reload_column イベントを受信すると onReloadColumn が呼ばれる", async () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    await act(async () => {
      capturedListenCallback?.({ payload: "reload_column" });
    });
    expect(props.onReloadColumn).toHaveBeenCalledOnce();
  });

  it("disabled=true のとき reload_column イベントを受信しても onReloadColumn が呼ばれない", async () => {
    const props = makeProps({ disabled: true });
    renderHook(() => useKeyboardShortcuts(props));
    await act(async () => {
      capturedListenCallback?.({ payload: "reload_column" });
    });
    expect(props.onReloadColumn).not.toHaveBeenCalled();
  });

  it("? キーを押すと onToggleHelp が呼ばれる", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "?", ctrlKey: false }),
    );
    expect(props.onToggleHelp).toHaveBeenCalledOnce();
  });

  it("input要素にフォーカス中は ? キーを押しても onToggleHelp が呼ばれない", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "?", ctrlKey: false, bubbles: true }),
    );
    expect(props.onToggleHelp).not.toHaveBeenCalled();
    document.body.removeChild(input);
  });

  it("disabled=true のとき ? キーを押しても onToggleHelp が呼ばれない", () => {
    const props = makeProps({ disabled: true });
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "?", ctrlKey: false }),
    );
    expect(props.onToggleHelp).not.toHaveBeenCalled();
  });

  it("WebView から show_shortcut_help イベントを受信すると onToggleHelp が呼ばれる", async () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    await act(async () => {
      capturedListenCallback?.({ payload: "show_shortcut_help" });
    });
    expect(props.onToggleHelp).toHaveBeenCalledOnce();
  });
});

describe("useKeyboardShortcuts（macOS）", () => {
  beforeEach(() => {
    capturedListenCallback = null;
    mockUnlisten.mockReset();
  });

  function press(init: KeyboardEventInit, target: EventTarget = window): void {
    target.dispatchEvent(
      new KeyboardEvent("keydown", { bubbles: true, ...init }),
    );
  }

  const handlerOf = {
    t: "onComposeTweet",
    l: "onOpenLinkPopup",
    n: "onAddColumn",
    ",": "onAppSettings",
    b: "onToggleTopBar",
    r: "onReloadColumn",
  } as const;

  it.each(Object.entries(handlerOf))(
    "macOS では ⌘%s でアプリのショートカットが動く",
    (key, handler) => {
      const props = makeProps({ isMac: true });
      renderHook(() => useKeyboardShortcuts(props));
      press({ key, metaKey: true });
      expect(props[handler]).toHaveBeenCalledOnce();
    },
  );

  it("macOS では ⌘⇧A でアカウント管理が開く", () => {
    const props = makeProps({ isMac: true });
    renderHook(() => useKeyboardShortcuts(props));
    press({ key: "A", metaKey: true, shiftKey: true });
    expect(props.onAccountManager).toHaveBeenCalledOnce();
  });

  it("macOS では ⌘3 で3番目のカラムへ移動する", () => {
    const props = makeProps({ isMac: true });
    renderHook(() => useKeyboardShortcuts(props));
    press({ key: "3", metaKey: true });
    expect(props.onJumpToColumn).toHaveBeenCalledWith(2);
  });

  it.each([
    ["⌃T", { key: "t", ctrlKey: true }],
    ["⌃3", { key: "3", ctrlKey: true }],
    ["⌃R", { key: "r", ctrlKey: true }],
    ["⌃⌘T", { key: "t", ctrlKey: true, metaKey: true }],
  ])("macOS では %s を押してもアプリのショートカットは動かない", (_n, init) => {
    const props = makeProps({ isMac: true });
    renderHook(() => useKeyboardShortcuts(props));
    press(init);
    for (const fn of Object.values(props)) {
      if (typeof fn === "function") expect(fn).not.toHaveBeenCalled();
    }
  });

  it.each([
    ["⌥R", { key: "r", altKey: true }],
    ["⌥?", { key: "?", altKey: true }],
    ["⌘?", { key: "?", metaKey: true }],
  ])("macOS では %s（入力欄にフォーカス無し）は動かない", (_n, init) => {
    const props = makeProps({ isMac: true });
    renderHook(() => useKeyboardShortcuts(props));
    press(init);
    expect(props.onReloadColumn).not.toHaveBeenCalled();
    expect(props.onToggleHelp).not.toHaveBeenCalled();
  });

  it.each([
    ["R", { key: "R" }, "onReloadColumn"],
    ["⇧R", { key: "R", shiftKey: true }, "onReloadColumn"],
    ["?", { key: "?", shiftKey: true }, "onToggleHelp"],
  ] as const)("macOS でも修飾キー無しの %s が動く", (_n, init, handler) => {
    const props = makeProps({ isMac: true });
    renderHook(() => useKeyboardShortcuts(props));
    press(init);
    expect(props[handler]).toHaveBeenCalledOnce();
  });

  it.each([
    ["⌘T", { key: "t", metaKey: true }, "onComposeTweet"],
    ["⌘R", { key: "r", metaKey: true }, "onReloadColumn"],
  ] as const)(
    "macOS では入力欄にフォーカスがあっても %s が動く",
    (_n, init, handler) => {
      const props = makeProps({ isMac: true });
      renderHook(() => useKeyboardShortcuts(props));
      const input = document.createElement("input");
      document.body.appendChild(input);
      press(init, input);
      document.body.removeChild(input);
      expect(props[handler]).toHaveBeenCalledOnce();
    },
  );

  it("macOS では入力欄にフォーカスがあると修飾キー無しの R は動かない", () => {
    const props = makeProps({ isMac: true });
    renderHook(() => useKeyboardShortcuts(props));
    const input = document.createElement("input");
    document.body.appendChild(input);
    press({ key: "r" }, input);
    document.body.removeChild(input);
    expect(props.onReloadColumn).not.toHaveBeenCalled();
  });
});

describe("useKeyboardShortcuts（macOS 以外）", () => {
  beforeEach(() => {
    capturedListenCallback = null;
  });

  it.each([
    ["Ctrl+T", { key: "t", ctrlKey: true }, "onComposeTweet", 1],
    ["Win+T", { key: "t", metaKey: true }, "onComposeTweet", 0],
    ["Ctrl+R", { key: "r", ctrlKey: true }, "onReloadColumn", 0],
    [
      "Alt+R（現状どおり動く）",
      { key: "r", altKey: true },
      "onReloadColumn",
      1,
    ],
  ] as const)("macOS 以外では %s", (_n, init, handler, times) => {
    const props = makeProps({ isMac: false });
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(new KeyboardEvent("keydown", init));
    expect(props[handler]).toHaveBeenCalledTimes(times);
  });

  it("Ctrl+3 で3番目のカラムへ移動する", () => {
    const props = makeProps();
    renderHook(() => useKeyboardShortcuts(props));
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "3", ctrlKey: true }),
    );
    expect(props.onJumpToColumn).toHaveBeenCalledWith(2);
  });
});
