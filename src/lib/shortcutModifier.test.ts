import { describe, expect, it } from "vitest";
import { resolveShortcutScope } from "./shortcutModifier";

type Mods = { ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean };

function scope(mods: Mods, isMac: boolean) {
  return resolveShortcutScope(
    { ctrlKey: false, metaKey: false, altKey: false, ...mods },
    isMac,
  );
}

describe("resolveShortcutScope", () => {
  describe("macOS", () => {
    it.each([
      ["⌘ だけ", { metaKey: true }, "primary"],
      ["⌘⌥", { metaKey: true, altKey: true }, "primary"],
      ["⌃", { ctrlKey: true }, "none"],
      ["⌃⌘", { ctrlKey: true, metaKey: true }, "none"],
      ["⌃⌥", { ctrlKey: true, altKey: true }, "none"],
      ["⌥", { altKey: true }, "none"],
      ["修飾キー無し", {}, "plain"],
    ] as const)("%s は %s の扱いになる", (_name, mods, expected) => {
      expect(scope(mods, true)).toBe(expected);
    });
  });

  describe("macOS 以外", () => {
    it.each([
      ["Ctrl", { ctrlKey: true }, "primary"],
      ["Ctrl+Alt", { ctrlKey: true, altKey: true }, "primary"],
      ["Win(Meta)", { metaKey: true }, "plain"],
      ["Alt", { altKey: true }, "plain"],
      ["修飾キー無し", {}, "plain"],
    ] as const)("%s は %s の扱いになる（現状どおり）", (_n, mods, expected) => {
      expect(scope(mods, false)).toBe(expected);
    });
  });
});
