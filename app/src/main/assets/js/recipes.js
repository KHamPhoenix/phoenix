/* Recipes. Found on cooking websites in Phoenix's own browser, which can lift just the recipe off the page; or through
   Spoonacular, with the person's own free key. TheMealDB can be switched on too, but only with a key that TheMealDB has
   agreed may be used in a public app (APP.mealdb in config.js): its free test key may not be. */
var BOOK = !!APP.mealdb, MEALDB = "https://www.themealdb.com/api/json/v1/" + APP.mealdb + "/";
var RC = { saved: fdLoad("rcSaved", []), list: [], cur: null, savedView: false };
var RC_CHIPS = [["Chicken", "c"], ["Beef", "c"], ["Pasta", "c"], ["Seafood", "c"], ["Vegetarian", "c"], ["Pork", "c"], ["Lamb", "c"],
  ["Breakfast", "c"], ["Dessert", "c"], ["Side", "c"], ["Starter", "c"], ["Vegan", "c"], ["British", "a"], ["Italian", "a"],
  ["Indian", "a"], ["Chinese", "a"], ["Mexican", "a"], ["Thai", "a"], ["French", "a"], ["Greek", "a"], ["Japanese", "a"],
  ["Slow cooker", "q"], ["Air fryer", "q"], ["One pot", "q"], ["BBQ", "q"], ["Stir fry", "q"]];
