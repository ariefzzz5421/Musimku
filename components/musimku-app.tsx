"use client";

import { AnimatePresence, motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import {
  ArrowLeft, ArrowRight, Check, ChevronDown, Cloud, CloudDrizzle, CloudFog, CloudLightning,
  CloudRain, CloudSnow, CloudSun, Droplets, ExternalLink, Link2, MapPin, Moon, Search,
  Sun, SunMedium, Thermometer, Umbrella, Waves, Wind, X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  bmkgOutlook, climatologyReference, getClimatologyRecord, monthLabels, monthlyPattern,
  officialForecasts, regions, seasonCopy, type Locale, type Season,
} from "@/lib/climate";

const words = {
  id: {
    now: "Sekarang", today: "Bulan ini", share: "Salin tautan", copied: "Tersalin",
    search: "Cari wilayah…", pickMonth: "Pilih bulan", why: "Kenapa musim berganti",
    feels: "Terasa", humidity: "Kelembapan", wind: "Angin", rainChance: "Peluang hujan",
    range: "Rentang hari ini", loading: "Memuat cuaca…", unavailable: "Cuaca tidak tersedia.",
    retry: "Coba lagi", updated: "Diperbarui", model: "Model cuaca Open-Meteo",
    coordNote: "Koordinat representatif wilayah.",
    clear: "Cerah", mainlyClear: "Cerah berawan tipis", cloudy: "Cerah berawan", overcast: "Berawan tebal",
    fog: "Berkabut", drizzle: "Gerimis", rain: "Hujan", snow: "Salju", showers: "Hujan singkat", storm: "Hujan petir",
    rainy: "Hujan", dry: "Kemarau", transition: "Pancaroba",
    pattern: "Pola umum Indonesia", localMissing: "Pola wilayah belum dipetakan",
    localMissingBody: "Belum ada klimatologi khusus wilayah ini. Yang tampil pola nasional — bukan prakiraan setempat.",
    dataType: "Jenis data", climatology: "Pola klimatologis", forecast: "Prediksi resmi BMKG",
    region: "Wilayah", reviewed: "Ditinjau", source: "Sumber",
    outlookLink: "Baca prediksi BMKG", published: "Terbit",
    note: "Pola klimatologis adalah panduan jangka panjang, bukan kepastian cuaca harian.",
    rainTitle: "Monsun baratan", dryTitle: "Monsun timuran", ensoTitle: "El Niño & La Niña",
    rainBody: "Sekitar Oktober–Maret, angin dari Benua Asia membawa udara lembap ke Indonesia. Banyak wilayah lebih sering hujan; awal dan derasnya beda-beda tiap tempat.",
    dryBody: "Sekitar April–September, angin dari arah Australia membawa udara lebih kering. Hujan berkurang di banyak wilayah — tapi kemarau bukan berarti tanpa hujan.",
    ensoBody: "Pola suhu Samudra Pasifik ini menggeser peluang hujan di Indonesia. Dampaknya tergantung musim dan laut setempat; tidak ada yang pasti.",
    flowRain: ["BENUA ASIA", "INDONESIA"], flowDry: ["AUSTRALIA", "INDONESIA"], flowEnso: ["SAMUDRA PASIFIK", "ENSO"],
    quickPicks: "Wilayah populer", noMatch: "Tidak ketemu. Coba:",
    theme: "Ganti tema", language: "Ganti bahasa",
  },
  en: {
    now: "Now", today: "This month", share: "Copy link", copied: "Copied",
    search: "Search a region…", pickMonth: "Pick a month", why: "Why seasons change",
    feels: "Feels like", humidity: "Humidity", wind: "Wind", rainChance: "Rain chance",
    range: "Today's range", loading: "Loading weather…", unavailable: "Weather unavailable.",
    retry: "Retry", updated: "Updated", model: "Open-Meteo weather model",
    coordNote: "Representative coordinates for the area.",
    clear: "Clear", mainlyClear: "Mostly clear", cloudy: "Partly cloudy", overcast: "Overcast",
    fog: "Fog", drizzle: "Drizzle", rain: "Rain", snow: "Snow", showers: "Showers", storm: "Thunderstorm",
    rainy: "Rainy", dry: "Dry", transition: "Transition",
    pattern: "General Indonesian pattern", localMissing: "Local pattern not mapped",
    localMissingBody: "No region-specific climatology here yet. What you see is the national pattern — not a local forecast.",
    dataType: "Data type", climatology: "Climatological pattern", forecast: "Official BMKG outlook",
    region: "Region", reviewed: "Reviewed", source: "Source",
    outlookLink: "Read the BMKG outlook", published: "Published",
    note: "A climatological pattern is a long-term guide, not a promise for any given day.",
    rainTitle: "Western monsoon", dryTitle: "Eastern monsoon", ensoTitle: "El Niño & La Niña",
    rainBody: "Around October–March, winds from the Asian continent carry moist air across Indonesia. Many areas see more rain; onset and intensity vary by place.",
    dryBody: "Around April–September, winds from Australia bring drier air. Rain eases in many areas — but dry season does not mean rain-free.",
    ensoBody: "This Pacific Ocean pattern shifts rainfall odds across Indonesia. Effects depend on season and local seas; nothing is guaranteed.",
    flowRain: ["ASIAN CONTINENT", "INDONESIA"], flowDry: ["AUSTRALIA", "INDONESIA"], flowEnso: ["PACIFIC OCEAN", "ENSO"],
    quickPicks: "Popular regions", noMatch: "No match. Try:",
    theme: "Switch theme", language: "Switch language",
  },
} as const;

type WeatherPayload = {
  regionId: string; regionName: string; timezone: string; observedAt: string;
  temperature: number; feelsLike: number | null; humidity: number | null; precipitation: number | null;
  windSpeed: number | null; weatherCode: number; isDay: boolean; todayHigh: number | null;
  todayLow: number | null; rainChance: number | null; source: string; sourceUrl: string; refreshedAt: string;
};

function WeatherGlyph({ code, isDay, size = 24 }: { code: number; isDay: boolean; size?: number }) {
  const p = { size, strokeWidth: 1.6 };
  if (code === 0) return isDay ? <SunMedium {...p} /> : <Moon {...p} />;
  if (code <= 2) return <CloudSun {...p} />;
  if (code === 3) return <Cloud {...p} />;
  if (code <= 48) return <CloudFog {...p} />;
  if (code >= 95) return <CloudLightning {...p} />;
  if (code >= 71 && code <= 77) return <CloudSnow {...p} />;
  return <CloudRain {...p} />;
}

function weatherDescription(code: number, t: (typeof words)[Locale]) {
  if (code === 0) return t.clear;
  if (code === 1) return t.mainlyClear;
  if (code <= 2) return t.cloudy;
  if (code === 3) return t.overcast;
  if (code <= 48) return t.fog;
  if (code <= 57) return t.drizzle;
  if (code <= 67) return t.rain;
  if (code <= 77) return t.snow;
  if (code <= 82) return t.showers;
  if (code <= 86) return t.snow;
  return t.storm;
}

function SeasonGlyph({ season, size = 17 }: { season: Season; size?: number }) {
  if (season === "rainy") return <CloudRain size={size} strokeWidth={1.8} aria-hidden="true" />;
  if (season === "dry") return <SunMedium size={size} strokeWidth={1.8} aria-hidden="true" />;
  return <CloudSun size={size} strokeWidth={1.8} aria-hidden="true" />;
}

function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#0b0e0d" />
      <path d="M24 6a13 13 0 0 1 13 13H11A13 13 0 0 1 24 6Z" fill="#f59e0b" />
      <path d="M15 26l-2.5 7M24 26l-2.5 7M33 26l-2.5 7" stroke="#38bdf8" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M10 42h28" stroke="#d5ed75" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function SpeedCounter({ value }: { value: number }) {
  const spring = useSpring(value, { stiffness: 90, damping: 22 });
  const text = useTransform(spring, (v) => String(Math.round(v)));
  useEffect(() => { spring.set(value); }, [spring, value]);
  return <motion.span>{text}</motion.span>;
}

