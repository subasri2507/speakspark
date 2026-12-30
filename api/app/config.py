import os
from pathlib import Path
from zoneinfo import ZoneInfo

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")

PRODUCTION = os.getenv("ENV", "development") == "production"
IST = ZoneInfo("Asia/Kolkata")


def _database_url() -> str:
    url = os.getenv("DATABASE_URL") or f"sqlite:///{(ROOT / 'speakspark.db').as_posix()}"
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url[len(prefix):]
    return url


DATABASE_URL = _database_url()

# Running on your own computer: any email may sign in and its code is shown on the page.
# Never true with an online database, even if ENV was left out.
DEMO = not PRODUCTION and DATABASE_URL.startswith("sqlite")

# Limits from spec.md
MIN_WORDS = {"A2": 10, "B1": 20, "B2": 30, "C1": 45}
MAX_TRIES = 3
MAX_SECONDS = 60
SNOOZE_MINUTES = 15
SNOOZES_PER_DAY = 2
SKIPS_PER_DAY = 1
KEYWORD_GAP_MINUTES = 30
KEYWORD_PER_DAY = 5
AI_PER_DAY = 30
CHALLENGE_HOURS = 24
RETENTION_DAYS = 90
SESSION_DAYS = 30
LEVEL_UP_ANSWERS = 10
LEVEL_UP_SCORE = 75
ROOM_MESSAGES_PER_MINUTE = 8
REPORTS_TO_HIDE = 2
INACTIVE_DAYS = 7
