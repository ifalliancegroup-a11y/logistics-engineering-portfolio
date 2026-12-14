# Logistics Operations — Engineering Portfolio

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
