from datetime import datetime, timedelta

import httpx
import pytest
from fastapi.testclient import TestClient

from app import ai, main
from app import db as database
from app.db import Base, SessionLocal, engine
from app.evaluate import evaluate, placement_level
from app.models import Answer, Challenge, Chat, Feedback, Message, Trigger, User

GOOD = (
    "In my second year I worked in a team of four people to build a website for our college "
    "library, and my part was the search page because I like solving that kind of problem."
)


class Clock:
    def __init__(self):
        self.time = datetime(2027, 1, 5, 6, 0)  # 11:30 AM in India

    def __call__(self):
        return self.time

    def forward(self, **kwargs):
        self.time += timedelta(**kwargs)


@pytest.fixture
def clock(monkeypatch):
    clock = Clock()
    monkeypatch.setattr(database, "_system_time", clock)
    return clock


@pytest.fixture
def codes(monkeypatch):
    sent = {}
    monkeypatch.setattr(main, "send_code", sent.__setitem__)
    return sent


@pytest.fixture
def client(clock, codes):
    Base.metadata.drop_all(engine)
    main.setup_database()
    return TestClient(main.app)


def sign_in(client, codes, email="asha@example.com", born="2005-03-01"):
    assert client.post("/auth/request-code", json={"email": email}).status_code == 204
    code = codes[email]
    assert client.post("/auth/verify", json={"email": email, "code": code}).status_code == 204
    if born:
        body = {"accepted": True, "birth_date": born, "nickname": "Asha"}
        assert client.post("/me/consent", json=body).status_code == 204


@pytest.fixture
def student(client, codes):
    sign_in(client, codes)
    return client


def first(client):
    return client.get("/challenges").json()["challenges"][0]


def say(client, challenge_id, text=GOOD, **extra):
    body = {"transcript": text, "duration_sec": 15, **extra}
    return client.post(f"/challenges/{challenge_id}/answers", json=body)


def test_only_registered_colleges(client):
    reply = client.post("/auth/request-code", json={"email": "a@gmail.com"})
    assert reply.status_code == 400


def test_wrong_codes_run_out(client, codes):
    email = "asha@example.com"
    client.post("/auth/request-code", json={"email": email})
    wrong = "000000" if codes[email] != "000000" else "111111"
    for _ in range(5):
        client.post("/auth/verify", json={"email": email, "code": wrong})
    reply = client.post("/auth/verify", json={"email": email, "code": codes[email]})
    assert reply.status_code == 400


def test_nothing_works_before_consent(client, codes):
    assert client.get("/challenges").status_code == 401
    sign_in(client, codes, born=None)
    assert client.get("/challenges").status_code == 403


def test_under_18_needs_a_parent(client, codes):
    sign_in(client, codes, born="2010-01-01")
    assert client.get("/me").json()["needs_parent"]
    assert client.get("/challenges").status_code == 403
    with SessionLocal() as db:
        db.query(User).one().parent_consent_at = main.now()
        db.commit()
    assert client.get("/challenges").status_code == 200


def test_keywords_match_whole_words_only(student):
    def fires(text):
        return student.post("/triggers", json={"text": text}).json()["challenge_created"]

    assert not fires("That was helpful advice")
    assert fires("We are HIRING now")


def test_keyword_gap_and_daily_limit(student, clock):
    def fires():
        return student.post("/triggers", json={"text": "hiring"}).json()["challenge_created"]

    assert fires()
    clock.forward(minutes=29)
    assert not fires()
    clock.forward(minutes=2)
    assert fires()
    for _ in range(3):
        clock.forward(minutes=31)
        assert fires()
    clock.forward(minutes=31)
    assert not fires()  # five today


def test_job_title_becomes_the_question(student):
    student.post("/triggers", json={"text": "We are hiring", "title": "Java Developer"})
    assert "Java Developer" in first(student)["prompt"]


def test_scheduled_challenge_fires_once(student, clock):
    assert student.get("/challenges").json()["challenges"] == []
    clock.forward(hours=8)  # 7:30 PM, after the default 7 PM slot
    assert len(student.get("/challenges").json()["challenges"]) == 1
    assert len(student.get("/challenges").json()["challenges"]) == 1


def test_quiet_hours_are_silent(student, clock):
    assert student.get("/challenges").json()["speak"]
    clock.forward(hours=11)  # 10:30 PM
    assert not student.get("/challenges").json()["speak"]


def test_snooze_and_skip_limits(student, clock):
    student.post("/challenges")
    challenge = first(student)["id"]
    for _ in range(2):
        assert student.post(f"/challenges/{challenge}/snooze").status_code == 204
        assert student.get("/challenges").json()["challenges"] == []
        clock.forward(minutes=16)
        assert first(student)["id"] == challenge
    assert student.post(f"/challenges/{challenge}/snooze").status_code == 429
    assert student.post(f"/challenges/{challenge}/skip").status_code == 204
    student.post("/challenges")
    assert student.post(f"/challenges/{first(student)['id']}/skip").status_code == 429


def test_good_answer_passes_and_streak_grows(student, clock):
    student.post("/challenges")
    result = say(student, first(student)["id"]).json()
    assert result["passed"] and 0 < result["score"] <= 100 and result["streak"] == 1
    assert not result["ai"]
    clock.forward(days=1)
    student.post("/challenges")
    assert say(student, first(student)["id"]).json()["streak"] == 2
    clock.forward(days=2)
    progress = student.get("/progress").json()
    assert progress["streak"] == 0 and progress["best_streak"] == 2
    assert len(progress["answers"]) == 2


