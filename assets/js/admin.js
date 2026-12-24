/* ==========================================================================
   Om Home Interior - Admin Panel Controller (Pre-set Local Auth + Hybrid Store)
   ========================================================================== */

const ADMIN_SESSION_KEY = 'omhome_admin_authenticated';
const PRESET_USERNAME = 'admin';
const PRESET_PASSWORD = 'OmHome@2026';

const adminGate = document.getElementById('adminGate');
const adminShell = document.getElementById('adminShell');
const loginForm = document.getElementById('loginForm');
const emailInput = document.getElementById('adminEmail');
const passwordInput = document.getElementById('adminPassword');
const togglePassBtn = document.getElementById('togglePassBtn');
const loginError = document.getElementById('loginError');
const loginSubmitBtn = document.getElementById('loginSubmitBtn');
const logoutBtn = document.getElementById('logoutBtn');

function setAuthenticated(isLoggedIn) {
  if (isLoggedIn) {
    adminGate.hidden = true;
    adminGate.style.display = 'none';
    adminShell.hidden = false;
    loadAdminData();
  } else {
    adminGate.hidden = false;
    adminGate.style.display = 'flex';
    adminShell.hidden = true;
  }
}

setAuthenticated(sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true');

if (togglePassBtn && passwordInput) {
  togglePassBtn.addEventListener('click', () => {
    const isHidden = passwordInput.type === 'password';
    passwordInput.type = isHidden ? 'text' : 'password';
    togglePassBtn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
    togglePassBtn.innerHTML = isHidden ? '<i class="ph ph-eye-slash"></i>' : '<i class="ph ph-eye"></i>';
  });
}

if (loginForm) {
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    loginError.textContent = '';
    const username = emailInput.value.trim();
    const password = passwordInput.value;

    if (!username || !password) {
      loginError.textContent = 'Please enter both username and password.';
      return;
    }

    if (loginSubmitBtn) loginSubmitBtn.disabled = true;

    const validUser = username.toLowerCase() === PRESET_USERNAME || username.toLowerCase() === 'admin@omhomeinterior.com';
    const validPass = password === PRESET_PASSWORD;

    if (validUser && validPass) {
      sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
      passwordInput.value = '';
      setAuthenticated(true);
    } else {
      loginError.textContent = 'Invalid username or password.';
      passwordInput.focus();
    }

    if (loginSubmitBtn) loginSubmitBtn.disabled = false;
  });
}

logoutBtn?.addEventListener('click', () => {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  setAuthenticated(false);
});

// ------------------------------------------------------------------------
// Admin Tabs
// ------------------------------------------------------------------------
const adminTabs = Array.from(document.querySelectorAll('[data-admin-tab]'));
const adminPanels = Array.from(document.querySelectorAll('.admin-panel'));

adminTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const targetId = tab.dataset.adminTab;
    adminTabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    adminPanels.forEach((panel) => {
      panel.hidden = panel.id !== targetId;
    });
  });
});

// ------------------------------------------------------------------------
// Portfolio Upload & Management
// ------------------------------------------------------------------------
const portfolioForm = document.getElementById('portfolioForm');
const portfolioFile = document.getElementById('portfolioFile');
const portfolioPreview = document.getElementById('portfolioPreview');
const portfolioStatus = document.getElementById('portfolioStatus');
const adminPortfolioList = document.getElementById('adminPortfolioList');
const portfolioCount = document.getElementById('portfolioCount');

