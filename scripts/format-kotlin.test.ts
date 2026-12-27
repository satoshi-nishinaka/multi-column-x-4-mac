import { describe, expect, it } from "vitest";
import { resolveFormatKotlinCommand } from "./format-kotlin.mjs";

describe("resolveFormatKotlinCommand", () => {
  it("Windows では gradlew.bat を shell 経由で呼ぶ", () => {
    expect(resolveFormatKotlinCommand("win32", () => true)).toEqual({
      command: "gradlew.bat",
      args: ["ktlintFormat"],
      shell: true,
    });
  });

  it("macOS では実行権限に依存せず sh gradlew で呼ぶ", () => {
    expect(resolveFormatKotlinCommand("darwin", () => true)).toEqual({
      command: "sh",
      args: ["gradlew", "ktlintFormat"],
      shell: false,
    });
  });

  it("Linux でも sh gradlew で呼ぶ", () => {
    expect(resolveFormatKotlinCommand("linux", () => true)).toEqual({
      command: "sh",
      args: ["gradlew", "ktlintFormat"],
      shell: false,
    });
  });

  it("macOS / Linux で gradlew が無ければスキップ理由を返す", () => {
    const result = resolveFormatKotlinCommand("darwin", () => false);
    expect(result).toHaveProperty("skipReason");
    expect(result).not.toHaveProperty("command");
  });

  it("Windows で gradlew.bat が無ければスキップ理由を返す", () => {
    const result = resolveFormatKotlinCommand(
      "win32",
      (name) => name === "gradlew",
    );
    expect(result).toHaveProperty("skipReason");
  });

  it("Windows は gradlew.bat、それ以外は gradlew の有無だけを見る", () => {
    expect(
      resolveFormatKotlinCommand("win32", (name) => name === "gradlew.bat"),
    ).toHaveProperty("command");
    expect(
      resolveFormatKotlinCommand("linux", (name) => name === "gradlew"),
    ).toHaveProperty("command");
  });
});
