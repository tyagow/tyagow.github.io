const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(max-width: 700px)').matches;

/* If a picture or a film does not come, ask for it again. */
const again = (el) => { el.tries = (el.tries || 0) + 1; if (el.tries < 9) setTimeout(() => { const at = el.src; el.src = at; if (el.play && el.getBoundingClientRect().top < innerHeight && !matchMedia('(prefers-reduced-motion: reduce)').matches) el.play().catch(() => {}); }, 1200 * el.tries); };
addEventListener('error', (e) => { if (e.target.matches?.('img, video') && e.target.src) again(e.target); }, true);
[...document.images].forEach((im) => { if (im.complete && im.src && !im.naturalWidth) again(im); });

/* The dive: the scroll moves through the frames of the simulation. */
if (document.querySelector('.dive')) {
  const dive = document.querySelector('.dive'), canvas = dive.querySelector('canvas'), ctx = canvas.getContext('2d'), lines = [...dive.querySelectorAll('.line')];
  const dir = phone ? 'dive/m/' : 'dive/d/', every = phone ? 2 : 1, count = phone ? 53 : 126, frames = Array(count), start = Math.round(count * .1);
  let shown = 0, drawn = -1, intro = calm ? 1 : 0, ready = false;
  const load = (i, left = 5) => new Promise((done) => { if (frames[i]) return done(); const im = new Image(); im.decoding = 'async'; im.src = dir + String(i * every).padStart(3, '0') + '.webp'; im.decode().then(() => { frames[i] = im; drawn = -1; done(); }, () => { if (left) setTimeout(() => load(i, left - 1).then(done), 1500); else done(); }); });
  const near = (i) => { for (let d = 0; d < count; d += 1) { if (frames[i - d]) return frames[i - d]; if (frames[i + d]) return frames[i + d]; } };
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); canvas.width = canvas.clientWidth * d; canvas.height = canvas.clientHeight * d; drawn = -1; };
  const paint = (im, alpha) => { const k = Math.max(canvas.width / im.width, canvas.height / im.height), w = im.width * k, h = im.height * k; ctx.globalAlpha = alpha; ctx.drawImage(im, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h); };
  const tick = () => {
    const room = dive.offsetHeight - innerHeight, p = room > 0 ? Math.min(1, Math.max(0, scrollY / room)) : 0;
    if (ready && intro < 1) intro = Math.min(1, intro + .012);
    const goal = p === 0 || calm ? start * (1 - (1 - intro) ** 3) : Math.round(start + p * (count - 1 - start));
    shown = calm || Math.abs(goal - shown) < .03 ? goal : shown + (goal - shown) * .14;
    if (shown !== drawn && scrollY < dive.offsetHeight) {
      const i = Math.floor(shown), im = near(i), next = frames[i + 1];
      if (im) { paint(im, 1); if (next && frames[i]) paint(next, shown - i); drawn = shown; }
    }
    if (!calm) { const at = p * (lines.length - .15); lines.forEach((l, i) => { const o = Math.min(i === 0 ? 1 : (at - i) * 11, i === lines.length - 1 ? 1 : (i + .97 - at) * 11); l.style.opacity = Math.max(0, Math.min(1, o)); l.style.visibility = o > 0 ? 'visible' : 'hidden'; l.style.translate = `0 ${(i + .45 - at) * 5}vh`; }); }
    requestAnimationFrame(tick);
  };
  addEventListener('resize', size); size(); tick();
  (async () => {
    await Promise.all(Array.from({ length: start + 1 }, (_, i) => load(i))); ready = true;
    if (!scrollY) await new Promise((go) => addEventListener('scroll', go, { once: true })); // the other frames come only for who goes on
    for (const step of [8, 4, 2, 1]) { const list = []; for (let i = 0; i < count; i += step) if (!frames[i]) list.push(i); await Promise.all(Array.from({ length: 6 }, async () => { while (list.length) await load(list.shift()); })); }
  })();
}

