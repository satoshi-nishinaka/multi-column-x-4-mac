// column_focus.ts は IIFE のため、import 時に実行される。モジュールを読み直して
// window.__mcxIsMac の有無ごとの挙動を検証する。
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const invokeMock = vi.fn((_cmd: string, _args?: Record<string, unknown>) =>
  Promise.resolve<unknown>(undefined),
);

// 読み込みごとに window へ登録されたリスナーを記録し、テストの終わりに外す
const registered: Array<[string, EventListenerOrEventListenerObject]> = [];
const realAdd = window.addEventListener.bind(window);
vi.spyOn(window, "addEventListener").mockImplementation(((
  type: string,
  listener: EventListenerOrEventListenerObject,
  options?: boolean | AddEventListenerOptions,
) => {
  registered.push([type, listener]);
  realAdd(type, listener, options);
}) as typeof window.addEventListener);

async function load(isMac: boolean | undefined): Promise<void> {
  vi.resetModules();
  window.__TAURI__ = { core: { invoke: invokeMock } };
  if (isMac === undefined) delete window.__mcxIsMac;
  else window.__mcxIsMac = isMac;
  await import("./column_focus");
}

describe("inject/column_focus", () => {
  beforeEach(() => invokeMock.mockClear());
  afterEach(() => {
    delete window.__mcxIsMac;
    for (const [type, listener] of registered.splice(0)) {
      window.removeEventListener(type, listener);
    }
  });

  it("macOS ではウィンドウがフォーカスを得ると引数なしでフォーカスを通知する", async () => {
    await load(true);
    window.dispatchEvent(new Event("focus"));
    expect(invokeMock).toHaveBeenCalledTimes(1);
    expect(invokeMock).toHaveBeenCalledWith("report_column_focus");
  });

  it("要素のフォーカス（キャプチャ段階で window に届くもの）では通知しない", async () => {
    await load(true);
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    input.dispatchEvent(new Event("focus"));
    expect(invokeMock).not.toHaveBeenCalled();
  });
});

describe("inject/column_focus（macOS 以外）", () => {
  afterEach(() => {
    for (const [type, listener] of registered.splice(0)) {
      window.removeEventListener(type, listener);
    }
  });

  it("macOS 判定が無いときはフォーカスを通知しない", async () => {
    invokeMock.mockClear();
    await load(undefined);
    window.dispatchEvent(new Event("focus"));
    expect(invokeMock).not.toHaveBeenCalled();
  });
});
