from dotenv import load_dotenv
import os

load_dotenv()

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "").strip()
OPENAI_BASE_URL = os.getenv("OPENAI_BASE_URL", "https://openrouter.ai/api/v1").strip()
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "openrouter/auto").strip()
APP_NAME = os.getenv("APP_NAME", "FastAPI Claude Style Chat").strip()
