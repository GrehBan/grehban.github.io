---
title: "pyhttp-util"
tagline: "Strictly typed HTTP headers, auth, cookies, and timeouts with RFC validation."
description: "Strictly typed data structures for HTTP headers, authentication, cookies, and timeouts, with RFC validation."
status: "active"
order: 5
pythonVersion: "3.10+"
repoUrl: "https://github.com/GrehBan/pyhttp-util"
cover: "covers/pyhttp-util.svg"
tags: ["Python 3.10+", "HTTP", "RFC 7230 / 6265", "mypy"]
locale: "en"
---

## Problem

Python services repeatedly manipulate raw HTTP header dicts, magic strings, ad-hoc cookie attributes, and inconsistent timeout tuples. Subtle bugs — such as CRLF injection, case-sensitivity mismatches, or invalid cookie flags — slip past tests too easily.

## Architecture & Key Decisions

- **RFC 7230 header validation.** Enforces valid header names and values to block CRLF injection and malformed inputs early at the boundary.
- **RFC 6265 cookies.** Typed `Cookie` and `CookieJar` models supporting `SameSite`, `Secure`, `HttpOnly`, and `Partitioned` flags.
- **Case-insensitive `Headers`.** Built on `multidict` to preserve insertion order while providing case-insensitive lookups.
- **Enums & builders.** Ships `HTTPHeader` (100+ standard headers) and `HeaderBuilder` factories to remove magic strings.
- **Auth & immutable timeouts.** Dedicated helpers for Basic/Bearer auth encoding and a unified `Timeout` dataclass for total, connect, and read windows.
- **Minimal footprint.** Strictly typed for `mypy --strict`, with `multidict` as the sole runtime dependency.

## Usage Example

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

## Requirements & Scope

Supports **Python 3.10+**, MIT-licensed, formatted and linted with `ruff`, type-checked strictly with `mypy`.