/* The menu comes back when the reader scrolls up. */
if (document.querySelector('.dive, .hero')) {
  const nav = document.querySelector('nav'), dive = document.querySelector('.dive, .hero'); let last = scrollY;
  const move = () => { const from = dive.matches('.dive') ? dive.offsetHeight - innerHeight : 40, below = scrollY > from; nav.classList.toggle('bar', below); nav.classList.toggle('away', below && scrollY >= last && !nav.matches(':focus-within')); last = scrollY; };
  addEventListener('scroll', move, { passive: true }); nav.addEventListener('focusin', move); move();
}

/* Films play only while they are on the screen, and their covers load when they are near. */
const cover = new IntersectionObserver((list) => list.forEach(({ target: v, isIntersecting }) => { if (isIntersecting) { const im = new Image(), at = phone && v.dataset.poster || v.dataset.cover; im.onload = () => { v.poster = at; }; im.onerror = () => again(im); im.src = at; cover.unobserve(v); } }), { rootMargin: '1200px' });
const seen = new IntersectionObserver((list) => list.forEach(({ target: v, isIntersecting }) => {
  if (isIntersecting && !v.src) v.src = phone && v.dataset.phone || v.dataset.src;
  if (isIntersecting && !calm) v.play().catch(() => {}); else v.pause();
}), { rootMargin: '10%' });
document.querySelectorAll('video[data-src]').forEach((v) => { cover.observe(v); seen.observe(v); if (calm) v.controls = true; });

/* The office: which one is the photo? */
document.querySelectorAll('.pairs').forEach((box) => { const all = [...box.querySelectorAll('button')]; all.forEach((b) => b.addEventListener('click', () => all.forEach((o) => { o.querySelector('span').textContent = o.dataset.is; }))); });

/* Each game has its own address to send. A phone opens its list of friends, a computer copies the address. */
document.querySelectorAll('[data-send]').forEach((b) => b.addEventListener('click', async () => {
  const url = `https://tyagow.dev/${b.dataset.send}/`, was = b.textContent;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ url }).catch(() => {}); return; }
  await navigator.clipboard.writeText(url).then(() => { b.textContent = 'Copied. Paste it anywhere'; }, () => { b.textContent = url; }); setTimeout(() => { b.textContent = was; }, 4000);
}));
/* On a computer the games and the simulations open inside the page. On a phone they get the whole screen. */
const inside = (e) => !(phone || e.metaKey || e.ctrlKey || e.shiftKey);
const play = (url, title) => {
  const room = document.createElement('dialog'), app = document.createElement('iframe'), bar = document.createElement('div'), name = document.createElement('b'), stop = document.createElement('button');
  room.className = 'play'; room.ariaLabel = name.textContent = title; stop.type = 'button'; stop.textContent = 'Back to the page';
  app.src = url; app.title = title; app.allow = 'fullscreen; autoplay; gamepad';
  stop.addEventListener('click', () => room.close());
  room.addEventListener('close', () => { room.remove(); document.documentElement.classList.remove('playing'); document.querySelectorAll('video[data-src]').forEach((v) => { seen.unobserve(v); seen.observe(v); }); });
  bar.append(name, stop); room.append(app, bar); document.body.append(room);
  document.documentElement.classList.add('playing'); // the keys of the game must not move the page
  document.querySelectorAll('video').forEach((v) => v.pause());
  room.showModal(); app.focus();
};
document.querySelectorAll('[data-app]').forEach((box) => box.querySelector('.go').addEventListener('click', (e) => { if (inside(e)) { e.preventDefault(); play(box.dataset.app, box.dataset.title ?? box.parentElement.querySelector('h3').textContent); } }));
document.querySelectorAll('[data-see]').forEach((a) => a.addEventListener('click', (e) => { if (inside(e)) { e.preventDefault(); play(a.dataset.see, a.textContent); } }));
/* Each part of the page does the thing it talks about. The scroll is the hand that moves it. */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
const parts = [], pinned = (el, draw, live = false) => { const s = { el, draw, live, on: false, p: -1, at: calm ? 1 : -1 }; parts.push(s); new IntersectionObserver(([e]) => { s.on = e.isIntersecting; }, { rootMargin: '20%' }).observe(el); return s; };
const fit = (c, max = 2) => { const d = Math.min(devicePixelRatio || 1, max), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; return true; } return false; };
const beat = (now) => {
  for (const s of parts) if (s.on) {
    const r = s.el.getBoundingClientRect(), room = r.height - innerHeight, to = calm ? 1 : room > 1 ? clamp(-r.top / room) : clamp(1 - r.top / innerHeight);
    s.at = s.at < 0 || Math.abs(to - s.at) < .0004 ? to : mix(s.at, to, .16);
    if (s.live || s.at !== s.p || s.again) { s.again = false; s.draw(s.at, now); s.p = s.at; }
  }
  requestAnimationFrame(beat);
};
addEventListener('resize', () => parts.forEach((s) => { s.again = true; }));

