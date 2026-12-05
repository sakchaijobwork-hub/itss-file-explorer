import { useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { useFileStore } from "@/store/useFileStore";
import { basename } from "@/utils/format";
import { TAG_COLORS, type TagColor } from "@/types";
import { TAG_HEX } from "@/utils/tagColors";
import clsx from "clsx";

// Native OS menus can't render arbitrary colored icons for plain-text
// MenuItems without a lot of extra plumbing, but colored circle emoji
// render natively in full color in both the macOS and Windows menu
// fonts, giving a quick color-swatch preview with no extra work.
const TAG_SWATCH: Record<TagColor, string> = {
  red: "🔴",
  orange: "🟠",
  yellow: "🟡",
  green: "🟢",
  blue: "🔵",
  purple: "🟣",
  gray: "⚪",
};

export function TabsBar() {
  const tabs = useFileStore((s) => s.tabs);
  const activeTabId = useFileStore((s) => s.activeTabId);
  const setActiveTab = useFileStore((s) => s.setActiveTab);
  const closeTab = useFileStore((s) => s.closeTab);
  const openTab = useFileStore((s) => s.openTab);
  const setTabColor = useFileStore((s) => s.setTabColor);
  const activeTab = tabs.find((t) => t.id === activeTabId);

  const isMac = window.fileAPI.platform === "darwin";

  // A much shorter delay than the native `title` tooltip (which runs on the
  // OS/browser's own ~1.5s timer) — the full path is the whole point of
  // hovering a truncated tab, so it should appear almost immediately.
  const [hoveredTabId, setHoveredTabId] = useState<string | null>(null);
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handleTabMouseEnter(tabId: string) {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => setHoveredTabId(tabId), 250);
  }
  function handleTabMouseLeave() {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = null;
    setHoveredTabId(null);
  }

  async function showTabMenu(tabId: string, path: string, current: TagColor | undefined) {
    const action = await window.fileAPI.showContextMenu([
      { id: "duplicateTab", label: "Duplicate Tab" },
      { type: "separator", id: "sep1", label: "" },
      {
        id: "color",
        label: "Color",
        submenu: [
          { id: "color:none", label: "None", checked: !current },
          ...TAG_COLORS.map((c) => ({
            id: `color:${c}`,
            label: `${TAG_SWATCH[c]}  ${c[0].toUpperCase() + c.slice(1)}`,
            checked: current === c,
          })),
        ],
      },
    ]);
    if (!action) return;
    if (action === "duplicateTab") {
      openTab(path);
      return;
    }
    if (action.startsWith("color:")) {
      const color = action === "color:none" ? undefined : (action.slice(6) as TagColor);
      setTabColor(tabId, color);
    }
  }

  return (
    <div
      className={clsx(
        "drag flex h-9 items-center gap-1 bg-panel-light pt-1 dark:bg-panel-dark",
        isMac ? "pl-20 pr-2" : "px-2"
      )}
    >
      <div className="no-drag flex flex-1 items-center gap-1 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            onAuxClick={(e) => {
              if (e.button === 1) closeTab(tab.id);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              showTabMenu(tab.id, tab.path, tab.color);
            }}
            onMouseEnter={() => handleTabMouseEnter(tab.id)}
            onMouseLeave={handleTabMouseLeave}
            aria-label={basename(tab.path) || tab.path}
            className={clsx(
              "group relative flex h-7 min-w-[120px] max-w-[180px] items-center gap-1.5 rounded-t-md px-3 text-xs transition-colors",
              tab.id === activeTabId
                ? "bg-surface-light font-medium text-gray-900 shadow-sm after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-accent after:content-[''] dark:bg-surface-dark dark:text-gray-100"
                : "text-gray-500 hover:bg-black/5 dark:text-gray-400 dark:hover:bg-white/5"
            )}
          >
            {tab.color && (
              <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: TAG_HEX[tab.color] }} />
            )}
            <span className="flex-1 truncate text-left">{basename(tab.path) || tab.path}</span>
            {tabs.length > 1 && (
              <X
                className="h-3 w-3 shrink-0 opacity-0 hover:text-red-500 group-hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
              />
            )}
            {hoveredTabId === tab.id && (
              <div className="pointer-events-none absolute left-0 top-full z-50 mt-1.5 w-max max-w-[260px] rounded-md border border-black/10 bg-surface-light px-2.5 py-1.5 text-left text-xs font-normal text-gray-800 shadow-lg dark:border-white/10 dark:bg-surface-dark dark:text-gray-100">
                {basename(tab.path) || tab.path}
              </div>
            )}
          </button>
        ))}
        <button
          onClick={() => activeTab && openTab(activeTab.path)}
          title="New Tab"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-gray-500 hover:bg-black/5 dark:text-gray-400 dark:hover:bg-white/10"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
      <span className="select-none whitespace-nowrap pl-3 text-xs font-medium text-gray-400 dark:text-gray-500">
        Intersoft Solution Co.,Ltd
      </span>
    </div>
  );
}
