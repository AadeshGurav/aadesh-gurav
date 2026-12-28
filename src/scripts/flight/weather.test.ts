import assert from "node:assert/strict";
import { test } from "node:test";
import { CLEAR_MORNING, aqiBand, indiaAqi, readWeather } from "./weather.ts";

test("AQI follows India's published bands", () => {
  assert.equal(indiaAqi(30, 0), 50);
  assert.equal(indiaAqi(60, 10), 100);
  assert.equal(indiaAqi(150, 0), 323); // the worked example in the IES note on the National AQI
  assert.equal(indiaAqi(10, 175), 150);
  assert.equal(indiaAqi(9999, 9999), 500);
  assert.equal(indiaAqi(0, 0), 0);
  assert.deepEqual([0, 50, 51, 150, 250, 350, 450].map(aqiBand), ["Good", "Good", "Satisfactory", "Moderate", "Poor", "Very poor", "Severe"]);
});

test("a service reply becomes game weather, and rain is per hour", () => {
  const w = readWeather(
    { current: { interval: 900, precipitation: 0.5, weather_code: 61, cloud_cover_low: 90, cloud_cover_mid: 0, cloud_cover_high: 40, wind_speed_10m: 9, wind_direction_10m: 240, visibility: 5000, temperature_2m: 25 } },
    { current: { time: "2026-12-26T01:00" }, hourly: { time: ["2026-12-26T00:00", "2026-12-26T01:00", "2026-12-26T02:00"], pm2_5: [20, 40, 900], pm10: [40, 60, 900] } },
  );
  assert.equal(w.rain, 2);
  assert.equal(w.sky, "Rain");
  assert.equal(w.cloud, 1);
  assert.equal(w.pm25, 30); // the 02:00 figure is a forecast, so it must not count
  assert.equal(w.aqi, 50);
});

test("missing or broken replies never break the game", () => {
  assert.equal(readWeather(null, null), CLEAR_MORNING);
  assert.equal(readWeather({ error: true }, null), CLEAR_MORNING);
  const w = readWeather({ current: { visibility: null } }, null);
  assert.equal(w.visibility, CLEAR_MORNING.visibility);
  assert.equal(w.aqi, null);
});
