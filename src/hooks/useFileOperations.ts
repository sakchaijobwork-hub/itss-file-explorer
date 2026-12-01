import { useCallback } from "react";
import { useFileStore } from "@/store/useFileStore";
import { useUiStore } from "@/store/useUiStore";
import type { UndoAction } from "@/store/useUiStore";
import { basename, joinPath } from "@/utils/format";
import { loadSettings } from "@/utils/settings";

let opCounter = 0;

function dirnameOf(p: string): string {
  return p.replace(/[/\\][^/\\]+[/\\]?$/, "") || "/";
}

function getCurrentPath(): string {
  const s = useFileStore.getState();
  return s.tabs.find((t) => t.id === s.activeTabId)?.path ?? "";
}

export function useFileOperations() {
  const setClipboard = useFileStore((s) => s.setClipboard);
  const clearClipboard = useFileStore((s) => s.clearClipboard);
  const startRename = useFileStore((s) => s.startRename);
  const clearSelection = useFileStore((s) => s.clearSelection);
  const select = useFileStore((s) => s.select);
  const setRecentlyPasted = useFileStore((s) => s.setRecentlyPasted);
  const clearRecentlyPasted = useFileStore((s) => s.clearRecentlyPasted);
  const undoStackLength = useUiStore((s) => s.undoStack.length);
  const redoStackLength = useUiStore((s) => s.redoStack.length);
  const pushUndoAction = useUiStore((s) => s.pushUndoAction);
  const popUndo = useUiStore((s) => s.popUndo);
  const popRedo = useUiStore((s) => s.popRedo);
  const pushRedoAction = useUiStore((s) => s.pushRedoAction);
  const pushUndoBack = useUiStore((s) => s.pushUndoBack);

  const copySelection = useCallback(() => {
    const paths = Array.from(useFileStore.getState().selectedPaths);
    setClipboard("copy", paths);
    window.fileAPI.writeClipboardFiles(paths);
  }, [setClipboard]);

  const cutSelection = useCallback(() => {
    const paths = Array.from(useFileStore.getState().selectedPaths);
    setClipboard("cut", paths);
    window.fileAPI.writeClipboardFiles(paths);
  }, [setClipboard]);

  const flashPasted = useCallback(
    (paths: string[]) => {
      setRecentlyPasted(paths);
      select(paths[0], "single");
      for (const p of paths.slice(1)) select(p, "toggle");
      window.setTimeout(clearRecentlyPasted, 2000);
    },
    [setRecentlyPasted, clearRecentlyPasted, select]
  );

  const paste = useCallback(async (destDir?: string) => {
    const opId = `op-${++opCounter}`;
    const currentPath = destDir ?? getCurrentPath();
    const clipboard = useFileStore.getState().clipboard;
    const osPaths = await window.fileAPI.readClipboardFiles();
    const matchesAppClipboard =
      clipboard.paths.length > 0 &&
      osPaths.length === clipboard.paths.length &&
      osPaths.every((p) => clipboard.paths.includes(p));

    // The OS clipboard is the source of truth: if something outside the app (e.g.
    // Finder) copied different files since our own copy/cut, our in-app clipboard
    // state is stale and must not win over it.
    try {
      if (!matchesAppClipboard) {
        clearClipboard();
        if (osPaths.length === 0) return;
        const createdPaths = await window.fileAPI.copy(osPaths, currentPath, opId);
        if (createdPaths.length === 0) return;
        pushUndoAction({
          type: "copy",
          sourcePaths: osPaths,
          createdPaths,
          destDir: currentPath,
        });
        flashPasted(createdPaths);
        return;
      }
      if (clipboard.mode === "copy") {
        const createdPaths = await window.fileAPI.copy(clipboard.paths, currentPath, opId);
        if (createdPaths.length === 0) return;
        pushUndoAction({
          type: "copy",
          sourcePaths: clipboard.paths,
          createdPaths,
          destDir: currentPath,
        });
        flashPasted(createdPaths);
      } else if (clipboard.mode === "cut") {
        const items = await window.fileAPI.move(clipboard.paths, currentPath, opId);
        clearClipboard();
        if (items.length === 0) return;
        pushUndoAction({ type: "move", items });
        flashPasted(items.map((i) => i.to));
      }
    } catch (err) {
      // The main process already reports a failed/timed-out copy or move via a
      // "fs:progress" event carrying `error` (see electron/main.ts's withTimeout) - the
      // ProgressToast turns that into a visible red error toast. This catch only exists
      // so a rejection that happens before any progress event (e.g. an immediate
      // synchronous failure) doesn't become a silent, un-surfaced unhandled rejection.
      console.error("Paste failed:", err);
    }
  }, [clearClipboard, pushUndoAction, flashPasted]);

  const moveIntoFolder = useCallback(
    async (paths: string[], destDir: string) => {
      if (paths.length === 0) return;
      const opId = `op-${++opCounter}`;
      const items = await window.fileAPI.move(paths, destDir, opId);
      if (items.length === 0) return;
      pushUndoAction({ type: "move", items });
    },
    [pushUndoAction]
  );

  const deleteSelection = useCallback(async (permanent = false) => {
    const { selectedPaths, entries } = useFileStore.getState();
    const paths = Array.from(selectedPaths);
    if (paths.length === 0) return;
    const names = paths.map((p) => entries.find((e) => e.path === p)?.name ?? p);
    const needsConfirm = permanent || loadSettings().confirmBeforeTrash;
    const confirmed = needsConfirm ? await window.fileAPI.confirmDelete(names) : true;
    if (!confirmed) return;
    if (permanent) {
      await window.fileAPI.deletePermanent(paths);
    } else {
      await window.fileAPI.deleteToTrash(paths);
    }
    clearSelection();
  }, [clearSelection]);

  const createNewFolder = useCallback(async () => {
    const currentPath = getCurrentPath();
    const entries = useFileStore.getState().entries;
    let name = "New Folder";
    let n = 1;
    const existingNames = new Set(entries.map((e) => e.name));
    while (existingNames.has(name)) {
      name = `New Folder ${++n}`;
    }
    const target = await window.fileAPI.createFolder(currentPath, name);
    // An active search filter would hide the newly created folder from view
    // right as its rename input appears — clear it so it's visible.
    useFileStore.getState().setSearchQuery("");
    startRename(target);
    select(target, "single");
  }, [startRename, select]);

  const createNewFile = useCallback(async () => {
    const currentPath = getCurrentPath();
    const entries = useFileStore.getState().entries;
    let name = "New File.txt";
    let n = 1;
    const existingNames = new Set(entries.map((e) => e.name));
    while (existingNames.has(name)) {
      name = `New File ${++n}.txt`;
    }
    const target = await window.fileAPI.createFile(currentPath, name);
    useFileStore.getState().setSearchQuery("");
    startRename(target);
    select(target, "single");
  }, [startRename, select]);

  const renameEntry = useCallback(
    async (oldPath: string, newName: string) => {
      if (!newName.trim()) return;
      await window.fileAPI.rename(oldPath, newName.trim());
      const newPath = joinPath(dirnameOf(oldPath), newName.trim());
      pushUndoAction({ type: "rename", oldPath, newPath });
      // The directory watcher will reload entries shortly; mark loading so
      // the pending-select effect waits for the fresh listing (with the
      // renamed path in it) instead of acting on stale data, then select
      // and scroll to the renamed/newly created entry once it lands.
      useFileStore.getState().setLoading(true);
      useFileStore.getState().setPendingSelectPath(newPath);
    },
    [pushUndoAction]
  );

  const openEntry = useCallback(
    (path: string) => {
      window.fileAPI.openPath(path);
      window.fileAPI.addRecent(path);
    },
    []
  );

  const applyBackward = useCallback(async (action: UndoAction) => {
    const opId = `undo-${++opCounter}`;
    if (action.type === "rename") {
      await window.fileAPI.rename(action.newPath, basename(action.oldPath));
    } else if (action.type === "move") {
      for (const item of action.items) {
        await window.fileAPI.move([item.to], dirnameOf(item.from), opId);
      }
    } else if (action.type === "copy") {
      await window.fileAPI.deleteToTrash(action.createdPaths);
    }
  }, []);

  const applyForward = useCallback(async (action: UndoAction) => {
    const opId = `redo-${++opCounter}`;
    if (action.type === "rename") {
      await window.fileAPI.rename(action.oldPath, basename(action.newPath));
    } else if (action.type === "move") {
      for (const item of action.items) {
        await window.fileAPI.move([item.from], dirnameOf(item.to), opId);
      }
    } else if (action.type === "copy") {
      await window.fileAPI.copy(action.sourcePaths, action.destDir, opId);
    }
  }, []);

  const performUndo = useCallback(async () => {
    const action = popUndo();
    if (!action) return;
    await applyBackward(action);
    pushRedoAction(action);
  }, [popUndo, applyBackward, pushRedoAction]);

  const performRedo = useCallback(async () => {
    const action = popRedo();
    if (!action) return;
    await applyForward(action);
    pushUndoBack(action);
  }, [popRedo, applyForward, pushUndoBack]);

  return {
    copySelection,
    cutSelection,
    paste,
    moveIntoFolder,
    deleteSelection,
    createNewFolder,
    createNewFile,
    renameEntry,
    openEntry,
    performUndo,
    performRedo,
    canUndo: undoStackLength > 0,
    canRedo: redoStackLength > 0,
  };
}
