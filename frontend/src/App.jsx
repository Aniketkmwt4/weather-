import { useState } from "react";
import axios from "axios";

const API = "http://localhost:8001/api";

const s = {
  page: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)",
    color: "#f8fafc",
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    padding: "32px 16px",
  },
  wrap: { maxWidth: 960, margin: "0 auto" },
  header: { textAlign: "center", marginBottom: 28 },
  title: { fontSize: "2.1rem", fontWeight: 800, margin: 0, letterSpacing: "-0.5px" },
  sub: { color: "#94a3b8", marginTop: 6, fontSize: "0.95rem" },
  card: {
    background: "rgba(30, 41, 59, 0.85)",
    border: "1px solid rgba(148, 163, 184, 0.2)",
    borderRadius: 16,
    padding: 24,
    marginBottom: 22,
    boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
  },
  row: { display: "flex", gap: 10, flexWrap: "wrap" },
  input: {
    flex: 1,
    minWidth: 140,
    padding: "10px 14px",
    borderRadius: 10,
    border: "1px solid #334155",
    background: "#0f172a",
    color: "#f8fafc",
    fontSize: "0.95rem",
    outline: "none",
  },
  btn: {
    padding: "10px 20px",
    borderRadius: 10,
    border: "none",
    background: "linear-gradient(90deg, #3b82f6, #2563eb)",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
    fontSize: "0.95rem",
  },
  statGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: 12,
    marginTop: 18,
  },
  statBox: {
    background: "#0f172a",
    border: "1px solid #334155",
    borderRadius: 12,
    padding: "14px 16px",
  },
  statLabel: { fontSize: "0.8rem", color: "#94a3b8", marginBottom: 4 },
  statVal: { fontSize: "1.35rem", fontWeight: 700, color: "#38bdf8" },
  forecastGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))",
    gap: 10,
    marginTop: 16,
  },
  dayCard: {
    background: "#0f172a",
    border: "1px solid #334155",
    borderRadius: 10,
    padding: 10,
    textAlign: "center",
    fontSize: "0.82rem",
  },
  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: 12,
    marginTop: 12,
  },
  label: { display: "block", fontSize: "0.8rem", color: "#94a3b8", marginBottom: 6 },
  predBox: {
    marginTop: 18,
    padding: 18,
    borderRadius: 12,
    background: "linear-gradient(90deg, rgba(56,189,248,0.15), rgba(59,130,246,0.15))",
    border: "1px solid rgba(56,189,248,0.4)",
    display: "flex",
    justifyContent: "space-around",
    flexWrap: "wrap",
    gap: 16,
    textAlign: "center",
  },
  err: {
    background: "rgba(239,68,68,0.15)",
    border: "1px solid #ef4444",
    color: "#fca5a5",
    padding: "10px 14px",
    borderRadius: 10,
    marginTop: 14,
  },
};

