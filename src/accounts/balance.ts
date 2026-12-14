export type LadoCuenta = "cliente" | "proveedor";

type Operacion =
  | { lado: "cliente"; tipo: "factura" | "cobro" | "nota-de-credito" }
  | { lado: "proveedor"; tipo: "factura" | "pago" | "nota-de-credito" };

export type MovimientoCuenta = Operacion & {
  id: string;
  empresaId: string;
  fechaEfectiva: string;
  importeCentavos: number;
  estado: "confirmado" | "pendiente";
};

export interface ConsultaSaldo {
  empresaId: string;
  lado: LadoCuenta;
  // El saldo inicial corresponde al comienzo de este día y excluye sus movimientos.
  apertura: { fecha: string; saldoCentavos: number | null };
  fechaCorte: string;
  movimientosCompletos: boolean;
}

export interface SaldoCuenta {
  variacionRegistradaCentavos: number;
  saldoAlCorteCentavos: number | null;
  movimientosIncluidos: string[];
}

function validarFecha(fecha: string): void {
  const dia = new Date(fecha + "T00:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !Number.isFinite(dia.getTime())
      || dia.toISOString().slice(0, 10) !== fecha) {
    throw new Error("Se requiere una fecha de calendario en formato AAAA-MM-DD.");
  }
}

function validarCentavos(importe: number): number {
  if (!Number.isSafeInteger(importe)) {
    throw new Error("El importe debe expresarse en centavos enteros dentro del rango seguro.");
  }
  return importe;
}

function importeFirmado(movimiento: MovimientoCuenta): number {
  const importe = validarCentavos(movimiento.importeCentavos);
  if (importe < 0) throw new Error("El tipo de movimiento determina el signo del importe.");
  if (movimiento.tipo === "factura") return importe;
  if (movimiento.tipo === "nota-de-credito"
      || (movimiento.lado === "cliente" && movimiento.tipo === "cobro")
      || (movimiento.lado === "proveedor" && movimiento.tipo === "pago")) return -importe;
  throw new Error("El tipo de movimiento no corresponde a esta cuenta.");
}

/**
 * Un saldo positivo es lo que el cliente debe a la empresa o lo que la empresa
 * debe al proveedor. Un saldo negativo es un crédito en sentido contrario.
 * Los cobros y pagos se computan aun cuando falte asignarlos a una factura.
 */
export function consultarSaldo(
  consulta: ConsultaSaldo,
  movimientos: readonly MovimientoCuenta[],
): SaldoCuenta {
  const { apertura, fechaCorte } = consulta;
  validarFecha(apertura.fecha);
  validarFecha(fechaCorte);
  if (apertura.fecha > fechaCorte) {
    throw new Error("La fecha de corte debe ser igual o posterior a la apertura.");
  }
  if (apertura.saldoCentavos !== null) validarCentavos(apertura.saldoCentavos);

  const incluidos = new Map<string, MovimientoCuenta>();
  let variacion = 0;
  for (const movimiento of movimientos) {
    if (movimiento.empresaId !== consulta.empresaId || movimiento.lado !== consulta.lado
        || movimiento.estado !== "confirmado") continue;
    validarFecha(movimiento.fechaEfectiva);
    if (movimiento.fechaEfectiva < apertura.fecha || movimiento.fechaEfectiva > fechaCorte) continue;

    if (!movimiento.id.trim()) throw new Error("Cada movimiento necesita un identificador.");
    const importe = importeFirmado(movimiento);
    const anterior = incluidos.get(movimiento.id);
    if (anterior) {
      if (anterior.importeCentavos !== movimiento.importeCentavos
          || anterior.fechaEfectiva !== movimiento.fechaEfectiva || anterior.tipo !== movimiento.tipo) {
        throw new Error("Hay registros incompatibles para el mismo movimiento: " + movimiento.id);
      }
      continue;
    }
    incluidos.set(movimiento.id, movimiento);
    variacion = validarCentavos(variacion + importe);
  }
  const saldo = apertura.saldoCentavos !== null && consulta.movimientosCompletos
    ? validarCentavos(apertura.saldoCentavos + variacion)
    : null;
  return {
    variacionRegistradaCentavos: variacion,
    saldoAlCorteCentavos: saldo,
    movimientosIncluidos: [...incluidos.keys()],
  };
}
