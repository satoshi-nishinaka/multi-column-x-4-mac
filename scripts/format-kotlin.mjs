/**
 * Android（Kotlin）の ktlintFormat を OS に合わせて実行する
 * @module format-kotlin
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ANDROID_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "src-tauri",
  "gen",
  "android",
);

/**
 * OS とラッパーの有無から実行コマンドを決める。
 * Windows は gradlew.bat（.bat の実行に shell が必要）、それ以外は実行権限に依存しないよう `sh gradlew` で呼ぶ。
 *
 * @param {string} platform process.platform 相当
 * @param {(fileName: string) => boolean} exists android ディレクトリ内のファイル有無
 * @returns {{ command: string; args: string[]; shell: boolean } | { skipReason: string }}
 */
export function resolveFormatKotlinCommand(platform, exists) {
  if (platform === "win32") {
    if (!exists("gradlew.bat")) {
      return {
        skipReason: "gradlew.bat が無いため ktlintFormat をスキップします",
      };
    }
    return { command: "gradlew.bat", args: ["ktlintFormat"], shell: true };
  }
  if (!exists("gradlew")) {
    return { skipReason: "gradlew が無いため ktlintFormat をスキップします" };
  }
  return { command: "sh", args: ["gradlew", "ktlintFormat"], shell: false };
}

function main() {
  const resolved = resolveFormatKotlinCommand(process.platform, (name) =>
    fs.existsSync(path.join(ANDROID_DIR, name)),
  );
  if ("skipReason" in resolved) {
    console.log(`format:kotlin: ${resolved.skipReason}`);
    return 0;
  }
  const result = spawnSync(resolved.command, resolved.args, {
    cwd: ANDROID_DIR,
    stdio: "inherit",
    shell: resolved.shell,
  });
  if (result.error) {
    console.error(`format:kotlin: ${result.error.message}`);
    return 1;
  }
  return result.status ?? 1;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exit(main());
}
