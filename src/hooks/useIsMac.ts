import { platform } from "@tauri-apps/plugin-os";
import { useMemo } from "react";

/** デスクトップの macOS か（ショートカットの判定と表記の出し分け）。platform() は同期で読める */
export function useIsMac(isMobile: boolean): boolean {
  return useMemo(() => {
    try {
      return !isMobile && platform() === "macos";
    } catch {
      return false;
    }
  }, [isMobile]);
}
