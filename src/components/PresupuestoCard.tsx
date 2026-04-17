import { motion } from "framer-motion";
import { Clock, Download, MessageCircle, Pencil, Trash2 } from "lucide-react";
import type { Presupuesto } from "../types";
import { formatCurrency, formatDate, getDaysUntilExpiry } from "../utils/date";

interface PresupuestoCardProps {
  presupuesto: Presupuesto;
  onSendWhatsApp: (presupuesto: Presupuesto) => Promise<void>;
  onEdit: (presupuesto: Presupuesto) => void;
  onDelete: (presupuesto: Presupuesto) => Promise<void>;
}

export function PresupuestoCard({
  presupuesto,
  onSendWhatsApp,
  onEdit,
  onDelete,
}: PresupuestoCardProps) {
  const diasRestantes = getDaysUntilExpiry(presupuesto.fechaVencimiento);
  const mostrarWarning = diasRestantes <= 5;

  const handleDownload = async () => {
    const { downloadPresupuestoPdf } = await import("../utils/pdf");
    await downloadPresupuestoPdf(presupuesto);
  };

  return (
    <motion.article
      whileHover={{ y: -3, scale: 1.01 }}
      transition={{ duration: 0.2 }}
      className="glass-panel p-4"
    >
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold text-slate-100">
            {presupuesto.cliente}
          </h3>
          <p className="text-sm text-slate-300">
            {presupuesto.vehiculo || "Vehiculo sin dato"}
          </p>
        </div>

        {mostrarWarning && (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/50 bg-amber-400/20 px-2.5 py-1 text-xs font-semibold text-amber-100">
            <Clock size={14} />
            Vence en {diasRestantes} dias
          </span>
        )}
      </header>

      <div className="space-y-1 text-sm text-slate-300">
        <p>Validez hasta: {formatDate(presupuesto.fechaVencimiento)}</p>
        <p>Items: {presupuesto.items.length}</p>
      </div>

      <p className="mt-3 text-2xl font-bold text-cyan-200">
        {formatCurrency(presupuesto.total)}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onEdit(presupuesto)}
          className="inline-flex items-center gap-2 rounded-lg border border-sky-300/50 bg-sky-300/10 px-3 py-2 text-sm text-sky-100 transition hover:bg-sky-300/25"
        >
          <Pencil size={15} />
          Editar
        </button>
        <button
          type="button"
          onClick={() => void handleDownload()}
          className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-sm text-slate-100 transition hover:bg-white/20"
        >
          <Download size={15} />
          PDF
        </button>
        <button
          type="button"
          onClick={() => void onSendWhatsApp(presupuesto)}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-400/85 px-3 py-2 text-sm font-medium text-slate-950 transition hover:bg-emerald-300"
        >
          <MessageCircle size={15} />
          Enviar por WhatsApp
        </button>
        <button
          type="button"
          onClick={() => void onDelete(presupuesto)}
          className="inline-flex items-center gap-2 rounded-lg border border-rose-300/45 bg-rose-300/10 px-3 py-2 text-sm text-rose-100 transition hover:bg-rose-300/25"
        >
          <Trash2 size={15} />
          Eliminar
        </button>
      </div>
    </motion.article>
  );
}
