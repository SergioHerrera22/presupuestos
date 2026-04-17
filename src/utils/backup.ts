import { db } from "../db";
import type { Presupuesto, Servicio } from "../types";

// Minimal types for File System Access API (not yet fully in TS DOM lib)
interface FSFileHandle {
  createWritable(): Promise<{
    write(data: string): Promise<void>;
    close(): Promise<void>;
  }>;
}
interface FSDirectoryHandle {
  getFileHandle(name: string, opts: { create: boolean }): Promise<FSFileHandle>;
  queryPermission(opts: { mode: string }): Promise<PermissionState>;
  requestPermission(opts: { mode: string }): Promise<PermissionState>;
}
declare global {
  interface Window {
    showDirectoryPicker?: (opts?: {
      mode?: string;
    }) => Promise<FSDirectoryHandle>;
  }
}

export interface BackupPayload {
  app: "TallerChapaDB";
  version: 1;
  exportedAt: string;
  servicios: Servicio[];
  presupuestos: Presupuesto[];
}

function stripIds<T extends { id?: number }>(list: T[]): Omit<T, "id">[] {
  return list.map(({ id: _id, ...rest }) => rest);
}

// ─── Backup directory (File System Access API) ───────────────────────────────
const DIR_SETTING_KEY = "backupDirHandle";

export function isFileSystemAccessSupported(): boolean {
  return typeof window.showDirectoryPicker === "function";
}

export async function getBackupDirHandle(): Promise<FSDirectoryHandle | null> {
  try {
    const row = await db.settings.get(DIR_SETTING_KEY);
    return (row?.value as FSDirectoryHandle) ?? null;
  } catch {
    return null;
  }
}

export async function pickBackupDir(): Promise<FSDirectoryHandle | null> {
  if (!window.showDirectoryPicker) {
    window.alert(
      "Tu navegador no soporta seleccionar carpetas. Usa Chrome o Edge.",
    );
    return null;
  }
  try {
    const handle = await window.showDirectoryPicker({ mode: "readwrite" });
    await db.settings.put({ key: DIR_SETTING_KEY, value: handle });
    return handle;
  } catch {
    // Usuario canceló el diálogo
    return null;
  }
}

export async function clearBackupDir(): Promise<void> {
  await db.settings.delete(DIR_SETTING_KEY);
}

async function writeToDir(
  handle: FSDirectoryHandle,
  payload: BackupPayload,
): Promise<boolean> {
  try {
    let perm = await handle.queryPermission({ mode: "readwrite" });
    if (perm !== "granted") {
      perm = await handle.requestPermission({ mode: "readwrite" });
    }
    if (perm !== "granted") return false;

    const filename = `tallerchapa-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const fileHandle = await handle.getFileHandle(filename, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(JSON.stringify(payload, null, 2));
    await writable.close();
    return true;
  } catch {
    return false;
  }
}

// ─── Core helpers ─────────────────────────────────────────────────────────────
const AUTO_BACKUP_KEY = "tallerchapa_last_auto_backup";

async function buildPayload(): Promise<BackupPayload> {
  const [servicios, presupuestos] = await Promise.all([
    db.servicios.toArray(),
    db.presupuestos.toArray(),
  ]);
  return {
    app: "TallerChapaDB",
    version: 1,
    exportedAt: new Date().toISOString(),
    servicios,
    presupuestos,
  };
}

export async function exportBackup() {
  const payload = await buildPayload();

  // Si hay carpeta configurada, escribir ahí; si no, descarga normal
  const dirHandle = await getBackupDirHandle();
  if (dirHandle) {
    const ok = await writeToDir(dirHandle, payload);
    if (ok) return;
  }
  triggerDownload(payload);
}

function triggerDownload(payload: BackupPayload) {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `tallerchapa-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Llama esta funcion al iniciar la app.
 * Si hoy no se hizo backup automatico todavia, descarga el JSON y registra la fecha.
 * Solo se ejecuta una vez por dia calendario.
 */
export async function autoBackupIfNeeded(): Promise<boolean> {
  const today = new Date().toISOString().slice(0, 10);
  const last = localStorage.getItem(AUTO_BACKUP_KEY);
  if (last === today) return false;

  const payload = await buildPayload();
  if (payload.presupuestos.length === 0 && payload.servicios.length === 0)
    return false;

  const dirHandle = await getBackupDirHandle();
  if (dirHandle) {
    const ok = await writeToDir(dirHandle, payload);
    if (ok) {
      localStorage.setItem(AUTO_BACKUP_KEY, today);
      return true;
    }
  }

  // Fallback: descarga al navegador
  triggerDownload(payload);
  localStorage.setItem(AUTO_BACKUP_KEY, today);
  return true;
}

export function parseBackup(text: string): BackupPayload {
  const raw = JSON.parse(text) as Partial<BackupPayload>;

  if (raw.app !== "TallerChapaDB" || raw.version !== 1) {
    throw new Error("El archivo no corresponde al formato de backup esperado.");
  }

  if (!Array.isArray(raw.servicios) || !Array.isArray(raw.presupuestos)) {
    throw new Error("El backup no contiene colecciones validas.");
  }

  return {
    app: "TallerChapaDB",
    version: 1,
    exportedAt: raw.exportedAt ?? new Date().toISOString(),
    servicios: raw.servicios,
    presupuestos: raw.presupuestos,
  };
}

export async function importBackup(
  payload: BackupPayload,
  mode: "merge" | "replace",
) {
  await db.transaction("rw", db.servicios, db.presupuestos, async () => {
    if (mode === "replace") {
      await db.servicios.clear();
      await db.presupuestos.clear();
    }

    const serviciosToInsert = stripIds(payload.servicios);
    const presupuestosToInsert = stripIds(payload.presupuestos);

    if (serviciosToInsert.length > 0) {
      await db.servicios.bulkAdd(serviciosToInsert);
    }

    if (presupuestosToInsert.length > 0) {
      await db.presupuestos.bulkAdd(presupuestosToInsert);
    }
  });
}
