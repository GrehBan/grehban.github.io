---
title: "aiollm_codegen"
tagline: "Генератор моделей Pydantic v2 и методов aiollm из спецификаций OpenAPI 3.0/3.1."
description: "Экспериментальный генератор моделей Pydantic и методов API для aiollm по спецификациям OpenAPI 3.0/3.1."
status: "experimental · 0.1"
order: 4
pythonVersion: "3.13+"
repoUrl: "https://github.com/aiollm-org/aiollm_codegen"
cover: "covers/aiollm_codegen.svg"
tags: ["Python 3.13+", "OpenAPI 3.0/3.1", "Pydantic v2", "experimental"]
locale: "ru"
---

## Задача

Ручное сопровождение сотен моделей запросов и ответов для быстро меняющихся LLM API быстро расходится с реальностью. Универсальные генераторы OpenAPI часто создают громоздкие иерархии классов, циклические импорты и нетипизированные стриминг-обёртки.

`aiollm_codegen` генерирует чистые модели Pydantic v2 под Python 3.13+ и готовые методы `aiollm` напрямую из спецификаций OpenAPI 3.0/3.1 (JSON/YAML) или снапшотов контрактов.

## Архитектура и ключевые решения

- **Ациклическое ранжирование модулей.** Сначала профиль компилируется как единый модуль с уникальными контекстными именами (например, `EasyInputMessageRole` вместо `Role`), а затем разбивается на доменные модули (`events`, `usage`, `tools`, `messages`, `responses`, `files`, `images`, `audio`) без циклических импортов.
- **Парные buffered и streaming методы.** Для JSON+SSE эндпоинтов создаются и `CreateResponse`, и `StreamResponse`, с поддержкой `x-aiollm-terminal-events` и `x-aiollm-error-events` для детекции обрыва потока.
- **Поддержка снапшотов контрактов.** Флаг `--contract PATH` позволяет работать с провайдерами без официального OpenAPI (например, Anthropic Messages).
- **Атомарная перезапись.** Существующий вывод обновляется только после полностью успешной генерации.

## Пример использования

```bash
uv run aiollm-codegen examples/openai.openapi.yaml --package \
  --operation createResponse --operation listModels \
  --operation createFile --operation downloadFile \
  -o generated/openai
```

```python
from generated.openai import CreateFile, DownloadFile, StreamResponse

async with session.stream(StreamResponse(model="example", input="Hi")) as events:
    async for event in events:
        process(event)

await session.send_request(CreateFile(purpose="assistants", file=b"file data"))
async with session.stream(DownloadFile(file_id="file-1")) as download:
    await download.save("result.bin")
```

## Статус и ограничения

Версия **0.1 (experimental)** под **Python 3.13+** и **Pydantic 2.14+**. Сгенерированный код рекомендуется проверять перед коммитом в пакет провайдера.
