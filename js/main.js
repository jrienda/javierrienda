(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Split an element's text into per-character spans, keeping inline
     markup (<em>, <br>) and whole words together for line wrapping.
     A visually hidden copy keeps the text readable for screen readers. */
  function splitText(el) {
    const label = document.createElement('span');
    label.className = 'sr-only';
    label.textContent = el.textContent.replace(/\s+/g, ' ').trim();

    const visual = document.createElement('span');
    visual.setAttribute('aria-hidden', 'true');
    while (el.firstChild) visual.appendChild(el.firstChild);

    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.ELEMENT_NODE) { walk(child); return; }
        if (child.nodeType !== Node.TEXT_NODE) return;
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const word = document.createElement('span');
          word.className = 'word';
          for (const char of part) {
            const ch = document.createElement('span');
            ch.className = 'ch';
            ch.textContent = char;
            ch.style.setProperty('--i', i++);
            word.appendChild(ch);
          }
          frag.appendChild(word);
        });
        child.replaceWith(frag);
      });
    };
    walk(visual);

    el.append(label, visual);
    return i; // number of characters
  }

  /* ---------- Hero: write the title, then the lead, then show the buttons ---------- */
  const heroParts = [...document.querySelectorAll('[data-split="hero"]')];
  const actions = document.querySelector('.hero__actions');
  let delay = 0.25; // seconds
  const heroSteps = [0.06, 0.035]; // title, lead
  heroParts.forEach((el, n) => {
    const count = splitText(el);
    const step = heroSteps[n] ?? 0.035;
    el.style.setProperty('--step', step + 's');
    el.style.setProperty('--d', delay + 's');
    delay += count * step + 0.15;
  });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    heroParts.forEach((el) => el.classList.add('is-in'));
  }));
  if (actions) {
    setTimeout(() => actions.classList.add('is-in'), reduceMotion ? 0 : (delay + 0.3) * 1000);
  }

  /* ---------- Scroll reveals ---------- */
  const revealText = [...document.querySelectorAll('[data-split="reveal"]')];
  revealText.forEach((el) => {
    splitText(el);
    el.style.setProperty('--step', '28ms');
  });

  const blocks = [...document.querySelectorAll('.gallery .card, .role, .entry')];
  blocks.forEach((el) => el.classList.add('reveal'));

  // Stagger siblings that enter the viewport together.
  document.querySelectorAll('.intro__roles, .entries').forEach((list) => {
    [...list.children].forEach((item, n) => { item.style.transitionDelay = n * 0.08 + 's'; });
  });

  const targets = [...revealText, ...blocks];
  if (!('IntersectionObserver' in window) || reduceMotion) {
    targets.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.1 });
    targets.forEach((el) => io.observe(el));
  }

  /* ---------- Videos: only play while visible ---------- */
  const videos = [...document.querySelectorAll('video')];
  if ('IntersectionObserver' in window) {
    const vio = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) {
          const p = target.play();
          if (p && p.catch) p.catch(() => {});
        } else {
          target.pause();
        }
      });
    }, { threshold: 0.05 });
    videos.forEach((v) => vio.observe(v));
  }
})();
