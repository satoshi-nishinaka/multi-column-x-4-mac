import { platform } from "@tauri-apps/plugin-os";
import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useIsMac } from "./useIsMac";

vi.mock("@tauri-apps/plugin-os", () => ({ platform: vi.fn() }));

describe("useIsMac", () => {
  beforeEach(() => {
    vi.mocked(platform).mockReset();
  });

  it("デスクトップの macOS では true になる", () => {
    vi.mocked(platform).mockReturnValue("macos");
    expect(renderHook(() => useIsMac(false)).result.current).toBe(true);
  });

  it.each(["windows", "linux", "android", "ios"] as const)(
    "%s では false になる",
    (name) => {
      vi.mocked(platform).mockReturnValue(name);
      expect(renderHook(() => useIsMac(false)).result.current).toBe(false);
    },
  );

  it("モバイルのときは platform が macos でも false になる", () => {
    vi.mocked(platform).mockReturnValue("macos");
    expect(renderHook(() => useIsMac(true)).result.current).toBe(false);
  });

  it("platform が例外を投げても false になる", () => {
    vi.mocked(platform).mockImplementation(() => {
      throw new Error("no tauri");
    });
    expect(renderHook(() => useIsMac(false)).result.current).toBe(false);
  });
});
