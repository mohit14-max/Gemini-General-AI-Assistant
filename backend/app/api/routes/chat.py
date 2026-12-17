from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.gemini_service import GeminiQuotaExceeded, generate_reply
from app.services.live_data import weather_location
from app.services.search_router import needs_web_search, search_topic
from app.services.tavily_service import TavilyUnavailable, search_web
from app.services.weather_service import WeatherUnavailable, get_weather

router = APIRouter(tags=["chat"])

class ChatTurn(BaseModel):
    role: str = Field(pattern="^(user|assistant)$")
    text: str = Field(min_length=1, max_length=10000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=10000)
    history: list[ChatTurn] = Field(default_factory=list, max_length=16)

class ChatResponse(BaseModel):
    reply: str
    sources: list[dict] = Field(default_factory=list)

@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    try:
        location = weather_location(request.message)
        if location:
            context, sources = await get_weather(location)
            # The provider data itself is returned so weather remains factual even if Gemini is unavailable.
            return ChatResponse(reply=context, sources=sources)
        if needs_web_search(request.message):
            web_context, sources = await search_web(request.message, search_topic(request.message))
            reply, _ = await generate_reply(request.message, request.history, web_context=web_context)
            return ChatResponse(reply=reply, sources=sources)
        reply, sources = await generate_reply(request.message, request.history)
        return ChatResponse(reply=reply, sources=sources)
    except WeatherUnavailable as exc:
        return ChatResponse(reply=f"I couldn't retrieve live weather right now: {exc}")
    except TavilyUnavailable as exc:
        return ChatResponse(reply=f"I couldn't retrieve live web information: {exc}")
    except GeminiQuotaExceeded as exc:
        return ChatResponse(reply=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception:
        raise HTTPException(status_code=502, detail="Gemini request failed. Check backend logs and API configuration.")
