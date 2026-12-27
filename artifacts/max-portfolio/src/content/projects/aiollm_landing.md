---
title: "aiollm_landing"
tagline: "Bilingual product site for aiollm built with Next.js, TypeScript, and Motion."
description: "A bilingual product site for aiollm, with developer documentation, usage examples, and project information."
status: "active"
order: 6
pythonVersion: "Next.js 16 / TS"
repoUrl: "https://github.com/aiollm-org/aiollm_landing"
cover: "covers/aiollm_landing.svg"
tags: ["Next.js", "TypeScript", "Tailwind CSS", "EN / RU"]
locale: "en"
---

## Problem

A developer library needs a fast, accessible, well-structured front door that explains core concepts (checked streaming, shared generation API, typed tools) clearly in both English and Russian without sacrificing server-rendered SEO or Core Web Vitals.

## Architecture & Key Decisions

- **Server-first App Router.** All ten landing sections render as Server Components under `src/app/[locale]/`, with small client boundaries strictly for interactive code tabs, Motion transitions, theme selection, and clipboard copy.
- **Strict typed i18n.** English (`/`) and Russian (`/ru`) share a single TypeScript dictionary contract so missing translation keys fail at compile time; `hreflang` and canonical URLs stay reciprocal.
- **Theme without flash.** Cookie-backed `System / Dark / Light` appearance resolves consistently between server render and client hydration.
- **Self-hosted typography.** Bundles fonts via Fontsource with bundled Cyrillic glyphs and zero external Google Fonts requests.
- **Accessible native disclosures.** FAQ sections use semantic `<details>` with smooth CSS transitions that still function cleanly with JavaScript disabled.

## Quality & Verification

The repository includes an automated Playwright gate (`npm run check`) validating:
- Prettier formatting, ESLint rules, strict TypeScript, and production build.
- Responsive layouts across `320px`, `768px`, and `1440px`.
- Server-rendered HTML with JavaScript disabled, canonical/`hreflang`/JSON-LD metadata, and `prefers-reduced-motion` support.
- Blocked third-party requests to guarantee zero external runtime dependencies.

## Stack

Next.js App Router, React, TypeScript, Tailwind CSS, Motion, shadcn/ui (Radix primitives), Fontsource, and Playwright.
