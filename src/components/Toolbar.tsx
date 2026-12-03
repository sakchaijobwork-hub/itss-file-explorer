import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  RotateCw,
  Grid2x2,
  List,
  Rows3,
  Columns3,
  FolderPlus,
  FilePlus,
  Pencil,
  Trash2,
  Copy,
  Scissors,
  Clipboard,
  Sun,
  Moon,
  Eye,
  EyeOff,
  Search,
  X,
  FileSearch,
  LayoutGrid,
  Columns2,
  Copy as CopyIcon,
  HardDrive,
  Terminal,
  Clock,
  Command,
} from "lucide-react";
import clsx from "clsx";
import { useFileStore } from "@/store/useFileStore";
import { useUiStore } from "@/store/useUiStore";
import { useFileOperations } from "@/hooks/useFileOperations";

type RibbonTab = "home" | "view" | "tools";

// Per-action icon colors. Toggle/active buttons (view layout, hidden files,
// panes, etc.) pass `undefined` while active so the existing accent
// highlight (inherited via currentColor) still wins.
const ICON_COLOR = {
  folder: "#D98A2B",
  file: "#4B7BE0",
  copy: "#4B7BE0",
  cut: "#E2703A",
  paste: "#3FA66B",
  rename: "#8B6FD9",
  trash: "#D9534F",
  layout: "#4B7BE0",
  arrange: "#3A7D79",
  panes: "#4B7BE0",
  duplicates: "#8B6FD9",
  storage: "#E2703A",
  recents: "#4B7BE0",
  terminal: "#4A5568",
  nav: "#5B6472",
  refresh: "#3A7D79",
  search: "#3A7D79",
  sun: "#D98A2B",
  moon: "#6366F1",
  command: "#6366F1",
} as const;

function QuickButton({
  onClick,
  disabled,
  title,
  active,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  title: string;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={clsx(
        "flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors",
        disabled
          ? "cursor-default opacity-30"
          : "hover:bg-black/[0.04] dark:hover:bg-white/[0.06]",
        active && "bg-accent/10 text-accent ring-1 ring-inset ring-accent/30"
      )}
    >
      {children}
    </button>
  );
}

function RibbonButton({
  onClick,
  disabled,
  active,
  icon,
  label,
}: {
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      className={clsx(
        "flex h-12 w-[54px] shrink-0 flex-col items-center justify-center gap-1 rounded-md text-center text-[10px] leading-tight transition-colors",
        disabled
          ? "cursor-default opacity-30"
          : "hover:bg-black/[0.04] dark:hover:bg-white/[0.06]",
        active
          ? "bg-accent/10 text-accent ring-1 ring-inset ring-accent/40"
          : "text-gray-600 dark:text-gray-300"
      )}
    >
      {icon}
      <span className="px-0.5">{label}</span>
    </button>
  );
}

function RibbonRowButton({
  onClick,
  active,
  icon,
  label,
}: {
  onClick: () => void;
  active?: boolean;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "flex h-6 items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 text-[11.5px] transition-colors",
        active
          ? "bg-accent/10 text-accent ring-1 ring-inset ring-accent/30"
          : "text-gray-700 hover:bg-black/[0.04] dark:text-gray-300 dark:hover:bg-white/[0.06]"
      )}
    >
      {icon}
      {label}
    </button>
  );
}

// Word's Mac ribbon groups controls with spacing and hairline dividers
// alone — no caption under each cluster — so this intentionally renders
// no label, unlike the classic Windows-ribbon group-name convention.
function RibbonGroup({ children }: { children: React.ReactNode }) {
  return <div className="flex shrink-0 items-center gap-0.5 px-1.5">{children}</div>;
}

function RibbonDivider() {
  return <div className="mx-0.5 w-px shrink-0 self-stretch bg-black/10 dark:bg-white/10" />;
}

function RibbonTabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "relative px-3 text-[12.5px] tracking-tight transition-colors",
        active
          ? "font-semibold text-accent"
          : "font-medium text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
      )}
    >
      {children}
      {active && <span className="absolute inset-x-3 -bottom-px h-[2.5px] bg-accent" />}
    </button>
  );
}

