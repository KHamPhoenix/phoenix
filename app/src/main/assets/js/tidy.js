/* Keeping the Portal quick: a cover while an app opens, and closing it again once it has been left (Closer.java does that part). */
function opening(name) { $("openingText").textContent = "Opening " + name + "\u2026"; $("opening").classList.add("on"); clearTimeout(opening.t); opening.t = setTimeout(openedNow, 7000); }
function openedNow() { clearTimeout(opening.t); $("opening").classList.remove("on"); }
function tidyRules() {      // told to the Android side whenever something changes
  if (!Native || !Native.closeRules) return;
  Native.closeRules(S.closeApps !== false, (S.keepOpen || []).join(","), inGroup("music").map(function (t) { return t.p || ""; }).filter(Boolean).join(","));
}
function addedApps() { return apps.filter(function (a) { return a.x; }).sort(function (a, b) { return a.n.localeCompare(b.n); }); }
function tidyPage() {
  var ready = Native && Native.closerOn && Native.closerOn(), list = addedApps(), keep = S.keepOpen || [];
  if (!ready) return "<p>Apps left running are the biggest thing that slows a Portal down. Phoenix can close each one when you leave it.</p><p><b>It isn't turned on yet.</b> Connect the Portal to your computer, open Phoenix Setup and click <b>Speed up</b>.</p>";
  return "<p>When you leave an app and come back here, Phoenix closes it behind a short \u201CClosing\u2026\u201D screen, so nothing is left running. Music apps are left alone while they are playing.</p>" +
    '<div class=pick><button id="tdOn" class="' + (S.closeApps !== false ? "on" : "") + '">Close apps when I leave them: ' + (S.closeApps !== false ? "on" : "off") + "</button></div>" +
    (S.closeApps !== false && list.length ? "<h3>Leave these running</h3><p class=dim>For an app that needs to send you messages or alerts. Everything not picked is closed.</p><div class=pick>" + list.map(function (a) {
      return '<button data-keep="' + esc(a.p) + '" class="' + (keep.indexOf(a.p) >= 0 ? "on" : "") + '">' + esc(a.n) + "</button>"; }).join("") + "</div>" : "");
}
function tidyTap(e) {
  var b = e.target.closest("button"), k = S.keepOpen = S.keepOpen || [], p; if (!b) return;
  if (b.id === "tdOn") S.closeApps = S.closeApps === false; else if ((p = b.dataset.keep)) { if (k.indexOf(p) < 0) k.push(p); else k.splice(k.indexOf(p), 1); } else return;
  save(); tidyRules(); paintSetup();
}
