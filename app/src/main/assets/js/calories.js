/* The Calorie counter: a diary for each person, their targets and their weight. Estimates for adults, not medical advice, so it
   won't set a target below the usual safe minimum, or plan weight loss for anyone under 18 or already light for their height. */
var CL = {
  s: null, log: null, meals: null, wt: null, foods: fdLoad("clFoods", []),
  people: fdLoad("clPeople", [{ id: "me", n: S.name || "Me", c: "#60A5FA", sex: "" }]),
  who: fdLoad("clWho", "me"), rmArm: 0,
  day: null, tab: "today", pop: null
};
/* each person has their own diary, weights, targets and meals; "My foods" is shared by the house */
var CL_COLOURS = ["#60A5FA", "#F472B6", "#4ADE80", "#FBBF24", "#A78BFA", "#FB923C", "#2DD4BF", "#F87171"];
function clPK(k) { return k + "." + CL.who; }
function clPerson(id) { for (var i = 0; i < CL.people.length; i++) if (CL.people[i].id === (id || CL.who)) return CL.people[i]; return CL.people[0]; }
function clLoadPerson() {
  if (!clPerson(CL.who) || clPerson(CL.who).id !== CL.who) CL.who = CL.people[0].id;
  var pp = clPerson();
  CL.s = fdLoad(clPK("clSettings"), { target: pp.sex === "f" ? 2000 : pp.sex === "m" ? 2500 : 2000, goalKg: 0, units: S.country === "GB" ? "st" : S.country === "US" ? "lb" : "kg", sex: pp.sex || "", age: "", cm: "", act: 1.375 });
  CL.log = fdLoad(clPK("clLog"), {}); CL.meals = fdLoad(clPK("clMeals"), []); CL.wt = fdLoad(clPK("clWeight"), []);
}
clLoadPerson();
function clSwitch(id) { clPopClose(); CL.who = id; fdStore("clWho", id); clLoadPerson(); CL.day = clKey(new Date()); CL.rmArm = 0; clRender(); toast(clPerson().n + "’s calories"); }
function clWhoBar() {
  var h = "";
  CL.people.forEach(function (pp) {
    var on = pp.id === CL.who;
    h += '<button type="button" class="clWho' + (on ? " on" : "") + '" data-who="' + pp.id + '" style="--pc:' + pp.c + '"><i>' + esc(pp.n.charAt(0).toUpperCase()) + "</i>" + esc(pp.n) + "</button>";
  });
  $("clWhoBar").innerHTML = h + '<button type="button" class="clWho add" data-who="+"><i>+</i>Add person</button>';
}
$("clWhoBar").addEventListener("click", function (ev) {
  var b = ev.target.closest("[data-who]"); if (!b) return;
  var id = b.getAttribute("data-who");
  if (id === "+") { clAddOpen(null, "person"); return; }
  if (id !== CL.who) clSwitch(id);
});
var CL_MEALS = [["breakfast", "Breakfast"], ["lunch", "Lunch"], ["dinner", "Dinner"], ["snacks", "Snacks and drinks"]];
// everyday foods, roughly, per usual portion (u) - quick to add without the internet
var CL_COMMON = [
  ["Apple", "medium", 80], ["Banana", "medium", 105], ["Orange", "medium", 60], ["Pear", "medium", 100], ["Satsuma", "1", 35],
  ["Grapes", "handful (80g)", 55], ["Strawberries", "handful (80g)", 26], ["Blueberries", "handful (80g)", 45], ["Avocado", "half", 130],
  ["Egg, boiled or poached", "1 large", 80], ["Egg, fried", "1 large", 100], ["Scrambled eggs", "2 eggs", 200],
  ["Bread, white", "slice", 85], ["Bread, wholemeal", "slice", 80], ["Toast with butter", "slice", 125], ["Butter", "thin spread (7g)", 50],
  ["Crumpet", "1", 95], ["Bagel, plain", "1", 250], ["Croissant", "1", 230],
  ["Porridge with semi-skimmed milk", "bowl (40g oats)", 250], ["Cornflakes with milk", "bowl (30g)", 180], ["Weetabix with milk", "2 biscuits", 210],
  ["Muesli with milk", "bowl (50g)", 280], ["Granola", "bowl (45g)", 210], ["Greek yoghurt", "pot (150g)", 140], ["Fruit yoghurt", "pot (120g)", 110],
  ["Milk, semi-skimmed", "glass (200ml)", 95], ["Tea with milk", "mug", 20], ["Coffee with milk", "mug", 25], ["Latte", "medium", 190],
  ["Cappuccino", "medium", 130], ["Orange juice", "glass (200ml)", 90], ["Cola", "can (330ml)", 140], ["Diet cola", "can (330ml)", 1],
  ["Beer or lager", "pint", 215], ["Wine", "medium glass (175ml)", 160], ["Cider", "pint", 215], ["Gin and slimline tonic", "single", 60],
  ["Cheddar cheese", "matchbox piece (30g)", 125], ["Ham", "slice", 30], ["Bacon", "rasher, grilled", 65], ["Sausage, pork", "1, grilled", 120],
  ["Baked beans", "half tin (200g)", 160], ["Chicken breast, cooked", "1 (150g)", 240], ["Salmon fillet", "1 (120g)", 250],
  ["Cod, baked", "fillet (150g)", 150], ["Tuna, tinned in water", "small tin (110g)", 110], ["Steak, sirloin", "8oz (225g) cooked", 450],
  ["Mince, beef, cooked", "portion (125g)", 250], ["Jacket potato", "medium, plain", 220], ["Mashed potato", "portion (180g)", 190],
  ["Roast potatoes", "4 pieces", 280], ["Chips, oven", "portion (150g)", 240], ["Chips, chippy", "portion", 600], ["Rice, cooked", "portion (180g)", 230],
  ["Pasta, cooked", "portion (200g)", 300], ["Spaghetti bolognese", "plate", 600], ["Chicken curry with rice", "plate", 800],
  ["Fish and chips", "takeaway", 900], ["Pizza", "slice (12in)", 280], ["Burger in a bun", "1", 500], ["Sunday roast dinner", "plate", 750],
  ["Full English breakfast", "plate", 850], ["Cheese sandwich", "1", 450], ["Chicken salad sandwich", "1", 350], ["Soup, tinned", "half tin", 100],
  ["Side salad", "bowl", 25], ["Broccoli", "portion (80g)", 27], ["Carrots", "portion (80g)", 30], ["Peas", "portion (80g)", 55],
  ["Crisps", "bag (25g)", 130], ["Chocolate bar", "standard (45g)", 240], ["Biscuit, digestive", "1", 70], ["Biscuit, chocolate digestive", "1", 85],
  ["Cake", "slice", 350], ["Ice cream", "2 scoops", 200], ["Peanut butter", "tablespoon", 95], ["Nuts, mixed", "handful (30g)", 180],
  ["Hummus", "2 tablespoons", 90], ["Cereal bar", "1", 100], ["Sugar", "teaspoon", 16]
].concat(S.country === "US" || S.country === "CA" ? [["Pancake", "1 (4 inch)", 90], ["Oatmeal, made with water", "bowl", 160], ["Peanut butter and jelly sandwich", "1", 380], ["Hot dog in a bun", "1", 300], ["French fries", "medium", 365], ["Mac and cheese", "cup", 380], ["Potato chips", "1 oz bag", 150], ["Ranch dressing", "2 tablespoons", 130], ["Chicken noodle soup", "cup", 75], ["Ground beef, cooked", "3 oz", 215]] : []).map(function (r) { return { n: r[0], u: r[1], ku: r[2], src: "Everyday foods" }; });
function clKey(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function clDate(key) { var p = key.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
function clDayLog(key) { var d = CL.log[key]; if (!d) d = CL.log[key] = { breakfast: [], lunch: [], dinner: [], snacks: [] }; return d; }
function clDayTotal(key) {
  var d = CL.log[key], t = 0; if (!d) return 0;
  for (var m in d) for (var i = 0; i < d[m].length; i++) t += +d[m][i].k || 0;
  return Math.round(t);
}
function clSaveAll() { fdStore(clPK("clLog"), CL.log); }
function clMealNow() { var h = new Date().getHours(); return h < 11 ? "breakfast" : h < 15 ? "lunch" : h < 21 ? "dinner" : "snacks"; }
function clFmtW(kg) {
  if (!kg) return "–";
  if (CL.s.units === "st") { var lb = kg * 2.20462, st = Math.floor(lb / 14); return st + "st " + (Math.round((lb - st * 14) * 10) / 10) + "lb"; }
  if (CL.s.units === "lb") return (Math.round(kg * 22.0462) / 10) + "lb";
  return (Math.round(kg * 10) / 10) + "kg";
}
function clFmtDiff(kg) {
  var sign = kg > 0 ? "+" : kg < 0 ? "−" : "";
  kg = Math.abs(kg);
  if (CL.s.units !== "kg") return sign + (Math.round(kg * 2.20462 * 10) / 10) + "lb";
  return sign + (Math.round(kg * 10) / 10) + "kg";
}
function openCalories() {
  fdShow("calories"); $("clBack").style.display = extras.recipes ? "" : "none";
  if (!CL.day) CL.day = clKey(new Date());
  clRender();
}
$("clTabs").addEventListener("click", function (ev) {
  var b = ev.target.closest("[data-tab]"); if (!b) return;
  CL.tab = b.getAttribute("data-tab");
  clRender();
});
function clRender() {
  clWhoBar();
  var tabs = $("clTabs").querySelectorAll("[data-tab]");
  for (var i = 0; i < tabs.length; i++) tabs[i].className = "pill" + (tabs[i].getAttribute("data-tab") === CL.tab ? " on" : "");
  if (CL.tab === "weight") clRenderWeight(); else if (CL.tab === "settings") clRenderSettings(); else clRenderToday();
}
/* the diary over a day, a week, a month or a year */
CL.range = "day"; CL.wRange = "month";
var CL_RANGES = [["day", "Day"], ["week", "Week"], ["month", "Month"], ["year", "Year"]];
function clRangeBar() {
  return '<div class="clSeg" id="clRange">' + CL_RANGES.map(function (r) { return '<button type="button" data-range="' + r[0] + '"' + (CL.range === r[0] ? ' class="on"' : "") + ">" + r[1] + "</button>"; }).join("") + "</div>";
}
function clPeriod(d) {   // first and last day of the period that holds date d
  var a, b;
  if (CL.range === "week") { var wd = (d.getDay() + 6) % 7; a = new Date(d.getFullYear(), d.getMonth(), d.getDate() - wd); b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 6); }
  else if (CL.range === "month") { a = new Date(d.getFullYear(), d.getMonth(), 1); b = new Date(d.getFullYear(), d.getMonth() + 1, 0); }
  else if (CL.range === "year") { a = new Date(d.getFullYear(), 0, 1); b = new Date(d.getFullYear(), 11, 31); }
  else { a = new Date(d.getFullYear(), d.getMonth(), d.getDate()); b = a; }
  return [a, b];
}
function clMove(by) {
  var d = clDate(CL.day);
  if (CL.range === "week") d.setDate(d.getDate() + 7 * by);
  else if (CL.range === "month") d = new Date(d.getFullYear(), d.getMonth() + by, 1);
  else if (CL.range === "year") d = new Date(d.getFullYear() + by, 0, 1);
  else d.setDate(d.getDate() + by);
  var now = new Date();
  if (clPeriod(d)[0] > now) return;
  if (d > now) d = now;
  CL.day = clKey(d); clRender();
}
function clRenderToday() {
  if (CL.range !== "day") { clRenderPeriod(); return; }
  var key = CL.day, today = clKey(new Date()), d = clDate(key), eaten = clDayTotal(key), tgt = +CL.s.target || 2000, left = tgt - eaten;
  var label = key === today ? "Today" : key === clKey(new Date(Date.now() - 864e5)) ? "Yesterday" : DAYS[d.getDay()].slice(0, 3) + " " + d.getDate() + " " + MONTHS[d.getMonth()].slice(0, 3);
  var pct = Math.min(1, eaten / tgt), col = eaten > tgt ? "#F43F5E" : "#4ADE80";
  var h = '<div class="clNavRow">' + clRangeBar() + '<div id="clDay"><button type="button" data-day="-1">‹</button><b>' + label + "</b>" +
    '<button type="button" data-day="1"' + (key >= today ? ' style="visibility:hidden"' : "") + ">›</button></div></div>";
  h += '<div id="clTop"><div class="fdPanel" id="clRing"><div class="ring" style="background:conic-gradient(' + col + " " + (pct * 360) + "deg,#3A2E46 0)\"><div><b>" + Math.abs(left) + "</b><small>" + (left >= 0 ? "left" : "over") + "</small></div></div>" +
    '<div class="nums">Eaten <b>' + eaten + "</b><br>Target <b>" + tgt + "</b><br>kcal</div></div>";
  // the last seven days against the target
  var bars = "", max = tgt * 1.3;
  for (var k = 6; k >= 0; k--) { var dk = clKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - k)); max = Math.max(max, clDayTotal(dk)); }
  for (var j = 6; j >= 0; j--) {
    var day = new Date(d.getFullYear(), d.getMonth(), d.getDate() - j), dk2 = clKey(day), tot = clDayTotal(dk2);
    bars += '<div class="bar' + (j === 0 ? " today" : "") + '"><span>' + (tot || "") + '</span><i class="' + (tot > tgt ? "over" : "") + '" style="height:' + Math.round(tot / max * 100) + 'px"></i>' + DAYS[day.getDay()].slice(0, 3) + "</div>";
  }
  h += '<div class="fdPanel"><div id="clWeek">' + bars + '<div class="line" style="bottom:' + (Math.round(tgt / max * 100) + 26) + 'px"></div></div></div></div>';
  h += '<div id="clMeals">';
  var log = CL.log[key] || {};
  for (var m = 0; m < CL_MEALS.length; m++) {
    var id = CL_MEALS[m][0], list = log[id] || [], sum = 0, rows = "";
    for (var r = 0; r < list.length; r++) {
      sum += +list[r].k || 0;
      rows += '<div class="clRow"><span>' + esc(list[r].n) + (list[r].q ? "<small>" + esc(list[r].q) + "</small>" : "") + "</span><b>" + Math.round(list[r].k) + '</b><button type="button" class="clX" data-del="' + id + ":" + r + '" aria-label="Remove">×</button></div>';
    }
    h += '<div class="fdPanel clMeal"><h4><span>' + CL_MEALS[m][1] + "</span><em>" + (sum ? Math.round(sum) + " kcal" : "") + '</em><button type="button" class="fdBtn sm" data-add="' + id + '">+ Add</button></h4>' +
      (rows || '<div class="none">Nothing yet</div>') +
      (list.length ? '<div class="foot"><button type="button" class="fdBtn sm alt" data-savemeal="' + id + '">Save as a meal</button></div>' : "") + "</div>";
  }
  h += "</div>";
  $("clBody").innerHTML = h;
}
$("clBody").addEventListener("click", function (ev) {
  var t = ev.target.closest("button"); if (!t) return;
  if (t.hasAttribute("data-day")) clMove(+t.getAttribute("data-day"));
  else if (t.hasAttribute("data-range")) { CL.range = t.getAttribute("data-range"); clRender(); }
  else if (t.hasAttribute("data-go")) { var g = t.getAttribute("data-go").split("|"); CL.range = g[0]; CL.day = g[1]; clRender(); }
  else if (t.hasAttribute("data-wr")) { CL.wRange = t.getAttribute("data-wr"); clRender(); }
  else if (t.hasAttribute("data-add")) clAddOpen(t.getAttribute("data-add"), "search");
  else if (t.hasAttribute("data-del")) {
    var p = t.getAttribute("data-del").split(":"), list = clDayLog(CL.day)[p[0]];
    list.splice(+p[1], 1); clSaveAll(); clRender();
  } else if (t.hasAttribute("data-savemeal")) clAddOpen(t.getAttribute("data-savemeal"), "name");
  else if (t.hasAttribute("data-wdel")) { CL.wt.splice(+t.getAttribute("data-wdel"), 1); fdStore(clPK("clWeight"), CL.wt); clRender(); }
  else if (t.id === "clWtSave") clWeightSave();
  else if (t.hasAttribute("data-pcol")) { clPerson().c = t.getAttribute("data-pcol"); fdStore("clPeople", CL.people); clRender(); }
  else if (t.id === "clRemove") {
    if (!CL.rmArm) { CL.rmArm = 1; clRender(); setTimeout(function () { if (CL.rmArm) { CL.rmArm = 0; if (CL.tab === "settings" && fdOpenScreen() === "calories") clRender(); } }, 5000); return; }
    var gone = clPerson();
    ["clLog", "clWeight", "clSettings", "clMeals"].forEach(function (k) { try { localStorage.removeItem(k + "." + gone.id); } catch (e) {} });
    CL.people = CL.people.filter(function (x) { return x.id !== gone.id; });
    fdStore("clPeople", CL.people); toast(gone.n + " removed"); CL.tab = "today"; clSwitch(CL.people[0].id);
  }
  else if (t.hasAttribute("data-units")) { CL.s.units = t.getAttribute("data-units"); fdStore(clPK("clSettings"), CL.s); clRender(); }
  else if (t.hasAttribute("data-sex")) { CL.s.sex = t.getAttribute("data-sex"); CL.s.target = Math.max(CL.s.target, clFloor()); fdStore(clPK("clSettings"), CL.s); clRender(); }
  else if (t.hasAttribute("data-act")) { CL.s.act = +t.getAttribute("data-act"); fdStore(clPK("clSettings"), CL.s); clRender(); }
  else if (t.hasAttribute("data-plan")) {
    var tdee = clTdee(); if (!tdee) { toast("Fill in sex, age, height and a weight first"); return; }
    var by = +t.getAttribute("data-plan"), now = CL.wt[CL.wt.length - 1].kg;
    if (CL.s.age < 18) { toast("These plans are only for adults"); return; }
    if (by < 0 && clBmi(now) < 20) { toast("You're already light for your height, so this won't plan weight loss. A doctor or dietitian can help."); return; }
    var floor = clFloor();
    CL.s.target = Math.max(floor, Math.round((tdee + +t.getAttribute("data-plan")) / 10) * 10);
    fdStore(clPK("clSettings"), CL.s); clRender(); toast("Daily target set to " + CL.s.target + " kcal");
  }
});
$("clBody").addEventListener("change", function (ev) {
  var t = ev.target, f = t.getAttribute && t.getAttribute("data-set");
  if (t.id === "clRename") { var nn = t.value.trim(); if (nn) { clPerson().n = nn; fdStore("clPeople", CL.people); clWhoBar(); toast("Renamed to " + nn); } return; }
  if (!f) return;
  var v = parseFloat(t.value);
  if (f === "goal") {
    CL.s.goalKg = clReadWeight("clGoalA", "clGoalB") || 0;
    if (CL.s.goalKg && CL.s.cm && clBmi(CL.s.goalKg) < 18.5) { CL.s.goalKg = 0; toast("That's below a healthy weight for your height, so it wasn't saved"); clRender(); }
  } else if (f === "height") { CL.s.cm = $("clCm") ? parseFloat($("clCm").value) || "" : Math.round(((parseFloat($("clFt").value) || 0) * 12 + (parseFloat($("clIn").value) || 0)) * 2.54) || ""; if (CL.s.goalKg && clBmi(CL.s.goalKg) < 18.5) CL.s.goalKg = 0; }
  else if (!isNaN(v)) CL.s[f] = v;
  if (CL.s.target < clFloor()) { CL.s.target = clFloor(); t.value = CL.s.target; fdStore(clPK("clSettings"), CL.s); toast("The lowest this goes is " + clFloor() + " kcal. Less than that needs a doctor's advice."); return; }
  fdStore(clPK("clSettings"), CL.s);
  if (f === "target") toast("Daily target " + CL.s.target + " kcal");
});

