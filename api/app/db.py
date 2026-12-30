from datetime import datetime, timezone

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from sqlalchemy.pool import StaticPool

from . import config

_args: dict = {"pool_pre_ping": True}
if config.DATABASE_URL.startswith("sqlite"):
    _args = {"connect_args": {"check_same_thread": False}}
    if config.DATABASE_URL == "sqlite://":  # in-memory, used by the tests
        _args["poolclass"] = StaticPool

engine = create_engine(config.DATABASE_URL, **_args)

if engine.dialect.name == "sqlite":

    @event.listens_for(engine, "connect")
    def _foreign_keys(connection, _record):
        connection.execute("PRAGMA foreign_keys=ON")


SessionLocal = sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def _system_time() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def now() -> datetime:
    """Current time in UTC. All stored times are UTC without a timezone tag."""
    return _system_time()  # looked up on each call so that tests can replace it


def get_db():
    with SessionLocal() as db:
        yield db
