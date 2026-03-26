/* ─── SPACE PARTICLES BACKGROUND ─── */
(function () {
  const canvas = document.getElementById('starfield');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, mouse = { x: -999, y: -999 };

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });

  /* static twinkling stars */
  const stars = Array.from({ length: 160 }, () => ({
    x: Math.random() * 1920, y: Math.random() * 1080,
    r: Math.random() * 1.1 + 0.2,
    alpha: Math.random() * 0.5 + 0.1,
    twinkleSpeed: Math.random() * 0.012 + 0.004,
    twinkleOffset: Math.random() * Math.PI * 2,
  }));

  /* drifting particles */
  const particles = Array.from({ length: 55 }, () => ({
    x: Math.random() * 1920, y: Math.random() * 1080,
    r: Math.random() * 1.8 + 0.5,
    vx: (Math.random() - 0.5) * 0.18,
    vy: (Math.random() - 0.5) * 0.18,
    alpha: Math.random() * 0.45 + 0.1,
    hue: Math.random() * 30 + 200,
    sat: Math.random() * 20 + 15,
  }));

  /* shooting stars */
  let shooters = [];
  function spawnShooter() {
    if (Math.random() > 0.003) return;
    shooters.push({ x: Math.random() * W, y: Math.random() * H * 0.4, len: Math.random() * 120 + 60, speed: Math.random() * 5 + 4, angle: Math.PI / 5, life: 1 });
  }

  let t = 0;
  function draw() {
    t++;
    ctx.clearRect(0, 0, W, H);

    stars.forEach(s => {
      const alpha = s.alpha * (0.6 + 0.4 * Math.sin(t * s.twinkleSpeed + s.twinkleOffset));
      ctx.beginPath();
      ctx.arc(s.x % W, s.y % H, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(200,210,230,${alpha})`;
      ctx.fill();
    });

    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
      const dx = mouse.x - p.x, dy = mouse.y - p.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 180 && dist > 1) { p.x += (dx / dist) * 0.08; p.y += (dy / dist) * 0.08; }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue},${p.sat}%,70%,${p.alpha})`;
      ctx.fill();
    });

    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i], b = particles[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < 120) {
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(140,165,200,${0.08 * (1 - d / 120)})`;
          ctx.lineWidth = 0.5; ctx.stroke();
        }
      }
    }

    spawnShooter();
    shooters = shooters.filter(s => s.life > 0);
    shooters.forEach(s => {
      s.x += Math.cos(s.angle) * s.speed;
      s.y += Math.sin(s.angle) * s.speed;
      s.life -= 0.025;
      const grad = ctx.createLinearGradient(s.x, s.y, s.x - Math.cos(s.angle) * s.len, s.y - Math.sin(s.angle) * s.len);
      grad.addColorStop(0, `rgba(200,215,235,${s.life * 0.8})`);
      grad.addColorStop(1, 'rgba(200,215,235,0)');
      ctx.beginPath(); ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - Math.cos(s.angle) * s.len, s.y - Math.sin(s.angle) * s.len);
      ctx.strokeStyle = grad; ctx.lineWidth = 1.2; ctx.stroke();
    });

    requestAnimationFrame(draw);
  }
  draw();
})();

/* ─── SHOOTING STAR CURSOR ─── */
(function () {
  const dot = document.querySelector('.cursor-dot');
  if (!dot) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'cursor-trail';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  resize();
  window.addEventListener('resize', resize);

  let mx = -200, my = -200;
  /* smoothed position — lerps toward real mouse */
  let sx = -200, sy = -200;

  /* trail stores the smoothed positions */
  const TRAIL_LEN = 18;
  const trail = [];

  document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });
  document.addEventListener('mouseleave', () => { dot.style.opacity = '0'; });
  document.addEventListener('mouseenter', () => { dot.style.opacity = '1'; });

  function draw() {
    /* lerp smoothed position toward real mouse — this removes jagged cuts */
    sx += (mx - sx) * 0.18;
    sy += (my - sy) * 0.18;

    trail.push({ x: sx, y: sy });
    if (trail.length > TRAIL_LEN) trail.shift();

    dot.style.left = sx + 'px';
    dot.style.top  = sy + 'px';

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (trail.length < 3) { requestAnimationFrame(draw); return; }

    /* draw one smooth bezier path through all trail points */
    ctx.beginPath();
    ctx.moveTo(trail[0].x, trail[0].y);

    for (let i = 1; i < trail.length - 1; i++) {
      /* midpoint smoothing — no sharp corners */
      const midX = (trail[i].x + trail[i + 1].x) / 2;
      const midY = (trail[i].y + trail[i + 1].y) / 2;
      ctx.quadraticCurveTo(trail[i].x, trail[i].y, midX, midY);
    }
    /* finish at current smoothed position */
    ctx.lineTo(sx, sy);

    /* gradient along the stroke: transparent at tail, bright at head */
    const tail = trail[0];
    const grad = ctx.createLinearGradient(tail.x, tail.y, sx, sy);
    grad.addColorStop(0, 'rgba(168,210,240,0)');
    grad.addColorStop(0.6, 'rgba(168,210,240,0.25)');
    grad.addColorStop(1,   'rgba(200,225,245,0.75)');

    ctx.strokeStyle = grad;
    ctx.lineWidth   = 1.5;
    ctx.lineCap     = 'round';
    ctx.lineJoin    = 'round';
    ctx.stroke();

    requestAnimationFrame(draw);
  }
  draw();

  const sel = 'a, button, .soft-pill, .skill-box, .skills-trigger-hint, .project-card, .nav-cta, .cv-btn';
  document.addEventListener('mouseover', e => { if (e.target.closest(sel)) dot.classList.add('hovered'); });
  document.addEventListener('mouseout',  e => { if (e.target.closest(sel)) dot.classList.remove('hovered'); });
})();

/* ─── TYPING ANIMATION ─── */
(function () {
  const el = document.querySelector('.typing');
  if (!el) return;
  const words = ["Programmer", "Web Developer", "Tech Enthusiast"];
  let i = 0, j = 0, deleting = false;
  function type() {
    const word = words[i];
    el.textContent = deleting ? word.substring(0, j--) : word.substring(0, j++);
    if (!deleting && j === word.length + 1) { deleting = true; setTimeout(type, 1300); return; }
    if (deleting && j === 0) { deleting = false; i = (i + 1) % words.length; }
    setTimeout(type, deleting ? 65 : 105);
  }
  type();
})();

/* ─── NAV TOGGLE ─── */
document.addEventListener('DOMContentLoaded', function () {
  const toggle   = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');
  if (toggle && navLinks) {
    toggle.addEventListener('click', () => navLinks.classList.toggle('active'));
  }
});

/* ─── CLICK-TO-REVEAL SKILLS ─── */
(function () {
  const hint    = document.querySelector('.skills-trigger-hint');
  const boxes   = document.querySelectorAll('.skill-box');
  const pills   = document.querySelectorAll('.soft-pill');
  if (!hint && boxes.length === 0) return;

  let revealed = false;

  function revealSkills() {
    if (revealed) return;
    revealed = true;

    // hide hint
    if (hint) hint.classList.add('hidden');

    // stagger each skill box in with a spring bounce
    boxes.forEach((box, i) => {
      setTimeout(() => {
        box.classList.add('revealed');
        // shimmer flash
        setTimeout(() => {
          box.classList.add('shimmer');
          setTimeout(() => box.classList.remove('shimmer'), 700);
        }, 100);
      }, i * 80);
    });

    // pills come after boxes
    pills.forEach((pill, i) => {
      setTimeout(() => pill.classList.add('revealed'), boxes.length * 80 + i * 60 + 200);
    });
  }

  // clicking the hint button
  if (hint) hint.addEventListener('click', revealSkills);

  // also reveal on scroll into view (fallback if user scrolls past)
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        setTimeout(revealSkills, 400);
        observer.disconnect();
      }
    });
  }, { threshold: 0.2 });

  const grid = document.querySelector('.skills-grid');
  if (grid) observer.observe(grid);
})();

/* ─── PROJECT SCROLL REVEAL ─── */
(function () {
  const cards = document.querySelectorAll('.project-card');
  function check() {
    cards.forEach((c, i) => {
      if (c.getBoundingClientRect().top < window.innerHeight - 60) {
        setTimeout(() => c.classList.add('visible'), i * 130);
      }
    });
  }
  window.addEventListener('scroll', check);
  window.addEventListener('load', check);
})();

/* ─── CV DOWNLOAD ─── */
function downloadCV() {
  const a = document.createElement('a');
  a.href = 'res.pdf';
  a.download = 'Nithyashree-Resume.pdf';
  a.click();
}