function clRenderPeriod() {
  var pr = clPeriod(clDate(CL.day)), a = pr[0], b = pr[1], now = new Date(), tgt = +CL.s.target || 2000;
  var label, bars = [];
  if (CL.range === "week") label = a.getDate() + " " + MONTHS[a.getMonth()].slice(0, 3) + " – " + b.getDate() + " " + MONTHS[b.getMonth()].slice(0, 3) + " " + b.getFullYear();
  else if (CL.range === "month") label = MONTHS[a.getMonth()] + " " + a.getFullYear();
  else label = String(a.getFullYear());
  var logged = 0, total = 0, onT = 0, hi = 0, hiDay = null, vals = [];
  if (CL.range === "year") {
    for (var m = 0; m < 12; m++) {
      var days = new Date(a.getFullYear(), m + 1, 0).getDate(), mt = 0, ml = 0;
      for (var dd = 1; dd <= days; dd++) {
        var dk = clKey(new Date(a.getFullYear(), m, dd)), tv = clDayTotal(dk);
        if (tv) { ml++; mt += tv; logged++; total += tv; if (tv <= tgt) onT++; if (tv > hi) { hi = tv; hiDay = dk; } }
      }
      bars.push({ v: ml ? Math.round(mt / ml) : 0, l: MONTHS[m].slice(0, 3), go: "month|" + clKey(new Date(a.getFullYear(), m, 1)), fut: new Date(a.getFullYear(), m, 1) > now, sub: ml ? ml + "d" : "" });
    }
  } else {
    for (var d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) {
      var k = clKey(d), v = clDayTotal(k);
      if (v) { logged++; total += v; if (v <= tgt) onT++; if (v > hi) { hi = v; hiDay = k; } }
      bars.push({ v: v, l: CL.range === "week" ? DAYS[d.getDay()].slice(0, 3) : (d.getDate() === 1 || d.getDate() % 5 === 0 ? String(d.getDate()) : ""), go: "day|" + k, fut: d > now, today: k === clKey(now) });
    }
  }
  var max = tgt * 1.3; bars.forEach(function (x) { max = Math.max(max, x.v); });
  var H = 300, many = bars.length > 12;
  var hb = '<div class="clBig' + (many ? " many" : "") + '">';
  bars.forEach(function (x) {
    hb += '<button type="button" class="b' + (x.today ? " today" : "") + (x.fut ? " fut" : "") + '"' + (x.fut ? " disabled" : ' data-go="' + x.go + '"') + ">" +
      (!many && x.v ? "<span>" + x.v + "</span>" : "") + '<i class="' + (x.v > tgt ? "over" : x.v ? "" : "none") + '" style="height:' + Math.max(3, Math.round(x.v / max * H)) + 'px"></i><em>' + x.l + "</em></button>";
  });
  hb += '<div class="line" style="bottom:' + (Math.round(tgt / max * H) + 34) + 'px"><span>target ' + tgt + "</span></div></div>";
  var avg = logged ? Math.round(total / logged) : 0, hd = hiDay ? clDate(hiDay) : null;
  var h = '<div class="clNavRow">' + clRangeBar() + '<div id="clDay"><button type="button" data-day="-1">‹</button><b>' + label + "</b>" +
    '<button type="button" data-day="1"' + (b >= now ? ' style="visibility:hidden"' : "") + ">›</button></div></div>";
  h += '<div class="fdPanel" style="margin-bottom:16px">' + hb + '<div class="clHint">' + (CL.range === "year" ? "Each bar is the average day that month · tap one to open the month" : "Tap a day to open it") + "</div></div>";
  h += '<div class="clStats">' +
    "<div>Average day<b>" + (avg ? avg + " kcal" : "–") + "</b></div>" +
    "<div>Days logged<b>" + logged + "</b></div>" +
    "<div>On target<b>" + (logged ? onT + " of " + logged : "–") + "</b></div>" +
    "<div>Total<b>" + (total ? total.toLocaleString() : "–") + "</b></div>" +
    "<div>Highest day<b>" + (hi ? hi + (hd ? '<small style="display:block;font-size:13px;color:#AFA0BE;font-weight:400">' + hd.getDate() + " " + MONTHS[hd.getMonth()].slice(0, 3) + "</small>" : "") : "–") + "</b></div></div>";
  if (avg) {
    var diff = avg - tgt;
    h += '<div class="fdPanel clVerdict" style="margin-top:16px">' + (diff <= 0 ? "On average you were <b>" + (-diff) + " kcal under</b> your target" : "On average you were <b>" + diff + " kcal over</b> your target") +
      " on the days you logged" + (CL.range !== "week" ? "" : " this week") + ".</div>";
  }
  $("clBody").innerHTML = h;
}

