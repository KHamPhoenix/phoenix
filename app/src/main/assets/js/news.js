/* News headlines along the bottom of the home screen. Each comes straight from the news service's own public feed to this screen, with its
   wording untouched and its name beside it, and opens on the service's own website. Off until somebody picks a service. */
var NEWS = [
  { id: "bbc", n: "BBC News", c: ["GB"], u: "https://feeds.bbci.co.uk/news/rss.xml" },
  { id: "sky", n: "Sky News", c: ["GB", "IE"], u: "https://feeds.skynews.com/feeds/rss/home.xml" },
  { id: "guk", n: "The Guardian UK", c: ["GB"], u: "https://www.theguardian.com/uk/rss" },
  { id: "npr", n: "NPR", c: ["US"], u: "https://feeds.npr.org/1001/rss.xml" },
  { id: "gus", n: "The Guardian US", c: ["US"], u: "https://www.theguardian.com/us/rss" },
  { id: "abc", n: "ABC News Australia", c: ["AU"], u: "https://www.abc.net.au/news/feed/51120/rss.xml" },
  { id: "gau", n: "The Guardian Australia", c: ["AU"], u: "https://www.theguardian.com/au/rss" },
  { id: "rnz", n: "RNZ", c: ["NZ"], u: "https://www.rnz.co.nz/rss/national.xml" },
  { id: "bbw", n: "BBC World", c: [], u: "https://feeds.bbci.co.uk/news/world/rss.xml" },
  { id: "gin", n: "The Guardian International", c: [], u: "https://www.theguardian.com/international/rss" }
];
var news = { got: {}, bad: {}, list: [], i: 0, timer: 0, shown: "" };
function newsAll() { return NEWS.concat((S.newsOwn || []).map(function (o) { return { id: o.u, n: o.n, c: [], u: o.u, own: true }; })); }
function newsPicked() { var on = S.news || []; return newsAll().filter(function (s) { return on.indexOf(s.id) >= 0; }); }
function plainText(t) { var d = new DOMParser().parseFromString(String(t || ""), "text/html"); return (d.body.textContent || "").replace(/\s+/g, " ").trim(); }
function newsRead(xml) {             // RSS or Atom. Null if it is neither
  var d = new DOMParser().parseFromString(String(xml || "").replace(/^\s+/, ""), "text/xml"), out = [];
  if (d.getElementsByTagName("parsererror").length || !/^(rss|rdf:RDF|feed)$/i.test(d.documentElement.nodeName)) return null;
  var items = d.getElementsByTagName("item"); if (!items.length) items = d.getElementsByTagName("entry");
  for (var i = 0; i < items.length && out.length < 25; i++) {
    var kids = items[i].childNodes, o = { t: "", u: "", at: 0 };
    for (var k = 0; k < kids.length; k++) {
      var e = kids[k], n = e.nodeName;
      if (n === "title" && !o.t) o.t = plainText(e.textContent);
      else if (n === "link" && !o.u) o.u = (e.textContent || e.getAttribute("href") || "").trim();
      else if (/^(pubDate|updated|published|dc:date)$/.test(n) && !o.at) o.at = Date.parse(e.textContent) || 0;
    }
    if (o.t && /^https?:\/\//.test(o.u)) out.push(o);
  }
  return out;
}
function loadNews(cb) {
  var todo = newsPicked(), left = todo.length; if (!left) { newsMix(); if (cb) cb(); return; }
  todo.forEach(function (s) {
    httpGet(s.u, function (t) {
      var r = t && newsRead(t);
      if (r && r.length) { news.got[s.id] = { at: Date.now(), items: r }; delete news.bad[s.id]; } else news.bad[s.id] = true;
      if (!--left) { newsMix(); if (cb) cb(); }
    });
  });
}
function newsMix() {                 // one from each service in turn. Nothing over two days old, or from a feed that stopped answering six hours ago
  var now = Date.now(), lists = newsPicked().map(function (s) {
    var g = news.got[s.id]; if (!g || now - g.at > 6 * 3600000) return [];
    return g.items.filter(function (o) { return !o.at || now - o.at < 48 * 3600000; }).map(function (o) { return { t: o.t, u: o.u, at: o.at, s: s.n }; });
  });
  news.list = []; for (var i = 0; i < 25; i++) lists.forEach(function (l) { if (l[i]) news.list.push(l[i]); });
  paintNews();
}
function paintNews() {
  var box = $("news"), on = news.list.length > 0, was = box.classList.contains("on"), key = S.newsMove + news.list.slice(0, 12).map(function (o) { return o.t; }).join("|");
  box.classList.toggle("on", on); if (was !== on) setTimeout(function () { VL.changed(); sizeSky(); renderUpcoming(); }, 60);
  if (!on) { clearInterval(news.timer); news.timer = 0; news.shown = ""; return; }
  if (key === news.shown) return;
  news.shown = key; clearInterval(news.timer); news.timer = 0; news.i = 0;
  function one(o) { return "<span><i>" + esc(o.s) + "</i>" + esc(o.t) + "</span>"; }
  if (S.newsMove === "scroll") {
    var run = news.list.slice(0, 12).map(one).join("");
    $("nwRun").className = "run"; $("nwRun").innerHTML = "<div>" + run + "</div><div aria-hidden=true>" + run + "</div>";       // twice, so it joins up with itself
    $("nwRun").style.animationDuration = Math.max(20, Math.round($("nwRun").firstChild.offsetWidth / 65)) + "s";
  } else {
    var turn = function () { $("nwRun").className = ""; $("nwRun").innerHTML = one(news.list[news.i++ % Math.min(20, news.list.length)]); void $("nwRun").offsetWidth; $("nwRun").className = "one"; };
    $("nwRun").style.animationDuration = "";
    turn(); news.timer = setInterval(function () { if (!newsRest()) turn(); }, 9000);
  }
}
function newsRest() { return standby.on || !!document.querySelector(".screen.open") || !!(Native && !Native.inFront()); }
setInterval(function () { $("news").classList.toggle("rest", newsRest()); }, 1000);      // no moving while it can't be seen
function ago(at) { var m = Math.round((Date.now() - at) / 60000); return !at || m < 0 ? "" : m < 2 ? "just now" : m < 60 ? m + " minutes ago" : m < 120 ? "1 hour ago" : m < 1440 ? Math.floor(m / 60) + " hours ago" : "yesterday"; }
function openNews() {
  $("nwList").innerHTML = news.list.slice(0, 40).map(function (o, i) { return '<button data-n="' + i + '"><b>' + esc(o.t) + "</b><small>" + esc(o.s) + (ago(o.at) ? ", " + ago(o.at) : "") + "</small></button>"; }).join("");
  openScreen("newsScreen"); $("nwList").scrollTop = 0;
}
$("news").onclick = openNews;
$("nwList").onclick = function (e) { var b = e.target.closest("[data-n]"); if (b) goTo(news.list[+b.dataset.n].u); };
$("nwPick").onclick = function () { openSetup("news", false); };

function newsPage() {
  var on = S.news || [], here = function (s) { return s.c.indexOf(S.country) >= 0; }, all = newsAll().slice().sort(function (a, b) { return here(b) - here(a); });
  return "<p>The latest headlines along the bottom of the home screen. Tap them for the full list, and a headline to read the story. Pick up to three.</p><div class=pick>" + all.map(function (s) {
    return '<button data-news="' + esc(s.id) + '" class="' + (on.indexOf(s.id) >= 0 ? "on" : "") + '">' + esc(s.n) + (on.indexOf(s.id) >= 0 && news.bad[s.id] && !news.got[s.id] ? " (not answering)" : "") + "</button>"; }).join("") + "</div>" +
    "<h3>How they move</h3><div class=pick>" + [["scroll", "Scroll along"], ["one", "One at a time"]].map(function (m) { return '<button data-nmove="' + m[0] + '" class="' + (S.newsMove === m[0] ? "on" : "") + '">' + m[1] + "</button>"; }).join("") + "</div>" +
    "<h3>Another news service</h3><p class=dim>Many have a headline feed, called RSS. Search for its name and \u201CRSS\u201D, then type the address here.</p>" +
    '<div class="row"><input id="nwUrl" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://"><button id="nwAdd" class="main">Add</button></div>' +
    (S.newsOwn || []).map(function (o, i) { return '<p><button class="pill" data-nun="' + i + '">Remove ' + esc(o.n) + "</button></p>"; }).join("");
}
function newsSaved() { save(); if (!$("setup").classList.contains("open") || at.step !== "news") return; paintSetup(); }
function newsTap(e) {
  var b = e.target.closest("button"), on = S.news = S.news || [], id, i; if (!b) return;
  if ((id = b.dataset.news)) {
    i = on.indexOf(id);
    if (i >= 0) on.splice(i, 1); else if (on.length >= 3) { toast("Three is the most. Tap one to take it off first."); return; } else on.push(id);
    newsSaved(); loadNews(function () { newsSaved(); var s = newsAll().filter(function (x) { return x.id === id; })[0]; if (i < 0 && s && news.bad[id]) toast(s.n + " isn't answering at the moment. It will be tried again."); });
  } else if (b.dataset.nmove) { S.newsMove = b.dataset.nmove; newsSaved(); paintNews(); }
  else if (b.dataset.nun) { var o = S.newsOwn.splice(+b.dataset.nun, 1)[0]; S.news = on.filter(function (x) { return x !== o.u; }); newsSaved(); loadNews(); }
  else if (b.id === "nwAdd") {
    var u = $("nwUrl").value.trim(); if (u && !/^https?:\/\//i.test(u)) u = "https://" + u;
    if (!/^https?:\/\/[^\s\/]+\.[^\s]+$/i.test(u)) { toast("Type the feed's whole address"); return; }
    if (newsAll().some(function (s) { return s.u === u; })) { toast("That one is already in the list"); return; }
    $("nwUrl").blur(); toast("Checking it\u2026");
    httpGet(u, function (t) {
      var r = t && newsRead(t), d, n = ""; if (!r || !r.length) { toast(t ? "That page isn't a headline feed. Look for one that says RSS." : "Couldn't reach that address"); return; }
      d = new DOMParser().parseFromString(t.replace(/^\s+/, ""), "text/xml").getElementsByTagName("title")[0]; n = plainText(d && d.textContent).split(/ [|\u2013-] /)[0].slice(0, 32) || host(u);
      S.newsOwn = (S.newsOwn || []).concat([{ n: n, u: u }]); if (S.news.length < 3) S.news.push(u);
      newsSaved(); loadNews(); toast(n + " added");
    });
  }
}
loadNews(); setInterval(function () { loadNews(); }, 900000);
