import type { ComponentType, CSSProperties } from "react";
import type { TagColor } from "@/types";
import { FolderIcon } from "@/components/icons/FolderIcon";
import {
  WordIcon,
  ExcelIcon,
  PowerPointIcon,
  PdfFileIcon,
  TextFileIcon,
  CodeFileIcon,
  ImageFileIcon,
  VideoFileIcon,
  AudioFileIcon,
  ArchiveFileIcon,
  DatabaseIcon,
  PythonIcon,
  CSharpIcon,
  VisualBasicIcon,
  SolutionFileIcon,
  LibraryFileIcon,
  ExecutableFileIcon,
  CertificateFileIcon,
  FontFileIcon,
  ConfigFileIcon,
  LogFileIcon,
  DiskImageFileIcon,
  ResourceFileIcon,
  PhotoshopIcon,
  IllustratorIcon,
  PowerShellIcon,
  RegistryFileIcon,
  BackupFileIcon,
  RemoteDesktopFileIcon,
  GenericFileIcon,
} from "@/components/icons/FileTypeIcons";

const DOC_EXTS = ["doc", "docx", "docm", "dotx", "dotm"];
const XLS_EXTS = ["xls", "xlsx", "xlsm", "xltx", "xltm", "csv"];
const PPT_EXTS = ["ppt", "pptx", "pptm", "ppsx", "ppsm", "potx", "potm", "key"];
const IMAGE_EXTS = ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "heic", "ico"];
const VIDEO_EXTS = ["mp4", "mov", "mkv", "avi", "webm"];
const AUDIO_EXTS = ["mp3", "wav", "flac", "aac", "m4a"];
const ARCHIVE_EXTS = ["zip", "rar", "7z", "tar", "gz", "tgz"];
const CODE_EXTS = ["js", "ts", "tsx", "jsx", "json", "java", "go", "rs", "html", "htm", "css", "c", "cpp", "sh", "command", "bat"];
const DATABASE_EXTS = ["sql", "dbf", "mdb", "accdb"];
const PYTHON_EXTS = ["py"];
const CSHARP_EXTS = ["cs", "csx"];
const VB_EXTS = ["vb"];
const SOLUTION_EXTS = ["sln", "slnx"];
const TEXT_EXTS = ["txt", "md", "rtf", "pages"];
const LIBRARY_EXTS = ["dll", "so", "dylib"];
const EXECUTABLE_EXTS = ["exe", "msi", "app", "apk"];
// "key" is deliberately excluded — it already belongs to Keynote (PPT_EXTS)
// and that claim predates this list, so it keeps the PowerPoint icon.
const CERTIFICATE_EXTS = ["pfx", "p12", "cer", "crt", "pem"];
const FONT_EXTS = ["ttf", "otf", "woff", "woff2"];
const CONFIG_EXTS = ["yaml", "yml", "xml", "ini", "env", "toml", "conf", "config"];
const LOG_EXTS = ["log"];
const DISK_IMAGE_EXTS = ["iso", "dmg"];
const RESOURCE_EXTS = ["resx"];
const PSD_EXTS = ["psd"];
const AI_EXTS = ["ai"];
const POWERSHELL_EXTS = ["ps1", "psm1", "psd1"];
const REGISTRY_EXTS = ["reg"];
const BACKUP_EXTS = ["bak", "old"];
const RDP_EXTS = ["rdp"];

type IconComponent = ComponentType<{ className?: string; style?: CSSProperties; color?: TagColor }>;