/* the add panel: search, my foods, my meals, quick add, then how much */
function clAddOpen(meal, mode, pre) {
  CL.pop = { meal: meal, mode: mode, q: "", online: null, pick: null, pre: pre || null };
  $("clPop").style.display = "flex";
  clPopRender();
}
function clPopClose() { clScanStop(); if ($("clPop")) $("clPop").style.display = "none"; CL.pop = null; }
function clMealName(id) { for (var i = 0; i < CL_MEALS.length; i++) if (CL_MEALS[i][0] === id) return CL_MEALS[i][1]; return id; }
function clFoodLine(f, i, where) {
  var per = f.ku != null ? f.ku + " kcal · " + (f.u || "serving") : (f.g100 != null ? f.g100 + " kcal per 100g" : "");
  return '<button type="button" class="clRes" data-pick="' + where + ":" + i + '"><span>' + esc(f.n) +
    "<small>" + esc([f.b, per].filter(Boolean).join(" · ")) + "</small></span>" +
    (where === "mine" ? '<span class="clX" data-forget="' + i + '" role="button" aria-label="Forget">×</span>' : "") + "</button>";
}
function clPopRender() {
  var p = CL.pop; if (!p) return;
  var who = clPerson().n;
  var title = p.mode === "person" ? "Add a person" : p.mode === "name" ? "Save " + who + "’s " + clMealName(p.meal).toLowerCase() + " as a meal" : "Add to " + who + "’s " + clMealName(p.meal).toLowerCase();
  var h = '<div class="ph"><b>' + esc(title) + '</b><button type="button" class="pill" data-pop="close">Done</button></div>';
  if (p.mode !== "name" && p.mode !== "person" && !p.pick) {
    h += '<div id="clPopTabs">' + [["scan", "Scan barcode"], ["search", "Search"], ["mine", "My foods"], ["meals", "My meals"], ["quick", "Quick add"]].map(function (t) {
      return '<button type="button" data-mode="' + t[0] + '"' + (p.mode === t[0] ? ' class="on"' : "") + ">" + t[1] + "</button>";
    }).join("") + "</div>";
  }
  h += '<div id="clPopBody">';
  if (p.pick) h += clAmtHtml(p.pick);
  else if (p.mode === "scan") {
    h += '<div id="clScan"><video id="clScanV" muted playsinline></video><i class="guide"></i><div id="clScanMsg">Starting the camera…</div></div>' +
      '<div class="clScanTip">Hold the barcode up to the camera, about a ruler’s length away, flat and in good light. It reads it on its own.</div>' +
      '<div class="clCode"><input class="fdIn" id="clCodeIn" type="number" inputmode="numeric" placeholder="Or type the number"><button type="button" class="fdBtn" data-pop="code">Look up</button></div>';
  } else if (p.mode === "search") {
    h += '<form class="clLine" id="clFind"><input class="fdIn" id="clQ" type="search" placeholder="Search foods, e.g. banana or Heinz beans" value="' + esc(p.q) + '" enterkeyhint="search"><button type="submit" class="fdBtn">Search</button></form>';
    h += '<div id="clFound">' + clFoundHtml() + "</div>";
  } else if (p.mode === "mine") {
    h += CL.foods.length ? CL.foods.map(function (f, i) { return clFoodLine(f, i, "mine"); }).join("") : '<div class="fdMsg">Foods you save show up here. Tick "Save to my foods" when adding something.</div>';
  } else if (p.mode === "meals") {
    h += CL.meals.length ? CL.meals.map(function (m, i) {
      var tot = m.items.reduce(function (a, x) { return a + (+x.k || 0); }, 0);
      return '<button type="button" class="clRes" data-meal="' + i + '"><span>' + esc(m.n) + "<small>" + esc(m.items.map(function (x) { return x.n; }).join(", ")) + "</small></span><b>" + Math.round(tot) + ' kcal</b><span class="clX" data-forgetmeal="' + i + '" role="button" aria-label="Forget">×</span></button>';
    }).join("") : '<div class="fdMsg">No meals saved yet. Fill in a meal in the diary, then tap "Save as a meal" to add it again in one tap.</div>';
  } else if (p.mode === "quick") {
    var pre = p.pre || {};
    h += '<div class="clLine"><input class="fdIn" id="clQN" placeholder="What was it?" value="' + esc(pre.n || "") + '"></div>' +
      '<div class="clLine"><input class="fdIn" id="clQK" type="number" inputmode="numeric" placeholder="Calories (kcal)" value="' + esc(String(pre.k || "")) + '"></div>' +
      (pre.code ? '<div class="clSub">Barcode ' + esc(pre.code) + " · it will be remembered for next time</div>" : '<label class="clChk"><input type="checkbox" id="clQS"> Save to my foods</label>') +
      '<button type="button" class="fdBtn" data-pop="quick">Add to ' + clMealName(p.meal) + "</button>";
  } else if (p.mode === "person") {
    p.col = p.col || CL_COLOURS[CL.people.length % CL_COLOURS.length];
    h += '<div class="clLine"><input class="fdIn" id="clPN" placeholder="Their name" maxlength="20"></div>' +
      '<div class="clSub">Colour</div><div class="clCols">' + CL_COLOURS.map(function (c) { return '<button type="button" data-col="' + c + '" style="background:' + c + '"' + (c === p.col ? ' class="on"' : "") + "></button>"; }).join("") + "</div>" +
      '<div class="clSub">Sex (for the target helper)</div><div class="clSeg" style="margin-bottom:16px"><button type="button" data-psex="m"' + (p.psex === "m" ? ' class="on"' : "") + '>Male</button><button type="button" data-psex="f"' + (p.psex === "f" ? ' class="on"' : "") + ">Female</button></div>" +
      '<button type="button" class="fdBtn" data-pop="addperson">Add person</button>';
  } else if (p.mode === "name") {
    var items = clDayLog(CL.day)[p.meal];
    h += '<div class="clSub">' + items.length + " item" + (items.length === 1 ? "" : "s") + " · " + Math.round(items.reduce(function (a, x) { return a + (+x.k || 0); }, 0)) + " kcal</div>" +
      '<div class="clLine"><input class="fdIn" id="clMN" placeholder="Name it, e.g. My usual breakfast"></div>' +
      '<button type="button" class="fdBtn" data-pop="savemeal">Save meal</button>';
  }
  h += "</div>";
  $("clPop").innerHTML = h;
  if (p.mode === "quick" && !p.pick && $("clQK") && p.pre) $("clQK").focus();
  if (p.mode === "scan" && !p.pick) clScanStart(); else clScanStop();
}
function clFoundHtml() {
  var p = CL.pop, q = p.q.toLowerCase().trim(), h = "";
  if (!q) return '<div class="clSub">Everyday foods</div>' + CL_COMMON.slice(0, 14).map(function (f, i) { return clFoodLine(f, i, "common"); }).join("");
  var words = q.split(/\s+/);
  function hit(f) { var s = (f.n + " " + (f.b || "")).toLowerCase(); return words.every(function (w) { return s.indexOf(w) >= 0; }); }
  var mine = [], com = [];
  CL.foods.forEach(function (f, i) { if (hit(f)) mine.push(clFoodLine(f, i, "mine")); });
  CL_COMMON.forEach(function (f, i) { if (hit(f)) com.push(clFoodLine(f, i, "common")); });
  if (mine.length) h += '<div class="clSub">My foods</div>' + mine.join("");
  if (com.length) h += '<div class="clSub">Everyday foods</div>' + com.join("");
  if (p.online === "busy") h += '<div class="fdMsg">Searching shops’ products…</div>';
  else if (p.online && p.online.length) h += '<div class="clSub">Products · Open Food Facts</div>' + p.online.map(function (f, i) { return clFoodLine(f, i, "online"); }).join("");
  else if (p.online && !p.online.length) h += '<div class="fdMsg">No products found online · try fewer words, or use Quick add</div>';
  else if (p.online === false) h += '<div class="fdMsg">Could not reach Open Food Facts · try again in a minute</div>';
  else h += '<div class="fdMsg">Tap Search to look up branded products too</div>';
  return h;
}
function clOnline(q) {
  var p = CL.pop; p.online = "busy"; $("clFound").innerHTML = clFoundHtml();
  var url = "https://" + ({ GB: "uk", "": "world" }[S.country] || S.country.toLowerCase()) + ".openfoodfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=24&search_terms=" + encodeURIComponent(q) +
    "&fields=product_name,brands,nutriments,serving_size,serving_quantity,quantity";
  httpGet(url, function (t) {
    if (CL.pop !== p) return;
    var j = null; try { j = JSON.parse(t); } catch (e) {}
    if (!j) { p.online = false; }
    else p.online = (j.products || []).map(clFromOff).filter(Boolean);
    $("clFound") && ($("clFound").innerHTML = clFoundHtml());
  });
}
function clFromOff(x) {
  var n = x.nutriments || {}, g100 = n["energy-kcal_100g"], sv = n["energy-kcal_serving"];
  if (g100 == null && n["energy_100g"] != null) g100 = n["energy_100g"] / 4.184;
  if (!x.product_name || (g100 == null && sv == null)) return null;
  var f = { n: x.product_name, b: (x.brands || "").split(",")[0], src: "Open Food Facts" };
  if (g100 != null) f.g100 = Math.round(g100);
  if (sv != null) { f.ku = Math.round(sv); f.u = x.serving_size || "serving"; }
  else if (g100 != null && +x.serving_quantity > 0) { f.ku = Math.round(g100 * x.serving_quantity / 100); f.u = x.serving_size || (x.serving_quantity + "g"); }
  if (+x.serving_quantity > 0) f.sg = +x.serving_quantity;
  if (x.code) f.code = String(x.code);
  return f;
}
function clAmtHtml(f) {
  var p = CL.pop, mode = f.mode || (f.ku != null ? "units" : "grams");
  f.mode = mode;
  if (f.amt == null) f.amt = mode === "units" ? 1 : (f.sg || 100);
  var h = '<div id="clAmt"><h5>' + esc(f.n) + '</h5><div class="src">' + esc([f.b, f.src].filter(Boolean).join(" · ")) + "</div>";
  if (f.ku != null && f.g100 != null) h += '<div class="clMode"><button type="button" data-amode="units"' + (mode === "units" ? ' class="on"' : "") + ">Servings</button><button type=\"button\" data-amode=\"grams\"" + (mode === "grams" ? ' class="on"' : "") + ">Grams</button></div>";
  h += '<div class="clStep"><button type="button" data-amt="-1">−</button><input class="fdIn" id="clAmtIn" type="number" inputmode="decimal" value="' + f.amt + '"><button type="button" data-amt="1">+</button>' +
    "<span style=\"font-size:19px\">" + esc(mode === "units" ? "× " + (f.u || "serving") : "grams") + "</span></div>" +
    '<div class="clKcal" id="clAmtK">' + clAmtKcal(f) + " kcal</div>" +
    (f.src !== "My foods" ? '<label class="clChk"><input type="checkbox" id="clAmtS"' + (f.code ? " checked" : "") + '> Save to my foods</label>' : "") +
    '<div class="clLine"><button type="button" class="fdBtn" data-pop="addpick">Add to ' + clMealName(p.meal) + '</button><button type="button" class="fdBtn alt" data-pop="back">Back</button></div></div>';
  return h;
}
function clAmtKcal(f) { var a = +f.amt || 0; return Math.round(f.mode === "units" ? a * f.ku : a * f.g100 / 100); }
function clAddEntry(meal, e) { clDayLog(CL.day)[meal].push(e); clSaveAll(); }
function clRememberFood(f) {
  var keep = { n: f.n, b: f.b || "", src: "My foods" };
  if (f.ku != null) { keep.ku = f.ku; keep.u = f.u || "serving"; }
  if (f.g100 != null) keep.g100 = f.g100;
  if (f.sg) keep.sg = f.sg;
  if (f.code) keep.code = f.code;
  CL.foods = CL.foods.filter(function (x) { return !(x.n === keep.n && (x.b || "") === keep.b) && !(keep.code && x.code === keep.code); });
  CL.foods.unshift(keep); fdStore("clFoods", CL.foods);
}
$("clPop").addEventListener("submit", function (ev) {
  ev.preventDefault();
  if (ev.target.id === "clFind") { var q = $("clQ").value.trim(); CL.pop.q = q; $("clQ").blur(); if (q) clOnline(q); }
});
$("clPop").addEventListener("input", function (ev) {
  var p = CL.pop; if (!p) return;
  if (ev.target.id === "clQ") { p.q = ev.target.value; p.online = null; $("clFound").innerHTML = clFoundHtml(); }
  if (ev.target.id === "clAmtIn" && p.pick) { p.pick.amt = parseFloat(ev.target.value) || 0; $("clAmtK").textContent = clAmtKcal(p.pick) + " kcal"; }
});
$("clPop").addEventListener("click", function (ev) {
  var p = CL.pop, t = ev.target.closest("[data-pop],[data-mode],[data-pick],[data-meal],[data-forget],[data-forgetmeal],[data-amt],[data-amode],[data-col],[data-psex]");
  if (!p || !t) return;
  if (t.hasAttribute("data-col") || t.hasAttribute("data-psex")) {
    var nm0 = $("clPN") ? $("clPN").value : "";
    if (t.hasAttribute("data-col")) p.col = t.getAttribute("data-col"); else p.psex = t.getAttribute("data-psex");
    clPopRender(); if ($("clPN")) $("clPN").value = nm0; return;
  }
  if (t.hasAttribute("data-forget")) { ev.stopPropagation(); CL.foods.splice(+t.getAttribute("data-forget"), 1); fdStore("clFoods", CL.foods); clPopRender(); return; }
  if (t.hasAttribute("data-forgetmeal")) { ev.stopPropagation(); CL.meals.splice(+t.getAttribute("data-forgetmeal"), 1); fdStore(clPK("clMeals"), CL.meals); clPopRender(); return; }
  if (t.hasAttribute("data-mode")) { p.mode = t.getAttribute("data-mode"); p.pre = null; clPopRender(); return; }
  if (t.hasAttribute("data-pick")) {
    var w = t.getAttribute("data-pick").split(":"), src = w[0] === "mine" ? CL.foods : w[0] === "common" ? CL_COMMON : p.online;
    var f = JSON.parse(JSON.stringify(src[+w[1]])); f.amt = null; f.mode = null;
    p.pick = f; clPopRender(); return;
  }
  if (t.hasAttribute("data-meal")) {
    var m = CL.meals[+t.getAttribute("data-meal")];
    m.items.forEach(function (x) { clAddEntry(p.meal, { n: x.n, k: x.k, q: x.q }); });
    toast(m.n + " added"); clPopClose(); clRender(); return;
  }
  if (t.hasAttribute("data-amode")) { p.pick.mode = t.getAttribute("data-amode"); p.pick.amt = null; clPopRender(); return; }
  if (t.hasAttribute("data-amt")) {
    var f2 = p.pick, step = f2.mode === "units" ? 0.5 : 10;
    f2.amt = Math.max(0, Math.round(((+f2.amt || 0) + step * +t.getAttribute("data-amt")) * 10) / 10);
    $("clAmtIn").value = f2.amt; $("clAmtK").textContent = clAmtKcal(f2) + " kcal"; return;
  }
  var act = t.getAttribute("data-pop");
  if (act === "close") { clPopClose(); clRender(); }
  else if (act === "addperson") {
    var pn = $("clPN").value.trim(); if (!pn) { toast("Put their name in"); return; }
    var id = pn.toLowerCase().replace(/[^a-z0-9]+/g, "") || "person";
    while (CL.people.some(function (x) { return x.id === id; })) id += "2";
    CL.people.push({ id: id, n: pn, c: p.col, sex: p.psex || "" });
    fdStore("clPeople", CL.people);
    clSwitch(id);
  }
  else if (act === "code") { var cd = $("clCodeIn").value.replace(/\D/g, ""); if (cd.length < 8) { toast("Barcodes have at least 8 numbers"); return; } clScanFound(cd); }
  else if (act === "back") { p.pick = null; clPopRender(); }
  else if (act === "addpick") {
    var f3 = p.pick, k = clAmtKcal(f3);
    var q = f3.mode === "units" ? (+f3.amt === 1 ? "" : f3.amt + " × ") + (f3.u || "serving") : f3.amt + "g";
    clAddEntry(p.meal, { n: f3.n + (f3.b ? " (" + f3.b + ")" : ""), k: k, q: q });
    if ($("clAmtS") && $("clAmtS").checked) clRememberFood(f3);
    toast(f3.n + " · " + k + " kcal added"); clPopClose(); clRender();
  } else if (act === "quick") {
    var n = $("clQN").value.trim() || "Quick add", kc = parseFloat($("clQK").value);
    if (!(kc >= 0)) { toast("Put in the calories"); return; }
    clAddEntry(p.meal, { n: n, k: Math.round(kc), q: "" });
    if ($("clQS").checked || (p.pre && p.pre.code)) clRememberFood({ n: n, ku: Math.round(kc), u: "portion", code: p.pre && p.pre.code });
    toast(n + " · " + Math.round(kc) + " kcal added"); clPopClose(); clRender();
  } else if (act === "savemeal") {
    var nm = $("clMN").value.trim(); if (!nm) { toast("Give the meal a name"); return; }
    CL.meals = CL.meals.filter(function (x) { return x.n !== nm; });
    CL.meals.unshift({ n: nm, items: JSON.parse(JSON.stringify(clDayLog(CL.day)[p.meal])) });
    fdStore(clPK("clMeals"), CL.meals); toast('Saved "' + nm + '" · find it under My meals'); clPopClose(); clRender();
  }
});

