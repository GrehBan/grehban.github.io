---
title: "pyhttp-util"
tagline: "Строго типизированные HTTP-заголовки, аутентификация, cookies и таймауты с проверкой по RFC."
description: "Строго типизированные структуры для HTTP-заголовков, аутентификации, cookies и таймаутов с проверками по RFC."
status: "active"
order: 5
pythonVersion: "3.10+"
repoUrl: "https://github.com/GrehBan/pyhttp-util"
cover: "covers/pyhttp-util.svg"
tags: ["Python 3.10+", "HTTP", "RFC 7230 / 6265", "mypy"]
locale: "ru"
---

## Задача

В Python-сервисах постоянно приходится работать с сырыми словарями заголовков, «магическими» строками, атрибутами cookies и несогласованными кортежами таймаутов. Из-за этого мелкие баги — CRLF-инъекции, ошибки регистра или некорректные флаги cookie — легко проскакивают мимо тестов.

## Архитектура и ключевые решения

- **Валидация заголовков по RFC 7230.** Проверяет имена и значения заголовков, блокируя CRLF-инъекции и некорректный ввод на границе системы.
- **Cookies по RFC 6265.** Типизированные модели `Cookie` и `CookieJar` с поддержкой `SameSite`, `Secure`, `HttpOnly` и `Partitioned`.
- **Регистронезависимые `Headers`.** На базе `multidict`: сохраняют порядок вставки и поддерживают поиск без учёта регистра.
- **Enum и билдеры.** Содержит `HTTPHeader` (100+ стандартных заголовков) и фабрики `HeaderBuilder` для отказа от строковых литералов.
- **Аутентификация и неизменяемые таймауты.** Помощники для Basic/Bearer Auth и единая структура `Timeout` для total/connect/read лимитов.
- **Минимальный след.** Полная совместимость с `mypy --strict`; единственная runtime-зависимость — `multidict`.

## Пример использования

```python
from pyhttp_util import (
    BasicAuth,
    Cookie,
    HeaderBuilder,
    Headers,
    SameSite,
    StatusCodeValidator,
    Timeout,
)

headers = Headers()
headers.add(HeaderBuilder.content_type("application/json"))
headers.add(HeaderBuilder.authorization(BasicAuth("user", "pass").encode()))
headers.add_raw("X-Custom-Header", "custom-value")

print(headers["content-type"])  # application/json

cookie = Cookie(
    name="session",
    value="abc123",
    secure=True,
    httponly=True,
    samesite=SameSite.STRICT,
)

timeout = Timeout(total=30.0, connect=5.0, sock_read=10.0)
assert StatusCodeValidator.is_success(200)
```

## Требования

Поддержка **Python 3.10+**, лицензия MIT, проверка стиля через `ruff` и строгая типизация с `mypy`.
