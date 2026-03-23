from pathlib import Path
from typing import Literal, List

import httpx
from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel

from app.config import APP_NAME, OPENAI_API_KEY, OPENAI_BASE_URL, OPENAI_MODEL

BASE_DIR = Path(__file__).resolve().parent.parent

app = FastAPI(title=APP_NAME)

app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))


class Message(BaseModel):
    role: Literal["user", "assistant", "system"]
    content: str


class ChatRequest(BaseModel):
    model: str | None = None
    messages: List[Message]


@app.get("/", response_class=HTMLResponse)
async def home(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={
            "app_name": APP_NAME,
            "default_model": OPENAI_MODEL,
        },
    )


@app.get("/health")
async def health():
    return {
        "ok": True,
        "app_name": APP_NAME,
        "api_key_exists": bool(OPENAI_API_KEY),
        "base_url": OPENAI_BASE_URL,
        "default_model": OPENAI_MODEL,
    }


@app.post("/chat")
async def chat(payload: ChatRequest):
    if not OPENAI_API_KEY:
        return JSONResponse(
            {"error": "Missing OPENAI_API_KEY in .env"},
            status_code=500,
        )

    model = (payload.model or OPENAI_MODEL).strip() or "openrouter/auto"

    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {OPENAI_API_KEY}",
        "HTTP-Referer": "http://127.0.0.1:8000",
        "X-Title": APP_NAME,
    }

    body = {
        "model": model,
        "stream": False,
        "temperature": 0.7,
        "messages": [
            {
                "role": "system",
                "content": "You are a helpful assistant in a modern AI chat application.",
            },
            *[{"role": m.role, "content": m.content} for m in payload.messages],
        ],
    }

    try:
        async with httpx.AsyncClient(timeout=90.0) as client:
            response = await client.post(
                f"{OPENAI_BASE_URL}/chat/completions",
                headers=headers,
                json=body,
            )

        raw_text = response.text

        if response.status_code >= 400:
            return JSONResponse(
                {
                    "error": f"Upstream error: {raw_text}",
                    "status_code": response.status_code,
                },
                status_code=response.status_code,
            )

        data = response.json()
        content = data.get("choices", [{}])[0].get("message", {}).get("content")

        if not content:
            return JSONResponse(
                {"error": f"No content returned: {raw_text}"},
                status_code=500,
            )

        return {"content": content, "model": model}

    except Exception as exc:
        return JSONResponse(
            {"error": f"Server error: {str(exc)}"},
            status_code=500,
        )
