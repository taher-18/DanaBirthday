(() => {
  const C = window.CONTENT;
  const $ = (sel) => document.querySelector(sel);
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.title = `${C.heroTitle} ${C.name}`;
  document.querySelectorAll('[data-text]').forEach((node) => {
    node.textContent = node.dataset.text.split('.').reduce((o, k) => o[k], C);
  });
  // Day and month of the big night, e.g. "12 ♥ 12"
  $('.date').textContent = `${+C.targetISO.slice(8, 10)} ♥︎ ${+C.targetISO.slice(5, 7)}`;

  // Floating hearts
  if (!calm) {
    for (let i = 0; i < 18; i++) {
      const h = el('i', '', i % 3 ? '♥︎' : '✦');
      h.style.cssText = `left:${Math.random() * 95}%;font-size:${10 + Math.random() * 18}px;` +
        `animation-duration:${9 + Math.random() * 9}s;animation-delay:${-Math.random() * 18}s`;
      $('.sky').append(h);
    }
  }

  // Countdown. ?preview=1 shows the finished state.
  const preview = new URLSearchParams(location.search).get('preview') === '1';
  const target = Date.parse(C.targetISO);
  const tick = () => {
    const t = timeLeft(target, Date.now());
    const done = preview || t.done;
    $('.clock').hidden = done;
    $('#countdown h2').hidden = done || !C.countdownTitle;
    $('.done').hidden = !done;
    document.querySelectorAll('[data-unit]').forEach((b) => {
      b.textContent = String(t[b.dataset.unit]).padStart(2, '0');
    });
    if (done) clearInterval(timer);
  };
  const timer = setInterval(tick, 1000);
  tick();

  // Timeline: each polaroid "develops" as it scrolls into view.
  const fade = !calm && 'IntersectionObserver' in window &&
    new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('seen');
      fade.unobserve(e.target);
    }), { threshold: 0.2 });
  C.memories.forEach((m) => {
    const item = el('li');
    const frame = el('figure');
    const img = el('img');
    img.alt = m.caption;
    img.loading = 'lazy';
    img.decoding = 'async';
    const missing = () => el('div', 'missing', `[EDIT ME] add a photo ${m.photo ? `named photos/${m.photo}` : ''}`);
    img.onerror = () => img.replaceWith(missing());
    if (m.photo) img.src = `photos/${encodeURIComponent(m.photo)}`;
    frame.append(m.photo ? img : missing(), el('figcaption', '', m.caption));
    if (m.date) item.append(el('time', '', m.date));
    item.append(frame);
    $('.timeline').append(item);
    if (fade) { frame.classList.add('waiting'); fade.observe(frame); }
  });

  // Confetti of hearts and ribbons, fired from both bottom corners.
  const heart = (ctx, s) => {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.2);
    ctx.bezierCurveTo(0, -s * 0.5, -s * 0.5, -s * 0.5, -s * 0.5, -s * 0.2);
    ctx.bezierCurveTo(-s * 0.5, s * 0.1, 0, s * 0.3, 0, s * 0.5);
    ctx.bezierCurveTo(0, s * 0.3, s * 0.5, s * 0.1, s * 0.5, -s * 0.2);
    ctx.bezierCurveTo(s * 0.5, -s * 0.5, 0, -s * 0.5, 0, -s * 0.2);
    ctx.fill();
  };
  const burst = (canvas) => {
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = innerWidth;
    const h = innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ['#8e1f3f', '#d9667f', '#c39a45', '#f2b8bd', '#e8c877'];
    const lift = Math.sqrt(h / 700);
    const bits = Array.from({ length: 160 }, (_, i) => {
      const left = i % 2 === 0;
      return {
        x: left ? 0 : w, y: h,
        vx: (left ? 1 : -1) * (1.5 + Math.random() * 7),
        vy: -(10 + Math.random() * 8) * lift,
        a: Math.random() * 6, spin: (Math.random() - 0.5) * 0.3,
        size: 7 + Math.random() * 7, color: colors[i % colors.length], heart: i % 3 === 0,
      };
    });
    let id;
    let last = performance.now();
    const end = last + 7000;
    const draw = (now) => {
      const k = Math.min(3, (now - last) / 16.7); // same speed on 60 Hz and 120 Hz screens
      last = now;
      ctx.clearRect(0, 0, w, h);
      let alive = false;
      bits.forEach((b) => {
        b.vy += 0.3 * k; b.vx *= 1 - 0.01 * k;
        b.x += b.vx * k; b.y += b.vy * k; b.a += b.spin * k;
        if (b.y < h + 20) alive = true;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.a);
        ctx.fillStyle = b.color;
        if (b.heart) heart(ctx, b.size * 1.5);
        else ctx.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2);
        ctx.restore();
      });
      if (alive && now < end) id = requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, w, h);
    };
    id = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(id); ctx.clearRect(0, 0, w, h); };
  };

  // Reason cards, styled like playing cards
  const turned = new Set();
  const tally = $('.tally');
  const showTally = () => {
    const all = turned.size === C.reasons.length;
    tally.textContent = all ? C.reasonsDone : C.reasonsProgress.replace('{n}', turned.size);
    tally.classList.toggle('all', all);
  };
  C.reasons.forEach((reason, i) => {
    const card = el('button', 'card');
    card.type = 'button';
    card.setAttribute('aria-pressed', 'false');
    const inner = el('span', 'inner');
    const front = el('span', 'face front');
    const pip = (cls) => {
      const p = el('span', cls, `${i + 1}\n♥︎`);
      p.setAttribute('aria-hidden', 'true');
      return p;
    };
    front.append(pip('pip'), el('span', 'big', String(i + 1)), pip('pip low'));
    const back = el('span', 'face back', reason);
    back.setAttribute('aria-hidden', 'true');
    inner.append(front, back);
    card.append(inner);
    card.onclick = () => {
      const open = card.getAttribute('aria-pressed') !== 'true';
      card.setAttribute('aria-pressed', String(open));
      front.setAttribute('aria-hidden', String(open));
      back.setAttribute('aria-hidden', String(!open));
      if (!open || turned.has(i)) return;
      turned.add(i);
      showTally();
      if (turned.size === C.reasons.length && !calm) burst($('.party'));
    };
    $('.cards').append(card);
  });
  showTally();

  // Surprise: the envelope opens, then the letter fills the screen.
  const dialog = $('.reveal');
  const envelope = $('.envelope');
  let stop = () => {};
  envelope.onclick = () => {
    if (envelope.classList.contains('open')) return;
    envelope.classList.add('open');
    setTimeout(() => {
      dialog.showModal();
      if (!calm) stop = burst(dialog.querySelector('canvas'));
    }, calm ? 0 : 1100);
  };
  $('.close').onclick = () => dialog.close();
  dialog.onclose = () => {
    stop();
    envelope.classList.remove('open');
  };

  // Music. Phones only allow sound after a tap, so an opening screen collects that tap.
  if (C.music) {
    const button = $('.music');
    const audio = new Audio();
    audio.loop = true;
    audio.preload = 'metadata';
    audio.onerror = () => { button.hidden = true; };
    const label = () => {
      button.textContent = audio.paused ? '♪ Play music' : '♪ Mute music';
      button.setAttribute('aria-pressed', String(!audio.paused));
    };
    audio.onplay = audio.onpause = label;
    // Phones keep audio going after you leave the page, so stop it, and carry on when she returns.
    let resume = false;
    const leave = () => {
      if (audio.paused) return;
      resume = true;
      audio.pause();
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return leave();
      if (resume) audio.play().catch(label);
      resume = false;
    });
    addEventListener('pagehide', leave);
    const cover = $('.cover');
    cover.hidden = false;
    document.body.classList.add('covered');
    cover.onclick = () => {
      audio.play().catch(label);
      cover.remove();
      document.body.classList.remove('covered');
    };
    button.onclick = () => (audio.paused ? audio.play().catch(label) : audio.pause());
    audio.src = C.music;
    // iPhone loads no audio before a tap, so ask the server whether the file exists.
    if (location.protocol === 'file:') button.hidden = false;
    else fetch(C.music, { method: 'HEAD' }).then((r) => { button.hidden = !r.ok; }).catch(() => {});
  }
})();
