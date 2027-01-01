/* Original pixel-art characters crossing the screen and getting into battles. Each thing that happens calls snd(), which
   is where the arcade gets its sound effects from: see sound.js. */
var FX = (function () {
  function snd(k, x, big) { if (window.Sfx) Sfx.play(k, W ? x / W : .5, big); }
  var PAL = { w: "#FFFFFF", c: "#21F3FF", p: "#FF2E97", y: "#FFE53B", o: "#FF8A3D", g: "#5FE08A", G: "#2FA45A", v: "#B266FF", k: "#1A0B3D",
              b: "#4DB8FF", r: "#FF3B3B", s: "#9AA4C8", d: "#5B6488", n: "#3A4066", f: "#F2C9A0", z: "#8C93B8", B: "#FF3B3B", u: "#4DB8FF", Y: "#FFC93B" };
  var S = {
    blob: [[".....w.....", "....ggg....", "..ggggggg..", ".gggwwwggg.", ".ggwwkwwgg.", ".gggwwwggg.", "ggggggggggg", "g.g.g.g.g.g", ".g...g...g."],
           [".....w.....", "....ggg....", "..ggggggg..", ".gggwwwggg.", ".ggwwkwwgg.", ".gggwwwggg.", "ggggggggggg", ".g.g.g.g.g.", "g...g...g.."]],
    ufo: [["......cccc......", "....cwwwwwwc....", "..vvvvvvvvvvvv..", ".vyvvyvvyvvyvvv.", "..vvvvvvvvvvvv..", "....p......p...."],
          ["......cccc......", "....cwwwwwwc....", "..vvvvvvvvvvvv..", ".vvyvvyvvyvvyvv.", "..vvvvvvvvvvvv..", "....p......p...."]],
    rocket: [["...w...", "..www..", "..wcw..", "..wcw..", "..www..", "..www..", ".pwwwp.", "pp.w.pp", "...o...", "..oyo..", "...o..."],
             ["...w...", "..www..", "..wcw..", "..wcw..", "..www..", "..www..", ".pwwwp.", "pp.w.pp", "..oyo..", "...o...", "..o.o.."]],
    robot: [["...cccc...", "...ckkc...", "...cccc...", "....cc....", ".cccccccc.", ".c.cyyc.c.", ".c.cccc.c.", "...cccc...", "...c..c...", "..cc..cc.."],
            ["...cccc...", "...ckkc...", "...cccc...", "....cc....", ".cccccccc.", "c..cyyc..c", "...cccc...", "...cccc...", "..c....c..", ".cc....cc."]],
    ninja: [["....vvv...", "...vwwvv..", "....vvv.pp", "...vvvvv.p", "..v.vvv.v.", "....vvv...", "...vv.vv..", "..vv...vv."],
            ["....vvv...", "...vwwvv.p", "....vvv.p.", "...vvvvv..", "...vvvvv..", "....vvv...", "....vvv...", "....v.vv.."]],
    astro: [["...wwww...", "..wccccw..", "..wcccbw..", "..wwwwww..", ".wwwwwwww.", "w.wwppww.w", "..wwwwww..", "..ww..ww..", "..ww..ww.."]],
    car: [["........pppppppp........", "......ppcccccccpp.......", "..ppppppppppppppppppppp..", "pppppppppppppppppppppppy", "ppwwpppppppppppppppwwppp", "..kk..............kk...."]],
    bike: [["......vv......", ".....vvvc.....", "....vvvv......", "...cccccccc...", ".kk.cccccy.kk.", "k..k......k..k", ".kk........kk."]],
    star: [["..w..", "..w..", "wwwww", "..w..", "..w.."], [".....", "..w..", ".www.", "..w..", "....."]],
    tape: [["pppppppppppp", "pwwwwwwwwwwp", "pwkkwwwwkkwp", "pwkkwwwwkkwp", "pwwwwwwwwwwp", "ppppcccppppp"]],
    fly: [["vv...w...vv", "vyv..w..vyv", "vyyv.w.vyyv", ".vvvvwvvvv.", ".vyyvwvyyv.", "..vv.w.vv.."],
          ["...........", "..vv.w.vv..", "..vyvwvyv..", "..vvvwvvv..", "...vvwvv...", "....vw....."]],
    // attack helicopter (faces right)
    heli: [["wwwwwwwwwwwwwwwwwwwwwwww...", "...........ss............", "r..........ss............", "rr.....gggggggggg.........", ".rrgggggggggggggcccg......", "..r..gggggggggggcccggg....",
            ".....ggyygggggggggggggrr..", ".......ggggggggggggg......", "........s.........s.......", ".....ssssssssssssssss....."],
           [".....wwwwwwwwwwwwwww......", "...........ss............", "r..........ss............", "rr.....gggggggggg.........", ".rrgggggggggggggcccg......", "..r..gggggggggggcccggg....",
            ".....ggyygggggggggggggrr..", ".......ggggggggggggg......", "........s.........s.......", ".....ssssssssssssssss....."]],
    // giant robot (walks, eye laser)
    mech: [["....cccccccc....", "....cwwccwwc....", "....cccccccc....", "......cccc......", "..cccccccccccc..", ".cccvvccccvvccc.", "cc.cccccccccc.cc", "cc.ccyyccyycc.cc",
            "cc.cccccccccc.cc", "rr..cccccccc..rr", "rr..cccccccc..rr", "....ccc..ccc....", "....ccc..ccc....", "....ccc..ccc....", "...cccc..cccc...", "..ccccc..ccccc.."],
           ["....cccccccc....", "....cwwccwwc....", "....cccccccc....", "......cccc......", "..cccccccccccc..", ".cccvvccccvvccc.", "cc.cccccccccc.cc", "cc.ccyyccyycc.cc",
            "cc.cccccccccc.cc", "rr..cccccccc..rr", "rr..cccccccc..rr", "....ccc..ccc....", "...ccc....ccc...", "...ccc....ccc...", "..cccc....cccc..", "..cccc....cccc.."]],
    // dragon (faces right, flaps)
    dragon: [["....vv......................", "...vvvv.....................", "..vvvvvv....................", ".vvvvvvvv...................", "....vvvvvv...........ppp....",
              ".....vvvvvvp........ppwpp...", "......pppppppppppppppppppyy.", "ppp..ppppppppppppppppp..yy..", "..pppppppppppppppppp.........", "........pp....pp.............", ".......pp....pp.............."],
             ["............................", "............................", "............................", "............................", ".....................ppp....",
              "....................ppwpp...", "......pppppppppppppppppppyy.", "ppp..pppppppppppppppppp.yy..", "..pppppppvvvvvvvppp.........", "........vvvvvvvv....pp......", ".......vvvvvv.....pp........",
              "......vvvv...................", ".....vv......................"]],
    // little army man with a rifle (faces right)
    soldier: [["...GG.....", "..GGGG....", "...GG.....", "..GGGGG...", ".G.GGGsssss", "...GGG....", "...G.G....", "..GG.GG..."],
              ["...GG.....", "..GGGG....", "...GG.....", "..GGGGG...", ".G.GGGsssss", "...GGG....", "...GG.....", "...GGG...."]],
    tank: [["......GGGG.........", ".....GGGGGGsssssss.", "..GGGGGGGGGG.......", ".GGGGGGGGGGGGGGG...", "dddddddddddddddd...", "d.d.d.d.d.d.d.dd...", ".dddddddddddddd...."],
           ["......GGGG.........", ".....GGGGGGsssssss.", "..GGGGGGGGGG.......", ".GGGGGGGGGGGGGGG...", "dddddddddddddddd...", ".d.d.d.d.d.d.d.d...", ".dddddddddddddd...."]],
    gorilla: [["....zzzzzz....", "...zzffffzz...", "...zfrffrfz...", "...zzffffzz...", "..zzzzffzzzz..", ".zzzzzzzzzzzz.", "zzz.zzzzzz.zzz", "zz..zzzzzz..zz",
               "zz..zzzzzz..zz", "ff..zzzzzz..ff", "....zzz.zzz...", "...zzz...zzz..", "..fff.....fff."],
              ["ff..zzzzzz..ff", "zz.zzffffzz.zz", "zz.zfrffrfz.zz", ".zzzzffffzzzz.", "..zzzzffzzzz..", "...zzzzzzzz...", "...zzzzzzzz...", "....zzzzzz....",
               "....zzzzzz....", "....zzzzzz....", "....zzz.zzz...", "...zzz...zzz..", "..fff.....fff."]],
    boxer: [["...ff.......", "..ffff......", "...ff.......", ".BBffffBB...", ".BBffffBB...", "...ffff.....", "...uuuu.....", "...uuuu.....", "...f..f.....", "..ff..ff...."],
            ["...ff.......", "..ffff......", "...ff.......", ".BBfffffffBB", "...ffff...BB", "...ffff.....", "...uuuu.....", "...uuuu.....", "...f..f.....", "..ff..ff...."]],
    knight: [["...ppp.....", "..ssss.....", "..skks....w", "..ssss...w.", ".ssssss.w..", "s.ssssYw...", "..ssss.....", "..ssss.....", "..s..s.....", ".ss..ss...."],
             ["...ppp.....", "..ssss.....", "..skks.....", "..ssss.....", ".ssssssYwww", "s.ssss.....", "..ssss.....", "..ssss.....", "..s..s.....", ".ss..ss...."]],
    commando: [["..ddd.....", ".ddddd....", "..fff.....", "..GGG.....", ".GGGGGkkkk", ".GGGG.....", "..GGG.....", "..d.d.....", ".dd.dd...."],
               ["..ddd.....", ".ddddd....", "..fff.....", "..GGG.....", ".GGGGGkkkk", ".GGGG.....", "..GGG.....", "..dd......", "..ddd....."]],
    fireman: [["..rrr...", ".rrrrr..", "..fff...", "..YYY...", ".YYYYYbb", ".YYYY...", "..YYY...", "..YYY...", "..Y.Y...", ".YY.YY.."],
              ["..rrr...", ".rrrrr..", "..fff...", "..YYY...", ".YYYYYbb", ".YYYY...", "..YYY...", "..YYY...", "..YY....", "..YYY..."]],
    engine: [["......wwwwwwwwwwwwwwww....", "....bw.w.w.w.w.w.w.w.w....", "rrrrrrrrrrrrrrrrrrrrrrrr..", "rrrrrrrrrrrrrrrrrrrrrcccr.", "rrwwrrwwrrwwrrwwrrrrrcccrr",
              "rrrrrrrrrrrrrrrrrrrrrrrrrr", "rrrrrrrrrrrrrrrrrrrrrrrrry", "..kkk..............kkk...."],
             ["......wwwwwwwwwwwwwwww....", "....pw.w.w.w.w.w.w.w.w....", "rrrrrrrrrrrrrrrrrrrrrrrr..", "rrrrrrrrrrrrrrrrrrrrrcccr.", "rrwwrrwwrrwwrrwwrrrrrcccrr",
              "rrrrrrrrrrrrrrrrrrrrrrrrrr", "rrrrrrrrrrrrrrrrrrrrrrrrry", "..kkk..............kkk...."]],
    witch: [["....v...........", "...vvv..........", "..vvvvv.........", ".vvvvvvvv.......", "....gg..........", "...vvvv.........", "..vvvvvv........", "yyyoooooooooooo.", "yyy.vv..........", "y....v.........."],
            ["....v...........", "...vvv..........", "..vvvvv.........", ".vvvvvvvv.......", "....gg..........", "...vvvv.........", "..vvvvvv........", "yyyoooooooooooo.", "yyy..vv.........", "yy....v........."]],
    wizard: [["....b.....", "...bbb...c", "..bbybb..o", ".bbbbbbb.o", "...fff...o", "...www..fo", "..bwwwb.bo", ".bbbwbbbbo", ".bbbbbb..o", ".bbbbbb..o", "bbbbbbbb.o", ".b.bb.b..."],
             ["....b.....", "...bbb..cc", "..bbybb..o", ".bbbbbbb.o", "...fff...o", "...www..fo", "..bwwwb.bo", ".bbbwbbbbo", ".bbbbbb..o", ".bbbbbb..o", "bbbbbbbb.o", "..bb.b...."]],
    // treaded robot with a cannon arm
    trackbot: [["....cccc......", "...cyyyyc.....", "...cccccc.....", ".....cc.......", "..cccccccssss.", "..cpcccpc.....", "..cccccccc....", ".dddddddddd...", "d.d.d.d.d.d...", ".dddddddddd..."],
               ["....cccc......", "...cyyyyc.....", "...cccccc.....", ".....cc.......", "..cccccccssss.", "..cpcccpc.....", "..cccccccc....", ".dddddddddd...", ".d.d.d.d.d.d..", ".dddddddddd..."]],
    // dome-headed spider robot
    spiderbot: [["....ccccc....", "...cwwwwwc...", "...cwcpcwc...", "...ccccccc...", "..c.ccccc.c..", ".c..c...c..c.", "c..c.....c..c", "c.........c.."],
                ["....ccccc....", "...cwwwwwc...", "...cwcpcwc...", "...ccccccc...", "..c.ccccc.c..", "..c.c...c.c..", ".c.c.....c.c.", ".c.........c."]],
    // tall claw robot
    clawbot: [[".....ppp.....", "....pyyyp....", "....ppppp....", "......p......", "..ppppppppp..", ".pp.ppppp.pp.", "pp..pcccp..pp", "w...ppppp...w", "....pp.pp....", "....pp.pp....", "...ppp.ppp..."],
              [".....ppp.....", "....pyyyp....", "....ppppp....", "......p......", "..ppppppppp..", ".pp.ppppp.pp.", ".pp.pcccp.pp.", ".w..ppppp..w.", "....pp.pp....", "...pp...pp...", "..ppp...ppp.."]],
    // big-headed grey alien with a ray gun
    grey: [["..ssssss..", ".ssssssss.", "sskksskkss", "sskksskkss", ".ssssssss.", "..ssssss..", "....ss....", "..ssssssgg", ".s.ssss...", "...s..s...", "..ss..ss.."],
           ["..ssssss..", ".ssssssss.", "sskksskkss", "sskksskkss", ".ssssssss.", "..ssssss..", "....ss....", "..ssssssgg", ".s.ssss...", "...ss.....", "...sss...."]],
    // floating squid alien
    squid: [["...vvvvv...", "..vvvvvvv..", ".vvwkvwkvv.", ".vvvvvvvvv.", "..vvvvvvv..", ".v.v.v.v.v.", "v..v.v.v..v", "...v...v..."],
            ["...vvvvv...", "..vvvvvvv..", ".vvwkvwkvv.", ".vvvvvvvvv.", "..vvvvvvv..", "..v.v.v.v..", ".v.v...v.v.", "v...v.v...v"]],
    // armoured crab alien
    crab: [["r.........r", "rr.......rr", ".r.rrrrr.r.", "..rrwrwrr..", ".rrrrrrrrr.", "r.rrrrrrr.r", "..r.r.r.r..", ".r.r...r.r."],
           [".r.......r.", "rr.......rr", "r..rrrrr..r", "..rrwrwrr..", ".rrrrrrrrr.", "r.rrrrrrr.r", ".r.r.r.r.r.", "r...r.r...r"]],
    // bomber plane
    bomber: [["..........ss..........", ".........ssss.........", "ss.....ssssssss.......", "sss.ssssssssssssccs...", "ssssssssssssssssssssss", "sss.ssssssssssssss....", "ss......ssssssss......", ".........ssss........."]],
    bomb: [[".s.", "sss", "sks", "sss", ".r."]],
    // monster truck
    truck: [["......ooooooo.......", ".....occcccco.......", "oooooooooooooooooo..", "oyoooooooooooooooooo", "ooooooooooooooooooy.", "..kkk..........kkk..", ".kkkkk........kkkkk.", ".kkkkk........kkkkk.", "..kkk..........kkk.."]],
    // original superheroes: a caped flyer, a speedster and a strongman
    capehero: [["....ff.....", "...ffff....", "....ff.....", "rrbbbbbb...", "rrrbbybbbff", "rrrrbbbb...", ".rrrbbbb...", "..rrbbbb...", "....b..b...", "....b..b..."]],
    speedhero: [["...yy...", "..yyyy..", "...ff...", "..yyyy.y", ".y.rry.y", "...yyy..", "..y..y..", ".y....y."],
                ["...yy...", "..yyyy..", "...ff...", "y.yyyy..", "y.yrry..", "...yyy..", "...yy...", "...y.y.."]],
    stronghero: [["....kkk.....", "...kffffk...", "....fff.....", "..ggggggg...", ".ffgyyyggff.", "ff.ggggg..ff", "ff.ggggg..ff", "...kkkkk....", "...kk.kk....", "..kkk.kkk..."],
                 ["....kkk.....", "...kffffk...", "....fff.....", "..ggggggg...", "ffggyyyggff.", "...ggggg....", "...ggggg....", "...kkkkk....", "...kk.kk....", "..kkk.kkk..."]],
    jet: [["...........ss.......", "..........sss.......", "ss......ssssss......", "sssssssssssscccss...", "osssssssssssssssssss", "ss......ssssss......", "..........sss.......", "...........ss......."]]
  };
  var GLOW = { blob: "#5FE08A", ufo: "#B266FF", rocket: "#FF2E97", robot: "#21F3FF", ninja: "#B266FF", astro: "#21F3FF", car: "#FF2E97", bike: "#21F3FF",
               star: "#FFFFFF", tape: "#FF2E97", fly: "#B266FF", heli: "#5FE08A", mech: "#21F3FF", dragon: "#FF2E97", soldier: "#5FE08A", tank: "#5FE08A", jet: "#9AA4C8",
               gorilla: "#C9CCE8", boxer: "#FF3B3B", knight: "#C9CCE8", commando: "#FF8A3D", fireman: "#FFC93B", engine: "#FF3B3B", witch: "#5FE08A", wizard: "#4DB8FF",
               trackbot: "#21F3FF", spiderbot: "#B266FF", clawbot: "#FF2E97", grey: "#5FE08A", squid: "#B266FF", crab: "#FF3B3B",
               bomber: "#9AA4C8", bomb: "#FF8A3D", truck: "#FF8A3D", capehero: "#4DB8FF", speedhero: "#FFE53B", stronghero: "#5FE08A" };
  /* colour schemes, so the army isn't all green and the robots aren't all blue */
  var VARIANT = {
    trackbot: { c: ["#21F3FF", "#FFE53B", "#FF8A3D", "#C9CCE8"] },
    spiderbot: { c: ["#B266FF", "#21F3FF", "#5FE08A", "#FF2E97"] },
    clawbot: { p: ["#FF2E97", "#FF8A3D", "#4DB8FF", "#5FE08A"] },
    grey: { s: ["#9AA4C8", "#5FE08A", "#B266FF"] },
    squid: { v: ["#B266FF", "#21F3FF", "#FF2E97", "#5FE08A"] },
    crab: { r: ["#FF3B3B", "#FF8A3D", "#21F3FF", "#FFE53B"] },
    truck: { o: ["#FF8A3D", "#FF2E97", "#5FE08A", "#21F3FF", "#FFE53B"] },
    capehero: { b: ["#FF8A3D", "#C9CCE8", "#3DF5D0"], r: ["#B266FF", "#FFFFFF", "#21F3FF"], y: ["#1A0B3D"] },
    stronghero: { g: ["#5FE08A", "#FF2E97", "#21F3FF"] },
    soldier: { G: ["#5FE08A", "#C9A46B", "#4DB8FF", "#FF3B3B", "#B266FF", "#9AA4C8", "#FFE53B"] },
    commando: { G: ["#5FE08A", "#C9A46B", "#9AA4C8", "#3DF5D0"], d: ["#5B6488", "#2FA45A", "#8C6A3C"] },
    tank: { G: ["#5FE08A", "#C9A46B", "#9AA4C8", "#4DB8FF", "#FF8A3D"] },
    robot: { c: ["#21F3FF", "#FF2E97", "#FFE53B", "#5FE08A", "#FF8A3D", "#B266FF"] },
    mech: { c: ["#21F3FF", "#FF2E97", "#FFE53B", "#5FE08A", "#FF8A3D", "#C9CCE8"] },
    blob: { g: ["#5FE08A", "#FF2E97", "#21F3FF", "#FF8A3D", "#B266FF"] },
    dragon: { p: ["#FF2E97", "#5FE08A", "#FF3B3B", "#21F3FF", "#FFE53B"], v: ["#B266FF", "#FF8A3D", "#4DB8FF"] },
    ninja: { v: ["#B266FF", "#FF3B3B", "#4DB8FF", "#5B6488", "#5FE08A"] },
    car: { p: ["#FF2E97", "#FF3B3B", "#FFE53B", "#21F3FF", "#B266FF", "#FFFFFF"] },
    bike: { c: ["#21F3FF", "#FF2E97", "#5FE08A", "#FFE53B"], v: ["#B266FF", "#FF3B3B"] },
    ufo: { v: ["#B266FF", "#5FE08A", "#FF2E97", "#FF8A3D"] },
    heli: { g: ["#5FE08A", "#C9A46B", "#9AA4C8", "#4DB8FF"] },
    gorilla: { z: ["#8C93B8", "#C08050", "#B266FF", "#5B6488"] },
    boxer: { B: ["#FF3B3B", "#4DB8FF", "#FFE53B", "#5FE08A"], u: ["#4DB8FF", "#FF3B3B", "#FFFFFF", "#B266FF", "#FFE53B"], f: ["#F2C9A0", "#C08050", "#8C5A3C"] },
    knight: { s: ["#C9CCE8", "#FFC93B", "#FF3B3B", "#21F3FF", "#5B6488"], p: ["#FF2E97", "#4DB8FF", "#FFE53B", "#5FE08A"] },
    wizard: { b: ["#4DB8FF", "#B266FF", "#FF3B3B", "#5FE08A", "#FF8A3D"], c: ["#21F3FF", "#FFE53B", "#FF2E97"] },
    witch: { v: ["#B266FF", "#5B6488", "#FF2E97", "#3DF5D0"] }
  };
  function pickSwap(name) {
    var v = VARIANT[name], out = null;
    if (!v) return null;
    out = {}; for (var key in v) out[key] = v[key][Math.floor(Math.random() * v[key].length)];
    return out;
  }
  for (var k in S) S[k] = S[k].map(function (f) {   // pad every frame to the same width and height
    var w = 0, h = 0; S[k].forEach(function (g) { h = Math.max(h, g.length); g.forEach(function (r) { w = Math.max(w, r.length); }); });
    var out = f.map(function (r) { while (r.length < w) r += "."; return r; });
    while (out.length < h) out.unshift(new Array(w + 1).join("."));
    return out;
  });
  var cache = {};
  function sprite(name, frame, px, flip, swap) {   // drawn once with a neon glow, then reused
    var key = name + frame + px + flip + (swap ? JSON.stringify(swap) : "");
    if (cache[key]) return cache[key];
    var rows = S[name][frame], w = rows[0].length, h = rows.length, pad = 12;
    var cv = document.createElement("canvas"); cv.width = w * px + pad * 2; cv.height = h * px + pad * 2;
    var x = cv.getContext("2d");
    var first = swap ? swap[Object.keys(swap)[0]] : null;
    x.shadowColor = name === "blackheli" ? "#FF3B3B" : first || GLOW[name]; x.shadowBlur = 10;
    for (var r = 0; r < h; r++) for (var c = 0; c < w; c++) {
      var ch = rows[r][flip ? w - 1 - c : c];
      if (ch === "." || !PAL[ch]) continue;
      x.fillStyle = swap && swap[ch] ? swap[ch] : PAL[ch]; x.fillRect(pad + c * px, pad + r * px, px, px);
    }
    cv.pad = pad;
    return (cache[key] = cv);
  }
  var cv = $("fx"), ctx = cv.getContext("2d"), live = [], shots = [], parts = [], rings = [], last = 0, nextAt = 0, W = 0, H = 0;
  function size() { W = cv.width = window.innerWidth; H = cv.height = window.innerHeight; }
  window.addEventListener("resize", size); size();
  var tall = function () { return document.body.className.indexOf("portrait") >= 0; };
  var horizon = function () { return H * (tall() ? 0.72 : 0.66); };
  var ground = function () { return H - footH() - 10; };          // just above the button hints
  var sky = function (f) {   // open sky between the signs and the horizon
    var top = H * .12;
    var bot = horizon() - 90; if (bot - top < 80) top = bot - 80;
    return top + f * (bot - top);
  };
  var side = function () { return Math.random() < .5 ? 1 : -1; };
  var edge = function (d, w) { return d > 0 ? -w : W + 20; };

  /* ---- explosions: pixel bursts and a shock ring ---- */
  var BOOM = ["#FFFFFF", "#FFE53B", "#FF8A3D", "#FF3B3B", "#FF2E97"];
  function boom(x, y, big) {
    snd("boom", x, big);
    var n = big ? 46 : 22, sp = big ? 260 : 150;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = sp * (.25 + Math.random());
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (big ? 60 : 30), t: 0, life: .5 + Math.random() * .6,
                   c: BOOM[Math.floor(Math.random() * BOOM.length)], s: (big ? 7 : 5) * (Math.random() < .3 ? 2 : 1) });
    }
    rings.push({ x: x, y: y, t: 0, life: big ? .55 : .4, r: big ? 120 : 60 });
  }
  function shoot(x, y, vx, vy, c, len, hitY, big) { snd(big ? "shell" : c === "#FFE53B" ? "gun" : "zap", x); shots.push({ x: x, y: y, vx: vx, vy: vy, c: c, len: len || 10, hitY: hitY, big: big }); }

  /* ---- what can come along ---- */
  /* ---- who fights whom ---- */
  var SIDE = { soldier: "army", commando: "army", tank: "army", heli: "army", jet: "army",
               mech: "monster", gorilla: "monster", dragon: "monster", blob: "monster", robot: "monster", ufo: "monster",
               wizard: "magic", witch: "magic",
               trackbot: "monster", spiderbot: "monster", clawbot: "monster", grey: "monster", squid: "monster", crab: "monster",
               bomber: "army", truck: "army", capehero: "hero", speedhero: "hero", stronghero: "hero" };
  // heroes and the army are on the same team
  function enemies(a, b) { if (!a || !b || a === b) return false; if ((a === "hero" && b === "army") || (a === "army" && b === "hero")) return false; return true; }
  var HP = { soldier: 1, commando: 2, tank: 6, heli: 5, jet: 2, trackbot: 5, spiderbot: 4, clawbot: 6, grey: 2, squid: 3, crab: 4,
               bomber: 6, truck: 7, capehero: 8, speedhero: 5, stronghero: 10, mech: 14, gorilla: 12, dragon: 8, blob: 2, robot: 3, ufo: 5, wizard: 3, witch: 2 };
  var GROUNDLING = { soldier: 1, commando: 1, wizard: 1, blob: 1, robot: 1, tank: 1, trackbot: 1, spiderbot: 1, grey: 1, crab: 1, clawbot: 1 };
  function box(o) { var img = sprite(o.n, 0, o.px, !!o.flip, o.swap), p = img.pad || 12; return { x: o.x + p, y: o.y + p, w: img.width - 2 * p, h: img.height - 2 * p }; }
  function mid(o) { var b = box(o); return [b.x + b.w / 2, b.y + b.h / 2]; }
  function foes(o) {
    var me = SIDE[o.n]; if (!me) return [];
    return live.filter(function (e) { return e !== o && !e.dead && !(e.delay > 0) && SIDE[e.n] && enemies(SIDE[e.n], me) && !e.held && !e.thrown && !e.abduct && e.squash === undefined && e.x > -60 && e.x < W - 20; });
  }
  function nearest(o, list, range) {
    var m = mid(o), best = null, bd = range || 900;
    (list || foes(o)).forEach(function (e) { var c = mid(e), d = Math.abs(c[0] - m[0]) + Math.abs(c[1] - m[1]) * .5; if (d < bd) { bd = d; best = e; } });
    return best;
  }
  function hurt(t, dmg, x, y) {
    if (!t || t.dead) return;
    t.hp -= dmg; t.hitT = .12; snd("hit", x);
    spark(x, y, ["#FFFFFF", "#FFE53B"]);
    if (t.hp <= 0) kill(t);
  }
  function kill(t) {
    if (t.dead) return;
    t.dead = true;
    var b = box(t), big = b.w > 110;
    boom(b.x + b.w / 2, b.y + b.h / 2, true);
    if (big) for (var i = 1; i < 4; i++) (function (i) { setTimeout(function () { boom(b.x + Math.random() * b.w, b.y + Math.random() * b.h, i === 3); }, i * 160); })(i);
    if (t.holding) { t.holding.held = null; t.holding = null; }
  }
  var PASS = { jet: "jet", car: "car", bike: "car", truck: "truck", ufo: "ufo", rocket: "liftoff", engine: "siren", heli: "rotor", dragon: "roar", gorilla: "roar", mech: "stomp", bomber: "jet", speedhero: "zip", capehero: "zip", star: "twinkle", witch: "twinkle" };   // what each one sounds like arriving
  function spread(o) {   // spread things out over the floor and sky, and let them drift up and down as they cross
    if (o.falling || o.state || o.life || o.px >= 8) return;
    var r = Math.random(), hz = horizon(), onFloor = o.y > hz - 40;
    if (onFloor && !o.keepLane) o.y -= r * Math.max(0, ground() - hz - 90) * .85;
    if (o.jumper) return;
    o.wander = onFloor ? 12 + Math.random() * 30 : 30 + Math.random() * 80;
    o.wf = .35 + Math.random() * .6; o.wp = Math.random() * 6.3;
  }
  function add(o) { if (PASS[o.n] && !(o.delay > .2)) snd(PASS[o.n], o.x < 0 ? 0 : W); spread(o); o.t = 0; o.hp = HP[o.n] || 1; o.y0 = o.y; o.vy = o.vy || 0; o.vx = o.vx || 0; o.px = o.px || 5; if (o.swap === undefined) o.swap = pickSwap(o.n); live.push(o); return o; }
  var SCENES = [
    // attack helicopter strafing the ground
    function (fd) { var d = fd || side(); add({ n: "heli", px: 5, x: edge(d, 160), y: sky(Math.random()), vx: d * 110, flip: d < 0, step: .06, bob: 10,
      act: function (o, dt) { o.gun = (o.gun || 0) - dt; if (o.gun <= 0 && o.x > W * .1 && o.x < W * .9) { o.gun = .12; var img = sprite(o.n, 0, o.px, o.flip);
        var gx = o.x + (o.flip ? 20 : img.width - 30), gy = o.y + img.height - 30; shoot(gx, gy, d * 260, 420, "#FFE53B", 12, ground() - 10 - Math.random() * 40); } } }); },
    // giant robot stomping along the horizon, eye laser
    function (fd) { var d = fd || side(); add({ n: "mech", px: 9, x: edge(d, 200), y: horizon() - 9 * 16 - 10, vx: d * 38, flip: d < 0, step: .45,
      act: function (o, dt) { o.las = (o.las || 2 + Math.random() * 2) - dt; if (o.las <= 0) { o.las = 2.5 + Math.random() * 2; var img = sprite(o.n, 0, o.px, o.flip);
        var ex = o.x + img.width / 2, ey = o.y + 12 + 9 * 1.5, tg = nearest(o, null, 1200);
        if (tg) { var c = mid(tg); snd("laser", ex); o.beam = { x: ex, y: ey, tx: c[0], ty: c[1], t: 0 }; boom(c[0], c[1], true); hurt(tg, 5, c[0], c[1]); }
        else { snd("laser", ex); o.beam = { x: ex, y: ey, tx: ex + d * (150 + Math.random() * 300), ty: ground() - 20, t: 0 }; boom(o.beam.tx, o.beam.ty, true); } } } }); },
    // dragon breathing fire
    function (fd) { var d = fd || side(); add({ n: "dragon", px: 5, x: edge(d, 160), y: sky(Math.random()), vx: d * 95, flip: d < 0, step: .28, bob: 16,
      act: function (o, dt) { o.fire = (o.fire || 1) - dt; if (o.fire < 0 && o.fire > -0.9) { snd("flame", o.x); var img = sprite(o.n, 0, o.px, o.flip);
        var mx = o.x + (o.flip ? 18 : img.width - 18), my = o.y + 12 + 6.5 * 5;
        for (var i = 0; i < 2; i++) parts.push({ x: mx, y: my, vx: d * (180 + Math.random() * 120), vy: (Math.random() - .3) * 60, t: 0, life: .45 + Math.random() * .3,
          c: ["#FFE53B", "#FF8A3D", "#FF3B3B", "#FFFFFF"][Math.floor(Math.random() * 4)], s: 6 }); }
        if (o.fire <= -0.9) o.fire = 1.2 + Math.random() * 1.5; } }); },
    // squad of army men advancing and firing, mortar hits ahead of them
    function (fd) { var d = fd || side(), y = ground() - 8 * 5 - 24 - Math.random() * Math.max(0, ground() - horizon() - 90) * .85;
      for (var i = 0; i < 3; i++) add({ n: "soldier", keepLane: true, px: 5, x: edge(d, 60) - d * i * 70, y: y, vx: d * 40, flip: d < 0, step: .2, delay: i * .3,
        act: function (o, dt) { o.cd = (o.cd === undefined ? 1 + Math.random() : o.cd) - dt;
          if (o.cd <= 0) { o.cd = .6 + Math.random() * 1.4; var img = sprite(o.n, 0, o.px, o.flip); var gx = o.x + (o.flip ? 12 : img.width - 12), gy = o.y + 12 + 4.5 * 5;
            shoot(gx, gy, d * 520, -10 + Math.random() * 20, "#FFE53B", 10); flash(gx, gy);
            if (Math.random() < .35) boom(gx + d * (220 + Math.random() * 260), ground() - 16 - Math.random() * 20, Math.random() < .3); } } }); },
    // tank rolling and firing shells
    function (fd) { var d = fd || side(); add({ n: "tank", px: 6, x: edge(d, 140), y: ground() - 7 * 6 - 24, vx: d * 50, flip: d < 0, step: .15,
      act: function (o, dt) { o.cd = (o.cd || 1.5) - dt; if (o.cd <= 0 && o.x > 0 && o.x < W) { o.cd = 2 + Math.random() * 2; var img = sprite(o.n, 0, o.px, o.flip);
        var gx = o.x + (o.flip ? 12 : img.width - 12), gy = o.y + 12 + 1.5 * 6; flash(gx, gy); shoot(gx, gy, d * 600, -140, "#FF8A3D", 8, ground() - 20, true); } } }); },
    // jets screaming over
    function (fd) { var d = fd || side(), y = sky(Math.random());
      for (var i = 0; i < 2; i++) add({ n: "jet", px: 4, x: edge(d, 120) - d * i * 90, y: y + i * 34, vx: d * 520, flip: d < 0, trail: "#9AA4C8" }); },
    function (fd) { var d = fd || side(); add({ n: "ufo", px: 5, x: edge(d, 120), y: sky(Math.random()), vx: d * (60 + Math.random() * 50), bob: 14, beam: true, step: .3 }); },
    function () { add({ n: "rocket", px: 5, x: W * (.1 + Math.random() * .8), y: H + 40, vx: (Math.random() - .5) * 40, vy: -(110 + Math.random() * 60), step: .1 }); },
    function (fd) { var d = fd || side(); add({ n: "robot", px: 5, x: edge(d, 80), y: horizon() - 64, vx: d * 45, flip: d < 0, step: .25 }); },
    function (fd) { var d = fd || side(); add({ n: "ninja", px: 5, x: edge(d, 80), y: ground() - 70, vx: d * 170, flip: d < 0, step: .1, hop: true }); },
    function (fd) { var d = fd || side(); add({ n: "blob", px: 5, x: edge(d, 80), y: horizon() - 58, vx: d * 55, flip: d < 0, step: .3 }); },
    function (fd) { var d = fd || side(); add({ n: "fly", px: 5, x: edge(d, 80), y: sky(Math.random()), vx: d * 80, step: .2, bob: 24 }); },
    function () { add({ n: "astro", px: 5, x: -70, y: sky(Math.random()), vx: 28, vy: 6, spin: true }); },
    function (fd) { var d = fd || side(); add({ n: "car", px: 5, x: edge(d, 160), y: ground() - 60, vx: d * (330 + Math.random() * 120), flip: d < 0, trail: "#FF2E97" }); },
    function (fd) { var d = fd || side(); add({ n: "bike", px: 5, x: edge(d, 100), y: ground() - 56, vx: d * (380 + Math.random() * 100), flip: d < 0, trail: "#21F3FF" }); },
    function (fd) { var d = fd || side(); add({ n: "tape", px: 5, x: edge(d, 80), y: sky(Math.random()), vx: d * 40, bob: 10, spin: true }); },
    function () { for (var i = 0; i < 3; i++) add({ n: "star", px: 4, x: Math.random() * W, y: Math.random() * H * .5, life: 2.2, step: .3, delay: i * .6 }); },
    // giant gorilla stomping the horizon, stopping to beat its chest
    function (fd) { var d = fd || side(); add({ n: "gorilla", px: 10, x: edge(d, 200), y: horizon() - 10 * 13 - 14, vx: d * 34, flip: d < 0, step: .5, beat: 3 + Math.random() * 3,
      act: function (o, dt) { if (o.holding) return; o.beat -= dt; if (o.beat < 0) { if (o.vx) { o.sv = o.vx; o.vx = 0; o.step = .12; } if (o.beat < -1.6) { o.vx = o.sv; o.step = .5; o.beat = 4 + Math.random() * 3; } }
        if (!o.vx) { snd("chest", o.x); o.fixed = Math.floor(o.t / .12) % 2; } } }); },
    // black attack helicopter with rockets and machine guns
    function (fd) { var d = fd || side(); add({ n: "heli", px: 6, swap: { g: "#2E3350", c: "#FF3B3B", y: "#FF3B3B", s: "#5B6488", r: "#FF3B3B" }, x: edge(d, 200), y: sky(Math.random()), vx: d * 95, flip: d < 0, step: .05, bob: 8,
      act: function (o, dt) { if (o.x < W * .05 || o.x > W * .95) return; var img = sprite(o.n, 0, o.px, o.flip, o.swap);
        o.gun = (o.gun || 0) - dt; o.rk = (o.rk === undefined ? .8 : o.rk) - dt;
        if (o.gun <= 0) { o.gun = .09; shoot(o.x + (o.flip ? 24 : img.width - 36), o.y + img.height - 34, d * 300, 460, "#FFE53B", 12, ground() - 10 - Math.random() * 40); }
        if (o.rk <= 0) { o.rk = 1.1 + Math.random(); var rx = o.x + img.width / 2, ry = o.y + img.height - 30; flash(rx, ry); snd("rocket", rx);
          shots.push({ x: rx, y: ry, vx: d * 420, vy: 240, c: "#FF8A3D", len: 18, hitY: ground() - 16, big: true, rocket: true }); } } }); },
    // a pair of boxers meet in the middle and spar
    function () { duel("boxer", 6, 70, function (a, b) { snd("punch", a.x); if (Math.random() < .5) spark((a.x + b.x) / 2 + 30, a.y + 24, ["#FFFFFF", "#FFE53B"]); }); },
    // sword fighters clash
    function () { duel("knight", 6, 60, function (a, b) { snd("sword", a.x); spark((a.x + b.x) / 2 + 36, a.y + 30, ["#FFFFFF", "#21F3FF", "#FFE53B"]); }); },
    // commando squad in helmets, firing
    function (fd) { var d = fd || side(), y = ground() - 9 * 5 - 24;
      for (var i = 0; i < 2; i++) add({ n: "commando", px: 5, x: edge(d, 60) - d * i * 80, y: y, vx: d * 60, flip: d < 0, step: .16,
        act: function (o, dt) { o.cd = (o.cd === undefined ? .5 + Math.random() : o.cd) - dt;
          if (o.cd <= 0) { o.cd = .15; o.burst = (o.burst || 0) + 1; if (o.burst > 6) { o.burst = 0; o.cd = 1 + Math.random(); }
            var img = sprite(o.n, 0, o.px, o.flip, o.swap), gx = o.x + (o.flip ? 12 : img.width - 12), gy = o.y + 12 + 4.5 * 5;
            shoot(gx, gy, d * 600, -20 + Math.random() * 40, "#FFE53B", 12); flash(gx, gy); } } }); },
    // fire engine with a fireman spraying water ahead
    function (fd) { var d = fd || side(), y = ground() - 8 * 6 - 24;
      add({ n: "engine", px: 6, x: edge(d, 200), y: y, vx: d * 70, flip: d < 0, step: .25 });
      add({ n: "fireman", px: 5, x: edge(d, 200) + d * 230, y: ground() - 10 * 5 - 24, vx: d * 70, flip: d < 0, step: .2,
        act: function (o, dt) { var img = sprite(o.n, 0, o.px, o.flip, o.swap), hx = o.x + (o.flip ? 6 : img.width - 6), hy = o.y + 12 + 4.5 * 5;
          for (var i = 0; i < 2; i++) parts.push({ x: hx, y: hy, vx: d * (220 + Math.random() * 90), vy: -180 - Math.random() * 60, t: 0, life: .9, c: Math.random() < .5 ? "#4DB8FF" : "#FFFFFF", s: 5 }); } }); },
    // witch on a broomstick with a sparkle trail
    function (fd) { var d = fd || side(); add({ n: "witch", px: 5, x: edge(d, 120), y: sky(Math.random()), vx: d * 150, flip: d < 0, step: .3, bob: 20,
      act: function (o, dt) { var img = sprite(o.n, 0, o.px, o.flip, o.swap);
        parts.push({ x: o.x + (o.flip ? img.width - 20 : 20), y: o.y + img.height - 26, vx: -d * 40, vy: 30, t: 0, life: .8, c: ["#5FE08A", "#B266FF", "#FFE53B"][Math.floor(Math.random() * 3)], s: 4 }); } }); },
    // wizards walking and casting
    function (fd) { var d = fd || side(); add({ n: "wizard", px: 6, x: edge(d, 80), y: ground() - 12 * 6 - 24, vx: d * 45, flip: d < 0, step: .35,
      act: function (o, dt) { o.cd = (o.cd === undefined ? 1 : o.cd) - dt; if (o.cd > 0 || o.x < 0 || o.x > W) return; o.cd = 1.4 + Math.random() * 1.5;
        var img = sprite(o.n, 0, o.px, o.flip, o.swap), sx = o.x + (o.flip ? 12 : img.width - 12), sy = o.y + 18; snd("magic", sx); var col = (o.swap && o.swap.c) || "#21F3FF";
        shots.push({ x: sx, y: sy, vx: d * 380, vy: -60, c: col, len: 16, hitY: ground() - 10, big: false, magic: col }); } }); },
    // battle: army squad and a tank against a giant monster
    function (fd) { var d = fd || side();
      SCENES[3](d); SCENES[4](d);
      setTimeout(function () { SCENES[Math.random() < .5 ? 1 : 17](-d); }, 1200); },
    // battle: black helicopter and commandos against a dragon and aliens
    function (fd) { var d = fd || side();
      SCENES[18](d); SCENES[21](d);
      setTimeout(function () { SCENES[2](-d); SCENES[10](-d); SCENES[10](-d); }, 1500); },
    // battle: wizards against a saucer and robots
    function (fd) { var d = fd || side();
      SCENES[24](d); setTimeout(function () { SCENES[24](d); }, 900);
      setTimeout(function () { SCENES[6](-d); SCENES[8](-d); }, 1000); },
    function () { boom(W * (.1 + Math.random() * .8), ground() - 20 - Math.random() * 30, true); setTimeout(function () { boom(W * Math.random(), ground() - 30, false); }, 300); },
    // treaded robot rolling and firing its cannon
    function (fd) { var d = fd || side(); add({ n: "trackbot", px: 6, x: edge(d, 120), y: ground() - 10 * 6 - 24, vx: d * 40, flip: d < 0, step: .15,
      act: function (o, dt) { o.cd = (o.cd || 1) - dt; if (o.cd > 0 || o.x < 0 || o.x > W) return; o.cd = 1.2 + Math.random();
        var img = sprite(o.n, 0, o.px, o.flip, o.swap), gx = o.x + (o.flip ? 12 : img.width - 12), gy = o.y + 12 + 4.5 * 6; flash(gx, gy); shoot(gx, gy, d * 500, -60, "#21F3FF", 10, ground() - 20, true); } }); },
    // spider robots scuttling with zap shots
    function (fd) { var d = fd || side(); for (var i = 0; i < 2; i++) add({ n: "spiderbot", px: 5, x: edge(d, 80) - d * i * 90, y: ground() - 8 * 5 - 24, vx: d * 90, flip: d < 0, step: .1,
      act: function (o, dt) { o.cd = (o.cd === undefined ? Math.random() : o.cd) - dt; if (o.cd > 0) return; o.cd = .9 + Math.random();
        var c = mid(o); shoot(c[0], c[1] - 10, d * 420, -30, (o.swap && o.swap.c) || "#B266FF", 10, ground() - 10, false); } }); },
    // claw robot stomping, grabbing anything near it
    function (fd) { var d = fd || side(); add({ n: "clawbot", px: 8, x: edge(d, 140), y: ground() - 11 * 8 - 24, vx: d * 32, flip: d < 0, step: .4,
      act: function (o, dt) { o.cd = (o.cd || 2) - dt; if (o.cd > 0) return; o.cd = 2 + Math.random() * 2;
        var c = mid(o), t = nearest(o, null, 1000); if (!t) return; var m = mid(t); snd("laser", c[0]); o.beam = { x: c[0], y: c[1] - 40, tx: m[0], ty: m[1], t: 0 }; boom(m[0], m[1], false); hurt(t, 3, m[0], m[1]); } }); },
    // grey aliens with ray guns
    function (fd) { var d = fd || side(); for (var i = 0; i < 3; i++) add({ n: "grey", px: 5, x: edge(d, 60) - d * i * 70, y: ground() - 11 * 5 - 24, vx: d * 45, flip: d < 0, step: .25,
      act: function (o, dt) { o.cd = (o.cd === undefined ? .5 + Math.random() : o.cd) - dt; if (o.cd > 0) return; o.cd = 1 + Math.random() * 1.5;
        var img = sprite(o.n, 0, o.px, o.flip, o.swap), gx = o.x + (o.flip ? 12 : img.width - 12), gy = o.y + 12 + 7 * 5; flash(gx, gy); shoot(gx, gy, d * 480, 0, "#5FE08A", 14); } }); },
    // squid aliens floating and dropping goo
    function (fd) { var d = fd || side(); add({ n: "squid", px: 6, x: edge(d, 100), y: sky(Math.random()), vx: d * 55, step: .3, bob: 22,
      act: function (o, dt) { o.cd = (o.cd || 1) - dt; if (o.cd > 0) return; o.cd = 1.4 + Math.random(); var c = mid(o); snd("goo", c[0]);
        shots.push({ x: c[0], y: c[1] + 20, vx: 0, vy: 280, c: (o.swap && o.swap.v) || "#B266FF", len: 10, hitY: ground() - 14, big: false, magic: (o.swap && o.swap.v) || "#B266FF", side: "monster" }); } }); },
    // crab aliens scuttling sideways, pinching
    function (fd) { var d = fd || side(); for (var i = 0; i < 2; i++) add({ n: "crab", px: 6, x: edge(d, 80) - d * i * 100, y: ground() - 8 * 6 - 24, vx: d * 70, step: .15 }); },
    // bomber flying over, dropping a string of bombs
    function (fd) { var d = fd || side(); add({ n: "bomber", px: 5, x: edge(d, 160), y: H * .12 + Math.random() * 40, vx: d * 160, flip: d < 0, trail: "#9AA4C8",
      act: function (o, dt) { o.cd = (o.cd || .3) - dt; if (o.cd > 0 || o.x < W * .05 || o.x > W * .9) return; o.cd = .35;
        var c = mid(o); snd("fall", c[0]); add({ n: "bomb", px: 4, x: c[0] - 8, y: c[1] + 10, vx: d * 60, vy: 0, falling: true, swap: null }); } }); },
    // monster truck jumping and landing on things
    function (fd) { var d = fd || side(); add({ n: "truck", px: 6, x: edge(d, 160), y: ground() - 9 * 6 - 24, vx: d * 210, flip: d < 0, trail: "#FF8A3D", jumper: true }); },
    // jumping sports cars
    function (fd) { var d = fd || side(); for (var i = 0; i < 2; i++) add({ n: "car", px: 5, x: edge(d, 160) - d * i * 260, y: ground() - 60, vx: d * 300, flip: d < 0, trail: "#FF2E97", jumper: true }); },
    // caped hero flying in with eye lasers
    function (fd) { var d = fd || side(); add({ n: "capehero", px: 6, x: edge(d, 100), y: sky(Math.random()), vx: d * 140, flip: d < 0, bob: 12, step: .2,
      act: function (o, dt) { o.cd = (o.cd || .6) - dt; if (o.cd > 0) return; o.cd = 1 + Math.random(); var t = nearest(o, null, 1100); if (!t) return;
        var img = sprite(o.n, 0, o.px, o.flip, o.swap), ex = o.x + (o.flip ? 18 : img.width - 18), ey = o.y + 12 + 6, m = mid(t);
        snd("laser", ex); o.beam = { x: ex, y: ey, tx: m[0], ty: m[1], t: 0, col: "#FF3B3B" }; boom(m[0], m[1], false); hurt(t, 4, m[0], m[1]); } }); },
    // speedster zipping along, punching through
    function (fd) { var d = fd || side(); add({ n: "speedhero", px: 6, x: edge(d, 80), y: ground() - 8 * 6 - 24, vx: d * 520, flip: d < 0, step: .06, trail: "#FFE53B",
      act: function (o, dt) { foes(o).forEach(function (e) { var a = mid(o), b = mid(e); if (Math.abs(a[0] - b[0]) < 30 && Math.abs(a[1] - b[1]) < 70 && !e.zapped) { e.zapped = true; hurt(e, 3, b[0], b[1]); } }); } }); },
    // strongman hero: walks in, grabs and throws monsters
    function (fd) { var d = fd || side(); add({ n: "stronghero", px: 7, x: edge(d, 100), y: ground() - 10 * 7 - 24, vx: d * 55, flip: d < 0, step: .3, thrower: true }); },
    // battle: heroes and a bomber against a robot army
    function (fd) { var d = fd || side(); SCENES[38](d); SCENES[29](-d); setTimeout(function () { SCENES[40](d); SCENES[30](-d); }, 1200); setTimeout(function () { SCENES[35](d); SCENES[31](-d); }, 2600); },
    // battle: army trucks and tanks against an alien invasion
    function (fd) { var d = fd || side(); SCENES[32](-d); SCENES[34](-d); setTimeout(function () { SCENES[36](d); SCENES[4](d); SCENES[3](d); }, 1300); setTimeout(function () { SCENES[33](-d); SCENES[39](d); }, 2600); },
  ];
  // the big set pieces come round a bit more often
  var WEIGHT = [3, 3, 3, 3, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 3, 3, 2, 2, 3, 2, 2, 2, 4, 4, 3, 1, 2, 2, 2, 2, 2, 2, 3, 2, 3, 3, 2, 3, 4, 4], BAG = [];
  WEIGHT.forEach(function (w, i) { for (var j = 0; j < w; j++) BAG.push(i); });
  var lastScene = -1;
  function spawn() { var i; do { i = BAG[Math.floor(Math.random() * BAG.length)]; } while (i === lastScene); lastScene = i; SCENES[i](); }
  var flashes = [];
  function brawl(o, dt) {
    o.cool = (o.cool || 0) - dt;
    if (o.n === "gorilla" && !o.holding && o.cool <= 0) {   // grab a soldier and throw him
      var m = mid(o), prey = nearest(o, foes(o).filter(function (e) { return GROUNDLING[e.n] && e.n !== "tank" && Math.abs(mid(e)[0] - m[0]) < 110; }), 400);
      if (prey) { o.holding = prey; prey.held = o; prey.ht = 0; o.sv = o.vx || o.sv; o.vx = 0; o.grab = 1.3; o.cool = 3; }
      var tank = foes(o).filter(function (e) { return e.n === "tank" && Math.abs(mid(e)[0] - m[0]) < 70; })[0];
      if (tank && !prey) { tank.squash = 0; o.cool = 2; rings.push({ x: mid(tank)[0], y: ground() - 20, t: 0, life: .5, r: 90 }); }
    }
    if (o.n === "gorilla" && o.holding) {
      o.grab -= dt; o.fixed = 1;
      if (o.grab <= 0) { var v = o.holding; v.held = null; v.thrown = { vx: (Math.random() < .5 ? -1 : 1) * (260 + Math.random() * 200), vy: -520, r: 0 }; snd("throw", v.x); o.holding = null; o.vx = o.sv || (o.flip ? -34 : 34); o.fixed = 1; }
    }
    if (o.n === "mech" && o.cool <= 0) {   // stomp anything small underfoot
      var mm = mid(o), under = foes(o).filter(function (e) { return GROUNDLING[e.n] && Math.abs(mid(e)[0] - mm[0]) < 60; })[0];
      if (under) { under.squash = 0; snd("land", mm[0]); o.cool = 1.2; rings.push({ x: mid(under)[0], y: ground() - 14, t: 0, life: .45, r: 70 }); }
    }
    if (o.n === "ufo" && Math.sin(o.t * .9) > .55 && o.cool <= 0) {   // beam one up
      var um = mid(o), lift = foes(o).filter(function (e) { return GROUNDLING[e.n] && e.n !== "tank" && Math.abs(mid(e)[0] - um[0]) < 60; })[0];
      if (lift) { lift.abduct = o; snd("beam", um[0]); lift.t = 0; o.cool = 3; }
    }
    if (o.n === "dragon" && o.fire < 0 && o.fire > -0.9 && o.cool <= 0) {   // flames hurt whatever's in front
      var dm = mid(o), dir = o.flip ? -1 : 1;
      foes(o).forEach(function (e) { var c = mid(e), dx = (c[0] - dm[0]) * dir; if (dx > 0 && dx < 300 && Math.abs(c[1] - dm[1]) < 80 + dx * .4) hurt(e, 1, c[0], c[1]); });
      o.cool = .25;
    }
  }
  function victim(o, dt) {   // grabbed, thrown, squashed or beamed up
    var img = sprite(o.n, 0, o.px, !!o.flip, o.swap), b;
    o.t += dt;
    ctx.save();
    if (o.held) {
      var g = o.held, gb = box(g); o.ht += dt;
      var hx = gb.x + gb.w / 2 - img.width / 2, hy = gb.y - img.height * .4, k = Math.min(1, o.ht / .4);
      o.x += (hx - o.x) * k; o.y += (hy - o.y) * k;
      ctx.translate(o.x + img.width / 2, o.y + img.height / 2); ctx.rotate(Math.sin(o.t * 20) * .3); ctx.drawImage(img, -img.width / 2, -img.height / 2);
      if (g.dead) { o.held = null; o.thrown = { vx: 0, vy: 0, r: 0 }; }
    } else if (o.thrown) {
      o.x += o.thrown.vx * dt; o.y += o.thrown.vy * dt; o.thrown.vy += 900 * dt; o.thrown.r += dt * 12;
      ctx.translate(o.x + img.width / 2, o.y + img.height / 2); ctx.rotate(o.thrown.r); ctx.drawImage(img, -img.width / 2, -img.height / 2);
      if (o.y > ground() - img.height * .6 && o.thrown.vy > 0) { ctx.restore(); kill(o); return false; }
    } else if (o.squash !== undefined) {
      o.squash += dt; var f = Math.max(.15, 1 - o.squash / .2);
      ctx.translate(o.x, o.y + img.height * (1 - f)); ctx.scale(1 + (1 - f) * .6, f); ctx.drawImage(img, -img.width * (1 - f) * .3, 0);
      if (o.squash > .6) { ctx.restore(); b = box(o); boom(b.x + b.w / 2, b.y + b.h, o.n === "tank"); o.dead = true; return false; }
    } else if (o.abduct) {
      var u = o.abduct, c = mid(u); o.x += (c[0] - img.width / 2 - o.x) * dt * 1.8; o.y += (c[1] - o.y) * dt * 1.5;
      ctx.globalAlpha = Math.max(0, 1 - o.t * .25); ctx.translate(o.x + img.width / 2, o.y + img.height / 2); ctx.rotate(o.t * 3);
      var sc = Math.max(.2, 1 - o.t * .2); ctx.scale(sc, sc); ctx.drawImage(img, -img.width / 2, -img.height / 2);
      if (Math.abs(o.y - c[1]) < 20 || u.dead || o.t > 4) { ctx.restore(); spark(c[0], c[1], ["#FFE53B", "#FFFFFF", "#5FE08A"]); o.dead = true; return false; }
    }
    ctx.restore();
    return true;
  }
  function spark(x, y, cols) { for (var i = 0; i < 8; i++) { var a = Math.random() * Math.PI * 2, v = 80 + Math.random() * 120;
    parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, life: .35, c: cols[Math.floor(Math.random() * cols.length)], s: 4 }); } }
  function duel(name, px, h, hit) {   // two fighters walk in, face off in the middle, then go on their way
    var y = ground() - h - 24, mid = W * (.3 + Math.random() * .4), a, b;
    var act = function (o, dt) {
      if (o.state === "walk" && Math.abs(o.x - o.stop) < 6) { o.state = "fight"; o.sv = o.vx; o.vx = 0; o.step = .18; o.timer = 3.5 + Math.random() * 2; }
      if (o.state === "fight") { o.timer -= dt; if (o === a && Math.random() < dt * 5) hit(a, b);
        if (o.timer <= 0) { o.state = "go"; o.vx = o.sv; o.step = .3; } }
    };
    a = add({ n: name, px: px, x: -100, y: y, vx: 90, step: .3, state: "walk", stop: mid - px * 11, act: act });
    b = add({ n: name, px: px, x: W + 20, y: y, vx: -90, flip: true, step: .3, state: "walk", stop: mid + 4, act: act });
  }
  function flash(x, y) { flashes.push({ x: x, y: y, t: 0 }); }

  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || away) { last = now; return; }
    if (!last) { last = now; return; }
    var dt = Math.min(.05, (now - last) / 1000);
    if (dt < 1 / 32) return;          // about 30 frames a second is plenty
    last = now;
    if (now > nextAt && live.length < 9) { spawn(); nextAt = now + 1400 + Math.random() * 2600; }
    ctx.clearRect(0, 0, W, H);
    // sprites
    live = live.filter(function (o) {
      if (o.dead) return false;
      if (o.delay > 0) { o.delay -= dt; return true; }
      if (o.held || o.thrown || o.abduct || o.squash !== undefined) return victim(o, dt);
      o.t += dt; o.x += o.vx * dt; o.y0 += o.vy * dt;
      o.y = o.y0 + (o.bob ? Math.sin(o.t * 2.2) * o.bob : 0) - (o.hop ? Math.abs(Math.sin(o.t * 9)) * 10 : 0) + (o.wander ? Math.sin(o.t * o.wf + o.wp) * o.wander : 0);
      var before = shots.length;
      if (o.act) o.act(o, dt);
      if (o.falling) {   // a bomb: falls, then blows up whatever it lands near
        o.vy += 520 * dt;
        if (o.y > ground() - 30) { var bc = mid(o); boom(bc[0], ground() - 20, true);
          live.forEach(function (e) { if (SIDE[e.n] && enemies(SIDE[e.n], "army") && Math.abs(mid(e)[0] - bc[0]) < 90) hurt(e, 4, mid(e)[0], mid(e)[1]); });
          o.dead = true; }
      }
      if (o.jumper) {   // hops every so often, and squashes anything it lands on
        o.jt = (o.jt === undefined ? .6 + Math.random() : o.jt) - dt;
        if (o.jt <= 0 && !o.air) { o.air = true; o.jv = -520 - Math.random() * 180; snd("jump", o.x); }
        if (o.air) { o.jy = (o.jy || 0) + o.jv * dt; o.jv += 1300 * dt; o.y = o.y0 + o.jy;
          if (o.jy >= 0) { o.air = false; snd("land", o.x); o.jy = 0; o.y = o.y0; o.jt = 1 + Math.random() * 1.5; rings.push({ x: mid(o)[0], y: ground() - 10, t: 0, life: .35, r: 60 });
            if (SIDE[o.n]) foes(o).forEach(function (e) { if (GROUNDLING[e.n] && Math.abs(mid(e)[0] - mid(o)[0]) < 70) e.squash = 0; }); } }
      }
      if (o.thrower && !o.holding) {   // grab a monster and throw it
        o.cool2 = (o.cool2 || 0) - dt;
        var tm = o.cool2 <= 0 ? foes(o).filter(function (e) { return GROUNDLING[e.n] && Math.abs(mid(e)[0] - mid(o)[0]) < 100; })[0] : null;
        if (tm) { o.holding = tm; tm.held = o; tm.ht = 0; o.grab = 1.1; o.sv = o.vx; o.vx = 0; o.cool2 = 2.5; }
      }
      if (o.thrower && o.holding) { o.grab -= dt; if (o.grab <= 0) { var hv = o.holding; hv.held = null; hv.thrown = { vx: (o.flip ? -1 : 1) * (380 + Math.random() * 200), vy: -560, r: 0 }; snd("throw", hv.x); o.holding = null; o.vx = o.sv; } }
      if (SIDE[o.n]) {
        var tg = shots.length > before ? nearest(o, null, 1000) : null;
        for (var si = before; si < shots.length; si++) {   // anything just fired is aimed at the nearest enemy
          var sh = shots[si]; sh.side = SIDE[o.n];
          if (tg) { var c = mid(tg), dx = c[0] - sh.x, dy = c[1] - sh.y + (Math.random() - .5) * 20, dl = Math.sqrt(dx * dx + dy * dy) || 1,
            sp = Math.max(380, Math.sqrt(sh.vx * sh.vx + sh.vy * sh.vy)); sh.vx = dx / dl * sp; sh.vy = dy / dl * sp; sh.straight = true; sh.hitY = c[1] + 60; }
        }
        brawl(o, dt);
      }
      if (o.hitT > 0) o.hitT -= dt;
      var fr = o.step && S[o.n].length > 1 ? Math.floor(o.t / o.step) % S[o.n].length : 0;
      if (o.n === "gorilla" && !o.vx) fr = o.fixed || 0;
      if ((o.n === "boxer" || o.n === "knight") && o.state !== "fight") fr = 0;
      var img = sprite(o.n, fr, o.px, !!o.flip, o.swap);
      ctx.save();
      if (o.life) ctx.globalAlpha = Math.max(0, Math.sin(Math.PI * o.t / o.life));
      if (o.trail) {   // neon speed lines
        var g = ctx.createLinearGradient(o.x + (o.vx > 0 ? 0 : img.width), 0, o.x + (o.vx > 0 ? -220 : img.width + 220), 0);
        g.addColorStop(0, o.trail); g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g; ctx.globalAlpha = .55;
        for (var i = 0; i < 3; i++) ctx.fillRect(o.vx > 0 ? o.x - 220 : o.x + img.width, o.y + img.height * (.4 + i * .1), 220, 3);
        ctx.globalAlpha = 1;
      }
      if (o.beam && o.n === "ufo" && Math.sin(o.t * .9) > .55) {   // the saucer's tractor beam
        var bx = o.x + img.width / 2, by = o.y + img.height - 14, bg = ctx.createLinearGradient(0, by, 0, by + 160);
        bg.addColorStop(0, "rgba(255,229,59,.45)"); bg.addColorStop(1, "rgba(255,229,59,0)");
        ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(bx - 14, by); ctx.lineTo(bx + 14, by); ctx.lineTo(bx + 50, by + 160); ctx.lineTo(bx - 50, by + 160); ctx.fill();
      }
      if (o.beam && o.beam.t !== undefined && o.beam.t < .35) {   // giant robot's eye laser
        o.beam.t += dt; ctx.strokeStyle = o.beam.col || "#FF2E97"; ctx.lineWidth = 6; ctx.shadowColor = o.beam.col || "#FF2E97"; ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.moveTo(o.beam.x, o.beam.y); ctx.lineTo(o.beam.tx, o.beam.ty); ctx.stroke();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke(); ctx.shadowBlur = 0;
      }
      if (o.spin) { ctx.translate(o.x + img.width / 2, o.y + img.height / 2); ctx.rotate(Math.sin(o.t * .8) * .35); ctx.drawImage(img, -img.width / 2, -img.height / 2); }
      else ctx.drawImage(img, Math.round(o.x), Math.round(o.y));
      if (o.hitT > 0) { ctx.globalAlpha = .6; ctx.globalCompositeOperation = "lighter"; ctx.drawImage(img, Math.round(o.x), Math.round(o.y)); ctx.globalCompositeOperation = "source-over"; }
      ctx.restore();
      if (o.life) return o.t < o.life;
      return o.x > -400 && o.x < W + 400 && o.y > -300 && o.y < H + 300;
    });
    // bullets and shells
    shots = shots.filter(function (b) {
      b.x += b.vx * dt; b.y += b.vy * dt; if (b.big && !b.rocket && !b.straight) b.vy += 300 * dt;
      if (b.side) for (var li = 0; li < live.length; li++) {
        var e = live[li]; if (e.dead || !SIDE[e.n] || !enemies(SIDE[e.n], b.side) || e.delay > 0) continue;
        var bx = box(e); if (b.x > bx.x && b.x < bx.x + bx.w && b.y > bx.y && b.y < bx.y + bx.h) {
          if (b.big || b.rocket) boom(b.x, b.y, false);
          hurt(e, b.rocket ? 3 : b.big ? 3 : b.magic ? 2 : 1, b.x, b.y); return false; }
      }
      if (b.rocket) parts.push({ x: b.x, y: b.y, vx: (Math.random() - .5) * 30, vy: -20, t: 0, life: .6, c: Math.random() < .5 ? "#9AA4C8" : "#5B6488", s: 6 });
      if (b.magic) parts.push({ x: b.x, y: b.y, vx: (Math.random() - .5) * 60, vy: (Math.random() - .5) * 60, t: 0, life: .4, c: Math.random() < .5 ? b.magic : "#FFFFFF", s: 4 });
      if (b.hitY && b.y >= b.hitY) { if (b.magic) spark(b.x, b.y, [b.magic, "#FFFFFF", "#FFE53B"]); else boom(b.x, b.y, !!b.big); return false; }
      var l = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1;
      ctx.strokeStyle = b.c; ctx.lineWidth = b.big ? 5 : 3; ctx.shadowColor = b.c; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx / l * b.len, b.y - b.vy / l * b.len); ctx.stroke();
      return b.x > -50 && b.x < W + 50 && b.y < H && b.y > -50;
    });
    ctx.shadowBlur = 0;
    // muzzle flashes
    flashes = flashes.filter(function (f) { f.t += dt; ctx.fillStyle = f.t < .04 ? "#fff" : "#FFE53B"; ctx.fillRect(f.x - 6, f.y - 6, 12, 12); return f.t < .08; });
    // explosion pieces, snapped to a pixel grid
    parts = parts.filter(function (q) {
      q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 240 * dt; q.vx *= .98;
      ctx.globalAlpha = Math.max(0, 1 - q.t / q.life); ctx.fillStyle = q.c;
      ctx.fillRect(Math.round(q.x / 4) * 4, Math.round(q.y / 4) * 4, q.s, q.s);
      return q.t < q.life;
    });
    rings = rings.filter(function (r) {
      r.t += dt; var f = r.t / r.life;
      ctx.globalAlpha = Math.max(0, 1 - f); ctx.strokeStyle = "#FFE53B"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r * f, 0, Math.PI * 2); ctx.stroke();
      if (f < .3) { ctx.fillStyle = "#fff"; ctx.globalAlpha = .8 * (1 - f / .3); ctx.beginPath(); ctx.arc(r.x, r.y, 26 * (1 - f), 0, Math.PI * 2); ctx.fill(); }
      return r.t < r.life;
    });
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
  return { spawn: spawn, scene: function (i) { SCENES[i](); }, boom: boom };
})();