/* barcode scanning with the device's camera: it is only on while this panel is open */
var clScan = { stream: null, timer: null, busy: false, until: 0, det: null };
function clScanMsg(t) { if ($("clScanMsg")) $("clScanMsg").textContent = t; }
function clScanStart() {
  if (clScan.stream) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { clScanMsg("No camera here"); return; }
  navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 15 } }, audio: false }).then(function (st) {
    if (!CL.pop || CL.pop.mode !== "scan" || CL.pop.pick || !$("clScanV")) { st.getTracks().forEach(function (t) { t.stop(); }); return; }
    clScan.stream = st;
    var v = $("clScanV"); v.srcObject = st; var pl = v.play(); if (pl && pl.catch) pl.catch(function () {});
    clScanMsg("Looking for a barcode…");
    clScan.until = Date.now() + 60000;
    // not the web engine's own BarcodeDetector: that needs Google services, which aren't here, and crashes the app
    clScan.det = null;
    clScan.timer = setInterval(clScanTick, 350);
  }, function () { clScanMsg("The camera isn\u2019t allowed. You can type the number below instead."); });
}
function clScanStop() {
  clearInterval(clScan.timer); clScan.timer = null; clScan.busy = false;
  if (clScan.stream) { clScan.stream.getTracks().forEach(function (t) { t.stop(); }); clScan.stream = null; }
}
function clScanTick() {
  var v = $("clScanV");
  if (!v || !clScan.stream) { clScanStop(); return; }
  if (Date.now() > clScan.until) { clScanStop(); clScanMsg("No barcode found · tap Scan barcode to try again"); return; }
  if (clScan.busy || v.readyState < 2 || !v.videoWidth) return;
  clScan.busy = true;
  // the middle of the picture, where the guide box is, at full detail
  var vw = v.videoWidth, vh = v.videoHeight, cw = Math.round(vw * 0.7), ch = Math.round(vh * 0.6);
  var cv = clScan.cv || (clScan.cv = document.createElement("canvas"));
  cv.width = cw; cv.height = ch;
  cv.getContext("2d").drawImage(v, (vw - cw) / 2, (vh - ch) / 2, cw, ch, 0, 0, cw, ch);
  function got(code) {
    clScan.busy = false;
    if (code && /^\d{8,14}$/.test(code) && clScan.stream) { clScanStop(); clScanFound(code); }
  }
  if (clScan.det) { clScan.det.detect(cv).then(function (r) { got(r && r[0] && r[0].rawValue); }, function () { clScan.det = null; got(""); }); return; }
  if (Native && Native.barcode) { setTimeout(function () { var code = ""; try { code = Native.barcode(cv.toDataURL("image/jpeg", 0.85)); } catch (e) {} got(code); }, 0); return; }
  clScan.busy = false; clScanStop(); clScanMsg("Barcode reading only works on the device");
}
function clScanFound(code) {
  try { var ac = new (window.AudioContext || window.webkitAudioContext)(), o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = 1320; g.gain.value = 0.12; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.12); setTimeout(function () { ac.close && ac.close(); }, 400); } catch (e) {}
  var p = CL.pop; if (!p) return;
  for (var i = 0; i < CL.foods.length; i++) if (CL.foods[i].code === code) { var mine = JSON.parse(JSON.stringify(CL.foods[i])); mine.amt = null; mine.mode = null; p.pick = mine; clPopRender(); return; }
  clScanMsg("Found " + code + " · looking it up…");
  httpGet("https://world.openfoodfacts.org/api/v2/product/" + code + ".json?fields=code,product_name,brands,nutriments,serving_size,serving_quantity", function (t) {
    if (CL.pop !== p) return;
    var j = null; try { j = JSON.parse(t); } catch (e) {}
    var f = j && j.product ? clFromOff(j.product) : null;
    if (f) { f.code = code; f.amt = null; f.mode = null; p.pick = f; clPopRender(); return; }
    var name = j && j.product && j.product.product_name;
    toast(j ? "That product has no calories listed yet · add it once and it will be remembered" : "Could not look the barcode up · check the internet");
    p.mode = "quick"; p.pre = { n: name || "", k: "", code: code }; clPopRender();
  });
}

