// The creators page: one studio window, all the way down, with a reader's phone in front of it. Which section is on decides what both
// show, their side, and the place behind everything. The places open the same way as on the Hushi page (hushi.js).
(function () {
  var root = document.documentElement, $ = function (s, n) { return (n || document).querySelector(s); };
  var all = function (s, n) { return Array.prototype.slice.call((n || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wide = matchMedia('(min-width: 1000px) and (min-height: 600px)');
  var secs = all('.sec'), desk = $('.desk'), wins = all('.win img'), layers = all('.scr > .hp', desk), chat = layers[0];
  var ground = $('.ground'), corner = $('.corner'), rows = all('[data-slide]');
  var active = null, playing = '', H = innerHeight, W = innerWidth, places = {}, here = null, z = 1;

  // Ren's first line is the story's own; Sora's and Kaito's are from the same real playthrough as the ones in chats.js.
  var C = HushiPhone.chats;
  C.open = { at: 'class', who: ['ren'], lines: [
    ['nar', 'A thick cream envelope slides out of *Ren*’s bag. Your name is on the front.'],
    ['ren', '-He stops in the doorway. The smirk falls off his face the second he sees his open bag.', '“Hey! What are you doing in my bag?!”'],
  ] };
  C.sora = { at: 'rooftop', who: ['kaito', 'sora'], lines: C.secret.lines.slice(0, 2) };
  C.kaito = { at: 'rooftop', who: ['kaito', 'sora'], lines: C.secret.lines.slice(2) };

  // A place is one full-screen picture. It is made (and so loaded) one section before it is needed.
  function place(name) {
    if (!places[name]) {
      var el = document.createElement('div');
      el.className = 'pl at-' + name;
      el.innerHTML = '<div><i></i><b></b></div>';
      ground.append(el);
      places[name] = el;
    }
    return places[name];
  }
  // The opening circle: a round box grows while what is in it shrinks back by the same amount, so the picture stands still. Both are
  // plain scaling, which the graphics chip does alone; a growing clip-path stuttered on a real phone (RMX2170, 2026-12-25).
  var GROW = [], HOLD = [];
  (function () {
    var x0;
    for (var k = 0; k <= 44; k++) {
      var u = .1 * Math.pow(10, k / 44), v = 1 - u, x = 1.35 * v * v * u + .6 * v * u * u + u * u * u, size = u * u * (3 - 2 * u);
      if (!k) x0 = x;
      var at = Math.min(1, (x - x0) / (1 - x0));
      GROW.push({ offset: at, transform: 'scale(' + size + ')' });
      HOLD.push({ offset: at, transform: 'scale(' + 1 / size + ')' });
    }
  })();
  function shape(el, cx, cy, far) {
    var box = el.style, inner = el.firstChild.style, px = function (n) { return n + 'px'; };
    if (far === undefined) { box.inset = box.width = box.height = box.borderRadius = box.willChange = inner.cssText = ''; return; }
    box.inset = px(cy - far) + ' auto auto ' + px(cx - far);
    box.width = box.height = px(far * 2);
    box.borderRadius = '50%';
    box.willChange = 'transform';
    inner.cssText = 'inset:' + px(far - cy) + ' auto auto ' + px(far - cx) + ';width:' + px(ground.clientWidth) + ';height:' + px(ground.clientHeight) + ';transform-origin:' + px(cx) + ' ' + px(cy) + ';will-change:transform';
  }
  function settle(el) {
    if (el.opening) el.opening.cancel();
    if (el.hold) el.hold.cancel();
    el.opening = el.hold = null;
    shape(el);
  }

  // The next place opens out of the phone, or out of whatever was pressed.
  function paint(name, from) {
    var el = place(name), last = here;
    el.dataset.side = active.dataset.side;
    if (el === last) return;
    here = el;
    var off = function () { if (here === el) Object.keys(places).forEach(function (k) { if (places[k] !== el) { places[k].classList.remove('on'); settle(places[k]); } }); };
    // Back to the place that is still under a half-open one: that one closes again.
    if (last && last.under === el && last.opening && last.opening.playState === 'running') {
      last.opening.reverse();
      if (last.hold) last.hold.reverse();
      last.opening.onfinish = off;
      return;
    }
    settle(el);
    el.under = last;
    el.style.zIndex = ++z;
    el.classList.add('on');
    if (!last) return;
    var done = function () { settle(el); off(); };
    if (calm) { el.opening = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); el.opening.onfinish = done; return; }
    var r = from && from.getBoundingClientRect(), cx = W / 2, cy = H;
    if (r && r.width) { cx = r.left + r.width / 2; cy = Math.max(0, Math.min(H, r.top + r.height / 2)); }
    var far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 20;
    shape(el, cx, cy, far);
    el.opening = el.animate(GROW, { duration: 860, fill: 'both' });
    el.hold = el.firstChild.animate(HOLD, { duration: 860, fill: 'both' });
    el.opening.onfinish = done;
  }

  function show(win, phone, says) {
    wins.forEach(function (i) { i.classList.toggle('on', i.dataset.name === win); });
    desk.classList.toggle('alone', !win);
    desk.classList.toggle('bare', !phone);
    if (!phone) return;
    var at = layers.findIndex(function (l) { return l.dataset.name === phone; });
    layers.forEach(function (l, i) { l.className = 'hp ' + (i === at ? 'on' : i < at ? 'was' : 'next'); });
    if (phone === 'chat' && playing !== says) { playing = says; HushiPhone.play(chat, says, calm); }
  }
  function open(sec) {
    var d = sec.dataset;
    show(d.win, d.phone || (d.chatIs ? 'chat' : ''), d.chatIs);
  }

  var ease = function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  function tick() {
    raf = 0;
    var on = root.classList.contains('walk-on'), now = secs[0], at = 0;
    var tops = secs.map(function (s) { return s.getBoundingClientRect().top; });
    secs.forEach(function (s, i) {
      if (tops[i] <= H * (on ? .52 : .62)) { now = s; at = i; }
      if (tops[i] <= H * (on ? .34 : .7)) s.classList.add('seen');
    });
    if (on) {
      var side = 1;
      secs.forEach(function (s, i) {
        var to = s.dataset.side === 'l' ? -1 : s.dataset.side === 'r' ? 1 : 0;
        if (!to || !i || tops[i] > H) return;
        var p = ease((H * .7 - tops[i]) / (H * .5));
        if (calm) p = p < .5 ? 0 : 1;
        side += (to - side) * p;
      });
      desk.style.transform = 'translate3d(' + (side * Math.min(W * .235, 400)).toFixed(1) + 'px,0,0)';
    }
    corner.classList.toggle('on', on && tops[1] < H * .3 && now !== secs[secs.length - 1]);
    if (now !== active) {
      active = now;
      var held = $('.who [aria-pressed=true]', now);
      paint(held ? held.dataset.at : now.dataset.place, on && now.closest('.walk') ? desk : $('.still, .vol3', now));
      if (on && now.dataset.win !== undefined) { if (held) pick(held); else open(now); }
      if (secs[at + 1]) place(secs[at + 1].dataset.place);
    }
    if (calm) return;
    // The picture drifts a little while its section passes.
    var gone = Math.max(0, Math.min(1, (H - tops[at]) / (now.offsetHeight + H)));
    here.firstChild.firstChild.style.transform = 'translate3d(0,' + ((.5 - gone) * 5).toFixed(2) + '%,0)';
    rows.forEach(function (ul) {
      var r = ul.parentNode.getBoundingClientRect(), t = (r.top + r.height / 2) / H;
      if (t > -.3 && t < 1.3) ul.style.transform = 'translateX(' + ((t - .5) * -ul.dataset.slide * W * .09).toFixed(1) + 'px)';
    });
  }
  var raf = 0, ask = function () { if (!raf) raf = requestAnimationFrame(tick); };
  var press = function (list, b) { list.forEach(function (o) { o.setAttribute('aria-pressed', o === b); }); };

  // Who: what the writer typed, beside what that person said to a player.
  var names = all('[data-who]'), pair = $('.pair');
  function pick(b) {
    press(names, b);
    if (root.classList.contains('walk-on')) return show(b.dataset.who, 'chat', b.dataset.says);
    var img = $('img', pair);
    img.src = '/assets/screens/studio-' + b.dataset.who + '-s.webp';
    img.alt = 'The Creator studio: how ' + $('b', b).textContent + ' acts and talks';
    said = b.dataset.says;
    HushiPhone.play($('.hp', pair), said, calm);
  }
  // Stacked page: Ren's answer stands there, and plays once it comes into view, unless someone was pressed before that.
  var said = '';
  HushiPhone.play($('.hp', pair), 'letter', true);
  if (!calm && 'IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      seen.disconnect();
      HushiPhone.play($('.hp', pair), said || 'letter');
    }, { threshold: .35 });
    seen.observe($('.hp', pair));
  }
  names.forEach(function (b) {
    b.onclick = function () { playing = ''; pick(b); paint(b.dataset.at, b); };
    b.onpointerenter = b.onfocus = function () { place(b.dataset.at); };
  });

  // Try a place: the whole page goes there.
  var ways = all('[data-go]');
  ways.forEach(function (b) {
    b.onclick = function () { press(ways, b); paint(b.dataset.go, b); };
    b.onpointerenter = b.onfocus = function () { place(b.dataset.go); };
  });

  function fit() {
    H = innerHeight; W = innerWidth;
    var was = root.classList.contains('walk-on');
    root.classList.toggle('walk-on', wide.matches);
    root.classList.toggle('walk-off', !wide.matches);
    if (was !== wide.matches) active = null;
    ask();
  }
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', fit);
  fit();
})();