function escapeHTML(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

if (portfolioFile && portfolioPreview) {
  portfolioFile.addEventListener('change', () => {
    const file = portfolioFile.files?.[0];
    if (!file) {
      portfolioPreview.classList.remove('has-media');
      portfolioPreview.innerHTML = '';
      return;
    }
    const url = URL.createObjectURL(file);
    portfolioPreview.innerHTML = `<img src="${url}" alt="Selected portfolio preview">`;
    portfolioPreview.classList.add('has-media');
  });
}

async function renderAdminPortfolio() {
  if (!adminPortfolioList || !window.OmGharStore) return;
  const items = await window.OmGharStore.getPortfolio();
  if (portfolioCount) portfolioCount.textContent = String(items.length);
  adminPortfolioList.innerHTML = '';

  items.forEach((item) => {
    const imgUrl = window.OmGharStore.resolveMediaUrl(item, 'imageBlob', 'imageSrc');
    const card = document.createElement('article');
    card.className = 'admin-item-card';
    card.innerHTML = `
      <div class="admin-item-media">
        <img src="${escapeHTML(imgUrl)}" alt="${escapeHTML(item.title)}">
      </div>
      <div class="admin-item-body">
        <span class="project-badge">${escapeHTML(item.category)}</span>
        <h3>${escapeHTML(item.title)}</h3>
        <p>${escapeHTML(item.description)}</p>
        <div class="admin-item-footer">
          <span style="font-size: 12px; color: var(--ink-muted);">Published</span>
          <button class="btn-delete" type="button" data-delete-portfolio="${escapeHTML(item.id)}">Remove</button>
        </div>
      </div>
    `;
    adminPortfolioList.appendChild(card);
  });
}

portfolioForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  portfolioStatus.className = 'form-status';
  portfolioStatus.textContent = '';

  const file = portfolioFile.files?.[0];
  const title = document.getElementById('portfolioTitle').value.trim();
  const category = document.getElementById('portfolioCategory').value;
  const description = document.getElementById('portfolioDesc').value.trim();

  if (!file || !title || !description) {
    portfolioStatus.className = 'form-status is-error';
    portfolioStatus.textContent = 'Please select an image, enter a title, and add a description.';
    return;
  }

  const submitBtn = portfolioForm.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.disabled = true;

  try {
    const saved = await window.OmGharStore.addPortfolioItem({
      title,
      category,
      description,
      imageBlob: file
    });
    portfolioForm.reset();
    portfolioPreview.classList.remove('has-media');
    portfolioPreview.innerHTML = '';
    portfolioStatus.className = 'form-status is-success';
    portfolioStatus.textContent = saved._localOnly
      ? 'Project uploaded and published! (Saved locally in this browser — appears immediately on the website.)'
      : 'Portfolio photo uploaded and published.';
    await renderAdminPortfolio();
  } catch (err) {
    portfolioStatus.className = 'form-status is-error';
    portfolioStatus.textContent = err.message || 'Upload failed. Check Firestore/Storage rules.';
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

adminPortfolioList?.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-delete-portfolio]');
  if (!btn) return;
  try {
    await window.OmGharStore.deletePortfolioItem(btn.dataset.deletePortfolio);
    await renderAdminPortfolio();
  } catch (err) {
    portfolioStatus.className = 'form-status is-error';
    portfolioStatus.textContent = err.message || 'Could not remove item.';
  }
});

// ------------------------------------------------------------------------
// Customer Reviews (Text & Video) Management
// ------------------------------------------------------------------------
const modeBtns = Array.from(document.querySelectorAll('[data-review-mode]'));
const reviewTypeInput = document.getElementById('reviewType');
const videoFieldsWrap = document.getElementById('videoFieldsWrap');
const reviewForm = document.getElementById('reviewForm');
const reviewVideoFile = document.getElementById('reviewVideoFile');
const videoPreview = document.getElementById('videoPreview');
const reviewStatus = document.getElementById('reviewStatus');
const adminReviewsList = document.getElementById('adminReviewsList');
const reviewsCount = document.getElementById('reviewsCount');

modeBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.reviewMode;
    modeBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    if (reviewTypeInput) reviewTypeInput.value = mode;
    if (videoFieldsWrap) videoFieldsWrap.hidden = mode !== 'video';
  });
});

if (reviewVideoFile && videoPreview) {
  reviewVideoFile.addEventListener('change', () => {
    const file = reviewVideoFile.files?.[0];
    if (!file) {
      videoPreview.classList.remove('has-media');
      videoPreview.innerHTML = '';
      return;
    }
    const url = URL.createObjectURL(file);
    videoPreview.innerHTML = `<video controls playsinline src="${url}"></video>`;
    videoPreview.classList.add('has-media');
  });
}

