import React from "react";
import { useTranslation } from "react-i18next";
import { formatPrimaryShortcut } from "@/lib/formatShortcut";
import { joinClassNames } from "@/lib/joinClassNames";
import LinkIcon from "../../assets/icons/link.svg?react";
import PencilIcon from "../../assets/icons/pencil.svg?react";
import PersonIcon from "../../assets/icons/person.svg?react";
import PlusIcon from "../../assets/icons/plus.svg?react";
import RefreshIcon from "../../assets/icons/refresh.svg?react";
import SettingsIcon from "../../assets/icons/settings.svg?react";
import type { Account, ApiRateLimitBucket, Column } from "../../types";
import { ApiRateLimitIndicator } from "../ApiRateLimitIndicator/ApiRateLimitIndicator";
import { AutoReloadPauseIndicator } from "../AutoReloadPauseIndicator/AutoReloadPauseIndicator";
import { SortableColumnGroups } from "./SortableColumnGroups";
import styles from "./TopBar.module.scss";

interface ToolbarButtonProps {
  baseClassName: string;
  expanded: boolean;
  onClick: () => void;
  title: string;
  Icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  iconTestId: string;
  label: string;
  disabled?: boolean;
}

const ToolbarButton: React.FC<ToolbarButtonProps> = ({
  baseClassName,
  expanded,
  onClick,
  title,
  Icon,
  iconTestId,
  label,
  disabled,
}) => (
  <button
    type="button"
    className={joinClassNames(baseClassName, expanded && styles.btnExpanded)}
    onClick={onClick}
    disabled={disabled}
    // 展開時は見えているラベルが名前になる。折りたたみ時はアイコンだけなので title を名前にする
    aria-label={expanded ? undefined : title}
    title={title}
  >
    <Icon
      width={16}
      height={16}
      data-testid={iconTestId}
      className={styles.icon}
    />
    {expanded && <span className={styles.label}>{label}</span>}
  </button>
);

/** ショートカット付きのツールチップ。macOS は ⌘ 表記にする */
function useShortcutTitles(isMac: boolean) {
  const { t } = useTranslation();
  const shortcut = (key: string, shift = false) => ({
    shortcut: formatPrimaryShortcut(key, isMac, shift),
  });
  return {
    compose: t("topbar:compose.title", shortcut("T")),
    linkPopup: t("topbar:linkPopup.title", shortcut("L")),
    addColumn: t("topbar:addColumn.title", shortcut("N")),
    accounts: t("topbar:accounts.title", shortcut("A", true)),
    settings: t("topbar:settings.title", shortcut(",")),
    collapse: t("topbar:collapse", shortcut("B")),
    expand: t("topbar:expand", shortcut("B")),
  };
}

