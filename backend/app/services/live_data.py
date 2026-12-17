from app.services.weather_service import requested_location

def weather_location(message: str) -> str | None:
    return requested_location(message)