/* weight */
function clReadWeight(a, b) {
  var x = parseFloat(($(a) || {}).value), y = parseFloat(($(b) || {}).value);
  if (CL.s.units === "st") { if (isNaN(x) && isNaN(y)) return 0; return ((x || 0) * 14 + (y || 0)) / 2.20462; }
  return isNaN(x) ? 0 : CL.s.units === "lb" ? x / 2.20462 : x;
}
function clWeightInputs(a, b, kg) {
  if (CL.s.units === "st") {
    var lb = kg ? kg * 2.20462 : 0, st = Math.floor(lb / 14), rest = kg ? Math.round((lb - st * 14) * 10) / 10 : "";
    return '<input class="fdIn" id="' + a + '" type="number" inputmode="numeric" placeholder="stone" style="width:110px;flex:0 0 auto" value="' + (kg ? st : "") + '"' + (a === "clGoalA" ? ' data-set="goal"' : "") + '><span style="color:#AFA0BE">st</span><input class="fdIn" id="' + b + '" type="number" inputmode="decimal" placeholder="lb" style="width:110px;flex:0 0 auto" value="' + rest + '"' + (a === "clGoalA" ? ' data-set="goal"' : "") + '><span style="color:#AFA0BE">lb</span>';
  }
  return '<input class="fdIn" id="' + a + '" type="number" inputmode="decimal" placeholder="' + CL.s.units + '" style="width:150px;flex:0 0 auto" value="' + (kg ? Math.round(kg * (CL.s.units === "lb" ? 22.0462 : 10)) / 10 : "") + '"' + (a === "clGoalA" ? ' data-set="goal"' : "") + '><span style="color:#AFA0BE">' + CL.s.units + '</span>';
}
function clWeightSave() {
  var kg = clReadWeight("clWtA", "clWtB");
  if (!(kg > 20 && kg < 400)) { toast("Put your weight in first"); return; }
  var key = clKey(new Date());
  CL.wt = CL.wt.filter(function (w) { return w.d !== key; });
  CL.wt.push({ d: key, kg: Math.round(kg * 100) / 100 });
  CL.wt.sort(function (x, y) { return x.d < y.d ? -1 : 1; });
  fdStore(clPK("clWeight"), CL.wt); toast("Weight saved · " + clFmtW(kg)); clRender();
}
var CL_WRANGES = [["week", "Week", 7], ["month", "Month", 31], ["3m", "3 months", 92], ["year", "Year", 366], ["all", "All", 0]];
function clWeightsInRange() {
  var span = 0; CL_WRANGES.forEach(function (r) { if (r[0] === CL.wRange) span = r[2]; });
  if (!span) return CL.wt.slice();
  var from = clKey(new Date(Date.now() - span * 864e5));
  return CL.wt.filter(function (x) { return x.d >= from; });
}
function clRenderWeight() {
  var w = clWeightsInRange(), all = CL.wt, last = all.length ? all[all.length - 1].kg : 0, first = w.length ? w[0].kg : 0, goal = +CL.s.goalKg || 0;
  var h = '<div id="clWtTop"><div class="fdPanel"><div class="clSub" style="margin-top:0">Today’s weight</div><div class="clLine">' + clWeightInputs("clWtA", "clWtB", 0) +
    '<button type="button" class="fdBtn" id="clWtSave">Save</button></div>' +
    '<div style="font-size:16px;color:#AFA0BE">Weigh at the same time each day for the steadiest line. Units and your goal are under Targets.</div>' +
    '<div class="clSub">Recent</div>' + (w.length ? w.slice(-6).reverse().map(function (x) {
      var i = all.indexOf(x), d = clDate(x.d);
      return '<div class="clRow"><span>' + DAYS[d.getDay()].slice(0, 3) + " " + d.getDate() + " " + MONTHS[d.getMonth()].slice(0, 3) + "</span><b>" + clFmtW(x.kg) + '</b><button type="button" class="clX" data-wdel="' + i + '" aria-label="Remove">×</button></div>';
    }).join("") : '<div class="none" style="color:#8F80A0">No weights yet</div>') + "</div>" +
    '<div class="fdPanel"><div class="clWHead"><div class="clSeg">' + CL_WRANGES.map(function (r) { return '<button type="button" data-wr="' + r[0] + '"' + (CL.wRange === r[0] ? ' class="on"' : "") + ">" + r[1] + "</button>"; }).join("") + "</div>" +
    '<div class="clSeg clUnits"><button type="button" data-units="kg"' + (CL.s.units === "kg" ? ' class="on"' : "") + '>kg</button><button type="button" data-units="lb"' + (CL.s.units === "lb" ? ' class="on"' : "") + '>lb</button><button type="button" data-units="st"' + (CL.s.units === "st" ? ' class="on"' : "") + ">st & lb</button></div></div>" +
    '<canvas id="clChart"></canvas>' +
    '<div class="clStats"><div>' + (CL.wRange === "all" ? "Start" : "Start of period") + "<b>" + clFmtW(first) + "</b></div><div>Now<b>" + clFmtW(last) + "</b></div><div>Change<b>" + (w.length > 1 ? clFmtDiff(last - first) : "–") +
    "</b></div><div>Goal<b>" + clFmtW(goal) + "</b></div><div>To go<b>" + (goal && last ? clFmtDiff(goal - last).replace(/^[+−]/, "") : "–") + "</b></div></div></div></div>";
  $("clBody").innerHTML = h;
  clDrawChart();
}
function clDrawChart() {
  var cv = $("clChart"); if (!cv) return;
  var rect = cv.getBoundingClientRect(), W = cv.clientWidth, H = cv.clientHeight, px = Math.min(2, (rect.width / W) * (window.devicePixelRatio || 1));
  cv.width = W * px; cv.height = H * px;
  var c = cv.getContext("2d"); c.setTransform(px, 0, 0, px, 0, 0);
  var w = clWeightsInRange(), goal = +CL.s.goalKg || 0;
  c.font = "15px Roboto, sans-serif"; c.fillStyle = "#AFA0BE";
  if (w.length < 2) { c.textAlign = "center"; c.fillText(CL.wt.length > 1 ? "Not enough weights in this period · try a longer one" : w.length ? "Save another day's weight to see your line" : "Your weight line will show here", W / 2, H / 2); return; }
  var vals = w.map(function (x) { return x.kg; }); if (goal) vals.push(goal);
  var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), padv = Math.max(0.5, (hi - lo) * 0.12); lo -= padv; hi += padv;
  var L = CL.s.units === "st" ? 100 : 76, R = 14, T = 14, B = 34, t0 = clDate(w[0].d).getTime(), t1 = clDate(w[w.length - 1].d).getTime();
  function X(d) { return L + (clDate(d).getTime() - t0) / (t1 - t0 || 1) * (W - L - R); }
  function Y(kg) { return T + (hi - kg) / (hi - lo) * (H - T - B); }
  c.strokeStyle = "rgba(255,255,255,.08)"; c.lineWidth = 1; c.textAlign = "right";
  for (var i = 0; i <= 4; i++) { var v = lo + (hi - lo) * i / 4, y = Y(v); c.beginPath(); c.moveTo(L, y); c.lineTo(W - R, y); c.stroke(); c.fillText(clFmtW(v), L - 8, y + 5); }
  c.textAlign = "center";
  var longSpan = (t1 - t0) > 200 * 864e5;
  [0, 0.25, 0.5, 0.75, 1].forEach(function (f) { var d = new Date(t0 + (t1 - t0) * f); c.fillText(longSpan ? MONTHS[d.getMonth()].slice(0, 3) + " " + String(d.getFullYear()).slice(2) : d.getDate() + " " + MONTHS[d.getMonth()].slice(0, 3), Math.min(W - R - 24, Math.max(L + 24, L + f * (W - L - R))), H - 10); });
  if (goal) { c.strokeStyle = "rgba(74,222,128,.8)"; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(L, Y(goal)); c.lineTo(W - R, Y(goal)); c.stroke(); c.setLineDash([]); c.fillStyle = "#4ADE80"; c.textAlign = "left"; c.fillText("goal", L + 6, Y(goal) - 6); }
  var g = c.createLinearGradient(0, T, 0, H - B); g.addColorStop(0, "rgba(245,181,68,.35)"); g.addColorStop(1, "rgba(245,181,68,0)");
  c.beginPath(); w.forEach(function (x, j) { if (j) c.lineTo(X(x.d), Y(x.kg)); else c.moveTo(X(x.d), Y(x.kg)); });
  c.lineTo(X(w[w.length - 1].d), H - B); c.lineTo(X(w[0].d), H - B); c.closePath(); c.fillStyle = g; c.fill();
  c.strokeStyle = "#F5B544"; c.lineWidth = 3; c.lineJoin = "round";
  c.beginPath(); w.forEach(function (x, j) { if (j) c.lineTo(X(x.d), Y(x.kg)); else c.moveTo(X(x.d), Y(x.kg)); }); c.stroke();
  c.fillStyle = "#F5B544"; var dot = w.length > 60 ? 2 : 4; w.forEach(function (x) { c.beginPath(); c.arc(X(x.d), Y(x.kg), dot, 0, 7); c.fill(); });
}

