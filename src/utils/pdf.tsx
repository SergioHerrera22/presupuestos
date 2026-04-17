import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  pdf,
} from "@react-pdf/renderer";
import type { Presupuesto } from "../types";
import { formatCurrency, formatDate } from "./date";

const C = {
  navy: "#0c2d4e",
  blue: "#1a5e8a",
  lightBlue: "#dce8f6",
  midBlue: "#b3d0eb",
  white: "#ffffff",
  gray1: "#f0f5fb",
  gray2: "#e2ecf5",
  gray3: "#c8d9eb",
  text: "#0f2a42",
  muted: "#4e7096",
  accent: "#0d6eaa",
};

const styles = StyleSheet.create({
  page: {
    padding: "28 30",
    fontFamily: "Helvetica",
    fontSize: 10,
    backgroundColor: C.white,
    color: C.text,
  },

  // Header
  headerBar: {
    backgroundColor: C.navy,
    borderRadius: 6,
    padding: "12 16",
    marginBottom: 14,
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  headerTitle: { fontSize: 18, fontWeight: 700, color: C.white },
  headerSub: { fontSize: 9, color: "#9cc3e0", marginTop: 3 },
  headerBadge: {
    backgroundColor: "#1a5e8a",
    borderRadius: 4,
    padding: "4 8",
    fontSize: 8,
    color: C.white,
    textAlign: "right",
  },

  // Info grid
  infoGrid: { display: "flex", flexDirection: "row", gap: 8, marginBottom: 14 },
  infoCard: {
    flex: 1,
    backgroundColor: C.gray1,
    border: `1 solid ${C.gray3}`,
    borderRadius: 6,
    padding: "7 10",
  },
  infoLabel: {
    fontSize: 7.5,
    color: C.muted,
    textTransform: "uppercase",
    marginBottom: 3,
  },
  infoValue: { fontSize: 10, color: C.text, fontWeight: 600 },

  // Section title
  sectionTitle: {
    fontSize: 9.5,
    fontWeight: 700,
    color: C.blue,
    textTransform: "uppercase",
    marginBottom: 6,
    marginTop: 2,
  },

  // Table
  table: {
    border: `1 solid ${C.midBlue}`,
    borderRadius: 6,
    overflow: "hidden",
    marginBottom: 12,
  },
  tableHead: {
    display: "flex",
    flexDirection: "row",
    backgroundColor: C.blue,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  // Services table (2 cols: name + price)
  thWide: { flex: 1, fontSize: 8, color: C.white, fontWeight: 700 },
  thRight: {
    width: "25%",
    fontSize: 8,
    color: C.white,
    fontWeight: 700,
    textAlign: "right",
  },
  tableRowEven: {
    display: "flex",
    flexDirection: "row",
    backgroundColor: C.gray1,
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderTop: `1 solid ${C.gray2}`,
  },
  tableRowOdd: {
    display: "flex",
    flexDirection: "row",
    backgroundColor: C.white,
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderTop: `1 solid ${C.gray2}`,
  },
  tdWide: { flex: 1, fontSize: 9 },
  tdRight: { width: "25%", fontSize: 9, textAlign: "right" },
  // Repuestos table header (amber tint)
  tableHeadAmber: {
    display: "flex",
    flexDirection: "row",
    backgroundColor: "#6b4c00",
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  tableRepuesto: {
    border: `1 solid #d4a958`,
    borderRadius: 6,
    overflow: "hidden",
    marginBottom: 12,
  },
  tableRepuestoRowEven: {
    display: "flex",
    flexDirection: "row",
    backgroundColor: "#fdf8ee",
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderTop: `1 solid #e8d5a3`,
  },
  tableRepuestoRowOdd: {
    display: "flex",
    flexDirection: "row",
    backgroundColor: C.white,
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderTop: `1 solid #e8d5a3`,
  },

  // Summary
  summaryWrap: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "flex-end",
    marginBottom: 16,
  },
  summaryBox: {
    width: "40%",
    border: `1 solid ${C.midBlue}`,
    borderRadius: 6,
    padding: "8 10",
    backgroundColor: C.gray1,
  },
  summaryRow: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 9.5,
    color: C.muted,
    marginBottom: 4,
  },
  summaryDivider: { borderTop: `1 solid ${C.midBlue}`, marginVertical: 5 },
  summaryTotal: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 12,
    color: C.navy,
    fontWeight: 700,
  },

  // Footer
  footer: {
    borderTop: `1 solid ${C.gray3}`,
    paddingTop: 7,
    fontSize: 8,
    color: C.muted,
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
  },
});

