/* Weather from Open-Meteo (open-meteo.com, CC BY 4.0). No account or key is needed. */
var CLOUD = "M7 18a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17.2 9.2 4.4 4.4 0 0 1 17 18z";
var CLOUD_HIGH = "M7 15a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17.2 6.2 4.4 4.4 0 0 1 17 15z";
var SUN = '<circle cx="12" cy="12" r="4.6" fill="#F5C542"/><path stroke="#F5C542" stroke-width="1.6" stroke-linecap="round" d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7"/>';
function svg(inner) { return '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' + inner + "</svg>"; }
var ICONS = {
  sun: svg(SUN),
  partly: svg('<g transform="translate(-3.5 -3.5) scale(.8)">' + SUN + '</g><path fill="#C5CCD8" d="' + CLOUD + '"/>'),
  cloud: svg('<path fill="#C5CCD8" d="' + CLOUD + '"/>'),
  fog: svg('<path fill="#B4BDCB" d="' + CLOUD_HIGH + '"/><path stroke="#C5CCD8" stroke-width="1.6" stroke-linecap="round" d="M5 18.5h14M7 21.5h10"/>'),
  rain: svg('<path fill="#B4BDCB" d="' + CLOUD_HIGH + '"/><path stroke="#8CCBFF" stroke-width="1.9" stroke-linecap="round" d="M8.2 17.8 7 21.2M12.2 17.8 11 21.2M16.2 17.8 15 21.2"/>'),
  snow: svg('<path fill="#C5CCD8" d="' + CLOUD_HIGH + '"/><g fill="#fff"><circle cx="8" cy="18.6" r="1.1"/><circle cx="12" cy="18.6" r="1.1"/><circle cx="16" cy="18.6" r="1.1"/><circle cx="10" cy="21.6" r="1.1"/><circle cx="14" cy="21.6" r="1.1"/></g>'),
  storm: svg('<path fill="#6B7585" d="' + CLOUD_HIGH + '"/><path fill="#F5C542" d="M12.6 14.2 9 19h2.6l-1 3.6 4-5.2h-2.7z"/>'),
  moon: svg('<path fill="#E8ECF5" d="M16.4 15.6A7.4 7.4 0 0 1 8.4 4.2a8.4 8.4 0 1 0 10.2 12.6 7.4 7.4 0 0 1-2.2-1.2z"/>')
};
function describe(code) {
  if (code === 0) return ["Sunny", "sun"];
  if (code === 1) return ["Mostly sunny", "sun"];
  if (code === 2) return ["Partly cloudy", "partly"];
  if (code === 3) return ["Cloudy", "cloud"];
  if (code === 45 || code === 48) return ["Fog", "fog"];
  if (code >= 51 && code <= 57) return ["Drizzle", "rain"];
  if (code >= 61 && code <= 67) return ["Rain", "rain"];
  if (code >= 71 && code <= 77) return ["Snow", "snow"];
  if (code >= 80 && code <= 82) return ["Showers", "rain"];
  if (code === 85 || code === 86) return ["Snow showers", "snow"];
  if (code >= 95) return ["Thunderstorm", "storm"];
  return ["", "cloud"];
}
var weather = { now: null, days: [], at: 0 };
function isNight() {
  var n = Date.now();
  return sky.sunrise ? n < sky.sunrise || n >= sky.sunset : new Date().getHours() < 7 || new Date().getHours() > 18;
}
function deg(v) { return Math.round(v) + "\u00b0"; }
function daysShown() {               // as many as the box has room for
  var b = document.body, tall = $("stage").className.indexOf("tall") >= 0, room = S.boxes === "full" || !b.classList.contains("whole") || tall, n = S.top === "w" && room ? (tall ? 6 : 10) : S.boxes === "full" && b.classList.contains("whole") && !tall ? 5 : 4;
  $("days").style.gridTemplateColumns = "repeat(" + n + ",1fr)"; return n;
}
function paintWeather() {
  $("place").textContent = S.place ? "Weather \u00b7 " + S.place : "Weather";
  var w = weather.now;
  if (!w) return;
  var d = describe(w.weather_code), text = d[0], icon = d[1];
  if (isNight() && icon === "sun") { text = text === "Sunny" ? "Clear" : "Mostly clear"; icon = "moon"; }
  $("temp").textContent = deg(w.temperature_2m);
  $("wxIcon").innerHTML = ICONS[icon];
  $("cond").textContent = text + ", feels like " + deg(w.apparent_temperature);
  $("days").innerHTML = weather.days.slice(1, 1 + daysShown()).map(function (x) {
    return '<div class="day"><b>' + DAYS[x.day].slice(0, 3) + "</b><i>" + deg(x.max) + "</i><span>" + describe(x.code)[0] + "</span></div>";
  }).join("");
}
function loadWeather() {
  if (S.lat === null) { $("cond").textContent = "Choose your town in Settings"; return; }
  getJson("https://api.open-meteo.com/v1/forecast?latitude=" + S.lat + "&longitude=" + S.lon +
    "&current=temperature_2m,apparent_temperature,weather_code,cloud_cover" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset" +
    "&wind_speed_unit=" + (S.mph ? "mph" : "kmh") + "&temperature_unit=" + (S.fahrenheit ? "fahrenheit" : "celsius") +
    "&timeformat=unixtime&timezone=auto&forecast_days=14", function (w) {
    if (!w || !w.current || !w.daily) { if (!weather.at) $("cond").textContent = "Weather unavailable, trying again soon"; return; }
    var d = w.daily, off = w.utc_offset_seconds || 0;
    weather.at = Date.now(); weather.now = w.current;
    weather.days = d.time.map(function (t, i) {
      var day = new Date((t + off) * 1000);
      return { day: day.getUTCDay(), date: day.getUTCDate(), month: MONTHS[day.getUTCMonth()].slice(0, 3), code: d.weather_code[i], max: d.temperature_2m_max[i], min: d.temperature_2m_min[i],
        rain: d.precipitation_probability_max[i], wind: d.wind_speed_10m_max[i] };
    });
    var code = w.current.weather_code;
    sky.kind = describe(code)[1]; sky.light = code >= 51 && code <= 57; sky.cover = w.current.cloud_cover;
    sky.sunrise = d.sunrise[0] * 1000; sky.sunset = d.sunset[0] * 1000; sky.nextSunrise = d.sunrise[1] * 1000;
    paintWeather();
  });
}
