(function () {
  'use strict';

  var hero = document.getElementById('hero');
  if (!hero) return;

  var reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  
  /* タイムコード表示。
     以前は setInterval(1000/30) で毎秒30回 DOM を更新し続けており、
     ヒーローが画面外に出たあとも、タブが裏に回っても回り続けてメインスレッドを占有していた。
     requestAnimationFrame に変え、さらにヒーローが可視のときだけ回すようにする。
     表示は 30fps 相当のまま（見た目は変わらない）。 */
  (function timecode() {
    var el = document.getElementById('hero-tc');
    if (!el || reduceMotion) return;

    var STEP = 1000 / 30;
    var f = 0, prev = 0, acc = 0, running = false, onScreen = true;
    function pad(n) { return (n < 10 ? '0' : '') + n; }

    function frame(ts) {
      if (!onScreen || document.hidden) { running = false; prev = 0; return; }
      requestAnimationFrame(frame);
      if (!prev) { prev = ts; return; }
      acc += ts - prev;
      prev = ts;
      if (acc < STEP) return;
      // 復帰時に溜まった分を一気に回さないよう、進めるフレーム数に上限を置く
      f += Math.min(Math.floor(acc / STEP), 4);
      acc = 0;
      var fr = f % 30, s = Math.floor(f / 30) % 60,
          m = Math.floor(f / 1800) % 60, h = Math.floor(f / 108000) % 24;
      el.textContent = pad(h) + ':' + pad(m) + ':' + pad(s) + ':' + pad(fr);
    }
    function run() {
      if (running || !onScreen || document.hidden) return;
      running = true; prev = 0;
      requestAnimationFrame(frame);
    }

    new IntersectionObserver(function (entries) {
      onScreen = entries[0].isIntersecting;
      run();
    }, { threshold: 0 }).observe(hero);
    document.addEventListener('visibilitychange', run);
    run();
  })();

  
  var canvas = hero.querySelector('.hero__canvas');
  if (!canvas) return;

  function webglSupported() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext &&
        (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  }
  function fallback() { canvas.style.display = 'none'; }

  if (reduceMotion || !webglSupported()) { fallback(); return; }

  var THREE_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  if (window.THREE) { init(); }
  else {
    var s = document.createElement('script');
    s.src = THREE_SRC; s.async = true; s.onload = init; s.onerror = fallback;
    document.head.appendChild(s);
  }

  function init() {
    var THREE = window.THREE;
    if (!THREE) { fallback(); return; }

    var lowCore = (navigator.hardwareConcurrency || 8) <= 4;
    var narrow = window.matchMedia('(max-width: 768px)').matches;
    var isMobile = narrow || lowCore;
    var COUNT = isMobile ? 85 : 160;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(60, hero.clientWidth / hero.clientHeight, 1, 1000);
    camera.position.z = 300;

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
    } catch (e) { fallback(); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(hero.clientWidth, hero.clientHeight, false);

   
    function sparkTexture() {
      var S = 64, c = document.createElement('canvas'); c.width = c.height = S;
      var g = c.getContext('2d'), C = S / 2;
      g.globalCompositeOperation = 'lighter';
     
      var core = g.createRadialGradient(C, C, 0, C, C, S * 0.22);
      core.addColorStop(0, 'rgba(255,255,255,1)');
      core.addColorStop(0.5, 'rgba(255,255,255,0.55)');
      core.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = core; g.beginPath(); g.arc(C, C, S * 0.22, 0, Math.PI * 2); g.fill();
     
      var hb = g.createLinearGradient(0, C, S, C);
      hb.addColorStop(0, 'rgba(255,255,255,0)');
      hb.addColorStop(0.5, 'rgba(255,255,255,0.95)');
      hb.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = hb; g.fillRect(0, C - 1, S, 2);
      var vb = g.createLinearGradient(C, 0, C, S);
      vb.addColorStop(0, 'rgba(255,255,255,0)');
      vb.addColorStop(0.5, 'rgba(255,255,255,0.95)');
      vb.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = vb; g.fillRect(C - 1, 0, 2, S);
      var t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
    }

   
    var PALETTE = [
      { c: new THREE.Color('#ffffff'), w: 0.40 },
      { c: new THREE.Color('#35d6e6'), w: 0.18 },
      { c: new THREE.Color('#e8763a'), w: 0.15 },
      { c: new THREE.Color('#57c98a'), w: 0.15 },
      { c: new THREE.Color('#e8c878'), w: 0.12 } 
    ];
    function pickColor() {
      var r = Math.random(), a = 0;
      for (var k = 0; k < PALETTE.length; k++) { a += PALETTE[k].w; if (r <= a) return PALETTE[k].c; }
      return PALETTE[0].c;
    }

    var SPREAD_X = 900, SPREAD_Y = 520, SPREAD_Z = 340;
    var positions = new Float32Array(COUNT * 3);
    var colors    = new Float32Array(COUNT * 3);
    var base      = new Float32Array(COUNT * 3);
    var speeds    = new Float32Array(COUNT);
    var sway      = new Float32Array(COUNT);
    var swaySpeed = new Float32Array(COUNT);
    var glow      = new Float32Array(COUNT);
    var twPhase   = new Float32Array(COUNT);
    var twSpeed   = new Float32Array(COUNT);

    for (var i = 0; i < COUNT; i++) {
      positions[i * 3]     = (Math.random() - 0.5) * SPREAD_X;
      positions[i * 3 + 1] = (Math.random() - 0.5) * SPREAD_Y;
      positions[i * 3 + 2] = (Math.random() - 0.5) * SPREAD_Z;
      var col = pickColor();
      base[i * 3] = col.r; base[i * 3 + 1] = col.g; base[i * 3 + 2] = col.b;
      colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
      speeds[i] = 0.02 + Math.random() * 0.06;     
      sway[i] = Math.random() * Math.PI * 2;
      swaySpeed[i] = 0.002 + Math.random() * 0.003;
      glow[i] = 0.55 + Math.random() * 0.45;
      twPhase[i] = Math.random() * Math.PI * 2;
      twSpeed[i] = 0.03 + Math.random() * 0.07;     
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    var mat = new THREE.PointsMaterial({
      size: isMobile ? 15 : 18, map: sparkTexture(), vertexColors: true,
      transparent: true, opacity: 1, depthWrite: false,
      sizeAttenuation: true, blending: THREE.AdditiveBlending
    });
    var points = new THREE.Points(geo, mat);
    scene.add(points);
    var pos = geo.attributes.position.array;
    var col2 = geo.attributes.color.array;

    var tx = 0, ty = 0, cx = 0, cy = 0;
    window.addEventListener('pointermove', function (e) {
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
    }, { passive: true });

    var visible = true, active = false;
    function start() { if (active || !visible || document.hidden) return; active = true; loop(); }
    function loop() {
      if (!visible || document.hidden) { active = false; return; }
      requestAnimationFrame(loop);
      for (var i = 0; i < COUNT; i++) {
        pos[i * 3 + 1] += speeds[i];
        sway[i] += swaySpeed[i];
        pos[i * 3] += Math.sin(sway[i]) * 0.06;
        if (pos[i * 3 + 1] > SPREAD_Y / 2) {
          pos[i * 3 + 1] = -SPREAD_Y / 2;
          pos[i * 3] = (Math.random() - 0.5) * SPREAD_X;
        }
        twPhase[i] += twSpeed[i];
        var t = 0.5 + 0.5 * Math.sin(twPhase[i]);
        var flash = t * t * t;                        
        var g = glow[i] * (0.6 + 0.4 * flash);        
        col2[i * 3]     = base[i * 3]     * g;
        col2[i * 3 + 1] = base[i * 3 + 1] * g;
        col2[i * 3 + 2] = base[i * 3 + 2] * g;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
      cx += (tx - cx) * 0.05; cy += (ty - cy) * 0.05;
      points.rotation.y = cx * 0.22; points.rotation.x = cy * 0.15;
      renderer.render(scene, camera);
    }

    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting; if (visible) start();
    }, { threshold: 0 }).observe(hero);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });

    /* スクロール連動フェード。
       以前は scroll ハンドラの中で hero.offsetHeight を「読み」、直後に canvas.style.opacity を
       「書いて」いたため、スクロールのたびに強制同期レイアウト（forced reflow）が起きていた。
       高さは resize 時だけ測ってキャッシュし、書き込みは rAF に1フレーム1回だけまとめる。
       見た目の挙動は同じ。 */
    var heroH = hero.offsetHeight || 1;
    var scrollTicking = false;

    function applyScroll() {
      scrollTicking = false;
      var p = window.scrollY / heroH; p = p < 0 ? 0 : (p > 1 ? 1 : p);
      canvas.style.opacity = (1 - p).toFixed(3);
    }
    function onScroll() {
      if (scrollTicking) return;
      scrollTicking = true;
      requestAnimationFrame(applyScroll);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    applyScroll();

    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        heroH = hero.offsetHeight || 1;
        camera.aspect = hero.clientWidth / hero.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(hero.clientWidth, hero.clientHeight, false);
        applyScroll();
      }, 150);
    }, { passive: true });

    start();
  }
})();
