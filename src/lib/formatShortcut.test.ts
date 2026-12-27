import { describe, expect, it } from "vitest";
import { formatPrimaryShortcut } from "./formatShortcut";

describe("formatPrimaryShortcut", () => {
  describe("macOS 以外（現状の表記のまま）", () => {
    it.each([
      ["T", false, "Ctrl+T"],
      ["L", false, "Ctrl+L"],
      ["N", false, "Ctrl+N"],
      ["A", true, "Ctrl+Shift+A"],
      [",", false, "Ctrl+,"],
      ["B", false, "Ctrl+B"],
      ["1〜9", false, "Ctrl+1〜9"],
      ["3", false, "Ctrl+3"],
    ])("%s（Shift=%s）は %s になる", (key, shift, expected) => {
      expect(formatPrimaryShortcut(key, false, shift)).toBe(expected);
    });
  });

  describe("macOS", () => {
    it.each([
      ["T", false, "⌘T"],
      ["A", true, "⌘⇧A"],
      [",", false, "⌘,"],
      ["B", false, "⌘B"],
      ["1〜9", false, "⌘1〜9"],
      ["3", false, "⌘3"],
    ])("%s（Shift=%s）は %s になる", (key, shift, expected) => {
      expect(formatPrimaryShortcut(key, true, shift)).toBe(expected);
    });
  });
});
