# IF Consultoria · Software a medida para transporte

**Una factura cubre tres viajes. ¿Cuántas veces debería sumarse al saldo del cliente?**

Una sola. Para lograrlo, el sistema reconoce la factura aunque aparezca en varios registros. Si encuentra dos importes distintos para la misma factura, señala el conflicto antes de calcular el saldo.

Esta muestra permite probar dos partes de un sistema de gestión que desarrollamos para transporte.

| Necesidad de la empresa | Qué hace el software | Cómo comprobarlo |
|---|---|---|
| Saber cuánto debía un cliente al cierre del mes | Cuenta cada factura una vez, distingue cobros y notas de crédito, y avisa si falta el saldo inicial. | [5 pruebas de cuentas corrientes](src/accounts/balance.test.ts) |
| Revisar la liquidación de un chofer | Separa los movimientos por período, identifica viajes pendientes y evita descontar dos veces una transferencia. | [2 pruebas de liquidaciones](src/settlements/settlement.test.ts) |

Los ejemplos usan datos ficticios. El código de la aplicación completa y la información de los clientes se mantienen privados. Esta muestra se centra en cálculos verificables y no incluye el asistente de IA.

### ¿Qué tarea sigue dependiendo de una planilla en tu empresa?

Soy Juan Ignacio Barreiro, cofundador de IF Consultoria y desarrollador de las soluciones que implementamos. [Escribime por LinkedIn](https://www.linkedin.com/in/juan-ignacio-barreiro-835a9144a/) y contame qué proceso te gustaría mejorar.

---

## Engineering overview

A small, reproducible TypeScript sample drawn from a logistics management application developed by IF Consultoria. It isolates two domain modules: account balance calculation and driver settlement.

## What the sample demonstrates

| Engineering concern | Implementation |
| --- | --- |
| Monetary precision | Integer cents and safe-integer validation. |
| Idempotent calculation | Identical movements are counted once; contradictory records are rejected. |
| Period boundaries | Calendar validation and explicit cutoff dates. |
| Incomplete information | Unknown balances remain unknown instead of being inferred. |
| Record scoping | Account side, company, driver, and period filters. |
| Testability | Pure functions and synthetic fixtures, independent of databases or API credentials. |

## Architecture

```mermaid
flowchart TD
  A["Synthetic structured input"] --> B["Domain validation"]
  B --> C["Balance calculation"]
  B --> D["Settlement calculation"]
  C --> E["Traceable result"]
  D --> E
  F["Node test runner"] --> C
  F --> D
```

## Run the tests

Requires Node.js 24 or later. No external packages or services are needed.

```sh
npm test
```

The original application uses TypeScript, React, Next.js, SQLite for the local pilot and Supabase for its hosted environment. It also integrates an AI assistant. This repository covers only the deterministic financial domain logic; it is not a deployable application or a demonstration of production security.

All test records are fictional. The sample excludes client data, database exports, operational documentation, infrastructure identifiers, private credentials and the original commit history.

## Rights

Copyright © 2026 IF Consultoria. All rights reserved. See [RIGHTS.md](RIGHTS.md).
