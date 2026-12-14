(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const number = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const bar = $('.masthead');
  const menu = $('.menu-btn');
  const links = Array.from(document.querySelectorAll('nav a'));
  const sections = links.map(link => $(link.hash));
  const setIcon = (button, id) => button.querySelector('use').setAttribute('href', '#' + id);

  function toggleMenu(show) {
    bar.classList.toggle('expanded', show);
    menu.setAttribute('aria-expanded', String(show));
    setIcon(menu, show ? 'close' : 'menu');
  }
  menu.addEventListener('click', () => toggleMenu(!bar.classList.contains('expanded')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && bar.classList.contains('expanded')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  function highlight() {
    bar.classList.toggle('stuck', window.scrollY > 20);
    let current = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= Math.max(innerHeight * .34, 145)) current = i;
    });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3) current = sections.length - 1;
    links.forEach((link,i) => {
      if (current === i) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', highlight, {passive:true});
  window.addEventListener('resize', highlight);
  window.addEventListener('load', highlight);

  // The count is private to this browser. A storage restriction doesn't disable counting.
  const key = 'yade-saeed.salawat';
  const counter = $('#count');
  const dial = $('#dial');
  const reset = $('#reset-btn');
  let count = 0;
  function storedCount() {
    try {
      const n = Number(localStorage.getItem(key));
      return Number.isSafeInteger(n) && n >= 0 ? n : 0;
    } catch (_) { temporary(); return count; }
  }
  function temporary() { $('#local-note').textContent = 'شمارش فقط تا وقتی این صفحه باز است باقی می‌ماند.'; }
  const beads = Array.from({length:33}, (_, i) => {
    const bead = document.createElement('i');
    const angle = i * Math.PI * 2 / 33;
    bead.style.left = (50 - Math.sin(angle)*46.4) + '%';
    bead.style.top = (50 - Math.cos(angle)*46.4) + '%';
    $('#beads').appendChild(bead);
    return bead;
  });
  function update(n, save=false) {
    count = n;
    if (save) {
      try { localStorage.setItem(key, String(n)); } catch (_) { temporary(); }
    }
    counter.textContent = number(count);
    counter.style.fontSize = count > 999 ? Math.max(14, 222 / String(count).length) + 'px' : '';
    reset.disabled = !count;
    const active = count ? (count - 1) % 33 + 1 : 0;
    beads.forEach((el, i) => el.classList.toggle('lit', i < active));
  }
  function increment() {
    update(count + 1, true);
    if (!reduceMotion.matches && counter.animate) {
      counter.animate([{transform:'translateY(2px)',opacity:.6},{transform:'translateY(0)',opacity:1}], {duration:190});
    }
  }
  update(storedCount());
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) update(storedCount());
  });
  dial.addEventListener('click', increment);
  $('#add').addEventListener('click', increment);
  const confirmReset = $('#confirm-reset');
  reset.addEventListener('click', () => {confirmReset.returnValue = ''; confirmReset.showModal();});
  confirmReset.addEventListener('close', () => {
    if (confirmReset.returnValue === 'clear') { update(0,true); $('#add').focus({preventScroll:true}); }
  });

  // Sharing the memorial on a host or saving the keepsake from an offline copy.
  const shareDialog = $('#share-dialog');
  const onlineLink = /^https?:$/.test(location.protocol);
  const pageURL = location.origin + location.pathname;
  const nativeShare = $('#share-web');
  const copy = $('#copy-web');
  const status = $('#share-status');
  const urlText = $('#url-text');
  const shareData = {title:document.title,text:'به یاد سعید یوسفی، برای شادی روحش آیه‌ای بخوانیم و صلواتی بفرستیم.'};
  if (onlineLink) {
    shareData.url = pageURL;
    copy.hidden = false;
    urlText.value = pageURL;
  }
  if (navigator.share && onlineLink) nativeShare.hidden = false;
  $('.share-btn').addEventListener('click', () => {
    urlText.hidden = true;
    status.textContent = onlineLink ? '' : 'می‌توانید این تصویر را ذخیره کنید و برای عزیزانتان بفرستید.';
    shareDialog.showModal();
  });
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(pageURL);
      status.textContent = 'پیوند یادمان کپی شد.';
    } catch (_) {
      urlText.hidden = false;
      urlText.select();
      status.textContent = 'این پیوند را کپی کنید.';
    }
  });
  nativeShare.addEventListener('click', async () => {
    try { await navigator.share(shareData); }
    catch (e) { if (e.name !== 'AbortError') status.textContent = 'از گزینهٔ کپی پیوند استفاده کنید.'; }
  });
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.querySelectorAll('.dismiss').forEach(button => button.addEventListener('click', () => dialog.close()));
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
  });

  // Pick among individual verses, not chapters, so every ayah has the same chance.
  const quran = window.memorialQuran;
  const another = $('#another');
  const listen = $('#listen');
  const verse = $('#verse');
  const audio = $('#recitation');
  const message = $('#audio-status');
  if (!quran || quran.length !== 6236) {
    verse.textContent = 'متن قرآن بارگیری نشد. لطفاً صفحه را دوباره باز کنید.';
    listen.disabled = another.disabled = $('#read-fatiha').disabled = true;
    return;
  }
  const pad = n => String(n).padStart(3,'0');
  let index = -1;
  let sources = [];
  let timer;
  let request = 0;
  let mode = 'ready';
  function player(state) {
    mode = state;
    const busy = state === 'loading';
    const labels = {ready:'پخش تلاوت',loading:'در حال اتصال',playing:'مکث تلاوت',paused:'ادامهٔ تلاوت'};
    listen.classList.toggle('busy', busy);
    listen.querySelector('span').textContent = labels[state];
    listen.setAttribute('aria-label', busy ? 'لغو پخش تلاوت' : labels[state]);
    setIcon(listen, busy ? 'refresh' : state === 'playing' ? 'pause' : 'play');
    if (!busy) clearTimeout(timer);
  }
  function stop() {
    ++request;
    audio.pause();
    if (audio.hasAttribute('src')) { audio.removeAttribute('src'); audio.load(); }
    player('ready');
    message.textContent = '';
  }
  function play(attempt = 0, resume = false) {
    const id = ++request;
    message.textContent = '';
    player('loading');
    function failed() {
      if (request !== id) return;
      stop();
      if (attempt === 0 && navigator.onLine !== false) play(1);
      else message.textContent = 'پخش تلاوت در دسترس نیست. اتصال اینترنت را بررسی کنید و دوباره بزنید.';
    }
    clearTimeout(timer);
    timer = setTimeout(failed, 12000);
    if (!resume) audio.src = sources[attempt];
    audio.play().then(() => {if (request === id) player('playing');}).catch(failed);
  }
  listen.addEventListener('click', () => {
    if (mode === 'loading') stop();
    else if (mode === 'playing') { audio.pause(); player('paused'); }
    else if (navigator.onLine === false && mode !== 'paused') message.textContent = 'برای شنیدن تلاوت به اینترنت وصل شوید.';
    else play(audio.src === sources[1] && mode === 'paused' ? 1 : 0, mode === 'paused');
  });
  audio.addEventListener('ended', () => player('ready'));
  audio.addEventListener('pause', () => {if (mode === 'playing' && !audio.ended && audio.paused) player('paused');});
  audio.addEventListener('error', () => {
    if (audio.error && mode !== 'loading' && mode !== 'ready') {
      stop(); message.textContent = 'ارتباط با پخش‌کننده قطع شد. دوباره تلاش کنید.';
    }
  });
  function newVerse() {
    stop();
    let previous = index;
    if (previous < 0) {
      try { previous = Number(sessionStorage.getItem('yade-saeed.last') ?? -1); } catch (_) {}
    }
    const exclude = Number.isInteger(previous) && previous >= 0 && previous < quran.length;
    index = Math.floor(Math.random() * (quran.length - (exclude ? 1 : 0)));
    if (exclude && index >= previous) index++;
    try { sessionStorage.setItem('yade-saeed.last', index); } catch (_) {}
    const v = quran[index];
    $('#surah').textContent = 'سورهٔ ' + v.name;
    $('#ayah').textContent = 'آیهٔ ' + number(v.ayah);
    verse.textContent = v.text;
    verse.className = 'arabic' + (v.text.length > 245 ? ' long' : v.text.length > 120 ? ' medium' : '');
    $('#translation').textContent = v.translation;
    sources = [
      `https://everyayah.com/data/Alafasy_128kbps/${pad(v.chapter)}${pad(v.ayah)}.mp3`,
      `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${index + 1}.mp3`
    ];
  }
  newVerse();
  another.addEventListener('click', () => {
    newVerse();
    const page = $('#quran');
    const bounds = page.getBoundingClientRect();
    if (bounds.top < bar.offsetHeight || bounds.bottom > innerHeight) page.scrollIntoView({block:'start'});
    if (!reduceMotion.matches && verse.animate) $('#reading').animate([{opacity:.15},{opacity:1}],{duration:320});
  });
  quran.slice(0,7).forEach(v => {
    const end = document.createElement('span');
    end.textContent = '\u00a0﴿' + number(v.ayah) + '﴾ ';
    $('#opening').append(document.createTextNode(v.text),end);
  });
  $('#read-fatiha').addEventListener('click', () => {stop(); $('#fatiha').showModal();});

  // Dedicated Ayat al-Kursi recitation player.
  const kursiAudio = $('#kursi-audio');
  const kursiButton = $('#kursi-listen');
  const kursiStatus = $('#kursi-status');
  function kursiState(playing) {
    kursiButton.querySelector('span').textContent = playing ? 'مکث تلاوت' : 'پخش تلاوت';
    kursiButton.setAttribute('aria-label', playing ? 'مکث تلاوت آیت‌الکرسی' : 'پخش آیت‌الکرسی');
    setIcon(kursiButton, playing ? 'pause' : 'play');
  }
  kursiButton.addEventListener('click', () => {
    if (!kursiAudio.paused) { kursiAudio.pause(); return; }
    kursiStatus.textContent = '';
    kursiAudio.play().then(() => kursiState(true)).catch(() => {
      kursiState(false);
      kursiStatus.textContent = 'پخش صوت در دسترس نیست؛ ممکن است اتصال اینترنت برقرار نباشد یا فایل صوتی موقتاً در دسترس نباشد.';
    });
  });
  kursiAudio.addEventListener('pause', () => kursiState(false));
  kursiAudio.addEventListener('ended', () => kursiState(false));
  kursiAudio.addEventListener('error', () => {
    kursiState(false);
    kursiStatus.textContent = 'پخش صوت در دسترس نیست؛ لطفاً اتصال اینترنت را بررسی کنید و دوباره تلاش کنید.';
  });

  window.addEventListener('pagehide', stop);
  window.addEventListener('pagehide', () => kursiAudio.pause());
})();