var HEART = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"></path></svg>';
(function () {
  var h = '<button type="button" class="gold" id="rcWeb">Recipe websites</button><button type="button" class="gold" id="rcOnline">Spoonacular</button>';
  for (var i = 0; i < RC_CHIPS.length; i++) h += '<button type="button" data-i="' + i + '">' + RC_CHIPS[i][0] + "</button>";
  $("rcChips").innerHTML = h;
  $("rcChips").addEventListener("click", function (ev) {
    var b = ev.target.closest("button"); if (!b) return;
    if (b.id === "rcOnline") { spSearch($("rcQ").value); return; }
    if (b.id === "rcWeb") { rcWebPanel(); return; }
    var ch = RC_CHIPS[+b.getAttribute("data-i")];
    if (ch[1] === "q") { $("rcQ").value = ch[0]; rcSearch(ch[0]); rcChipOn(b); return; }
    if (!BOOK) { rcChipOn(b); $("rcQ").value = ch[0]; rcSearch(ch[0]); return; }
    rcChipOn(b);
    rcWhat("Finding " + ch[0] + " recipes…"); rcClear();
    rcFetch("filter.php?" + ch[1] + "=" + encodeURIComponent(ch[0]), function (m) {
      if (m === null) { rcWhat("Could not reach the recipe site · check the internet"); return; }
      rcShowList(m, ch[0] + " recipes · " + m.length);
    });
  });
})();
function rcChipOn(b) { var all = $("rcChips").children; for (var i = 0; i < all.length; i++) all[i].className = (all[i].id ? "gold" : "") + (all[i] === b ? " on" : ""); }
function rcFetch(path, cb) {
  httpGet(MEALDB + path, function (t) {
    var j = null; try { j = JSON.parse(t); } catch (e) {}
    cb(j ? (j.meals || []) : null);
  });
}
function rcWhat(s) { $("rcWhat").textContent = s; }
function rcClear() { $("rcList").innerHTML = ""; }
function rcIsSaved(id) { for (var i = 0; i < RC.saved.length; i++) if (RC.saved[i].idMeal === id) return true; return false; }
function rcShowList(meals, label) {
  RC.list = meals;
  rcWhat(label);
  var h = "";
  for (var i = 0; i < meals.length; i++) {
    var m = meals[i], sub = [m.strArea, m.strCategory].filter(Boolean).join(" · ");
    h += '<button type="button" class="rcCard" data-i="' + i + '"><span class="ph" data-bg="' + esc(m.strMealThumb ? m.strMealThumb + (/^\d+$/.test(m.idMeal) ? "/medium" : "") : "") + '"></span>' +
      '<span class="nm">' + esc(m.strMeal) + '</span><span class="sub">' + esc(sub || "Tap for the recipe") + "</span>" +
      '<span class="hrt' + (rcIsSaved(m.idMeal) ? " on" : "") + '" data-heart="1">' + HEART + "</span></button>";
  }
  $("rcList").innerHTML = h || '<div class="fdMsg">' + (RC.savedView ? "No saved recipes yet. Open a recipe and tap Save to keep it here." : "Nothing found") + "</div>";
  $("rcList").scrollTop = 0;
  rcPhotos();
}
// load photos as cards come into view, so a long list stays quick
function rcPhotos() {
  var L = $("rcList"), top = L.scrollTop - 200, bot = L.scrollTop + L.clientHeight + 900;
  var ph = L.querySelectorAll(".ph[data-bg]");
  for (var i = 0; i < ph.length; i++) {
    var y = ph[i].parentNode.offsetTop;
    if (y > top && y < bot) {
      var url = ph[i].getAttribute("data-bg"), el = ph[i];
      el.removeAttribute("data-bg");
      if (url) (function (el, url) {
        var im = new Image();
        im.onload = function () { el.style.backgroundImage = "url('" + url + "')"; };
        im.onerror = function () { var u2 = url.replace(/\/medium$/, ""); if (u2 !== url) el.style.backgroundImage = "url('" + u2 + "')"; };
        im.src = url;
      })(el, url);
    }
  }
  $("rcMore").style.display = L.scrollTop > 600 ? "block" : "none";
}
$("rcList").addEventListener("scroll", function () { rcPhotos(); });
$("rcMore").addEventListener("click", function () { $("rcList").scrollTop = 0; });
$("rcList").addEventListener("click", function (ev) {
  var card = ev.target.closest(".rcCard"); if (!card) return;
  var m = RC.list[+card.getAttribute("data-i")];
  if (ev.target.closest("[data-heart]")) {
    rcWithFull(m, function (full) { rcToggleSave(full); var on = rcIsSaved(full.idMeal); card.querySelector(".hrt").className = "hrt" + (on ? " on" : ""); if (RC.savedView) rcShowSaved(); });
    return;
  }
  rcWithFull(m, rcOpenDetail);
});
function rcWithFull(m, cb) {
  if (m.strInstructions) { cb(m); return; }
  if (m._sp) { spInfo(m._sp, cb); return; }
  toast("Opening " + m.strMeal);
  rcFetch("lookup.php?i=" + encodeURIComponent(m.idMeal), function (r) {
    if (r && r[0]) cb(r[0]); else toast("Could not load that recipe");
  });
}
function rcToggleSave(m) {
  var was = rcIsSaved(m.idMeal);
  RC.saved = RC.saved.filter(function (x) { return x.idMeal !== m.idMeal; });
  if (!was) RC.saved.unshift(m);
  fdStore("rcSaved", RC.saved);
  toast(was ? "Removed from saved recipes" : "Saved · find it under Saved recipes");
}
/* The whole recipe book (a few hundred recipes) is fetched once a week and kept,
   so a search can look for every word at once - several ingredients, a dish, a cuisine,
   or a way of cooking such as slow cooker or air fryer - in names, ingredients and methods. */
