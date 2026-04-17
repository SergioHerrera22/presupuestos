import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Layout } from "./components/Layout";
import { PresupuestoCard } from "./components/PresupuestoCard";
import { PresupuestoForm } from "./components/PresupuestoForm";
import { ServiciosConfig } from "./components/ServiciosConfig";
import { db, ensureSeedData } from "./db";
import type { Presupuesto } from "./types";
import { getDaysUntilExpiry } from "./utils/date";
import { autoBackupIfNeeded } from "./utils/backup";

type EstadoFiltro = "todos" | "vigentes" | "alerta" | "vencidos";

function App() {
  const [searchTerm, setSearchTerm] = useState("");
  const [estadoFiltro, setEstadoFiltro] = useState<EstadoFiltro>("todos");
  const [presupuestoEnEdicion, setPresupuestoEnEdicion] =
    useState<Presupuesto | null>(null);

  const servicios = useLiveQuery(
    () => db.servicios.orderBy("nombre").toArray(),
    [],
  );
  const presupuestos = useLiveQuery(
    () => db.presupuestos.orderBy("id").reverse().toArray(),
    [],
  );

  useEffect(() => {
    void ensureSeedData();
    void autoBackupIfNeeded();
  }, []);

  const proximosAVencer = useMemo(() => {
    if (!presupuestos) {
      return 0;
    }
    const now = new Date().getTime();
    return presupuestos.filter((presupuesto) => {
      const vencimiento = new Date(presupuesto.fechaVencimiento).getTime();
      const diasRestantes = Math.ceil(
        (vencimiento - now) / (1000 * 60 * 60 * 24),
      );
      return diasRestantes <= 5;
    }).length;
  }, [presupuestos]);

  const presupuestosFiltrados = useMemo(() => {
    if (!presupuestos) {
      return [];
    }

    const criterio = searchTerm.trim().toLowerCase();

    return presupuestos.filter((presupuesto) => {
      const diasRestantes = getDaysUntilExpiry(presupuesto.fechaVencimiento);
      const cumpleTexto =
        criterio.length === 0 ||
        presupuesto.cliente.toLowerCase().includes(criterio) ||
        presupuesto.vehiculo.toLowerCase().includes(criterio);

      let cumpleEstado = true;
      if (estadoFiltro === "vigentes") {
        cumpleEstado = diasRestantes > 5;
      }
      if (estadoFiltro === "alerta") {
        cumpleEstado = diasRestantes >= 0 && diasRestantes <= 5;
      }
      if (estadoFiltro === "vencidos") {
        cumpleEstado = diasRestantes < 0;
      }

      return cumpleTexto && cumpleEstado;
    });
  }, [estadoFiltro, presupuestos, searchTerm]);

  const handleOpenWhatsApp = async (presupuesto: Presupuesto) => {
    const { openPresupuestoWhatsApp } = await import("./utils/whatsapp");
    openPresupuestoWhatsApp(presupuesto);
  };

  const handleEditPresupuesto = (presupuesto: Presupuesto) => {
    setPresupuestoEnEdicion(presupuesto);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeletePresupuesto = async (presupuesto: Presupuesto) => {
    if (!presupuesto.id) {
      return;
    }

    const accepted = window.confirm(
      `Eliminar presupuesto de ${presupuesto.cliente}?`,
    );
    if (!accepted) {
      return;
    }

    await db.presupuestos.delete(presupuesto.id);
    if (presupuestoEnEdicion?.id === presupuesto.id) {
      setPresupuestoEnEdicion(null);
    }
  };

  const handleFinishEdit = () => {
    setPresupuestoEnEdicion(null);
  };

  return (
    <Layout
      cantidadServicios={servicios?.length ?? 0}
      cantidadPresupuestos={presupuestos?.length ?? 0}
      cantidadVencimientos={proximosAVencer}
    >
      <section className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <PresupuestoForm
          servicios={servicios ?? []}
          presupuestoEnEdicion={presupuestoEnEdicion}
          onFinishEdit={handleFinishEdit}
        />
        <ServiciosConfig servicios={servicios ?? []} />
      </section>

      <section className="space-y-4 pb-8">
        <div className="glass-panel space-y-3 p-4">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-100">
            Presupuestos guardados
          </h2>
          <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              type="text"
              placeholder="Buscar por cliente o vehiculo"
              className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-slate-100 outline-none ring-cyan-300 transition focus:ring-2"
            />

            <select
              value={estadoFiltro}
              onChange={(event) =>
                setEstadoFiltro(event.target.value as EstadoFiltro)
              }
              className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-slate-100 outline-none ring-cyan-300 transition focus:ring-2"
            >
              <option value="todos" className="text-slate-900">
                Todos
              </option>
              <option value="vigentes" className="text-slate-900">
                Vigentes
              </option>
              <option value="alerta" className="text-slate-900">
                Alertas (0 a 5 dias)
              </option>
              <option value="vencidos" className="text-slate-900">
                Vencidos
              </option>
            </select>
          </div>
        </div>

        {!presupuestos?.length ? (
          <div className="glass-panel p-6 text-center text-sm text-slate-300">
            No hay presupuestos todavía. Crea el primero desde el formulario.
          </div>
        ) : presupuestosFiltrados.length === 0 ? (
          <div className="glass-panel p-6 text-center text-sm text-slate-300">
            No hay resultados para los filtros seleccionados.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {presupuestosFiltrados.map((presupuesto: Presupuesto) => (
              <PresupuestoCard
                key={presupuesto.id}
                presupuesto={presupuesto}
                onSendWhatsApp={handleOpenWhatsApp}
                onEdit={handleEditPresupuesto}
                onDelete={handleDeletePresupuesto}
              />
            ))}
          </div>
        )}
      </section>
    </Layout>
  );
}

export default App;
