---
title: "aiollm_landing"
tagline: "Двуязычный продуктовый сайт для aiollm на Next.js, TypeScript и Motion."
description: "Двуязычный сайт продукта aiollm: примеры использования, документация и материалы для разработчиков."
status: "active"
order: 6
pythonVersion: "Next.js 16 / TS"
repoUrl: "https://github.com/aiollm-org/aiollm_landing"
cover: "covers/aiollm_landing.svg"
tags: ["Next.js", "TypeScript", "Tailwind CSS", "EN / RU"]
locale: "ru"
---

## Задача

Библиотеке для разработчиков нужна быстрая, доступная и понятная точка входа, которая объясняет ключевые идеи (проверяемый стриминг, единый API генерации, типизированные инструменты) на английском и русском языках без ущерба для SSR, SEO и Core Web Vitals.

## Архитектура и ключевые решения

- **Server-first App Router.** Все десять секций лендинга рендерятся как Server Components в `src/app/[locale]/`, а клиентские границы оставлены только для табов с кодом, Motion-анимаций, выбора темы и копирования.
- **Строгая типизация i18n.** Английская (`/`) и русская (`/ru`) версии разделяют единый TypeScript-контракт словарей — пропущенные ключи ловятся на этапе компиляции; `hreflang` и canonical остаются симметричными.
- **Темы без мерцания.** Cookie с выбором `System / Dark / Light` согласована между серверным рендером и гидратацией.
- **Самохостинг шрифтов.** Шрифты с кириллицей бандлятся через Fontsource без обращений к Google Fonts.
- **Доступные раскрытия FAQ.** Нативные `<details>` с плавными CSS-переходами, которые полностью работают даже при отключённом JavaScript.

## Контроль качества

В репозитории настроен Playwright-гейт (`npm run check`), проверяющий:
- Форматирование Prettier, ESLint, строгий TypeScript и production-сборку.
- Адаптивность на `320px`, `768px` и `1440px`.
- HTML без JavaScript, метаданные canonical/`hreflang`/JSON-LD и уважение `prefers-reduced-motion`.
- Отсутствие сторонних runtime-запросов.

## Стек

Next.js App Router, React, TypeScript, Tailwind CSS, Motion, shadcn/ui (Radix primitives), Fontsource и Playwright.
