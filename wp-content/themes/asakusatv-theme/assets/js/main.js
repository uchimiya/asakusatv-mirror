const nav  = document.getElementById('nav');
const hero = document.getElementById('hero');
if (nav && hero) {
  new IntersectionObserver(
    ([e]) => nav.classList.toggle('is-scrolled', !e.isIntersecting),
    { threshold: 0 }
  ).observe(hero);
} else if (nav) {
  nav.classList.add('is-scrolled');
}

const io = new IntersectionObserver(
  entries => { entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } }); },
  { threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
);
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

const langBtn = document.getElementById('langBtn');
if (langBtn) {
  const html = document.documentElement;
  const setLang = (en) => {
    document.querySelectorAll('[data-en]').forEach((el) => {
      if (!el.hasAttribute('data-ja')) el.setAttribute('data-ja', el.innerHTML);
      el.innerHTML = en ? el.getAttribute('data-en') : el.getAttribute('data-ja');
    });
    document.querySelectorAll('[data-en-ph]').forEach((el) => {
      if (!el.hasAttribute('data-ja-ph')) el.setAttribute('data-ja-ph', el.getAttribute('placeholder') || '');
      el.setAttribute('placeholder', en ? el.getAttribute('data-en-ph') : el.getAttribute('data-ja-ph'));
    });
    langBtn.querySelector('[data-lang="en"]').classList.toggle('is-on', en);
    langBtn.querySelector('[data-lang="ja"]').classList.toggle('is-on', !en);
    html.classList.toggle('is-en', en);
    html.lang = en ? 'en' : 'ja';
  };
  langBtn.addEventListener('click', () => setLang(!html.classList.contains('is-en')));
}

const onairFrame = document.getElementById('onairFrame');
if (onairFrame) {
  document.querySelectorAll('.onair__thumb').forEach(btn => {
    btn.addEventListener('click', () => {
      const vid = btn.dataset.vid;
      if (!vid) return;
      onairFrame.src = 'https://www.youtube.com/embed/' + vid + '?rel=0&autoplay=1';
      document.querySelectorAll('.onair__thumb').forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
    });
  });
}

