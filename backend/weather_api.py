"""Open-Meteo Geocoding and Weather API client (no API key required)."""

import requests

GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"


class WeatherAPIError(Exception):
    """Raised when geocoding or weather API fails."""


def geocode_city(city: str) -> dict:
    """Convert a city name into latitude, longitude, and display name."""
    try:
        r = requests.get(
            GEOCODE_URL,
            params={"name": city, "count": 1, "language": "en", "format": "json"},
            timeout=10,
        )
        r.raise_for_status()
        data = r.json()
    except Exception as e:
        raise WeatherAPIError(f"Geocoding request failed: {e}")

    results = data.get("results")
    if not results:
        raise WeatherAPIError(f"City '{city}' not found.")
    loc = results[0]
    return {
        "name": loc.get("name", city),
        "country": loc.get("country", ""),
        "latitude": loc["latitude"],
        "longitude": loc["longitude"],
    }


def fetch_weather(lat: float, lon: float) -> dict:
    """Fetch current weather and 7-day daily forecast from Open-Meteo."""
    try:
        r = requests.get(
            FORECAST_URL,
            params={
                "latitude": lat,
                "longitude": lon,
                "current": "temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation",
                "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max",
                "timezone": "auto",
            },
            timeout=10,
        )
        r.raise_for_status()
        return r.json()
    except Exception as e:
        raise WeatherAPIError(f"Weather API request failed: {e}")
