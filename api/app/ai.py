"""Free-tier AI access.

Every configured model is tried in order. When one is rate limited or down the
next is used. When none answers, the functions return None and the caller falls
back to the built-in checks, so the app never depends on a paid service.
"""

import json
import logging
import os
import re
import time
from typing import TypeVar

import httpx
from pydantic import BaseModel, ValidationError

from . import config  # noqa: F401  (loads .env)

log = logging.getLogger("speakspark.ai")
T = TypeVar("T", bound=BaseModel)

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
TOTAL_SECONDS = 12


def _models() -> list[tuple[str, str, str]]:
    found = []
    if key := os.getenv("GROQ_API_KEY"):
        names = os.getenv("GROQ_MODELS") or "openai/gpt-oss-20b,openai/gpt-oss-120b"
        found += [(GROQ_URL, key, name.strip()) for name in names.split(",") if name.strip()]
    if key := os.getenv("GEMINI_API_KEY"):
        found.append((GEMINI_URL, key, os.getenv("GEMINI_MODEL") or "gemini-flash-lite-latest"))
    return found


def available() -> bool:
    return bool(_models())


def _ask(messages: list[dict], as_json: bool):
    """Yield each model's reply in turn, until the time budget is used up."""
    deadline = time.monotonic() + TOTAL_SECONDS
    for url, key, model in _models():
        left = deadline - time.monotonic()
        if left < 1:
            return
        body: dict = {"model": model, "messages": messages, "max_tokens": 1500}
        if as_json:
            body["response_format"] = {"type": "json_object"}
        if "gpt-oss" in model:
            body["reasoning_effort"] = "low"
        try:
            reply = httpx.post(
                url, json=body, headers={"Authorization": f"Bearer {key}"}, timeout=min(left, 8)
            )
            reply.raise_for_status()
            text = reply.json()["choices"][0]["message"]["content"] or ""
        except httpx.HTTPStatusError as error:
            log.warning("%s answered %s, trying the next model", model, error.response.status_code)
            continue
        except (httpx.HTTPError, KeyError, IndexError, TypeError, ValueError) as error:
            log.warning("%s failed (%s), trying the next model", model, type(error).__name__)
            continue
        text = re.sub(r"<think>.*?</think>", "", text, flags=re.S).strip()
        if text:
            yield text


def ask_text(messages: list[dict]) -> str | None:
    return next(_ask(messages, as_json=False), None)


def ask_json(system: str, data: dict, shape: type[T]) -> T | None:
    messages = [
        {"role": "system", "content": system},
        {"role": "user", "content": json.dumps(data, ensure_ascii=False)},
    ]
    for text in _ask(messages, as_json=True):
        try:
            return shape.model_validate_json(text)
        except ValidationError:
            log.warning("AI reply had the wrong shape, trying the next model")
    return None
