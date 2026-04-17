import { motion } from "framer-motion";
import {
  DatabaseBackup,
  FileUp,
  FolderOpen,
  Pencil,
  Plus,
  Replace,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { db } from "../db";
import { formatCurrency } from "../utils/date";
import {
  clearBackupDir,
  exportBackup,
  getBackupDirHandle,
  importBackup,
  isFileSystemAccessSupported,
  parseBackup,
  pickBackupDir,
} from "../utils/backup";
import type { Servicio } from "../types";

interface ServiciosConfigProps {
  servicios: Servicio[];
}

export function ServiciosConfig({ servicios }: ServiciosConfigProps) {
  const [nombre, setNombre] = useState("");
  const [precioBase, setPrecioBase] = useState("");
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");
  const [backupDirSet, setBackupDirSet] = useState(false);
  const [servicioEnEdicionId, setServicioEnEdicionId] = useState<number | null>(
    null,
  );
  const [nombreEdicion, setNombreEdicion] = useState("");
  const [precioEdicion, setPrecioEdicion] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void getBackupDirHandle().then((h) => setBackupDirSet(h !== null));
  }, []);

  const handleAddServicio = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const precio = Number(precioBase);

    if (!nombre.trim() || Number.isNaN(precio) || precio <= 0) {
      window.alert(
        "Completa nombre y precio base valido para agregar un servicio.",
      );
      return;
    }

    await db.servicios.add({
      nombre: nombre.trim(),
      precioBase: precio,
    });

    setNombre("");
    setPrecioBase("");
  };

  const handlePickBackupDir = async () => {
    const handle = await pickBackupDir();
    setBackupDirSet(handle !== null);
  };

  const handleClearBackupDir = async () => {
    await clearBackupDir();
    setBackupDirSet(false);
  };

  const handleExport = async () => {
    await exportBackup();
  };

  const openImportPicker = (mode: "merge" | "replace") => {
    setImportMode(mode);
    fileInputRef.current?.click();
  };

  const handleImportFile = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const text = await file.text();

    try {
      const payload = parseBackup(text);
      if (importMode === "replace") {
        const accepted = window.confirm(
          "Se reemplazaran todos los datos actuales. Quieres continuar?",
        );
        if (!accepted) {
          return;
        }
      }

      await importBackup(payload, importMode);
      window.alert("Backup importado correctamente.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "No se pudo importar el backup seleccionado.";
      window.alert(message);
    } finally {
      event.target.value = "";
    }
  };

  const startEditServicio = (servicio: Servicio) => {
    setServicioEnEdicionId(servicio.id ?? null);
    setNombreEdicion(servicio.nombre);
    setPrecioEdicion(String(servicio.precioBase));
  };

  const cancelEditServicio = () => {
    setServicioEnEdicionId(null);
    setNombreEdicion("");
    setPrecioEdicion("");
  };

  const saveEditServicio = async (id: number) => {
    const precio = Number(precioEdicion);
    if (!nombreEdicion.trim() || Number.isNaN(precio) || precio <= 0) {
      window.alert("Completa un nombre y precio valido para actualizar.");
      return;
    }

    await db.servicios.update(id, {
      nombre: nombreEdicion.trim(),
      precioBase: precio,
    });
    cancelEditServicio();
  };

  const deleteServicio = async (servicio: Servicio) => {
    if (!servicio.id) {
      return;
    }

    const presupuestos = await db.presupuestos.toArray();
    const enUso = presupuestos.some((presupuesto) =>
      presupuesto.items.some((item) => item.servicioId === servicio.id),
    );

    if (enUso) {
      window.alert(
        "No se puede eliminar este servicio porque ya existe en presupuestos guardados.",
      );
      return;
    }

    const accepted = window.confirm(`Eliminar servicio ${servicio.nombre}?`);
    if (!accepted) {
      return;
    }

    await db.servicios.delete(servicio.id);
    if (servicioEnEdicionId === servicio.id) {
      cancelEditServicio();
    }
  };

  return (
    <motion.aside
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, delay: 0.1 }}
      className="glass-panel p-5"
    >
      <h2 className="mb-4 flex items-center gap-2 text-xl font-semibold text-slate-100">
        <Wrench size={18} className="text-cyan-200" />
        Catalogo de servicios
      </h2>

      <form onSubmit={handleAddServicio} className="mb-5 grid gap-3">
        <input
          value={nombre}
          onChange={(event) => setNombre(event.target.value)}
          type="text"
          placeholder="Nuevo servicio o repuesto"
          className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-slate-100 outline-none ring-cyan-300 transition focus:ring-2"
        />
        <input
          value={precioBase}
          onChange={(event) => setPrecioBase(event.target.value)}
          type="number"
          min={0}
          step="0.01"
          placeholder="Precio base"
          className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-slate-100 outline-none ring-cyan-300 transition focus:ring-2"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500/85 px-3 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
        >
          <Plus size={16} />
          Agregar servicio
        </button>
      </form>

      <div className="space-y-2">
        {servicios.map((servicio) => (
          <div
            key={servicio.id}
            className="rounded-xl border border-white/15 bg-slate-900/45 px-3 py-2"
          >
            {servicioEnEdicionId === servicio.id ? (
              <div className="space-y-2">
                <input
                  type="text"
                  value={nombreEdicion}
                  onChange={(event) => setNombreEdicion(event.target.value)}
                  className="w-full rounded-lg border border-white/20 bg-white/10 px-2 py-1.5 text-sm text-slate-100"
                />
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={precioEdicion}
                  onChange={(event) => setPrecioEdicion(event.target.value)}
                  className="w-full rounded-lg border border-white/20 bg-white/10 px-2 py-1.5 text-sm text-slate-100"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void saveEditServicio(servicio.id!)}
                    className="rounded-lg border border-cyan-300/40 bg-cyan-300/10 px-2 py-1.5 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-300/25"
                  >
                    Guardar
                  </button>
                  <button
                    type="button"
                    onClick={cancelEditServicio}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/25 bg-white/10 px-2 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-white/20"
                  >
                    <X size={13} />
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-slate-100">
                      {servicio.nombre}
                    </p>
                    <p className="text-xs text-cyan-200">
                      Base: {formatCurrency(servicio.precioBase)}
                    </p>
                  </div>

                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEditServicio(servicio)}
                      className="inline-flex items-center gap-1 rounded-md border border-sky-300/45 bg-sky-300/10 px-2 py-1 text-xs text-sky-100 transition hover:bg-sky-300/20"
                    >
                      <Pencil size={12} />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteServicio(servicio)}
                      className="inline-flex items-center gap-1 rounded-md border border-rose-300/45 bg-rose-300/10 px-2 py-1 text-xs text-rose-100 transition hover:bg-rose-300/20"
                    >
                      <Trash2 size={12} />
                      Eliminar
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      <div className="mt-5 border-t border-white/15 pt-4">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.14em] text-cyan-100">
          <DatabaseBackup size={15} />
          Backup local
        </h3>

        <div className="grid gap-2">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-300/40 bg-cyan-300/10 px-3 py-2 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-300/25"
          >
            <DatabaseBackup size={16} />
            Exportar JSON
          </button>

          {isFileSystemAccessSupported() && (
            <div className="rounded-xl border border-white/15 bg-white/5 p-3">
              <p className="mb-2 text-xs text-slate-400">
                Carpeta de backups automaticos:
              </p>
              {backupDirSet ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-emerald-300">
                    ✓ Carpeta configurada
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleClearBackupDir()}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-300/40 bg-rose-300/10 px-2 py-1 text-xs text-rose-200 transition hover:bg-rose-300/20"
                  >
                    <X size={12} />
                    Quitar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void handlePickBackupDir()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300/35 bg-amber-200/10 px-3 py-2 text-sm font-semibold text-amber-100 transition hover:bg-amber-300/25"
                >
                  <FolderOpen size={16} />
                  Seleccionar carpeta de backups
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => openImportPicker("merge")}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm font-semibold text-slate-100 transition hover:bg-white/20"
          >
            <FileUp size={16} />
            Importar y fusionar
          </button>

          <button
            type="button"
            onClick={() => openImportPicker("replace")}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300/35 bg-amber-200/10 px-3 py-2 text-sm font-semibold text-amber-100 transition hover:bg-amber-300/25"
          >
            <Replace size={16} />
            Importar y reemplazar
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          onChange={(event) => void handleImportFile(event)}
          className="hidden"
        />
      </div>
    </motion.aside>
  );
}
