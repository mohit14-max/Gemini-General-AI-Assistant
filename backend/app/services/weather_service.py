"""Live weather retrieval via Open-Meteo's geocoding and forecast APIs."""
import asyncio
import json
import re
from datetime import datetime, timezone
from urllib.parse import urlencode
from urllib.request import urlopen

WEATHER_PATTERN = re.compile(r"\b(weather|forecast|temperature|rain|raining|humidity|wind)\b", re.I)
LOCATION_PATTERN = re.compile(r"\b(?:in|at|for)\s+([A-Za-z][A-Za-z .'-]{1,70}?)(?:\?|,|\.|\b(?:today|tomorrow|now|this|right)\b|$)", re.I)
KNOWN_LOCATIONS = ("Jaipur", "Kota", "Delhi", "Mumbai", "Bengaluru", "Bangalore", "Kolkata", "Chennai", "Hyderabad", "Pune", "Ahmedabad", "Lucknow", "India")
WEATHER_CODES = {0: "clear sky", 1: "mainly clear", 2: "partly cloudy", 3: "overcast", 45: "fog", 48: "rime fog", 51: "light drizzle", 53: "drizzle", 55: "dense drizzle", 61: "slight rain", 63: "rain", 65: "heavy rain", 71: "slight snow", 73: "snow", 75: "heavy snow", 80: "rain showers", 81: "moderate showers", 82: "violent showers", 95: "thunderstorm"}

class WeatherUnavailable(Exception):
    pass

def requested_location(message: str) -> str | None:
    if not WEATHER_PATTERN.search(message): return None
    match = LOCATION_PATTERN.search(message)
    if match:
        candidate = match.group(1).strip(" .,")
        if candidate: return candidate
    return next((name for name in KNOWN_LOCATIONS if re.search(rf"\b{re.escape(name)}\b", message, re.I)), None)

def _get_json(url: str) -> dict:
    try:
        with urlopen(url, timeout=8) as response: return json.loads(response.read().decode("utf-8"))
    except Exception as exc: raise WeatherUnavailable("The live weather provider could not be reached.") from exc

async def get_weather(location: str) -> tuple[str, list[dict]]:
    geocode_url = "https://geocoding-api.open-meteo.com/v1/search?" + urlencode({"name": location, "count": 1, "language": "en", "format": "json"})
    results = (await asyncio.to_thread(_get_json, geocode_url)).get("results") or []
    if not results: raise WeatherUnavailable(f"I couldn't find a weather location matching “{location}”.")
    place = results[0]
    forecast_url = "https://api.open-meteo.com/v1/forecast?" + urlencode({"latitude": place["latitude"], "longitude": place["longitude"], "current": "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m", "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max", "forecast_days": 3, "timezone": "auto"})
    data = await asyncio.to_thread(_get_json, forecast_url)
    current, daily = data.get("current"), data.get("daily")
    if not current or not daily: raise WeatherUnavailable("The weather provider returned incomplete live data.")
    name = ", ".join(filter(None, [place.get("name"), place.get("admin1"), place.get("country")]))
    days = [f"{date}: {WEATHER_CODES.get(daily['weather_code'][i], 'unknown conditions')}, {daily['temperature_2m_min'][i]}–{daily['temperature_2m_max'][i]}°C, rain chance {daily['precipitation_probability_max'][i]}%" for i, date in enumerate(daily.get("time", [])[:3])]
    observed = current.get("time")
    context = f"Verified live weather for {name}; local observation {observed}: {WEATHER_CODES.get(current.get('weather_code'), 'unknown conditions')}; temperature {current.get('temperature_2m')}°C (feels {current.get('apparent_temperature')}°C); humidity {current.get('relative_humidity_2m')}%; wind {current.get('wind_speed_10m')} km/h; precipitation {current.get('precipitation')} mm. Forecast: {'; '.join(days)}."
    retrieved = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    return context, [{"title": "Open-Meteo live weather", "url": "https://open-meteo.com/en/docs", "timestamp": f"Provider observation: {observed}; retrieved: {retrieved}"}]
