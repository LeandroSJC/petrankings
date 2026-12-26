---
name: product-ingestion-custody
description: >-
  Governs the official product ingestion and HTML/SHA-256 evidence custody pipeline in PetRankings:
  Playwright/Cheerio scraping of manufacturer pages, HTML custody snapshots with SHA-256 hashes,
  Wayback Machine archiving, packshot normalization with sharp, SSH tunnel management, duplicate
  detection, and batch scripts (cadastrar:url, cadastrar-produtos, auditar:imagens). Use this skill
  whenever registering products from URLs, fixing scrapers/parsers, or verifying product images/custody.
---

# Product Ingestion & HTML/SHA-256 Custody Pipeline

This skill documents the end-to-end ingestion and evidence custody workflow of **PetRankings**, anchored in [ADR 0001](file:///d:/Projetos/PetRankings/.agents/adr/0001-custodia-documental-html-sha256.md) and Invariante 6 (strict fidelity to official manufacturer labeling, zero fabricated data).

## 1. Core Scripts & Entry Points

| Command | Script | Purpose |
| :--- | :--- | :--- |
| `npm run cadastrar:url` | `scripts/cadastrar-por-url.ts` | Single-URL ingestion via Playwright/Cheerio + HTML custody + Motor V5 score |
| `npm run cadastrar-produtos` | `scripts/cadastrar-com-tunel.ts` | Opens SSH tunnel automatically and runs batch ingestion (`produtos_cadastro/urls_cadastro.txt`) |
| `npm run cadastrar-produtos:direto` | `scripts/cadastrar-produtos.ts` | Direct batch ingestion when SSH tunnel (`npm run tunel`) is already open on port `5433` |
| `npm run auditar:imagens` | `scripts/auditar-e-reparar-imagens.ts` | Verifies and repairs broken or missing product packshots in `public/uploads/` |

## 2. Pipeline Architecture

1. **SSH Tunnel (`ensureTunnelOpen`):** Checks `127.0.0.1:5433`; if closed, spawns `ssh -L 5433:127.0.0.1:5432 -N petrankings-vps` and closes cleanly on exit.
2. **Official Page Acquisition:** Uses Playwright (`chromium`, headless, `pt-BR`) or cached HTML (`scratch/`) to fetch the official manufacturer product page (`sourceUrl`).
3. **HTML Custody & SHA-256 Hash:** Saves the raw HTML snapshot under `public/uploads/` (never indexed thanks to `X-Robots-Tag: noindex, nofollow` in `next.config.mjs`) and records `sourceDocumentUrl`, `labelCollectionDate`, and optional `sourceArchiveUrl` (Wayback Machine).
4. **Deterministic Parsing (`src/lib/html-product-parser`):** Extracts guaranteed analysis levels (MN), top ingredients in descending order, GMO declarations, and antioxidant type directly from the official HTML.
   - **Zero Fabrication Rule:** Any nutrient not explicitly declared by the manufacturer MUST remain `null` (or `0` for non-nullable numeric fields in `ALIMENTO_COMPLEMENTAR` — never estimated or filled with parser defaults like `10%`, `3.5%`, `0.8%` or `0.7%`).
   - **Petiscos e Produtos Mastigáveis (`ALIMENTO_COMPLEMENTAR`):** Sempre cadastrar com `scoreTotal: null` e `classificationTier: 'COMPLEMENTAR'`. Em petiscos sem Cálcio/Fósforo declarados, manter `0` (exibido como *"Não informado pelo fabricante"*). Em produtos mastigáveis dispensados de tabela de níveis de garantia (IN MAPA nº 30/2009 e Portaria SDA/MAPA nº 871/2023), manter todos os macros em `0` para acionar a nota regulatória oficial na ficha pública.
5. **Packshot Processing (`sharp`) — Regra Obrigatória de Embalagem Unitária Limpa:** Downloads the official product packaging image, strips EXIF, trims borders, and saves optimized WebP under `public/uploads/` (`frontLabelImageUrl`). Prefix a URL with `*` in `urls_cadastro.txt` to prefer the 2nd image, or pass `--skip-images` to skip download.
   - **Proibição de Imagens de Lote/Kit/Banner:** Sempre selecionar a foto **frontal de embalagem unitária limpa** (1 saco, 1 lata ou 1 sachê/pacote individual). É proibido usar fotos de lote/combo (*"2 pacotes"*, *"Kit com X"*, *"Leve Mais, Pague Menos"*, múltiplas latas/sacos empilhados), verso de embalagem ou banners promocionais/lifestyle com frases de marketing.
   - **Inspeção Visual Obrigatória em Lotes:** Ao cadastrar lotes de produtos (especialmente a partir de e-commerces com múltiplas variações de peso/kit na galeria), gerar uma grade visual (*contact sheet*) e inspecionar todos os packshots WebP antes de dar `git push` / sincronizar com a VPS, substituindo imediatamente qualquer imagem de lote ou banner por sua versão unitária limpa.
6. **Motor V5 Scoring (`src/lib/audit-engine`):** Computes `scoreTotal` (0–100), `classificationTier`, `scoreBreakdown`, and editorial opinion — keeping `ALIMENTO_COADJUVANTE` products without a competitive score (`scoreTotal: null`).

## 3. Data Integrity & Naming Rules

- **Commercial Name (`commercialName`):** Follow Invariante 13 (`[Marca] [Linha] [Espécie/Porte] [Fase/Especialidade] [Sabor]`, no `"Ração"` prefix, no weights `15kg`/`85g`, no `®`/`™`).
- **Duplicate Prevention:** Always check slug and commercial name uniqueness before inserting; if renaming an existing product slug, register a `ProductRedirect` record.
- **No PDFs:** Custody is standardized strictly on official HTML + SHA-256 (never reintroduce PDF dependencies).

## 4. Verification Checklist

- [ ] `sourceUrl` points to the exact official manufacturer page (or verified retail ficha when applicable).
- [ ] HTML snapshot saved under `public/uploads/` and excluded from Google indexing.
- [ ] Undeclared nutritional fields remain `null` (zero invention).
- [ ] Packshot image is a **clean single-unit front packaging photo** (no multi-pack/kit bundles, no *"Leve Mais, Pague Menos"*, no promo banners, no back-of-pack), visually verified before syncing to VPS, and passes `npm run auditar:imagens`.
- [ ] `ALIMENTO_COADJUVANTE` (`classificationTier: 'COADJUVANTE'`) and `ALIMENTO_COMPLEMENTAR` (`classificationTier: 'COMPLEMENTAR'`, including snacks and chews) have `scoreTotal: null`, with zero artificial default nutrients on missing guarantees.
