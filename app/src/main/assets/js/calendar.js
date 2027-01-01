/* Calendars, read from ordinary iCal (.ics) links: Google, Outlook, iCloud and most others can give one. Read only. */
var WEEKDAY = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
var calData = [], calState = [], holidays = [];

/* A time written for another time zone, turned into the right moment here. */
function zoned(y, mo, d, h, mi, s, zone) {
  var local = new Date(y, mo, d, h, mi, s);
  if (!zone) return local;
  try {
    var want = Date.UTC(y, mo, d, h, mi, s), at = want;
    var f = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" });
    for (var i = 0; i < 2; i++) {        // twice, so a clock change in between comes out right
      var p = {}; f.formatToParts(new Date(at)).forEach(function (x) { p[x.type] = +x.value; });
      at += want - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    }
    return new Date(at);
  } catch (e) { return local; }          // a zone name this device doesn't know: treat it as local time
}
function parseIcsDate(value, zone) {
  var m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(String(value).trim());
  if (!m) return null;
  if (!m[4]) return { date: new Date(+m[1], +m[2] - 1, +m[3]), allDay: true };
  return { date: zoned(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0), m[7] ? "UTC" : zone), allDay: false };
}
function parseIcs(text) {
  var lines = text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "").split("\n"), out = [], cur = null, inner = 0, i, d;
  for (i = 0; i < lines.length; i++) {
    var line = lines[i];
    if (line === "BEGIN:VEVENT") { cur = { ex: {} }; inner = 0; continue; }
    if (!cur) continue;
    if (line === "END:VEVENT") {
      if (cur.start && cur.title && !cur.cancelled) {
        if (!cur.end || cur.end <= cur.start) cur.end = cur.allDay ? addDays(cur.start, 1) : cur.start;
        out.push(cur);
      }
      cur = null; continue;
    }
    if (/^BEGIN:/.test(line)) { inner++; continue; }        // an alarm inside the event has its own lines
    if (/^END:/.test(line)) { inner--; continue; }
    if (inner) continue;
    var c = line.search(/:(?=(?:[^"]*"[^"]*")*[^"]*$)/);     // the first colon that isn't inside quotes
    if (c < 0) continue;
    var name = line.slice(0, c).split(";")[0], val = line.slice(c + 1), z = /;TZID="?([^":;]+)/.exec(line.slice(0, c)), zone = z ? z[1] : "";
    if (name === "SUMMARY") cur.title = val.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1");
    else if (name === "DTSTART") { d = parseIcsDate(val, zone); if (d) { cur.start = d.date; cur.allDay = d.allDay; } }
    else if (name === "DTEND") { d = parseIcsDate(val, zone); if (d) cur.end = d.date; }
    else if (name === "UID") cur.uid = val;
    else if (name === "STATUS") cur.cancelled = /CANCELLED/i.test(val);
    else if (name === "RECURRENCE-ID") { d = parseIcsDate(val, zone); if (d) cur.overrides = d.date.getTime(); }
    else if (name === "EXDATE") val.split(",").forEach(function (x) { d = parseIcsDate(x, zone); if (d) cur.ex[d.date.getTime()] = true; });
    else if (name === "RRULE") { cur.rrule = {}; val.split(";").forEach(function (x) { var p = x.split("="); cur.rrule[p[0]] = p[1]; }); }
  }
  // a changed or cancelled single date replaces the original one in its series
  var series = {};
  out.forEach(function (e) { if (e.rrule && e.uid) series[e.uid] = e; });
  out.forEach(function (e) { if (e.overrides && series[e.uid]) series[e.uid].ex[e.overrides] = true; });
  return out;
}
/* Every time one event happens between two dates. */
function expand(ev, from, to) {
  var out = [], dur = ev.end - ev.start, s = ev.start;
  function inst(d) {
    var end = ev.allDay ? addDays(d, Math.round(dur / 86400000)) : new Date(d.getTime() + dur);   // whole days, even when the clocks change
    return { title: ev.title, start: d, end: end, allDay: ev.allDay, cal: ev.cal, holiday: ev.holiday };
  }
  if (!ev.rrule) {
    if ((ev.end > from || (!dur && s >= from)) && s < to) out.push(inst(s));
    return out;
  }
  var r = ev.rrule, freq = r.FREQ, every = Math.max(1, parseInt(r.INTERVAL || "1", 10)), count = r.COUNT ? +r.COUNT : Infinity, until = null, made = 0, guard = 0;
  if (r.UNTIL) { var u = parseIcsDate(r.UNTIL); if (u) until = u.allDay ? addDays(u.date, 1) : u.date; }
  function emit(d) {
    if ((until && d > until) || ++made > count || d >= to) return false;
    if (d.getTime() + Math.max(dur, 1) > from.getTime() && !ev.ex[d.getTime()]) out.push(inst(d));
    return true;
  }
  if (freq === "WEEKLY") {
    var days = (r.BYDAY || "").split(",").map(function (n) { return WEEKDAY[n.replace(/[^A-Z]/g, "")]; }).filter(function (n) { return n !== undefined; }).map(function (n) { return (n + 6) % 7; });
    if (!days.length) days = [(s.getDay() + 6) % 7];
    days.sort();
    var monday = addDays(s, -((s.getDay() + 6) % 7));
    for (var w = 0; guard++ < 4000; w += every) for (var j = 0; j < days.length; j++) {
      var d = addDays(monday, w * 7 + days[j]);
      if (d >= s && !emit(d)) return out;
    }
    return out;
  }
  var y = s.getFullYear(), mo = s.getMonth(), da = s.getDate(), h = s.getHours(), mi = s.getMinutes();
  for (var k = 0; guard++ < 4000; k += every) {
    var dd;
    if (freq === "DAILY") dd = new Date(y, mo, da + k, h, mi);
    else if (freq === "MONTHLY" && /^[+-]?\d[A-Z]{2}$/.test(r.BYDAY || "")) {   // "the second Tuesday"
      var nth = parseInt(r.BYDAY, 10), wd = WEEKDAY[r.BYDAY.slice(-2)], first = new Date(y, mo + k, 1), last = new Date(y, mo + k + 1, 0);
      var day = nth > 0 ? 1 + (wd - first.getDay() + 7) % 7 + (nth - 1) * 7 : last.getDate() - (last.getDay() - wd + 7) % 7 + (nth + 1) * 7;
      if (day < 1 || day > last.getDate()) continue;
      dd = new Date(y, mo + k, day, h, mi);
      if (dd < s) continue;
    }
    else if (freq === "MONTHLY") { dd = new Date(y, mo + k, da, h, mi); if (dd.getDate() !== da) continue; }   // no 31st this month
    else if (freq === "YEARLY") { dd = new Date(y + k, mo, da, h, mi); if (dd.getDate() !== da) continue; }
    else return out.length ? out : expandOnce();
    if (!emit(dd)) return out;
  }
  return out;
  function expandOnce() { return s < to && ev.end > from ? [inst(s)] : []; }
}
function occurrences(from, to) {
  var all = [];
  calData.concat([holidays]).forEach(function (list) { (list || []).forEach(function (e) { all = all.concat(expand(e, from, to)); }); });
  return all.sort(function (a, b) { return (a.start - b.start) || (a.allDay ? -1 : 1); });
}
function calOf(o) { return o.holiday ? { name: "Holiday", colour: "#B9A6FF" } : S.calendars[o.cal] || { name: "", colour: "#8A93A1" }; }
function relative(o, now) {
  var days = Math.round((startOfDay(o.start) - startOfDay(now)) / 86400000);
  if (days === 1) return "Tomorrow";
  if (days > 1) return "In " + days + " days";
  if (o.allDay) return "All day";
  var m = Math.round((o.start - now) / 60000), h = Math.floor(m / 60);
  if (m <= 0) return "Now";
  return "In " + (h ? h + (h === 1 ? " hour " : " hours ") : "") + (m % 60 ? m % 60 + (m % 60 === 1 ? " minute" : " minutes") : "");
}
function dayMonth(d) { var m = MONTHS[d.getMonth()].slice(0, 3); return S.country === "US" ? m + " " + d.getDate() : d.getDate() + " " + m; }
function renderUpcoming() {
  var now = new Date(), today = startOfDay(now), tomorrow = addDays(today, 1), h = now.getHours(), fest = festiveNow();
  $("greeting").textContent = fest ? fest.greet : (h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening") + (S.name ? ", " + S.name : "");
  var list = occurrences(today, addDays(today, 120)).filter(function (o) { return o.allDay ? o.end > today : o.end > now || o.start >= new Date(now - 1800000); });
  $("events").innerHTML = list.slice(0, 5).map(function (o) {
    var isToday = o.start < tomorrow, c = calOf(o);
    return '<div class="event' + (isToday ? " today" : "") + '"><div class="when' + (S.h24 ? "" : " h12") + '">' + (isToday ? "Today" : o.start - today > 13 * 86400000 ? dayMonth(o.start) : DAYS[o.start.getDay()].slice(0, 3) + " " + o.start.getDate()) +
      (o.allDay ? "" : " " + clockText(o.start)) + '</div><div class="what">' + esc(o.title) + "<small>" + relative(o, now) +
      '</small></div><span class="tag" style="background:' + esc(c.colour) + '">' + esc(c.name) + "</span></div>";
  }).join("");
  trimEvents();
  var bad = S.calendars.filter(function (c, i) { return calState[i] === "bad"; }).map(function (c) { return c.name; });
  $("calNote").textContent = bad.length ? "Couldn't read " + bad.join(" and ") + ". Check the link in Settings." :
    !S.calendars.length ? "Add your calendar in Settings to see what's coming up." : list.length ? "" : "Nothing coming up.";
  if ($("month").classList.contains("open")) renderMonth();
}
function trimEvents() {      // only whole events: none cut in half at the bottom of the box
  var box = $("calendar"), list = $("events");
  while (list.lastChild && box.clientHeight && box.scrollHeight > box.clientHeight) list.removeChild(list.lastChild);
}
function loadCalendars() {
  calData.length = S.calendars.length;
  S.calendars.forEach(function (c, i) {
    httpGet(c.url.replace(/^webcals?:/i, "https:"), function (t) {
      if (S.calendars[i] !== c) return;             // changed while it was loading
      if (!t || t.indexOf("BEGIN:VCALENDAR") < 0) { if (!calData[i]) calState[i] = "bad"; renderUpcoming(); return; }
      calState[i] = "ok";
      calData[i] = parseIcs(t); calData[i].forEach(function (e) { e.cal = i; });
      renderUpcoming();
    });
  });
  loadHolidays();
}
/* Public holidays: GOV.UK for the UK, where each nation has its own, and Nager.Date for everywhere else. */
function holiday(title, iso) {
  var p = iso.split("-"), d = new Date(+p[0], +p[1] - 1, +p[2]);
  return { title: title, start: d, end: addDays(d, 1), allDay: true, ex: {}, holiday: true };
}
function loadHolidays() {
  if (!S.country) return;
  if (S.country === "GB") {
    getJson("https://www.gov.uk/bank-holidays.json", function (j) {
      var part = S.region === "Scotland" ? "scotland" : S.region === "Northern Ireland" ? "northern-ireland" : "england-and-wales";
      if (j && j[part]) { holidays = j[part].events.map(function (e) { return holiday(e.title, e.date); }); renderUpcoming(); }
    });
    return;
  }
  var y = new Date().getFullYear(), got = [];
  [y, y + 1].forEach(function (year) {
    getJson("https://nagerholidays.com/api/v4/Holidays/" + S.country + "/" + year, function (j) {
      if (!Array.isArray(j)) return;
      got = got.concat(j.filter(function (e) { return e.nationalHoliday && /^\d{4}-\d\d-\d\d$/.test(e.date); }).map(function (e) { return holiday(e.name, e.date); }));
      holidays = got; renderUpcoming();
    });
  });
}
/* ---- month view ---- */
var month = { shift: 0, day: null };
function openMonth() { month.shift = 0; month.day = startOfDay(new Date()); openScreen("month"); renderMonth(); }
function renderMonth() {
  var now = new Date(), first = new Date(now.getFullYear(), now.getMonth() + month.shift, 1), lead = (first.getDay() + (S.sunday ? 0 : 6)) % 7;
  var start = addDays(first, -lead), list = occurrences(start, addDays(start, 42)), html = "";
  function on(d) { var e = addDays(d, 1); return list.filter(function (o) { return o.start < e && (o.end > d || +o.start >= +d); }); }
  $("mTitle").textContent = MONTHS[first.getMonth()] + " " + first.getFullYear();
  for (var i = 0; i < 7; i++) html += "<b>" + DAYS[(i + (S.sunday ? 0 : 1)) % 7].slice(0, 3) + "</b>";
  for (i = 0; i < 42; i++) {
    var d = addDays(start, i), its = on(d);
    html += '<button data-day="' + i + '" class="' + (d.getMonth() !== first.getMonth() ? "dim " : "") + (+d === +startOfDay(now) ? "now " : "") + (+d === +month.day ? "sel" : "") + '"><i>' + d.getDate() + "</i>" +
      its.slice(0, 3).map(function (o) { return '<span style="border-color:' + esc(calOf(o).colour) + '">' + esc(o.title) + "</span>"; }).join("") + (its.length > 3 ? "<em>+" + (its.length - 3) + " more</em>" : "") + "</button>";
  }
  $("mGrid").innerHTML = html;
  $("mGrid").onclick = function (e) { var b = e.target.closest("[data-day]"); if (b) { month.day = addDays(start, +b.getAttribute("data-day")); renderMonth(); } };
  var sel = occurrences(month.day, addDays(month.day, 1));
  $("mDay").innerHTML = '<div class="dn">' + month.day.getDate() + "</div><h3>" + esc(dateText(month.day)) + "</h3>" + (sel.map(function (o) {
    return '<p style="border-color:' + esc(calOf(o).colour) + '"><b>' + (o.allDay ? "All day" : clockText(o.start)) + "</b> " + esc(o.title) + "</p>";
  }).join("") || "<p>Nothing on this day.</p>");
}
