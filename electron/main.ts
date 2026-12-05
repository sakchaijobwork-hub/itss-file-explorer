import { app, BrowserWindow, ipcMain, shell, Menu, dialog, nativeImage, clipboard } from "electron";
import type { MenuItemConstructorOptions } from "electron";
import * as path from "node:path";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import chokidar, { FSWatcher } from "chokidar";
import type { FileEntry, ReadDirResult } from "./shared/types";
import { registerTagsIpc } from "./features/tags";
import { registerRecentsIpc } from "./features/recents";
import { registerHashingIpc } from "./features/hashing";
import { registerStorageIpc } from "./features/storage";
import { registerArchiveIpc } from "./features/archive";
import { registerSecurityIpc } from "./features/security";
import { registerSystemIpc, getCachedOpenWithAppIcon } from "./features/system";
import { registerPreviewIpc } from "./features/preview";
import { registerRemoteIpc } from "./features/remote";
import { registerImagesIpc } from "./features/images";
import { registerSplitMergeIpc } from "./features/splitMerge";
import { registerShareIpc } from "./features/share";
import { registerNotesIpc } from "./features/notes";
import { registerAutomationIpc } from "./features/automation";
import { registerPluginsIpc } from "./features/plugins";
import { registerCompareIpc } from "./features/compare";
import { registerOfficeIpc } from "./features/office";
import { registerPrintingIpc } from "./features/printing";
import { registerFavoritesIpc } from "./features/favorites";
import { registerSearchIpc } from "./features/search";
import { loadWindowState, trackWindowState } from "./features/windowState";
import { registerTemplatesIpc } from "./features/templates";
import { registerTrashIpc } from "./features/trash";
import { registerParallelsIpc } from "./features/parallels";
import { registerNetworkIpc } from "./features/network";
import { registerUpdaterIpc } from "./features/updater";
import { registerPdfToolsIpc } from "./features/pdfTools";

const isDev = process.env.NODE_ENV === "development";

const windows = new Set<BrowserWindow>();
const watchers = new Map<string, FSWatcher>();

function getTargetWindow(): BrowserWindow | undefined {
  return BrowserWindow.getFocusedWindow() ?? Array.from(windows)[0];
}

