# Gemini General AI Assistant

A website-based general-purpose AI assistant with:
- React + Vite frontend
- FastAPI backend
- Google Gemini API integration (server-side only)
- Browser voice input with English (India) and Hindi (India) recognition
- Local conversation history, follow-up context, copyable responses, and basic Markdown formatting
- Live weather conditions and three-day forecasts from Open-Meteo, with retrieval timestamps
- Free-tier Gemini chat using `gemini-3.5-flash-lite` by default
- Tavily-backed, citation-aware web search for current-information requests
- An IoT-ready MQTT service scaffold retained only for a future optional integration

## Requirements
- Python 3.10+
- Node.js 20+
- A Gemini API key from https://aistudio.google.com/api-keys

## 1. Backend setup

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env
```

Open `backend/.env` and add your Gemini API key.
To enable live web search, add `TAVILY_API_KEY` to the same file. The key stays
on the backend and is never sent to the browser.

Run the backend:

```bash
uvicorn app.main:app --reload
```

Backend: http://127.0.0.1:8000  
API docs: http://127.0.0.1:8000/docs

## 2. Frontend setup

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally http://localhost:5173).

## 3. Voice input

Use the microphone button in the message composer, grant microphone permission,
and speak. The recognized text appears in the normal message field so it can be
reviewed or edited before sending through the existing Gemini chat endpoint.

Select **English (India)** or **Hindi (India)** next to the microphone. Hinglish
accuracy depends on the browser's speech service, so review mixed-language text
before sending. This feature uses the browser Web Speech API and does not send
audio to this backend.

Speech recognition support is strongest in current Chrome and Edge. Firefox and
some Safari versions may not provide the required API; the app will show an
in-product fallback message and text chat remains available. Microphone access
also requires a secure context (HTTPS), except for `localhost` during development.

## 4. Gemini API key safety
- Put the key only in `backend/.env`.
- Never put it in React/Vite files or commit `.env` to Git.
- `.env.example` is a template; it does not contain a real key.

## 5. Conversation history and context

Conversations are stored in the browser's local storage. Create a new chat from
the sidebar, select a recent chat to continue it, or use **Clear** to reset the
current chat. The frontend sends only the active conversation's most recent 12
non-welcome messages with each request, rather than unrelated conversations.

## 6. Live information

The backend detects weather requests that name a location (for example, Jaipur,
Kota, Delhi, or Mumbai) and retrieves current conditions plus a three-day
forecast from Open-Meteo. Open-Meteo does not require an API key for this use.

Google Search grounding remains disabled for this free-tier setup. Instead, the
backend conservatively routes current-information requests (such as current news,
prices, releases, scores, or an explicit web-search request) to Tavily. Gemini
receives Tavily excerpts as untrusted reference data and generates the final
answer. Source cards include domains, publication dates when Tavily provides
them, and retrieval timestamps. Normal timeless questions go directly to Gemini.

Tavily search is cached for five minutes per query to conserve free-tier credits.
If no `TAVILY_API_KEY` is configured, its quota is exhausted, or the provider is
unavailable, the assistant says so rather than fabricating current information.
Live weather remains available through Open-Meteo and includes a provider
timestamp and source link.

## 7. Future IoT connection
The planned flow is:

React website -> FastAPI -> MQTT broker -> ESP32

Sensor data will flow back from ESP32 through MQTT -> FastAPI -> website.
The `app/iot/` folder contains a starter MQTT service placeholder. It is not connected to a real broker or device yet.

Before enabling real hardware control:
- Authenticate users and devices.
- Validate every command on the backend.
- Require confirmation for risky actions (pumps, motors, relays).
- Use TLS and broker credentials; do not expose MQTT credentials in the browser.

## Project structure

```text
iot-gemini-chatbot/
├── backend/
│   ├── app/
│   │   ├── api/routes/
│   │   ├── core/
│   │   ├── services/
│   │   ├── iot/
│   │   └── main.py
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/
│   ├── .env.example
│   └── package.json
└── README.md
```
