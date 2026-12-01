// AJAX Formspree submission without page reload
const contactForm = document.getElementById("contactForm");
if (contactForm) {
  contactForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    const data = new FormData(contactForm);
    const response = await fetch(contactForm.action, {
      method: contactForm.method,
      body: data,
      headers: {
        'Accept': 'application/json'
      }
    });
    
    if (response.ok) {
      alert("Thank you! Your message has been sent successfully.");
      contactForm.reset();
    } else {
      alert("Oops! There was a problem submitting your form. Please verify your Formspree ID.");
    }
  });
}

// Show image number `index` in a carousel (project card or detail-page gallery)
function setImage(container, index) {
  const images = JSON.parse(container.getAttribute('data-images') || '[]');
  const captions = JSON.parse(container.getAttribute('data-captions') || '[]');
  if (images.length <= 1) return;

  const currentIndex = (index + images.length) % images.length;
  container.setAttribute('data-current-index', currentIndex);

  const imgElem = container.querySelector('img');
  imgElem.style.opacity = '0';
  setTimeout(() => {
    imgElem.src = images[currentIndex];
    if (captions[currentIndex]) {
      imgElem.alt = captions[currentIndex];
    }
    imgElem.style.opacity = '1';
  }, 150);

  const indicator = container.querySelector('.media-indicator');
  if (indicator) {
    indicator.textContent = `${currentIndex + 1}/${images.length}`;
  }

  // Detail-page extras: caption under the image and the thumbnail strip
  const caption = container.querySelector('.detail-caption');
  if (caption && captions[currentIndex]) {
    caption.textContent = captions[currentIndex];
  }
  container.querySelectorAll('.thumb').forEach((thumb, i) => {
    thumb.classList.toggle('active', i === currentIndex);
  });
}

// Cycle through images using side arrow buttons
function cycleImage(event, btnElem, direction) {
  event.stopPropagation(); // Don't open the project page or lightbox when clicking arrows
  const container = btnElem.closest('[data-images]');
  const currentIndex = parseInt(container.getAttribute('data-current-index') || '0');
  setImage(container, currentIndex + direction);
}

// Jump to an image from the thumbnail strip on a project page
function showImage(thumbElem, index) {
  setImage(thumbElem.closest('[data-images]'), index);
}

// Make each project card open its detail page
document.querySelectorAll('.project-card[data-href]').forEach((card) => {
  card.addEventListener('click', (e) => {
    if (e.target.closest('.nav-arrow, a, button')) return; // arrows, video and links keep their own behaviour
    window.location.href = card.dataset.href;
  });
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target === card) {
      window.location.href = card.dataset.href;
    }
  });
});

// Lightbox modal controls
function openLightbox(imgElem) {
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  
  lightbox.style.display = 'flex';
  lightboxImg.src = imgElem.src;
  lightboxCaption.textContent = imgElem.alt;
}

function closeLightbox() {
  document.getElementById('lightbox').style.display = 'none';
}

document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') closeLightbox();
});

/* ==========================================================================
   MOTION: hero airflow, scroll reveal, card spotlight, project rows,
   scroll progress
   ========================================================================== */