function createWindow() {
  const isFirstWindow = windows.size === 0;
  const savedState = isFirstWindow ? loadWindowState() : null;

  const win = new BrowserWindow({
    width: savedState?.width ?? 1280,
    height: savedState?.height ?? 800,
    x: savedState?.x,
    y: savedState?.y,
    minWidth: 800,
    minHeight: 500,
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "hidden",
    titleBarOverlay:
      process.platform === "win32"
        ? { color: "#00000000", symbolColor: "#888888", height: 36 }
        : undefined,
    backgroundColor: "#1e1e1e",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  windows.add(win);

  if (isFirstWindow) {
    if (savedState?.isMaximized) win.maximize();
    trackWindowState(win);
  }

  if (isDev) {
    win.loadURL("http://localhost:5173");
    win.webContents.openDevTools({ mode: "detach" });
  } else {
    win.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  win.on("closed", () => {
    windows.delete(win);
  });

  return win;
}

function sendMenuAction(action: string) {
  const win = getTargetWindow();
  win?.webContents.send("menu:action", action);
}

function buildAppMenu() {
  const isMac = process.platform === "darwin";

  const template: MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: "about" as const },
              { type: "separator" as const },
              { role: "services" as const },
              { type: "separator" as const },
              { role: "hide" as const },
              { role: "hideOthers" as const },
              { role: "unhide" as const },
              { type: "separator" as const },
              { role: "quit" as const },
            ],
          },
        ]
      : []),
    {
      label: "File",
      submenu: [
        { label: "New Window", accelerator: "CmdOrCtrl+N", click: () => createWindow() },
        { label: "New Tab", accelerator: "CmdOrCtrl+T", click: () => sendMenuAction("new-tab") },
        { label: "New Folder", accelerator: "CmdOrCtrl+Shift+N", click: () => sendMenuAction("new-folder") },
        { label: "New File", click: () => sendMenuAction("new-file") },
        { type: "separator" },
        { label: "Open Terminal Here", click: () => sendMenuAction("open-terminal") },
        { label: "Connect to Remote…", click: () => sendMenuAction("connect-remote") },
        { label: "Compare / Sync Folders…", click: () => sendMenuAction("compare-folders") },
        { type: "separator" },
        isMac ? { role: "close" as const } : { label: "Close Window", accelerator: "CmdOrCtrl+W", role: "close" as const },
      ],
    },
    {
      label: "Edit",
      submenu: [
        // "Undo" is intentionally app-level (last file operation), not text-edit undo —
        // matches Finder/Explorer convention, so no role: "undo"/"redo" here.
        { label: "Undo", accelerator: "CmdOrCtrl+Z", click: () => sendMenuAction("undo") },
        { label: "Redo", accelerator: "CmdOrCtrl+Shift+Z", click: () => sendMenuAction("redo") },
        { type: "separator" },
        { role: "cut" }, { role: "copy" }, { role: "paste" }, { role: "selectAll" },
        { type: "separator" },
        { label: "Search File Contents…", accelerator: "CmdOrCtrl+Shift+F", click: () => sendMenuAction("content-search") },
      ],
    },
    {
      label: "View",
      submenu: [
        { label: "as Grid", click: () => sendMenuAction("view-grid") },
        { label: "as List", click: () => sendMenuAction("view-list") },
        { label: "as Details", click: () => sendMenuAction("view-details") },
        { label: "as Columns", click: () => sendMenuAction("view-columns") },
        { type: "separator" },
        {
          label: "Sort By",
          submenu: [
            { label: "Name", click: () => sendMenuAction("sort-name") },
            { label: "Size", click: () => sendMenuAction("sort-size") },
            { label: "Date Modified", click: () => sendMenuAction("sort-modifiedAt") },
            { label: "Date Created", click: () => sendMenuAction("sort-createdAt") },
            { label: "Type", click: () => sendMenuAction("sort-type") },
            { type: "separator" },
            { label: "Ascending", click: () => sendMenuAction("sort-asc") },
            { label: "Descending", click: () => sendMenuAction("sort-desc") },
          ],
        },
        { type: "separator" },
        { label: "Zoom In", accelerator: "CmdOrCtrl+=", click: () => sendMenuAction("zoom-in") },
        { label: "Zoom Out", accelerator: "CmdOrCtrl+-", click: () => sendMenuAction("zoom-out") },
        { type: "separator" },
        { label: "Show Hidden Files", accelerator: "CmdOrCtrl+Shift+.", click: () => sendMenuAction("toggle-hidden") },
        { label: "Toggle Preview Panel", click: () => sendMenuAction("toggle-preview") },
        { label: "Toggle Dual Pane", click: () => sendMenuAction("toggle-dualpane") },
        { label: "Toggle Theme", click: () => sendMenuAction("toggle-theme") },
        { type: "separator" },
        { role: "togglefullscreen" },
      ],
    },
    {
      label: "Go",
      submenu: [
        { label: "Back", accelerator: "CmdOrCtrl+[", click: () => sendMenuAction("go-back") },
        { label: "Forward", accelerator: "CmdOrCtrl+]", click: () => sendMenuAction("go-forward") },
        { label: "Up", accelerator: "CmdOrCtrl+Up", click: () => sendMenuAction("go-up") },
        { label: "Go to Folder…", accelerator: "CmdOrCtrl+L", click: () => sendMenuAction("go-to-folder") },
      ],
    },
    {
      label: "Tools",
      submenu: [
        { label: "Find Duplicate Files…", click: () => sendMenuAction("find-duplicates") },
        { label: "Analyze Storage…", click: () => sendMenuAction("analyze-storage") },
        { label: "Batch Rename…", click: () => sendMenuAction("batch-rename") },
        { label: "Recent Files…", click: () => sendMenuAction("recent-files") },
        { type: "separator" },
        { label: "Folder Automation Rules…", click: () => sendMenuAction("automation") },
        { label: "Plugins…", click: () => sendMenuAction("plugins") },
        { type: "separator" },
        { label: "Settings…", accelerator: "CmdOrCtrl+,", click: () => sendMenuAction("settings") },
      ],
    },
    {
      label: "Window",
      submenu: [{ role: "minimize" }, { role: "zoom" }, ...(isMac ? [{ role: "front" as const }] : [{ role: "close" as const }])],
    },
    {
      label: "Help",
      submenu: [
        { label: "Keyboard Shortcuts", click: () => sendMenuAction("shortcuts-help") },
        { label: "About ITSS File Explorer", click: () => sendMenuAction("about") },
        { label: "Check for Updates…", click: () => sendMenuAction("check-updates") },
      ],
    },
  ];

  // On Windows/Linux the window already has a fully custom chrome (frameless,
  // own tab bar + toolbar replicating every action here), so a native menu
  // bar would just duplicate it and eat window space. macOS's menu bar lives
  // in the system bar (no window space cost) and some Edit roles (cut/copy/
  // paste/selectAll) are required there for those shortcuts to work in text
  // fields at all, so we keep it only on macOS; the same actions remain
  // reachable via the Command Palette and the in-app keyboard shortcuts on
  // every platform.
  Menu.setApplicationMenu(isMac ? Menu.buildFromTemplate(template) : null);
}

