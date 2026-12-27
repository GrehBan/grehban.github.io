---
title: "aiollm_codegen"
tagline: "OpenAPI 3.0/3.1 generator for Pydantic v2 models and aiollm methods."
description: "An experimental generator for Pydantic models and aiollm API methods from OpenAPI 3.0/3.1 specifications."
status: "experimental · 0.1"
order: 4
pythonVersion: "3.13+"
repoUrl: "https://github.com/aiollm-org/aiollm_codegen"
cover: "covers/aiollm_codegen.svg"
tags: ["Python 3.13+", "OpenAPI 3.0/3.1", "Pydantic v2", "experimental"]
locale: "en"
---

## Problem

Hand-maintaining hundreds of request and response models for rapidly evolving LLM APIs drifts quickly. Generic OpenAPI generators often produce awkward class hierarchies, circular imports, or untyped streaming wrappers.

`aiollm_codegen` generates clean, idiomatic Python 3.13+ Pydantic v2 data types and executable `aiollm` endpoint methods directly from OpenAPI 3.0/3.1 JSON/YAML specs or contract snapshot folders.

## Architecture & Key Decisions

- **Acyclic module ranking.** Compiles each profile into one module to guarantee unique contextual names (e.g. `EasyInputMessageRole` instead of `Role`), then splits into snake_case domain families (`events`, `usage`, `tools`, `messages`, `responses`, `files`, `images`, `audio`) ordered so imports never form a cycle.
- **Paired buffered & streaming methods.** JSON+SSE endpoints emit both buffered (`CreateResponse`) and streaming (`StreamResponse`) methods, including `x-aiollm-terminal-events` / `x-aiollm-error-events` markers for interruption detection.
- **Contract-snapshot support.** Supports `--contract PATH` for providers without official OpenAPI documents (such as Anthropic Messages snapshots derived from official SDK types).
- **Safe atomic writes.** Existing output is replaced only after generation succeeds completely.

## Usage Example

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

## Status & Constraints

Version **0.1 (experimental)** targeting Python **3.13+** and Pydantic **2.14+**. Generated modules should be reviewed before committing into provider packages.
