(() => {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const DUR = 8;
  const BEATS = [
    { t: 0.0, n: "1", key: "SEND", say: "The lead calls Send(). One transaction starts." },
    { t: 1.2, n: "2", key: "CHECK", say: "Seen this client_id? Follow the hand-over. Insert the row." },
    { t: 2.6, n: "3", key: "COMMIT", say: "Committed. The mail is safe in the table." },
    { t: 3.7, n: "4", key: "WAKE", say: "Only now, a wake: a nudge, not the mail itself." },
    { t: 4.8, n: "5", key: "TAKE", say: "The agent reads and marks it read in one transaction." },
    { t: 6.2, n: "+", key: "LOST WAKE?", say: "Nothing is lost. The watchdog wakes the agent again." },
  ];
  const A = { sender: [70, 150], send: [240, 150], table: [425, 150], take: [568, 150], agent: [690, 150], dog: [425, 232] };

  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  };
  const text = (p, x, y, s, cls) => { const t = el("text", { x, y, class: cls }, p); t.textContent = s; return t; };
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  const seg = (t, a, b) => ease(clamp((t - a) / (b - a)));
  const lerp = (a, b, k) => a + (b - a) * k;
  const para = ([x, y], w, h) => `${x - w / 2 + 7},${y - h / 2} ${x + w / 2 + 7},${y - h / 2} ${x + w / 2 - 7},${y + h / 2} ${x - w / 2 - 7},${y + h / 2}`;

  function mount(root) {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.innerHTML = "";
    const svg = el("svg", { viewBox: "0 0 760 270", role: "img", class: "lab-svg flow" });
    el("title", {}, svg).textContent = "Animated: a mail is sent, checked, committed, the agent is woken, and it takes the mail.";
    root.append(svg);

    const defs = el("defs", {}, svg);
    const pat = el("pattern", { id: "flow-dots", width: 8, height: 8, patternUnits: "userSpaceOnUse" }, defs);
    el("circle", { cx: 2, cy: 2, r: 1, fill: "#ffffff", opacity: 0.05 }, pat);
    el("rect", { x: 0, y: 0, width: 760, height: 270, fill: "url(#flow-dots)" }, svg);

    const band = el("g", { class: "flow-band" }, svg);
    el("polygon", { points: "0,8 760,8 748,52 -12,52", class: "flow-band-bg" }, band);
    const bandIn = el("g", {}, band);
    const num = text(bandIn, 34, 42, "1", "flow-band-num");
    const key = text(bandIn, 70, 40, "SEND", "flow-band-key");
    const say = text(bandIn, 70, 40, "", "flow-band-say");
    const glint = el("polygon", { points: "0,8 26,8 14,52 -12,52", class: "flow-glint" }, band);

    const wire = (d, cls = "") => el("path", { d, class: `flow-wire ${cls}`, fill: "none" }, svg);
    wire(`M${A.sender[0] + 46},150 H${A.send[0] - 94}`);
    wire(`M${A.send[0] + 94},150 H${A.table[0] - 60}`);
    wire(`M${A.table[0] + 60},150 H${A.take[0] - 42}`);
    wire(`M${A.take[0] + 42},150 H${A.agent[0] - 52}`);
    wire(`M${A.table[0]},182 V${A.dog[0] ? 216 : 216}`);
    const wakeD = `M${A.send[0]},${150 - 52} V74 H${A.agent[0]} V${150 - 32}`;
    const wakeWire = wire(wakeD, "is-wake");
    const dogD = `M${A.dog[0] + 58},${A.dog[1]} H${A.agent[0]} V${150 + 32}`;
    const dogWire = wire(dogD, "is-wake");

    const node = (c, w, h, label, sub, cls = "") => {
      const g = el("g", { class: `flow-node ${cls}` }, svg);
      el("polygon", { points: para(c, w, h) }, g);
      text(g, c[0], c[1] + (sub ? -3 : 6), label, "flow-label");
      const s = sub ? text(g, c[0], c[1] + 15, sub, "flow-sub") : null;
      return { g, s };
    };
    node(A.sender, 88, 50, "LEAD", "sender");
    const send = node(A.send, 184, 104, "", "", "is-red");
    text(send.g, A.send[0], 118, "SEND()", "flow-label");
    const checks = ["client_id seen?", "follow hand-over", "insert row"].map((s, i) => {
      const y = 138 + i * 22;
      text(send.g, A.send[0] - 78, y + 4, s, "flow-check");
      const stamp = el("g", { class: "flow-stamp" }, send.g);
      el("rect", { x: -16, y: -9, width: 32, height: 17, rx: 2 }, stamp);
      text(stamp, 0, 4, i === 0 ? "NO" : "OK", "flow-stamp-text");
      return { stamp, x: A.send[0] + 68, y };
    });
    const table = node(A.table, 116, 62, "MAIL TABLE", "", "");
    const row = el("g", { class: "flow-row" }, svg);
    el("rect", { x: A.table[0] - 44, y: 160, width: 88, height: 14, rx: 2 }, row);
    text(row, A.table[0], 171, "to: agent", "flow-row-text");
    const take = node(A.take, 78, 50, "TAKE()", "", "is-red");
    const agent = node(A.agent, 98, 58, "AGENT", "asleep", "is-agent");
    const zz = text(svg, A.agent[0] + 36, 118, "z Z", "flow-zz");
    const dog = node(A.dog, 112, 34, "WATCHDOG", "", "is-dog");

    const commit = el("g", { class: "flow-commit" }, svg);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      el("line", { x1: Math.cos(a) * 46, y1: Math.sin(a) * 26, x2: Math.cos(a) * 64, y2: Math.sin(a) * 36, class: "flow-burst" }, commit);
    }
    el("rect", { x: -48, y: -15, width: 96, height: 30, rx: 2, class: "flow-commit-box" }, commit);
    text(commit, 0, 7, "COMMIT", "flow-commit-text");

    const env = el("g", { class: "flow-env" }, svg);
    el("rect", { x: -13, y: -9, width: 26, height: 18, rx: 2 }, env);
    el("path", { d: "M-13,-9 L0,2 L13,-9", fill: "none" }, env);
    const bolt = el("g", { class: "flow-bolt" }, svg);
    el("polygon", { points: "-4,-13 6,-13 1,-3 8,-3 -6,14 -2,2 -8,2" }, bolt);
    for (let i = 0; i < 3; i++) el("line", { x1: -14 - i * 6, y1: -6 + i * 6, x2: -24 - i * 8, y2: -6 + i * 6, class: "flow-speed" }, bolt);
    const wakeProbe = el("path", { d: wakeD, fill: "none", stroke: "none" }, svg);
    const wakeLen = wakeProbe.getTotalLength();

    const show = (n, v) => n.setAttribute("opacity", String(v));
    const at = (n, x, y, s = 1, r = 0) => n.setAttribute("transform", `translate(${x},${y}) rotate(${r}) scale(${s})`);
    let lastBeat = -1;

    function render(t) {
      let b = 0;
      for (let i = 0; i < BEATS.length; i++) if (t >= BEATS[i].t) b = i;
      const beat = BEATS[b];
      if (b !== lastBeat) {
        num.textContent = beat.n;
        key.textContent = beat.key;
        say.textContent = beat.say;
        say.setAttribute("x", String(70 + key.getComputedTextLength() + 16));
        lastBeat = b;
        dots.forEach((d, i) => d.classList.toggle("is-on", i === b));
      }
      const into = clamp((t - beat.t) / 0.22);
      at(bandIn, lerp(-40, 0, ease(into)), 0);
      show(bandIn, into);
      const g = clamp((t - beat.t) / 0.5);
      at(glint, lerp(-30, 790, g), 0);
      show(glint, g > 0 && g < 1 ? 0.9 : 0);

      let ex = A.sender[0] + 40, ey = 150, ev = 0;
      if (t < 1.0) { const k = seg(t, 0.15, 1.0); ex = lerp(A.sender[0] + 40, A.send[0] - 78, k); ey = 150 - Math.sin(Math.PI * k) * 26; ev = t > 0.15 ? 1 : 0; }
      else if (t >= 2.6 && t < 3.05) { const k = seg(t, 2.6, 3.05); ex = lerp(A.send[0] + 78, A.table[0], k); ey = lerp(150, 166, k) - Math.sin(Math.PI * k) * 16; ev = 1; }
      else if (t >= 4.8 && t < 5.9) {
        const k1 = seg(t, 4.8, 5.3), k2 = seg(t, 5.35, 5.9);
        ex = t < 5.3 ? lerp(A.table[0], A.take[0], k1) : lerp(A.take[0], A.agent[0] - 50, k2);
        ey = t < 5.3 ? lerp(166, 150, k1) : 150; ev = 1;
      }
      at(env, ex, ey); show(env, ev);

      checks.forEach((c, i) => {
        const s0 = 1.4 + i * 0.38;
        const k = clamp((t - s0) / 0.16);
        show(c.stamp, t >= s0 ? 1 : 0);
        at(c.stamp, c.x, c.y, lerp(1.7, 1, k), -6);
      });

      show(row, t >= 3.0 ? 1 : 0);
      row.classList.toggle("is-read", t >= 5.3);

      const ck = clamp((t - 3.05) / 0.18);
      const cOut = 1 - clamp((t - 3.75) / 0.3);
      show(commit, t >= 3.05 ? cOut : 0);
      at(commit, A.table[0], 100, lerp(1.6, 1, ck), -5);
      const shake = t > 3.05 && t < 3.3 ? Math.sin(t * 90) * 2.5 : 0;
      at(table.g, shake, 0);

      const wk = seg(t, 3.8, 4.55);
      wakeWire.classList.toggle("is-live", t >= 3.75 && t < 5.0);
      const p = wakeProbe.getPointAtLength(wakeLen * wk);
      at(bolt, p.x, p.y); show(bolt, t >= 3.8 && t < 4.6 ? 1 : 0);
      const awake = t >= 4.55;
      agent.g.classList.toggle("is-awake", awake);
      agent.s.textContent = awake ? "awake" : "asleep";
      show(zz, awake ? 0 : 0.5 + 0.5 * Math.abs(Math.sin(t * 2.4)));
      take.g.classList.toggle("is-hit", t >= 5.2 && t < 5.5);

      const dg = t >= 6.2;
      dog.g.classList.toggle("is-on", dg);
      dogWire.classList.toggle("is-live", dg);
    }

    const bar = document.createElement("div");
    bar.className = "flow-controls";
    const play = document.createElement("button");
    play.type = "button";
    play.className = "lab-btn is-primary";
    const dots = BEATS.map((bt) => {
      const d = document.createElement("button");
      d.type = "button";
      d.className = "flow-dot";
      d.textContent = bt.key;
      d.setAttribute("aria-label", `Show step: ${bt.key}`);
      bar.append(d);
      return d;
    });
    bar.prepend(play);
    root.append(bar);

    let t = reduced ? BEATS[BEATS.length - 1].t + 1 : 0;
    let playing = false;
    let last = null;
    const setPlaying = (v) => {
      const was = playing;
      playing = v;
      play.textContent = v ? "❚❚" : "▶";
      play.setAttribute("aria-label", v ? "Pause" : "Play");
      if (v && !was) { last = null; requestAnimationFrame(tick); }
    };
    function tick(now) {
      if (!playing) return;
      if (last !== null) t += (now - last) / 1000;
      last = now;
      if (t > DUR + 1.2) t = 0;
      render(Math.min(t, DUR));
      requestAnimationFrame(tick);
    }
    play.addEventListener("click", () => { if (!playing && t >= DUR) t = 0; setPlaying(!playing); });
    dots.forEach((d, i) => d.addEventListener("click", () => { setPlaying(false); t = BEATS[i].t + 0.9; render(t); }));

    render(Math.min(t, DUR));
    setPlaying(false);
    if (!reduced) {
      let started = false, autoPaused = false;
      const io = new IntersectionObserver((es) => {
        const visible = es.some((e) => e.isIntersecting);
        if (visible && !started) { started = true; t = 0; setPlaying(true); }
        else if (visible && autoPaused) { autoPaused = false; setPlaying(true); }
        else if (!visible && playing) { autoPaused = true; setPlaying(false); }
      }, { threshold: 0.4 });
      io.observe(root);
    }
  }

  const init = () => document.querySelectorAll('.lab[data-lab="flow"]').forEach(mount);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
