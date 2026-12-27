---
title: "aiollm"
tagline: "Асинхронный строго типизированный HTTP-инструментарий для AI-провайдеров."
description: "Асинхронная типизированная библиотека HTTP-клиентов для AI API: клиенты OpenAI и Anthropic, проверка ответов, повторы, загрузка файлов и стриминг."
status: "pre-alpha · 0.17.0"
order: 1
pythonVersion: "3.13+"
repoUrl: "https://github.com/aiollm-org/aiollm"
docsUrl: "https://aiollm-org.github.io/aiollm/"
cover: "covers/aiollm.svg"
tags: ["Python 3.13+", "aiohttp", "Pydantic", "OpenAI / Anthropic", "pre-alpha"]
locale: "ru"
---

## Задача

При работе с API AI-провайдеров обычно приходится выбирать между нетипизированными «сырыми» HTTP-запросами и тяжёлыми монолитными SDK, которые скрывают детали транспорта, прячут логику ретраев и размывают границу между схемами и стримингом.

В `aiollm` каждый вызов API описывается как компактная декларативная модель Pydantic, где generic-параметр задаёт тип результата.

## Архитектура и ключевые решения

- **Декларативные типизированные методы.** `session.send_request(method)` возвращает точный тип результата из `BaseAPIMethod[T]`, который корректно выводят `mypy` и `pyright`.
- **Проверяемые SSE и NDJSON-потоки.** Потоковый метод может объявить терминальное событие протокола — обрыв стрима между двумя событиями вызывает явное исключение, а не выглядит как успешное завершение.
- **Опциональные ретраи с jitter.** Временные сбои повторяются с экспоненциальной задержкой и учётом заголовка `Retry-After` (в пределах заданного лимита `RetryPolicy`).
- **Загрузка файлов, устойчивая к повторам.** Поддерживаются `bytes`, пути, открытые бинарные потоки и async-итераторы; при повторе файл отправляется целиком заново.
- **Заменяемые протокольные слои.** Сессия опирается на протоколы для описания API, аутентификации, маппинга ошибок, заголовков и JSON-кодека.
- **Пакеты провайдеров.** Поставляются `aiollm-openai` (Responses и Files API) и `aiollm-anthropic` (Messages и Files API) с единым интерфейсом `client.generation` и `client.files`.

## Безопасные значения по умолчанию

Параметры пути экранируются автоматически, HTTP-редиректы выключены, прокси из переменных окружения игнорируются, а токены не попадают в `repr()`.

## Пример использования

```python
import asyncio

from pydantic import MISSING

from aiollm import (
    BaseAPI,
    BaseAPIMethod,
    BaseAPIType,
    BaseErrorResolver,
    BearerAuth,
    BodyFormat,
)
from aiollm.session.aiohttp import AiohttpSession

API = BaseAPI("https://api.example.com", "v1")


class Message(BaseAPIType):
    role: str
    content: str


class Completion(BaseAPIType):
    id: str
    text: str


class CreateCompletion(BaseAPIMethod[Completion]):
    __request_path__ = "/completions"
    __request_method__ = "POST"
    __request_body_format__ = BodyFormat.JSON
    __retryable__ = True

    model: str
    messages: list[Message]
    temperature: float | MISSING = MISSING


async def main() -> None:
    session = AiohttpSession(
        api=API,
        auth=BearerAuth("sk-..."),
        error_resolver=BaseErrorResolver(),
    )

    async with session:
        completion = await session.send_request(
            CreateCompletion(
                model="example-1",
                messages=[Message(role="user", content="Hello!")],
            )
        )
        print(completion.text)
```

## Статус и ограничения

Текущий статус — **pre-alpha (`0.17.0`)**, требуется **Python 3.13+**. Базовые абстракции и клиенты провайдеров уже готовы, однако до `1.0` несовместимые изменения поднимают минорную версию.