/* The name goes past you when the trip into the chip starts. */
if (!calm && document.querySelector('.dive h1')) { const name = document.querySelector('.dive h1'), dive = document.querySelector('.dive'), says = name.parentElement.querySelector('p'); pinned(dive, (p) => { if (says) says.style.opacity = 1 - clamp(p / .035); name.style.transform = p ? `scale(${1 + p * p * 26 + p * 1.2})` : ''; }); }

/* The wall of projects: you come out of the chip, and the pictures fall back into their places. */
if (!calm) document.querySelectorAll('.map ul').forEach((ul) => { const all = [...ul.children]; pinned(ul, () => {
  const w = innerWidth, h = innerHeight, top = ul.getBoundingClientRect().top, k = ease((h * 1.05 - top) / (h * .62));
  all.forEach((li) => { const from = (li.offsetLeft + li.offsetWidth / 2 - w / 2) / w, z = 1 - k; li.style.transform = z > .001 ? `translate3d(${from * z * w * .9}px, ${z * z * h * .34}px, 0) scale(${1 + z * 1.15})` : ''; });
}); });

/* The hill: a map with lines, then the ground comes up, then you move the jump. */
document.querySelectorAll('.land').forEach((box) => {
  const canvas = box.querySelector('.ground'), top = box.querySelector('.rider2'), gl = canvas.getContext('webgl2', { antialias: true, alpha: false }), g2 = top.getContext('2d'); if (!gl) { box.classList.add('flat'); return; }
  const gap = box.querySelector('[name=gap]'), lip = box.querySelector('[name=lip]'), said = box.querySelector('.said'), knobs = box.querySelector('.knobs');
  const NX = 260, NZ = 120, X0 = -25, X1 = 27, Z0 = -17, Z1 = 9, G = 9.8, HILL = 7.4, LIP = 2.1;
  const noise = (x, z) => Math.sin(x * .31 + z * .17) * .5 + Math.sin(x * .13 - z * .37 + 1.7) * .7 + Math.sin(x * .57 + z * .49 + .6) * .2;
  const smooth = (a, b, v) => ease((v - a) / (b - a));
  let D = 6, A = 42 * Math.PI / 180;
  const track = (x) => { // the line that the bike follows
    const run = LIP / Math.tan(A) * 1.75, back = 8;
    if (x < -run) return HILL * (1 - smooth(-21, -run - 2.2, x));
    if (x <= 0) { const u = 1 + x / run; return LIP * u ** 1.75; }
    if (x < D) return 0; if (x < D + .5) return LIP * .94; if (x < D + .5 + back) return LIP * .94 * (1 - smooth(-.12, 1.02, (x - D - .5) / back)); return 0;
  };
  const land = (x, z) => { const far = smooth(2.2, 8, Math.abs(z)), behind = smooth(-2, -15, z), t = track(x), wide = 1 - smooth(1.5, 2.15, Math.abs(z)), base = HILL * (1 - smooth(-21, -6, x)); return mix(base + far * (.55 + noise(x, z) * .55) + behind * (3.4 + noise(x * 1.7, z) * 1.5), t, wide); };
  const pos = new Float32Array(NX * NZ * 3), idx = new Uint32Array((NX - 1) * (NZ - 1) * 6);
  for (let j = 0, k = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; idx.set([a, a + 1, a + NX, a + 1, a + NX + 1, a + NX], k); k += 6; }
  const rows = Array.from({ length: NZ }, (_, j) => { const u = j / (NZ - 1) * 2 - 1, s = Math.sign(u) * Math.abs(u) ** 1.7; return s < 0 ? -s * Z0 : s * Z1; });
  const shader = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, `#version 300 es
in vec3 p; uniform mat4 m; uniform float up; out vec3 w; void main(){ w=p; gl_Position=m*vec4(p.x,p.y*up,p.z,1.); }`));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; in vec3 w; uniform float up,fill,draw; out vec4 o;
void main(){ vec3 n=normalize(cross(dFdx(w),dFdy(w))); if(n.y<0.) n=-n;
  float s=w.y/.42, f=fwidth(s), l=1.-smoothstep(.0,1.35,abs(fract(s-.5)-.5)/max(f,1e-4)); float five=step(.5,1.-abs(mod(floor(s+.5),5.))); l*=mix(.42,.95,five)*smoothstep(1.1,.3,f)*step(.0006,f);
  float path=1.-smoothstep(1.45,1.7,abs(w.z)); vec3 grass=mix(vec3(.20,.33,.22),vec3(.47,.57,.36),clamp(w.y*.10+.25,0.,1.)), dirt=vec3(.71,.42,.23);
  vec3 c=mix(grass,dirt,path); float light=.42+.72*max(dot(n,normalize(vec3(-.45,.8,.55))),0.); c*=light; c=mix(vec3(1.),c,fill);
  vec3 ink=mix(vec3(.05,.10,.14),vec3(1.),fill*.75); float seen=smoothstep(0.,.02,draw-(w.x+25.)/52.*.9); c=mix(c,ink,l*mix(1.,.34,fill)*seen);
  float edge=smoothstep(0.,mix(6.,.8,fill),w.x+25.)*smoothstep(0.,7.,27.-w.x)*smoothstep(0.,mix(5.,.5,fill),w.z+17.)*smoothstep(0.,4.,9.-w.z); o=vec4(mix(vec3(1.),c,edge),1.); }`));
  gl.linkProgram(prog); gl.useProgram(prog); const U = (n) => gl.getUniformLocation(prog, n), uM = U('m'), uUp = U('up'), uFill = U('fill'), uDraw = U('draw');
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); const at = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(at); gl.enable(gl.DEPTH_TEST); gl.clearColor(1, 1, 1, 1);
  const shape = () => { let k = 0; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = mix(X0, X1, i / (NX - 1)), z = rows[j]; pos[k++] = x; pos[k++] = land(x, z); pos[k++] = z; } gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 0, 0); };
  // the flight: speed comes from the height that the bike lost
  let fly; const plan = () => { const v = Math.sqrt(2 * G * .74 * (HILL - LIP)), vx = v * Math.cos(A), vy = v * Math.sin(A); let t = 0, x = 0, y = LIP; do { t += .004; x = vx * t; y = LIP + vy * t - G * t * t / 2; } while (t < 4 && !(y <= track(x) && (x > .15 || vy < 0)) && y > 0); fly = { vx, vy, t, x, ok: x >= D && x <= D + 6.2 && y > -.05, short: x < D }; };
  let ride = -17, mode = 'roll', clock = 0, last = 0, spin = 0;
  const words = () => { const m = (v) => v.toFixed(1); said.textContent = fly.ok ? `He lands it, ${m(fly.x)} meters from the lip.` : fly.short ? `He falls short by ${m(D - fly.x)} meters. Move the gap.` : 'He flies past the landing. Give him a longer gap.'; box.querySelector('[for=gap] b').textContent = `${m(D)} m`; box.querySelector('[for=lip] b').textContent = `${lip.value}°`; };
  const again = () => { D = +gap.value; A = lip.value * Math.PI / 180; shape(); plan(); words(); };
  [gap, lip].forEach((i) => i.addEventListener('input', () => { again(); if (mode !== 'roll') { ride = -9; mode = 'roll'; } })); again();
  // small matrix work
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const view = (e, t) => { const n = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); }, x3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], z = n([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = n(x3([0, 1, 0], z)), y = x3(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -d(x, e), -d(y, e), -d(z, e), 1]); };
  let up = 0; const s = pinned(box, (p, now) => {
    if (fit(canvas, phone ? 2 : 1.75) || fit(top, 2)) { /* new size */ }
    const w = canvas.width, h = canvas.height, tall = w < h, dt = Math.min(.04, (now - last) / 1000 || 0); last = now; up = ease((p - .22) / .42);
    const pitch = mix(1.5, .27, up), yaw = mix(0, -.2, up), fov = .5, wide = tall ? mix(11, 7.7, up) : mix(16, 11.6, up), dist = wide / (Math.tan(fov / 2) * Math.min(w / h, 1.9)), mid = [mix(1, D / 2 - .4, up), 1.2 * up, 0];
    const eye = [mid[0] + Math.sin(yaw) * Math.cos(pitch) * dist, mid[1] + Math.sin(pitch) * dist, mid[2] + Math.cos(yaw) * Math.cos(pitch) * dist], f = 1 / Math.tan(fov / 2), n = 1, r = 400, down = tall ? mix(-.2, -.36, up) : mix(-.34, -.46, up);
    const M = mul(new Float32Array([f * h / w, 0, 0, 0, 0, f, 0, 0, tall ? 0 : -.0, -down, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]), view(eye, mid));
    gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(uM, false, M); gl.uniform1f(uUp, Math.max(.0001, up)); gl.uniform1f(uFill, ease((p - .4) / .26)); gl.uniform1f(uDraw, calm ? 1 : clamp(p / .22 + .42)); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0);
    const ready = p > .66; knobs.classList.toggle('on', ready); knobs.inert = !ready;
    // the rider made of sticks
    const W = top.width, H = top.height, on = ease((p - .6) / .1); g2.clearRect(0, 0, W, H); if (on <= 0) return;
    const to = (x, y, z = 0) => { const a = M[0] * x + M[4] * y + M[8] * z + M[12], b = M[1] * x + M[5] * y + M[9] * z + M[13], c = M[3] * x + M[7] * y + M[11] * z + M[15]; return [(a / c * .5 + .5) * W, (.5 - b / c * .5) * H]; };
    g2.globalAlpha = on; g2.lineCap = g2.lineJoin = 'round'; const unit = Math.hypot(to(0, 1)[0] - to(0, 0)[0], to(0, 1)[1] - to(0, 0)[1]);
    g2.strokeStyle = '#fff'; g2.lineWidth = unit * .07; g2.setLineDash([unit * .02, unit * .22]); g2.beginPath(); for (let t = 0; t <= fly.t; t += .03) { const q = to(fly.vx * t, LIP + fly.vy * t - G * t * t / 2 + .35); t ? g2.lineTo(...q) : g2.moveTo(...q); } g2.stroke(); g2.setLineDash([]);
    if (!calm) clock += dt; let x, y, a;
    if (calm) { const t = fly.t * .5; x = fly.vx * t; y = LIP + fly.vy * t - G * t * t / 2; a = 0; }
    else if (mode === 'roll') { ride += Math.max(3.2, Math.sqrt(2 * G * .74 * Math.max(0, HILL - track(ride)))) * Math.cos(Math.atan((track(ride + .1) - track(ride - .1)) / .2)) * dt; if (ride >= 0) { mode = 'air'; clock = 0; ride = 0; } x = ride; y = track(x); a = ride > -.25 ? A : Math.atan2(track(x + .3) - track(x - .3), .6); }
    if (mode === 'air' && !calm) { const t = Math.min(clock, fly.t); x = fly.vx * t; y = LIP + fly.vy * t - G * t * t / 2; a = Math.atan2(fly.vy - G * t, fly.vx) * .85; spin = a; if (clock >= fly.t) { mode = fly.ok ? 'out' : 'fall'; ride = x; clock = 0; } }
    else if (mode === 'out') { ride += 7 * dt; x = ride; y = track(x); a = Math.atan2(track(x + .3) - track(x - .3), .6); if (ride > 22) { ride = -17; mode = 'roll'; } }
    else if (mode === 'fall') { const t = Math.min(clock, .7); x = ride + t * (fly.short ? -.6 : 3); y = Math.max(0, (fly.short ? 1.1 : .4) * (1 - t * 2)); a = spin - t * 3.4; if (clock > 1.5) { ride = -17; mode = 'roll'; } }
    const S = 1.25, C = Math.cos(a) * S, N = Math.sin(a) * S, P = (u, v) => to(x + u * C - v * N, y + u * N + v * C), line = (c, k, ...q) => { g2.strokeStyle = c; g2.lineWidth = unit * k; g2.beginPath(); q.forEach((v, i) => (i ? g2.lineTo(...P(...v)) : g2.moveTo(...P(...v)))); g2.stroke(); };
    const wheel = (u) => { g2.strokeStyle = '#0b1118'; g2.lineWidth = unit * .085; g2.beginPath(); for (let i = 0; i <= 20; i++) { const q = P(u + Math.cos(i / 20 * 6.2832) * .34, .34 + Math.sin(i / 20 * 6.2832) * .34); i ? g2.lineTo(...q) : g2.moveTo(...q); } g2.stroke(); }; wheel(-.55); wheel(.6);
    line('#ff5a1f', .085, [-.55, .34], [-.05, .36], [.38, .86], [-.22, .74], [-.05, .36]); line('#ff5a1f', .085, [-.55, .34], [-.22, .74]); line('#0b1118', .08, [.6, .34], [.38, .86], [.3, 1.0]);
    const low = mode === 'air' ? .14 : 0; line('#0b1118', .13, [-.02, .4], [.16, .82 - low], [-.3, 1.08 - low], [.1, 1.62 - low], [.22, 1.3 - low], [.32, 1.02]); const head = P(.2, 1.84 - low); g2.fillStyle = '#fff'; g2.strokeStyle = '#0b1118'; g2.lineWidth = unit * .07; g2.beginPath(); g2.arc(...head, unit * .21, 0, 7); g2.fill(); g2.stroke(); g2.globalAlpha = 1;
  }, true);
  if (calm) s.live = false;
});

/* The door: it opens, and you walk in. */
document.querySelectorAll('.door').forEach((box) => { const room = box.querySelector('.full'), leaf = box.querySelector('.leaf'), film = room.querySelector('video'), button = room.querySelector('.go'); pinned(box, (p) => {
  const open = ease(p / .34), go = calm ? 1 : ease((p - .24) / .56), R = phone ? [50, 20, 0, 20] : [17, 13, 0, 61], q = R.map((v) => v * (1 - go));
  room.style.clipPath = `inset(${q[0]}% ${q[1]}% ${q[2]}% ${q[3]}%)`; film.style.transform = `scale(${mix(phone ? 1.5 : 1.28, 1, go)})`; film.style.transformOrigin = `${mix(phone ? 50 : 74, 50, go)}% ${mix(70, 50, go)}%`;
  leaf.style.cssText = `top:${R[0]}%;right:${R[1]}%;bottom:0;left:${R[3]}%;transform:perspective(1400px) scale(${1 + go * 2.4}) rotateY(${-open * 104}deg);visibility:${open > .98 || go > .25 ? 'hidden' : 'visible'}`; if (button) { button.style.opacity = ease((go - .86) / .12); button.style.visibility = go > .87 ? 'visible' : 'hidden'; }
}); });

/* The battle: one instant of the game, from the view of 2011 down to the ground. Each word turns on one thing. */
document.querySelectorAll('.battle').forEach((box) => {
  const canvas = box.querySelector('canvas'), ctx = canvas.getContext('2d'), word = box.querySelector('.word'), under = box.querySelector('.under'), button = box.querySelector('.go'), was = box.querySelector('.was'), n = phone ? 60 : 96, dir = phone ? 'battle/m/' : 'battle/d/', frames = Array(n); let asked = false, w0 = '';
  const W = [[-1, '2011', 'The soldier, the towers and the paint, seen from above.'], [.13, 'The same rules, in 3D', 'Only shapes and flat colors.'], [.225, 'Texture', 'The gray floor becomes a street.'], [.375, 'Light', 'Now each thing has a shadow.'], [.54, 'Fog', 'You can see the light in the air.'], [.665, 'Glow', 'The shots burn.'], [.83, '1,950 enemies', 'All of them alive in the same instant.']];
  const load = (i, left = 5) => new Promise((done) => { if (frames[i]) return done(); const im = new Image(); im.decoding = 'async'; im.src = dir + String(i).padStart(3, '0') + '.webp'; im.decode().then(() => { frames[i] = im; s.again = true; done(); }, () => (left ? setTimeout(() => load(i, left - 1).then(done), 1500) : done())); });
  const ask = async () => { if (asked) return; asked = true; if (calm) return load(n - 1); for (const step of [12, 6, 3, 1]) { const list = []; for (let i = 0; i < n; i += step) if (!frames[i]) list.push(i); if (step === 12) list.push(n - 1); await Promise.all(Array.from({ length: 6 }, async () => { while (list.length) await load(list.shift()); })); } };
  new IntersectionObserver(([e]) => { if (e.isIntersecting) ask(); }, { rootMargin: '180% 0px' }).observe(box);
  const paint = (im, a) => { const k = Math.max(canvas.width / im.width, canvas.height / im.height), w = im.width * k, h = im.height * k; ctx.globalAlpha = a; ctx.drawImage(im, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h); };
  const s = pinned(box, (p) => {
    fit(canvas, phone ? 2 : 1.5); const f = clamp((p - .13) / .83) * (n - 1), i = Math.round(f); let im = frames[i]; for (let d = 1; !im && d < n; d++) im = frames[i - d] || frames[i + d];
    if (im) paint(im, 1);
    const cut = ease((p - .05) / .08) * 100; was.style.clipPath = `inset(0 0 0 ${cut}%)`; was.style.visibility = cut >= 100 ? 'hidden' : 'visible'; box.style.setProperty('--cut', `${cut}%`); box.classList.toggle('cutting', cut > 0 && cut < 100);
    const now = W.filter((v) => p >= v[0]).pop(); if (now[1] !== w0) { w0 = now[1]; word.textContent = now[1]; under.textContent = now[2]; if (!calm) for (const [el, d] of [[word, 0], [under, 50]]) el.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 420, delay: d, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }); }
    if (button) { const o = ease((p - .9) / .06); button.style.opacity = o; button.style.visibility = o > .05 ? 'visible' : 'hidden'; }
  });
});

/* The team: one mark for each change. */
document.querySelectorAll('.crowd').forEach((box) => {
  const canvas = box.querySelector('canvas'), ctx = canvas.getContext('2d'), nums = [...box.querySelectorAll('[data-n]')], A = 1622, B = 10653, bad = (count, all, seed) => { const o = new Set(); let q = seed; while (o.size < count) { q = (q * 16807) % 2147483647; o.add(q % all); } return o; }, badA = bad(47, A, 7), badB = bad(55, B, 11);
  const rnd = new Float32Array(B).map((_, i) => (Math.sin(i * 12.9898) * 43758.5453) % 1), fmt = (v) => v.toLocaleString('en-US');
  pinned(box, (p) => {
    fit(canvas, 2); const w = canvas.width, h = canvas.height, tall = w < h * 1.2, space = Math.round((tall ? .05 : .035) * (tall ? h : w)), area = tall ? w * (h - space) : (w - space) * h, c = Math.max(2, Math.floor(Math.sqrt(area / (A + B)))), z = c - Math.max(1, Math.round(c * .24)); ctx.clearRect(0, 0, w, h);
    const a = 1, b = clamp((p - .03) / .84);
    const cols = Math.floor(w / c), rows = Math.floor(h / c), colsA = Math.ceil(A / rows), put = tall ? (i, second) => [(i % cols) * c, second ? h - (Math.floor(i / cols) + 1) * c : Math.floor(i / cols) * c] : (i, second) => [Math.floor(i / rows) * c + (second ? colsA * c + space : 0), h - (i % rows + 1) * c];
    const run = (n, set, second, k) => { for (const red of [false, true]) { ctx.fillStyle = red ? '#ff5a1f' : second ? '#0c2438' : '#8796a5'; for (let i = 0; i < n; i++) { if (set.has(i) !== red) continue; const e = second ? clamp((k * 1.16 - i / n) / .16) : clamp(k * 2 - i / n); if (e <= 0) { if (!red) break; continue; } let [x, y] = put(i, second); if (e < 1) { const q = (1 - e) ** 3, r = Math.abs(rnd[i]); if (tall) { y -= q * h * (.4 + r * .5); x += q * (r - .5) * w * .3; } else { x += q * w * (.25 + r * .5); y += q * (r - .5) * h * .8; } } const u = red ? z + 4 : z; ctx.fillRect(x - (u - z) / 2, y - (u - z) / 2, u, u); } } };
    run(A, badA, false, a); run(B, badB, true, b); const N = Math.round(B * clamp(b * 1.16 - .08)); nums[0].textContent = fmt(Math.round(A * a)); nums[1].textContent = fmt(b >= .99 ? B : N); box.style.setProperty('--first', `${tall ? 0 : colsA * c + space}px`); box.style.setProperty('--dpr', w / canvas.clientWidth);
  });
});

/* From a picture to its page: the picture grows and becomes the top of the next page. */
if (!calm) {
  const at = (u) => new URL(u, location).pathname, named = (el) => { document.querySelectorAll('[data-pic]').forEach((o) => { o.style.viewTransitionName = ''; o.removeAttribute('data-pic'); }); if (el) { el.style.viewTransitionName = 'pic'; el.dataset.pic = ''; } };
  document.addEventListener('click', (e) => { const a = e.target.closest('.map a, .trio a'), im = a?.querySelector('img'); if (im && at(a.href) !== at(location)) named(im); }, true);
  addEventListener('pagereveal', (e) => { e.viewTransition?.ready.catch(() => {}); const from = e.viewTransition && self.navigation?.activation?.from?.url; if (!from || !document.querySelector('.map')) return; const im = [...document.querySelectorAll('.map a, .trio a')].filter((a) => at(a.href) === at(from) && at(a.href) !== at(location)).map((a) => a.querySelector('img')).find((i) => { const r = i?.getBoundingClientRect(); return r && r.bottom > 0 && r.top < innerHeight; }); named(im); e.viewTransition.finished.then(() => named(), () => named()); });
  addEventListener('pageswap', (e) => { const v = e.viewTransition; if (v) for (const k of [v.ready, v.finished, v.updateCallbackDone]) k?.catch(() => {}); });
}
requestAnimationFrame(beat);
