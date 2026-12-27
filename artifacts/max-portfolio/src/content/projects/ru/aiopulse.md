---
title: "aiopulse"
tagline: "Лёгкий асинхронный исполнитель колбэков с ограничением конкурентности."
description: "Асинхронный исполнитель callback-вызовов с ограничением конкурентности, настраиваемым порядком результатов и управляемым временем жизни задач."
status: "active"
order: 2
pythonVersion: "3.11+"
repoUrl: "https://github.com/GrehBan/aiopulse"
cover: "covers/aiopulse.svg"
tags: ["Python 3.11+", "asyncio", "bounded concurrency", "async iteration"]
locale: "ru"
---

## Задача

Наивный `asyncio.gather()` запускает все корутины сразу, способен перегрузить внешние сервисы и усложняет отмену и backpressure при работе с большими или ленивыми потоками задач.

`aiopulse` вырос из внутреннего планировщика `aiollm` и превращает асинхронные вызовы в явные объекты-вызовы, выполняемые под жёстким лимитом конкурентности.

## Архитектура и ключевые решения

- **Отложенные вызовы (`@invoke`).** Вызов декорированной async-функции сохраняет позиционные и именованные аргументы в `CallbackInvocation`, не запуская корутину немедленно.
- **Ограниченная конкурентность и backpressure.** Лимитирует и число одновременно работающих колбэков, и буфер ещё не обработанных результатов.
- **Управление порядком результатов.** По умолчанию отдаёт результаты в порядке постановки вызовов, либо по мере готовности.
- **Управляемый жизненный цикл.** Построен на `asyncio.TaskGroup`, `ExceptionGroup` и `StrEnum` (Python 3.11+). Выход из `async with CallbackExecutor(...)` корректно завершает незавершённые задачи.
- **Таймауты и режимы ошибок.** Глобальный таймаут или переопределение для фабрики, а также fail-fast или сбор всех ошибок.

## Пример использования

```python
import asyncio

from aiopulse import CallbackExecutor, invoke


@invoke
async def fetch_item(item_id: int) -> str:
    await asyncio.sleep(1)
    return f"item-{item_id}"


async def main() -> None:
    invocations = (fetch_item(item_id) for item_id in range(5))

    async with CallbackExecutor(invocations, concurrency=3) as executor:
        async for result in executor:
            print(result)


if __name__ == "__main__":
    asyncio.run(main())
```

## Требования

Требуется **Python 3.11+** ради нативной поддержки `TaskGroup` и `ExceptionGroup`. Без тяжёлых runtime-зависимостей.