app.whenReady().then(() => {
  registerTagsIpc();
  registerRecentsIpc();
  registerHashingIpc();
  registerStorageIpc();
  registerArchiveIpc();
  registerSecurityIpc();
  registerSystemIpc();
  registerPreviewIpc();
  registerRemoteIpc();
  registerImagesIpc();
  registerSplitMergeIpc();
  registerShareIpc();
  registerNotesIpc();
  registerAutomationIpc();
  registerPluginsIpc();
  registerCompareIpc();
  registerOfficeIpc();
  registerPrintingIpc();
  registerFavoritesIpc();
  registerSearchIpc();
  registerTemplatesIpc();
  registerTrashIpc();
  registerParallelsIpc();
  registerNetworkIpc();
  registerUpdaterIpc();
  registerPdfToolsIpc();

  buildAppMenu();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  for (const w of watchers.values()) w.close();
  watchers.clear();
  if (process.platform !== "darwin") app.quit();
});

// ---------- helpers ----------

const execFileAsync = promisify(execFile);
const UF_HIDDEN = 0x8000;

// A dot-prefixed name is the universal Unix "hidden" convention, but it
// misses files whose hidden-ness comes from the macOS/BSD UF_HIDDEN chflag
// instead — notably Word/Excel's "~$…" lock files, whose DOS Hidden
// attribute macOS's SMB client surfaces as UF_HIDDEN. Node's fs.Stats has
// no cross-platform field for that flag, so it's read via `stat -f %f`
// (BSD stat, darwin-only) instead, batched per directory to avoid spawning
// one process per entry.
async function getHiddenFlagNames(dirPath: string, names: string[]): Promise<Set<string>> {
  const hidden = new Set<string>();
  if (process.platform !== "darwin" || names.length === 0) return hidden;
  const CHUNK = 200;
  for (let i = 0; i < names.length; i += CHUNK) {
    const chunk = names.slice(i, i + CHUNK);
    try {
      const { stdout } = await execFileAsync("stat", ["-f", "%N\t%f", ...chunk], { cwd: dirPath });
      for (const line of stdout.split("\n")) {
        const tabIndex = line.lastIndexOf("\t");
        if (tabIndex === -1) continue;
        const flags = Number(line.slice(tabIndex + 1));
        if (!Number.isNaN(flags) && (flags & UF_HIDDEN) !== 0) hidden.add(line.slice(0, tabIndex));
      }
    } catch {
      // A file removed between readdir and stat (or any other stat error) —
      // fall back to dot-prefix detection only for this chunk.
    }
  }
  return hidden;
}

async function toFileEntry(
  fullPath: string,
  dirent?: { name: string },
  hiddenFlagNames?: Set<string>
): Promise<FileEntry | null> {
  try {
    const name = dirent?.name ?? path.basename(fullPath);
    const lstat = await fs.lstat(fullPath);
    const isSymlink = lstat.isSymbolicLink();
    const stat = isSymlink ? await fs.stat(fullPath).catch(() => lstat) : lstat;
    return {
      name,
      path: fullPath,
      isDirectory: stat.isDirectory(),
      isSymlink,
      size: stat.size,
      modifiedAt: stat.mtimeMs,
      createdAt: stat.birthtimeMs,
      extension: path.extname(name).replace(".", "").toLowerCase(),
      hidden: name.startsWith(".") || (hiddenFlagNames?.has(name) ?? false),
    };
  } catch {
    return null;
  }
}

// ---------- IPC: filesystem ----------