const archiveTabs = document.querySelector('.archive__tabs');
if (archiveTabs) {
  const navEl   = document.getElementById('nav');
  const navH    = () => (navEl ? navEl.offsetHeight : 56);
  const yearsEl = [...document.querySelectorAll('.archive__year')];
  const tabs    = [...archiveTabs.querySelectorAll('.archive__tab')];
  const bar     = document.querySelector('.archive__yearbar');
  const barYear = bar && bar.querySelector('.archive__yearbar-year');
  let filter = 'all';

  /* ナビとタブの高さは毎回測らずキャッシュする。
     以前は scroll のたびに offsetHeight を2回読み、さらに年度要素を全走査して
     getBoundingClientRect() を呼び、直後に classList を書き換えていたため、
     スクロール中ずっと強制同期レイアウト（forced reflow）が発生していた。 */
  let navHCache  = navH();
  let tabsHCache = archiveTabs.offsetHeight;
  const remeasure = () => { navHCache = navH(); tabsHCache = archiveTabs.offsetHeight; };
  window.addEventListener('resize', remeasure, { passive: true });

  const updateBar = () => {
    if (!bar || !barYear) return;
    const lineY = navHCache + tabsHCache + 24;
    const visible = yearsEl.filter(y => !y.classList.contains('is-hidden'));
    let cur = null;
    for (const y of visible) { if (y.getBoundingClientRect().top <= lineY) cur = y; else break; }
    if (filter === 'all' && cur && window.scrollY > 140) { barYear.textContent = /^\d+$/.test(cur.dataset.year) ? cur.dataset.year + '年' : cur.dataset.year; bar.classList.add('is-shown'); }
    else { bar.classList.remove('is-shown'); }
  };

  // 読み取りと書き込みを1フレーム1回にまとめる
  let barTicking = false;
  const requestUpdateBar = () => {
    if (barTicking) return;
    barTicking = true;
    requestAnimationFrame(() => { barTicking = false; updateBar(); });
  };

  const centerTab = t => {
    const target = t.offsetLeft - (archiveTabs.clientWidth - t.offsetWidth) / 2;
    archiveTabs.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  };

  tabs.forEach(t => t.addEventListener('click', () => {
    filter = t.dataset.year;
    tabs.forEach(x => x.classList.toggle('is-active', x === t));
    centerTab(t);
    yearsEl.forEach(y => y.classList.toggle('is-hidden', filter !== 'all' && y.dataset.year !== filter));
    requestUpdateBar();
    if (filter !== 'all') {
      const tgt = yearsEl.find(y => y.dataset.year === filter);
      if (tgt) window.scrollTo({ top: tgt.offsetTop - navHCache - tabsHCache - 8, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }));

  if (bar && barYear) {
    window.addEventListener('scroll', requestUpdateBar, { passive: true });
    updateBar();
  }
}

(function () {
  const cf = document.getElementById('contactForm');
  if (!cf || typeof ASAKUSATV_CONTACT === 'undefined') return;
  const statusEl = document.getElementById('formStatus');
  const btn = cf.querySelector('.form__btn');
  const setStatus = (msg, cls) => { if (statusEl) { statusEl.textContent = msg; statusEl.className = 'form__status' + (cls ? ' ' + cls : ''); } };

  cf.addEventListener('submit', (e) => {
    e.preventDefault();
    if (btn && btn.disabled) return;
    const fd = new FormData(cf);
    fd.append('action', 'asakusatv_contact');
    fd.append('nonce', ASAKUSATV_CONTACT.nonce);
    if (btn) btn.disabled = true;
    setStatus('送信中…', 'is-sending');

    fetch(ASAKUSATV_CONTACT.url, { method: 'POST', body: fd, credentials: 'same-origin' })
      .then((r) => r.json().catch(() => ({})))
      .then((j) => {
        const msg = (j && j.data && j.data.message) || (j && j.success ? '送信しました。' : '送信に失敗しました。');
        if (j && j.success) { setStatus(msg, 'is-ok'); cf.reset(); }
        else { setStatus(msg, 'is-err'); }
      })
      .catch(() => setStatus('通信エラーが発生しました。時間をおいて再度お試しください。', 'is-err'))
      .finally(() => { if (btn) btn.disabled = false; });
  });
})();

(function () {
  var burger = document.getElementById('navBurger');
  var menu = document.getElementById('navMenu');
  if (!burger || !menu) return;
  function setOpen(open) {
    burger.classList.toggle('is-open', open);
    menu.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.body.classList.toggle('is-menu-open', open);
  }
  burger.addEventListener('click', function () { setOpen(!menu.classList.contains('is-open')); });
  menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('is-open')) setOpen(false); });
  var deskMq = window.matchMedia('(min-width:901px)');
  var onDesk = function (e) { if (e.matches) setOpen(false); };
  if (deskMq.addEventListener) deskMq.addEventListener('change', onDesk);
  else if (deskMq.addListener) deskMq.addListener(onDesk);
})();

(function () {
  var modal = document.getElementById('mhfModal');
  var triggers = document.querySelectorAll('[data-mhf-modal]');
  if (!modal || !triggers.length) return;
  var lastFocus = null;
  function open() {
    lastFocus = document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-modal-open');
    var first = modal.querySelector('.mhf-modal__app');
    if (first) first.focus();
  }
  function close() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-modal-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  triggers.forEach(function (t) {
    t.addEventListener('click', function (e) { e.preventDefault(); open(); });
  });
  modal.addEventListener('click', function (e) { if (e.target.closest('[data-mhf-modal-close]')) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('is-open')) close(); });
})();

