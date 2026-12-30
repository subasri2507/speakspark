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
    teacher = commands.add_parser("make-faculty", help="turn an account into a faculty account")
    teacher.add_argument("email", help="they must have signed in once")
    for name in ("add-keyword", "remove-keyword"):
        commands.add_parser(name).add_argument("word")
    args = parser.parse_args()

    setup_database()
    with SessionLocal() as db:
        if args.command == "add-college":
            db.add(College(name=args.name, email_domain=args.domain.lower().lstrip("@")))
        elif args.command in ("parent-consent", "make-faculty"):
            user = db.scalar(select(User).where(User.email == args.email.lower()))
            if not user:
                raise SystemExit("No account has that email. Ask them to sign in once first.")
            if args.command == "parent-consent":
                user.parent_consent_at = now()
            else:
                user.role = "faculty"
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