function PresupuestoDocument({ presupuesto }: { presupuesto: Presupuesto }) {
  const subtotalServicios = presupuesto.items.reduce((s, i) => s + i.precio, 0);
  const subtotalRepuestos = presupuesto.items.reduce(
    (s, i) => s + i.costoRepuestos,
    0,
  );

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.headerBar}>
          <View>
            <Text style={styles.headerTitle}>Taller Chapa y Pintura</Text>
            <Text style={styles.headerSub}>
              Presupuesto generado localmente — Offline First
            </Text>
          </View>
          <View style={styles.headerBadge}>
            <Text>Valido hasta</Text>
            <Text>{formatDate(presupuesto.fechaVencimiento)}</Text>
          </View>
        </View>

        {/* Info */}
        <View style={styles.infoGrid}>
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Cliente</Text>
            <Text style={styles.infoValue}>{presupuesto.cliente}</Text>
          </View>
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Vehiculo</Text>
            <Text style={styles.infoValue}>
              {presupuesto.vehiculo || "No informado"}
            </Text>
          </View>
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Telefono</Text>
            <Text style={styles.infoValue}>
              {presupuesto.telefono || "No informado"}
            </Text>
          </View>
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Fecha emision</Text>
            <Text style={styles.infoValue}>
              {formatDate(presupuesto.fechaCreacion)}
            </Text>
          </View>
        </View>

        {/* Servicios table */}
        <Text style={styles.sectionTitle}>Mano de obra / Servicios</Text>
        <View style={styles.table}>
          <View style={styles.tableHead}>
            <Text style={styles.thWide}>Servicio</Text>
            <Text style={styles.thRight}>Precio</Text>
          </View>
          {presupuesto.items.map((item, idx) => (
            <View
              key={`srv-${item.servicioId}-${idx}`}
              style={idx % 2 === 0 ? styles.tableRowEven : styles.tableRowOdd}
            >
              <Text style={styles.tdWide}>{item.servicioNombre}</Text>
              <Text style={styles.tdRight}>{formatCurrency(item.precio)}</Text>
            </View>
          ))}
        </View>

        {/* Repuestos table — solo si hay al menos uno */}
        {presupuesto.items.some(
          (i) => i.costoRepuestos > 0 || i.repuestoNombre,
        ) && (
          <>
            <Text style={styles.sectionTitle}>Repuestos</Text>
            <View style={styles.tableRepuesto}>
              <View style={styles.tableHeadAmber}>
                <Text style={styles.thWide}>Descripcion</Text>
                <Text style={styles.thRight}>Precio</Text>
              </View>
              {presupuesto.items
                .filter((i) => i.costoRepuestos > 0 || i.repuestoNombre)
                .map((item, idx) => (
                  <View
                    key={`rep-${item.servicioId}-${idx}`}
                    style={
                      idx % 2 === 0
                        ? styles.tableRepuestoRowEven
                        : styles.tableRepuestoRowOdd
                    }
                  >
                    <Text style={styles.tdWide}>
                      {item.repuestoNombre || item.servicioNombre}
                    </Text>
                    <Text style={styles.tdRight}>
                      {formatCurrency(item.costoRepuestos)}
                    </Text>
                  </View>
                ))}
            </View>
          </>
        )}

        {/* Summary */}
        <View style={styles.summaryWrap}>
          <View style={styles.summaryBox}>
            <View style={styles.summaryRow}>
              <Text>Subtotal servicios</Text>
              <Text>{formatCurrency(subtotalServicios)}</Text>
            </View>
            {subtotalRepuestos > 0 && (
              <View style={styles.summaryRow}>
                <Text>Subtotal repuestos</Text>
                <Text>{formatCurrency(subtotalRepuestos)}</Text>
              </View>
            )}
            <View style={styles.summaryDivider} />
            <View style={styles.summaryTotal}>
              <Text>TOTAL</Text>
              <Text>{formatCurrency(presupuesto.total)}</Text>
            </View>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text>Gracias por confiar en nuestro taller.</Text>
          <Text>
            Valido hasta el {formatDate(presupuesto.fechaVencimiento)}
          </Text>
        </View>
      </Page>
    </Document>
  );
}

export async function downloadPresupuestoPdf(presupuesto: Presupuesto) {
  const blob = await pdf(
    <PresupuestoDocument presupuesto={presupuesto} />,
  ).toBlob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `presupuesto-${presupuesto.id ?? "nuevo"}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}
