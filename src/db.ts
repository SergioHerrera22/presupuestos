import Dexie, { type EntityTable } from "dexie";
import type { Presupuesto, Servicio } from "./types";

interface Setting {
  key: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  value: any;
}

export class TallerChapaDB extends Dexie {
  servicios!: EntityTable<Servicio, "id">;
  presupuestos!: EntityTable<Presupuesto, "id">;
  settings!: EntityTable<Setting, "key">;

  constructor() {
    super("TallerChapaDB");
    this.version(1).stores({
      servicios: "++id,nombre,precioBase",
      presupuestos: "++id,cliente,fechaVencimiento,total",
    });
    this.version(2).stores({
      servicios: "++id,nombre,precioBase",
      presupuestos: "++id,cliente,fechaVencimiento,total",
      settings: "key",
    });
  }
}

export const db = new TallerChapaDB();

const serviciosSemilla: Servicio[] = [
  { nombre: "Paño de pintura", precioBase: 85000 },
  { nombre: "Pulido completo", precioBase: 62000 },
  { nombre: "Reparacion de paragolpe", precioBase: 94000 },
  { nombre: "Desabollado de puerta", precioBase: 71000 },
];

export async function ensureSeedData() {
  const totalServicios = await db.servicios.count();
  if (totalServicios === 0) {
    await db.servicios.bulkAdd(serviciosSemilla);
  }
}
