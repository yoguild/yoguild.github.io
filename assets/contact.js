// The contact page: checks the letter, sends it, then folds it into the envelope. Without this script the form still sends.
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var form = $('.letter'), told = $('.told'), send = $('.send'), post = $('.post'), copy = $('.copy');
  var TOLD = {
    invalid: 'Check what it is about, your message and your email address.',
    busy: 'Too many messages at once. Wait a minute, then send it again.',
    failed: 'Your message was not sent. Try again in a moment. What you wrote is still here.',
  };
  var busy = false;

  // What is missing, in our words and next to the button; the first field with a problem gets the focus.
  function problem() {
    var text = form.message.value.trim();
    if (!form.about.value) return [form.about[0], 'Pick what it is about.'];
    if (text.length < 10) return [form.message, text ? 'Write a little more, at least 10 characters.' : 'Write your message first.'];
    if (!form.email.value.trim()) return [form.email, 'Add your email address, so we can answer.'];
    if (!form.email.checkValidity() || !/@.+\../.test(form.email.value)) return [form.email, 'That email address looks incomplete.'];
    return null;
  }
  function say(text) { told.textContent = text; }

  form.noValidate = true;
  // What was wrong is taken back as soon as it is being put right.
  form.addEventListener('input', function (e) {
    if (busy) return;
    e.target.removeAttribute('aria-invalid');
    say('');
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    [form.message, form.email].forEach(function (f) { f.removeAttribute('aria-invalid'); });
    var p = problem();
    if (p) {
      say(p[1]);
      if (p[0].type !== 'radio') p[0].setAttribute('aria-invalid', 'true');
      p[0].focus();
      return;
    }
    busy = true;
    send.setAttribute('aria-disabled', 'true');
    say('Sending…');
    var stop = new AbortController(), late = setTimeout(function () { stop.abort(); }, 20000);
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { accept: 'application/json' }, signal: stop.signal })
      .then(function (r) { return r.json(); })
      .then(function (r) { return r.code; }, function () { return 'failed'; })
      .then(function (code) {
        clearTimeout(late);
        busy = false;
        send.removeAttribute('aria-disabled');
        if (code !== 'sent') return say(TOLD[code] || TOLD.failed);
        say('');
        $('.to').textContent = form.email.value.trim();
        post.classList.add('sent');
        $('.done').hidden = false;
        $('.done h2').focus({ preventScroll: true });
        $('.done').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      });
  });

  $('.again').onclick = function () {
    form.message.value = '';
    post.classList.remove('sent');
    $('.done').hidden = true;
    form.message.focus();
  };

  if (navigator.clipboard) {
    copy.hidden = false;
    copy.onclick = function () {
      navigator.clipboard.writeText('support@yoguild.com').then(function () {
        copy.textContent = 'Copied';
        setTimeout(function () { copy.textContent = 'Copy'; }, 2000);
      }, function () { copy.hidden = true; });
    };
  }
})();
