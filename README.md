# FastAPI Claude-Style AI Chat

A Python full-stack AI chat app with:
- FastAPI backend
- Jinja2 frontend
- Modern Claude-style warm UI
- OpenRouter / OpenAI-compatible API integration
- Saved conversations in browser localStorage
- Clean single-project structure

## 1) Setup

### Windows
```bash
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```

### macOS / Linux
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```

Open:
```txt
http://127.0.0.1:8000
```

## 2) Edit .env

```env
OPENAI_API_KEY=sk-or-your-openrouter-key
OPENAI_BASE_URL=https://openrouter.ai/api/v1
OPENAI_MODEL=openrouter/auto
APP_NAME=FastAPI Claude Style Chat
```

## 3) Notes

- This is an inspired Claude-style design, not Anthropic proprietary code.
- Works with OpenRouter and most OpenAI-compatible APIs.
- Returns clear error messages in the chat UI.
