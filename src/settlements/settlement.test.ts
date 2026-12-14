import { strict as assert } from "node:assert";
import { test } from "node:test";
import { calcularLiquidacion } from "./settlement.ts";
import type { DatosDeLiquidacion, GastoDeViaje, PagoAlChofer, ViajeDelChofer } from "./settlement.ts";

const viaje: ViajeDelChofer = {
  viajeId: "V-1",
  choferId: "chofer-A",
  periodoLiquidacion: "2026-04",
  realizado: true,
  baseFleteCentavos: 1_000_000,
  porcentaje: 12,
  importeGanadoCentavos: 120_000,
};
const peaje: GastoDeViaje = {
  gastoId: "G-1",
  viajeId: viaje.viajeId,
  periodoLiquidacion: viaje.periodoLiquidacion,
  choferQueAdelantoId: viaje.choferId,
  reintegrable: true,
  estado: "aprobado",
  importeCentavos: 11_350,
};
const adelanto: PagoAlChofer = {
  pagoId: "P-1",
  choferId: viaje.choferId,
  periodoLiquidacion: viaje.periodoLiquidacion,
  fechaPago: "2026-05-02",
  tipo: "adelanto",
  importeCentavos: 50_000,
  comprobanteId: "comprobante-ficticio",
};

test("liquida los movimientos del chofer en su período asignado y detalla viajes pendientes", () => {
  const datos: DatosDeLiquidacion = {
    viajes: [
      viaje,
      { ...viaje, viajeId: "V-2", baseFleteCentavos: null, importeGanadoCentavos: null },
      { ...viaje, viajeId: "V-3", realizado: false },
      { ...viaje, choferId: "chofer-B" },
      { ...viaje, viajeId: "V-4", periodoLiquidacion: "2026-05" },
    ],
    gastos: [
      peaje,
      { ...peaje, gastoId: "gasoil-cuenta-proveedor", choferQueAdelantoId: null },
      { ...peaje, gastoId: "otro-chofer", choferQueAdelantoId: "chofer-B" },
      { ...peaje, gastoId: "en-revision", estado: "pendiente" },
      { ...peaje, gastoId: "sin-reintegro", reintegrable: false },
    ],
    pagos: [
      adelanto,
      { ...adelanto, pagoId: "aplicado-a-mayo", periodoLiquidacion: "2026-05" },
      { ...adelanto, pagoId: "pago-a-otro-chofer", choferId: "chofer-B" },
    ],
  };

  const resultado = calcularLiquidacion("chofer-A", "2026-04", datos);
  assert.deepEqual(resultado.viajes.map(v => v.viajeId), ["V-1", "V-2"]);
  assert.deepEqual(resultado.viajesPendientesDeCalculo, ["V-2"]);
  assert.deepEqual(resultado.reintegros, [peaje]);
  assert.deepEqual(resultado.pagos, [adelanto]);
  assert.equal(resultado.porcentajeViajesCentavos, 120_000);
  assert.equal(resultado.gastosReintegrablesCentavos, 11_350);
  assert.equal(resultado.totalConocidoCentavos, 131_350);
  assert.equal(resultado.adelantosYPagosCentavos, 50_000);
  assert.equal(resultado.netoDelPeriodoSobreImportesConocidosCentavos, 81_350);
});

test("rechaza una transferencia repetida para evitar descontarla dos veces", () => {
  assert.throws(() => calcularLiquidacion("chofer-A", "2026-04", {
    viajes: [],
    gastos: [],
    pagos: [adelanto, adelanto],
  }), /duplicado/);
});