export default function App() {
  const [city, setCity] = useState("Bhopal");
  const [weather, setWeather] = useState(null);
  const [form, setForm] = useState({
    temp_max: "32",
    temp_min: "22",
    humidity: "60",
    wind_speed: "12",
    precipitation: "0",
  });
  const [pred, setPred] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function searchCity(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const r = await axios.get(`${API}/weather`, { params: { city } });
      setWeather(r.data);
      const cur = r.data.current;
      const daily = r.data.daily;
      if (cur && daily) {
        setForm({
          temp_max: String(daily.temperature_2m_max?.[0] ?? cur.temperature_2m ?? 30),
          temp_min: String(daily.temperature_2m_min?.[0] ?? 20),
          humidity: String(cur.relative_humidity_2m ?? 60),
          wind_speed: String(cur.wind_speed_10m ?? 10),
          precipitation: String(cur.precipitation ?? 0),
        });
      }
    } catch (err) {
      setError(err?.response?.data?.detail || err.message);
    }
    setLoading(false);
  }

  async function runPredict(e) {
    e.preventDefault();
    setError("");
    try {
      const r = await axios.post(`${API}/predict`, {
        temp_max: Number(form.temp_max),
        temp_min: Number(form.temp_min),
        humidity: Number(form.humidity),
        wind_speed: Number(form.wind_speed),
        precipitation: Number(form.precipitation),
      });
      setPred(r.data);
    } catch (err) {
      setError(err?.response?.data?.detail || err.message);
    }
  }

  return (
    <div style={s.page}>
      <div style={s.wrap}>
        <header style={s.header}>
          <h1 style={s.title}>Weather Forecast ML</h1>
          <p style={s.sub}>Live Open-Meteo Weather + Random Forest Next-Day Predictor</p>
        </header>

        <section style={s.card}>
          <h2 style={{ margin: "0 0 14px", fontSize: "1.2rem" }}>1. Live Weather & 7-Day Forecast</h2>
          <form onSubmit={searchCity} style={s.row}>
            <input
              style={s.input}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Enter city name (e.g. Bhopal, Indore, Delhi)"
            />
            <button type="submit" style={s.btn} disabled={loading}>
              {loading ? "Loading..." : "Search City"}
            </button>
          </form>

          {weather && (
            <>
              <div style={{ marginTop: 18, fontSize: "1.1rem", fontWeight: 600 }}>
                {weather.location.name}, {weather.location.country}{" "}
                <span style={{ color: "#94a3b8", fontSize: "0.85rem", fontWeight: 400 }}>
                  ({weather.location.latitude.toFixed(2)}, {weather.location.longitude.toFixed(2)})
                </span>
              </div>

              <div style={s.statGrid}>
                <div style={s.statBox}>
                  <div style={s.statLabel}>Temperature</div>
                  <div style={s.statVal}>{weather.current.temperature_2m} °C</div>
                </div>
                <div style={s.statBox}>
                  <div style={s.statLabel}>Humidity</div>
                  <div style={s.statVal}>{weather.current.relative_humidity_2m}%</div>
                </div>
                <div style={s.statBox}>
                  <div style={s.statLabel}>Wind Speed</div>
                  <div style={s.statVal}>{weather.current.wind_speed_10m} km/h</div>
                </div>
                <div style={s.statBox}>
                  <div style={s.statLabel}>Precipitation</div>
                  <div style={s.statVal}>{weather.current.precipitation} mm</div>
                </div>
              </div>

              {weather.daily?.time && (
                <div style={s.forecastGrid}>
                  {weather.daily.time.map((day, i) => (
                    <div key={day} style={s.dayCard}>
                      <div style={{ color: "#94a3b8", marginBottom: 4 }}>{day.slice(5)}</div>
                      <div style={{ fontWeight: 700, color: "#f8fafc" }}>
                        {weather.daily.temperature_2m_max[i]}° / {weather.daily.temperature_2m_min[i]}°
                      </div>
                      <div style={{ color: "#38bdf8", marginTop: 4 }}>
                        Rain: {weather.daily.precipitation_sum[i]} mm
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>

        <section style={s.card}>
          <h2 style={{ margin: "0 0 6px", fontSize: "1.2rem" }}>2. Next-Day ML Predictor</h2>
          <p style={{ margin: "0 0 12px", color: "#94a3b8", fontSize: "0.85rem" }}>
            Auto-filled from today's weather (or edit values) to predict tomorrow using Random Forest.
          </p>
          <form onSubmit={runPredict}>
            <div style={s.formGrid}>
              <div>
                <label style={s.label}>Max Temp (°C)</label>
                <input
                  style={{ ...s.input, width: "100%" }}
                  value={form.temp_max}
                  onChange={(e) => setForm({ ...form, temp_max: e.target.value })}
                />
              </div>
              <div>
                <label style={s.label}>Min Temp (°C)</label>
                <input
                  style={{ ...s.input, width: "100%" }}
                  value={form.temp_min}
                  onChange={(e) => setForm({ ...form, temp_min: e.target.value })}
                />
              </div>
              <div>
                <label style={s.label}>Humidity (%)</label>
                <input
                  style={{ ...s.input, width: "100%" }}
                  value={form.humidity}
                  onChange={(e) => setForm({ ...form, humidity: e.target.value })}
                />
              </div>
              <div>
                <label style={s.label}>Wind (km/h)</label>
                <input
                  style={{ ...s.input, width: "100%" }}
                  value={form.wind_speed}
                  onChange={(e) => setForm({ ...form, wind_speed: e.target.value })}
                />
              </div>
              <div>
                <label style={s.label}>Precip (mm)</label>
                <input
                  style={{ ...s.input, width: "100%" }}
                  value={form.precipitation}
                  onChange={(e) => setForm({ ...form, precipitation: e.target.value })}
                />
              </div>
            </div>
            <button type="submit" style={{ ...s.btn, marginTop: 16 }}>
              Predict Tomorrow's Weather
            </button>
          </form>

          {pred && (
            <div style={s.predBox}>
              <div>
                <div style={s.statLabel}>Predicted Next-Day Max Temp</div>
                <div style={{ fontSize: "1.8rem", fontWeight: 800, color: "#38bdf8" }}>
                  {pred.predicted_next_day_max_temp} °C
                </div>
              </div>
              <div>
                <div style={s.statLabel}>Rain Forecast</div>
                <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "#f8fafc" }}>
                  {pred.rain_prediction} ({pred.rain_probability}%)
                </div>
              </div>
            </div>
          )}
        </section>

        {error && <div style={s.err}>{error}</div>}
      </div>
    </div>
  );
}
