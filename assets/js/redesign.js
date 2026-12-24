/* ==========================================================================
   Om Home Interior - Premium GSAP 3 + ScrollTrigger Animation System
   Desktop (full choreography, parallax, line-drawing, masked text & images)
   Tablet/Mobile (lightweight fade/slide staggers, zero heavy scrub/pin)
   Safe by default: elements stay visible if JS or GSAP fails to load
   ========================================================================== */

(function () {
  'use strict';

  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  if (hasGSAP) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  // ------------------------------------------------------------------------
  // 1. Header Scroll State, Active Nav Tracking & Mobile Drawer
  // ------------------------------------------------------------------------
  const siteHeader = document.getElementById('siteHeader');
  const heroSection = document.getElementById('home');
  if (siteHeader && heroSection) {
    const headerObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          siteHeader.classList.toggle('is-scrolled', !entry.isIntersecting);
        });
      },
      { threshold: 0.85 }
    );
    headerObserver.observe(heroSection);
  }

  const navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  const sections = navLinks
    .map((link) => {
      const target = document.querySelector(link.getAttribute('href'));
      return target ? { link, target } : null;
    })
    .filter(Boolean);

  if (sections.length > 0) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            navLinks.forEach((l) => l.classList.remove('is-active'));
            const match = sections.find((s) => s.target === entry.target);
            if (match) match.link.classList.add('is-active');
          }
        });
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
    );
    sections.forEach(({ target }) => sectionObserver.observe(target));
  }

  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');

  function setDrawerOpen(isOpen) {
    if (!menuToggle || !mobileDrawer) return;
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    mobileDrawer.classList.toggle('is-open', isOpen);
    mobileDrawer.setAttribute('aria-hidden', String(!isOpen));
  }

  menuToggle?.addEventListener('click', () => {
    const open = menuToggle.getAttribute('aria-expanded') === 'true';
    setDrawerOpen(!open);
  });

  mobileDrawer?.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => setDrawerOpen(false));
  });

  // ------------------------------------------------------------------------
  // 2. Dynamic Portfolio & Client Reviews (from OmGharStore / Firebase)
  // ------------------------------------------------------------------------
  const projectsGrid = document.getElementById('projectsGrid');
  const portfolioFilterBtns = Array.from(document.querySelectorAll('[data-portfolio-filter]'));
  let cachedPortfolio = [];

  function escapeHTML(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function animateDynamicCards(container, selector) {
    if (!hasGSAP || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cards = container.querySelectorAll(selector);
    if (!cards.length) return;
    window.gsap.fromTo(
      cards,
      { opacity: 0, y: 22, scale: 0.97 },
      { opacity: 1, y: 0, scale: 1, duration: 0.55, stagger: 0.06, ease: 'power3.out', overwrite: true, clearProps: 'transform' }
    );
  }

  const PROJECTS_INITIAL_LIMIT = 6;
  const projectsLoadMoreWrap = document.getElementById('projectsLoadMoreWrap');
  const projectsLoadMoreBtn = document.getElementById('projectsLoadMoreBtn');
  const projectsLoadMoreLabel = document.getElementById('projectsLoadMoreLabel');
  let showAllProjects = false;
  let currentPortfolioFilter = 'All';

  function renderPortfolio(filterCategory, shouldAnimate) {
    if (!projectsGrid || !window.OmGharStore) return;
    currentPortfolioFilter = filterCategory || 'All';

    const filtered =
      currentPortfolioFilter === 'All'
        ? [...cachedPortfolio]
        : cachedPortfolio.filter((item) => {
            if (item.category === currentPortfolioFilter) return true;
            const hay = `${item.title || ''} ${item.description || ''}`.toLowerCase();
            return hay.includes(currentPortfolioFilter.toLowerCase());
          });

    // Always show latest uploaded projects first
    filtered.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const hasMore = filtered.length > PROJECTS_INITIAL_LIMIT;
    const itemsToShow = hasMore && !showAllProjects ? filtered.slice(0, PROJECTS_INITIAL_LIMIT) : filtered;

    projectsGrid.innerHTML = '';
    itemsToShow.forEach((item) => {
      const imgUrl = window.OmGharStore.resolveMediaUrl(item, 'imageBlob', 'imageSrc');
      const card = document.createElement('article');
      card.className = 'project-card';
      card.setAttribute('data-lightbox', '');
      card.setAttribute('data-title', item.title);
      card.setAttribute('tabindex', '0');
      card.innerHTML = `
        <img loading="lazy" src="${escapeHTML(imgUrl)}" alt="${escapeHTML(item.title)}">
        <div class="project-caption">
          <span class="project-badge">${escapeHTML(item.category || 'Interior')}</span>
          <h3>${escapeHTML(item.title)}</h3>
          <p>${escapeHTML(item.description)}</p>
        </div>
      `;
      projectsGrid.appendChild(card);
    });

    if (projectsLoadMoreWrap && projectsLoadMoreBtn && projectsLoadMoreLabel) {
      if (hasMore) {
        projectsLoadMoreWrap.hidden = false;
        const remaining = filtered.length - PROJECTS_INITIAL_LIMIT;
        const icon = projectsLoadMoreBtn.querySelector('i');
        if (showAllProjects) {
          projectsLoadMoreLabel.textContent = 'Show Less';
          if (icon) icon.className = 'ph ph-arrow-up';
        } else {
          projectsLoadMoreLabel.textContent = `Load More Projects (${remaining})`;
          if (icon) icon.className = 'ph ph-arrow-down';
        }
      } else {
        projectsLoadMoreWrap.hidden = true;
      }
    }

    if (shouldAnimate) {
      animateDynamicCards(projectsGrid, '.project-card');
    }
  }

  projectsLoadMoreBtn?.addEventListener('click', () => {
    showAllProjects = !showAllProjects;
    renderPortfolio(currentPortfolioFilter, true);
  });

  portfolioFilterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.portfolioFilter || 'All';
      showAllProjects = false;
      portfolioFilterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      renderPortfolio(cat, true);
    });
  });

  const reviewsGrid = document.getElementById('reviewsGrid');
  const reviewFilterBtns = Array.from(document.querySelectorAll('[data-review-filter]'));
  let cachedReviews = [];

  function renderReviews(filterType, shouldAnimate) {
    if (!reviewsGrid || !window.OmGharStore) return;
    const items =
      filterType === 'all'
        ? cachedReviews
        : cachedReviews.filter((r) => r.type === filterType);

    reviewsGrid.innerHTML = '';
    items.forEach((rev) => {
      const card = document.createElement('article');
      card.className = 'review-card';

      let mediaHTML = '';
      if (rev.type === 'video') {
        const yt = window.OmGharStore.toYouTubeEmbed(rev.videoUrl);
        if (yt) {
          mediaHTML = `<div class="review-video-frame"><iframe loading="lazy" src="${escapeHTML(yt)}" title="Video review by ${escapeHTML(rev.name)}" allowfullscreen></iframe></div>`;
        } else {
          const src = window.OmGharStore.resolveMediaUrl(rev, 'videoBlob', 'videoUrl');
          if (src) {
            mediaHTML = `<div class="review-video-frame"><video controls playsinline preload="metadata" src="${escapeHTML(src)}"></video></div>`;
          }
        }
      }

      const ratingCount = Math.min(5, Math.max(1, Number(rev.rating || 5)));
      const starsHTML = Array.from({ length: ratingCount })
        .map(() => '<i class="ph-fill ph-star" aria-hidden="true"></i>')
        .join('');

      card.innerHTML = `
        ${mediaHTML}
        <div class="review-body">
          <div class="review-top-row">
            <div class="review-stars">${starsHTML}</div>
            <span class="review-type-pill">${rev.type === 'video' ? 'Video Story' : 'Written Review'}</span>
          </div>
          ${rev.quote ? `<p class="review-quote">"${escapeHTML(rev.quote)}"</p>` : ''}
          <div class="review-author">
            <strong>${escapeHTML(rev.name)}</strong>
            <span>${escapeHTML(rev.location)}${rev.projectType ? ` · ${escapeHTML(rev.projectType)}` : ''}</span>
          </div>
        </div>
      `;
      reviewsGrid.appendChild(card);
    });

    if (shouldAnimate) {
      animateDynamicCards(reviewsGrid, '.review-card');
    }
  }

  reviewFilterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filterType = btn.dataset.reviewFilter || 'all';
      reviewFilterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      renderReviews(filterType, true);
    });
  });

  if (window.OmGharStore) {
    Promise.all([window.OmGharStore.getPortfolio(), window.OmGharStore.getReviews()]).then(
      ([portfolioItems, reviewItems]) => {
        cachedPortfolio = portfolioItems;
        cachedReviews = reviewItems;
        renderPortfolio('All', false);
        renderReviews('all', false);
        if (hasGSAP) {
          window.ScrollTrigger.refresh();
        }
      }
    );
  }

  // ------------------------------------------------------------------------
  // 3. Lightbox Preview
  // ------------------------------------------------------------------------
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');
  let lightboxTriggers = [];
  let currentIdx = 0;

  function refreshTriggers() {
    lightboxTriggers = Array.from(document.querySelectorAll('[data-lightbox]'));
  }

  function showLightbox(idx) {
    if (lightboxTriggers.length === 0) return;
    currentIdx = ((idx % lightboxTriggers.length) + lightboxTriggers.length) % lightboxTriggers.length;
    const trigger = lightboxTriggers[currentIdx];
    const img = trigger.querySelector('img');
    const title = trigger.dataset.title || img?.alt || 'Preview';
    if (img && lightboxImg && lightboxTitle) {
      lightboxImg.src = img.src;
      lightboxImg.alt = title;
      lightboxTitle.textContent = title;
    }
  }

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-lightbox]');
    if (!trigger) return;
    refreshTriggers();
    const idx = lightboxTriggers.indexOf(trigger);
    if (idx !== -1 && lightbox) {
      showLightbox(idx);
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
    }
  });

  function closeLightbox() {
    lightbox?.classList.remove('is-open');
    lightbox?.setAttribute('aria-hidden', 'true');
  }

  lightboxClose?.addEventListener('click', closeLightbox);
  lightboxPrev?.addEventListener('click', () => showLightbox(currentIdx - 1));
  lightboxNext?.addEventListener('click', () => showLightbox(currentIdx + 1));
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (!lightbox?.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') showLightbox(currentIdx - 1);
    if (e.key === 'ArrowRight') showLightbox(currentIdx + 1);
  });

  // ------------------------------------------------------------------------
  // 4. GSAP 3 + ScrollTrigger MatchMedia Architecture
  // ------------------------------------------------------------------------
  function splitHeadingWords(el) {
    if (!el || el.dataset.splitDone) return [];
    el.dataset.splitDone = '1';
    const words = [];

    function walk(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        const parts = node.textContent.split(/(\s+)/);
        parts.forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
          } else {
            const mask = document.createElement('span');
            mask.className = 'split-word-mask';
            const inner = document.createElement('span');
            inner.className = 'split-word';
            inner.textContent = part;
            mask.appendChild(inner);
            frag.appendChild(mask);
            words.push(inner);
          }
        });
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName !== 'BR') {
        Array.from(node.childNodes).forEach(walk);
      }
    }

    Array.from(el.childNodes).forEach(walk);
    return words;
  }

  function initCounters(gsap) {
    document.querySelectorAll('.hero-stat strong, .about-metric strong, .dark-metric-box strong').forEach((el) => {
      const raw = el.textContent.trim();
      const match = raw.match(/^(\d+(?:\.\d+)?)(.*)$/);
      if (!match) return;
      const target = parseFloat(match[1]);
      const suffix = match[2] || '';
      const isDecimal = match[1].includes('.');
      const state = { val: 0 };
      gsap.to(state, {
        val: target,
        duration: 1.4,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 92%',
          once: true
        },
        onUpdate: () => {
          el.textContent = `${isDecimal ? state.val.toFixed(1) : Math.round(state.val)}${suffix}`;
        }
      });
    });
  }

  if (hasGSAP) {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    const mm = gsap.matchMedia();

    // ---- DESKTOP (>= 1024px): Full Cinematic Choreography ----
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      // Scroll Progress Bar
      gsap.to('.scroll-progress', {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: document.documentElement,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true
        }
      });

      // Hero Entrance Timeline
      const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      heroTl
        .from('.hero-content .eyebrow-line', { y: 18, opacity: 0, duration: 0.55, clearProps: 'transform,opacity' })
        .from('.hero-content .h1', { y: 34, opacity: 0, duration: 0.78, clearProps: 'transform,opacity' }, '-=0.35')
        .from('.hero-content .hero-sub', { y: 20, opacity: 0, duration: 0.6, clearProps: 'transform,opacity' }, '-=0.42')
        .from('.hero-pillar', { y: 18, scale: 0.9, opacity: 0, duration: 0.5, stagger: 0.07, clearProps: 'transform,opacity' }, '-=0.36')
        .from('.hero-ctas > *', { y: 16, opacity: 0, duration: 0.5, stagger: 0.1, clearProps: 'transform,opacity' }, '-=0.3')
        .from('.hero-deliver-badge', { x: 26, opacity: 0, duration: 0.65, clearProps: 'transform,opacity' }, '-=0.3');

      // Gentle continuous float on Hero badge
      gsap.to('.hero-deliver-badge', {
        y: -5,
        duration: 2.6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut'
      });

      // Hero Scroll-Scrubbed Parallax
      gsap.to('.hero-bg video', {
        yPercent: 12,
        scale: 1.07,
        ease: 'none',
        scrollTrigger: {
          trigger: '#home',
          start: 'top top',
          end: 'bottom top',
          scrub: true
        }
      });

      gsap.fromTo(
        '.hero-content',
        { y: 0, opacity: 1 },
        {
          y: -18,
          opacity: 1,
          ease: 'none',
          immediateRender: false,
          scrollTrigger: {
            trigger: '#home',
            start: 'top top',
            end: 'bottom top',
            scrub: true,
            onLeaveBack: () => gsap.set('.hero-content', { clearProps: 'transform,opacity' })
          }
        }
      );

      // Word-by-word masked reveal on section headings
      document.querySelectorAll('.section-head-center .h2, .transparency-head .h2, .why-content .h2').forEach((heading) => {
        const words = splitHeadingWords(heading);
        if (!words.length) return;
        gsap.from(words, {
          yPercent: 110,
          opacity: 0,
          duration: 0.65,
          stagger: 0.05,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: heading,
            start: 'top 88%',
            toggleActions: 'play none none reverse'
          }
        });
      });

      // Architectural line-drawing reveals
      document.querySelectorAll('.why-heading-rule, .transparency-flourish').forEach((line) => {
        gsap.from(line, {
          scaleX: 0,
          duration: 0.85,
          ease: 'power3.inOut',
          scrollTrigger: {
            trigger: line,
            start: 'top 90%',
            toggleActions: 'play none none reverse'
          }
        });
      });

      // Dedicated image zoom + subtle parallax (never conflicts with .reveal wrapper)
      document.querySelectorAll('.about-photo-frame img, .why-bg-photo img, .transparency-photo img, .bm-img img').forEach((img) => {
        gsap.fromTo(
          img,
          { scale: 1.1, yPercent: -3 },
          {
            scale: 1,
            yPercent: 3,
            ease: 'none',
            scrollTrigger: {
              trigger: img.parentElement,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.5
            }
          }
        );
      });

      // Staggered card & section entrances (bidirectional: play down, reverse up)
      const groups = [
        '.why-card',
        '.dark-metric-box',
        '.service-card',
        '.bm-card'
      ];
      groups.forEach((selector) => {
        const nodes = gsap.utils.toArray(selector);
        if (!nodes.length) return;
        gsap.from(nodes, {
          y: 28,
          opacity: 0,
          scale: 0.97,
          duration: 0.62,
          stagger: 0.07,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: nodes[0].parentElement,
            start: 'top 86%',
            toggleActions: 'play none none reverse'
          }
        });
      });

      // Sequential 6-step Process Timeline pop-in
      gsap.from('.process-circle-step', {
        y: 24,
        scale: 0.88,
        opacity: 0,
        duration: 0.55,
        stagger: 0.09,
        ease: 'back.out(1.3)',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.process-timeline-wrap',
          start: 'top 84%',
          toggleActions: 'play none none reverse'
        }
      });

      // Stats counters
      initCounters(gsap);
    });

    // ---- TABLET / MOBILE (<= 1023px): Lightweight, Fast, No Heavy Scrub/Pin ----
    mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
      gsap.from('.hero-content > *', {
        y: 18,
        opacity: 0,
        duration: 0.5,
        stagger: 0.06,
        ease: 'power2.out',
        clearProps: 'transform,opacity'
      });

      ScrollTrigger.batch('.why-card, .service-card, .bm-card, .process-circle-step, .review-card', {
        interval: 0.1,
        batchMax: 4,
        start: 'top 90%',
        once: true,
        onEnter: (batch) => {
          gsap.fromTo(
            batch,
            { y: 18, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.45, stagger: 0.05, ease: 'power2.out', clearProps: 'transform,opacity' }
          );
        }
      });

      initCounters(gsap);
    });
  }

  // ------------------------------------------------------------------------
  // 5. Contact Form Validation
  // ------------------------------------------------------------------------
  const contactForm = document.getElementById('main-contact-form');
  const formStatus = document.getElementById('formStatus');

  if (contactForm && formStatus) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      formStatus.className = 'form-status';
      formStatus.textContent = '';

      const nameEl = document.getElementById('contactName');
      const phoneEl = document.getElementById('contactPhone');
      const subjectEl = document.getElementById('contactSubject');
      const msgEl = document.getElementById('message');

      let valid = true;
      if (!nameEl.value.trim()) {
        document.getElementById('contactNameError').textContent = 'Please enter your name.';
        valid = false;
      } else {
        document.getElementById('contactNameError').textContent = '';
      }

      if (phoneEl.value.replace(/\D/g, '').length < 10) {
        document.getElementById('contactPhoneError').textContent = 'Please enter a valid 10-digit phone number.';
        valid = false;
      } else {
        document.getElementById('contactPhoneError').textContent = '';
      }

      if (!subjectEl.value.trim()) {
        document.getElementById('contactSubjectError').textContent = 'Please enter your requirement.';
        valid = false;
      } else {
        document.getElementById('contactSubjectError').textContent = '';
      }

      if (!msgEl.value.trim()) {
        document.getElementById('messageError').textContent = 'Please enter project details.';
        valid = false;
      } else {
        document.getElementById('messageError').textContent = '';
      }

      if (!valid) {
        formStatus.className = 'form-status is-error';
        formStatus.textContent = 'Please fill in all required fields.';
        return;
      }

      const name = nameEl.value.trim();
      const phone = phoneEl.value.trim();
      const subject = subjectEl.value.trim();
      const details = msgEl.value.trim();

      const waLines = [
        'Hello Om Home Interior, I have a new enquiry:',
        '',
        `*Name:* ${name}`,
        `*Phone:* ${phone}`,
        `*Requirement:* ${subject}`,
        `*Project Details:* ${details}`
      ];
      const waUrl = `https://wa.me/918100324234?text=${encodeURIComponent(waLines.join('\n'))}`;

      formStatus.className = 'form-status is-success';
      formStatus.textContent = 'Redirecting to WhatsApp… ';
      const waLink = document.createElement('a');
      waLink.href = waUrl;
      waLink.target = '_blank';
      waLink.rel = 'noopener noreferrer';
      waLink.textContent = 'Open WhatsApp';
      waLink.style.textDecoration = 'underline';
      waLink.style.fontWeight = '600';
      waLink.style.color = 'inherit';
      formStatus.appendChild(waLink);

      contactForm.reset();

      const opened = window.open(waUrl, '_blank', 'noopener,noreferrer');
      if (!opened) {
        window.location.href = waUrl;
      }
    });
  }
})();