ipcMain.handle("fs:readDir", async (_e, dirPath: string): Promise<ReadDirResult> => {
  const dirents = await fs.readdir(dirPath, { withFileTypes: true });
  const hiddenFlagNames = await getHiddenFlagNames(dirPath, dirents.map((d) => d.name));
  const entries = (
    await Promise.all(dirents.map((d) => toFileEntry(path.join(dirPath, d.name), d, hiddenFlagNames)))
  ).filter((e): e is FileEntry => e !== null);
  return { path: dirPath, entries };
});

ipcMain.handle("fs:getHome", () => os.homedir());

ipcMain.handle("fs:getQuickAccess", () => {
  const home = os.homedir();
  const common = ["Desktop", "Documents", "Downloads"];
  return common.map((name) => ({ name, path: path.join(home, name) }));
});

ipcMain.handle("fs:getDrives", async () => {
  if (process.platform === "win32") {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    const drives: { name: string; path: string }[] = [];
    for (const letter of letters) {
      const drivePath = `${letter}:\\`;
      try {
        await fs.stat(drivePath);
        drives.push({ name: `${letter}:`, path: drivePath });
      } catch {
        // drive not present
      }
    }
    return drives;
  }
  // macOS
  const volumesRoot = "/Volumes";
  try {
    const names = await fs.readdir(volumesRoot);
    return names.map((n) => ({ name: n, path: path.join(volumesRoot, n) }));
  } catch {
    return [{ name: "Macintosh HD", path: "/" }];
  }
});

ipcMain.handle("fs:getInfo", async (_e, targetPath: string) => {
  const name = path.basename(targetPath);
  const hiddenFlagNames = await getHiddenFlagNames(path.dirname(targetPath), [name]);
  return toFileEntry(targetPath, undefined, hiddenFlagNames);
});

ipcMain.handle("fs:createFolder", async (_e, parentDir: string, name: string) => {
  const target = path.join(parentDir, name);
  await fs.mkdir(target, { recursive: false });
  return target;
});

ipcMain.handle("fs:createFile", async (_e, parentDir: string, name: string) => {
  const target = path.join(parentDir, name);
  await fs.writeFile(target, "", { flag: "wx" });
  return target;
});

ipcMain.handle("fs:rename", async (_e, oldPath: string, newName: string) => {
  const target = path.join(path.dirname(oldPath), newName);
  await fs.rename(oldPath, target);
  return target;
});

ipcMain.handle("fs:delete", async (_e, paths: string[]) => {
  for (const p of paths) {
    await shell.trashItem(p);
  }
});

ipcMain.handle("fs:deletePermanent", async (_e, paths: string[]) => {
  for (const p of paths) {
    await fs.rm(p, { recursive: true, force: true });
  }
});

async function copyRecursive(src: string, dest: string) {
  const stat = await fs.lstat(src);
  if (stat.isDirectory()) {
    await fs.mkdir(dest, { recursive: true });
    const children = await fs.readdir(src);
    for (const child of children) {
      await copyRecursive(path.join(src, child), path.join(dest, child));
    }
  } else {
    await fs.copyFile(src, dest);
  }
}

async function pathExists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function generateUniqueName(destDir: string, baseName: string): Promise<string> {
  const ext = path.extname(baseName);
  const stem = path.basename(baseName, ext);
  let candidate = baseName;
  let n = 2;
  while (await pathExists(path.join(destDir, candidate))) {
    candidate = `${stem} (${n})${ext}`;
    n++;
  }
  return candidate;
}

type ConflictChoice = "skip" | "replace" | "keepBoth";

async function resolveConflict(
  win: BrowserWindow | undefined,
  name: string,
  showApplyToAll: boolean
): Promise<{ choice: ConflictChoice; applyToAll: boolean }> {
  const result = await dialog.showMessageBox(win as BrowserWindow, {
    type: "warning",
    message: `"${name}" already exists in this location.`,
    detail: "Do you want to replace it with the one you're copying?",
    buttons: ["Skip", "Keep Both", "Replace"],
    defaultId: 2,
    cancelId: 0,
    checkboxLabel: showApplyToAll ? "Apply to all remaining items" : undefined,
  });
  const choice: ConflictChoice = result.response === 0 ? "skip" : result.response === 1 ? "keepBoth" : "replace";
  return { choice, applyToAll: result.checkboxChecked };
}

