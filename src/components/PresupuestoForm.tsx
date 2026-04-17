import { motion } from "framer-motion";
import { Car, Save } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { db } from "../db";
import type { Presupuesto, PresupuestoItem, Servicio } from "../types";
import { formatCurrency } from "../utils/date";

interface PresupuestoFormProps {
  servicios: Servicio[];
  presupuestoEnEdicion: Presupuesto | null;
  onFinishEdit: () => void;
}

function createEmptyItem(servicio?: Servicio): PresupuestoItem {
  return {
    servicioId: servicio?.id ?? 0,
    servicioNombre: servicio?.nombre ?? "",
    repuestoNombre: "",
    precio: servicio?.precioBase ?? 0,
    costoRepuestos: 0,
    total: servicio?.precioBase ?? 0,
  };
}

function getItemTotal(precio: number, costoRepuestos: number) {
  return Number((precio + costoRepuestos).toFixed(2));
}

export function PresupuestoForm({
  servicios,
  presupuestoEnEdicion,
  onFinishEdit,
}: PresupuestoFormProps) {
  const [cliente, setCliente] = useState("");
  const [vehiculo, setVehiculo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [items, setItems] = useState<PresupuestoItem[]>([]);
  const [repuestosAbiertos, setRepuestosAbiertos] = useState<Set<number>>(
    new Set(),
  );
  const initializedDefaultItemRef = useRef(false);

  const total = useMemo(
    () =>
      items.reduce(
        (acc, item) => acc + getItemTotal(item.precio, item.costoRepuestos),
        0,
      ),
    [items],
  );

  useEffect(() => {
    if (!initializedDefaultItemRef.current && servicios.length > 0) {
      setItems([createEmptyItem(servicios[0])]);
      initializedDefaultItemRef.current = true;
    }
  }, [servicios]);

  useEffect(() => {
    if (!presupuestoEnEdicion) {
      return;
    }

    setCliente(presupuestoEnEdicion.cliente);
    setVehiculo(presupuestoEnEdicion.vehiculo);
    setTelefono(presupuestoEnEdicion.telefono);
    const mapped = presupuestoEnEdicion.items.map((item) => ({
      ...item,
      repuestoNombre: item.repuestoNombre ?? "",
    }));
    setItems(mapped);
    setRepuestosAbiertos(
      new Set(
        mapped
          .map((item, idx) =>
            item.costoRepuestos > 0 || item.repuestoNombre.length > 0
              ? idx
              : -1,
          )
          .filter((idx) => idx >= 0),
      ),
    );
    initializedDefaultItemRef.current = true;
  }, [presupuestoEnEdicion]);

  const addItem = () => {
    setItems((current) => [...current, createEmptyItem(servicios[0])]);
  };

  const removeItem = (index: number) => {
    setItems((current) =>
      current.filter((_, itemIndex) => itemIndex !== index),
    );
    setRepuestosAbiertos((prev) => {
      const next = new Set<number>();
      for (const i of prev) {
        if (i < index) next.add(i);
        else if (i > index) next.add(i - 1);
      }
      return next;
    });
  };

  const updateItem = (index: number, item: PresupuestoItem) => {
    setItems((current) =>
      current.map((currentItem, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              total: getItemTotal(item.precio, item.costoRepuestos),
            }
          : currentItem,
      ),
    );
  };

  const handleServiceChange = (index: number, servicioId: number) => {
    const servicio = servicios.find((srv) => srv.id === servicioId);
    if (!servicio) {
      return;
    }
    const current = items[index];
    updateItem(index, {
      ...current,
      servicioId,
      servicioNombre: servicio.nombre,
      precio: servicio.precioBase,
    });
  };

  const handleManualPriceChange = (index: number, newPrice: number) => {
    const current = items[index];
    if (newPrice < current.precio) {
      const accepted = window.confirm(
        "Estas bajando el precio manualmente. Quieres continuar?",
      );
      if (!accepted) {
        return;
      }
    }
    updateItem(index, {
      ...current,
      precio: newPrice,
    });
  };

  const toggleRepuesto = (index: number, checked: boolean) => {
    setRepuestosAbiertos((prev) => {
      const next = new Set(prev);
      if (checked) next.add(index);
      else next.delete(index);
      return next;
    });
    if (!checked) {
      const current = items[index];
      updateItem(index, { ...current, repuestoNombre: "", costoRepuestos: 0 });
    }
  };

  const handleRepuestoDescChange = (index: number, desc: string) => {
    const current = items[index];
    updateItem(index, { ...current, repuestoNombre: desc });
  };

  const handleRepuestoPrecioChange = (index: number, precio: number) => {
    const current = items[index];
    updateItem(index, { ...current, costoRepuestos: precio });
  };

  const resetForm = () => {
    setCliente("");
    setVehiculo("");
    setTelefono("");
    setItems(servicios.length ? [createEmptyItem(servicios[0])] : []);
    setRepuestosAbiertos(new Set());
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!cliente.trim()) {
      window.alert("Ingresa el nombre del cliente antes de guardar.");
      return;
    }

    if (!items.length) {
      window.alert("Agrega al menos un servicio al presupuesto.");
      return;
    }

    const normalizedItems = items.map((item) => ({
      ...item,
      total: getItemTotal(item.precio, item.costoRepuestos),
    }));

    const totalPresupuesto = normalizedItems.reduce(
      (acc, item) => acc + item.total,
      0,
    );

    const fechaCreacion = new Date();
    const fechaVencimiento = new Date();
    fechaVencimiento.setDate(fechaCreacion.getDate() + 30);

    const payload: Presupuesto = {
      cliente: cliente.trim(),
      vehiculo: vehiculo.trim(),
      telefono: telefono.trim(),
      fechaCreacion: fechaCreacion.toISOString(),
      fechaVencimiento: fechaVencimiento.toISOString(),
      total: Number(totalPresupuesto.toFixed(2)),
      items: normalizedItems,
    };

    let savedPresupuesto: Presupuesto;

    if (presupuestoEnEdicion?.id) {
      await db.presupuestos.put({
        ...payload,
        id: presupuestoEnEdicion.id,
      });
      savedPresupuesto = { ...payload, id: presupuestoEnEdicion.id };
      window.alert("Presupuesto actualizado con exito.");
      onFinishEdit();
    } else {
      const id = await db.presupuestos.add(payload);
      savedPresupuesto = { ...payload, id };
      const { downloadPresupuestoPdf } = await import("../utils/pdf");
      await downloadPresupuestoPdf(savedPresupuesto);
      window.alert("Presupuesto guardado y PDF generado con exito.");
    }

    resetForm();
  };

  const handleCancelEdit = () => {
    resetForm();
    onFinishEdit();
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="glass-panel p-5"
    >
      <h2 className="mb-4 flex items-center gap-2 text-xl font-semibold text-slate-100">
        <Car size={18} className="text-cyan-200" />
        {presupuestoEnEdicion ? "Editar presupuesto" : "Nuevo presupuesto"}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3 md:grid-cols-3">
          <input
            value={cliente}
            onChange={(event) => setCliente(event.target.value)}
            type="text"
            placeholder="Cliente"
            className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-slate-100 outline-none ring-cyan-300 transition focus:ring-2"
            required
          />
          <input
            value={vehiculo}
            onChange={(event) => setVehiculo(event.target.value)}
            type="text"
            placeholder="Vehiculo"
            className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-slate-100 outline-none ring-cyan-300 transition focus:ring-2"
          />
          <input
            value={telefono}
            onChange={(event) => setTelefono(event.target.value)}
            type="text"
            placeholder="Telefono WhatsApp (ej: 549... )"
            className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-slate-100 outline-none ring-cyan-300 transition focus:ring-2"
          />
        </div>

        <div className="space-y-3">
          {items.map((item, index) => (
            <motion.article
              key={`${item.servicioId}-${index}`}
              whileHover={{ y: -2 }}
              transition={{ duration: 0.2 }}
              className="rounded-xl border border-white/15 bg-slate-900/45 p-3"
            >
              <div className="grid gap-2 md:grid-cols-[2fr_1fr_auto]">
                <select
                  value={item.servicioId}
                  onChange={(event) =>
                    handleServiceChange(index, Number(event.target.value))
                  }
                  className="rounded-lg border border-white/20 bg-white/10 px-2 py-2 text-sm text-slate-100"
                >
                  <option value={0}>Selecciona un servicio</option>
                  {servicios.map((servicio) => (
                    <option
                      key={servicio.id}
                      value={servicio.id}
                      className="text-slate-900"
                    >
                      {servicio.nombre}
                    </option>
                  ))}
                </select>

                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={item.precio}
                  onChange={(event) =>
                    handleManualPriceChange(index, Number(event.target.value))
                  }
                  className="rounded-lg border border-white/20 bg-white/10 px-2 py-2 text-sm text-slate-100"
                  title="Precio del servicio"
                />

                <button
                  type="button"
                  onClick={() => removeItem(index)}
                  className="rounded-lg border border-rose-300/40 px-3 py-2 text-sm text-rose-100 transition hover:bg-rose-400/25"
                >
                  Quitar
                </button>
              </div>

              <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={repuestosAbiertos.has(index)}
                  onChange={(event) =>
                    toggleRepuesto(index, event.target.checked)
                  }
                  className="h-4 w-4 rounded accent-cyan-400"
                />
                Agregar repuestos
              </label>

              {repuestosAbiertos.has(index) && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="mt-2 grid gap-2 md:grid-cols-[2fr_1fr]"
                >
                  <input
                    type="text"
                    placeholder="Descripcion del repuesto"
                    value={item.repuestoNombre ?? ""}
                    onChange={(event) =>
                      handleRepuestoDescChange(index, event.target.value)
                    }
                    className="rounded-lg border border-amber-300/30 bg-amber-100/5 px-2 py-2 text-sm text-slate-100 outline-none ring-amber-300 transition focus:ring-2"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="Precio del repuesto"
                    value={item.costoRepuestos || ""}
                    onChange={(event) =>
                      handleRepuestoPrecioChange(
                        index,
                        Number(event.target.value),
                      )
                    }
                    className="rounded-lg border border-amber-300/30 bg-amber-100/5 px-2 py-2 text-sm text-slate-100 outline-none ring-amber-300 transition focus:ring-2"
                  />
                </motion.div>
              )}

              <p className="mt-2 text-right text-sm text-cyan-100">
                Total item:{" "}
                {formatCurrency(getItemTotal(item.precio, item.costoRepuestos))}
              </p>
            </motion.article>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={addItem}
            className="rounded-xl border border-cyan-300/40 px-4 py-2 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-400/20"
          >
            Agregar servicio
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500/90 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
          >
            <Save size={16} />
            {presupuestoEnEdicion
              ? "Actualizar presupuesto"
              : "Guardar presupuesto + PDF"}
          </button>

          {presupuestoEnEdicion && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold text-slate-100 transition hover:bg-white/20"
            >
              Cancelar edicion
            </button>
          )}
        </div>

        <div className="rounded-xl border border-white/15 bg-slate-950/50 px-4 py-3">
          <p className="text-sm text-slate-300">Total en tiempo real</p>
          <p className="text-2xl font-bold text-cyan-200">
            {formatCurrency(total)}
          </p>
        </div>
      </form>
    </motion.section>
  );
}
