export interface Servicio {
  id?: number;
  nombre: string;
  precioBase: number;
}

export interface PresupuestoItem {
  servicioId: number;
  servicioNombre: string;
  repuestoNombre?: string;
  precio: number;
  costoRepuestos: number;
  total: number;
}

export interface Presupuesto {
  id?: number;
  cliente: string;
  vehiculo: string;
  telefono: string;
  fechaCreacion: string;
  fechaVencimiento: string;
  total: number;
  items: PresupuestoItem[];
}
