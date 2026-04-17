import { motion } from "framer-motion";
import { Car, Clock, FileText, Wrench } from "lucide-react";
import type { ReactNode } from "react";

interface LayoutProps {
  children: ReactNode;
  cantidadServicios: number;
  cantidadPresupuestos: number;
  cantidadVencimientos: number;
}

export function Layout({
  children,
  cantidadServicios,
  cantidadPresupuestos,
  cantidadVencimientos,
}: LayoutProps) {
  const cards = [
    {
      label: "Servicios",
      value: cantidadServicios,
      icon: Wrench,
    },
    {
      label: "Presupuestos",
      value: cantidadPresupuestos,
      icon: FileText,
    },
    {
      label: "Proximos a vencer",
      value: cantidadVencimientos,
      icon: Clock,
    },
  ];

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-6 px-4 py-7 text-slate-100 sm:px-6 lg:px-8">
      <motion.header
        initial={{ opacity: 0, y: -25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="glass-panel relative overflow-hidden p-6"
      >
        <div className="pointer-events-none absolute -left-24 top-0 h-48 w-48 rounded-full bg-cyan-400/15 blur-2xl" />
        <div className="pointer-events-none absolute -right-20 bottom-2 h-44 w-44 rounded-full bg-blue-500/20 blur-2xl" />

        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs uppercase tracking-[0.2em] text-cyan-200">
              <Car size={14} />
              Gestion Offline-First
            </p>
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-slate-50 sm:text-4xl">
              Taller de Chapa y Pintura
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
              Presupuestos locales con Dexie, validez automatica y envio rapido
              por WhatsApp.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:min-w-96">
            {cards.map((card) => (
              <motion.article
                key={card.label}
                whileHover={{ y: -4, scale: 1.01 }}
                transition={{ duration: 0.18 }}
                className="rounded-xl border border-white/20 bg-white/10 p-4"
              >
                <div className="mb-2 flex items-center justify-between text-cyan-100">
                  <card.icon size={16} />
                  <span className="text-2xl font-semibold leading-none">
                    {card.value}
                  </span>
                </div>
                <p className="text-xs uppercase tracking-[0.16em] text-slate-300">
                  {card.label}
                </p>
              </motion.article>
            ))}
          </div>
        </div>
      </motion.header>

      {children}
    </main>
  );
}
