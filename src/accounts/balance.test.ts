import assert from "node:assert/strict";
import test from "node:test";
import { consultarSaldo, type ConsultaSaldo, type MovimientoCuenta } from "./balance.ts";

const empresaId = "empresa-de-prueba";
const factura: MovimientoCuenta = {
  id: "factura-compartida", empresaId, lado: "cliente", tipo: "factura",
  fechaEfectiva: "2026-04-01", importeCentavos: 190_00, estado: "confirmado",
};
const movimientos: MovimientoCuenta[] = [
  // La factura llega desde dos vínculos a viajes, con un único ID contable.
  factura, { ...factura },
  { ...factura, id: "cobro-a-cuenta", tipo: "cobro", fechaEfectiva: "2026-05-01", importeCentavos: 100_00 },
  { ...factura, id: "credito", tipo: "nota-de-credito", fechaEfectiva: "2026-05-02", importeCentavos: 5_25 },
  { ...factura, id: "en-revision", estado: "pendiente" },
  { ...factura, id: "otra-empresa", empresaId: "otra-empresa" },
  { ...factura, lado: "proveedor", id: "factura-estacion", tipo: "factura", importeCentavos: 75_00 },
  { ...factura, lado: "proveedor", id: "pago-a-estacion", tipo: "pago", importeCentavos: 30_00 },
];
const consulta: ConsultaSaldo = {
  empresaId, lado: "cliente", apertura: { fecha: "2026-04-01", saldoCentavos: 10_00 },
  fechaCorte: "2026-04-30", movimientosCompletos: true,
};

test("al cierre de abril cuenta la factura compartida una vez y excluye el cobro posterior", () => {
  assert.deepEqual(consultarSaldo(consulta, movimientos), {
    variacionRegistradaCentavos: 190_00, saldoAlCorteCentavos: 200_00,
    movimientosIncluidos: ["factura-compartida"],
  });
});

test("el corte de mayo contempla el cobro a cuenta y la nota de crédito", () => {
  const saldo = consultarSaldo({ ...consulta, fechaCorte: "2026-05-02" }, movimientos);
  assert.equal(saldo.saldoAlCorteCentavos, 94_75);
  assert.deepEqual(saldo.movimientosIncluidos, ["factura-compartida", "cobro-a-cuenta", "credito"]);
});

test("la misma empresa como proveedor tiene su propio saldo", () => {
  const proveedor: ConsultaSaldo = {
    ...consulta, lado: "proveedor", apertura: { fecha: "2026-04-01", saldoCentavos: 0 },
  };
  assert.deepEqual(consultarSaldo(proveedor, movimientos), {
    variacionRegistradaCentavos: 45_00, saldoAlCorteCentavos: 45_00,
    movimientosIncluidos: ["factura-estacion", "pago-a-estacion"],
  });
});

test("sin apertura conocida o con datos parciales informa solo la variación registrada", () => {
  const sinApertura = { ...consulta, apertura: { fecha: "2026-05-01", saldoCentavos: null }, fechaCorte: "2026-05-02" };
  const saldo = consultarSaldo(sinApertura, movimientos);
  assert.equal(saldo.variacionRegistradaCentavos, -105_25);
  assert.equal(saldo.saldoAlCorteCentavos, null);
  assert.equal(consultarSaldo({ ...consulta, movimientosCompletos: false }, movimientos).saldoAlCorteCentavos, null);
});

test("detecta dos importes distintos con la misma identidad antes de informar saldo", () => {
  assert.throws(() => consultarSaldo(consulta, [factura, { ...factura, importeCentavos: 1 }]), /incompatibles/);
});
