"""Helpers shared by all routes: dates, sign-in checks, daily limits, new challenges."""

import hashlib
from datetime import date, datetime, time, timedelta, timezone
from typing import Annotated

from fastapi import Cookie, Depends, HTTPException
from sqlalchemy.orm import Session

from . import ai, config
from .db import get_db, now
from .models import Challenge, DailyCount, LoginSession, Trigger, User

Db = Annotated[Session, Depends(get_db)]


def digest(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()


def ist_now() -> datetime:
    return now().replace(tzinfo=timezone.utc).astimezone(config.IST)


def today() -> date:
    return ist_now().date()


def day_start_utc() -> datetime:
    start = datetime.combine(today(), time(), tzinfo=config.IST)
    return start.astimezone(timezone.utc).replace(tzinfo=None)


def is_adult(born: date) -> bool:
    day = today()
    return day.year - born.year - ((day.month, day.day) < (born.month, born.day)) >= 18


def used_today(db: Session, user: User, kind: str) -> int:
    row = db.get(DailyCount, (user.id, today(), kind))
    return row.count if row else 0


def use_one(db: Session, user: User, kind: str, limit: int) -> bool:
    """Count one use. False when today's limit is already reached."""
    row = db.get(DailyCount, (user.id, today(), kind))
    if row is None:
        row = DailyCount(user_id=user.id, day=today(), kind=kind, count=0)
        db.add(row)
    if row.count >= limit:
        return False
    row.count += 1
    db.commit()
    return True


def may_use_ai(db: Session, user: User) -> bool:
    return ai.available() and use_one(db, user, "ai", config.AI_PER_DAY)


def signed_in(db: Db, session: Annotated[str | None, Cookie()] = None) -> User:
    found = db.get(LoginSession, digest(session)) if session else None
    if not found or found.expires_at < now():
        raise HTTPException(401, "Please sign in.")
    return db.get_one(User, found.user_id)


def active_user(user: Annotated[User, Depends(signed_in)]) -> User:
    if not user.consent_at or not user.birth_date:
        raise HTTPException(403, "Please complete the consent step first.")
    if not is_adult(user.birth_date) and not user.parent_consent_at:
        raise HTTPException(403, "A parent's consent is needed first.")
    return user


SignedIn = Annotated[User, Depends(signed_in)]
Active = Annotated[User, Depends(active_user)]


def faculty_user(user: Annotated[User, Depends(active_user)]) -> User:
    if user.role != "faculty":
        raise HTTPException(403, "Only faculty can do this.")
    return user


Faculty = Annotated[User, Depends(faculty_user)]


def new_challenge(db: Session, trigger: Trigger, prompt: str) -> Challenge:
    db.add(trigger)
    db.flush()
    challenge = Challenge(
        user_id=trigger.user_id, trigger_id=trigger.id, prompt_text=prompt,
        expires_at=now() + timedelta(hours=config.CHALLENGE_HOURS),
    )
    db.add(challenge)
    db.commit()
    return challenge
