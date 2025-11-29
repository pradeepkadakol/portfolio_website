/* script.js — Unified site behavior
   - Particle canvas
   - Theme toggle (persist)
   - Smooth scroll
   - Skills reveal + bar fill
   - Project modal (pulls data from data-* or card body)
   - Contact form feedback
   - Year update
*/

(function () {
  'use strict';

  /* -------------------- Particles (canvas) -------------------- */
  (function initParticles() {
    const canvas = document.getElementById('particle-canvas');
    if (!canvas) return;

    // respect reduced-motion preference
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      canvas.style.display = 'none';
      return;
    }

    const ctx = canvas.getContext('2d');
    let DPR = Math.max(1, window.devicePixelRatio || 1);
    let particles = [];
    let running = true;

    function rand(a, b) { return a + Math.random() * (b - a); }

    function resize() {
      const w = Math.round(window.innerWidth * DPR);
      const h = Math.round(window.innerHeight * DPR);
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      initParticlesList(Math.round(Math.max(18, (window.innerWidth * window.innerHeight) / 18000)));
    }

    function initParticlesList(n = 60) {
      particles = [];
      const W = window.innerWidth;
      const H = window.innerHeight;
      for (let i = 0; i < n; i++) {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: rand(0.5, 2.4),
          vx: rand(-0.25, 0.25),
          vy: rand(-0.15, 0.15),
          alpha: rand(0.03, 0.18)
        });
      }
    }

    function loop() {
      if (!running) return;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const p of particles) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = window.innerWidth + 10;
        if (p.x > window.innerWidth + 10) p.x = -10;
        if (p.y < -10) p.y = window.innerHeight + 10;
        if (p.y > window.innerHeight + 10) p.y = -10;
        ctx.beginPath();
        ctx.fillStyle = 'rgba(255,255,255,' + p.alpha + ')';
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(loop);
    }

    // debounce resize
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 120);
    });

    document.addEventListener('visibilitychange', () => {
      running = !document.hidden;
      if (running) loop();
    });

    // start
    resize();
    loop();
  })();


  /* -------------------- DOM loaded behaviors -------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    // YEAR
    const yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    // THEME TOGGLE (persist)
    (function themeToggle() {
      const btn = document.getElementById('themeToggle');
      if (!btn) return;
      const root = document.documentElement;
      const stored = localStorage.getItem('theme') || (root.classList.contains('light') ? 'light' : 'dark');
      if (stored === 'light') root.classList.add('light');
      const setLabel = () => { btn.textContent = root.classList.contains('light') ? '🌤️ Light' : '🌙 Dark'; };
      setLabel();
      btn.addEventListener('click', () => {
        root.classList.toggle('light');
        localStorage.setItem('theme', root.classList.contains('light') ? 'light' : 'dark');
        setLabel();
      });
    })();

    // SMOOTH INTERNAL LINKS
    document.querySelectorAll('a[href^="#"]').forEach(a => {
      a.addEventListener('click', function (e) {
        const href = this.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.querySelector(href);
        if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      });
    });

    // CONTACT FORM FEEDBACK (non-blocking)
    (function contactFeedback() {
      const form = document.getElementById('contactForm');
      if (!form) return;
      form.addEventListener('submit', () => {
        setTimeout(() => {
          try { alert('Thanks — your message was sent (or the form attempted to send). If the action is a placeholder, replace it with your endpoint.'); } catch (e) { /* ignore */ }
        }, 250);
      });
    })();


    // SKILLS: reveal cards AND fill bars (staggered)
    (function skillsReveal() {
      const skillsSection = document.getElementById('skills');
      if (!skillsSection) return;
      const cards = Array.from(skillsSection.querySelectorAll('.skill'));

      function animate() {
        cards.forEach((card, i) => {
          const span = card.querySelector('.bar span');
          const delay = Number(card.getAttribute('data-delay')) || (i * 80);
          const target = Number(span?.getAttribute('data-value')) || 0;

          // reveal card
          setTimeout(() => card.classList.add('show'), delay);

          // fill bar a little after reveal
          setTimeout(() => {
            if (span) {
              span.style.width = target + '%';
              span.setAttribute('aria-valuenow', String(target));
              span.classList.add('filled');
            }
          }, delay + 140);
        });
      }

      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries, obs) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) { animate(); obs.disconnect(); }
          });
        }, { threshold: 0.25 });
        io.observe(skillsSection);
      } else {
        // fallback
        window.addEventListener('load', animate);
        setTimeout(animate, 600);
      }
    })();


    // PROJECT MODAL (works with or without data-* attributes)
    (function projectModal() {
      const modal = document.getElementById('projectModal');
      if (!modal) return;
      const modalTitle = modal.querySelector('#modalTitle');
      const modalDesc = modal.querySelector('#modalDesc');
      const modalClose = modal.querySelector('.modal-close');

      const cards = Array.from(document.querySelectorAll('.project-card'));
      function getCardData(card) {
        const title = card.dataset.title || (card.querySelector('.project-body h3')?.textContent || 'Project');
        const desc = card.dataset.desc || (card.querySelector('.project-body p')?.textContent || '');
        const live = card.dataset.live || (card.querySelector('.project-actions a')?.getAttribute('href')) || '#';
        const code = card.dataset.code || '#';
        return { title, desc, live, code };
      }

      function open(data) {
        modal.setAttribute('aria-hidden', 'false');
        if (modalTitle) modalTitle.textContent = data.title || '';
        if (modalDesc) modalDesc.textContent = data.desc || '';
        const links = modal.querySelectorAll('.modal-links a');
        if (links && links.length >= 2) {
          links[0].setAttribute('href', data.live || '#');
          links[1].setAttribute('href', data.code || '#');
        }
        setTimeout(() => modalClose?.focus(), 50);
      }

      function close() {
        modal.setAttribute('aria-hidden', 'true');
      }

      cards.forEach(card => {
        card.addEventListener('click', () => open(getCardData(card)));
        card.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') open(getCardData(card)); });
      });

      modalClose?.addEventListener('click', close);
      modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.getAttribute('aria-hidden') === 'false') close(); });
    })();


    // PROFILE TILT (only if element with id 'profileCard' exists)
    (function profileTilt() {
      const card = document.getElementById('profileCard');
      if (!card) return;
      function handleMove(e) {
        const rect = card.getBoundingClientRect();
        const client = e.touches ? e.touches[0] : e;
        const x = (client.clientX - rect.left) / rect.width - 0.5;
        const y = (client.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `rotateX(${ -y * 6 }deg) rotateY(${ x * 8 }deg)`;
      }
      card.addEventListener('mousemove', handleMove);
      card.addEventListener('touchmove', (e) => handleMove(e.touches[0]));
      card.addEventListener('mouseleave', () => card.style.transform = '');
      card.addEventListener('blur', () => card.style.transform = '');
    })();

  }); // DOMContentLoaded
})();
