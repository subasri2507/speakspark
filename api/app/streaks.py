from datetime import timedelta

from sqlalchemy.orm import Session

from .deps import today
from .models import Streak, User


def current_streak(row: Streak | None) -> int:
    if not row or not row.last_active_date:
        return 0
    return row.current if row.last_active_date >= today() - timedelta(days=1) else 0


def add_to_streak(db: Session, user: User) -> int:
    row = db.get(Streak, user.id)
    if row is None:
        row = Streak(user_id=user.id, current=0, best=0)
        db.add(row)
    if row.last_active_date != today():
        row.current = current_streak(row) + 1
        row.best = max(row.best, row.current)
        row.last_active_date = today()
    return row.current
