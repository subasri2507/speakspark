import logging
import os
import smtplib
from email.message import EmailMessage

from . import config

log = logging.getLogger("uvicorn.error")


def send_code(email: str, code: str) -> None:
    host = os.getenv("SMTP_HOST")
    if not host:
        if config.PRODUCTION:
            raise RuntimeError("SMTP_HOST is not set, so login codes cannot be sent")
        log.info("Login code for %s: %s", email, code)
        return
    message = EmailMessage()
    message["Subject"] = f"{code} is your SpeakSpark code"
    message["From"] = os.getenv("MAIL_FROM") or os.environ["SMTP_USER"]
    message["To"] = email
    message.set_content(f"Your SpeakSpark code is {code}. It works for 10 minutes.")
    with smtplib.SMTP(host, int(os.getenv("SMTP_PORT") or 587), timeout=15) as server:
        server.starttls()
        server.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
        server.send_message(message)
