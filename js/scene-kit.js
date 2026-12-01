(() => {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const COLORS = { red: "#e60012", yellow: "#fde047", white: "#e4e4e7", gray: "#52525b", blue: "#93c5fd" };

  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    if (parent) parent.appendChild(n);
    return n;
  };
  const text = (p, x, y, s, cls) => { const t = el("text", { x, y, class: cls }, p); t.textContent = s; return t; };
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  const seg = (t, a, b) => ease(clamp((t - a) / (b - a)));
  const lerp = (a, b, k) => a + (b - a) * k;
  const at = (n, x, y, s = 1, r = 0) => n.setAttribute("transform", `translate(${x},${y}) rotate(${r}) scale(${s})`);
  const show = (n, v) => n.setAttribute("opacity", String(v));
  const para = (x, y, w, h, sk = 7) => `${x - w / 2 + sk},${y - h / 2} ${x + w / 2 + sk},${y - h / 2} ${x + w / 2 - sk},${y + h / 2} ${x - w / 2 - sk},${y + h / 2}`;
  const color = (c) => COLORS[c] || COLORS.white;

  const K = {
    el, text, clamp, ease, seg, lerp, at, show, para, color,
    halftone(svg, w, h, id) {
      const defs = el("defs", {}, svg);
      const pat = el("pattern", { id, width: 8, height: 8, patternUnits: "userSpaceOnUse" }, defs);
      el("circle", { cx: 2, cy: 2, r: 1, fill: "#fff", opacity: 0.05 }, pat);
      el("rect", { x: 0, y: 0, width: w, height: h, fill: `url(#${id})` }, svg);
    },
    node(svg, x, y, w, h, label, sub, cls = "") {
      const g = el("g", { class: `sk-node ${cls}` }, svg);
      el("polygon", { points: para(x, y, w, h) }, g);
      text(g, x, y + (sub ? -3 : 6), label, "sk-label");
      const s = sub ? text(g, x, y + 15, sub, "sk-sub") : null;
      return { g, s, x, y, w, h };
    },
    wire(svg, d, cls = "") { return el("path", { d, class: `sk-wire ${cls}`, fill: "none" }, svg); },
    envelope(svg, c = "yellow") {
      const g = el("g", { class: "sk-env" }, svg);
      el("rect", { x: -13, y: -9, width: 26, height: 18, rx: 2, fill: color(c) }, g);
      el("path", { d: "M-13,-9 L0,2 L13,-9", fill: "none", stroke: "#0c0c0e", "stroke-width": 2 }, g);
      show(g, 0);
      return g;
    },
    stamp(svg, label, c = "yellow", w = 96) {
      const g = el("g", { class: "sk-stamp" }, svg);
      el("rect", { x: -w / 2, y: -15, width: w, height: 30, rx: 2, fill: c === "red" ? color("red") : "none", stroke: color(c), "stroke-width": 2.5 }, g);
      text(g, 0, 7, label, c === "red" ? "sk-stamp-text is-solid" : "sk-stamp-text").setAttribute("fill", c === "red" ? "#fff" : color(c));
      show(g, 0);
      return g;
    },
    burst(svg, rx = 50, ry = 28) {
      const g = el("g", { class: "sk-burst" }, svg);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        el("line", { x1: Math.cos(a) * rx, y1: Math.sin(a) * ry, x2: Math.cos(a) * (rx + 16), y2: Math.sin(a) * (ry + 10) }, g);
      }
      show(g, 0);
      return g;
    },
    bolt(svg) {
      const g = el("g", { class: "sk-bolt" }, svg);
      el("polygon", { points: "-4,-13 6,-13 1,-3 8,-3 -6,14 -2,2 -8,2" }, g);
      for (let i = 0; i < 3; i++) el("line", { x1: -14 - i * 6, y1: -6 + i * 6, x2: -24 - i * 8, y2: -6 + i * 6 }, g);
      show(g, 0);
      return g;
    },
    cross(svg) { const g = el("g", { class: "sk-cross" }, svg); text(g, 0, 9, "✕", "sk-cross-text"); show(g, 0); return g; },
    punch(n, t, t0, x, y, r = -6) { const k = clamp((t - t0) / 0.16); at(n, x, y, lerp(1.7, 1, k), r); show(n, t >= t0 ? 1 : 0); },
    pathPoint(path) { const len = path.getTotalLength(); return (k) => path.getPointAtLength(len * clamp(k)); },
  };

  function frame(root, spec, build) {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const W = spec.width || 760;
    const H = spec.height || 270;
    const caption = root.querySelector("figcaption")?.textContent || "";
    root.textContent = "";
    root.classList.add("sk");
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", class: "lab-svg sk-svg" });
    el("title", {}, svg).textContent = spec.alt || spec.title || "Animated figure";
    root.append(svg);
    K.halftone(svg, W, H, `sk-dots-${Math.random().toString(36).slice(2, 8)}`);

    const addCaption = () => {
      if (!caption) return;
      const fc = document.createElement("p");
      fc.className = "sk-caption";
      fc.textContent = caption;
      root.append(fc);
    };
    if (!spec.beats) {
      const render = build(svg, K, spec);
      render(Infinity, -1);
      addCaption();
      return;
    }

    const band = el("g", { class: "sk-band" }, svg);
    el("polygon", { points: `0,8 ${W},8 ${W - 12},52 -12,52`, class: "sk-band-bg" }, band);
    const bandIn = el("g", {}, band);
    const num = text(bandIn, 34, 42, "", "sk-band-num");
    const key = text(bandIn, 70, 40, "", "sk-band-key");
    const say = text(bandIn, 70, 40, "", "sk-band-say");
    const glint = el("polygon", { points: "0,8 26,8 14,52 -12,52", class: "sk-glint" }, band);

    const beats = spec.beats;
    const duration = spec.duration || beats[beats.length - 1].t + 2;
    const render = build(svg, K, spec);

    const bar = document.createElement("div");
    bar.className = "sk-controls";
    const play = document.createElement("button");
    play.type = "button";
    play.className = "lab-btn is-primary";
    bar.append(play);
    const dots = beats.map((b) => {
      const d = document.createElement("button");
      d.type = "button";
      d.className = "sk-dot";
      d.textContent = b.key;
      d.setAttribute("aria-label", `Show step: ${b.key}`);
      bar.append(d);
      return d;
    });
    root.append(bar);
    addCaption();
    const live = document.createElement("p");
    live.className = "sk-sr";
    live.setAttribute("aria-live", "polite");
    root.append(live);

    let lastBeat = -1;
    function draw(t) {
      let b = 0;
      for (let i = 0; i < beats.length; i++) if (t >= beats[i].t) b = i;
      const beat = beats[b];
      if (b !== lastBeat) {
        num.textContent = beat.n ?? String(b + 1);
        key.textContent = beat.key;
        say.textContent = beat.say;
        say.setAttribute("x", String(70 + key.getComputedTextLength() + 16));
        dots.forEach((d, i) => d.classList.toggle("is-on", i === b));
        live.textContent = `${beat.key}: ${beat.say}`;
        lastBeat = b;
      }
      const into = clamp((t - beat.t) / 0.22);
      at(bandIn, lerp(-40, 0, ease(into)), 0);
      show(bandIn, into);
      const g = clamp((t - beat.t) / 0.5);
      at(glint, lerp(-30, W + 30, g), 0);
      show(glint, g > 0 && g < 1 ? 0.9 : 0);
      render(t, b);
    }

    let t = reduced ? duration : 0;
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
      if (t > duration + 1.5) t = 0;
      draw(Math.min(t, duration));
      requestAnimationFrame(tick);
    }
    play.addEventListener("click", () => { if (!playing && t >= duration) t = 0; setPlaying(!playing); });
    dots.forEach((d, i) => d.addEventListener("click", () => {
      setPlaying(false);
      const next = beats[i + 1] ? beats[i + 1].t : duration;
      t = next - 0.05;
      draw(t);
    }));
    draw(Math.min(t, duration));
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

  const TYPES = {};

  TYPES.graph = (svg, K, spec) => {
    const edges = {};
    for (const e of spec.edges || []) {
      edges[e.id] = K.wire(svg, e.d, e.dashed ? "is-dashed" : "");
      if (e.label) K.text(svg, e.lx, e.ly, e.label, "sk-edge-label");
    }
    for (const l of spec.labels || []) K.text(svg, l.x, l.y, l.text, `sk-lane ${l.cls || ""}`);
    const nodes = {};
    for (const n of spec.nodes) nodes[n.id] = K.node(svg, n.x, n.y, n.w || 110, n.h || 50, n.label, n.sub || "", n.cls || "");
    const props = spec.beats.map((b) => ({
      token: b.token ? K.envelope(svg, b.token.color || "yellow") : null,
      tokenPath: b.token ? K.pathPoint(edges[b.token.edge]) : null,
      stamp: b.stamp ? K.stamp(svg, b.stamp.label, b.stamp.color || "yellow", b.stamp.w || 110) : null,
      cross: b.cross ? K.cross(svg) : null,
    }));
    const subs0 = Object.fromEntries(spec.nodes.map((n) => [n.id, n.sub || ""]));
    return (t, cur) => {
      const lit = new Set();
      const subs = { ...subs0 };
      spec.beats.forEach((b, i) => {
        if (i <= cur && b.state) Object.assign(subs, b.state);
        if (i === cur) (b.on || []).forEach((id) => lit.add(id));
        const p = props[i];
        const t0 = b.t + 0.25;
        if (p.token) {
          const dur = b.token.dur || 0.9;
          const k = K.seg(t, t0, t0 + dur);
          const pt = p.tokenPath(b.token.reverse ? 1 - k : k);
          K.at(p.token, pt.x, pt.y);
          const stop = b.token.stopAt ?? 1;
          if (k >= stop && b.token.stopAt !== undefined) { const q = p.tokenPath(b.token.reverse ? 1 - stop : stop); K.at(p.token, q.x, q.y); }
          const visible = i === cur && t >= t0 && k < 1;
          K.show(p.token, visible ? 1 : 0);
        }
        if (p.stamp) { if (i === cur) K.punch(p.stamp, t, t0 + (b.stamp.delay || 0.5), b.stamp.at[0], b.stamp.at[1]); else K.show(p.stamp, 0); }
        if (p.cross) { const s0 = t0 + (b.crossDelay || 0.6); K.at(p.cross, b.cross[0], b.cross[1], 1); K.show(p.cross, i === cur && t >= s0 ? 1 : 0); }
      });
      for (const [id, n] of Object.entries(nodes)) {
        n.g.classList.toggle("is-on", lit.has(id));
        if (n.s) n.s.textContent = subs[id];
      }
      for (const [id, e] of Object.entries(edges)) e.classList.toggle("is-live", lit.has(id));
    };
  };

  TYPES.sequence = (svg, K, spec) => {
    const W = spec.width || 760;
    const top = 78;
    const xs = spec.actors.map((_, i) => 110 + i * ((W - 220) / (spec.actors.length - 1)));
    spec.actors.forEach((a, i) => {
      K.node(svg, xs[i], top, 120, 34, a, "", i === 1 ? "is-red" : "");
      K.el("line", { x1: xs[i], y1: top + 18, x2: xs[i], y2: (spec.height || 300) - 12, class: "sk-life" }, svg);
    });
    const rows = spec.beats.map((b, i) => {
      const y = top + 52 + i * (b.kind === "note" ? 34 : 34);
      const g = K.el("g", { class: `sk-msg is-${b.kind || "msg"}` }, svg);
      if (b.kind === "note") {
        const x = xs[b.from];
        K.el("rect", { x: x + 14, y: y - 16, width: 250, height: 30, rx: 3, class: "sk-note" }, g);
        K.text(g, x + 26, y + 4, b.label, "sk-note-text");
        return { g, y, line: null };
      }
      const x1 = xs[b.from], x2 = xs[b.to];
      const dir = Math.sign(x2 - x1);
      const end = b.kind === "lost" ? x1 + (x2 - x1) * 0.55 : x2 - dir * 6;
      const line = K.el("line", { x1, y1: y, x2: end, y2: y, class: "sk-msg-line" }, g);
      if (b.kind !== "lost") K.el("polygon", { points: `${end},${y} ${end - dir * 10},${y - 5} ${end - dir * 10},${y + 5}`, class: "sk-msg-head" }, g);
      else K.text(g, end, y + 8, "✕", "sk-cross-text");
      K.text(g, b.kind === "lost" ? (x1 + end) / 2 : (x1 + x2) / 2, y - 7, b.label, "sk-msg-label");
      const len = Math.abs(end - x1);
      line.setAttribute("stroke-dasharray", b.kind === "wake" ? "6 5" : `${len} ${len}`);
      return { g, y, line, len, x1, end };
    });
    return (t, cur) => {
      spec.beats.forEach((b, i) => {
        const r = rows[i];
        const k = K.seg(t, b.t + 0.2, b.t + 0.75);
        K.show(r.g, i < cur ? 0.55 : i === cur ? Math.max(0.15, k) : 0);
        if (r.line && b.kind !== "wake") r.line.setAttribute("stroke-dashoffset", String(i === cur ? r.len * (1 - k) : 0));
        r.g.classList.toggle("is-on", i === cur);
      });
    };
  };

  TYPES.bars = (svg, K, spec) => {
    const W = spec.width || 760, H = spec.height || 300;
    const L = 70, R = W - 30, T = spec.beats ? 72 : 24, B = H - 52;
    const y = (v) => B - (v / spec.max) * (B - T);
    for (const tk of spec.ticks || []) {
      K.el("line", { x1: L, y1: y(tk), x2: R, y2: y(tk), class: tk === 0 ? "sk-axis" : "sk-grid" }, svg);
      K.text(svg, L - 8, y(tk) + 4, String(tk), "sk-tick");
    }
    if (spec.yLabel) K.text(svg, 18, (T + B) / 2, spec.yLabel, "sk-axis-label").setAttribute("transform", `rotate(-90 18 ${(T + B) / 2})`);
    if (spec.xLabel) K.text(svg, R, H - 12, spec.xLabel, "sk-axis-label is-end");
    const gw = (R - L) / spec.groups.length;
    const n = spec.series.length;
    const bw = Math.min(48, (gw - 24) / n);
    const bars = spec.groups.map((g, gi) => {
      const cx = L + gw * gi + gw / 2;
      K.text(svg, cx, B + 18, g.label, "sk-tick is-x");
      const hi = K.el("rect", { x: cx - gw / 2 + 4, y: T - 6, width: gw - 8, height: B - T + 6, class: "sk-hi" }, svg);
      return {
        hi,
        items: g.values.map((v, si) => {
          const x = cx - (n * bw + (n - 1) * 6) / 2 + si * (bw + 6);
          const r = K.el("rect", { x, y: B, width: bw, height: 0, rx: 3, fill: K.color(spec.series[si].color) }, svg);
          const lab = K.text(svg, x + bw / 2, B - 6, String(v), "sk-val");
          return { r, lab, v };
        }),
      };
    });
    let lx = L;
    spec.series.forEach((s) => {
      K.el("rect", { x: lx, y: H - 23, width: 12, height: 12, rx: 2, fill: K.color(s.color) }, svg);
      const t = K.text(svg, lx + 18, H - 13, s.name, "sk-legend");
      lx += 30 + s.name.length * 7.2;
      return t;
    });
    const start = spec.groups.map(() => (spec.beats ? Infinity : -Infinity));
    (spec.beats || []).forEach((b) => (b.groups || []).forEach((gi) => { start[gi] = Math.min(start[gi], b.t); }));
    return (t, cur) => {
      const focus = new Set(spec.beats && cur >= 0 ? spec.beats[cur].groups || [] : []);
      bars.forEach((g, gi) => {
        const k = spec.beats ? K.seg(t, start[gi] + 0.2, start[gi] + 0.9) : 1;
        g.items.forEach((it) => {
          const hgt = (it.v / spec.max) * (B - T) * k;
          it.r.setAttribute("y", String(B - hgt));
          it.r.setAttribute("height", String(hgt));
          it.lab.setAttribute("y", String(B - hgt - 6));
          it.lab.textContent = it.v < 10 ? (it.v * k).toFixed(1) : String(Math.round(it.v * k));
          K.show(it.lab, k > 0.05 ? 1 : 0);
        });
        g.hi.classList.toggle("is-on", focus.has(gi) && focus.size < bars.length);
      });
    };
  };

  function init() {
    document.querySelectorAll(".lab[data-scene]").forEach((root) => {
      const type = TYPES[root.dataset.scene];
      const src = root.querySelector('script[type="application/json"]');
      if (!type || !src) return;
      let spec;
      try { spec = JSON.parse(src.textContent); } catch { return; }
      frame(root, spec, type);
    });
  }
  window.SceneKit = { K, frame, TYPES };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