ipcMain.handle(
  "fs:copy",
  async (e, sourcePaths: string[], destDir: string, opId: string) => {
    const win = BrowserWindow.fromWebContents(e.sender) ?? undefined;
    let applyAll: ConflictChoice | null = null;
    const createdPaths: string[] = [];
    let i = 0;
    try {
      for (const src of sourcePaths) {
        const name = path.basename(src);
        let dest = path.join(destDir, name);
        if (await pathExists(dest)) {
          let choice: ConflictChoice | null = applyAll;
          if (!choice) {
            const resolved = await resolveConflict(win, name, sourcePaths.length - i > 1);
            choice = resolved.choice;
            if (resolved.applyToAll) applyAll = choice;
          }
          if (choice === "skip") {
            i++;
            continue;
          }
          if (choice === "keepBoth") {
            dest = path.join(destDir, await generateUniqueName(destDir, name));
          }
        }
        e.sender.send("fs:progress", {
          id: opId,
          op: "copy",
          current: i,
          total: sourcePaths.length,
          currentFile: name,
          done: false,
        });
        await copyRecursive(src, dest);
        createdPaths.push(dest);
        i++;
      }
      return createdPaths;
    } finally {
      // Always send a final "done" event, even on error — otherwise a
      // mid-copy failure leaves the progress toast stuck forever with no
      // way for the renderer to know the operation actually ended.
      if (!e.sender.isDestroyed()) {
        e.sender.send("fs:progress", {
          id: opId,
          op: "copy",
          current: sourcePaths.length,
          total: sourcePaths.length,
          currentFile: "",
          done: true,
        });
      }
    }
  }
);

ipcMain.handle(
  "fs:move",
  async (e, sourcePaths: string[], destDir: string, opId: string) => {
    const win = BrowserWindow.fromWebContents(e.sender) ?? undefined;
    let applyAll: ConflictChoice | null = null;
    const moved: { from: string; to: string }[] = [];
    let i = 0;
    try {
      for (const src of sourcePaths) {
        const name = path.basename(src);
        let dest = path.join(destDir, name);
        if (await pathExists(dest)) {
          let choice: ConflictChoice | null = applyAll;
          if (!choice) {
            const resolved = await resolveConflict(win, name, sourcePaths.length - i > 1);
            choice = resolved.choice;
            if (resolved.applyToAll) applyAll = choice;
          }
          if (choice === "skip") {
            i++;
            continue;
          }
          if (choice === "keepBoth") {
            dest = path.join(destDir, await generateUniqueName(destDir, name));
          }
        }
        e.sender.send("fs:progress", {
          id: opId,
          op: "move",
          current: i,
          total: sourcePaths.length,
          currentFile: name,
          done: false,
        });
        try {
          await fs.rename(src, dest);
        } catch {
          await copyRecursive(src, dest);
          await fs.rm(src, { recursive: true, force: true });
        }
        moved.push({ from: src, to: dest });
        i++;
      }
      return moved;
    } finally {
      if (!e.sender.isDestroyed()) {
        e.sender.send("fs:progress", {
          id: opId,
          op: "move",
          current: sourcePaths.length,
          total: sourcePaths.length,
          currentFile: "",
          done: true,
        });
      }
    }
  }
);

const dragIconPath = path.join(app.getAppPath(), "electron/assets/drag-icon.png");

ipcMain.on("fs:startDrag", (e, filePaths: string[]) => {
  if (filePaths.length === 0) return;
  const icon = nativeImage.createFromPath(dragIconPath);
  e.sender.startDrag({ file: filePaths[0], files: filePaths, icon });
});

