// GameBull hooks into the client's page (HAMA CLUB • 30秒ランキング, beer pong on one canvas). A classic script the build
// puts right AFTER their game.js, so their files stay exactly as delivered. Their game functions (finish, settle,
// clearRack, reset, label, rect, loop, resize, venueLights, tone, tap, applaud, syncMusic) are global function
// declarations: this file wraps them on window, and their own calls go through the wrappers. Their top-level lets and
// consts (score, left, deadline, sim, ready, active, attempts, drag, aim, muted, ac, bar, sign, S, W, H, canvas, ...)
// are shared with every classic script: read here, and written only where noted (each write says why). Their canvas
// pointer handlers (canvas.onpointerup) are wrapped the same way. The GameBull shell (main.tsx, a module) talks only
// to window.HCClient below.
//
// A GameBull run (tournament / Score Challenge / solo / room), the client's design kept:
//  - their own reset(): score 0, their 20 balls (残り 20 球), their 30 s on their HUD, their rack of 10 cups;
//  - their clock starts at THEIR FIRST THROW (their canvas.onpointerup: deadline=now+30000 when the round is not active
//    yet), as on their own page. Before that throw the run waits on their table with their clock standing at 30 (no
//    GameBull countdown, nothing scored); no earlier GameBull port limits the wait before the first input, so none is
//    added here;
//  - a challenge time limit (or ?devSeconds) other than their 30 s moves the one clock reading their first throw takes
//    (their `let now=performance.now()` in canvas.onpointerup), so their deadline, HUD seconds, time bar, last-10-second
//    tones and red table, rack-clear time bonus and BGM offset all run the run's length; their physics clock (sim) and
//    throw cooldown (ready), compared with / set from the same reading, stay on the real clock;
//  - their drag-and-release throw, physics, cups (10 / 20 / 30 / 40), streak multipliers (x1.2 / x1.5 / x2), rack-clear
//    bonus (全消し: +100 and +5 per second left, then the rack refills), effects and sounds are kept; nothing random
//    decides a score (their Math.random only shapes sound noise and confetti), the GameBull seed is only logged;
//  - their round end is their own finish(): 20 balls thrown or their clock at 0, once the last balls have settled (their
//    update loop). A ball in the air at their 0 still counts, as on their page (their physics run to deadline + 3.5 s and
//    their finish() waits for it). GameBull shows "0" on their clock from their 0 until the board (at least 0.7 s).
//    Challenge target: their score reaches it -> no new throw and nothing more scores -> their own finish() 0.9 s later;
//  - their result dialog (<dialog>: TIME UP / 20 BALLS / NEW RECORD, their breakdown, name entry, ランキングに登録,
//    登録せずもう一度) and their ranking (#rank, their local TOP 10) never show: the GameBull board and end panel
//    replace them (playbook trap W16: showModal() would sit in the browser's top layer, above every GameBull screen).
//    Their finish() still fills the dialog (never shown); its breakdown rows are what the GameBull board lists. Their
//    save() (the only writer of their local TOP 10, pkpClear30B20v1 / pkpName) runs only from that dialog: never.
(function () {
  "use strict";
  var hooks = { onClockStart: null, onZero: null, onLock: null, onEnd: null };   // set by the shell
  var RUN = 30;            // their 30 s (canvas.onpointerup: deadline=now+30000; checked at build time)
  var BALLS = 20;          // their 20 balls (const limit=20; checked at build time)
  var R = null;            // the current GameBull run, null under the lobby
  var last = null;         // the last run's facts
  var loaded = false, readyWaiters = [];
  var log = function (m) { console.log("[HC-GB] " + m); };
  var el = function (id) { return document.getElementById(id); };

  var clientFinish = window.finish, clientSettle = window.settle, clientClearRack = window.clearRack,
    clientLabel = window.label, clientRect = window.rect, clientLoop = window.loop, clientResize = window.resize,
    clientLights = window.venueLights, clientTone = window.tone, clientTap = window.tap, clientApplaud = window.applaud,
    clientSync = window.syncMusic, clientUp = canvas.onpointerup;

  // ---- one reading of their clock, moved (their first throw reads performance.now() once for their round) ----
  function withClockShift(ms, fn) {
    var real = performance.now;
    performance.now = function () { delete performance.now; return real.call(performance) + ms; };
    try { return fn(); } finally { if (Object.prototype.hasOwnProperty.call(performance, "now")) delete performance.now; }
  }

  // ---- their game loads: their three pictures decoded (their Promise.all(...).then: ball print, resize, reset, loop) ----
  // Their loop is parked (nothing drawn) while no GameBull run is up: the lobby, the end panel and the challenge tutorial
  // cover their whole canvas, and their full-screen drawing would only cost the phone's battery under them.
  var loopStarted = false;
  window.loop = function (now) {
    if (!loopStarted) { loopStarted = true; markReady(); }
    if (!R) { requestAnimationFrame(window.loop); return; }
    var out = clientLoop.apply(this, arguments);
    zeroCheck();
    return out;
  };
  function markReady() {
    // Their BGM (BlueCurrent.wav) is decoded by their own prepareTrack() (their trackReady): waited for too, so the first
    // run has its music.
    Promise.resolve(trackReady).then(function () {
      if (loaded) return;
      loaded = true;
      log("Their game is loaded (their venue photo, cup and logo decoded; their BGM " + (song ? "decoded, " + song.duration.toFixed(1) + " s" : "NOT decoded") +
        "); parked under the GameBull lobby (their round has not started).");
      readyWaiters.splice(0).forEach(function (f) { f(); });
    });
  }

  // ---- their result dialog and ranking never open (W16) ----
  var clientShowModal = HTMLDialogElement.prototype.showModal, dialogLogged = false;
  HTMLDialogElement.prototype.showModal = function () {
    if (this === box) {
      if (!dialogLogged) { dialogLogged = true; log("Their result / ranking dialog is not shown (the GameBull board and end panel replace it)."); }
      return;
    }
    return clientShowModal.apply(this, arguments);
  };

  // ---- input: their throws only while the run takes them (trap 3: down, move AND up are gated) ----
  // Their canvas takes a throw whenever their canThrow() says so, and their first throw of a round starts a new round
  // (deadline=now+30000). After a GameBull run ends early (the challenge target) their canThrow() can still be true, and
  // under the 5..1 GO their board must stay frozen: so their canvas sees no pointer at all unless the run takes throws.
  // A drag held across the lock is dropped (their drag / aim cleared: their own "no throw" state).
  function takesThrows() { return !!R && R.open && !R.locked && !R.ended; }
  ["pointerdown", "pointermove", "pointerup"].forEach(function (t) {
    window.addEventListener(t, function (e) {
      if (e.target !== canvas || takesThrows()) return;
      e.stopImmediatePropagation();
      if (t !== "pointerdown" && (drag || aim)) { drag = aim = null; }
    }, true);
  });

  // ---- their first throw starts their round and their clock ----
  canvas.onpointerup = function (e) {
    var first = !!R && R.open && !R.live && !active;
    var shift = first ? (R.seconds - RUN) * 1000 : 0;
    // Their handler compares the moved reading with their throw cooldown (now/1000>=ready): that value is moved with it
    // (a reading moved back would otherwise refuse the throw on a page open for less than the difference), and both their
    // cooldown and their physics clock (sim, set from the same reading) are put back on the real clock right after, so
    // the ball flies in real time. Only their deadline keeps the difference.
    if (shift) ready += shift / 1000;
    var out = shift ? withClockShift(shift, function () { return clientUp.call(canvas, e); }) : clientUp.call(canvas, e);
    if (shift) ready -= shift / 1000;
    if (first && active) {
      if (shift) sim -= shift / 1000;
      R.live = true; R.startedAt = performance.now(); R.deadline = deadline;
      log("Their first throw: their round and clock start now: " + R.seconds + " s (deadline in " + Math.round(deadline - performance.now()) + " ms" +
        (shift ? "; " + (shift < 0 ? -shift / 1000 + " s of their 30 s used up front" : shift / 1000 + " s added to their 30 s") : "") + "), " + BALLS + " balls.");
      hooks.onClockStart && hooks.onClockStart();
    }
    return out;
  };

  // ---- their clock at 0 (time up): GameBull holds "0" on their clock until the board ----
  function zeroCheck() {
    if (!R || !R.live || R.ended || R.zero || left > 0) return;
    R.zero = true;
    log("Their clock is at 0" + (balls.some(function (b) { return !b.sunk; }) ? " (a ball is still in the air: it still counts, their rule)" : "") + ".");
    hooks.onZero && hooks.onZero();
  }

  // ---- their scoring: settle() (cup hits, streak multiplier) and clearRack() (全消し) ----
  // After a challenge target nothing more scores (playbook trap 36: the beat before the end is presentation only).
  window.settle = function () {
    if (R && R.scoreLocked) return;
    var before = score, out = clientSettle.apply(this, arguments);
    if (score !== before) checkTarget();
    return out;
  };
  window.clearRack = function () {
    if (R && R.scoreLocked) { log("Rack cleared after the challenge target: not scored."); return; }
    var out = clientClearRack.apply(this, arguments), c = clears[clears.length - 1];
    if (R && c) log("Their rack clear (全消し): +" + clearPoints + " and " + c.seconds + " s left x " + timeRate + " = +" + c.points + "; their score " + score + ".");
    checkTarget();
    return out;
  };
  // Challenge target: checked on their score as soon as it changes (their HUD shows it at that moment); no new throw and
  // nothing more scores from then on, and the round ends 0.9 s later through their own finish().
  function checkTarget() {
    if (!R || !R.live || R.ended || R.locked || !(R.target > 0) || score < R.target) return;
    R.locked = true; R.scoreLocked = true; R.why = "target";
    drag = aim = null;      // their "no throw in progress" state
    log("Challenge target " + R.target + " reached: their score " + score + "; no new throw, nothing more scores, ending in 0.9 s.");
    hooks.onLock && hooks.onLock("target");
    setTimeout(function () { if (R && !R.ended) window.finish(); }, 900);
  }

  // ---- their round end: their own finish() ----
  window.finish = function () {
    var was = !!R && R.live && !R.ended;
    var out = clientFinish.apply(this, arguments);
    if (was) roundOver();
    return out;
  };
  function roundOver() {
    R.ended = true; R.locked = true;
    var why = R.why || (left <= 0 ? "time" : "balls");
    if (why === "time" && !R.zero) { R.zero = true; hooks.onZero && hooks.onZero(); }
    // Their breakdown() rows, exactly as their finish() just wrote them into their (never shown) dialog.
    var rows = [].slice.call(document.querySelectorAll("#list > .breakdown")).map(function (r) {
      return { label: r.firstChild ? r.firstChild.nodeValue : "", points: parseInt(r.querySelector("b").textContent, 10) || 0 };
    });
    var sum = rows.reduce(function (a, r) { return a + r.points; }, 0);
    var mine = [basePoints, bonus, clears.length * clearPoints, clears.reduce(function (a, r) { return a + r.seconds * timeRate; }, 0)];
    var same = rows.length === 4 && rows.every(function (r, i) { return r.points === mine[i]; });
    last = { reason: why, total: score, rows: rows, hits: hits, throws: attempts, maxBalls: BALLS, peak: peak, clears: clears.length,
      clearSeconds: clears.map(function (r) { return r.seconds; }), playMs: Math.round(Math.min(performance.now(), R.deadline) - R.startedAt) };
    log("Round over (" + why + "): " + attempts + " of " + BALLS + " balls, " + hits + " in, best streak " + peak + ", " + clears.length + " rack clear(s); their breakdown: " +
      rows.map(function (r) { return r.label + " = " + r.points; }).join(", ") + "; their score " + score + "; " +
      (sum === score && same ? "score check ok (their breakdown rows = their score)." : "SCORE CHECK FAILED: rows give " + sum + (same ? "" : ", their variables give " + mine.join("/")) + "."));
    if (why !== "target") hooks.onLock && hooks.onLock(why);
    hooks.onEnd && hooks.onEnd(last);
  }

  // ---- their clock digits, hidden while the GameBull 10..1 is drawn over them ----
  // Their hud() draws the seconds with label(Math.ceil(left), 161, 120, 54, ...) on their canvas (checked at build time);
  // only that one call is skipped while GameBull's number shows. Their 残り秒数 label, bar and score stay.
  var hideDigits = false;
  window.label = function (str, x, y) {
    if (hideDigits && x === 161 && y === 120) return;
    return clientLabel.apply(this, arguments);
  };
  // Their time bar is 418 * left / 30 wide. A challenge longer than their 30 s would draw it past their HUD panel: it is
  // held full until 30 s are left (their bar then drains as on their page). Nothing else of theirs is changed.
  window.rect = function (x, y, w, h) {
    if (R && R.seconds > RUN && x === -209 && y === 160 && h === 5 && w > 418) arguments[2] = 418;
    return clientRect.apply(this, arguments);
  };
  // Their venue lights pulse on "seconds into their 30 s round" (performance.now() + 30000 - deadline). A challenge
  // longer than 30 s would make that negative for its first part, which their formula does not expect (glows grow far
  // too big): their lights read the time from the run's start instead. Shorter runs need nothing.
  window.venueLights = function () {
    if (R && R.live && R.seconds > RUN) { var self = this, args = arguments; return withClockShift((R.seconds - RUN) * 1000, function () { return clientLights.apply(self, args); }); }
    return clientLights.apply(this, arguments);
  };

  // ---- tenant background: their venue photo replaced behind their table ----
  // Their scenery() draws their photo (hama.png, 1000 x 600) cover-fitted to the window, then their table, its neon and
  // the photo's reflection on it; their HUD carries their HAMA CLUB sign, cut once from their photo when their page first
  // sizes (sign). With a tenant background, `bar` (their photo) is swapped for a 1000 x 600-shaped picture in which the
  // window's visible part is the tenant picture cover-fitted (cropped, never stretched), so their layout maths are
  // unchanged; their sign is already cut from their own photo; their table, cups, HUD, ball and light effects stay on
  // top. Rebuilt on every resize (their onresize is this wrapper).
  var tenantBg = null, theirPhoto = bar;
  function tenantPhoto() {
    var s = Math.min(innerHeight / 900, innerWidth / 500), w0 = innerWidth / s, h0 = innerHeight / s;   // their S, W, H
    var ratio = Math.max(w0 / 1000, h0 / 600), w = 1000 * ratio, h = 600 * ratio, top = (900 - h0) / 2 - (h - h0) * 0.18;
    var u0 = (w / 2 - w0 / 2) / ratio, v0 = ((900 - h0) / 2 - top) / ratio, uw = w0 / ratio, vh = h0 / ratio;
    var K = Math.max(1, Math.min(3, ratio * s * Math.min(devicePixelRatio || 1, 2)));
    var cv = document.createElement("canvas"); cv.width = Math.round(1000 * K); cv.height = Math.round(600 * K);
    var g = cv.getContext("2d"), img = tenantBg, k = Math.max(uw * K / img.width, vh * K / img.height);
    g.fillStyle = "#030725"; g.fillRect(0, 0, cv.width, cv.height);
    g.imageSmoothingQuality = "high";
    g.drawImage(img, (u0 + uw / 2) * K - img.width * k / 2, (v0 + vh / 2) * K - img.height * k / 2, img.width * k, img.height * k);
    return cv;
  }
  window.resize = function () {
    if (!sign) {                                           // their first sizing cuts their sign from their own photo
      bar = theirPhoto; clientResize.apply(this, arguments);
      if (!tenantBg) return;
    }
    bar = tenantBg ? tenantPhoto() : theirPhoto;
    return clientResize.apply(this, arguments);
  };

  // ---- sound ----
  // GameBull mute = their own sound button (#sound: their `muted`, saved by their page as pkpMute; it also silences their
  // BGM through their syncMusic()). Their default is sound ON: kept. Their BGM button and volume panel (#music, #mix:
  // their hamaBgm / hamaLevel) are their own control and keep working in a run. Their sounds play only in a GameBull run:
  // not under the lobby, the board or the end panel; their music restarts at every run's first throw (their own
  // syncMusic() at their round start; the Shibuya Yokocho build 2 lesson: nothing of GameBull's stays switched off).
  log("Sound " + (muted ? "OFF (the player's choice, their pkpMute)" : "ON (their default)") + "; their BGM " + (musicEnabled ? "on, volume " + volume + " %" : "off (their BGM setting)") + ".");
  function gateOpen() { return !!R && R.open && !R.silent; }
  window.tone = function () { if (!gateOpen()) return; return clientTone.apply(this, arguments); };
  window.tap = function () { if (!gateOpen()) return; return clientTap.apply(this, arguments); };
  window.applaud = function () { if (!gateOpen()) return; return clientApplaud.apply(this, arguments); };
  window.syncMusic = function () { if (!gateOpen()) { stopMusic(); return; } return clientSync.apply(this, arguments); };
  function stopTheirSound() {
    try { closeSettings(); stopMusic(); hush(); } catch (e) { /* not started */ }
  }
  // iPhone / Safari: their AudioContext is made on their canvas pointerdown, which Safari does not count as a gesture
  // (traps W1, W2). Every tap (touchend / pointerup / click / keydown: the lobby's Join, the challenge's Start, their own
  // throws) also creates / resumes their `ac` inside the gesture when sound is on; their own code then plays through it.
  // Audio session "playback" (iOS 16.4+): the silent switch does not mute.
  try { if (navigator.audioSession) { navigator.audioSession.type = "playback"; log("Audio session set to playback."); } } catch (e) { /* n/a */ }
  var unlocked = false;
  function unlockTap() {
    try {
      if (muted) return;
      if (!ac) ac = new AudioContext();     // their `ac` (their code creates it the same way: new AudioContext())
      var c = ac;
      var ok = function () { if (!unlocked && c.state === "running") { unlocked = true; log("Game sound unlocked by a tap (their Web Audio running)."); } };
      if (c.state === "running") ok(); else c.resume().then(ok).catch(function () {});
    } catch (e) { /* no Web Audio */ }
  }
  ["touchend", "pointerup", "click", "keydown"].forEach(function (t) { document.addEventListener(t, unlockTap, { capture: true, passive: true }); });

  // ---- their canvas, in page pixels ----
  // Their canvas fills the window; their world is 900 units high, scaled by S = min(innerHeight / 900, innerWidth / 500)
  // and centred (their resize(): setTransform(D*S, 0, 0, D*S, width / 2, (H - 900) * D * S / 2)).
  function pageRect(x0, y0, x1, y1) {
    var ox = innerWidth / 2, oy = (innerHeight - 900 * S) / 2;
    var r = { left: ox + x0 * S, top: oy + y0 * S, right: ox + x1 * S, bottom: oy + y1 * S };
    r.width = r.right - r.left; r.height = r.bottom - r.top; return r;
  }
  function rectBox(r) { return r ? { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height } : null; }
  function shown(id) { var e = el(id); if (!e || e.hidden) return null; var r = e.getBoundingClientRect(); return r.width ? rectBox(r) : null; }

  window.HCClient = {
    hooks: hooks,
    // Resolves when their game has loaded (their three pictures and their BGM).
    whenReady: function () { return new Promise(function (res) { if (loaded) res(); else readyWaiters.push(res); }); },
    isReady: function () { return loaded; },
    // Under the lobby: no run, their sounds stopped and blocked, their canvas not drawn.
    park: function () {
      if (R && !R.ended) R.silent = true;
      R = null;
      stopTheirSound();
    },
    // Their table for a run, frozen (no throw yet): their own reset() (score 0, 20 balls, a full rack, their clock at 30).
    // opt.seconds = the run length (their 30 s, a challenge limit or ?devSeconds; their HUD shows it until their first
    // throw); opt.target = challenge target (0 = none).
    prepare: function (opt) {
      opt = opt || {};
      var secs = opt.seconds > 0 ? opt.seconds : RUN;
      stopTheirSound();
      R = { seconds: secs, target: opt.target || 0, open: false, live: false, locked: false, scoreLocked: false, ended: false,
        zero: false, silent: false, why: null, startedAt: -1, deadline: 0 };
      last = null; hideDigits = false;
      reset();                              // their own reset of the round (their rack, score, 20 balls, 30 s)
      if (secs !== RUN) left = secs;        // their HUD shows the run's seconds until their first throw sets their clock
      log("Their table is set: " + secs + " s from the first throw, " + BALLS + " balls" + (R.target ? ", challenge target " + R.target : "") + "; frozen until the run opens.");
    },
    // The run opens: their throws are taken from now on; their clock starts at the first one.
    go: function () {
      if (!R || R.open) return;
      R.open = true;
      log("Run open: their throws are taken; their clock starts at the first throw. Sound " + (muted ? "off" : "on") + ".");
    },
    start: function (opt) { window.HCClient.prepare(opt); window.HCClient.go(); },
    // Under the results board: their sounds stopped, nothing new from their page until the next run.
    silence: function () {
      if (R) R.silent = true;
      stopTheirSound();
      log("Game audio stopped under the results board (their music, applause and effects stopped and blocked).");
    },
    totalScore: function () { return R && !R.ended ? score : last ? last.total : 0; },   // their HUD score
    ballsLeft: function () { return BALLS - attempts; },
    remaining: function () { return R && R.live && !R.ended ? Math.max(0, left) : 0; },  // their HUD seconds (their left)
    isLive: function () { return !!R && R.live && !R.ended; },
    // Their own canThrow() and their throw cooldown (ready, on their physics clock sim, which exists from their first throw).
    canThrow: function () { return takesThrows() && canThrow() && !drag && (!active || sim >= ready - 1e-9); },
    // Their clock digits (their hud(): centre 161, 120, 54 units, on their HUD panel), in page pixels. Null while their
    // BGM panel (#mix) is open over them (their panel covers their clock then; the GameBull number would sit on it).
    clock: function () {
      if (!S) return null;
      var r = pageRect(161 - 60, 120 - 36, 161 + 60, 120 + 36), mix = shown("mix");
      if (mix && mix.left < r.right && r.left < mix.right && mix.top < r.bottom && r.top < mix.bottom) return null;
      return { left: r.left, top: r.top, width: r.width, height: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2, fontPx: 54 * S };
    },
    hideClock: function (hide) { hideDigits = !!hide; },
    // Spots on their page (page px): the window, their HUD panel (their canvas: -226..226 x 42..176), their table, their
    // nav buttons (#music and #sound; their #rank is hidden) and their open BGM panel.
    spots: function () {
      if (!S) return null;
      var hud = pageRect(-226, 42, 226, 176), music = shown("music"), sound = shown("sound"), nav = null;
      [music, sound].forEach(function (b) {
        if (!b) return;
        nav = nav ? { left: Math.min(nav.left, b.left), top: Math.min(nav.top, b.top), right: Math.max(nav.right, b.right), bottom: Math.max(nav.bottom, b.bottom) } : { left: b.left, top: b.top, right: b.right, bottom: b.bottom };
      });
      if (nav) { nav.width = nav.right - nav.left; nav.height = nav.bottom - nav.top; }
      // Their table (their scenery(): from y 196 down, widest at the bottom: min(427, W / 2 - 8) each side), as its box.
      var near = Math.min(427, W / 2 - 8), table = pageRect(-near, 196, near, 900 + (H - 900) / 2);
      return { view: { left: 0, top: 0, right: innerWidth, bottom: innerHeight, width: innerWidth, height: innerHeight },
        hud: hud, header: hud, table: table, nav: nav, music: music, sound: sound, mix: shown("mix") };
    },
    // Tenant background (an <img> already loaded): from the next sizing of their canvas, done here at once.
    setBackground: function (img) {
      if (!img || !img.width) return false;
      tenantBg = img;
      if (sign) window.resize();
      log("Tenant background in place of their venue photo behind their table (their table, cups, HUD with their HAMA CLUB sign, ball and lights kept): " + img.width + "x" + img.height + ".");
      return true;
    },
    muted: function () { return muted; },
    // The GameBull mute (lobby): their own switch, as their #sound onclick sets it (their muted, their icon, their key
    // pkpMute; their music and applause stopped when muting), without their confirmation tone (the lobby is silent).
    setMuted: function (v) {
      v = !!v;
      if (v === muted) return;
      muted = v; soundIcon();
      try { localStorage.pkpMute = +muted; } catch (e) { /* private mode */ }
      if (muted) { stopMusic(); hush(); } else if (gateOpen()) window.syncMusic();
    },
    // Localhost autoplay only (gamebull/ui/DevAuto.tsx, every frame): throws through their own canvas pointer handlers
    // (pointerdown, pointermove, pointerup), the release worked out from their own swipe formula (their pointermove:
    // x = dx / S * 1.23, z = (dy / S - 50) * 3.6) so the ball lands where it aims: a cup still on their table 75 %, a
    // miss 25 %, one throw every 0.6 s. Their code decides every throw.
    autoStep: function () {
      if (!window.HCClient.canThrow() || performance.now() < autoNext) return;
      autoNext = performance.now() + 600;
      var standing = cups.filter(function (p) { return !p.hit; });
      var t = Math.random() < 0.75 && standing.length ? standing[Math.floor(Math.random() * standing.length)] : { x: (Math.random() < 0.5 ? -1 : 1) * 280, z: 1500 };
      var b = project(0, 92, 0), x0 = innerWidth / 2 + b[0] * S, y0 = (innerHeight - 900 * S) / 2 + b[1] * S;
      var x1 = x0 + t.x / 1.23 * S, y1 = y0 - (t.z / 3.6 + 50) * S;
      var fire = function (type, x, y) { canvas.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1, bubbles: true, cancelable: true })); };
      try { fire("pointerdown", x0, y0); } catch (e) { /* their setPointerCapture on a synthetic pointer */ }
      fire("pointermove", x1, y1); fire("pointerup", x1, y1);
      log("[DEV] autoplay throw at " + (t.pts ? "the " + t.pts + "-point cup (" + Math.round(t.x) + ", " + t.z + ")" : "nothing (a miss)") + ".");
    },
  };
  var autoNext = 0;
  window.dispatchEvent(new Event("hcclient-ready"));
})();
