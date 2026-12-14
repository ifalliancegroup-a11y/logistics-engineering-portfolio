export interface ViajeDelChofer {
  viajeId: string;
  choferId: string;
  periodoLiquidacion: string;
  realizado: boolean;
  baseFleteCentavos: number | null;
  porcentaje: number | null;
  importeGanadoCentavos: number | null;
}

export interface GastoDeViaje {
  gastoId: string;
  viajeId: string;
  periodoLiquidacion: string;
  // Identifica al chofer que puso dinero propio, aunque otra persona cargue el ticket.
  choferQueAdelantoId: string | null;
  reintegrable: boolean;
  estado: "pendiente" | "aprobado" | "rechazado";
  importeCentavos: number;
}

export interface PagoAlChofer {
  pagoId: string;
  choferId: string;
  periodoLiquidacion: string;
  fechaPago: string;
  tipo: "adelanto" | "pago";
  importeCentavos: number;
  comprobanteId?: string;
  numeroTransferencia?: string;
  detalle?: string;
}

export interface DatosDeLiquidacion {
  viajes: readonly ViajeDelChofer[];
  gastos: readonly GastoDeViaje[];
  pagos: readonly PagoAlChofer[];
}

function centavosSeguros(valor: number): number {
  if (!Number.isSafeInteger(valor)) {
    throw new RangeError("El importe en centavos debe ser un entero seguro.");
  }
  return valor;
}

function sumarRegistros<T>(
  registros: readonly T[],
  obtenerId: (registro: T) => string,
  obtenerImporte: (registro: T) => number | null,
): number {
  const vistos = new Set<string>();
  let total = 0;
  for (const registro of registros) {
    const id = obtenerId(registro);
    if (vistos.has(id)) {
      throw new Error(`Registro duplicado en la liquidación: ${id}`);
    }
    vistos.add(id);
    const importe = obtenerImporte(registro);
    if (importe !== null) {
      total = centavosSeguros(total + centavosSeguros(importe));
    }
  }
  return total;
}

/** Calcula los movimientos de un período asignado, sin incluir saldos de períodos previos. */
export function calcularLiquidacion(choferId: string, periodo: string, datos: DatosDeLiquidacion) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periodo)) {
    throw new RangeError("El período de liquidación debe tener el formato AAAA-MM.");
  }

  const viajes = datos.viajes.filter((viaje) =>
    viaje.choferId === choferId && viaje.periodoLiquidacion === periodo && viaje.realizado
  );
  const reintegros = datos.gastos.filter((gasto) =>
    gasto.choferQueAdelantoId === choferId && gasto.periodoLiquidacion === periodo &&
    gasto.reintegrable && gasto.estado === "aprobado"
  );
  const pagos = datos.pagos.filter((pago) =>
    pago.choferId === choferId && pago.periodoLiquidacion === periodo
  );

  const porcentajeViajesCentavos = sumarRegistros(viajes, v => v.viajeId, v => v.importeGanadoCentavos);
  const gastosReintegrablesCentavos = sumarRegistros(reintegros, g => g.gastoId, g => g.importeCentavos);
  const adelantosYPagosCentavos = sumarRegistros(pagos, p => p.pagoId, p => p.importeCentavos);
  const totalConocidoCentavos = centavosSeguros(porcentajeViajesCentavos + gastosReintegrablesCentavos);

  return {
    choferId,
    periodo,
    viajes,
    viajesPendientesDeCalculo: viajes.filter(v => v.importeGanadoCentavos === null).map(v => v.viajeId),
    reintegros,
    pagos,
    porcentajeViajesCentavos,
    gastosReintegrablesCentavos,
    adelantosYPagosCentavos,
    totalConocidoCentavos,
    netoDelPeriodoSobreImportesConocidosCentavos: centavosSeguros(totalConocidoCentavos - adelantosYPagosCentavos),
  };
}
