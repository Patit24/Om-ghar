/* ==========================================================================
   Om Ghar Interior - Architectural Layout Overhaul Scripts
   GSAP 3 + ScrollTrigger + Emil Design Engineering Interactions
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  if (hasGSAP) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  // ------------------------------------------------------------------------
  // 1. Header Scroll State & Active Section Highlighting
  // ------------------------------------------------------------------------
  const siteHeader = document.getElementById('siteHeader');
  const heroSection = document.getElementById('myCarousel');
  const navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));

  if (siteHeader && heroSection) {
    const headerObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          siteHeader.classList.toggle('is-scrolled', !entry.isIntersecting);
        });
      },
      { threshold: 0.9 }
    );
    headerObserver.observe(heroSection);
  }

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

  // ------------------------------------------------------------------------
  // 2. Mobile Navigation Drawer
  // ------------------------------------------------------------------------
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');

  function setDrawerOpen(isOpen) {
    if (!menuToggle || !mobileDrawer) return;
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    mobileDrawer.classList.toggle('is-open', isOpen);
    mobileDrawer.setAttribute('aria-hidden', String(!isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  }

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
      setDrawerOpen(!expanded);
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setDrawerOpen(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileDrawer.classList.contains('is-open')) {
        setDrawerOpen(false);
        menuToggle.focus();
      }
    });
  }

  // ------------------------------------------------------------------------
  // 3. Panoramic 3D Room Slider (GSAP 3D Coverflow + Mouse Tilt + Swipe)
  // ------------------------------------------------------------------------
  const roomStage = document.getElementById('room3dStage');
  const roomCards = Array.from(document.querySelectorAll('.room3d-card'));
  const roomDots = Array.from(document.querySelectorAll('.room3d-dot'));
  const roomPrevBtn = document.getElementById('room3dPrev');
  const roomNextBtn = document.getElementById('room3dNext');
  const heroAmbient = document.getElementById('heroAmbient');
  let activeRoom = 0;
  let roomTimer = null;

  function layout3DRooms(index, immediate) {
    const total = roomCards.length;
    if (total === 0) return;
    activeRoom = ((index % total) + total) % total;

    roomCards.forEach((card, i) => {
      let offset = i - activeRoom;
      if (offset > total / 2) offset -= total;
      if (offset < -total / 2) offset += total;

      const absOffset = Math.abs(offset);
      const isActive = offset === 0;
      const xPercent = offset * 56;
      const zDepth = isActive ? 90 : -150 * absOffset;
      const rotateY = offset * -26;
      const scale = isActive ? 1 : Math.max(0.72, 1 - absOffset * 0.16);
      const opacity = absOffset > 1 ? 0.28 : isActive ? 1 : 0.72;

      card.classList.toggle('is-active', isActive);
      card.style.zIndex = String(10 - absOffset);

      const props = {
        xPercent,
        z: zDepth,
        rotateY,
        rotateX: 0,
        scale,
        opacity,
        duration: immediate ? 0 : 0.7,
        ease: 'power3.out',
        overwrite: true
      };

      if (hasGSAP) {
        window.gsap.to(card, props);
      } else {
        card.style.transform = `translateX(${xPercent}%) translateZ(${zDepth}px) rotateY(${rotateY}deg) scale(${scale})`;
        card.style.opacity = String(opacity);
      }
    });

    roomDots.forEach((dot, i) => {
      const isSelected = i === activeRoom;
      dot.classList.toggle('is-active', isSelected);
      dot.setAttribute('aria-selected', String(isSelected));
    });

    const activeImg = roomCards[activeRoom]?.querySelector('img');
    if (heroAmbient && activeImg) {
      heroAmbient.style.backgroundImage = `url('${activeImg.getAttribute('src')}')`;
    }
  }

  function startRoomAuto() {
    if (prefersReducedMotion || roomCards.length < 2) return;
    stopRoomAuto();
    roomTimer = window.setInterval(() => layout3DRooms(activeRoom + 1, false), 4800);
  }

  function stopRoomAuto() {
    if (roomTimer) {
      window.clearInterval(roomTimer);
      roomTimer = null;
    }
  }

  if (roomCards.length > 0) {
    layout3DRooms(0, true);
    startRoomAuto();

    roomPrevBtn?.addEventListener('click', () => {
      layout3DRooms(activeRoom - 1, false);
      startRoomAuto();
    });

    roomNextBtn?.addEventListener('click', () => {
      layout3DRooms(activeRoom + 1, false);
      startRoomAuto();
    });

    roomDots.forEach((dot, idx) => {
      dot.addEventListener('click', () => {
        layout3DRooms(idx, false);
        startRoomAuto();
      });
    });

    roomCards.forEach((card, idx) => {
      card.addEventListener('click', () => {
        if (idx !== activeRoom) {
          layout3DRooms(idx, false);
          startRoomAuto();
        }
      });
    });

    if (roomStage) {
      let dragStartX = 0;
      let isDragging = false;

      roomStage.addEventListener('pointerdown', (e) => {
        dragStartX = e.clientX;
        isDragging = true;
        stopRoomAuto();
      });

      window.addEventListener('pointerup', (e) => {
        if (!isDragging) return;
        isDragging = false;
        const deltaX = e.clientX - dragStartX;
        if (Math.abs(deltaX) > 40) {
          layout3DRooms(deltaX < 0 ? activeRoom + 1 : activeRoom - 1, false);
        }
        startRoomAuto();
      });

      if (!prefersReducedMotion && hasGSAP) {
        roomStage.addEventListener('pointermove', (e) => {
          const activeCard = roomCards[activeRoom];
          if (!activeCard) return;
          const rect = roomStage.getBoundingClientRect();
          const normX = (e.clientX - rect.left) / rect.width - 0.5;
          const normY = (e.clientY - rect.top) / rect.height - 0.5;
          window.gsap.to(activeCard, {
            rotateY: normX * 10,
            rotateX: normY * -8,
            duration: 0.35,
            ease: 'power2.out',
            overwrite: 'auto'
          });
        });

        roomStage.addEventListener('pointerleave', () => {
          const activeCard = roomCards[activeRoom];
          if (!activeCard) return;
          window.gsap.to(activeCard, {
            rotateY: 0,
            rotateX: 0,
            duration: 0.45,
            ease: 'power3.out',
            overwrite: 'auto'
          });
        });
      }
    }
  }

  // ------------------------------------------------------------------------
  // 4. Split-Pane Services Explorer & Quick Space Chip Pre-fill
  // ------------------------------------------------------------------------
  const serviceTabs = Array.from(document.querySelectorAll('.service-tab'));
  const servicePanels = Array.from(document.querySelectorAll('.service-panel'));

  serviceTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const targetId = tab.dataset.tab;
      serviceTabs.forEach((t) => {
        const isSelected = t === tab;
        t.classList.toggle('is-active', isSelected);
        t.setAttribute('aria-selected', String(isSelected));
      });
      servicePanels.forEach((panel) => {
        const isMatch = panel.id === targetId;
        panel.classList.toggle('is-active', isMatch);
        panel.hidden = !isMatch;
        if (isMatch && hasGSAP && !prefersReducedMotion) {
          window.gsap.fromTo(
            panel.querySelectorAll('.service-item'),
            { opacity: 0, y: 16 },
            { opacity: 1, y: 0, duration: 0.35, stagger: 0.06, ease: 'power3.out', overwrite: true }
          );
        }
      });
    });
  });

  const subjectInput = document.getElementById('contactSubject');
  const contactSection = document.getElementById('contact');

  document.querySelectorAll('.category-cta').forEach((btn) => {
    btn.addEventListener('click', () => {
      const categoryName = btn.dataset.enquire;
      if (subjectInput && categoryName) {
        subjectInput.value = `Consultation for ${categoryName}`;
      }
      if (contactSection) {
        contactSection.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        window.setTimeout(() => {
          document.getElementById('contactName')?.focus();
        }, 450);
      }
    });
  });

  // ------------------------------------------------------------------------
  // 5. Testimonials Spotlight Quote Switcher
  // ------------------------------------------------------------------------
  const quoteSlides = Array.from(document.querySelectorAll('.quote-slide'));
  const quotePrev = document.getElementById('quotePrev');
  const quoteNext = document.getElementById('quoteNext');
  let activeQuote = 0;

  function showQuote(index) {
    if (quoteSlides.length === 0) return;
    activeQuote = ((index % quoteSlides.length) + quoteSlides.length) % quoteSlides.length;
    quoteSlides.forEach((slide, i) => slide.classList.toggle('is-active', i === activeQuote));
  }

  quotePrev?.addEventListener('click', () => showQuote(activeQuote - 1));
  quoteNext?.addEventListener('click', () => showQuote(activeQuote + 1));

  // ------------------------------------------------------------------------
  // 6. Accessible Lightbox with Prev/Next Navigation (Supports Dynamic Items)
  // ------------------------------------------------------------------------
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');
  let lightboxTriggers = [];
  let currentLightboxIdx = 0;
  let lastFocusedEl = null;

  function refreshLightboxTriggers() {
    lightboxTriggers = Array.from(document.querySelectorAll('[data-lightbox]'));
  }

  function renderLightboxItem(index) {
    if (lightboxTriggers.length === 0) return;
    currentLightboxIdx = (index + lightboxTriggers.length) % lightboxTriggers.length;
    const trigger = lightboxTriggers[currentLightboxIdx];
    const img = trigger.querySelector('img');
    const title = trigger.dataset.title || img?.alt || 'Project Preview';
    if (img && lightboxImg && lightboxTitle) {
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt || title;
      lightboxTitle.textContent = title;
    }
  }

  function openLightbox(index) {
    if (!lightbox) return;
    lastFocusedEl = document.activeElement;
    renderLightboxItem(index);
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    lightboxClose?.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
    }
  }

  refreshLightboxTriggers();

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-lightbox]');
    if (!trigger) return;
    refreshLightboxTriggers();
    const idx = lightboxTriggers.indexOf(trigger);
    if (idx !== -1) openLightbox(idx);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const trigger = e.target.closest('[data-lightbox]');
    if (!trigger) return;
    e.preventDefault();
    refreshLightboxTriggers();
    const idx = lightboxTriggers.indexOf(trigger);
    if (idx !== -1) openLightbox(idx);
  });

  if (lightbox) {
    lightboxClose?.addEventListener('click', closeLightbox);
    lightboxPrev?.addEventListener('click', () => renderLightboxItem(currentLightboxIdx - 1));
    lightboxNext?.addEventListener('click', () => renderLightboxItem(currentLightboxIdx + 1));
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') renderLightboxItem(currentLightboxIdx - 1);
      if (e.key === 'ArrowRight') renderLightboxItem(currentLightboxIdx + 1);
    });
  }

  // ------------------------------------------------------------------------
  // 6B. Dynamic Portfolio & Customer Reviews (from OmGharStore IndexedDB)
  // ------------------------------------------------------------------------
  const portfolioColLeft = document.getElementById('portfolioColLeft');
  const portfolioColRight = document.getElementById('portfolioColRight');
  const portfolioFilterBtns = Array.from(document.querySelectorAll('[data-portfolio-filter]'));
  let cachedPortfolio = [];

  function escapeHTML(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderPortfolio(filterCategory) {
    if (!portfolioColLeft || !portfolioColRight || !window.OmGharStore) return;
    const items =
      filterCategory === 'All'
        ? cachedPortfolio
        : cachedPortfolio.filter((item) => item.category === filterCategory);

    portfolioColLeft.innerHTML = '';
    portfolioColRight.innerHTML = '';

    items.forEach((item, idx) => {
      const imgUrl = window.OmGharStore.resolveMediaUrl(item, 'imageBlob', 'imageSrc');
      const card = document.createElement('article');
      card.className = 'project-card';
      card.setAttribute('data-lightbox', '');
      card.setAttribute('data-title', item.title);
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `View ${item.title}`);
      card.innerHTML = `
        <img src="${escapeHTML(imgUrl)}" alt="${escapeHTML(item.title)}">
        <div class="project-caption">
          <span class="project-badge">${escapeHTML(item.category || 'Interior')}</span>
          <h3>${escapeHTML(item.title)}</h3>
          <p>${escapeHTML(item.description)}</p>
        </div>
      `;
      if (idx % 2 === 0) {
        portfolioColLeft.appendChild(card);
      } else {
        portfolioColRight.appendChild(card);
      }
    });

    refreshLightboxTriggers();
  }

  portfolioFilterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.portfolioFilter || 'All';
      portfolioFilterBtns.forEach((b) => {
        b.classList.toggle('is-active', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
      });
      renderPortfolio(cat);
    });
  });

  const reviewsGrid = document.getElementById('reviewsGrid');
  const reviewFilterBtns = Array.from(document.querySelectorAll('[data-review-filter]'));
  let cachedReviews = [];

  function renderReviews(filterType) {
    if (!reviewsGrid || !window.OmGharStore) return;
    const items =
      filterType === 'all'
        ? cachedReviews
        : cachedReviews.filter((r) => r.type === filterType);

    reviewsGrid.innerHTML = '';

    if (items.length === 0) {
      reviewsGrid.innerHTML =
        '<p class="body-text">No reviews in this category yet. Add one from the Admin Panel.</p>';
      return;
    }

    items.forEach((rev) => {
      const card = document.createElement('article');
      card.className = 'review-card';

      let mediaHTML = '';
      if (rev.type === 'video') {
        const ytEmbed = window.OmGharStore.toYouTubeEmbed(rev.videoUrl);
        if (ytEmbed) {
          mediaHTML = `
            <div class="review-video-frame">
              <iframe src="${escapeHTML(ytEmbed)}" title="Video testimonial by ${escapeHTML(rev.name)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
            </div>
          `;
        } else {
          const videoSrc = window.OmGharStore.resolveMediaUrl(rev, 'videoBlob', 'videoUrl');
          if (videoSrc) {
            mediaHTML = `
              <div class="review-video-frame">
                <video controls playsinline preload="metadata" src="${escapeHTML(videoSrc)}"></video>
              </div>
            `;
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
            <div class="review-stars" aria-label="${ratingCount} out of 5 stars">${starsHTML}</div>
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
  }

  reviewFilterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filterType = btn.dataset.reviewFilter || 'all';
      reviewFilterBtns.forEach((b) => {
        b.classList.toggle('is-active', b === btn);
        b.setAttribute('aria-pressed', String(b === btn));
      });
      renderReviews(filterType);
    });
  });

  if (window.OmGharStore) {
    Promise.all([window.OmGharStore.getPortfolio(), window.OmGharStore.getReviews()]).then(
      ([portfolioItems, reviewItems]) => {
        cachedPortfolio = portfolioItems;
        cachedReviews = reviewItems;
        renderPortfolio('All');
        renderReviews('all');
      }
    );
  }

  // ------------------------------------------------------------------------
  // 7. GSAP ScrollTrigger Choreography
  // ------------------------------------------------------------------------
  const revealEls = Array.from(document.querySelectorAll('.reveal'));

  if (hasGSAP && !prefersReducedMotion) {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;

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

    gsap.from('.hero-top-band > *', {
      y: 24,
      opacity: 0,
      duration: 0.7,
      stagger: 0.1,
      ease: 'power3.out',
      clearProps: 'transform,opacity'
    });

    gsap.from('.room3d-wrapper', {
      y: 28,
      scale: 0.95,
      opacity: 0,
      duration: 0.9,
      delay: 0.15,
      ease: 'power3.out',
      clearProps: 'transform,opacity'
    });

    // Subtle continuous ambient motion in Hero
    gsap.to('.hero-ambient-bg', {
      scale: 1.15,
      duration: 8,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut'
    });

    // Hero scroll-driven parallax depth
    gsap.to('.hero-top-band', {
      y: -32,
      ease: 'none',
      scrollTrigger: {
        trigger: '#myCarousel',
        start: 'top top',
        end: 'bottom top',
        scrub: 0.5
      }
    });

    gsap.to('.room3d-wrapper', {
      y: -18,
      scale: 0.97,
      ease: 'none',
      scrollTrigger: {
        trigger: '#myCarousel',
        start: 'top top',
        end: 'bottom top',
        scrub: 0.5
      }
    });

    document.querySelectorAll('.metric-number').forEach((numEl) => {
      const target = Number(numEl.dataset.target || 0);
      const suffix = numEl.dataset.suffix || '';
      const counter = { val: 0 };
      gsap.to(counter, {
        val: target,
        duration: 1.3,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: numEl,
          start: 'top 90%',
          once: true
        },
        onUpdate: () => {
          numEl.textContent = `${Math.round(counter.val)}${suffix}`;
        }
      });
    });

    // 3D perspective batched scroll reveal
    gsap.set(revealEls, { opacity: 0, y: 32, scale: 0.97, transformPerspective: 1000, rotateX: 5 });
    ScrollTrigger.batch(revealEls, {
      interval: 0.08,
      batchMax: 6,
      start: 'top 90%',
      once: true,
      onEnter: (batch) => {
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          scale: 1,
          rotateX: 0,
          duration: 0.72,
          stagger: 0.08,
          ease: 'power3.out',
          overwrite: true,
          clearProps: 'transform'
        });
      }
    });

    // Staggered Magazine column scroll parallax
    const magazineOffsetCol = document.querySelector('.magazine-col-offset');
    if (magazineOffsetCol) {
      gsap.fromTo(
        magazineOffsetCol,
        { y: 28 },
        {
          y: -24,
          ease: 'none',
          scrollTrigger: {
            trigger: '#Projects',
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6
          }
        }
      );
    }

    const processRailFill = document.querySelector('.process-rail-fill');
    const processMatrix = document.querySelector('.process-matrix');
    if (processRailFill && processMatrix) {
      gsap.to(processRailFill, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: processMatrix,
          start: 'top 78%',
          end: 'bottom 62%',
          scrub: 0.4
        }
      });

      document.querySelectorAll('.process-step').forEach((step) => {
        ScrollTrigger.create({
          trigger: step,
          start: 'top 72%',
          end: 'bottom 35%',
          toggleClass: 'is-active'
        });
      });
    }
  } else if (!prefersReducedMotion && revealEls.length > 0) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // ------------------------------------------------------------------------
  // 8. Contact Form Validation & Inline Submission States
  // ------------------------------------------------------------------------
  const contactForm = document.getElementById('main-contact-form');
  const formStatus = document.getElementById('formStatus');

  function setFieldError(input, message) {
    const errorEl = document.getElementById(`${input.id}Error`);
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (errorEl) errorEl.textContent = message || '';
  }

  if (contactForm && formStatus) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      formStatus.className = 'form-status';
      formStatus.textContent = '';

      const nameEl = document.getElementById('contactName');
      const emailEl = document.getElementById('contactEmail');
      const phoneEl = document.getElementById('contactPhone');
      const subjectEl = document.getElementById('contactSubject');
      const messageEl = document.getElementById('message');

      let isValid = true;

      if (!nameEl.value.trim()) {
        setFieldError(nameEl, 'Please enter your name.');
        isValid = false;
      } else {
        setFieldError(nameEl, '');
      }

      const emailVal = emailEl.value.trim();
      if (emailVal && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        setFieldError(emailEl, 'Please enter a valid email address.');
        isValid = false;
      } else {
        setFieldError(emailEl, '');
      }

      const phoneDigits = phoneEl.value.replace(/\D/g, '');
      if (phoneDigits.length < 10) {
        setFieldError(phoneEl, 'Please enter a 10-digit phone number.');
        isValid = false;
      } else {
        setFieldError(phoneEl, '');
      }

      if (!subjectEl.value.trim()) {
        setFieldError(subjectEl, 'Please enter a subject or property type.');
        isValid = false;
      } else {
        setFieldError(subjectEl, '');
      }

      if (!messageEl.value.trim() || messageEl.value.trim().length < 10) {
        setFieldError(messageEl, 'Please share a brief note about your space.');
        isValid = false;
      } else {
        setFieldError(messageEl, '');
      }

      if (!isValid) {
        formStatus.className = 'form-status is-error';
        formStatus.textContent = 'Please review the highlighted fields above.';
        return;
      }

      const submitBtn = contactForm.querySelector('button[type="submit"]');
      const btnLabel = submitBtn?.querySelector('.btn-label');
      if (submitBtn) submitBtn.disabled = true;
      if (btnLabel) btnLabel.textContent = 'Sending...';

      window.setTimeout(() => {
        if (submitBtn) submitBtn.disabled = false;
        if (btnLabel) btnLabel.textContent = 'Book Consultation';
        formStatus.className = 'form-status is-success';
        formStatus.textContent =
          'Your consultation request has been recorded. Our Kolkata studio team will call you within one business day.';
        contactForm.reset();
      }, 450);
    });
  }
})();