function Scene({ season, paused }: { season: Season; paused: boolean }) {
  return (
    <div className={`scene scene--${season} ${paused ? "scene-paused" : ""}`} aria-hidden="true">
      <div className="scene-sun" />
      <div className="scene-cloud scene-cloud--a" />
      <div className="scene-cloud scene-cloud--b" />
      <svg className="scene-hills" viewBox="0 0 800 260" preserveAspectRatio="none">
        <path d="M0 150 Q 160 70 330 128 T 800 108 V260 H0 Z" fill="rgba(6,20,16,.45)" />
        <path d="M0 196 Q 210 128 430 178 T 800 168 V260 H0 Z" fill="rgba(4,14,11,.72)" />
      </svg>
      {season !== "dry" && (
        <div className="rain-field">
          {Array.from({ length: season === "rainy" ? 24 : 10 }, (_, i) => (
            <i key={i} style={{ "--p": i } as React.CSSProperties} />
          ))}
        </div>
      )}
      {season !== "rainy" && (
        <div className="dust-field">
          {Array.from({ length: 14 }, (_, i) => (
            <i key={i} style={{ "--p": i } as React.CSSProperties} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function MusimkuApp() {
  const reduced = useReducedMotion();
  const sceneRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const [splash, setSplash] = useState(false);
  const [sceneVisible, setSceneVisible] = useState(true);
  const [month, setMonth] = useState(9);
  const [year, setYear] = useState(2026);
  const [todayDate, setTodayDate] = useState<{ month: number; year: number } | null>(null);
  const [regionId, setRegionId] = useState("indonesia");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchIndex, setSearchIndex] = useState(0);
  const [locale, setLocale] = useState<Locale>("id");
  const [lightTheme, setLightTheme] = useState(false);
  const [copied, setCopied] = useState(false);
  const [weather, setWeather] = useState<WeatherPayload | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState(false);

  const t = words[locale];
  const region = regions.find((item) => item.id === regionId) ?? regions[0];
  const season = monthlyPattern[month];
  const copy = seasonCopy[locale][season];
  const monthName = monthLabels[month][locale];
  const hasLocalPattern = region.patternAvailable;
  const forecast = officialForecasts.find((item) => item.regionId === regionId && item.year === year && item.month === month + 1);
  const climatologyRecord = hasLocalPattern ? getClimatologyRecord(month, year) : undefined;
  const seasonWord = t[season];
  const isTodayMonth = todayDate?.month === month && todayDate?.year === year;

  useEffect(() => {
    try {
      if (sessionStorage.getItem("musimku-splash") !== "1") {
        setSplash(true);
        sessionStorage.setItem("musimku-splash", "1");
        const timer = window.setTimeout(() => setSplash(false), 1050);
        return () => window.clearTimeout(timer);
      }
    } catch { /* splash is optional */ }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const now = new Date();
    const current = { month: now.getMonth(), year: now.getFullYear() };
    setTodayDate(current);
    const parsedMonth = Number(params.get("month"));
    const parsedYear = Number(params.get("year"));
    const parsedRegion = regions.find((item) => item.id === params.get("region"));
    setMonth(Number.isInteger(parsedMonth) && parsedMonth >= 1 && parsedMonth <= 12 ? parsedMonth - 1 : current.month);
    setYear(Number.isInteger(parsedYear) && parsedYear >= 2025 && parsedYear <= 2030 ? parsedYear : current.year);
    if (parsedRegion) setRegionId(parsedRegion.id);
    const localeParam = params.get("lang");
    if (localeParam === "id" || localeParam === "en") setLocale(localeParam);
  }, []);

  useEffect(() => {
    let disposed = false;
    let controller: AbortController | undefined;
    const load = async () => {
      controller?.abort();
      controller = new AbortController();
      setWeather((current) => (current?.regionId === regionId ? current : null));
      setWeatherLoading(true);
      setWeatherError(false);
      try {
        const response = await fetch(`/api/weather?region=${encodeURIComponent(regionId)}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Weather unavailable");
        const result = (await response.json()) as WeatherPayload;
        if (!disposed) setWeather(result);
      } catch (error) {
        if (!disposed && !(error instanceof DOMException && error.name === "AbortError")) {
          setWeather(null);
          setWeatherError(true);
        }
      } finally {
        if (!disposed) setWeatherLoading(false);
      }
    };
    void load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 15 * 60 * 1000);
    const onVisible = () => { if (document.visibilityState === "visible") void load(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      disposed = true;
      controller?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [regionId]);

  useEffect(() => { document.documentElement.dataset.theme = lightTheme ? "light" : "dark"; }, [lightTheme]);
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);

  useEffect(() => {
    const element = sceneRef.current;
    if (!element || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => setSceneVisible(entry.isIntersecting), { rootMargin: "120px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("month", String(month + 1));
    url.searchParams.set("year", String(year));
    url.searchParams.set("region", regionId);
    url.searchParams.set("lang", locale);
    window.history.replaceState({}, "", `${url.pathname}?${url.searchParams.toString()}`);
  }, [month, year, regionId, locale]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) setSearchOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    if (!q) return regions;
    return regions.filter((item) => item.name.toLocaleLowerCase().includes(q));
  }, [query]);

  const pickRegion = useCallback((id: string) => {
    setRegionId(id);
    setQuery("");
    setSearchOpen(false);
  }, []);

  const goToday = () => {
    const now = new Date();
    setTodayDate({ month: now.getMonth(), year: now.getFullYear() });
    setMonth(now.getMonth());
    setYear(Math.min(2030, Math.max(2025, now.getFullYear())));
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch { setCopied(false); }
  };

  const retryWeather = async () => {
    setWeatherLoading(true);
    setWeatherError(false);
    try {
      const response = await fetch(`/api/weather?region=${encodeURIComponent(regionId)}`);
      if (!response.ok) throw new Error("Weather unavailable");
      setWeather((await response.json()) as WeatherPayload);
    } catch {
      setWeatherError(true);
      setWeather(null);
    } finally { setWeatherLoading(false); }
  };

  const updatedTime = weather
    ? new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", { hour: "2-digit", minute: "2-digit", timeZone: weather.timezone }).format(new Date(weather.refreshedAt))
    : null;
  const fmt = (value: number | null, suffix = "") => (value === null ? "—" : `${Math.round(value)}${suffix}`);

  const highlight = (name: string) => {
    const q = query.trim();
    if (!q) return name;
    const at = name.toLocaleLowerCase().indexOf(q.toLocaleLowerCase());
    if (at < 0) return name;
    return <>{name.slice(0, at)}<mark>{name.slice(at, at + q.length)}</mark>{name.slice(at + q.length)}</>;
  };

  return (
    <main>
      <AnimatePresence>
        {splash && (
          <motion.div className="splash" exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.35 }} aria-hidden="true">
            <motion.div
              className="splash-mark"
              initial={reduced ? false : { opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
            >
              <BrandMark size={64} />
              <span className="splash-word">musimku<i>.</i></span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <header className="topbar">
        <div className="wrap topbar-in">
          <a href="#top" className="brand" aria-label="Musimku">
            <BrandMark size={32} />
            <span>musimku<i>.</i></span>
          </a>
          <span className="topbar-spacer" />
          <button className="chip-btn" type="button" onClick={goToday}>
            <span className="live-dot" />
            {monthLabels[todayDate?.month ?? month].short[locale]} {todayDate?.year ?? year}
          </button>
          <button className="chip-btn" type="button" onClick={() => setLocale(locale === "en" ? "id" : "en")} aria-label={t.language}>
            {locale === "en" ? "ID" : "EN"}
          </button>
          <button className="chip-btn" type="button" onClick={() => setLightTheme((v) => !v)} aria-label={t.theme}>
            {lightTheme ? <Moon size={15} /> : <Sun size={15} />}
          </button>
        </div>
      </header>

      <section className="hero wrap" id="top">
        <div className="hero-grid">
          <div>
            <h1 className="hero-month">
              {monthName} <span className="yr">{year}</span>
            </h1>
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={`${season}-${locale}-${hasLocalPattern}`}
                className={`hero-season hero-season--${season}`}
                initial={reduced ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: reduced ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
              >
                {hasLocalPattern ? seasonWord : t.localMissing}
              </motion.p>
            </AnimatePresence>
            <p className="hero-desc">{hasLocalPattern ? copy.description : t.localMissingBody}</p>
            {hasLocalPattern && (
              <div className="cond-row">
                {copy.conditions.map((condition) => (
                  <span key={condition} className={`cond cond--${season}`}><i />{condition}</span>
                ))}
              </div>
            )}
          </div>
          <div ref={sceneRef} style={{ position: "relative" }}>
            <AnimatePresence mode="sync" initial={false}>
              <motion.div
                key={season}
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduced ? undefined : { opacity: 0 }}
                transition={{ duration: reduced ? 0 : 0.7 }}
              >
                <Scene season={season} paused={!sceneVisible || Boolean(reduced)} />
              </motion.div>
            </AnimatePresence>
            <span className="scene-tag">
              <SeasonGlyph season={season} size={15} />
              {hasLocalPattern ? copy.label : t.localMissing}
            </span>
            <span className="scene-coord">
              {region.latitude.toFixed(2)}° · {region.longitude.toFixed(2)}° · {monthLabels[month].short[locale]} ’{String(year).slice(-2)}
            </span>
          </div>
        </div>

        <div className="weather-strip" aria-live="polite">
          <div className="weather-main">
            {weather ? (
              <>
                <WeatherGlyph code={weather.weatherCode} isDay={weather.isDay} size={44} />
                <span className="weather-temp"><SpeedCounter value={weather.temperature} /><sup>°C</sup></span>
                <span>
                  <span className="weather-cond">{weatherDescription(weather.weatherCode, t)}</span>
                  <span className="weather-place"><MapPin size={12} />{region.name}</span>
                </span>
              </>
            ) : (
              <span className="weather-cond">
                {weatherLoading ? t.loading : t.unavailable}
                {weatherError && <> <button className="retry-btn" type="button" onClick={() => void retryWeather()}>{t.retry}</button></>}
              </span>
            )}
          </div>
          <div className="metric">
            <span className="metric-label"><Thermometer size={13} />{t.feels}</span>
            <span className="metric-value">{weather ? fmt(weather.feelsLike, "°") : "—"}</span>
          </div>
          <div className="metric">
            <span className="metric-label"><Droplets size={13} />{t.humidity}</span>
            <span className="metric-value">{weather ? fmt(weather.humidity, "%") : "—"}</span>
          </div>
          <div className="metric">
            <span className="metric-label"><Wind size={13} />{t.wind}</span>
            <span className="metric-value">{weather ? <>{fmt(weather.windSpeed)}<small> km/j</small></> : "—"}</span>
          </div>
          <div className="metric">
            <span className="metric-label"><Umbrella size={13} />{t.rainChance}</span>
            <span className="metric-value">{weather ? fmt(weather.rainChance, "%") : "—"}</span>
          </div>
        </div>
        <div className="weather-foot">
          <span>{t.range}: {weather ? `${fmt(weather.todayLow, "°")} – ${fmt(weather.todayHigh, "°")}` : "—"}</span>
          <span>{t.model}{updatedTime ? ` · ${t.updated} ${updatedTime}` : ""}</span>
          <span>{t.coordNote}</span>
          {weather && <a href={weather.sourceUrl} target="_blank" rel="noreferrer">{weather.source}<ExternalLink size={11} /></a>}
        </div>
      </section>

      <section className="wrap" aria-labelledby="months-heading">
        <div className="controls">
          <h2 id="months-heading">{t.pickMonth}<i>.</i></h2>
          <div className="search-box" ref={searchRef}>
            <label className="search-field">
              <Search size={16} aria-hidden="true" />
              <input
                value={query}
                placeholder={region.name}
                aria-label={t.search}
                onFocus={() => { setSearchOpen(true); setSearchIndex(0); }}
                onChange={(event) => { setQuery(event.target.value); setSearchOpen(true); setSearchIndex(0); }}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown") { event.preventDefault(); setSearchIndex((i) => Math.min(results.length - 1, i + 1)); }
                  if (event.key === "ArrowUp") { event.preventDefault(); setSearchIndex((i) => Math.max(0, i - 1)); }
                  if (event.key === "Enter" && results[searchIndex]) pickRegion(results[searchIndex].id);
                  if (event.key === "Escape") setSearchOpen(false);
                }}
              />
              {query && (
                <button type="button" aria-label="Clear" onClick={() => setQuery("")}><X size={15} /></button>
              )}
            </label>
            <AnimatePresence>
              {searchOpen && (
                <motion.div
                  className="search-pop"
                  initial={reduced ? false : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -4 }}
                  transition={{ duration: reduced ? 0 : 0.18 }}
                  role="listbox"
                  aria-label={t.search}
                >
                  {!query && <div className="search-empty" style={{ paddingBottom: 4 }}>{t.quickPicks}</div>}
                  {results.length ? results.map((item, index) => (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={item.id === regionId}
                      className={`search-item ${index === searchIndex ? "is-active" : ""}`}
                      onMouseEnter={() => setSearchIndex(index)}
                      onClick={() => pickRegion(item.id)}
                    >
                      <MapPin size={15} aria-hidden="true" />
                      <span>{highlight(item.name)}</span>
                      {item.id === regionId && <Check size={15} aria-hidden="true" />}
                      <small>{item.timezone.replace("Asia/", "")}</small>
                    </button>
                  )) : (
                    <div className="search-empty">
                      <span>{t.noMatch}</span>
                      <span className="suggest">
                        {regions.slice(1, 4).map((item) => (
                          <button key={item.id} type="button" className="chip-btn" onClick={() => pickRegion(item.id)}>{item.name}</button>
                        ))}
                      </span>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <div className="year-box" aria-label="Year">
            <button type="button" onClick={() => setYear((v) => Math.max(2025, v - 1))} disabled={year <= 2025} aria-label="Previous year"><ArrowLeft size={15} /></button>
            <span className="year-val">{year}</span>
            <button type="button" onClick={() => setYear((v) => Math.min(2030, v + 1))} disabled={year >= 2030} aria-label="Next year"><ArrowRight size={15} /></button>
          </div>
          <button className="chip-btn" type="button" onClick={goToday} aria-pressed={isTodayMonth}>{t.today}</button>
          <button className="chip-btn" type="button" onClick={share} aria-live="polite">
            {copied ? <Check size={14} /> : <Link2 size={14} />}{copied ? t.copied : t.share}
          </button>
        </div>

        <div className="month-grid" role="group" aria-label={t.pickMonth}>
          {monthLabels.map((item, index) => {
            const cardSeason = monthlyPattern[index];
            const active = month === index;
            return (
              <motion.button
                key={item.short.en}
                type="button"
                className={`month-card month-card--${cardSeason} ${active ? "is-active" : ""}`}
                onClick={() => setMonth(index)}
                aria-pressed={active}
                whileHover={reduced ? undefined : { y: -4 }}
                whileTap={reduced ? undefined : { scale: 0.97 }}
                transition={{ type: "spring", stiffness: 380, damping: 26 }}
              >
                <span className="month-top">
                  <span className="month-idx">{String(index + 1).padStart(2, "0")}</span>
                  <SeasonGlyph season={cardSeason} size={16} />
                </span>
                {todayDate?.month === index && todayDate?.year === year && <span className="month-today" aria-hidden="true" />}
                <span>
                  <span className="month-name">{item.short[locale]}</span>
                  <br />
                  <span className="month-season">{t[cardSeason]}</span>
                </span>
              </motion.button>
            );
          })}
        </div>
        <div className="legend">
          <span><i style={{ background: "var(--rain)" }} />{t.rainy}</span>
          <span><i style={{ background: "var(--shift)" }} />{t.transition}</span>
          <span><i style={{ background: "var(--dry)" }} />{t.dry}</span>
          <span>{t.pattern}</span>
        </div>
      </section>

      <section className="wrap detail" aria-live="polite">
        <article className="card">
          <h3>{hasLocalPattern ? copy.label : t.localMissing}</h3>
          <p>{hasLocalPattern ? copy.description : t.localMissingBody}</p>
          <p>{t.note}</p>
          <div className="source-row">
            <span>{t.source}:</span>
            {hasLocalPattern && climatologyRecord ? (
              <>
                <a href={climatologyRecord.sourceUrl} target="_blank" rel="noreferrer">
                  {climatologyRecord.sourceName}<ExternalLink size={11} />
                </a>
                <span>{t.reviewed}: {climatologyReference.lastReviewed}</span>
              </>
            ) : (
              <span>—</span>
            )}
          </div>
        </article>
        <aside className="card">
          <dl style={{ margin: 0 }}>
            <div className="kv"><dt>{t.region}</dt><dd><MapPin size={13} />{region.name}</dd></div>
            <div className="kv"><dt>{monthName} {year}</dt><dd><SeasonGlyph season={season} size={15} />{hasLocalPattern ? seasonWord : "—"}</dd></div>
            <div className="kv"><dt>{t.dataType}</dt><dd>{forecast ? t.forecast : hasLocalPattern ? t.climatology : "—"}</dd></div>
          </dl>
          {(year === 2026 || year === 2027) && (
            <div className="outlook">
              <strong>{bmkgOutlook.title}</strong>
              <p>{bmkgOutlook.summary[locale]}</p>
              <a href={bmkgOutlook.sourceUrl} target="_blank" rel="noreferrer">{t.outlookLink}<ExternalLink size={12} /></a>
              <p style={{ fontSize: 12 }}>{t.published}: {bmkgOutlook.publicationDate}</p>
            </div>
          )}
        </aside>
      </section>

      <section className="wrap monsoon" aria-labelledby="monsoon-heading">
        <h2 id="monsoon-heading">{t.why}<i>?</i></h2>
        {[
          { title: t.rainTitle, body: t.rainBody, flow: t.flowRain, icon: <CloudDrizzle size={19} />, cls: "acc-ico--rain", open: true },
          { title: t.dryTitle, body: t.dryBody, flow: t.flowDry, icon: <SunMedium size={19} />, cls: "acc-ico--dry", open: false },
          { title: t.ensoTitle, body: t.ensoBody, flow: t.flowEnso, icon: <Waves size={19} />, cls: "acc-ico--enso", open: false },
        ].map((item) => (
          <details key={item.title} className="acc" open={item.open}>
            <summary>
              <span className={`acc-ico ${item.cls}`}>{item.icon}</span>
              {item.title}
              <ChevronDown size={18} className="acc-chev" aria-hidden="true" />
            </summary>
            <div className="acc-body">
              {item.body}
              <div className="acc-flow"><span>{item.flow[0]}</span><i /><span>{item.flow[1]}</span></div>
            </div>
          </details>
        ))}
      </section>

      <footer className="wrap footer">
        <a href="#top" className="brand"><BrandMark size={26} /><span>musimku<i>.</i></span></a>
        <span>{t.note}</span>
        <span className="footer-src">
          <a href={climatologyReference.sourceUrl} target="_blank" rel="noreferrer">BMKG</a>
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>
        </span>
      </footer>
    </main>
  );
}