function decodeXmlEntities(s: string): string {
  // Reverses the &/</> escaping fs:writeClipboardFiles applies below —
  // without it, any path containing one of those characters (e.g. a folder
  // named "... & ...") comes back from the OS clipboard with a literal
  // "&amp;" still in it, which never matches a real file on disk.
  return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

ipcMain.handle("fs:readClipboardFiles", () => {
  if (process.platform === "darwin") {
    try {
      const plist = clipboard.readBuffer("NSFilenamesPboardType").toString("utf8");
      const paths = [...plist.matchAll(/<string>(.*?)<\/string>/g)].map((m) => decodeXmlEntities(m[1]));
      if (paths.length > 0) return paths;
    } catch {
      // fall through to uri-list
    }
  }
  const uriList = clipboard.read("text/uri-list");
  if (uriList) {
    return uriList
      .split(/\r?\n/)
      .filter((line) => line.startsWith("file://"))
      .map((line) => {
        try {
          return decodeURIComponent(new URL(line).pathname);
        } catch {
          return "";
        }
      })
      .filter(Boolean);
  }
  return [];
});

// Writes the given paths to the OS clipboard the same way Finder does on a
// Cmd+C, so pasting into another app (Slack, Claude desktop, Mail, ...)
// attaches the actual files instead of leaving whatever text was previously
// on the clipboard (our own "Copy" only updated in-app state, never this).
ipcMain.handle("fs:writeClipboardFiles", (_e, paths: string[]) => {
  if (paths.length === 0) return;
  if (process.platform === "darwin") {
    const items = paths
      .map((p) => `\t<string>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</string>`)
      .join("\n");
    const plist = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n<array>\n${items}\n</array>\n</plist>\n`;
    clipboard.write({ text: paths.map((p) => path.basename(p)).join("\n") });
    clipboard.writeBuffer("NSFilenamesPboardType", Buffer.from(plist, "utf8"));
    return;
  }
  const uriList = paths.map((p) => `file://${p.replace(/\\/g, "/")}`).join("\r\n");
  clipboard.write({ text: paths.map((p) => path.basename(p)).join("\n") });
  clipboard.writeBuffer("text/uri-list", Buffer.from(uriList, "utf8"));
});

ipcMain.handle("system:newWindow", () => createWindow());

ipcMain.handle("fs:getDiskSpace", async (_e, targetPath: string) => {
  const stat = await fs.statfs(targetPath);
  const total = stat.blocks * stat.bsize;
  const free = stat.bfree * stat.bsize;
  return { total, free, used: total - free };
});

ipcMain.handle("fs:getFolderSizeQuick", async (_e, dirPath: string) => {
  const FOLDER_SIZE_MAX_ENTRIES = 20000;
  const FOLDER_SIZE_MAX_MS = 4000;
  const start = Date.now();
  let size = 0;
  let count = 0;
  let capped = false;

  async function walk(dir: string) {
    if (capped) return;
    let entries: import("node:fs").Dirent[];
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (capped) return;
      if (count > FOLDER_SIZE_MAX_ENTRIES || Date.now() - start > FOLDER_SIZE_MAX_MS) {
        capped = true;
        return;
      }
      count++;
      if (entry.isSymbolicLink()) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else {
        try {
          size += (await fs.stat(full)).size;
        } catch {
          // unreadable file, skip
        }
      }
    }
  }

  await walk(dirPath);
  return { size, capped };
});

ipcMain.handle("fs:openPath", (_e, targetPath: string) => shell.openPath(targetPath));
ipcMain.handle("fs:showInFolder", (_e, targetPath: string) => shell.showItemInFolder(targetPath));
ipcMain.handle("fs:trashInfo", () => ({ platform: process.platform }));

// ---------- IPC: watch ----------

ipcMain.handle("fs:watch", (e, dirPath: string) => {
  if (watchers.has(dirPath)) return;
  const watcher = chokidar.watch(dirPath, {
    depth: 0,
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 200, pollInterval: 100 },
  });
  const notify = () => {
    if (!e.sender.isDestroyed()) e.sender.send("fs:changed", dirPath);
  };
  watcher.on("add", notify).on("unlink", notify).on("addDir", notify).on("unlinkDir", notify).on("change", notify);
  watchers.set(dirPath, watcher);
});

ipcMain.handle("fs:unwatch", (_e, dirPath: string) => {
  const watcher = watchers.get(dirPath);
  if (watcher) {
    watcher.close();
    watchers.delete(dirPath);
  }
});

// ---------- IPC: native dialogs / menus ----------

interface ContextMenuItem {
  id: string;
  label: string;
  enabled?: boolean;
  type?: "separator";
  checked?: boolean;
  submenu?: ContextMenuItem[];
}

