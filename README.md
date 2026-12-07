# Data Kit

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Microsoft Fabric](https://img.shields.io/badge/Microsoft-Fabric-0078D4)
![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)

Data Kit explains how Microsoft Fabric works and maps your own data for everyone in the business. It is a small React + Vite app with two pages.

- **How Fabric works** is an animated walk from your source systems, through the lakehouse and warehouse, to semantic models, reports and AI agents.
- **What data we have** is a searchable map of your real lakehouses, warehouses, semantic models and reports, with plain-English descriptions.

![Data Kit screenshot](docs/screenshot.png)

The demo shows a made-up outdoor-gear retailer. The company, its systems and its reports are fictional.

## Quick start

```sh
npm install && npm run demo
```

Demo mode skips sign-in and uses the bundled sample data, so no Fabric account is needed.

## Use your own Fabric

1. Sign in: `az login`.
2. Edit `kit.config.json`:
   - `workspaces`: the Fabric workspace ids to read (at least one).
   - `types`: which item types to list. Any subset of `Lakehouse`, `Warehouse`, `SemanticModel`, `Report`, `PaginatedReport`.
   - `hide.exact`, `hide.contains`, `hide.startsWith`: item names to leave out. Rules are matched case-insensitively against the lowercased item name, so write them in lowercase.
3. Run `npm run catalog:generate`. This reads (never changes) your workspaces and writes `packages/frontend/src/catalog/catalog.generated.json`.
4. Write `packages/frontend/src/catalog/catalog.curated.json`: friendly names, descriptions, refresh notes, report groups, and your source systems. `npm run catalog:missing` lists anything still without a description.
5. Run `npm run dev` to try it signed in. This runs `rayfin dev`, so the rayfin CLI must be signed in (`npx rayfin login`) and you need access to an approved Fabric workspace. `npm run demo` needs neither.

## Deploy as a Fabric App

```sh
npm run rayfin:up
```

Then add your app URL to `allowedRedirectUris` in `rayfin/rayfin.yml` and run it again.

## Commands

| Command                    | What it does                                      |
| -------------------------- | ------------------------------------------------- |
| `npm run demo`             | Runs the app with sample data, no sign-in.        |
| `npm run dev`              | Runs the app signed in to Fabric.                 |
| `npm run build`            | Builds the app.                                   |
| `npm run typecheck`        | Type-checks the whole workspace.                  |
| `npm test`                 | Runs the frontend tests.                          |
| `npm run catalog:generate` | Reads your workspaces into the generated catalog. |
| `npm run catalog:missing`  | Lists catalog items without a description.        |

## Credits

Built on the Microsoft Fabric Apps template (MIT License, Copyright (c) Microsoft Corporation). See `LICENSE`.
