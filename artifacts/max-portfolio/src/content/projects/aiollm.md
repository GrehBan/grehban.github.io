---
title: "aiollm"
tagline: "Async-first, strictly typed HTTP API client toolkit for AI providers."
description: "An async-first, typed HTTP client toolkit for AI APIs: OpenAI and Anthropic clients, validated responses, retries, uploads, and streaming."
status: "pre-alpha · 0.17.0"
order: 1
pythonVersion: "3.13+"
repoUrl: "https://github.com/aiollm-org/aiollm"
docsUrl: "https://aiollm-org.github.io/aiollm/"
cover: "covers/aiollm.svg"
tags: ["Python 3.13+", "aiohttp", "Pydantic", "OpenAI / Anthropic", "pre-alpha"]
locale: "en"
---

## Problem

Working with AI provider APIs often forces a trade-off between untyped raw HTTP requests and heavy monolithic SDKs that hide transport details, swallow retry semantics, or blur the boundary between request schemas and streaming protocols.

`aiollm` describes each API endpoint as a small declarative Pydantic model whose generic parameter is its response type.

## Architecture & Key Decisions

- **Declarative typed methods.** `session.send_request(method)` returns the exact generic result type of `BaseAPIMethod[T]`, inferred cleanly by both `mypy` and `pyright`.
- **Checked SSE & NDJSON streams.** A stream method can declare the protocol's terminal event, so a stream truncated between two events raises an explicit error instead of appearing complete.
- **Opt-in retries with jitter.** Transient errors retry with exponential backoff and honor `Retry-After` up to a configured cap via `RetryPolicy`.
- **File uploads that survive retries.** Accepts bytes, paths, open binary streams, or async iterators, resending the complete payload on retry.
- **Replaceable protocol layers.** Sessions depend on protocols for API definitions, authentication, error mapping, headers, and JSON codecs.
- **Provider packages.** Ships `aiollm-openai` (Responses & Files APIs) and `aiollm-anthropic` (Messages & Files APIs) behind a shared `client.generation` and `client.files` surface.

## Safe Defaults

Path parameters are escaped automatically, HTTP redirects are disabled, environment proxies are ignored by default, and secret tokens never leak into `repr()`.

## Usage Example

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

## Status & Constraints

Currently **pre-alpha (`0.17.0`)** targeting Python **3.13+**. Core abstractions and provider clients are in place, though breaking changes before `1.0` bump the minor version.