var RC_STYLES = [
  ["slow cooker", ["slow cooker", "slow-cooker", "slowcooker", "crock pot", "crockpot", "slow cook", "low and slow"]],
  ["air fryer", ["air fryer", "air-fryer", "airfryer", "air fry", "air-fry"]],
  ["pressure cooker", ["pressure cooker", "instant pot", "instapot"]],
  ["one pot", ["one pot", "one-pot", "single pot", "one pan", "one-pan", "traybake", "tray bake", "sheet pan"]],
  ["bbq", ["bbq", "barbecue", "barbeque", "grill", "griddle", "chargrill"]],
  ["oven", ["oven", "bake", "baked", "roast", "roasted"]],
  ["microwave", ["microwave"]],
  ["stir fry", ["stir fry", "stir-fry", "stirfry", "wok"]],
  ["no cook", ["no cook", "no-cook", "raw"]]
];
var RC_STOP = { and: 1, with: 1, the: 1, a: 1, an: 1, of: 1, or: 1, in: 1, recipe: 1, recipes: 1, for: 1, some: 1, using: 1, made: 1, dish: 1, dishes: 1, meal: 1, meals: 1, food: 1, me: 1, show: 1, find: 1 };
var rcBook = fdLoad("rcBook1", null), rcBookBusy = false;
function rcSlim(m) { var o = {}; for (var k in m) if (m[k] != null && String(m[k]).trim() !== "") o[k] = m[k]; return o; }
function rcBookFresh() { return rcBook && rcBook.meals && rcBook.meals.length > 50 && Date.now() - rcBook.at < 7 * 864e5; }
function rcBookFetch(done) {
  if (rcBookBusy) return; rcBookBusy = true;
  var letters = "abcdefghijklmnopqrstuvwxyz".split(""), left = letters.length, all = {}, fails = 0;
  letters.forEach(function (L) {
    rcFetch("search.php?f=" + L, function (m) {
      if (m === null) fails++; else m.forEach(function (x) { all[x.idMeal] = rcSlim(x); });
      if (--left) { if (!RC.list.length) rcWhat("Getting the recipe book ready… " + (letters.length - left) + " of " + letters.length); return; }
      rcBookBusy = false;
      var meals = Object.keys(all).map(function (k) { return all[k]; });
      if (meals.length > 50 && fails < 6) { rcBook = { at: Date.now(), meals: meals }; try { localStorage.setItem("rcBook1", JSON.stringify(rcBook)); } catch (e) {} }
      if (done) done(meals.length > 50);
    });
  });
}
function rcText(m) {
  if (m._t) return m._t;
  var ing = [];
  for (var i = 1; i <= 60; i++) if (m["strIngredient" + i]) ing.push(m["strIngredient" + i]);
  var tx = {
    name: " " + String(m.strMeal || "").toLowerCase() + " ",
    ing: " " + ing.join(" ").toLowerCase() + " ",
    tag: " " + [m.strCategory, m.strArea, m.strTags].join(" ").toLowerCase().replace(/,/g, " ") + " ",
    how: " " + String(m.strInstructions || "").toLowerCase().replace(/[\r\n]+/g, " ") + " "
  };
  try { Object.defineProperty(m, "_t", { value: tx, enumerable: false }); } catch (e) {}
  return tx;
}
function rcTerms(q) {
  q = " " + q.toLowerCase().replace(/[^a-z0-9' -]+/g, " ") + " ";
  var terms = [];
  RC_STYLES.forEach(function (st) {
    for (var i = 0; i < st[1].length; i++) if (q.indexOf(" " + st[1][i] + " ") >= 0 || q.indexOf(" " + st[1][i] + "s ") >= 0) { terms.push({ label: st[0], any: st[1], style: true }); q = q.split(st[1][i]).join(" "); break; }
  });
  q.split(/\s+/).forEach(function (w) {
    if (!w || RC_STOP[w] || w.length < 2) return;
    var base = w.replace(/(ies)$/, "y").replace(/(oes|ses|xes|ches|shes)$/, function (x) { return x.slice(0, -2); }).replace(/([^s])s$/, "$1");
    terms.push({ label: w, any: base === w ? [w] : [w, base] });
  });
  return terms;
}
function rcHit(t, words) {   // where a term turns up: name counts most, the method least
  var best = 0;
  words.forEach(function (w) {
    var re = new RegExp("[^a-z]" + w.replace(/[^a-z0-9' -]/g, "").replace(/ /g, "[ -]?"));
    if (re.test(t.name)) best = Math.max(best, 6);
    else if (re.test(t.ing)) best = Math.max(best, 4);
    else if (re.test(t.tag)) best = Math.max(best, 3);
    else if (re.test(t.how)) best = Math.max(best, 1);
  });
  return best;
}
function rcBookSearch(q) {
  var terms = rcTerms(q);
  if (!terms.length) return null;
  var all = [], some = [];
  rcBook.meals.forEach(function (m) {
    var t = rcText(m), got = 0, score = 0;
    terms.forEach(function (tm) { var h = rcHit(t, tm.any); if (h) { got++; score += h; } });
    if (got === terms.length) all.push({ m: m, s: score });
    else if (got) some.push({ m: m, s: score + got * 10, g: got });
  });
  var by = function (a, b) { return b.s - a.s; };
  all.sort(by); some.sort(by);
  return { terms: terms, all: all.map(function (x) { return x.m; }), some: some.slice(0, 40).map(function (x) { return x.m; }) };
}
function rcSearch(q) {
  q = (q || "").trim(); if (!q) return;
  if (!BOOK) { if (spKey()) spSearch(q); else rcWebPanel(); return; }
  if (rcBookFresh() || (rcBook && rcBook.meals && rcBook.meals.length > 50)) {
    rcChipOn(null);
    var r = rcBookSearch(q);
    if (!r) { rcWhat("Type a dish, some ingredients or a way of cooking"); return; }
    var label = r.terms.map(function (t) { return t.label; }).join(" + ");
    if (r.all.length) rcShowList(r.all, r.all.length + " recipe" + (r.all.length === 1 ? "" : "s") + " with " + label + (r.all.length < 8 ? " · tap Spoonacular for lots more" : ""));
    else if (r.some.length) rcShowList(r.some, "Nothing in the book has all of " + label + " · closest below, or tap Spoonacular");
    else { rcShowList([], ""); rcWhat('Nothing found for "' + q + '" · try fewer words'); }
    if (!rcBookFresh()) rcBookFetch(null);
    return;
  }
  rcWhat("Getting the recipe book ready…"); rcClear();
  rcBookFetch(function (ok) { if (ok) rcSearch(q); else rcSearchOnline(q); });
}
function rcSearchOnline(q) {
  rcChipOn(null);
  rcWhat('Searching for "' + q + '"…'); rcClear();
  var got = 0, byName = null, byIng = null;
  function done() {
    if (++got < 2) return;
    if (byName === null && byIng === null) { rcWhat("Could not reach the recipe site · check the internet"); return; }
    var seen = {}, all = [];
    (byName || []).concat(byIng || []).forEach(function (m) { if (!seen[m.idMeal]) { seen[m.idMeal] = 1; all.push(m); } });
    if (!all.length) { rcWhat('Nothing found for "' + q + '" · try a dish (lasagne, curry) or one ingredient (salmon)'); rcShowList([], ""); rcWhat('Nothing found for "' + q + '" · try a dish (lasagne, curry) or one ingredient (salmon)'); return; }
    rcShowList(all, all.length + ' recipe' + (all.length === 1 ? "" : "s") + ' for "' + q + '"');
  }
  rcFetch("search.php?s=" + encodeURIComponent(q), function (m) { byName = m; done(); });
  rcFetch("filter.php?i=" + encodeURIComponent(q.toLowerCase().replace(/\s+/g, "_")), function (m) { byIng = m; done(); });
}
$("rcSearch").addEventListener("submit", function (ev) { ev.preventDefault(); $("rcQ").blur(); rcSearch($("rcQ").value); });
$("rcRandom").style.display = BOOK ? "" : "none";
$("rcQ").setAttribute("placeholder", "Try chicken and rice, beef curry, slow cooker, air fryer…");
$("rcRandom").addEventListener("click", function () {
  rcFetch("random.php", function (m) { if (m && m[0]) rcOpenDetail(m[0]); else toast("Could not reach the recipe site"); });
});
function rcShowSaved() { rcShowList(RC.saved.slice(), RC.saved.length ? RC.saved.length + " saved recipe" + (RC.saved.length === 1 ? "" : "s") : ""); }
$("rcSavedBtn").addEventListener("click", function () {
  RC.savedView = !RC.savedView;
  rcCloseDetail();
  $("recipes").className = RC.savedView ? "saved" : "";
  this.className = "pill" + (RC.savedView ? " on" : "");
  $("rcTitle").textContent = RC.savedView ? "Saved recipes" : "Recipes";
  if (RC.savedView) rcShowSaved(); else rcHome();
});
function rcOpenDetail(m) {
  RC.cur = m;
  var ing = "";
  for (var i = 1; i <= 60; i++) {
    var n = (m["strIngredient" + i] || "").trim(), q = (m["strMeasure" + i] || "").trim();
    if (n) ing += "<li><b>" + esc(q) + "</b><span>" + esc(n) + "</span></li>";
  }
  var steps = String(m.strInstructions || "").split(/\r?\n+/).map(function (s) { return s.replace(/^\s*(step\s*\d+[:.)]?|\d+[.)])\s*/i, "").trim(); })
    .filter(function (s) { return s && !/^step\s*\d*$/i.test(s); });
  if (steps.length < 2) steps = String(m.strInstructions || "").replace(/\.\s+(?=[A-Z])/g, ".\n").split("\n").filter(Boolean);
  var tags = [m.strArea, m.strCategory].concat(m.strTags ? m.strTags.split(",") : []).filter(Boolean).join(" · ");
  var h = '<div class="top"><img class="big" alt="" onerror="this.remove()" src="' + esc(m.strMealThumb || "") + '"><div style="flex:1;min-width:0">' +
    "<h2>" + esc(m.strMeal) + '</h2><div class="tags">' + esc(tags) + "</div>" +
    ((m.servings || m.mins || m.kcal) ? '<div class="tags" style="color:#F5B544">' + esc([m.servings ? "Serves " + m.servings : "", m.mins ? m.mins + " mins" : "", m.kcal ? m.kcal + " kcal a serving" : ""].filter(Boolean).join(" · ")) + "</div>" : "") +
    (m.credit ? '<div class="tags" style="font-size:14px">Recipe: ' + esc(m.credit) + (m.via ? " · found with " + esc(m.via) : "") + "</div>" : "") +
    '<div class="acts"><button type="button" class="fdBtn alt rcSave' + (rcIsSaved(m.idMeal) ? " on" : "") + '" id="rcSaveBtn">' + HEART + "<span>" + (rcIsSaved(m.idMeal) ? "Saved" : "Save") + "</span></button>" +
    (m.strYoutube ? '<button type="button" class="fdBtn alt" id="rcVid">Watch the video</button>' : "") +
    (m.strSource && /^https?:/.test(m.strSource) ? '<button type="button" class="fdBtn alt" id="rcSrc">Original page</button>' : "") +
    (extras.calories ? '<button type="button" class="fdBtn alt" id="rcLog">Add to calories</button>' : "") + "</div>" +
    "<h3>Ingredients</h3><ul id=\"rcIng\">" + ing + "</ul></div></div>" +
    '<h3>Method <small style="font-size:15px;color:#AFA0BE;font-weight:400">· tap a step to tick it off</small></h3><ol id="rcSteps">' +
    steps.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>";
  var d = $("rcDetail");
  d.innerHTML = h; d.style.display = "block"; d.scrollTop = 0;
  $("rcBack").textContent = "Back to the list"; $("rcBack").style.display = "";
  $("rcSaveBtn").addEventListener("click", function () {
    rcToggleSave(m); var on = rcIsSaved(m.idMeal);
    this.className = "fdBtn alt rcSave" + (on ? " on" : ""); this.querySelector("span").textContent = on ? "Saved" : "Save";
    if (RC.savedView) rcShowSaved();
  });
  if ($("rcVid")) $("rcVid").addEventListener("click", function () { if (Native && Native.openUrl) Native.openUrl(m.strYoutube); else window.open(m.strYoutube); });
  if ($("rcLog")) $("rcLog").addEventListener("click", function () { openCalories(); clAddOpen(clMealNow(), "quick", { n: m.strMeal, k: m.kcal || "" }); });
  if ($("rcSrc")) $("rcSrc").addEventListener("click", function () { rcOpenSite(m.strSource); });
  $("rcSteps").addEventListener("click", function (ev) { var li = ev.target.closest("li"); if (li) li.classList.toggle("done"); });
}
/* ---- Spoonacular: a million-plus recipes online, looked at only when asked ---- */
var SP = "https://api.spoonacular.com/";
function spKey() { var k = ""; try { k = localStorage.getItem("spKey") || ""; } catch (e) {} return k; }
function spGet(path, cb) {
  var url = SP + path + (path.indexOf("?") >= 0 ? "&" : "?") + "apiKey=" + encodeURIComponent(spKey());
  httpGet(url, function (t) {
    var j = null; try { j = JSON.parse(t); } catch (e) {}
    if (!j) { cb(null, "Could not reach the online recipes · the daily allowance may be used up (it resets at midnight), or check the key"); return; }
    if (j.status === "failure") { cb(null, j.code === 402 ? "Today's free online searches are used up · back after midnight. Your saved recipes still work" : j.code === 401 ? "The online recipe key was not accepted · tap Spoonacular to change it" : (j.message || "Online recipes said no")); return; }
    cb(j, null);
  });
}
function spSearch(q) {
  q = (q || "").trim();
  if (!spKey()) { spKeyPanel(q); return; }
  if (!q) { toast("Type what you fancy first, then tap Spoonacular"); $("rcQ").focus(); return; }
  if (RC.savedView) $("rcSavedBtn").click();
  rcChipOn(null); rcWhat('Searching online for "' + q + '"…'); rcClear();
  spGet("recipes/complexSearch?number=30&query=" + encodeURIComponent(q), function (j, err) {
    if (err) { rcWhat(err); return; }
    var list = (j.results || []).map(function (r) { return { idMeal: "sp" + r.id, _sp: r.id, strMeal: r.title, strMealThumb: r.image || "", strArea: "Online" }; });
    if (!list.length) { rcShowList([], ""); rcWhat('Nothing online for "' + q + '" · try different words'); return; }
    rcShowList(list, list.length + ' online recipes for "' + q + '" · open one to see it, tap the heart to keep it');
  });
}
function spInfo(id, cb) {
  toast("Opening the recipe…");
  spGet("recipes/" + id + "/information?includeNutrition=true", function (r, err) {
    if (err) { toast(err); return; }
    var m = { idMeal: "sp" + r.id, strMeal: r.title, strMealThumb: r.image || "", strArea: (r.cuisines || [])[0] || "", strCategory: (r.dishTypes || [])[0] || "",
      strTags: (r.diets || []).slice(0, 3).join(","), servings: r.servings, mins: r.readyInMinutes, strSource: r.sourceUrl || r.spoonacularSourceUrl || "",
      credit: r.creditsText || r.sourceName || "", via: "spoonacular.com" };
    (r.extendedIngredients || []).slice(0, 60).forEach(function (x, i) {
      var me = x.measures && x.measures.metric, amt = me ? (Math.round(me.amount * 10) / 10 + " " + (me.unitShort || "")).trim() : (x.amount + " " + (x.unit || "")).trim();
      m["strIngredient" + (i + 1)] = x.nameClean || x.name || x.original; m["strMeasure" + (i + 1)] = amt;
    });
    var steps = [];
    (r.analyzedInstructions || []).forEach(function (sec) { (sec.steps || []).forEach(function (st) { steps.push(st.step); }); });
    if (!steps.length && r.instructions) steps = String(r.instructions).replace(/<\/(li|p)>/gi, "\n").replace(/<[^>]+>/g, "").split(/\n+/);
    m.strInstructions = steps.map(function (x) { return String(x).trim(); }).filter(Boolean).join("\n") || "See the original page for the method.";
    var cal = ((r.nutrition && r.nutrition.nutrients) || []).filter(function (n) { return n.name === "Calories"; })[0];
    if (cal) m.kcal = Math.round(cal.amount);
    cb(m);
  });
}
function spKeyPanel(q) {
  var d = $("rcDetail");
  d.innerHTML = '<h2>Online recipes</h2><div class="tags" style="font-size:18px;line-height:1.6">Search over a million recipes online, and keep the ones you like.<br>' +
    'It needs a free key from Spoonacular, once:<br>1. On your phone or PC, go to <b>spoonacular.com/food-api</b> and sign up (free, no card).<br>' +
    '2. Open your profile and copy the <b>API key</b>.<br>3. Type it in below.<br><small>The free plan allows a few dozen online searches a day. Saved recipes never count.</small></div>' +
    '<div style="display:flex;margin-top:16px"><input class="fdIn" id="spKeyIn" style="flex:1" placeholder="Your Spoonacular API key" value="' + esc(spKey()) + '" autocomplete="off" autocapitalize="off" spellcheck="false">' +
    '<button type="button" class="fdBtn" id="spKeySave" style="margin-left:12px">Save key</button></div>';
  d.style.display = "block"; d.scrollTop = 0;
  $("rcBack").textContent = "Back to the list"; $("rcBack").style.display = "";
  $("spKeySave").addEventListener("click", function () {
    var k = $("spKeyIn").value.replace(/\s+/g, "");
    if (k.length < 16) { toast("That key looks too short"); return; }
    try { localStorage.setItem("spKey", k); } catch (e) {}
    rcCloseDetail(); toast("Key saved"); if (q || $("rcQ").value) spSearch(q || $("rcQ").value);
  });
}

/* ---- recipe websites: browse, then Save recipe lifts the recipe off the page ---- */
var RC_SITES = [["BBC Good Food", "https://www.bbcgoodfood.com/search?q="], ["Allrecipes", "https://www.allrecipes.com/search?q="],
  ["Jamie Oliver", "https://www.jamieoliver.com/search/?s="], ["Google", "https://www.google.com/search?q="]];
if (S.country === "US" || S.country === "CA") RC_SITES.splice(0, 2, RC_SITES[1], RC_SITES[0]);
function rcOpenSite(url) {
  if (Native && Native.openRecipes) Native.openRecipes(url);
  else window.open(url);
}
function rcWebPanel() {
  var q = $("rcQ").value.trim(), d = $("rcDetail");
  d.innerHTML = '<h2>Recipe websites</h2><div class="tags" style="font-size:18px;line-height:1.6">Pick a site and find a recipe you like. Open it, then tap <b>Save recipe</b> at the bottom of the screen. ' +
    'It keeps just the recipe (no adverts) under <b>Saved recipes</b>, ready to use offline.</div>' +
    '<div style="display:flex;margin:16px 0"><input class="fdIn" id="rcWebQ" style="flex:1" placeholder="What are you after? e.g. slow cooker beef" value="' + esc(q) + '"></div>' +
    '<div class="acts">' + RC_SITES.map(function (s2, i) { return '<button type="button" class="fdBtn" data-site="' + i + '">' + s2[0] + "</button>"; }).join("") + "</div>";
  d.style.display = "block"; d.scrollTop = 0;
  $("rcBack").textContent = "Back to the list"; $("rcBack").style.display = "";
  d.querySelectorAll("[data-site]").forEach(function (b) {
    b.addEventListener("click", function () {
      var s2 = RC_SITES[+this.getAttribute("data-site")], w = $("rcWebQ").value.trim();
      if (s2[0] === "Google") w = (w || "") + " recipe";
      rcOpenSite(w ? s2[1] + encodeURIComponent(w) : s2[1].replace(/\/search.*$/, "/"));
    });
  });
}
function rcPlain(x) {
  var t = document.createElement("textarea"); t.innerHTML = String(x == null ? "" : x).replace(/<[^>]+>/g, " ");
  return t.value.replace(/\s+/g, " ").trim();
}
window.onWebRecipe = function (txt) {
  var r = null; try { r = typeof txt === "string" ? JSON.parse(txt) : txt; } catch (e) {}
  if (!r || !r.name) return "";
  var img = r.image; if (Array.isArray(img)) img = img[0]; if (img && typeof img === "object") img = img.url || img.contentUrl || "";
  var steps = [];
  (function walk(x) {
    if (!x) return;
    if (typeof x === "string") { rcPlain(x).split(/(?:\n|\.\s{2,})/).forEach(function (l) { if (l.trim()) steps.push(l.trim()); }); return; }
    if (Array.isArray(x)) { x.forEach(walk); return; }
    if (x.itemListElement) { if (x.name) steps.push(rcPlain(x.name) + ":"); walk(x.itemListElement); return; }
    if (x.text) steps.push(rcPlain(x.text));
  })(r.recipeInstructions);
  var hash = 0, u = String(r.__url || r.name); for (var i = 0; i < u.length; i++) hash = (hash * 31 + u.charCodeAt(i)) | 0;
  var first = function (v) { return Array.isArray(v) ? v[0] : v; };
  var mins = 0, tm = String(r.totalTime || r.cookTime || "").match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
  if (tm) mins = (+tm[1] || 0) * 60 + (+tm[2] || 0);
  var kc = r.nutrition && parseInt(String(r.nutrition.calories || "").replace(/[^0-9.]/g, ""), 10);
  var author = r.author; if (Array.isArray(author)) author = author[0]; if (author && typeof author === "object") author = author.name;
  var m = { idMeal: "web" + Math.abs(hash), strMeal: rcPlain(r.name), strMealThumb: img || "", strArea: rcPlain(first(r.recipeCuisine) || ""), strCategory: rcPlain(first(r.recipeCategory) || ""),
    strInstructions: steps.join("\n") || "See the original page for the method.", strSource: r.__url || "", credit: [author, r.__site].filter(Boolean).join(" · "),
    servings: rcPlain(first(r.recipeYield) || "").replace(/^(serves|makes)\s*/i, "") || "", mins: mins || "", kcal: kc > 0 && kc < 5000 ? kc : "" };
  (r.recipeIngredient || r.ingredients || []).slice(0, 60).forEach(function (l, i2) { m["strIngredient" + (i2 + 1)] = rcPlain(l); m["strMeasure" + (i2 + 1)] = ""; });
  RC.saved = RC.saved.filter(function (x) { return x.idMeal !== m.idMeal; });
  RC.saved.unshift(m); fdStore("rcSaved", RC.saved);
  return m.strMeal;
};
window.onRecipeBrowserClosed = function () {
  if (fdOpenScreen() !== "recipes") return;
  rcCloseDetail();
  if (RC.savedView) rcShowSaved(); else rcHome();
};
function rcCloseDetail() { $("rcDetail").style.display = "none"; rcBackName(); }
function rcHome() {               // what is there before anything has been looked for
  RC.list = []; rcClear(); rcChipOn(null);
  if (RC.saved.length) { rcShowList(RC.saved.slice(), "Your saved recipes \u00b7 or look for something new above"); return; }
  rcWhat("");
  $("rcList").innerHTML = '<div class="fdSteps"><b>1.</b> Type what you fancy, or tap a type of food.<br><b>2.</b> Pick a recipe website and open a recipe you like.<br><b>3.</b> Tap <b>Save recipe</b> at the bottom of the screen. Just the recipe is kept here, with no adverts.</div>';
}
function openRecipes() {
  fdShow("recipes"); rcBackName();
  if (BOOK) {
    if (!rcBookFresh()) rcBookFetch(null);
    if (!RC.list.length && !RC.savedView) { rcHome(); if (!RC.saved.length) rcFetch("filter.php?c=Chicken", function (m) { if (m && m.length && !RC.list.length && !RC.savedView) rcShowList(m, "Something to get you started"); }); }
  } else if (!RC.savedView && !RC.list.length) rcHome();
}
function rcBackName() { $("rcBack").style.display = extras.calories ? "" : "none"; $("rcBack").textContent = "Back to Food"; }
