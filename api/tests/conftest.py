import os

# Set before the app is imported: a private in-memory database and no AI keys
os.environ.update(
    ENV="development", DATABASE_URL="sqlite://", GROQ_API_KEY="", GEMINI_API_KEY="", SMTP_HOST=""
)