(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Hero wind-tunnel flow ------------------------------------
     Particles follow potential flow past a spinning cylinder (uniform flow
     + doublet + point vortex), coloured by local speed like a CFD
     velocity-magnitude plot. The cylinder follows the cursor in the hero. */
  const hero = document.querySelector('.intro');
  if (hero && !reduceMotion) {
    const canvas = document.createElement('canvas');
    canvas.id = 'flow-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    hero.prepend(canvas);
    const hint = document.createElement('div');
    hint.className = 'flow-hint';
    hint.textContent = 'Move your cursor through the flow';
    hero.appendChild(hint);

    const ctx = canvas.getContext('2d');
    const BASE_U = 1.6; // free-stream speed at 1x, px per frame
    let U = BASE_U;     // current free-stream speed, set by the speed slider
    const body = { x: 0, y: 0, tx: 0, ty: 0, R: 46 };

    // Flow speed control (remembered between visits where the browser allows)
    const control = document.createElement('label');
    control.className = 'flow-speed';
    control.innerHTML = '<span>Flow speed</span><input type="range" id="flow-speed" min="0.5" max="4" step="0.5" value="1" aria-label="Flow speed"/><output for="flow-speed">1×</output>';
    hero.appendChild(control);
    const slider = control.querySelector('input'), readout = control.querySelector('output');
    function setSpeed(mul) {
      U = BASE_U * mul;
      slider.value = mul;
      readout.textContent = mul + '×';
    }
    let saved = 1;
    try { saved = parseFloat(localStorage.getItem('flowSpeed')) || 1; } catch (e) { /* storage blocked */ }
    setSpeed(Math.min(4, Math.max(0.5, saved)));
    slider.addEventListener('input', () => {
      setSpeed(parseFloat(slider.value));
      try { localStorage.setItem('flowSpeed', slider.value); } catch (e) { /* storage blocked */ }
    });
    let W = 0, H = 0, particles = [], heroVisible = true;

    const homePos = () => { body.tx = W * 0.8; body.ty = H * 0.55; };
    const spawn = (anywhere) => ({ x: anywhere ? Math.random() * W : -10 - Math.random() * 40, y: Math.random() * H, age: 0 });

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = hero.clientWidth; H = hero.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      body.R = Math.max(28, Math.min(54, W * 0.04));
      homePos(); body.x = body.tx; body.y = body.ty;
      const n = Math.round(Math.min(900, (W * H) / 900));
      particles = Array.from({ length: n }, () => spawn(true));
    }

    function velocity(x, y) {
      const dx = x - body.x, dy = y - body.y;
      const r2 = dx * dx + dy * dy, R2 = body.R * body.R;
      if (r2 < R2) return null;
      const r4 = r2 * r2;
      let u = U * (1 - R2 * (dx * dx - dy * dy) / r4);
      let v = -U * (2 * R2 * dx * dy) / r4;
      // point vortex (circulation scales with speed, so the flow pattern keeps its shape)
      const gamma = -75 * U;
      u += gamma * dy / (2 * Math.PI * r2);
      v += -gamma * dx / (2 * Math.PI * r2);
      return [u, v];
    }

    function colour(speed) {
      const t = Math.min(1, Math.max(0, (speed / U - 0.4) / 1.4)); // 0 slow ... 1 fast
      const r = Math.round(37 + t * 88), g = Math.round(99 + t * 133), b = Math.round(235 + t * 14);
      return `rgba(${r},${g},${b},${0.35 + t * 0.45})`;
    }

    function frame() {
      if (heroVisible) {
        body.x += (body.tx - body.x) * 0.06;
        body.y += (body.ty - body.y) * 0.06;
        // fade old trails without painting over the hero background
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = 'rgba(0,0,0,0.09)';
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'source-over';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const vel = velocity(p.x, p.y);
          // Respawn when a particle leaves the hero, hits the cylinder, or gets
          // stuck near a stagnation point (age limit allows 3 screen crossings)
          if (!vel || p.x > W + 10 || p.y < -20 || p.y > H + 20 || p.age > (3 * W) / U) { particles[i] = spawn(false); continue; }
          const nx = p.x + vel[0], ny = p.y + vel[1];
          ctx.strokeStyle = colour(Math.hypot(vel[0], vel[1]));
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(nx, ny); ctx.stroke();
          p.x = nx; p.y = ny; p.age++;
        }
        ctx.strokeStyle = 'rgba(56,189,248,0.25)';
        ctx.beginPath(); ctx.arc(body.x, body.y, body.R, 0, Math.PI * 2); ctx.stroke();
      }
      requestAnimationFrame(frame);
    }

    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      body.tx = e.clientX - r.left; body.ty = e.clientY - r.top;
    });
    hero.addEventListener('pointerleave', homePos);
    new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; }).observe(hero);
    window.addEventListener('resize', resize);
    resize();
    requestAnimationFrame(frame);
  }

  /* ---------- Scroll reveal --------------------------------------------
     Only things that start below the fold are hidden, so the first screen
     is always complete. A row of cards reveals together, staggered. */
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const groups = [...document.querySelectorAll('.section-header, .scroll-container, .contact-container')];
    const itemsOf = (g) => (g.classList.contains('scroll-container') ? g.querySelectorAll('.project-card') : [g]);
    const revealObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        itemsOf(entry.target).forEach((el) => el.classList.add('revealed'));
        revealObs.unobserve(entry.target);
      });
    }, { threshold: 0.15 });
    groups.forEach((g) => {
      if (g.getBoundingClientRect().top < window.innerHeight * 0.9) return;
      itemsOf(g).forEach((el, i) => {
        el.style.setProperty('--reveal-delay', Math.min(i, 5) * 0.08 + 's');
        el.classList.add('reveal-pending');
      });
      revealObs.observe(g);
    });
  }

  /* ---------- Card spotlight -------------------------------------------- */
  document.querySelectorAll('.project-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%');
      card.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%');
    });
  });

  /* ---------- Project rows: arrows, drag, dots, edge fade --------------- */
  document.querySelectorAll('.scroll-container').forEach((row) => {
    const items = [...row.querySelectorAll('.project-card')];
    if (!items.length) return;
    const wrap = document.createElement('div');
    wrap.className = 'row-wrap';
    row.before(wrap);
    wrap.appendChild(row);

    const makeBtn = (cls, icon, label) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'row-btn ' + cls;
      b.setAttribute('aria-label', label);
      b.innerHTML = `<i class="fa-solid ${icon}"></i>`;
      wrap.appendChild(b);
      return b;
    };
    const prev = makeBtn('prev', 'fa-chevron-left', 'Previous projects');
    const next = makeBtn('next', 'fa-chevron-right', 'Next projects');
    const behavior = reduceMotion ? 'auto' : 'smooth';
    const step = () => items[0].offsetWidth + parseFloat(getComputedStyle(row).columnGap || 28);

    const dots = document.createElement('div');
    dots.className = 'row-dots';
    items.forEach((card, i) => {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'row-dot';
      d.setAttribute('aria-label', 'Go to project ' + (i + 1));
      d.addEventListener('click', () => row.scrollTo({ left: card.offsetLeft - row.offsetLeft, behavior }));
      dots.appendChild(d);
    });
    wrap.after(dots);

    prev.addEventListener('click', () => row.scrollBy({ left: -step(), behavior }));
    next.addEventListener('click', () => row.scrollBy({ left: step(), behavior }));
    row.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { row.scrollBy({ left: step(), behavior }); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { row.scrollBy({ left: -step(), behavior }); e.preventDefault(); }
    });

    function update() {
      const max = row.scrollWidth - row.clientWidth - 12;
      prev.disabled = row.scrollLeft <= 12;
      next.disabled = row.scrollLeft >= max;
      row.style.setProperty('--fade-l', row.scrollLeft > 12 ? '60px' : '0px');
      row.style.setProperty('--fade-r', row.scrollLeft < max ? '60px' : '0px');
      const idx = Math.min(Math.round(row.scrollLeft / step()), items.length - 1);
      [...dots.children].forEach((d, i) => d.classList.toggle('on', i === idx));
    }
    row.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();

    // Drag with the mouse. A drag never counts as a click on a card.
    let down = false, moved = false, startX = 0, startLeft = 0;
    row.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('button, a')) return;
      down = true; moved = false; startX = e.clientX; startLeft = row.scrollLeft;
    });
    window.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 5) { moved = true; row.classList.add('dragging'); }
      if (moved) row.scrollLeft = startLeft - dx;
    });
    window.addEventListener('pointerup', () => {
      if (!down) return;
      down = false;
      if (moved) {
        row.classList.remove('dragging');
        row.scrollTo({ left: Math.round(row.scrollLeft / step()) * step(), behavior });
      }
    });
    row.addEventListener('click', (e) => {
      if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; }
    }, true);
  });

  /* ---------- Scroll progress + active nav link ------------------------- */
  const nav = document.querySelector('.navbar');
  if (nav) {
    const bar = document.createElement('div');
    bar.className = 'progress-bar';
    bar.setAttribute('aria-hidden', 'true');
    nav.appendChild(bar);
    // Only in-page links (#about etc.) take part in highlighting
    const links = [...document.querySelectorAll('.nav-links a[href^="#"]')]
      .map((a) => ({ a, s: document.querySelector(a.getAttribute('href')) }))
      .filter((l) => l.s);
    let ticking = false;
    function onScroll() {
      ticking = false;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
      if (!links.length) return;
      let active = 0;
      links.forEach((l, i) => { if (l.s.getBoundingClientRect().top < window.innerHeight * 0.35) active = i; });
      if (window.innerHeight + window.scrollY >= doc.scrollHeight - 4) active = links.length - 1;
      links.forEach((l, i) => l.a.classList.toggle('active', i === active));
    }
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }
})();
