"""Classes, the faculty dashboard and review of reported messages.

Faculty see scores and activity. They never see answers or AI chats.
"""

import csv
import io
import secrets
from collections import defaultdict
from datetime import timedelta, timezone
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel, StringConstraints
from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from . import config
from .db import now
from .deps import Active, Db, Faculty, is_adult, new_challenge
from .models import (
    Answer, Challenge, Class, ClassMember, Feedback, Report, RoomBan, RoomMessage, Streak,
    Trigger, User,
)
from .streaks import current_streak

router = APIRouter()
LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # no look-alikes such as O and 0


class ClassIn(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]


@router.post("/classes", status_code=204)
def create_class(body: ClassIn, user: Faculty, db: Db):
    code = "".join(secrets.choice(LETTERS) for _ in range(8))
    db.add(Class(faculty_id=user.id, college_id=user.college_id, name=body.name, join_code=code))
    db.commit()


@router.get("/classes")
def my_classes(user: Active, db: Db):
    if user.role == "faculty":
        rows = db.scalars(select(Class).where(Class.faculty_id == user.id).order_by(Class.name))
        return [{"id": row.id, "name": row.name, "join_code": row.join_code} for row in rows]
    rows = db.scalars(
        select(Class).join(ClassMember, ClassMember.class_id == Class.id)
        .where(ClassMember.user_id == user.id).order_by(Class.name)
    )
    return [{"id": row.id, "name": row.name} for row in rows]


class JoinIn(BaseModel):
    code: Annotated[str, StringConstraints(strip_whitespace=True, to_upper=True, max_length=8)]


@router.post("/classes/join", status_code=204)
def join_class(body: JoinIn, user: Active, db: Db):
    found = db.scalar(
        select(Class).where(Class.join_code == body.code, Class.college_id == user.college_id)
    )
    if not found or user.role != "student":
        raise HTTPException(404, "No class has that code.")
    db.merge(ClassMember(class_id=found.id, user_id=user.id))
    db.commit()


@router.delete("/classes/{class_id}/membership", status_code=204)
def leave_class(class_id: int, user: Active, db: Db):
    db.execute(delete(ClassMember).where(
        ClassMember.class_id == class_id, ClassMember.user_id == user.id
    ))
    db.commit()


def own_class(db: Session, user: User, class_id: int) -> Class:
    found = db.get(Class, class_id)
    if not found or found.faculty_id != user.id:
        raise HTTPException(404, "Class not found.")
    return found


def members(db: Session, group: Class) -> list[User]:
    return list(db.scalars(
        select(User).join(ClassMember, ClassMember.user_id == User.id)
        .where(ClassMember.class_id == group.id).order_by(User.nickname)
    ))


def class_report(db: Session, group: Class) -> dict:
    """Figures for the last 30 days."""
    students = members(db, group)
    scores, last, mistakes = defaultdict(list), {}, defaultdict(set)
    for user_id, score, fixes, at in db.execute(
        select(Challenge.user_id, Feedback.score, Feedback.grammar_fixes, Answer.created_at)
        .join(Answer, Feedback.answer_id == Answer.id)
        .join(Challenge, Answer.challenge_id == Challenge.id)
        .where(
            Challenge.user_id.in_([student.id for student in students]),
            Answer.mode == "voice", Answer.created_at > now() - timedelta(days=30),
        )
        .order_by(Answer.created_at)
    ):
        scores[user_id].append(score)
        last[user_id] = at
        for fix in fixes or []:
            mistakes[(fix["said"].lower(), fix["better"])].add(user_id)
    recent = now() - timedelta(days=config.INACTIVE_DAYS)
    rows = [
        {
            "nickname": student.nickname,
            "email": student.email,
            "level": student.level,
            "answers": len(scores[student.id]),
            "average": (
                round(sum(scores[student.id]) / len(scores[student.id]))
                if scores[student.id] else None
            ),
            "streak": current_streak(db.get(Streak, student.id)),
            "last_active": (
                f"{last[student.id].replace(tzinfo=timezone.utc).astimezone(config.IST):%Y-%m-%d}"
                if student.id in last else None
            ),
            "inactive": student.id not in last or last[student.id] < recent,
        }
        for student in students
    ]
    every = [score for group_scores in scores.values() for score in group_scores]
    # Quotes one student's words only when at least one other student said the same
    shared = sorted(
        ((len(who), said, better) for (said, better), who in mistakes.items() if len(who) > 1),
        reverse=True,
    )
    return {
        "name": group.name,
        "join_code": group.join_code,
        "average": round(sum(every) / len(every)) if every else None,
        "students": rows,
        "mistakes": [
            {"said": said, "better": better, "students": count} for count, said, better in shared[:5]
        ],
    }


@router.get("/classes/{class_id}/dashboard")
def dashboard(class_id: int, user: Faculty, db: Db):
    return class_report(db, own_class(db, user, class_id))


def cell(value) -> str:
    """Text that a spreadsheet will not run as a formula."""
    text = "" if value is None else str(value)
    return "'" + text if text[:1] in ("=", "+", "-", "@", "\t", "\r") else text


@router.get("/classes/{class_id}/report.csv")
def export(class_id: int, user: Faculty, db: Db):
    report = class_report(db, own_class(db, user, class_id))
    columns = ["nickname", "email", "level", "answers", "average", "streak", "last_active"]
    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(columns)
    writer.writerows([cell(row[column]) for column in columns] for row in report["students"])
    return Response(
        "\ufeff" + out.getvalue(), media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="class-report.csv"'},
    )


class ClassChallengeIn(BaseModel):
    prompt: Annotated[str, StringConstraints(strip_whitespace=True, min_length=10, max_length=300)]


@router.post("/classes/{class_id}/challenges")
def challenge_class(class_id: int, body: ClassChallengeIn, user: Faculty, db: Db):
    students = [
        student for student in members(db, own_class(db, user, class_id))
        if student.level and (is_adult(student.birth_date) or student.parent_consent_at)
    ]
    for student in students:
        new_challenge(db, Trigger(user_id=student.id, source="faculty"), body.prompt)
    return {"sent": len(students)}


@router.get("/reports")
def open_reports(user: Faculty, db: Db):
    rows = db.execute(
        select(RoomMessage, User.nickname)
        .join(User, RoomMessage.user_id == User.id)
        .where(
            RoomMessage.college_id == user.college_id,
            RoomMessage.id.in_(select(Report.message_id).where(Report.status == "open")),
        )
        .order_by(RoomMessage.id)
    )
    return [{"id": row.id, "nickname": nickname, "text": row.text} for row, nickname in rows]


class DecisionIn(BaseModel):
    action: Literal["keep", "remove", "ban"]


@router.post("/reports/{message_id}", status_code=204)
def decide(message_id: int, body: DecisionIn, user: Faculty, db: Db):
    message = db.get(RoomMessage, message_id)
    if not message or message.college_id != user.college_id:
        raise HTTPException(404, "Message not found.")
    message.hidden = body.action != "keep"
    if body.action == "ban":
        db.merge(RoomBan(user_id=message.user_id))
    db.execute(update(Report).where(Report.message_id == message.id).values(status="closed"))
    db.commit()
