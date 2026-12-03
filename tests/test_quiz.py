"""Tests for the quiz endpoint."""

from __future__ import annotations

import asyncio
import json
from types import SimpleNamespace
from typing import Any
from unittest import mock

import pytest
from fastapi import HTTPException

from serverless.backend import index as backend


def _question(answer: int = 1, source: str = "a.pdf") -> dict[str, Any]:
    return {
        "question": "Q?",
        "options": ["A", "B", "C", "D"],
        "answer": answer,
        "explanation": "Because.",
        "source": source,
    }


def _quiz_json(questions: list[dict[str, Any]] | None = None) -> str:
    return json.dumps({"questions": questions or [_question() for _ in range(5)]})


def _openai(*replies: str) -> mock.Mock:
    client = mock.Mock()
    client.chat.completions.create.side_effect = [
        SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=r))])
        for r in replies
    ]
    return client


def _run(client: mock.Mock | None, ids: list[str] | None = None) -> dict[str, Any]:
    passages = [{"text": "Some text", "filename": "a.pdf", "score": 0.5, "document_id": "d1"}]
    with (
        mock.patch.object(backend, "generate_embedding", return_value=[0.0]),
        mock.patch.object(backend, "query_similar", return_value=passages),
        mock.patch.object(backend, "get_openai", return_value=client),
    ):
        return asyncio.run(backend.quiz(backend.QuizRequest(document_ids=ids or ["d1"])))


def test_quiz_returns_five_clean_questions() -> None:
    """A valid reply becomes five clean questions."""
    result = _run(_openai(_quiz_json()))
    assert len(result["questions"]) == 5
    assert result["questions"][0]["answer"] == 1


def test_unknown_source_falls_back_to_a_retrieved_file() -> None:
    """A source the model made up is replaced by a retrieved file."""
    questions = [_question(source="made-up.pdf") for _ in range(5)]
    assert _run(_openai(_quiz_json(questions)))["questions"][0]["source"] == "a.pdf"


def test_bad_output_is_retried_once() -> None:
    """Malformed output is retried once."""
    client = _openai("not json", _quiz_json())
    assert len(_run(client)["questions"]) == 5
    assert client.chat.completions.create.call_count == 2


def test_two_bad_replies_give_a_clean_error() -> None:
    """Two malformed replies give a clean 502."""
    bad = _quiz_json([_question(answer=7) for _ in range(5)])
    with pytest.raises(HTTPException) as exc_info:
        _run(_openai(bad, bad))
    assert exc_info.value.status_code == 502


def test_nothing_ticked_is_a_400() -> None:
    """Quizzing with no documents ticked is a 400."""
    with pytest.raises(HTTPException) as exc_info:
        asyncio.run(backend.quiz(backend.QuizRequest(document_ids=[])))
    assert exc_info.value.status_code == 400
