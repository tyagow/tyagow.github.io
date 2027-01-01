/* Conta visitas destas páginas, só em totais. Sem cookie, sem identificar ninguém: o código de cada abertura é sorteado e não fica guardado.
   Sai: a página, de onde veio (marca do link ou o site anterior), se ficou 30 s, e em quantos ms veio o 1º toque na cena (toque) e num controle da simulação (controle).
   Não contam como toque: rolar, e os botões do filme, da visita guiada, do som e de compartilhar.
   Visita de prova: abra 1 vez com ?teste=1 e este navegador fica fora da conta; ?teste=0 desfaz. */
(() => {
  const q = new URLSearchParams(location.search); if (q.get('embed') === '1' || !navigator.sendBeacon) return
  let nosso = !!navigator.webdriver
  try { if (q.get('teste') === '1') localStorage.setItem('vpd-teste', '1'); if (q.get('teste') === '0') localStorage.removeItem('vpd-teste'); nosso ||= localStorage.getItem('vpd-teste') === '1' } catch { nosso ||= q.get('teste') === '1' }
  const CASAS = { 't.co': 'x', 'x.com': 'x', 'twitter.com': 'x', 'news.ycombinator.com': 'hn', 'l.instagram.com': 'instagram', 'www.youtube.com': 'youtube', 'm.youtube.com': 'youtube', 'www.google.com': 'google' }
  const anterior = () => { try { const h = new URL(document.referrer).hostname; return CASAS[h] ?? h.replace(/^www\./, '').replace(/\./g, '-') } catch { return null } }
  const marca = (q.get('utm_source') || q.get('de') || anterior() || '').toLowerCase(), de = /^[a-z0-9-]{1,32}$/.test(marca) ? marca : null
  const id = [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('')
  const v = { v: 1, id, jogo: 'site', pagina: location.pathname.replace(/index\.html$/, ''), de, teste: nosso ? 1 : 0, ficou: 0 }
  const manda = () => navigator.sendBeacon('https://aberturas.flowy-train.workers.dev/', JSON.stringify(v))
  manda(); setTimeout(() => { if (!document.hidden) { v.ficou = 1; manda() } }, 30000)
  const marcou = (e, controle) => {
    if (!e.isTrusted) return
    const agora = Math.round(performance.now()), novo = v.toque == null || (controle && v.controle == null)
    v.toque ??= agora; if (controle) v.controle ??= agora; if (novo) manda()
  }
  const doControle = (e) => e.target.closest?.('.controles')
  addEventListener('input', (e) => { if (doControle(e)) marcou(e, true) }, true)
  addEventListener('click', (e) => { if (e.target.closest?.('.controles button')) marcou(e, true) }, true)
  addEventListener('pointerdown', (e) => { if (e.target.closest?.('canvas.tela, .regua')) marcou(e, false) }, true)
})()
