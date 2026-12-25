/* The live Hushi chat phone. <div class="hp" data-chat="letter"></div>, or HushiPhone.play(el, 'letter').
   Ren, Kaito and Sora's lines are from a real playthrough of P.S. I Hate You (17 December 2026), shortened, the player's name left out.
   Urania's line is from her world's own page. Narration in between is ours. "-" at the start = something done, not said. */
(function () {
  var FACE = { ren: '/assets/faces/ren.webp', kaito: '/assets/faces/kaito.webp', sora: '/assets/faces/sora.webp', urania: '/assets/faces/urania.webp' };
  var NAME = { ren: 'Ren Takahashi', kaito: 'Kaito Hayashi', sora: 'Sora Mizuki', urania: 'Urania' };
  var BG = { 'class': '/assets/places/class-s.webp', rooftop: '/assets/places/rooftop-s.webp', music: '/assets/places/music-s.webp', shrine: '/assets/places/shrine-s.webp', sanctuary: '/assets/places/sanctuary-s.webp' };
  var PLACE = {
    'class': ['Classroom 4-B', 'Your homeroom'], rooftop: ['School Rooftop', 'Above the noise'], music: ['Old Music Room', 'Where nobody goes outside club hours'],
    shrine: ['Riverside Shrine Steps', 'Above the river'], sanctuary: ['Celestial Sanctuary', 'Past the edge of the mortal world'],
  };
  var CHATS = {
    letter: { at: 'class', who: ['ren', 'kaito'], lines: [
      ['nar', 'A letter fell out of *Ren*’s bag. It has your name on it.'],
      ['me', '-I lean in so only he can hear.', '“Sealed council letters don’t have my name on the front in your handwriting, Ren.”'],
      ['ren', '-He goes completely still.', '“You did read it.”'],
      ['kaito', '“Ooh, first names. Ren, when’d she stop calling you Takahashi?”'],
    ] },
    secret: { at: 'rooftop', who: ['kaito', 'sora'], lines: [
      ['kaito', '“That’s fine. I don’t wanna know. I’m a vault.”'],
      ['sora', '“You’re a colander.”'],
      ['me', '“Field trip. Sure. Kyoto. Temples.”'],
      ['kaito', '“I’m not the sharpest knife, but even I know temples don’t close in April.”'],
    ] },
    lost: { at: 'music', who: ['ren'], lines: [
      ['nar', 'It lands on the other side. *Ren* wins the flip.'],
      ['ren', '-He looks at you sideways, the grin arriving slow.', '“So you owe me.”', '“Don’t look like that. I’m not cashing it in yet. A favour’s better saved.”'],
    ] },
    won: { at: 'music', who: ['ren'], lines: [
      ['nar', 'You called it. *Ren* has to read his letter out loud.'],
      ['ren', '-A short breath through his nose that’s almost a laugh.', '“Best flip I ever lost.”'],
    ] },
    remember: { at: 'shrine', who: ['ren'], lines: [
      ['nar', 'Hours later. The lanterns are lit.'],
      ['me', '“What did I beat you at today, and what did it cost you?”'],
      ['ren', '-He counts on his fingers.', '“You beat me at the coin flip. Cost me the whole letter, out loud, in front of you, in class.”'],
    ] },
    confess: { at: 'shrine', who: ['ren'], lines: [
      ['ren', '-He comes up with the cream envelope, wax seal still whole.', '“I’ve been carrying it around like an idiot because I never figured out where a person hands over something like that.”', '“So here’s me saying it, and then the envelope’s yours. I like you.”', '“The pens, your desk, all of it is me being a coward with a good aim.”'],
    ] },
    stars: { at: 'sanctuary', who: ['urania'], lines: [
      ['nar', 'Twelve zodiac signs glow over the dome like night-lights. *Urania* slides a plate of star cookies towards you.'],
      ['urania', '“Take a seat, traveler. The stars are listening, and so am I!”'],
    ] },
  };
  var BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 5l-7 7 7 7"/></svg>';
  var STAR = '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 2l2.4 7.600L22 12l-7.600 2.400L12 22l-2.400-7.600L2 12l7.600-2.400z"/></svg>';
  var SEND = '<svg viewBox="0 0 24 24" fill="#fff"><path d="M3 4l18 7-8 2.400L10.600 21z"/></svg>';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var make = function (cls, html) { var d = document.createElement('div'); d.className = cls; d.innerHTML = html || ''; return d; };
  var part = function (t) { return t[0] === '-' ? '<p class="act">' + t.slice(1) + '</p>' : '<p>' + t + '</p>'; };

  function play(el, name, still) {
    var c = CHATS[name], run = (el._run = (el._run || 0) + 1), alive = function () { return el._run === run; };
    el.textContent = '';
    var box = make('hp-in'), log = make('hp-log'), typing = document.createElement('span'), bar = make('hp-box', '<u>' + STAR + '</u>');
    box.style.backgroundImage = 'url(' + BG[c.at] + ')';
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', 'A Hushi chat. ' + c.lines.map(function (l) { return (NAME[l[0]] || (l[0] === 'me' ? 'You' : 'Story')) + ': ' + l.slice(1).join(' ').replace(/[*]|(^| )-/g, ' '); }).join(' '));
    box.append(make('hp-top', BACK + '<div><b>' + PLACE[c.at][0] + '</b><small>' + PLACE[c.at][1] + '</small></div><span class="hp-here">' + c.who.map(function (w) { return '<img src="' + FACE[w] + '" alt="">'; }).join('') + '</span>'));
    typing.textContent = 'Do or say something';
    bar.append(typing);
    bar.insertAdjacentHTML('beforeend', '<u>' + SEND + '</u>');
    box.append(log, bar);
    el.append(box);
    function put(l) {
      var kind = l[0], cls = still ? '' : ' in';
      if (kind === 'nar') return log.append(make('hp-nar' + cls, l[1].replace(/\*([^*]+)\*/g, '<em>$1</em>')));
      if (kind !== 'me') log.append(make('hp-who' + cls, '<img src="' + FACE[kind] + '" alt="">' + NAME[kind]));
      log.append(make('hp-msg' + (kind === 'me' ? ' me' : '') + cls, l.slice(1).map(part).join('')));
    }
    if (still || calm) { still = true; c.lines.forEach(put); return Promise.resolve(); }
    return c.lines.reduce(function (p, l, i) {
      return p.then(function () {
        if (!alive()) return;
        // The first line is there at once: the phone is never empty.
        if (!i) { put(l); return wait(l[0] === 'nar' ? 900 : 1100); }
        if (l[0] === 'nar') { put(l); return wait(900); }
        if (l[0] === 'me') {
          var text = l.slice(1).join(' ').replace(/^-/, ''), n = 0;
          typing.className = 'on';
          return new Promise(function (done) {
            (function key() {
              if (!alive()) return done();
              typing.textContent = text.slice(0, (n += 3));
              if (n < text.length) setTimeout(key, 34); else setTimeout(done, 300);
            })();
          }).then(function () { if (!alive()) return; typing.className = ''; typing.textContent = 'Do or say something'; put(l); return wait(450); });
        }
        var dots = make('hp-dots', '<i></i><i></i><i></i>');
        log.append(dots);
        return wait(900).then(function () { dots.remove(); if (alive()) put(l); return wait(800); });
      });
    }, Promise.resolve());
  }
  window.HushiPhone = { play: play, chats: CHATS };
  document.querySelectorAll('.hp[data-chat]').forEach(function (el) {
    play(el, el.dataset.chat, true);
    if (calm || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); play(el, el.dataset.chat); } }, { threshold: .35 });
    io.observe(el);
  });
})();
