export function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(value: string) {
  return new Date(value).toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function getDaysUntilExpiry(value: string) {
  const now = new Date().getTime();
  const expiry = new Date(value).getTime();
  return Math.ceil((expiry - now) / (1000 * 60 * 60 * 24));
}
