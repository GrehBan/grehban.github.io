---
title: "typed-exceptions"
tagline: "Structured, redaction-aware Python exceptions with message templates."
description: "Structured exceptions with typed fields, message templates, and context that can redact sensitive values."
status: "active"
order: 3
pythonVersion: "3.14+"
repoUrl: "https://github.com/GrehBan/typed-exceptions"
cover: "covers/typed-exceptions.svg"
tags: ["Python 3.14+", "typing", "message templates", "structured errors"]
locale: "en"
---

## Problem

Plain Python exceptions usually carry either a formatted string or an ad-hoc dictionary bolted on after construction. That makes structured error logging error-prone, easy to typo, and risky when secrets accidentally slip into error messages or tracebacks.

## Architecture & Key Decisions

- **Typed context as class schema.** Subclasses of `TypedException` declare normal annotated attributes (supporting required fields, defaults, factories, and `ClassVar` exclusions).
- **Strict keyword-only constructors.** Positional arguments are rejected and missing/unknown fields raise clear `TypeError` diagnostics; static type checkers understand constructors via `dataclass_transform`.
- **Dynamic message templates.** Simple `{field_name}` placeholders stay synchronized with field values, with optional literal message overrides.
- **Built-in redaction.** Sensitive fields can be redacted via `field(redact=True)`, dataclass metadata, `Redact[T]`, or `__redact__`.
- **JSON-ready snapshots.** Supports pickling, shallow/deep copying, exception notes, and immutable JSON-ready snapshots of exception chains with redaction-aware locals.

## Usage Example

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

## Requirements & Constraints

Requires **Python 3.14+** and `typing-extensions >= 4.16.0`. Uses modern language features including PEP 695 generics/type aliases, PEP 649 deferred annotations, and `Sentinel`. Deliberately performs no runtime validation of field value types to stay lightweight.
