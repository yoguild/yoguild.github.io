// One phone, all the way down: which section is on decides the phone's screen, its side, and the place behind everything.
(function () {
  var root = document.documentElement, $ = function (s, n) { return (n || document).querySelector(s); };
  var all = function (s, n) { return Array.prototype.slice.call((n || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wide = matchMedia('(min-width: 1000px) and (min-height: 600px)');
  var secs = all('.sec'), stage = $('.stage'), phone = $('.phone', stage), layers = all('.scr > .hp', stage);
  var ground = $('.ground'), faces = $('.faces'), tag = $('.typehere'), hl = $('.hl');
  var how = $('.how'), die = $('.die'), corner = $('.corner'), game = $('#game'), rows = all('[data-slide]');
  var active = null, screen = '', H = innerHeight, W = innerWidth, places = {}, here = null, z = 1, flipped = false;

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

  function show(name) {
    if (name === screen) return;
    screen = name;
    var at = layers.findIndex(function (l) { return l.dataset.name === name; });
    layers.forEach(function (l, i) { l.className = 'hp ' + (i === at ? 'on' : i < at ? 'was' : 'next'); });
    faces.classList.toggle('on', name === 'world');
    var on = layers[at];
    if (on.dataset.play && !on.dataset.done) { on.dataset.done = 1; HushiPhone.play(on, on.dataset.play, calm); }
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
      var off = Math.min(W * .27, 480), side = 1, tilt = 0, fall = 0, small = 1;
      secs.forEach(function (s, i) {
        var to = s.dataset.side === 'l' ? -1 : s.dataset.side === 'r' ? 1 : 0;
        if (!to || !i || tops[i] > H) return;
        var p = ease((H * .7 - tops[i]) / (H * .5));
        if (calm) p = p < .5 ? 0 : 1;
        if (to !== side) { tilt += Math.sin(p * Math.PI) * 7 * to; small -= Math.sin(p * Math.PI) * .16; }
        side += (to - side) * p;
      });
      fall = Math.max(0, Math.min(1, (H * .98 - tops[secs.indexOf(die)]) / (H * .62)));
      fall *= fall;
      if (calm) { tilt = 0; small = 1; phone.style.opacity = fall > .3 ? 0 : 1; fall = 0; }
      phone.style.transform = 'translate3d(' + (side * off).toFixed(1) + 'px,' + (fall * H * 1.35).toFixed(1) + 'px,0) rotate(' + (tilt - fall * 34).toFixed(2) + 'deg) scale(' + small.toFixed(3) + ')';
      phone.style.visibility = fall >= 1 ? 'hidden' : '';
      var name = now.dataset.screen, step = 0;
      if (now === how) {
        var t = -tops[secs.indexOf(how)] / (how.offsetHeight - H);
        step = t < .3 ? 0 : t < .66 ? 1 : 2;
        if (step) name = 'hero';
      }
      if (now === game && flipped) name = 'flip';
      hl.style.transform = 'translateY(' + step * 100 + '%)';
      if (name) show(name);
      tag.classList.toggle('gone', now !== secs[0]);
      corner.classList.toggle('on', tops[1] < H * .3 && now !== secs[secs.length - 1]);
    }
    if (now !== active) {
      active = now;
      paint(now.dataset.place, on && now.closest('.walk') && now !== die ? phone : $('.still, figure, .pic', now));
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

  // The coin: a fair flip.
  var disc = $('.disc'), told = $('.told'), calls = all('[data-call]'), busy = false, turns = 0;
  calls.forEach(function (b) {
    b.onclick = function () {
      if (busy) return;
      busy = true;
      var call = b.dataset.call, up = Math.random() < .5 ? 'heads' : 'tails', won = call === up;
      press(calls, b);
      told.textContent = 'You called ' + call + '.';
      // Heads rests on a whole turn, tails on a half.
      turns = Math.ceil(turns) + (calm ? 0 : 4) + (up === 'tails' ? .5 : 0);
      disc.style.transform = 'rotateY(' + turns * 360 + 'deg)';
      if (!calm) disc.animate([{ translate: '0 0' }, { translate: '0 -90px', easing: 'ease-in' }, { translate: '0 0' }], { duration: 1100, easing: 'ease-out' });
      setTimeout(function () {
        busy = false;
        flipped = true;
        told.textContent = (up === 'heads' ? 'Heads. ' : 'Tails. ') + (won ? 'You win. He has to read it out loud.' : 'You lose. You owe Ren a favour.');
        var big = root.classList.contains('walk-on');
        HushiPhone.play(big ? layers.find(function (l) { return l.dataset.name === 'flip'; }) : $('#flip-here'), won ? 'won' : 'lost', calm);
        ask();
      }, calm ? 0 : 1150);
    };
  });

  // Where to? The whole page goes there.
  var ways = all('[data-go]');
  ways.forEach(function (b) {
    b.onclick = function () { press(ways, b); paint(b.dataset.go, b); };
    b.onpointerenter = b.onfocus = function () { place(b.dataset.go); };
  });

  var env = $('.env');
  env.onclick = function () {
    var open = env.parentNode.classList.toggle('open');
    env.setAttribute('aria-expanded', open);
    $('.cap', env).textContent = open ? 'Tap to close' : 'A letter from Ren. Tap to open';
  };

  function fit() {
    H = innerHeight; W = innerWidth;
    root.classList.toggle('walk-on', wide.matches);
    root.classList.toggle('walk-off', !wide.matches);
    ask();
  }
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', fit);
  fit();
})();