async function renderAdminReviews() {
  if (!adminReviewsList || !window.OmGharStore) return;
  const items = await window.OmGharStore.getReviews();
  if (reviewsCount) reviewsCount.textContent = String(items.length);
  adminReviewsList.innerHTML = '';

  items.forEach((rev) => {
    let mediaHTML = '';
    if (rev.type === 'video') {
      const yt = window.OmGharStore.toYouTubeEmbed(rev.videoUrl);
      if (yt) {
        mediaHTML = `<div class="admin-item-media"><iframe src="${escapeHTML(yt)}" style="width:100%;height:100%;border:0;" allowfullscreen></iframe></div>`;
      } else {
        const src = window.OmGharStore.resolveMediaUrl(rev, 'videoBlob', 'videoUrl');
        if (src) {
          mediaHTML = `<div class="admin-item-media"><video controls playsinline src="${escapeHTML(src)}"></video></div>`;
        }
      }
    }

    const card = document.createElement('article');
    card.className = 'admin-item-card';
    card.innerHTML = `
      ${mediaHTML}
      <div class="admin-item-body">
        <span class="project-badge">${rev.type === 'video' ? 'Video Testimonial' : 'Text Testimonial'} · ${rev.rating || 5}★</span>
        <h3>${escapeHTML(rev.name)}</h3>
        <p>${escapeHTML(rev.quote || `${rev.location}${rev.projectType ? ' · ' + rev.projectType : ''}`)}</p>
        <div class="admin-item-footer">
          <span style="font-size: 12px; color: var(--ink-muted);">${escapeHTML(rev.location)}</span>
          <button class="btn-delete" type="button" data-delete-review="${escapeHTML(rev.id)}">Remove</button>
        </div>
      </div>
    `;
    adminReviewsList.appendChild(card);
  });
}

reviewForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  reviewStatus.className = 'form-status';
  reviewStatus.textContent = '';

  const type = reviewTypeInput.value;
  const name = document.getElementById('reviewName').value.trim();
  const location = document.getElementById('reviewLocation').value.trim();
  const projectType = document.getElementById('reviewProject').value.trim();
  const rating = Number(document.getElementById('reviewRating').value || 5);
  const quote = document.getElementById('reviewQuote').value.trim();
  const videoFile = reviewVideoFile.files?.[0];
  const videoUrl = document.getElementById('reviewVideoUrl').value.trim();

  if (!name || !location) {
    reviewStatus.className = 'form-status is-error';
    reviewStatus.textContent = 'Please enter customer name and location.';
    return;
  }

  if (type === 'text' && !quote) {
    reviewStatus.className = 'form-status is-error';
    reviewStatus.textContent = 'Please enter the written testimonial text.';
    return;
  }

  if (type === 'video' && !videoFile && !videoUrl) {
    reviewStatus.className = 'form-status is-error';
    reviewStatus.textContent = 'Please upload a video file or paste a YouTube/video URL.';
    return;
  }

  const submitBtn = reviewForm.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.disabled = true;

  try {
    const saved = await window.OmGharStore.addReview({
      type,
      name,
      location,
      projectType,
      rating,
      quote,
      videoBlob: videoFile || null,
      videoUrl
    });

    reviewForm.reset();
    if (videoPreview) {
      videoPreview.classList.remove('has-media');
      videoPreview.innerHTML = '';
    }
    modeBtns[0]?.click();
    reviewStatus.className = 'form-status is-success';
    reviewStatus.textContent = saved._localOnly
      ? 'Customer testimonial published! (Saved locally in this browser — appears immediately on the website.)'
      : 'Customer testimonial published.';
    await renderAdminReviews();
  } catch (err) {
    reviewStatus.className = 'form-status is-error';
    reviewStatus.textContent = err.message || 'Publish failed. Check Firestore/Storage rules.';
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

adminReviewsList?.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-delete-review]');
  if (!btn) return;
  try {
    await window.OmGharStore.deleteReview(btn.dataset.deleteReview);
    await renderAdminReviews();
  } catch (err) {
    reviewStatus.className = 'form-status is-error';
    reviewStatus.textContent = err.message || 'Could not remove review.';
  }
});

async function loadAdminData() {
  await Promise.all([renderAdminPortfolio(), renderAdminReviews()]);
}
