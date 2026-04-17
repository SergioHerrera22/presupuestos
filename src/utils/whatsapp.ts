import type { Presupuesto } from "../types";
import { formatCurrency, formatDate } from "./date";

export function openPresupuestoWhatsApp(presupuesto: Presupuesto) {
  const numeroLimpio = presupuesto.telefono.replace(/\D/g, "");
  const texto = `Hola ${presupuesto.cliente}, te adjunto el presupuesto para tu ${
    presupuesto.vehiculo || "vehiculo"
  }. El total es ${formatCurrency(
    presupuesto.total,
  )} y tiene validez hasta el ${formatDate(presupuesto.fechaVencimiento)}.`;

  const url = numeroLimpio
    ? `https://wa.me/${numeroLimpio}?text=${encodeURIComponent(texto)}`
    : `https://wa.me/?text=${encodeURIComponent(texto)}`;

  window.open(url, "_blank", "noopener,noreferrer");
}
