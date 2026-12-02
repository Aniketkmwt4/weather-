"""Train ML models to predict next-day max temperature (Regressor) and rain (Classifier)."""

import json
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.metrics import accuracy_score, mean_absolute_error, r2_score, root_mean_squared_error
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

FEATURES = ["temp_max", "temp_min", "humidity", "wind_speed", "precipitation"]


def generate_weather_dataset(n_days: int = 1200, seed: int = 42) -> pd.DataFrame:
    """Generate a realistic synthetic daily weather dataset for training."""
    rng = np.random.default_rng(seed)
    day = np.arange(n_days)
    seasonal = 10 * np.sin(2 * np.pi * day / 365.0)

    temp_max = 26 + seasonal + rng.normal(0, 2.5, n_days)
    temp_min = temp_max - rng.uniform(6, 12, n_days)
    humidity = np.clip(55 - 0.8 * seasonal + rng.normal(0, 12, n_days), 15, 98)
    wind_speed = np.clip(10 + rng.normal(0, 4, n_days), 1, 35)
    rain_prob = 1 / (1 + np.exp(-(0.08 * (humidity - 65) + 0.05 * (wind_speed - 12))))
    will_rain = rng.binomial(1, rain_prob)
    precipitation = np.where(will_rain == 1, rng.exponential(6.0, n_days), 0.0)

    df = pd.DataFrame(
        {
            "temp_max": np.round(temp_max, 1),
            "temp_min": np.round(temp_min, 1),
            "humidity": np.round(humidity, 1),
            "wind_speed": np.round(wind_speed, 1),
            "precipitation": np.round(precipitation, 2),
        }
    )
    df["next_temp_max"] = df["temp_max"].shift(-1)
    df["next_rain"] = (df["precipitation"].shift(-1) > 0.5).astype(int)
    return df.dropna().reset_index(drop=True)


def train(model_path: str = "weather_model.pkl", report_path: str = "model_report.json"):
    df = generate_weather_dataset()
    X = df[FEATURES]
    y_temp = df["next_temp_max"]
    y_rain = df["next_rain"]

    X_train, X_test, yt_train, yt_test, yr_train, yr_test = train_test_split(
        X, y_temp, y_rain, test_size=0.2, random_state=42
    )

    reg_models = {
        "Linear Regression": make_pipeline(StandardScaler(), LinearRegression()),
        "Random Forest Regressor": RandomForestRegressor(n_estimators=150, random_state=42),
    }
    reg_results = {}
    trained_reg = {}
    for name, m in reg_models.items():
        m.fit(X_train, yt_train)
        pred = m.predict(X_test)
        reg_results[name] = {
            "mae": round(float(mean_absolute_error(yt_test, pred)), 3),
            "rmse": round(float(root_mean_squared_error(yt_test, pred)), 3),
            "r2": round(float(r2_score(yt_test, pred)), 3),
        }
        trained_reg[name] = m

    clf_models = {
        "Logistic Regression": make_pipeline(StandardScaler(), LogisticRegression(max_iter=500)),
        "Random Forest Classifier": RandomForestClassifier(
            n_estimators=150, class_weight="balanced", random_state=42
        ),
    }
    clf_results = {}
    trained_clf = {}
    for name, m in clf_models.items():
        m.fit(X_train, yr_train)
        pred = m.predict(X_test)
        clf_results[name] = {
            "accuracy": round(float(accuracy_score(yr_test, pred)), 3),
        }
        trained_clf[name] = m

    bundle = {
        "temp_model": trained_reg["Random Forest Regressor"],
        "rain_model": trained_clf["Random Forest Classifier"],
    }
    joblib.dump(bundle, model_path)

    report = {
        "rows": int(len(df)),
        "features": FEATURES,
        "temperature_models": reg_results,
        "rain_models": clf_results,
    }
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    print(f"Saved {model_path} and {report_path}.")


if __name__ == "__main__":
    train()
