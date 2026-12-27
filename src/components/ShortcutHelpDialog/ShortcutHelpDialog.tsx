import React, { useId } from "react";
import { useTranslation } from "react-i18next";
import { ModalDialog } from "@/components/ModalDialog/ModalDialog";
import { useIsMac } from "@/hooks/useIsMac";
import { formatPrimaryShortcut } from "@/lib/formatShortcut";
import styles from "./ShortcutHelpDialog.module.scss";

interface ShortcutHelpDialogProps {
  onClose: () => void;
  /** 指定すると OS の判定の代わりに使う（Story・テスト用）。macOS のとき Ctrl を使うショートカットを ⌘ 表記にする */
  isMac?: boolean;
}

type ShortcutId =
  | "createPost"
  | "openUrlPopup"
  | "addColumn"
  | "manageAccounts"
  | "appSettings"
  | "toggleToolbar"
  | "jumpToColumn"
  | "reloadFocusedColumn"
  | "showHelp";

interface ShortcutEntry {
  /** 主修飾キー併用のときはキー部分（"T" など）、修飾キー無しのときはそのままの表記 */
  key: string;
  /** 主修飾キー（macOS は ⌘、それ以外は Ctrl）併用か */
  primary: boolean;
  shift?: boolean;
  id: ShortcutId;
}

const SHORTCUTS: ShortcutEntry[] = [
  { key: "T", primary: true, id: "createPost" },
  { key: "L", primary: true, id: "openUrlPopup" },
  { key: "N", primary: true, id: "addColumn" },
  { key: "A", primary: true, shift: true, id: "manageAccounts" },
  { key: ",", primary: true, id: "appSettings" },
  { key: "B", primary: true, id: "toggleToolbar" },
  { key: "1〜9", primary: true, id: "jumpToColumn" },
  { key: "r", primary: false, id: "reloadFocusedColumn" },
  { key: "?", primary: false, id: "showHelp" },
];

export const ShortcutHelpDialog: React.FC<ShortcutHelpDialogProps> = ({
  onClose,
  isMac: isMacOverride,
}) => {
  const detectedMac = useIsMac(false);
  const isMac = isMacOverride ?? detectedMac;
  const { t } = useTranslation();
  const titleId = useId();

  return (
    <ModalDialog
      className={styles.overlay}
      aria-labelledby={titleId}
      onEscape={onClose}
    >
      <div className={styles.dialog}>
        <h2 id={titleId} className={styles.title}>
          {t("dialogs:shortcutHelp.title")}
        </h2>

        <ul className={styles.list}>
          {SHORTCUTS.map((shortcut) => (
            <li key={shortcut.id} className={styles.item}>
              <kbd className={styles.keys}>
                {shortcut.primary
                  ? formatPrimaryShortcut(shortcut.key, isMac, shortcut.shift)
                  : shortcut.key}
              </kbd>
              <span className={styles.description}>
                {t(`dialogs:shortcutHelp.items.${shortcut.id}`)}
              </span>
            </li>
          ))}
        </ul>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.closeBtn}
            data-autofocus
            onClick={onClose}
          >
            {t("dialogs:shortcutHelp.close")}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
};
