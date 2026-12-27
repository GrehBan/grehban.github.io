---
title: "aiopulse"
tagline: "Lightweight async callback executor with bounded concurrency."
description: "An async callback executor with bounded concurrency, configurable result ordering, and managed task lifetimes."
status: "active"
order: 2
pythonVersion: "3.11+"
repoUrl: "https://github.com/GrehBan/aiopulse"
cover: "covers/aiopulse.svg"
tags: ["Python 3.11+", "asyncio", "bounded concurrency", "async iteration"]
locale: "en"
---

## Problem

Naive `asyncio.gather()` calls launch every coroutine eagerly, can overwhelm downstream services, and make cancellation and backpressure difficult to manage when iterating over large or lazy streams of work.

Originally extracted from the internal scheduling logic of `aiollm`, `aiopulse` turns asynchronous calls into explicit invocation objects executed under strict concurrency limits.

## Architecture & Key Decisions

- **Deferred invocations (`@invoke`).** Calling a decorated async function captures its positional and keyword arguments into a `CallbackInvocation` without starting execution early.
- **Bounded concurrency & backpressure.** Caps both the number of callbacks running simultaneously and how many unconsumed results may sit buffered.
- **Result ordering modes.** Yields results in the original invocation order by default, or as completed work finishes.
- **Structured lifetimes.** Built on Python 3.11+ `asyncio.TaskGroup`, `ExceptionGroup`, and `StrEnum`. Exiting the `async with CallbackExecutor(...)` block cleanly shuts down pending work.
- **Configurable timeouts & errors.** Per-factory or global callback timeouts, plus fail-fast or error-collecting execution modes.

## Usage Example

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

## Requirements & Scope

Requires Python **3.11+** to leverage native `TaskGroup` and `ExceptionGroup` semantics. Zero heavy runtime dependencies.
