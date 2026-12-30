"""Admin commands. Run from the api folder: python -m app.admin --help"""

import argparse

from sqlalchemy import select

from .db import SessionLocal, now
from .main import setup_database
from .models import College, Keyword, User


def main() -> None:
    parser = argparse.ArgumentParser(prog="python -m app.admin")
    commands = parser.add_subparsers(dest="command", required=True)
    college = commands.add_parser("add-college", help="let students of a college sign up")
    college.add_argument("name")
    college.add_argument("domain", help="email domain, for example mycollege.edu.in")
    parent = commands.add_parser("parent-consent", help="record a parent's signed consent")
    parent.add_argument("email", help="the student's email")
    for name in ("add-keyword", "remove-keyword"):
        commands.add_parser(name).add_argument("word")
    args = parser.parse_args()

    setup_database()
    with SessionLocal() as db:
        if args.command == "add-college":
            db.add(College(name=args.name, email_domain=args.domain.lower().lstrip("@")))
        elif args.command == "parent-consent":
            user = db.scalar(select(User).where(User.email == args.email.lower()))
            if not user:
                raise SystemExit("No student has that email.")
            user.parent_consent_at = now()
        else:
            word = " ".join(args.word.lower().split())
            found = db.get(Keyword, word)
            if args.command == "add-keyword" and not found:
                db.add(Keyword(word=word))
            elif args.command == "remove-keyword" and found:
                db.delete(found)
        db.commit()
    print("Done.")


if __name__ == "__main__":
    main()
