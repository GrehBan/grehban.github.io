---
title: "typed-exceptions"
tagline: "Структурированные исключения Python с шаблонами сообщений и маскированием данных."
description: "Структурированные исключения с типизированными полями, шаблонами сообщений и контекстом с поддержкой сокрытия чувствительных данных."
status: "active"
order: 3
pythonVersion: "3.14+"
repoUrl: "https://github.com/GrehBan/typed-exceptions"
cover: "covers/typed-exceptions.svg"
tags: ["Python 3.14+", "typing", "message templates", "structured errors"]
locale: "ru"
---

## Задача

Обычные исключения в Python обычно несут либо отформатированную строку, либо словарь, приклеенный после создания. Это усложняет структурированное логирование ошибок, провоцирует опечатки и создаёт риск утечки секретов в сообщения или трейсбеки.

## Архитектура и ключевые решения

- **Типизированный контекст как схема класса.** Подклассы `TypedException` объявляют обычные аннотированные поля (обязательные, с дефолтами, фабриками и исключением через `ClassVar`).
- **Строгие keyword-only конструкторы.** Позиционные аргументы запрещены, пропущенные или лишние поля вызывают понятный `TypeError`; статические анализаторы понимают конструктор через `dataclass_transform`.
- **Динамические шаблоны сообщений.** Плейсхолдеры `{field_name}` остаются синхронизированными со значениями полей; поддерживается переопределение текста.
- **Встроенное маскирование (redaction).** Чувствительные поля скрываются через `field(redact=True)`, метаданные dataclass, `Redact[T]` или `__redact__`.
- **JSON-совместимые снимки.** Поддерживает `pickle`, поверхностное и глубокое копирование, exception notes и неизменяемые JSON-снимки цепочек исключений с учётом redaction.

## Пример использования

```python
from typed_exceptions import TypedException


class UserNotFound(TypedException):
    message_template = "User {user_id} was not found"
    user_id: int


error = UserNotFound(user_id=42)

print(str(error))      # User 42 was not found
print(error.message)   # User 42 was not found
print(error.context)   # {'user_id': 42}
print(error.user_id)   # 42
```

## Требования и ограничения

Требуется **Python 3.14+** и `typing-extensions >= 4.16.0`. Использует возможности PEP 695, PEP 649 и `Sentinel`. Runtime-валидация типов значений полей намеренно не выполняется, чтобы библиотека оставалась лёгкой.