def test_three_failures_show_a_sample(student):
    student.post("/challenges")
    challenge = first(student)["id"]
    assert say(student, challenge, "hello hello").json()["reason"] == "too_short"
    assert say(student, challenge, "hello " * 12).json()["tries_left"] == 1
    last = say(student, challenge, "வணக்கம் நான் ரவி").json()
    assert last["reason"] == "not_english" and last["sample"]
    assert say(student, challenge).status_code == 409


def test_silent_mode_needs_the_spoken_answer(student):
    student.post("/challenges")
    challenge = first(student)["id"]
    typed = say(student, challenge, mode="text").json()
    assert typed["passed"] and typed["needs_voice"] and typed["streak"] == 0
    assert typed["wpm"] is None
    assert first(student)["typed"]
    assert say(student, challenge).json()["streak"] == 1


def test_challenge_expires(student, clock):
    student.post("/challenges")
    challenge = first(student)["id"]
    clock.forward(hours=25)
    assert say(student, challenge).status_code == 409


def test_students_cannot_touch_each_other(student, codes):
    student.post("/challenges")
    challenge = first(student)["id"]
    chat = student.post("/chats", json={"persona": "friendly_hr"}).json()["id"]
    other = TestClient(main.app)
    sign_in(other, codes, "ravi@example.com")
    assert say(other, challenge).status_code == 404
    assert other.post(f"/chats/{chat}/messages", json={"text": "hi"}).status_code == 404
    assert other.get("/progress").json()["answers"] == []


def test_placement_sets_a_level(student):
    answers = [{"transcript": GOOD, "duration_sec": 15}] * 3
    reply = student.post("/placement", json={"answers": answers})
    assert reply.json()["level"] == "B2"
    assert student.post("/placement", json={"answers": answers}).status_code == 409
    assert placement_level([90, 90, 90], [5, 5, 5]) == "A2"


def test_chat_works_without_ai(student):
    chat = student.post("/chats", json={"persona": "canteen_friend"}).json()
    reply = student.post(f"/chats/{chat['id']}/messages", json={"text": "I need help"}).json()
    assert reply["reply"] and not reply["ai"] and reply["challenge_created"]
    assert student.post(f"/chats/{chat['id']}/summary").json()["messages"] == 1


def test_delete_my_data_removes_everything(student):
    student.post("/challenges")
    say(student, first(student)["id"])
    student.post("/chats", json={"persona": "canteen_friend"})
    assert student.delete("/me").status_code == 204
    with SessionLocal() as db:
        for table in (User, Trigger, Challenge, Answer, Chat, Message):
            assert db.query(table).count() == 0
    assert student.get("/me").status_code == 401


def test_old_transcripts_are_deleted_but_scores_stay(student, clock):
    student.post("/challenges")
    say(student, first(student)["id"])
    with SessionLocal() as db:
        clock.forward(days=91)
        main.delete_old_data(db)
        assert db.query(Answer).one().transcript is None
        assert db.query(Feedback).one().score > 0


# ---------- AI, with a fake provider ----------

VERDICT = (
    '{"english": true, "relevant": %s, "grammar": 80, "relevance": 90, "vocabulary": 70,'
    ' "fixes": [], "tip": "Good start."}'
)


@pytest.fixture
def provider(monkeypatch):
    """Replies per model name. A number is an HTTP error."""
    replies, calls = {}, []
    monkeypatch.setenv("GROQ_API_KEY", "test-only")
    monkeypatch.setenv("GROQ_MODELS", "one,two")

    def post(url, json, headers, timeout):
        calls.append(json["model"])
        reply = replies[json["model"]]
        request = httpx.Request("POST", url)
        if isinstance(reply, int):
            return httpx.Response(reply, request=request)
        body = {"choices": [{"message": {"content": reply}}]}
        return httpx.Response(200, json=body, request=request)

    monkeypatch.setattr(ai.httpx, "post", post)
    return replies, calls


def test_next_model_is_used_when_one_is_limited(provider):
    replies, calls = provider
    replies.update(one=429, two=VERDICT % "true")
    result = evaluate("Q", GOOD, "A2", 15, use_ai=True)
    assert calls == ["one", "two"] and result.passed and result.ai_used
    # 35 words in 15 seconds = 140 wpm, inside the target, so fluency is 100
    assert result.wpm == 140
    assert result.score == round((80 * 30 + 70 * 20 + 90 * 30 + 100 * 20) / 100)


def test_bad_ai_output_falls_back_to_the_basic_check(provider):
    replies, _ = provider
    replies.update(one="not json", two='{"english": "maybe"}')
    result = evaluate("Q", GOOD, "A2", 15, use_ai=True)
    assert result.passed and not result.ai_used


def test_ai_can_reject_an_off_topic_answer(provider):
    replies, _ = provider
    replies.update(one=VERDICT % "false")
    assert evaluate("Q", GOOD, "A2", 15, use_ai=True).reason == "off_topic"


def test_daily_ai_limit(student, provider):
    replies, calls = provider
    replies.update(one="Tell me more?")
    chat = student.post("/chats", json={"persona": "travel_buddy"}).json()["id"]
    answers = [
        student.post(f"/chats/{chat}/messages", json={"text": "hi"}).json()["ai"]
        for _ in range(31)
    ]
    assert answers == [True] * 30 + [False] and len(calls) == 30
