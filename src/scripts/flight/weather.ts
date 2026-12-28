/**
 * Today's real weather and air quality in Ratnagiri, from Open-Meteo (free, no key, CC BY 4.0).
 * If the service can't be reached the game keeps its clear November morning.
 */

export interface Weather {
  live: boolean;
  /** 0 clear to 1 fully covered, with thin high cloud counting for less. */
  cloud: number;
  /** Millimetres per hour. */
  rain: number;
  /** Metres per second, and the compass direction the wind comes from. */
  wind: number;
  windFrom: number;
  /** Metres. */
  visibility: number;
  temperature: number | null;
  /** 24-hour PM2.5 in µg/m³. */
  pm25: number;
  aqi: number | null;
  sky: string;
}

export const CLEAR_MORNING: Weather = {
  live: false,
  cloud: 0.22,
  rain: 0,
  wind: 4,
  windFrom: 300,
  visibility: 60_000,
  temperature: null,
  pm25: 12,
  aqi: null,
  sky: "Clear morning",
};

// India's National AQI: each band's upper concentration (24-hour mean, µg/m³) and upper index.
const INDEX = [0, 50, 100, 200, 300, 400, 500];
const PM25 = [0, 30, 60, 90, 120, 250, 380];
const PM10 = [0, 50, 100, 250, 350, 430, 510];
const BANDS = ["Good", "Satisfactory", "Moderate", "Poor", "Very poor", "Severe"];

function subIndex(value: number, steps: number[]): number {
  const band = Math.min(6, Math.max(1, steps.findIndex((top) => value <= top) === -1 ? 6 : steps.findIndex((top) => value <= top)));
  const share = (value - steps[band - 1]) / (steps[band] - steps[band - 1]);
  return Math.min(500, INDEX[band - 1] + share * (INDEX[band] - INDEX[band - 1]));
}

export function indiaAqi(pm25: number, pm10: number): number {
  return Math.round(Math.max(subIndex(Math.max(0, pm25), PM25), subIndex(Math.max(0, pm10), PM10)));
}

export function aqiBand(aqi: number): string {
  return BANDS[Math.max(0, INDEX.slice(1).findIndex((top) => aqi <= top))] ?? BANDS[5];
}

function describeSky(code: number, cloud: number): string {
  if (code >= 95) return "Thunderstorm";
  if (code >= 80) return "Showers";
  if (code >= 61) return "Rain";
  if (code >= 51) return "Drizzle";
  if (code === 45 || code === 48) return "Fog";
  if (cloud > 0.75) return "Overcast";
  if (cloud > 0.4) return "Cloudy";
  return cloud > 0.15 ? "Partly cloudy" : "Clear";
}

const num = (value: unknown, fallback: number): number => (typeof value === "number" && Number.isFinite(value) ? value : fallback);

/** Turns the two service replies into game weather. Anything missing falls back to the clear morning. */
export function readWeather(forecast: unknown, air: unknown): Weather {
  const now = (forecast as { current?: Record<string, unknown> })?.current;
  if (!now) return CLEAR_MORNING;
  const low = num(now.cloud_cover_low, 0);
  const mid = num(now.cloud_cover_mid, 0);
  const high = num(now.cloud_cover_high, 0);
  const cloud = Math.min(1, (low + mid * 0.7 + high * 0.35) / 100);

  const hours = (air as { hourly?: { time?: string[]; pm2_5?: unknown[]; pm10?: unknown[] } })?.hourly;
  const until = String((air as { current?: { time?: string } })?.current?.time ?? "");
  const lastDay = (values?: unknown[]) => {
    const past = (values ?? []).filter((v, i) => typeof v === "number" && (hours?.time?.[i] ?? "") <= until).slice(-24) as number[];
    return past.length ? past.reduce((sum, v) => sum + v, 0) / past.length : null;
  };
  const pm25 = lastDay(hours?.pm2_5);
  const pm10 = lastDay(hours?.pm10);

  return {
    live: true,
    cloud,
    rain: Math.max(0, num(now.precipitation, 0)) * (3600 / num(now.interval, 3600)),
    wind: Math.max(0, num(now.wind_speed_10m, CLEAR_MORNING.wind)),
    windFrom: num(now.wind_direction_10m, CLEAR_MORNING.windFrom),
    visibility: Math.min(60_000, Math.max(800, num(now.visibility, CLEAR_MORNING.visibility))),
    temperature: typeof now.temperature_2m === "number" ? now.temperature_2m : null,
    pm25: pm25 ?? CLEAR_MORNING.pm25,
    aqi: pm25 !== null && pm10 !== null ? indiaAqi(pm25, pm10) : null,
    sky: describeSky(num(now.weather_code, 0), cloud),
  };
}

export async function fetchWeather(lat: number, lon: number): Promise<Weather> {
  const place = `latitude=${lat}&longitude=${lon}&timezone=Asia%2FKolkata`;
  const get = async (url: string): Promise<unknown> => {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000), referrerPolicy: "no-referrer" });
    if (!res.ok) throw new Error(`Weather service answered ${res.status}`);
    return res.json();
  };
  const [forecast, air] = await Promise.allSettled([
    get(
      `https://api.open-meteo.com/v1/forecast?${place}&wind_speed_unit=ms&current=temperature_2m,precipitation,weather_code,cloud_cover_low,cloud_cover_mid,cloud_cover_high,wind_speed_10m,wind_direction_10m,visibility`,
    ),
    get(`https://air-quality-api.open-meteo.com/v1/air-quality?${place}&current=pm2_5&hourly=pm2_5,pm10&past_days=1&forecast_days=1`),
  ]);
  if (forecast.status === "rejected") throw forecast.reason;
  return readWeather(forecast.value, air.status === "fulfilled" ? air.value : null);
}