export function Toolbar() {
  const [activeTab, setActiveTab] = useState<RibbonTab>("home");

  const goBack = useFileStore((s) => s.goBack);
  const goForward = useFileStore((s) => s.goForward);
  const goUp = useFileStore((s) => s.goUp);
  const canGoBack = useFileStore((s) => s.canGoBack());
  const canGoForward = useFileStore((s) => s.canGoForward());
  const viewMode = useFileStore((s) => s.viewMode);
  const setViewMode = useFileStore((s) => s.setViewMode);
  const showHidden = useFileStore((s) => s.showHidden);
  const toggleHidden = useFileStore((s) => s.toggleHidden);
  const groupByKind = useFileStore((s) => s.groupByKind);
  const toggleGroupByKind = useFileStore((s) => s.toggleGroupByKind);
  const theme = useFileStore((s) => s.theme);
  const toggleTheme = useFileStore((s) => s.toggleTheme);
  const selectedPaths = useFileStore((s) => s.selectedPaths);
  const startRename = useFileStore((s) => s.startRename);
  const clipboard = useFileStore((s) => s.clipboard);
  const searchQuery = useFileStore((s) => s.searchQuery);
  const setSearchQuery = useFileStore((s) => s.setSearchQuery);
  const activeFileTab = useFileStore((s) => s.tabs.find((t) => t.id === s.activeTabId));

  const dualPane = useUiStore((s) => s.dualPane);
  const gridIconSize = useUiStore((s) => s.gridIconSize);
  const setGridIconSize = useUiStore((s) => s.setGridIconSize);
  const toggleDualPane = useUiStore((s) => s.toggleDualPane);
  const previewOpen = useUiStore((s) => s.previewOpen);
  const togglePreview = useUiStore((s) => s.togglePreview);
  const openModal = useUiStore((s) => s.openModal);
  const setCommandPaletteOpen = useUiStore((s) => s.setCommandPaletteOpen);

  const { copySelection, cutSelection, paste, deleteSelection, createNewFolder, createNewFile } =
    useFileOperations();

  const hasSelection = selectedPaths.size > 0;
  const hasSingleSelection = selectedPaths.size === 1;

  const refresh = () => {
    if (activeFileTab) window.fileAPI.readDir(activeFileTab.path);
  };

  const iconSm = "h-4 w-4";
  const iconLg = "h-5 w-5";

  return (
    <div className="no-drag border-b border-black/5 bg-panel-light dark:border-white/5 dark:bg-panel-dark">
      {/* Quick access row — navigation, search, and the controls used constantly */}
      <div className="flex h-8 items-center gap-1 border-b border-black/5 px-2 dark:border-white/5">
        <QuickButton onClick={goBack} disabled={!canGoBack} title="Back">
          <ChevronLeft className={iconSm} color={ICON_COLOR.nav} />
        </QuickButton>
        <QuickButton onClick={goForward} disabled={!canGoForward} title="Forward">
          <ChevronRight className={iconSm} color={ICON_COLOR.nav} />
        </QuickButton>
        <QuickButton onClick={goUp} title="Up">
          <ChevronUp className={iconSm} color={ICON_COLOR.nav} />
        </QuickButton>
        <QuickButton onClick={refresh} title="Refresh">
          <RotateCw className="h-3.5 w-3.5" color={ICON_COLOR.refresh} />
        </QuickButton>

        <div className="flex-1" />

        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search in this folder"
            className={clsx(
              "h-6 w-full rounded-md bg-black/5 pl-7 text-xs outline-none placeholder:text-gray-400 focus:bg-black/10 dark:bg-white/5 dark:focus:bg-white/10",
              searchQuery ? "pr-6" : "pr-2"
            )}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              title="Clear search"
              className="absolute right-1.5 top-1/2 flex h-4 w-4 -translate-y-1/2 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600"
            >
              <X className="h-2.5 w-2.5" strokeWidth={3} />
            </button>
          )}
        </div>
        <QuickButton onClick={() => openModal("contentSearch")} title="Search File Contents (⌘⇧F)">
          <FileSearch className={iconSm} color={ICON_COLOR.search} />
        </QuickButton>

        <div className="mx-1 h-5 w-px bg-black/10 dark:bg-white/10" />

        <QuickButton onClick={toggleTheme} title="Toggle Theme">
          {theme === "dark" ? (
            <Sun className={iconSm} color={ICON_COLOR.sun} />
          ) : (
            <Moon className={iconSm} color={ICON_COLOR.moon} />
          )}
        </QuickButton>
        <QuickButton onClick={() => setCommandPaletteOpen(true)} title="Command Palette (⌘K)">
          <Command className={iconSm} color={ICON_COLOR.command} />
        </QuickButton>
      </div>

      {/* Ribbon tabs */}
      <div className="flex h-7 items-stretch gap-0.5 border-b border-black/5 px-2 dark:border-white/5">
        <RibbonTabButton active={activeTab === "home"} onClick={() => setActiveTab("home")}>
          Home
        </RibbonTabButton>
        <RibbonTabButton active={activeTab === "view"} onClick={() => setActiveTab("view")}>
          View
        </RibbonTabButton>
        <RibbonTabButton active={activeTab === "tools"} onClick={() => setActiveTab("tools")}>
          Tools
        </RibbonTabButton>
      </div>

      {/* Ribbon body */}
      <div className="flex h-16 items-center gap-0.5 overflow-x-auto bg-surface-light px-1.5 py-1 dark:bg-surface-dark">
        {activeTab === "home" && (
          <>
            <RibbonGroup>
              <RibbonButton
                onClick={createNewFolder}
                icon={<FolderPlus className={iconLg} color={ICON_COLOR.folder} />}
                label="New Folder"
              />
              <RibbonButton
                onClick={createNewFile}
                icon={<FilePlus className={iconLg} color={ICON_COLOR.file} />}
                label="New File"
              />
            </RibbonGroup>
            <RibbonDivider />
            <RibbonGroup>
              <RibbonButton
                onClick={copySelection}
                disabled={!hasSelection}
                icon={<Copy className={iconLg} color={ICON_COLOR.copy} />}
                label="Copy"
              />
              <RibbonButton
                onClick={cutSelection}
                disabled={!hasSelection}
                icon={<Scissors className={iconLg} color={ICON_COLOR.cut} />}
                label="Cut"
              />
              <RibbonButton
                onClick={() => paste()}
                disabled={clipboard.paths.length === 0}
                icon={<Clipboard className={iconLg} color={ICON_COLOR.paste} />}
                label="Paste"
              />
            </RibbonGroup>
            <RibbonDivider />
            <RibbonGroup>
              <RibbonButton
                onClick={() => {
                  const [path] = selectedPaths;
                  if (path) startRename(path);
                }}
                disabled={!hasSingleSelection}
                icon={<Pencil className={iconLg} color={ICON_COLOR.rename} />}
                label="Rename"
              />
              <RibbonButton
                onClick={() => deleteSelection(false)}
                disabled={!hasSelection}
                icon={<Trash2 className={iconLg} color={ICON_COLOR.trash} />}
                label="Trash"
              />
            </RibbonGroup>
          </>
        )}

        {activeTab === "view" && (
          <>
            <RibbonGroup>
              <RibbonButton
                onClick={() => setViewMode("grid")}
                active={viewMode === "grid"}
                icon={<Grid2x2 className={iconLg} color={viewMode === "grid" ? undefined : ICON_COLOR.layout} />}
                label="Grid"
              />
              <RibbonButton
                onClick={() => setViewMode("list")}
                active={viewMode === "list"}
                icon={<List className={iconLg} color={viewMode === "list" ? undefined : ICON_COLOR.layout} />}
                label="List"
              />
              <RibbonButton
                onClick={() => setViewMode("details")}
                active={viewMode === "details"}
                icon={<Rows3 className={iconLg} color={viewMode === "details" ? undefined : ICON_COLOR.layout} />}
                label="Details"
              />
              <RibbonButton
                onClick={() => setViewMode("columns")}
                active={viewMode === "columns"}
                icon={<Columns3 className={iconLg} color={viewMode === "columns" ? undefined : ICON_COLOR.layout} />}
                label="Columns"
              />
            </RibbonGroup>
            <RibbonDivider />
            <RibbonGroup>
              <div className="flex flex-col justify-center gap-0.5">
                <RibbonRowButton
                  onClick={toggleHidden}
                  active={showHidden}
                  icon={
                    showHidden ? (
                      <Eye className="h-3.5 w-3.5" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" color={ICON_COLOR.arrange} />
                    )
                  }
                  label="Hidden files"
                />
                <RibbonRowButton
                  onClick={toggleGroupByKind}
                  active={groupByKind}
                  icon={<LayoutGrid className="h-3.5 w-3.5" color={groupByKind ? undefined : ICON_COLOR.arrange} />}
                  label="Group by kind"
                />
                {viewMode === "grid" && (
                  <div className="flex h-6 items-center gap-1.5 px-1.5" title="Icon size">
                    <Grid2x2 className="h-3 w-3 text-gray-400" />
                    <input
                      type="range"
                      min={72}
                      max={160}
                      step={8}
                      value={gridIconSize}
                      onChange={(e) => setGridIconSize(Number(e.target.value))}
                      className="h-1.5 w-16 accent-accent"
                    />
                  </div>
                )}
              </div>
            </RibbonGroup>
            <RibbonDivider />
            <RibbonGroup>
              <RibbonButton
                onClick={togglePreview}
                active={previewOpen}
                icon={<Eye className={iconLg} color={previewOpen ? undefined : ICON_COLOR.panes} />}
                label="Preview"
              />
              <RibbonButton
                onClick={toggleDualPane}
                active={dualPane}
                icon={<Columns2 className={iconLg} color={dualPane ? undefined : ICON_COLOR.panes} />}
                label="Dual Pane"
              />
            </RibbonGroup>
          </>
        )}

        {activeTab === "tools" && (
          <>
            <RibbonGroup>
              <RibbonButton
                onClick={() => openModal("duplicates")}
                icon={<CopyIcon className={iconLg} color={ICON_COLOR.duplicates} />}
                label="Duplicates"
              />
              <RibbonButton
                onClick={() => openModal("storage")}
                icon={<HardDrive className={iconLg} color={ICON_COLOR.storage} />}
                label="Storage"
              />
            </RibbonGroup>
            <RibbonDivider />
            <RibbonGroup>
              <RibbonButton
                onClick={() => openModal("recents")}
                icon={<Clock className={iconLg} color={ICON_COLOR.recents} />}
                label="Recents"
              />
              <RibbonButton
                onClick={() => activeFileTab && window.fileAPI.openTerminal(activeFileTab.path)}
                icon={<Terminal className={iconLg} color={ICON_COLOR.terminal} />}
                label="Terminal"
              />
            </RibbonGroup>
          </>
        )}
      </div>
    </div>
  );
}