// トップに入ったときのポップアップ（管理画面「ポップアップ」で設定）。同じタブでは1回だけ出す（ページ移動のたびに出ると邪魔なため）
(function () {
  var modal = document.getElementById('popup');
  if (!modal) return;
  // 画像を差し替えた（別のポップアップを公開した）ら、同じタブでももう一度出す
  var KEY = 'asakusatv_popup_' + modal.getAttribute('data-popup-id');
  try { if (sessionStorage.getItem(KEY)) return; } catch (e) {}
  var lastFocus = null;
  function close() {
    modal.hidden = true;
    document.body.classList.remove('is-modal-open');
    document.removeEventListener('keydown', onKey);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function onKey(e) { if (e.key === 'Escape') close(); }
  lastFocus = document.activeElement;
  modal.hidden = false;
  document.body.classList.add('is-modal-open');
  document.addEventListener('keydown', onKey);
  modal.addEventListener('click', function (e) { if (e.target.closest('[data-popup-close], .popup__link')) close(); });
  var btn = modal.querySelector('.popup__close');
  if (btn) btn.focus({ preventScroll: true });
  try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
})();

(function () {
  var btn = document.querySelector('.takumi__btn');
  var cards = document.querySelector('.takumi__cards');
  var intro = document.querySelector('.takumi__intro');
  var more = document.querySelector('.takumi__more');
  if (!btn || !cards || !intro) return;
  var mq = window.matchMedia('(max-width:900px)');
  function apply(e) {
    if (e.matches) {
      var anchor = more || cards;
      if (anchor.nextElementSibling !== btn) anchor.after(btn);
    } else {
      if (btn.parentElement !== intro) intro.appendChild(btn);
    }
  }
  apply(mq);
  if (mq.addEventListener) mq.addEventListener('change', apply);
  else if (mq.addListener) mq.addListener(apply);
})();

/* 協賛バナー帯：自動スクロール（継続）＋左右矢印＋スワイプ/ドラッグ
   コンテンツは2セット複製されている前提（front-page.php で $mv_logos ×2）。
   half（1セット分）を超えたら戻して無限ループに見せる。 */
(function () {
  var strip = document.querySelector('.sponsors-strip');
  if (!strip) return;
  var vp = strip.querySelector('.sponsors-strip__viewport');
  var track = strip.querySelector('.sponsors-strip__track');
  var prev = strip.querySelector('.sponsors-strip__nav--prev');
  var next = strip.querySelector('.sponsors-strip__nav--next');
  if (!vp || !track) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SPEED = 60;         // 自動送りの速さ（px/秒）
  var half = 0;           // 1セット分の幅
  // 2セット目の先頭カードまでの距離＝正確な1周分。scrollWidth/2 だと gap 半個分ずれ、
  // 小数だと折り返しで 0 と half を往復して痙攣するため整数に丸める。
  function measure() {
    var kids = track.children, n = kids.length >> 1;
    half = (n && kids[n]) ? Math.round(kids[n].offsetLeft - kids[0].offsetLeft)
                          : Math.round(track.scrollWidth / 2);
  }
  measure();
  window.addEventListener('resize', measure);

  if (window.ResizeObserver) new ResizeObserver(measure).observe(track);
  Array.prototype.forEach.call(track.querySelectorAll('img'), function (img) {
    if (img.complete) return;
    img.addEventListener('load', measure);
    img.addEventListener('error', measure);
  });
  window.addEventListener('load', measure);

  // half を跨いだら巻き戻して無限ループ化
  function wrap() {
    if (half <= 0) return;
    if (vp.scrollLeft >= half) vp.scrollLeft -= half;
    else if (vp.scrollLeft <= 0) vp.scrollLeft += half;
  }

  var paused = false, idleTimer = null;
  function pause(ms) {
    paused = true;
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(function () { paused = false; }, ms || 2500);
  }

  // 自動送り（reduced-motion では止める。矢印/スワイプは有効）
  var carry = 0, last = 0;
  function tick(ts) {
    var dt = last ? Math.min((ts - last) / 1000, 0.05) : 0;
    last = ts;
    if (!paused && !reduce) {
      carry += SPEED * dt;
      var step = carry | 0;
      if (step) {
        carry -= step;
        /* 以前は `vp.scrollLeft += step` のあとに wrap() が scrollLeft を読み直しており、
           1フレームで読み→書き→読み→書きと往復してレイアウトを何度も確定させていた。
           1回読んで巻き戻しまで計算し、1回だけ書く。挙動は同じ。 */
        var x = vp.scrollLeft + step;
        if (half > 0) {
          if (x >= half) x -= half;
          else if (x <= 0) x += half;
        }
        vp.scrollLeft = x;
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // ホバー中は自動送り停止（タッチ端末は mouseleave が来ず戻らないため除外）
  if (window.matchMedia && window.matchMedia('(hover: hover)').matches) {
    strip.addEventListener('mouseenter', function () { paused = true; if (idleTimer) clearTimeout(idleTimer); });
    strip.addEventListener('mouseleave', function () { paused = false; });
  }

  // 矢印
  function step(dir) {
    var amount = Math.min(vp.clientWidth * 0.8, 360) * dir;
    vp.scrollBy({ left: amount, behavior: 'smooth' });
    pause(3000);
  }
  if (prev) prev.addEventListener('click', function () { step(-1); });
  if (next) next.addEventListener('click', function () { step(1); });

  // スワイプ／ドラッグ（タッチはネイティブ、ここではマウスドラッグ＋跨ぎ補正）
  var down = false, interacting = false, startX = 0, startLeft = 0;
  vp.addEventListener('pointerdown', function (e) {
    interacting = true; paused = true;
    if (idleTimer) clearTimeout(idleTimer);
    if (e.pointerType !== 'mouse') return;
    down = true; startX = e.clientX; startLeft = vp.scrollLeft;
    vp.classList.add('is-grabbing');
  });
  vp.addEventListener('pointermove', function (e) {
    if (!down) return;
    vp.scrollLeft = startLeft - (e.clientX - startX);
  });
  function release() {
    if (!interacting) return;
    interacting = false; down = false;
    vp.classList.remove('is-grabbing'); wrap(); pause(2500);
  }
  vp.addEventListener('pointerup', release);
  vp.addEventListener('pointercancel', release);
  vp.addEventListener('pointerleave', release);

  // ユーザーのスクロール（トラックパッド/タッチ）でも巻き戻し補正＆一時停止
  vp.addEventListener('scroll', function () { if (down) return; wrap(); });
  vp.addEventListener('wheel', function () { pause(2500); }, { passive: true });
  vp.addEventListener('touchstart', function () { paused = true; if (idleTimer) clearTimeout(idleTimer); }, { passive: true });
  vp.addEventListener('touchend', function () { pause(2500); }, { passive: true });
})();

/* TikTok：カードを押したときだけモーダルで実フィードを遅延ロード（初期表示は軽量・流れを止めない） */
(function () {
  var openBtn = document.getElementById('ttOpen');
  var modal = document.getElementById('ttModal');
  var slot = document.getElementById('ttSlot');
  if (!openBtn || !modal || !slot) return;

  var handle = openBtn.getAttribute('data-handle') || 'kangoro01';
  var loaded = false, lastFocus = null;

  function buildEmbed() {
    if (loaded) return;
    loaded = true;
    slot.innerHTML =
      '<div class="tt-modal__loading"><span class="tt-modal__spin"></span>読み込み中…</div>' +
      '<blockquote class="tiktok-embed" cite="https://www.tiktok.com/@' + handle + '" ' +
      'data-unique-id="' + handle + '" data-embed-type="creator" style="max-width:100%;min-width:288px">' +
      '<section><a target="_blank" rel="noopener" href="https://www.tiktok.com/@' + handle + '">@' + handle + '</a></section></blockquote>';
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.tiktok.com/embed.js';
    document.body.appendChild(s);
    // 埋め込みが差し変わったらローディング表示を消す（保険で数秒後にも消す）
    var spin = slot.querySelector('.tt-modal__loading');
    setTimeout(function () { if (spin) spin.style.display = 'none'; }, 4000);
  }

  function open() {
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    buildEmbed();
    var closeBtn = modal.querySelector('.tt-modal__close');
    if (closeBtn) closeBtn.focus();
    document.addEventListener('keydown', onKey);
  }
  function close() {
    modal.hidden = true;
    document.body.style.overflow = '';
    document.removeEventListener('keydown', onKey);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function onKey(e) { if (e.key === 'Escape') close(); }

  openBtn.addEventListener('click', open);
  modal.querySelectorAll('[data-tt-close]').forEach(function (el) {
    el.addEventListener('click', close);
  });
})();