/* targets */
function clFloor() { return CL.s.sex === "m" ? 1500 : 1200; }
function clBmi(kg) { return CL.s.cm ? kg / Math.pow(CL.s.cm / 100, 2) : 0; }
function clHeightInputs() {
  var cm = CL.s.cm, inch = cm ? Math.round(cm / 2.54) : 0, box = function (id, v, w, ph) { return '<input class="fdIn" type="number" inputmode="numeric" id="' + id + '" data-set="height" style="max-width:' + w + 'px" placeholder="' + ph + '" value="' + v + '">'; };
  return S.country === "US" ? box("clFt", inch ? Math.floor(inch / 12) : "", 90, "ft") + "<span>ft</span>" + box("clIn", inch ? inch % 12 : "", 90, "in") + "<span>in</span>" : box("clCm", cm || "", 140, "cm") + "<span>cm</span>";
}
function clTdee() {
  var kg = CL.wt.length ? CL.wt[CL.wt.length - 1].kg : 0, s = CL.s;
  if (!kg || !s.age || !s.cm || !s.sex) return 0;
  var bmr = 10 * kg + 6.25 * s.cm - 5 * s.age + (s.sex === "f" ? -161 : 5);   // Mifflin-St Jeor
  return Math.round(bmr * (s.act || 1.375));
}
function clRenderSettings() {
  var s = CL.s, tdee = clTdee(), seg = function (attr, opts, cur) {
    return '<div class="clSeg">' + opts.map(function (o) { return '<button type="button" ' + attr + '="' + o[0] + '"' + (String(cur) === String(o[0]) ? ' class="on"' : "") + ">" + o[1] + "</button>"; }).join("") + "</div>";
  };
  var pp = clPerson();
  var h = '<div class="fdPanel clSet" style="margin-bottom:16px">' +
    '<span>Name</span><div class="clLine" style="margin:0"><input class="fdIn" id="clRename" maxlength="20" style="max-width:300px" value="' + esc(pp.n) + '"></div>' +
    '<span>Colour</span><div class="clCols" style="margin-bottom:-10px">' + CL_COLOURS.map(function (c) { return '<button type="button" data-pcol="' + c + '" style="background:' + c + '"' + (c === pp.c ? ' class="on"' : "") + "></button>"; }).join("") + "</div>" +
    (CL.people.length > 1 ? '<span></span><div><button type="button" class="fdBtn sm alt" id="clRemove" style="' + (CL.rmArm ? "background:#B91C1C;color:#fff" : "") + '">' + (CL.rmArm ? "Tap again to delete " + esc(pp.n) + " and all their data" : "Remove " + esc(pp.n)) + "</button></div>" : "") +
    "</div>" + '<div class="fdPanel clSet">' +
    '<span>Daily calorie target</span><div class="clLine" style="margin:0"><input class="fdIn" type="number" inputmode="numeric" data-set="target" style="max-width:180px" value="' + (s.target || 2000) + '"><span style="color:#AFA0BE">kcal</span></div>' +
    "<span>Goal weight</span><div class=\"clLine\" style=\"margin:0\">" + clWeightInputs("clGoalA", "clGoalB", s.goalKg) + "</div>" +
    "<span>Show weights in</span>" + seg("data-units", [["kg", "Kilograms"], ["lb", "Pounds"], ["st", "Stone and pounds"]], s.units) +
    '<div class="note">Not sure what target to use? Fill in the details below and pick a plan. It uses your latest weight from the Weight tab. These are estimates for adults, not medical advice. If you are pregnant, unwell or have had trouble with eating, ask a doctor instead.</div>' +
    "<span>Sex</span>" + seg("data-sex", [["m", "Male"], ["f", "Female"]], s.sex) +
    '<span>Age</span><div class="clLine" style="margin:0"><input class="fdIn" type="number" inputmode="numeric" data-set="age" style="max-width:140px" value="' + (s.age || "") + '"></div>' +
    '<span>Height</span><div class="clLine" style="margin:0">' + clHeightInputs() + "</div>" +
    "<span>How active</span>" + seg("data-act", [[1.2, "Mostly sitting"], [1.375, "Lightly active"], [1.55, "Active"], [1.725, "Very active"]], s.act) +
    "<span>To stay the same</span><b style=\"font-size:22px\">" + (tdee ? "about " + tdee + " kcal a day" : "fill in the lines above, and a weight") + "</b>" +
    "<span>Pick a plan</span>" + seg("data-plan", [[-500, "Lose about 1lb a week"], [-250, "Lose slowly"], [0, "Stay the same"], [300, "Gain slowly"]], "") +
    "</div>";
  $("clBody").innerHTML = h;
}
