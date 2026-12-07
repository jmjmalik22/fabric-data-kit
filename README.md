<div align="center">

# Data Kit

**Show everyone in the business how Microsoft Fabric works, and what data you have.**

A small React + Vite app with two pages: an animated walk through Fabric,<br />
and a searchable map of your own lakehouses, warehouses, models and reports.

[![GitHub stars](https://img.shields.io/github/stars/jmjmalik22/fabric-data-kit?style=flat-square&logo=github)](https://github.com/jmjmalik22/fabric-data-kit/stargazers)
[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)
![Microsoft Fabric](https://img.shields.io/badge/Microsoft-Fabric-0078D4?style=flat-square)
![React](https://img.shields.io/badge/React-Vite-61DAFB?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)

<a href="#quick-start"><img alt="Try the demo" src="https://img.shields.io/badge/Try%20the%20demo-4493F8?style=for-the-badge" height="40"></a> <a href="AGENTS.md#make-it-yours-replace-the-demo-with-the-users-fabric"><img alt="Make it yours" src="https://img.shields.io/badge/Make%20it%20yours-2EA043?style=for-the-badge" height="40"></a> <a href="https://fabricprep.com"><img alt="Study for Fabric exams on FabricPrep" src="https://img.shields.io/badge/Study%20for%20Fabric%20exams-FabricPrep-8250DF?style=for-the-badge" height="40"></a> <a href="https://www.linkedin.com/in/jitendra123/"><img alt="Connect on LinkedIn" src="https://img.shields.io/badge/Connect%20on%20LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" height="40"></a>

<br />

<img src="docs/screenshot.png" alt="Data Kit's How Fabric works page: five source systems outside Fabric send data into the lake, then through the warehouse, semantic models and reports to an AI agent." width="1000" />

<sub>The demo shows a made-up outdoor-gear retailer. The company, its systems and its reports are fictional.</sub>

</div>

## What it does

- **How Fabric works** is an animated walk from your source systems, through the lakehouse and warehouse, to semantic models, reports and AI agents.
- **What data we have** is a searchable map of your real lakehouses, warehouses, semantic models and reports, with plain-English descriptions. Click any box to follow its path.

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

   On its first run, `rayfin dev` sets up its backend in a Fabric workspace and may ask to assign a capacity, which could be a production capacity. Unless you mean it, answer no. Without a workspace name it creates a new workspace. To set up in a workspace you already have, run `npm run dev -- --workspace "<workspace name>"`. If that workspace has no capacity, it will still ask.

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

Made by Jitendra Singh Malik ([LinkedIn](https://www.linkedin.com/in/jitendra123/)). Preparing for a Microsoft Fabric certification such as DP-600 or DP-700? Practise free at [FabricPrep](https://fabricprep.com).

Built on the Microsoft Fabric Apps template (MIT License, Copyright (c) Microsoft Corporation). See `LICENSE`.
