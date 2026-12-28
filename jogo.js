/* If a picture or a film does not come, ask for it again. */
const again = (el) => { el.tries = (el.tries || 0) + 1; if (el.tries < 9) setTimeout(() => { const at = el.src; el.src = at; if (el.play && el.getBoundingClientRect().top < innerHeight && !matchMedia('(prefers-reduced-motion: reduce)').matches) el.play().catch(() => {}); }, 1200 * el.tries); };
addEventListener('error', (e) => { if (e.target.matches?.('img, video') && e.target.src) again(e.target); }, true);
[...document.images].forEach((im) => { if (im.complete && im.src && !im.naturalWidth) again(im); });
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, tall = matchMedia('(max-aspect-ratio: 3/4)').matches;
document.querySelectorAll('video').forEach((v) => {
  if (tall && v.dataset.tallPoster) v.poster = v.dataset.tallPoster;
  v.src = (tall && v.dataset.tall) || v.dataset.wide;
  if (calm) v.controls = true; else v.play().catch(() => {});
});
/* The line between the two films. It starts at the right, so the reader sees one film first, and then the other one opens. */
const duel = document.querySelector('.duel');
if (duel) {
  const pull = duel.querySelector('.pull'), sides = [...duel.querySelectorAll('.sides > div')];
  const set = (x) => { duel.style.setProperty('--x', `${x}%`); sides[0].classList.toggle('gone', x < 26); sides[1].classList.toggle('gone', x > 74); };
  let touched = calm;
  pull.addEventListener('pointerdown', () => { touched = true; }); pull.addEventListener('input', () => { touched = true; set(Number(pull.value)); });
  if (!calm) {
    const from = performance.now() + 1100, open = (t) => { if (touched) return; const p = Math.min(1, Math.max(0, (t - from) / 1300)), x = 100 - 50 * (p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2); set(x); pull.value = x; if (p < 1) requestAnimationFrame(open); };
    set(100); requestAnimationFrame(open);
  }
}
/* A phone opens its own list of friends and apps. A computer copies the address. */
const share = document.querySelector('.share'), url = document.querySelector('link[rel=canonical]').href;
share.addEventListener('click', async () => {
  const was = share.textContent;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ title: document.title, url }).catch(() => {}); return; }
  await navigator.clipboard.writeText(url).then(() => { share.textContent = 'Copied. Paste it anywhere'; }, () => { share.textContent = url; }); setTimeout(() => { share.textContent = was; }, 4000);
});
