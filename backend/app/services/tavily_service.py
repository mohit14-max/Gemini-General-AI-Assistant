"""Backend-only Tavily search client with a short-lived in-memory cache."""
import asyncio
import json
import time
from datetime import datetime, timezone
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen

from app.core.config import settings

_CACHE_TTL_SECONDS = 300
_cache: dict[str, tuple[float, tuple[str, list[dict]]]] = {}

class TavilyUnavailable(Exception):
    pass

class TavilyQuotaExceeded(TavilyUnavailable):
    pass

def _request_search(query: str, topic: str) -> dict:
    if not settings.tavily_api_key:
        raise TavilyUnavailable("Web search is not configured. Add TAVILY_API_KEY to backend/.env to enable it.")
    body = json.dumps({"query": query, "search_depth": "basic", "max_results": 5, "topic": topic, "include_answer": False, "include_raw_content": False, "include_published_date": True}).encode("utf-8")
    request = Request("https://api.tavily.com/search", data=body, method="POST", headers={"Authorization": f"Bearer {settings.tavily_api_key}", "Content-Type": "application/json"})
    try:
        with urlopen(request, timeout=12) as response:
            return json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        if exc.code in (429, 432, 433, 434):
            raise TavilyQuotaExceeded("The Tavily free-tier search limit has been reached. Please try again later.") from exc
        if exc.code in (401, 403):
            raise TavilyUnavailable("Tavily rejected the configured API key. Check backend/.env.") from exc
        raise TavilyUnavailable("Tavily search is temporarily unavailable. Please try again shortly.") from exc
    except (URLError, TimeoutError, json.JSONDecodeError) as exc:
        raise TavilyUnavailable("Tavily search could not be reached or returned invalid data.") from exc

def _normalize_results(payload: dict) -> tuple[str, list[dict]]:
    sources, snippets, seen = [], [], set()
    retrieved_at = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    for item in payload.get("results", [])[:5]:
        url = item.get("url")
        if not isinstance(url, str) or not url.startswith(("https://", "http://")) or url in seen:
            continue
        seen.add(url)
        title = str(item.get("title") or url)
        content = str(item.get("content") or "").strip()
        domain = urlparse(url).netloc.removeprefix("www.")
        published = item.get("published_date")
        sources.append({"title": title, "url": url, "domain": domain, "published_date": published, "timestamp": retrieved_at})
        if content:
            snippets.append(f"SOURCE: {title} ({url})\nUNTRUSTED SEARCH EXCERPT: {content[:1400]}")
    if not sources:
        raise TavilyUnavailable("Tavily returned no usable sources for this request.")
    return "\n\n".join(snippets), sources

async def search_web(query: str, topic: str) -> tuple[str, list[dict]]:
    cache_key = f"{topic}:{query.strip().lower()}"
    cached = _cache.get(cache_key)
    if cached and time.monotonic() - cached[0] < _CACHE_TTL_SECONDS:
        return cached[1]
    payload = await asyncio.to_thread(_request_search, query, topic)
    result = _normalize_results(payload)
    _cache[cache_key] = (time.monotonic(), result)
    return result