interface TopBarProps {
  columns: Column[];
  accounts: Account[];
  expanded: boolean;
  onToggleExpand: () => void;
  onAddColumn: () => void;
  onAccountManager: () => void;
  onAppSettings: () => void;
  onReloadAll: () => void;
  /** 全カラム更新を受け付けない間（実行中・完了直後）は true */
  reloadAllDisabled: boolean;
  onComposeTweet: () => void;
  onOpenLinkPopup: () => void;
  onJumpToColumn: (columnId: string) => void;
  onClose: (columnId: string) => void;
  onReorderColumnGroup: (fromIdx: number, toIdx: number) => void;
  apiRateLimitMonitorEnabled: boolean;
  apiRateLimits: Record<string, Record<string, ApiRateLimitBucket>>;
  onApiRateLimitPopoverOpenChange: (isOpen: boolean) => void;
  onAutoReloadPausePopoverOpenChange: (isOpen: boolean) => void;
  /** macOS のとき、ツールチップのショートカットを ⌘ 表記にする */
  isMac?: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  columns,
  accounts,
  expanded,
  onToggleExpand,
  onAddColumn,
  onAccountManager,
  onAppSettings,
  onReloadAll,
  reloadAllDisabled,
  onComposeTweet,
  onOpenLinkPopup,
  onJumpToColumn,
  onClose,
  onReorderColumnGroup,
  apiRateLimitMonitorEnabled,
  apiRateLimits,
  onApiRateLimitPopoverOpenChange,
  onAutoReloadPausePopoverOpenChange,
  isMac = false,
}) => {
  const { t } = useTranslation();
  const titles = useShortcutTitles(isMac);
  const columnGroups = (variant: "collapsed" | "expanded") => (
    <SortableColumnGroups
      variant={variant}
      columns={columns}
      accounts={accounts}
      onJumpToColumn={onJumpToColumn}
      onClose={onClose}
      onReorderColumnGroup={onReorderColumnGroup}
      isMac={isMac}
    />
  );
  const toggleLabel = expanded ? titles.collapse : titles.expand;
  return (
    <nav
      className={joinClassNames(styles.topbar, expanded && styles.expanded)}
      aria-label={t("topbar:label")}
    >
      <div className={styles.row1}>
        <div className={styles.actions}>
          <ToolbarButton
            baseClassName={styles.composeBtn}
            expanded={expanded}
            onClick={onComposeTweet}
            title={titles.compose}
            Icon={PencilIcon}
            iconTestId="icon-pencil"
            label={t("topbar:compose.label")}
          />
          <ToolbarButton
            baseClassName={styles.btn}
            expanded={expanded}
            onClick={onOpenLinkPopup}
            title={titles.linkPopup}
            Icon={LinkIcon}
            iconTestId="icon-link"
            label={t("topbar:linkPopup.label")}
          />
          <ToolbarButton
            baseClassName={styles.btn}
            expanded={expanded}
            onClick={onAddColumn}
            title={titles.addColumn}
            Icon={PlusIcon}
            iconTestId="icon-plus"
            label={t("topbar:addColumn.label")}
          />
          <ToolbarButton
            baseClassName={styles.btn}
            expanded={expanded}
            onClick={onAccountManager}
            title={titles.accounts}
            Icon={PersonIcon}
            iconTestId="icon-person"
            label={t("topbar:accounts.label")}
          />
          <ToolbarButton
            baseClassName={styles.btn}
            expanded={expanded}
            onClick={onAppSettings}
            title={titles.settings}
            Icon={SettingsIcon}
            iconTestId="icon-settings"
            label={t("topbar:settings.label")}
          />
          <ToolbarButton
            baseClassName={styles.btn}
            expanded={expanded}
            onClick={onReloadAll}
            disabled={reloadAllDisabled}
            title={
              reloadAllDisabled
                ? t("topbar:reloadAll.waiting")
                : t("topbar:reloadAll.title")
            }
            Icon={RefreshIcon}
            iconTestId="icon-refresh"
            label={t("topbar:reloadAll.label")}
          />
          {apiRateLimitMonitorEnabled && (
            <ApiRateLimitIndicator
              accounts={accounts}
              apiRateLimits={apiRateLimits}
              onOpenChange={onApiRateLimitPopoverOpenChange}
            />
          )}
          <AutoReloadPauseIndicator
            accounts={accounts}
            onOpenChange={onAutoReloadPausePopoverOpenChange}
          />
        </div>

        {!expanded && (
          <>
            <div className={styles.divider} />
            <div
              className={styles.columnList}
              role="group"
              aria-label={t("topbar:columnListLabel")}
            >
              {columnGroups("collapsed")}
            </div>
          </>
        )}

        <div className={styles.spacer} />

        <button
          type="button"
          className={styles.toggleBtn}
          onClick={onToggleExpand}
          aria-label={toggleLabel}
          aria-expanded={expanded}
          title={toggleLabel}
        >
          {expanded ? "▲" : "▼"}
        </button>
      </div>

      {expanded && (
        <div
          className={styles.row2}
          data-testid="topbar-row2"
          role="group"
          aria-label={t("topbar:columnListLabel")}
        >
          {columnGroups("expanded")}
        </div>
      )}
    </nav>
  );
};