const EXT_MAP: Record<string, IconComponent> = {
  ...Object.fromEntries(IMAGE_EXTS.map((e) => [e, ImageFileIcon])),
  ...Object.fromEntries(VIDEO_EXTS.map((e) => [e, VideoFileIcon])),
  ...Object.fromEntries(AUDIO_EXTS.map((e) => [e, AudioFileIcon])),
  ...Object.fromEntries(ARCHIVE_EXTS.map((e) => [e, ArchiveFileIcon])),
  ...Object.fromEntries(CODE_EXTS.map((e) => [e, CodeFileIcon])),
  ...Object.fromEntries(DATABASE_EXTS.map((e) => [e, DatabaseIcon])),
  ...Object.fromEntries(PYTHON_EXTS.map((e) => [e, PythonIcon])),
  ...Object.fromEntries(CSHARP_EXTS.map((e) => [e, CSharpIcon])),
  ...Object.fromEntries(VB_EXTS.map((e) => [e, VisualBasicIcon])),
  ...Object.fromEntries(SOLUTION_EXTS.map((e) => [e, SolutionFileIcon])),
  ...Object.fromEntries(TEXT_EXTS.map((e) => [e, TextFileIcon])),
  ...Object.fromEntries(LIBRARY_EXTS.map((e) => [e, LibraryFileIcon])),
  ...Object.fromEntries(EXECUTABLE_EXTS.map((e) => [e, ExecutableFileIcon])),
  ...Object.fromEntries(CERTIFICATE_EXTS.map((e) => [e, CertificateFileIcon])),
  ...Object.fromEntries(FONT_EXTS.map((e) => [e, FontFileIcon])),
  ...Object.fromEntries(CONFIG_EXTS.map((e) => [e, ConfigFileIcon])),
  ...Object.fromEntries(LOG_EXTS.map((e) => [e, LogFileIcon])),
  ...Object.fromEntries(DISK_IMAGE_EXTS.map((e) => [e, DiskImageFileIcon])),
  ...Object.fromEntries(RESOURCE_EXTS.map((e) => [e, ResourceFileIcon])),
  ...Object.fromEntries(PSD_EXTS.map((e) => [e, PhotoshopIcon])),
  ...Object.fromEntries(AI_EXTS.map((e) => [e, IllustratorIcon])),
  ...Object.fromEntries(POWERSHELL_EXTS.map((e) => [e, PowerShellIcon])),
  ...Object.fromEntries(REGISTRY_EXTS.map((e) => [e, RegistryFileIcon])),
  ...Object.fromEntries(BACKUP_EXTS.map((e) => [e, BackupFileIcon])),
  ...Object.fromEntries(RDP_EXTS.map((e) => [e, RemoteDesktopFileIcon])),
  ...Object.fromEntries(XLS_EXTS.map((e) => [e, ExcelIcon])),
  ...Object.fromEntries(PPT_EXTS.map((e) => [e, PowerPointIcon])),
  ...Object.fromEntries(DOC_EXTS.map((e) => [e, WordIcon])),
  pdf: PdfFileIcon,
};

export function getFileIconComponent(extension: string, isDirectory: boolean) {
  if (isDirectory) return FolderIcon;
  return EXT_MAP[extension] ?? GenericFileIcon;
}

export const OFFICE_EXTENSIONS = new Set([...DOC_EXTS, ...XLS_EXTS, ...PPT_EXTS]);
export const DOCX_EXTENSIONS = new Set(DOC_EXTS);
export const XLSX_EXTENSIONS = new Set(XLS_EXTS);
export const PPTX_EXTENSIONS = new Set(PPT_EXTS);

const KIND_CATEGORIES: { label: string; exts: Set<string> }[] = [
  { label: "Images", exts: new Set(IMAGE_EXTS) },
  { label: "Videos", exts: new Set(VIDEO_EXTS) },
  { label: "Audio", exts: new Set(AUDIO_EXTS) },
  { label: "Documents", exts: new Set([...DOC_EXTS, "pdf", ...TEXT_EXTS]) },
  { label: "Spreadsheets", exts: new Set(XLS_EXTS) },
  { label: "Presentations", exts: new Set(PPT_EXTS) },
  { label: "Archives", exts: new Set(ARCHIVE_EXTS) },
  {
    label: "Code",
    exts: new Set([
      ...CODE_EXTS,
      ...DATABASE_EXTS,
      ...PYTHON_EXTS,
      ...CSHARP_EXTS,
      ...VB_EXTS,
      ...SOLUTION_EXTS,
      ...RESOURCE_EXTS,
      ...POWERSHELL_EXTS,
    ]),
  },
  { label: "Config & Logs", exts: new Set([...CONFIG_EXTS, ...LOG_EXTS, ...REGISTRY_EXTS]) },
  { label: "Executables & Libraries", exts: new Set([...EXECUTABLE_EXTS, ...LIBRARY_EXTS, ...DISK_IMAGE_EXTS, ...RDP_EXTS]) },
  { label: "Certificates", exts: new Set(CERTIFICATE_EXTS) },
  { label: "Fonts", exts: new Set(FONT_EXTS) },
  { label: "Design", exts: new Set([...PSD_EXTS, ...AI_EXTS]) },
  { label: "Backups", exts: new Set(BACKUP_EXTS) },
];

export function getKindLabel(extension: string, isDirectory: boolean): string {
  if (isDirectory) return "Folders";
  for (const cat of KIND_CATEGORIES) {
    if (cat.exts.has(extension)) return cat.label;
  }
  return "Other";
}
