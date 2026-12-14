const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const press = (buttons, active) =>
  buttons.forEach((b) => b.setAttribute("aria-pressed", b === active));

const load = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
};
const store = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
};

// ---------- Events ----------
if ($("#events")) {
  const cards = $$(".event");
  const rangeButtons = $$("[data-range]");
  const iso = (d) => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const today = iso(new Date());
  let range = "";

  function filter() {
    const words = $("#q").value.trim().toLowerCase();
    const category = $("#category").value;
    const date = $("#date").value;
    let from = today, to = "9999-12-31";

    if (range === "week") {
      const end = new Date();
      end.setDate(end.getDate() + 7);
      to = iso(end);
    } else if (range === "term") {
      to = today <= "2026-12-18" ? "2026-12-18" : "2027-05-07";
    } else if (date) {
      from = to = date;
    }

    let shown = 0;
    cards.forEach((card) => {
      const match =
        card.dataset.end >= from && card.dataset.start <= to &&
        (!category || card.dataset.category === category) &&
        card.textContent.toLowerCase().includes(words);
      card.hidden = !match;
      if (match) shown++;
    });
    $("#no-events").hidden = shown > 0;
  }

  $("#event-search").addEventListener("submit", (e) => { e.preventDefault(); filter(); });
  $("#q").addEventListener("input", filter);
  $("#category").addEventListener("change", filter);
  $("#date").addEventListener("change", () => { range = ""; press(rangeButtons); filter(); });
  rangeButtons.forEach((button) => button.addEventListener("click", () => {
    range = range === button.dataset.range ? "" : button.dataset.range;
    press(rangeButtons, range ? button : null);
    $("#date").value = "";
    filter();
  }));

  // Saved events
  let saved = load("savedEvents", []);
  function showSaved() {
    $("#saved").replaceChildren(...(saved.length ? saved : ["Nothing saved yet."]).map((title) => {
      const li = document.createElement("li");
      li.textContent = title;
      return li;
    }));
    cards.forEach((card) => {
      const on = saved.includes(card.querySelector("h2").textContent);
      const button = card.querySelector(".save");
      button.textContent = on ? "Saved" : "Save";
      button.setAttribute("aria-pressed", on);
    });
  }
  cards.forEach((card) => card.querySelector(".save").addEventListener("click", () => {
    const title = card.querySelector("h2").textContent;
    saved = saved.includes(title) ? saved.filter((t) => t !== title) : [...saved, title];
    store("savedEvents", saved);
    showSaved();
  }));

  showSaved();
  filter();
  loadWeather();
}

// ---------- Weather (Open-Meteo, no API key needed) ----------
function describe(code) {
  if (code === 0) return "Clear";
  if (code <= 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code <= 48) return "Fog";
  if (code <= 57) return "Drizzle";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Rain showers";
  if (code <= 86) return "Snow showers";
  return "Thunderstorms";
}

async function loadWeather() {
  const url = "https://api.open-meteo.com/v1/forecast?latitude=39.73&longitude=-90.23" +
    "&current=temperature_2m,weather_code&temperature_unit=fahrenheit";
  try {
    const { current } = await (await fetch(url)).json();
    $("#temp").textContent = Math.round(current.temperature_2m) + "\u00B0F";
    $("#weather-note").textContent = describe(current.weather_code) + " in Jacksonville, IL";
  } catch {
    $("#weather-note").textContent = "Weather unavailable right now";
  }
}

// ---------- Dining ----------
if ($("#location-name")) {
  const locations = $$(".location");
  const meals = $$("[data-meal]");

  function select(location) {
    press(locations, location);
    $("#location-name").textContent = location.dataset.name;
    $("#hours").replaceChildren(...location.dataset.hours.split("|").map((line) => {
      const li = document.createElement("li");
      li.textContent = line;
      return li;
    }));
  }

  locations.forEach((l) => l.addEventListener("click", () => select(l)));
  meals.forEach((button) => button.addEventListener("click", () => {
    const off = button.getAttribute("aria-pressed") === "true";
    press(meals, off ? null : button);
    locations.forEach((l) => {
      l.hidden = !off && !l.dataset.meals.includes(button.dataset.meal);
    });
    const current = locations.find((l) => l.getAttribute("aria-pressed") === "true");
    if (!current || current.hidden) select(locations.find((l) => !l.hidden));
  }));

  select(locations[0]);
}

// ---------- Map ----------
if ($("#map")) {
  const buttons = $$("#places button");

  function show(button) {
    press(buttons, button);
    const query = button.textContent + ", Illinois College, Jacksonville IL";
    $("#map").src = "https://maps.google.com/maps?z=18&output=embed&q=" + encodeURIComponent(query);
  }

  function filter() {
    const words = $("#q").value.trim().toLowerCase();
    buttons.forEach((b) => {
      b.parentElement.hidden = !b.textContent.toLowerCase().includes(words);
    });
    $("#no-places").hidden = buttons.some((b) => !b.parentElement.hidden);
  }

  buttons.forEach((b) => b.addEventListener("click", () => show(b)));
  $("#q").addEventListener("input", filter);
  $("#map-search").addEventListener("submit", (e) => {
    e.preventDefault();
    filter();
    const first = buttons.find((b) => !b.parentElement.hidden);
    if ($("#q").value.trim() && first) show(first);
  });
}