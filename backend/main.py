"""FastAPI backend for Weather Forecast ML."""

import json
import os
from contextlib import asynccontextmanager
import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from train_weather_model import FEATURES
from weather_api import WeatherAPIError, fetch_weather, geocode_city

state = {"bundle": None, "report": None}


@asynccontextmanager
async def lifespan(app: FastAPI):
    if os.path.exists("weather_model.pkl"):
        state["bundle"] = joblib.load("weather_model.pkl")
    if os.path.exists("model_report.json"):
        with open("model_report.json", "r", encoding="utf-8") as f:
            state["report"] = json.load(f)
    yield


app = FastAPI(title="Weather Forecast ML API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PredictRequest(BaseModel):
    temp_max: float
    temp_min: float
    humidity: float
    wind_speed: float
    precipitation: float = 0.0


@app.get("/api/health")
def health():
    return {"status": "ok", "model_loaded": state["bundle"] is not None}


@app.get("/api/weather")
def get_weather(city: str = Query(..., min_length=1)):
    try:
        loc = geocode_city(city.strip())
        data = fetch_weather(loc["latitude"], loc["longitude"])
    except WeatherAPIError as e:
        raise HTTPException(400, str(e))
    return {"location": loc, "current": data.get("current", {}), "daily": data.get("daily", {})}


@app.post("/api/predict")
def predict_weather(req: PredictRequest):
    bundle = state["bundle"]
    if bundle is None:
        raise HTTPException(503, "weather_model.pkl not found. Run: python train_weather_model.py")
    row = pd.DataFrame([req.model_dump()])[FEATURES]
    pred_temp = float(bundle["temp_model"].predict(row)[0])
    rain_prob = float(bundle["rain_model"].predict_proba(row)[0][1])
    return {
        "predicted_next_day_max_temp": round(pred_temp, 1),
        "rain_probability": round(rain_prob * 100, 1),
        "rain_prediction": "Rain Likely" if rain_prob >= 0.5 else "No Rain Likely",
    }


@app.get("/api/model-info")
def model_info():
    if state["report"] is None:
        raise HTTPException(503, "model_report.json not found. Run: python train_weather_model.py")
    return state["report"]