// Maps a context-menu item id to a generated icon under
// electron/assets/menu-icons/ (see the lucide-react source each file
// was rendered from). Only plain action items get an icon — checkbox
// items (Tags/Folder Color swatches, etc.) already show a checkmark
// for selection state and don't need one.
const MENU_ICON_NAMES: Record<string, string> = {
  open: "folder-open",
  openInNewTab: "square-plus",
  duplicateTab: "copy-plus",
  sortBy: "arrow-up-down",
  color: "palette",
  openWith: "app-window",
  showInFolder: "folder-search",
  print: "printer",
  copyPath: "link",
  copyName: "type",
  properties: "info",
  addToFavorites: "star",
  cut: "scissors",
  copy: "copy",
  paste: "clipboard-paste",
  rename: "pencil",
  batchRename: "list-ordered",
  createSymlink: "link-2",
  tags: "tag",
  folderColor: "palette",
  compress: "file-archive",
  compressTarGz: "archive",
  extract: "package-open",
  checksum: "hash",
  permissions: "lock",
  encrypt: "lock",
  decrypt: "unlock",
  imageTools: "image",
  splitMerge: "combine",
  pdfTools: "file-text",
  exportPdf: "file-output",
  share: "share-2",
  notes: "sticky-note",
  delete: "trash-2",
  shred: "flame",
  newFolder: "folder-plus",
  newFile: "file-plus",
  newFromTemplate: "file-stack",
  manageTemplates: "settings-2",
  openTerminal: "terminal",
  remote: "server",
  automation: "zap",
  plugins: "puzzle",
  compare: "git-compare",
};

const menuIconCache = new Map<string, Electron.NativeImage>();

function getMenuIcon(id: string): Electron.NativeImage | undefined {
  if (id.startsWith("openWith:")) {
    return getCachedOpenWithAppIcon(id.slice("openWith:".length));
  }
  const name = MENU_ICON_NAMES[id];
  if (!name) return undefined;
  const cached = menuIconCache.get(name);
  if (cached) return cached;
  const iconPath = path.join(app.getAppPath(), "electron/assets/menu-icons", `${name}.png`);
  // Let the native menu scale this down itself rather than pre-resizing:
  // NativeImage.resize() uses a crude filter that merges thin icon strokes
  // into solid blobs when shrinking from the 64px source to menu size.
  const image = nativeImage.createFromPath(iconPath);
  image.setTemplateImage(true);
  menuIconCache.set(name, image);
  return image;
}

function buildMenuTemplate(
  items: ContextMenuItem[],
  resolve: (id: string | null) => void
): MenuItemConstructorOptions[] {
  return items.map((item) =>
    item.type === "separator"
      ? { type: "separator" as const }
      : item.submenu
        ? { label: item.label, icon: getMenuIcon(item.id), submenu: buildMenuTemplate(item.submenu, resolve) }
        : {
            label: item.label,
            enabled: item.enabled ?? true,
            type: item.checked !== undefined ? ("checkbox" as const) : undefined,
            checked: item.checked,
            icon: item.checked === undefined ? getMenuIcon(item.id) : undefined,
            click: () => resolve(item.id),
          }
  );
}

ipcMain.handle("ui:contextMenu", (e, items: ContextMenuItem[]) => {
  return new Promise<string | null>((resolve) => {
    const menu = Menu.buildFromTemplate(buildMenuTemplate(items, resolve));
    menu.popup({ window: BrowserWindow.fromWebContents(e.sender) ?? undefined, callback: () => resolve(null) });
  });
});

ipcMain.handle("ui:saveDialog", async (e, defaultPath: string, filters?: { name: string; extensions: string[] }[]) => {
  const win = BrowserWindow.fromWebContents(e.sender) ?? undefined;
  const result = await dialog.showSaveDialog(win as BrowserWindow, { defaultPath, filters });
  return result.canceled ? null : result.filePath;
});

ipcMain.handle("ui:openDirectoryDialog", async (e, defaultPath?: string) => {
  const win = BrowserWindow.fromWebContents(e.sender) ?? undefined;
  const result = await dialog.showOpenDialog(win as BrowserWindow, {
    defaultPath,
    properties: ["openDirectory"],
  });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle("ui:confirm", async (e, message: string, confirmLabel: string) => {
  const win = BrowserWindow.fromWebContents(e.sender) ?? undefined;
  const result = await dialog.showMessageBox(win as BrowserWindow, {
    type: "warning",
    buttons: ["Cancel", confirmLabel],
    defaultId: 1,
    cancelId: 0,
    message,
  });
  return result.response === 1;
});

ipcMain.handle("ui:confirmDelete", async (e, names: string[]) => {
  const win = BrowserWindow.fromWebContents(e.sender) ?? undefined;
  const message =
    names.length === 1
      ? `Move "${names[0]}" to Trash?`
      : `Move ${names.length} items to Trash?`;
  const result = await dialog.showMessageBox(win as BrowserWindow, {
    type: "warning",
    buttons: ["Cancel", "Move to Trash"],
    defaultId: 1,
    cancelId: 0,
    message,
  });
  return result.response === 1;
});
