// The contact page: checks the letter, sends it, then folds it into the envelope. Without this script the form still sends.
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var form = $('.letter'), told = $('.told'), send = $('.send'), post = $('.post'), copy = $('.copy');
  var TOLD = {
    invalid: 'Check what it is about, your message and your email address.',
    files: 'Those files cannot come along: up to 3 pictures, PDF, TXT or MD files, 2 MB together.',
    busy: 'Too many messages at once. Wait a minute, then send it again.',
    failed: 'Your message was not sent. Try again in a moment. What you wrote is still here.',
  };
  var busy = false, picker = form.files, files = [], list = $('.files'), MOST = 3, BYTES = 2 * 1024 * 1024;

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

  // Pictures are made smaller here: quicker to send, and what a camera hides in a photo (such as the place) stays behind.
  // 'PDF', 'TXT', 'MD', 'picture', or nothing when the file may not come along. Browsers often do not know what .md is, so the name decides.
  function kind(f) {
    var ext = (/\.(pdf|txt|md)$/i.exec(f.name) || [])[1];
    return ext ? ext.toUpperCase() : /^image\/(?!svg)/.test(f.type) ? 'picture' : '';
  }
  function smaller(file) {
    if (kind(file) !== 'picture') return Promise.resolve(file);
    return createImageBitmap(file).then(function (pic) {
      var by = Math.min(1, 1600 / Math.max(pic.width, pic.height)), c = document.createElement('canvas'), x = c.getContext('2d');
      c.width = Math.max(1, Math.round(pic.width * by));
      c.height = Math.max(1, Math.round(pic.height * by));
      x.fillStyle = '#fff';
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(pic, 0, 0, c.width, c.height);
      return new Promise(function (done, no) {
        c.toBlob(function (b) { if (b) done(new File([b], file.name.replace(/\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg' })); else no(); }, 'image/jpeg', .8);
      });
    });
  }
  var size = function (n) { return n < 1e6 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; };
  function show() {
    list.querySelectorAll('img').forEach(function (i) { URL.revokeObjectURL(i.src); });
    list.textContent = '';
    files.forEach(function (f, at) {
      var li = document.createElement('li'), sheet = document.createElement('span'), name = document.createElement('b'), much = document.createElement('small'), off = document.createElement('button');
      sheet.className = 'sheet';
      if (kind(f) !== 'picture') sheet.textContent = kind(f);
      else { var pic = new Image(); pic.alt = ''; pic.src = URL.createObjectURL(f); sheet.append(pic); }
      name.textContent = name.title = f.name;
      much.textContent = size(f.size);
      off.type = 'button';
      off.setAttribute('aria-label', 'Remove ' + f.name);
      off.onclick = function () { files.splice(at, 1); show(); say(''); picker.focus(); };
      li.append(sheet, name, much, off);
      list.append(li);
    });
  }
  picker.addEventListener('change', function () {
    var added = Array.prototype.slice.call(picker.files);
    picker.value = '';
    if (!added.length || busy) return;
    var odd = added.filter(function (f) { return !kind(f); });
    if (odd.length) return say('Only pictures, PDF, TXT and MD files can come along.');
    if (files.length + added.length > MOST) return say('Up to 3 files. Remove one first.');
    say('Adding…');
    Promise.all(added.map(smaller)).then(function (ready) {
      if (files.concat(ready).reduce(function (n, f) { return n + f.size; }, 0) > BYTES) return say('Too big: 2 MB together at most.');
      if (files.length + ready.length > MOST) return say('Up to 3 files. Remove one first.');
      files = files.concat(ready);
      show();
      say('');
    }, function () { say('One of those pictures could not be read. Try another one.'); });
  });

  form.noValidate = true;
  // What was wrong is taken back as soon as it is being put right.
  form.addEventListener('input', function (e) {
    if (busy || e.target === picker) return;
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
    say(files.length ? 'Sending. Files can take half a minute…' : 'Sending…');
    var body = new FormData(form), stop = new AbortController(), late = setTimeout(function () { stop.abort(); }, files.length ? 90000 : 20000);
    body.delete('files');
    files.forEach(function (f) { body.append('files', f); });
    fetch(form.action, { method: 'POST', body: body, headers: { accept: 'application/json' }, signal: stop.signal })
      .then(function (r) { return r.json(); })
      .then(function (r) { return r.code; }, function () { return 'failed'; })
      .then(function (code) {
        clearTimeout(late);
        busy = false;
        send.removeAttribute('aria-disabled');
        if (code !== 'sent') return say(code === 'failed' && files.length ? 'Your message was not sent. Try again, or remove the files and send only the message.' : TOLD[code] || TOLD.failed);
        say('');
        files = [];
        show();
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
