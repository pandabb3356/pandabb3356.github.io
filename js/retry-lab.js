(() => {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const TASKS = 20;
  const MAX_ATTEMPTS = 10;
  const LEAD = { x: 95, y: 120 };
  const ROOM = { x: 360, y: 120 };
  const WORKER = { x: 625, y: 120 };

  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  };
  const html = (tag, attrs = {}, text = "") => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text) n.textContent = text;
    return n;
  };

  function mount(root) {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    root.innerHTML = "";
    const head = html("div", { class: "lab-head" });
    head.append(html("span", { class: "lab-tag" }, "LIVE"), html("h4", { class: "lab-title" }, "Retry Lab"));
    head.append(html("p", { class: "lab-sub" }, "Twenty tasks. Each response can get lost on the way back, and the lead retries until it hears back."));
    root.append(head);

    const stats = html("div", { class: "lab-stats", "aria-live": "polite" });
    const stat = (label, cls) => {
      const box = html("div", { class: `lab-stat ${cls}` });
      const num = html("span", { class: "lab-num" }, "0");
      box.append(num, html("span", { class: "lab-label" }, label));
      stats.append(box);
      return num;
    };
    const nTasks = stat("tasks sent", "");
    const nMails = stat("mails in inbox", "is-yellow");
    const nDups = stat("duplicates", "is-red");
    root.append(stats);

    const svg = el("svg", { viewBox: "0 50 720 200", role: "img", class: "lab-svg" });
    el("title", {}, svg).textContent = "Animated retry simulation between a lead, the mailroom and a worker inbox.";
    root.append(svg);

    const panel = html("div", { class: "lab-controls" });
    const lossWrap = html("label", { class: "lab-field" });
    const lossOut = html("output", {}, "30%");
    const loss = html("input", { type: "range", min: "0", max: "60", step: "5", value: "30", "aria-label": "Response loss rate" });
    lossWrap.append(html("span", {}, "Responses lost "), lossOut, loss);

    const keyWrap = html("label", { class: "lab-switch" });
    const key = html("input", { type: "checkbox", "aria-label": "Send with a client ID" });
    keyWrap.append(key, html("span", { class: "lab-knob" }), html("span", {}, "client_id"));

    const speed = html("select", { "aria-label": "Speed" });
    for (const s of ["0.5", "1", "2", "4"]) {
      const o = html("option", { value: s }, `${s}×`);
      if (s === "2") o.selected = true;
      speed.append(o);
    }
    const play = html("button", { type: "button", class: "lab-btn is-primary" }, reduced ? "▶ Play" : "❚❚ Pause");
    const step = html("button", { type: "button", class: "lab-btn" }, "Step");
    const reset = html("button", { type: "button", class: "lab-btn" }, "Reset");
    panel.append(lossWrap, keyWrap, speed, play, step, reset);
    root.append(panel);

    const defs = el("defs", {}, svg);
    const glow = el("filter", { id: "lab-glow", x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
    el("feGaussianBlur", { stdDeviation: "4", result: "b" }, glow);
    const merge = el("feMerge", {}, glow);
    el("feMergeNode", { in: "b" }, merge);
    el("feMergeNode", { in: "SourceGraphic" }, merge);

    el("line", { x1: LEAD.x + 60, y1: LEAD.y, x2: ROOM.x - 70, y2: ROOM.y, class: "lab-wire" }, svg);
    el("line", { x1: ROOM.x + 70, y1: ROOM.y, x2: WORKER.x - 60, y2: WORKER.y, class: "lab-wire" }, svg);

    const node = (c, label, sub, cls) => {
      const g = el("g", { class: `lab-node ${cls}` }, svg);
      el("polygon", { points: `${c.x - 62},${c.y - 30} ${c.x + 70},${c.y - 30} ${c.x + 62},${c.y + 30} ${c.x - 70},${c.y + 30}` }, g);
      el("text", { x: c.x, y: c.y + 2, class: "lab-node-label" }, g).textContent = label;
      el("text", { x: c.x, y: c.y + 20, class: "lab-node-sub" }, g).textContent = sub;
      return g;
    };
    node(LEAD, "LEAD", "sends tasks", "");
    const room = node(ROOM, "MAILROOM", "stores mail", "is-room");
    node(WORKER, "WORKER", "inbox ↓", "");

    const inbox = el("g", {}, svg);
    const fx = el("g", {}, svg);

    let playing = !reduced;
    let stepping = false;
    let runId = 0;
    const waiters = [];
    const setPlaying = (v) => {
      playing = v;
      play.textContent = v ? "❚❚ Pause" : "▶ Play";
      if (v) while (waiters.length) waiters.shift()();
    };
    const gate = () => (playing || stepping ? Promise.resolve() : new Promise((r) => waiters.push(r)));
    const factor = () => Number(speed.value);

    function tween(ms, onFrame, id) {
      return new Promise((resolve, reject) => {
        let done = 0;
        let last = null;
        const frame = (t) => {
          if (id !== runId) return reject(new Error("reset"));
          if (!playing && !stepping) {
            last = null;
            waiters.push(() => requestAnimationFrame(frame));
            return;
          }
          if (last !== null) done += (t - last) * factor();
          last = t;
          const k = Math.min(done / ms, 1);
          onFrame(k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
          if (k < 1) requestAnimationFrame(frame);
          else resolve();
        };
        requestAnimationFrame(frame);
      });
    }

    const envelope = (color) => {
      const g = el("g", { class: "lab-env" }, fx);
      el("rect", { x: -13, y: -9, width: 26, height: 18, rx: 2, fill: color }, g);
      el("path", { d: "M-13,-9 L0,2 L13,-9", fill: "none", stroke: "#0c0c0e", "stroke-width": 2 }, g);
      return g;
    };
    const place = (g, x, y, s = 1) => g.setAttribute("transform", `translate(${x},${y}) scale(${s})`);

    async function travel(g, a, b, ms, id, arc = 0) {
      await tween(ms, (k) => place(g, a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - Math.sin(Math.PI * k) * arc), id);
    }

    async function burst(at, text, cls, id) {
      const g = el("g", { class: cls }, fx);
      el("polygon", { points: "0,-16 5,-5 17,-6 8,3 12,15 0,8 -12,15 -8,3 -17,-6 -5,-5" }, g);
      el("text", { y: -24, class: "lab-burst-text" }, g).textContent = text;
      await tween(500, (k) => { place(g, at.x, at.y, 0.6 + k * 0.6); g.style.opacity = String(1 - k * 0.4); }, id);
      await tween(350, (k) => { g.style.opacity = String(0.6 * (1 - k)); }, id);
      g.remove();
    }

    let mails = 0;
    let dups = 0;
    function drop(isDup) {
      const i = mails++;
      const col = i % 10;
      const row = Math.floor(i / 10);
      const t = el("rect", {
        x: WORKER.x - 72 + col * 15, y: 170 + row * 13, width: 12, height: 9, rx: 1.5,
        class: isDup ? "lab-tile is-dup" : "lab-tile",
      }, inbox);
      t.style.transformOrigin = `${WORKER.x - 66 + col * 15}px ${174 + row * 13}px`;
      nMails.textContent = String(mails);
      if (isDup) nDups.textContent = String(++dups);
    }

    async function runTask(n, id) {
      nTasks.textContent = String(n + 1);
      let delivered = false;
      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        await gate();
        const out = envelope(attempt === 0 ? "#e4e4e7" : "#fde047");
        await travel(out, { x: LEAD.x + 60, y: LEAD.y }, { x: ROOM.x - 70, y: ROOM.y }, 700, id, 18);
        out.remove();
        room.classList.add("is-hit");
        setTimeout(() => room.classList.remove("is-hit"), 250);

        if (key.checked && delivered) {
          await burst({ x: ROOM.x, y: ROOM.y - 52 }, `SEEN req-${n + 1}`, "lab-stamp", id);
        } else {
          const inn = envelope(delivered ? "#e60012" : "#fde047");
          await travel(inn, { x: ROOM.x + 70, y: ROOM.y }, { x: WORKER.x - 60, y: WORKER.y }, 600, id, 14);
          inn.remove();
          drop(delivered);
          delivered = true;
        }

        const ack = el("circle", { r: 6, class: "lab-ack", filter: "url(#lab-glow)" }, fx);
        const lost = Math.random() < Number(loss.value) / 100;
        const from = { x: ROOM.x - 70, y: ROOM.y + 16 };
        const to = { x: LEAD.x + 60, y: LEAD.y + 16 };
        if (lost) {
          const mid = { x: (from.x + to.x) / 2, y: from.y };
          await travel(ack, from, mid, 400, id);
          ack.remove();
          await burst(mid, "RESPONSE LOST", "lab-burst", id);
          continue;
        }
        await travel(ack, from, to, 600, id);
        ack.remove();
        return;
      }
    }

    async function run() {
      const id = ++runId;
      try {
        for (let n = 0; n < TASKS; n++) {
          await runTask(n, id);
          if (stepping) { stepping = false; setPlaying(false); }
        }
        if (id === runId) setPlaying(false);
      } catch (e) {
        if (e.message !== "reset") throw e;
      }
    }

    function restart() {
      runId++;
      while (waiters.length) waiters.shift()();
      fx.innerHTML = "";
      inbox.innerHTML = "";
      mails = 0;
      dups = 0;
      nTasks.textContent = nMails.textContent = nDups.textContent = "0";
      stepping = false;
      while (waiters.length) waiters.shift()();
      run();
    }

    play.addEventListener("click", () => setPlaying(!playing));
    step.addEventListener("click", () => { stepping = true; while (waiters.length) waiters.shift()(); });
    reset.addEventListener("click", restart);
    key.addEventListener("change", restart);
    loss.addEventListener("input", () => { lossOut.textContent = `${loss.value}%`; });

    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); restart(); }
    }, { threshold: 0.35 });
    io.observe(root);
  }

  const init = () => document.querySelectorAll('.lab[data-lab="retry"]').forEach(mount);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
