(() => {
  'use strict';
  const one = (s, el = document) => el.querySelector(s);
  const all = (s, el = document) => [...el.querySelectorAll(s)];
  const hero = one('.hero');
  const menu = one('#menu');
  const player = one('#player');
  const video = one('.movie video');
  const error = one('.problem');
  const credits = one('#colophon');
  const slides = all('.slide');
  const labels = all('.hero-film');
  const keys = slides.map(s => s.dataset.film);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const canHover = matchMedia('(hover: hover) and (pointer: fine)');
  const previews = all('[data-teaser]');
  const wrap = n => (n + keys.length) % keys.length;
  let active = 0;
  let current = '';
  let origin = null;

  function toggleMenu(open) {
    hero.classList.toggle('menu-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }
  menu.addEventListener('click', () => toggleMenu(!hero.classList.contains('menu-open')));
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) toggleMenu(false);
  });
  one('header').addEventListener('focusout', e => {
    if (!e.currentTarget.contains(e.relatedTarget)) toggleMenu(false);
  });
  menu.addEventListener('keydown', e => {
    if (e.key === 'Tab' && !e.shiftKey && hero.classList.contains('menu-open')) {
      e.preventDefault();
      one('#nav a').focus();
    }
  });

  function show(index) {
    const refocus = labels[active] === document.activeElement;
    hero.style.setProperty('--dir', index > active ? 1 : -1);
    active = wrap(index);
    launch(125);
    hero.dataset.slide = active;
    hero.style.setProperty('--index', active);
    slides.forEach((slide, i) => {
      slide.classList.toggle('is-active', active === i);
      labels[i].classList.toggle('is-active', active === i);
      labels[i].hidden = i !== active;
    });
    if (refocus) labels[active].focus({preventScroll:true});
  }
  all('[data-step]').forEach(b => b.addEventListener('click', () => show(active + Number(b.dataset.step))));
  hero.addEventListener('touchstart', e => {
    origin = e.touches.length === 1 && !e.target.closest('nav,button,a') ? e.touches[0] : null;
  }, {passive:true});
  hero.addEventListener('touchend', e => {
    if (!origin || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - origin.clientX;
    const dy = e.changedTouches[0].clientY - origin.clientY;
    if (Math.abs(dx) > Math.max(55, 1.8 * Math.abs(dy))) show(active - Math.sign(dx));
    origin = null;
  }, {passive:true});
  const gallery = one('.gallery');
  hero.addEventListener('pointermove', e => {
    if (reduce.matches || !canHover.matches) return;
    gallery.style.setProperty('--tx', (e.clientX / innerWidth - 0.5) * 14 + 'px');
    gallery.style.setProperty('--ty', (e.clientY / innerHeight - 0.5) * 10 + 'px');
  }, {passive:true});
  hero.addEventListener('pointerleave', () => {
    gallery.style.removeProperty('--tx');
    gallery.style.removeProperty('--ty');
  });
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || player.open || credits.open) return;
    if (e.key === 'Escape' && hero.classList.contains('menu-open')) {
      toggleMenu(false);
      menu.focus();
    }
    if (hero.getBoundingClientRect().bottom < innerHeight / 2 || hero.classList.contains('menu-open')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      show(active + (e.key === 'ArrowRight' ? 1 : -1));
    }
  });

  function stop(clip) {
    clip.pause();
    clip.parentElement.classList.remove('running');
  }
  previews.forEach(clip => {
    const link = clip.closest('a');
    function start() {
      if (reduce.matches || !canHover.matches || navigator.connection?.saveData || player.open || credits.open) return;
      if (!clip.hasAttribute('src')) clip.src = clip.dataset.teaser;
      clip.muted = true;
      clip.play().then(() => {
        if (!clip.paused) clip.parentElement.classList.add('running');
      }).catch(() => stop(clip));
    }
    link.addEventListener('pointerenter', start);
    link.addEventListener('pointerleave', () => stop(clip));
    link.addEventListener('focus', start);
    link.addEventListener('blur', () => stop(clip));
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(e => { if (!e.isIntersecting) stop(e.target); });
    });
    previews.forEach(clip => observer.observe(clip));
  }

  function openFilm(key) {
    cancelEntrance();
    const reel = key === 'reel';
    const item = reel ? one('.primary') : document.getElementById(key);
    const url = reel ? item.href : one('.card-link', item).href;
    previews.forEach(stop);
    current = key;
    video.pause();
    error.hidden = true;
    one('a', error).href = url;
    const title = reel ? 'Raunk Yadav / Showreel' : item.dataset.brand + ' / ' + item.dataset.title;
    one('.now').textContent = title;
    video.setAttribute('aria-label', title);
    one('.story').replaceChildren(document.getElementById('case-' + key).content.cloneNode(true));
    one('.other').textContent = document.getElementById(keys[wrap(keys.indexOf(key) + 1)]).dataset.title;
    if (!player.open) player.showModal();
    player.scrollTop = 0;
    one('.dismiss', player).focus({preventScroll:true});
    video.poster = item.dataset.poster;
    video.src = url;
    video.play().catch(() => {
      if (video.error && current === key) error.hidden = false;
    });
  }
  all('a[data-watch]').forEach(link => {
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || !player.showModal) return;
      e.preventDefault();
      openFilm(link.dataset.watch);
    });
  });
  video.addEventListener('error', () => {
    if (player.open && video.error) error.hidden = false;
  });
  one('.story').addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.dataset.switch) openFilm(button.dataset.switch);
    else if (button.dataset.cue) {
      player.scrollTop = 0;
      video.currentTime = Number(button.dataset.cue);
      video.play().catch(() => {});
    }
  });
  one('.next').addEventListener('click', () => openFilm(keys[wrap(keys.indexOf(current) + 1)]));
  player.addEventListener('close', () => {
    current = '';
    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.load();
    one('.story').replaceChildren();
  });
  one('#credits').addEventListener('click', () => credits.showModal());
  all('dialog').forEach(d => {
    one('.dismiss', d).addEventListener('click', () => d.close());
    d.addEventListener('click', e => {
      if (e.target === d || e.target.matches('.screen,.viewer')) d.close();
    });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      previews.forEach(stop);
      cancelEntrance();
      if (!document.pictureInPictureElement) video.pause();
    }
  });
  // An entrance plays once, leaving the matching frame underneath.
  const openings = all('[data-opening]');
  const save = () => reduce.matches || navigator.connection?.saveData;
  let entryTimer = 0;
  let version = 0;
  function cancelEntrance() {
    clearTimeout(entryTimer);
    ++version;
    for (const film of openings) {
      film.pause();
      film.classList.remove('taking');
      if (film.hasAttribute('src')) {
        film.removeAttribute('src');
        film.load();
      }
    }
  }
  function launch(delay) {
    cancelEntrance();
    if (save() || document.hidden || player.open || credits.open) return;
    if (document.location.hash && delay === 40 && location.hash !== '#top') return;
    const serial = version;
    entryTimer = setTimeout(() => {
      if (version !== serial || hero.getBoundingClientRect().bottom < innerHeight * .45) return;
      const film = openings[active];
      film.defaultMuted = film.muted = true;
      film.src = film.dataset.opening;
      const started = performance.now();
      film.play().then(() => {
        if (version !== serial || performance.now() - started > 1150) {
          if (version === serial) cancelEntrance();
          return;
        }
        film.classList.add('taking');
      }).catch(() => {});
    }, delay);
  }
  openings.forEach(film => {
    film.addEventListener('ended', () => film.classList.remove('taking'));
    film.addEventListener('timeupdate', () => {
      if (film.duration && !film.paused && film.duration - film.currentTime < .29) film.playbackRate = .62;
    });
  });
  launch(40);
  reduce.addEventListener('change', () => {
    if (reduce.matches) {
      cancelEntrance();
      previews.forEach(stop);
    }
    frame();
  });

  // Luminous dust. Fixed seeds keep the grain in place across slide changes.
  const dust = one('.dust');
  for (let i = 1; i <= 29; i++) {
    const dot = document.createElement('b');
    dot.style.cssText = 'left:' + (37 + (i * 37.41) % 63) + '%;top:' + (12 + i * 48.5 % 85) +
      '%;--size:' + (1.15 + i * 7.7 % 2.6) + 'px;--haze:' + (i * .135 % 1.4) +
      'px;--light:' + (.2 + i * .12 % .52) + ';--speed:' + (5.6 + i % 9) + 's;--at:-' + (i * .763 % 10) + 's';
    dust.append(dot);
  }

  const scenes = all('.section-top,.project,.bio,.making,.quote-grid,.contact-title,.contact-line');
  if ('IntersectionObserver' in window) {
    const observe = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('visible');
        observe.unobserve(entry.target);
      }
    }, {rootMargin:'0px 0px -4% 0px'});
    for (const el of scenes) {
      el.classList.add('reveal');
      observe.observe(el);
    }
    const heroWatch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) {
        cancelEntrance();
        hero.classList.add('off');
      } else hero.classList.remove('off');
    });
    heroWatch.observe(hero);
  }
  const windows = all('.art,.making');

  // Resolve each scroll position to one of the 39 frames of the atomizer.
  // Only one seek can be outstanding. The latest requested frame always wins.
  const sprayer = one('.making');
  const scrub = one('video',sprayer);
  let wanted = -1;
  function seek() {
    if (save() || !scrub.readyState || scrub.seeking || wanted < 0) return;
    if (Math.abs(scrub.currentTime - wanted / 30) > .016) scrub.currentTime = wanted / 30;
    else sprayer.classList.add('developed');
  }
  scrub.addEventListener('loadeddata',seek);
  scrub.addEventListener('seeked',seek);
  scrub.addEventListener('error',() => sprayer.classList.remove('developed'));
  // Opening a deep link should not pull media from sections skipped on the way.
  let skipping = Boolean(location.hash && location.hash !== '#about');
  function endJump() {
    if (!skipping) return;
    skipping = false;
    schedule();
  }
  addEventListener('scrollend', endJump);
  for (const event of ['wheel','touchmove','keydown']) addEventListener(event,endJump,{passive:true});
  all('a[href^="#"]').forEach(link => {
    link.addEventListener('click', () => {
      document.documentElement.classList.add('navigate');
      skipping = link.hash !== '#about';
      if (!skipping) schedule();
    });
  });
  let scrubTimer;
  function staysInFrame(r,height) {
    return !skipping && !save() && !player.open && r.bottom > height * .14 && r.top < height * .86;
  }
  function expose(box,height) {
    if (!staysInFrame(box,height)) {
      clearTimeout(scrubTimer);
      scrubTimer = null;
      return;
    }
    const t = Math.min(1,Math.max(0,((height - box.top) / (height + box.height) - .13) / .74));
    wanted = Math.round(38 * t);
    if (!scrub.hasAttribute('src')) {
      if (!scrubTimer) scrubTimer = setTimeout(() => {
        scrubTimer = null;
        if (!staysInFrame(sprayer.getBoundingClientRect(), innerHeight)) return;
        scrub.preload = 'auto';
        scrub.src = scrub.dataset.scrub;
      },320);
      return;
    }
    sprayer.style.setProperty('--head',t);
    seek();
  }

  let pending = false;
  function frame() {
    pending = false;
    if (reduce.matches || document.hidden) return;
    const height = innerHeight, pos = Math.max(scrollY,0);
    const panes = windows.map(el => el.getBoundingClientRect());
    if (pos <= hero.offsetHeight + 30) {
      hero.style.setProperty('--depth', Math.min(height * .09, pos * .14).toFixed(2) + 'px');
      hero.style.setProperty('--lag', Math.min(height * .15, pos * .29).toFixed(2) + 'px');
    }
    expose(panes[panes.length-1],height);
    windows.forEach((el,i) => {
      const box = panes[i];
      if (box.top >= height || box.bottom <= 0) return;
      const fraction = ((height - box.top) / (height + box.height) - .5) * 2;
      el.style.setProperty('--parallax',(fraction * box.height * .05).toFixed(2) + 'px');
    });
  }
  function schedule() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(frame);
    }
  }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  addEventListener('pageshow',schedule);
  schedule();

  // The play control follows the pointer inside each frame.
  for (const art of all('.art')) {
    const cue = one('.card-play',art);
    art.addEventListener('pointermove',e => {
      if (!canHover.matches || reduce.matches) return;
      const r = art.getBoundingClientRect();
      cue.style.setProperty('--x',Math.max(52,Math.min(r.width-52,e.clientX-r.left))+'px');
      cue.style.setProperty('--y',Math.max(52,Math.min(r.height-52,e.clientY-r.top))+'px');
    });
    art.addEventListener('pointerleave',() => {
      cue.style.removeProperty('--x');
      cue.style.removeProperty('--y');
    });
  }

  let timer;
  one('#copy').addEventListener('click', async () => {
    const label = one('#copy span');
    const address = one('.email');
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      label.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = document.execCommand('copy') ? 'Copied' : 'Selected';
    }
    clearTimeout(timer);
    timer = setTimeout(() => {label.textContent = 'Copy';}, 2300);
  });
})();
