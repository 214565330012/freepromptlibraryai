(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const client = window.supabaseClient || null;
  const DEFAULT_HOW_TO_USE = `1. Copy the prompt.\n2. Open your preferred AI image or video generator.\n3. Upload your reference photo if the prompt requires one.\n4. Paste the prompt and generate your result.\n5. Adjust details if needed and generate again.`;
  const PAGE_SIZE = 18;
  const state = {
    user: null, prompts: [], categories: [], categoryAssignments: {}, homeSections: [], page: 1, pageSize: PAGE_SIZE,
    selectedRelatedPromptIds: [], relatedPromptDraftIds: [], selectedHomePromptIds: [], homePromptDraftIds: [], legacyHomeItems: [], homeSectionKey: null,
    view: 'overview', imageUrl: '', thumbnailUrl: '', sectionCount: 0, variantCount: 0,
    homeButtonEditIndex: -1, trendEditIndex: -1, trendDraftPromptId: '', trendOriginalImageUrl: '',
    relatedCount: 0, homeCardCount: 0, recoveryEmail: '', resendTimer: null,
    otpVerificationInProgress: false, recoveryLinkInProgress: false, analytics: null, editingPrompt: null, contentBlockCount: 0,
    siteSettings: null, complaints: [], currentPageSlug: 'about', variantImageUrls: { portrait: '', instagram: '' }, legacyPromptVariants: [], sitePageSeoRows: []
  };

  const SEO_PAGE_DEFINITIONS = {
    home: { label: 'Homepage', path: '/' },
    all_prompts: { label: 'All Prompts Page', path: '/all-prompts' },
    photo_prompts: { label: 'All Photo Prompts Page', path: '/all-prompts' },
    video_prompts: { label: 'All Video Prompts Page', path: '/sapua' },
    celebration_prompts: { label: 'Celebration Prompts Page', path: '/all-prompts?view=celebration' },
    sapua_collection: { label: 'Sapua Collection Page', path: '/sapua' },
    guides: { label: 'Guides Hub Page', path: '/guides' },
    prompt_builder: { label: 'Prompt Builder Tool', path: '/prompt-builder' },
    story: { label: 'AI Story Page', path: '/story' },
    category_directory: { label: 'Category Directory Page', path: '/category' }
  };

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  // Scheduled publishing helpers (local datetime-local <-> UTC ISO timestamptz)
  function toLocalDateTimeInput(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  function fromLocalDateTimeInput(val) {
    const raw = String(val || '').trim();
    if (!raw) return null;
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  function isScheduledFuture(iso) {
    if (!iso) return false;
    const t = new Date(iso).getTime();
    return Number.isFinite(t) && t > Date.now();
  }
  function formatScheduleLabel(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  }
  function updateScheduleHint(inputId, hintId, isPublished) {
    const input = $(inputId), hint = $(hintId);
    if (!hint) return;
    hint.classList.remove('is-scheduled', 'is-live');
    const iso = fromLocalDateTimeInput(input?.value);
    if (!iso) {
      hint.textContent = isPublished ? 'No schedule set — publishes immediately.' : 'Draft — hidden from visitors.';
      return;
    }
    const label = formatScheduleLabel(iso);
    if (!isPublished) {
      hint.textContent = `Saved as Draft — enable Published to auto-publish on ${label}.`;
    } else if (isScheduledFuture(iso)) {
      hint.classList.add('is-scheduled');
      hint.textContent = `Scheduled: hidden from visitors until ${label} (auto-publishes then).`;
    } else {
      hint.classList.add('is-live');
      hint.textContent = `Live now (scheduled time ${label} has already passed).`;
    }
  }

  // Prompt display order is independent of the immutable database ID.
  // Existing prompts keep their migrated order; new prompts use sort_order=0 and appear first.
  function comparePromptDisplayOrder(a, b) {
    const orderDifference = Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0);
    return orderDifference || (Number(b.id) - Number(a.id));
  }
  function promptDisplayNumber(prompt) {
    const index = state.prompts.findIndex((item) => String(item.id) === String(prompt?.id));
    return index >= 0 ? index + 1 : '—';
  }

  function setMessage(element, message = '', isError = false) {
    if (!element) return;
    element.textContent = message;
    element.classList.toggle('error', isError);
  }

  let toastTimer;
  function toast(message, isError = false) {
    const element = $('#toast');
    if (!element) return;
    element.textContent = message;
    element.classList.toggle('error', isError);
    element.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => element.classList.remove('show'), 3600);
  }

  function showLogin(message = '', isError = true) {
    $('#loginView').hidden = false;
    $('#recoveryView').hidden = true;
    $('#dashboardView').hidden = true;
    if (message) setMessage($('#loginMessage'), message, isError);
  }
  function showRecovery() {
    $('#loginView').hidden = true;
    $('#recoveryView').hidden = false;
    $('#dashboardView').hidden = true;
  }
  function setRecoveryStep(step) {
    $('#recoveryRequestForm').hidden = step !== 'request';
    $('#recoveryOtpForm').hidden = step !== 'otp';
    $('#recoveryPasswordForm').hidden = step !== 'password';
  }
  function resetRecovery() {
    if (state.resendTimer) clearInterval(state.resendTimer);
    state.resendTimer = null;
    $('#recoveryRequestForm').reset();
    $('#recoveryOtpForm').reset();
    $('#recoveryPasswordForm').reset();
    $('#recoveryIntro').textContent = 'Enter your admin email. We will send a verification code or secure reset link.';
    ['#recoveryRequestMessage', '#recoveryOtpMessage', '#recoveryPasswordMessage'].forEach((selector) => setMessage($(selector)));
    $('#resendOtpBtn').disabled = true;
    $('#resendOtpBtn').textContent = 'Resend code in 60s';
    setRecoveryStep('request');
  }
  function startResendCooldown(seconds = 60) {
    const button = $('#resendOtpBtn');
    if (state.resendTimer) clearInterval(state.resendTimer);
    let remaining = seconds;
    button.disabled = true;
    button.textContent = `Resend code in ${remaining}s`;
    state.resendTimer = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(state.resendTimer);
        state.resendTimer = null;
        button.disabled = false;
        button.textContent = 'Resend verification code';
      } else button.textContent = `Resend code in ${remaining}s`;
    }, 1000);
  }

  async function verifyAdmin(user) {
    const { data, error } = await client.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle();
    if (error) throw new Error(`Admin permission check failed: ${error.message}`);
    if (!data) throw new Error('This account is not authorised for the Admin Panel.');
    state.user = user;
  }

  // Automatically sign out an administrator after 30 minutes without activity.
  const ADMIN_IDLE_LIMIT_MS = 30 * 60 * 1000;
  const ADMIN_ACTIVITY_KEY = 'fpl-admin-last-activity';
  let adminIdleTimer = null;
  let adminIdleStarted = false;
  function clearAdminIdleTimeout() {
    if (adminIdleTimer) clearTimeout(adminIdleTimer);
    adminIdleTimer = null;
    adminIdleStarted = false;
    try { localStorage.removeItem(ADMIN_ACTIVITY_KEY); } catch (_) {}
  }
  function startAdminIdleTimeout() {
    if (adminIdleStarted || !state.user) return;
    adminIdleStarted = true;
    const expireAdminSession = async () => {
      state.user = null;
      clearAdminIdleTimeout();
      try { await client.auth.signOut(); } finally { showLogin('You were signed out after 30 minutes of inactivity. Please sign in again.', false); }
    };
    // Do not erase or reset the inactivity clock on a browser refresh.
    try {
      const lastActivity = Number(localStorage.getItem(ADMIN_ACTIVITY_KEY) || 0);
      if (lastActivity && Date.now() - lastActivity >= ADMIN_IDLE_LIMIT_MS) {
        void expireAdminSession();
        return;
      }
    } catch (_) {}
    const markActivity = () => {
      if (!state.user) return;
      try { localStorage.setItem(ADMIN_ACTIVITY_KEY, String(Date.now())); } catch (_) {}
      if (adminIdleTimer) clearTimeout(adminIdleTimer);
      adminIdleTimer = setTimeout(expireAdminSession, ADMIN_IDLE_LIMIT_MS);
    };
    ['pointerdown', 'keydown', 'input', 'change', 'touchstart', 'scroll'].forEach((name) => {
      document.addEventListener(name, markActivity, { passive: true });
    });
    markActivity();
  }

  function showDashboard() {
    $('#loginView').hidden = true;
    $('#recoveryView').hidden = true;
    $('#dashboardView').hidden = false;
    const email = state.user?.email || 'Administrator';
    $('#profileEmail').textContent = email;
    $('#profileInitials').textContent = email.slice(0, 1).toUpperCase();
    $('#dashboardView').setAttribute('aria-label', `Signed in as ${email}`);
    startAdminIdleTimeout();
    // Restore the selected Admin workspace after a browser refresh.
    const savedView = new URLSearchParams(window.location.search).get('view');
    switchView(savedView || 'overview');
    loadPrompts();
    flushPendingLocalDrafts();
  }

  // Authentication and password recovery remain Supabase-managed.
  $('#loginForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = event.submitter || $('#loginForm button[type="submit"]');
    button.disabled = true;
    setMessage($('#loginMessage'), 'Signing in…');
    try {
      if (!client) throw new Error('Supabase could not be loaded. Refresh the page and try again.');
      const { data, error } = await client.auth.signInWithPassword({
        email: $('#loginEmail').value.trim(), password: $('#loginPassword').value
      });
      if (error) throw error;
      await verifyAdmin(data.user);
      setMessage($('#loginMessage'));
      showDashboard();
    } catch (error) {
      if (client) await client.auth.signOut();
      setMessage($('#loginMessage'), error.message || 'Unable to sign in.', true);
    } finally { button.disabled = false; }
  });

  $('#forgotPasswordBtn').addEventListener('click', () => {
    resetRecovery();
    const email = $('#loginEmail').value.trim();
    if (email) $('#recoveryEmail').value = email;
    showRecovery();
  });
  $('#backToLoginBtn').addEventListener('click', async () => {
    if (client) {
      const { data } = await client.auth.getSession();
      if (data.session) await client.auth.signOut();
    }
    const savedEmail = state.recoveryEmail || $('#recoveryEmail').value.trim();
    resetRecovery();
    if (savedEmail) $('#loginEmail').value = savedEmail;
    showLogin();
  });
  async function requestRecovery(email, messageElement, button) {
    button.disabled = true;
    setMessage(messageElement, 'Sending a secure recovery email…');
    try {
      const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/admin/` });
      if (error) throw error;
      state.recoveryEmail = email;
      $('#recoveryEmail').value = email;
      $('#recoveryIntro').textContent = `Check ${email} for the recovery code or secure reset link.`;
      setRecoveryStep('otp');
      setMessage($('#recoveryOtpMessage'), 'Recovery email requested. Enter its code, or open the secure reset link.');
      startResendCooldown(60);
    } catch (error) {
      setMessage(messageElement, error.message || 'Could not send the recovery email. Check Supabase email settings.', true);
    } finally {
      if (button.id === 'resendOtpBtn') { if (!state.resendTimer) startResendCooldown(60); }
      else button.disabled = false;
    }
  }
  $('#recoveryRequestForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = $('#recoveryEmail').value.trim().toLowerCase();
    if (!email) return;
    state.recoveryEmail = email;
    await requestRecovery(email, $('#recoveryRequestMessage'), $('#sendOtpBtn'));
  });
  $('#resendOtpBtn').addEventListener('click', async () => {
    if (state.recoveryEmail) await requestRecovery(state.recoveryEmail, $('#recoveryOtpMessage'), $('#resendOtpBtn'));
  });
  $('#recoveryOtpForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = $('#verifyOtpBtn');
    const token = $('#recoveryOtp').value.trim();
    if (!/^\d{6,8}$/.test(token)) { setMessage($('#recoveryOtpMessage'), 'Enter the 6–8 digit code from your email.', true); return; }
    button.disabled = true;
    state.otpVerificationInProgress = true;
    setMessage($('#recoveryOtpMessage'), 'Verifying your email code…');
    try {
      const { data, error } = await client.auth.verifyOtp({ email: state.recoveryEmail, token, type: 'recovery' });
      if (error) throw error;
      const user = data.user || data.session?.user;
      if (!user) throw new Error('The email code did not return a user. Request a new code.');
      await verifyAdmin(user);
      showRecoveryPasswordStep('Email verified. Choose your new password.');
    } catch (error) {
      await client.auth.signOut();
      setMessage($('#recoveryOtpMessage'), error.message || 'The code could not be verified.', true);
    } finally { state.otpVerificationInProgress = false; button.disabled = false; }
  });
  function showRecoveryPasswordStep(message = '') {
    showRecovery();
    setRecoveryStep('password');
    if (message) setMessage($('#recoveryPasswordMessage'), message);
  }
  $('#recoveryPasswordForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = $('#saveNewPasswordBtn');
    const password = $('#recoveryNewPassword').value;
    const confirmPassword = $('#recoveryConfirmPassword').value;
    if (password.length < 8) { setMessage($('#recoveryPasswordMessage'), 'Use a password with at least 8 characters.', true); return; }
    if (password !== confirmPassword) { setMessage($('#recoveryPasswordMessage'), 'The passwords do not match.', true); return; }
    button.disabled = true;
    setMessage($('#recoveryPasswordMessage'), 'Updating your password…');
    try {
      const { data, error: sessionError } = await client.auth.getSession();
      if (sessionError) throw sessionError;
      const user = data.session?.user;
      if (!user) throw new Error('Your recovery session expired. Request a new recovery email.');
      await verifyAdmin(user);
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
      clearAdminIdleTimeout();
      await client.auth.signOut();
      state.user = null;
      $('#loginEmail').value = state.recoveryEmail || user.email || '';
      resetRecovery();
      showLogin('Password changed successfully. Sign in with your new password.', false);
    } catch (error) { setMessage($('#recoveryPasswordMessage'), error.message || 'Could not update the password.', true); }
    finally { button.disabled = false; }
  });
  if (client) client.auth.onAuthStateChange((event, session) => {
    if (event !== 'PASSWORD_RECOVERY' || !session?.user || state.otpVerificationInProgress || state.recoveryLinkInProgress) return;
    state.recoveryLinkInProgress = true;
    setTimeout(async () => {
      try {
        await verifyAdmin(session.user);
        state.recoveryEmail = session.user.email || '';
        $('#recoveryEmail').value = state.recoveryEmail;
        $('#recoveryIntro').textContent = 'Your secure recovery link has verified your email.';
        showRecoveryPasswordStep('Your email is verified. Choose a new password.');
      } catch (error) {
        await client.auth.signOut(); resetRecovery(); showLogin(error.message || 'This account is not authorised to reset the admin password.');
      } finally { state.recoveryLinkInProgress = false; }
    }, 0);
  });

  // Navigation.
  const viewTitles = { analytics: 'Website Analytics', report: 'Monthly Report', overview: 'Dashboard', prompts: 'All prompts', categories: 'Categories', seo: 'SEO Manager', media: 'Media library', homepage: 'Homepage builder', celebration: 'Celebration Themes', trending: 'Trending Cards Management', 'home-buttons': 'Homepage Buttons Management', sapua: 'Sapua Collection', 'sapua-howto': 'Sapua How to Use', creator: 'About the Creator', complaints: 'Complaints & suggestions' };
  function switchView(view) {
    const validViews = new Set(Object.keys(viewTitles));
    const activeView = validViews.has(view) ? (view === 'report' ? 'analytics' : view) : 'overview';
    state.view = activeView;
    if (view === 'report') state.analyticsTab = 'report';
    // Keep the Admin section in the URL so refresh/reopen returns to the same workspace.
    try {
      const nextUrl = new URL(window.location.href);
      if (nextUrl.searchParams.get('view') !== activeView) {
        nextUrl.searchParams.set('view', activeView);
        window.history.replaceState(window.history.state, '', nextUrl);
      }
    } catch (_) {}
    // The Categories panel ships with a static hidden attribute. CSS alone cannot
    // reveal it because the Admin stylesheet intentionally uses [hidden]!important.
    // Synchronise the HTML hidden state for every panel on every navigation change.
    $$('.view-panel').forEach((panel) => {
      const isActive = panel.dataset.panel === activeView;
      panel.hidden = !isActive;
      panel.classList.toggle('active', isActive);
      panel.setAttribute('aria-hidden', String(!isActive));
    });
    $$('.nav-item').forEach((button) => button.classList.toggle('active', button.dataset.view === activeView));
    $('#breadcrumbTitle').textContent = viewTitles[activeView] || 'Dashboard';
    $('#sidebar').classList.remove('open');
    if (activeView === 'prompts') renderPromptList();
    if (activeView === 'categories') {
      const host = $('#categoryGrid');
      if (host) host.innerHTML = '<div class="content-card loading-row">Loading categories…</div>';
      loadManagedCategories().then(() => {
        renderCategories();
        populateCategoryFilters();
        populatePromptCategorySelect();
      }).catch((error) => {
        console.error('Admin category manager load failed:', error);
        if (host) host.innerHTML = `<div class="content-card empty-state"><strong>Could not load categories.</strong><br>${escapeHtml(error.message || 'Unknown error')}<br><small>Check that the V66 category SQL migration has been run and that this signed-in account is an authorised admin.</small></div>`;
      });
    }
    if (activeView === 'seo') loadSitePageSeo();
    if (activeView === 'media') renderMedia();
    if (activeView === 'homepage') { loadHomeSections(); loadHomepageSettings(); loadContentPage($('#contentPageSlug').value || 'about'); }
    if (activeView === 'social-section') loadSocialSectionSettings();
    if (activeView === 'home-buttons') loadHomepageSettings();
    if (activeView === 'trending') loadTrendingManager();
    if (activeView === 'sapua') loadSapuaItems();
    if (activeView === 'sapua-howto') loadSapuaHowToSettings();
    if (activeView === 'creator') loadCreatorSettings();
    if (activeView === 'celebration') loadCelebrationSettings();
    if (activeView === 'complaints') loadComplaints();
    if (activeView === 'analytics') {
      switchAnalyticsTab(state.analyticsTab || 'overview');
    }
  }
  $$('.nav-item, [data-view]').forEach((button) => button.addEventListener('click', () => switchView(button.dataset.view)));
  $('#mobileMenuButton').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  $('#signOutBtn').addEventListener('click', async () => { clearAdminIdleTimeout(); await client.auth.signOut(); state.user = null; showLogin('You have signed out.', false); });

  function updateMetrics() {
    const prompts = state.prompts;
    $('#totalCount').textContent = prompts.length;
    $('#publishedCount').textContent = prompts.filter((p) => p.status === 'published').length;
    $('#draftCount').textContent = prompts.filter((p) => p.status === 'draft').length;
    $('#trendingCount').textContent = prompts.filter((p) => p.is_trending).length;
    $('#navPromptCount').textContent = prompts.length;
    const photo = prompts.filter((p) => p.type === 'Photo').length;
    const video = prompts.filter((p) => p.type === 'Video').length;
    const max = Math.max(prompts.length, 1);
    $('#typeBreakdown').innerHTML = `<div class="breakdown-line"><span>Photo</span><div class="bar-track"><div class="bar-fill" style="width:${photo / max * 100}%"></div></div><b>${photo}</b></div><div class="breakdown-line"><span>Video</span><div class="bar-track"><div class="bar-fill video" style="width:${video / max * 100}%"></div></div><b>${video}</b></div>`;
  }
  function renderSequencePreview() {
    const preview = [...state.prompts].sort(comparePromptDisplayOrder).slice(0, 6);
    $('#sequencePreview').innerHTML = preview.length ? preview.map((prompt, index) => `<div class="sequence-item"><span class="sequence-number">${index + 1}</span><span class="sequence-title"><strong>${escapeHtml(prompt.title)}</strong><small>${escapeHtml(prompt.category || 'General')}</small></span><span class="type-pill ${prompt.type === 'Video' ? 'video' : ''}">${escapeHtml(prompt.type)}</span><button class="sequence-edit" type="button" data-edit-prompt="${escapeHtml(prompt.id)}">Edit</button></div>`).join('') : '<div class="empty-state">No prompts available yet.</div>';
  }
  async function loadPrompts() {
    $('#sequencePreview').innerHTML = '<div class="loading-row">Loading your prompt sequence…</div>';
    $('#promptCards').innerHTML = '<div class="loading-row">Loading prompts…</div>';
    try {
      const { data, error } = await client.from('prompts').select('*').order('sort_order', { ascending: true }).order('id', { ascending: false });
      if (error) throw error;
      state.prompts = (data || []).sort(comparePromptDisplayOrder);
      updateMetrics(); renderSequencePreview(); populateCategoryFilters(); renderPromptList(); renderMedia();
      try { await loadManagedCategories(); renderCategories(); populateCategoryFilters(); populatePromptCategorySelect(); }
      catch (categoryError) { console.warn('Managed categories unavailable. Run the category migration if needed.', categoryError); }
      // Prompt data loads asynchronously after the Admin shell. Refresh any open
      // picker/manager so a fast click never shows an empty prompt-selection list.
      if ($('#homeButtonDialog')?.open && $('#homeButtonDestination')?.value === 'prompt') {
        populateHomeButtonPromptOptions($('#homeButtonPromptId')?.value || '');
      }
      if ($('#trendPromptPickerDialog')?.open) renderTrendingPromptChoices();
      if (state.view === 'trending') loadTrendingManager();
      if (state.view === 'homepage') loadHomeSections();
    } catch (error) {
      const message = escapeHtml(error.message || 'Unable to load prompts.');
      $('#sequencePreview').innerHTML = `<div class="empty-state">${message}</div>`;
      $('#promptCards').innerHTML = `<div class="empty-state">${message}</div>`;
      toast(`Could not load prompts: ${error.message}`, true);
    }
  }
  function filteredPrompts() {
    const search = $('#promptSearch').value.trim().toLowerCase();
    const type = $('#typeFilter').value, status = $('#statusFilter').value, category = $('#categoryFilter').value;
    return state.prompts.filter((prompt) => {
      if (type !== 'all' && prompt.type !== type) return false;
      if (status !== 'all' && prompt.status !== status) return false;
      if (category !== 'all' && prompt.category !== category) return false;
      if (!search) return true;
      return [prompt.id, prompt.title, prompt.category, prompt.type, prompt.prompt_en, prompt.content_text].join(' ').toLowerCase().includes(search);
    }).sort(comparePromptDisplayOrder);
  }
  function renderPagination(totalPages) {
    const nav = $('#adminPagination');
    if (totalPages <= 1) { nav.innerHTML = ''; return; }
    let html = `<button type="button" data-page="${state.page - 1}" ${state.page === 1 ? 'disabled' : ''}>‹</button>`;
    for (let page = 1; page <= totalPages; page += 1) html += `<button type="button" data-page="${page}" class="${page === state.page ? 'active' : ''}" ${page === state.page ? 'aria-current="page"' : ''}>${page}</button>`;
    html += `<button type="button" data-page="${state.page + 1}" ${state.page === totalPages ? 'disabled' : ''}>›</button>`;
    nav.innerHTML = html;
  }
  function renderPromptList() {
    const host = $('#promptCards');
    if (!host) return;
    const filtered = filteredPrompts();
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    state.page = Math.min(state.page, totalPages);
    const start = (state.page - 1) * PAGE_SIZE;
    const pageItems = filtered.slice(start, start + PAGE_SIZE);
    host.innerHTML = pageItems.length ? pageItems.map((prompt) => { const displayNumber = promptDisplayNumber(prompt); const scheduled = prompt.status === 'published' && isScheduledFuture(prompt.publish_at); const isPrivate = prompt.status === 'private'; return `
      <article class="admin-prompt-card">
        <a class="admin-prompt-thumb" href="../prompt.html?id=${encodeURIComponent(prompt.id)}" target="_blank" rel="noopener" aria-label="Preview ${escapeHtml(prompt.title)}">
          ${(prompt.thumbnail_url || prompt.image_url) ? `<img data-fpl-src="${escapeHtml(prompt.thumbnail_url || prompt.image_url)}" alt="${escapeHtml(prompt.title)}" loading="lazy" decoding="async">` : '<span class="thumb-placeholder" aria-hidden="true">✦</span>'}
        </a>
        <div class="admin-prompt-card-body"><div class="admin-prompt-card-top"><span class="prompt-no">#${displayNumber}</span><span class="type-pill ${prompt.type === 'Video' ? 'video' : ''}">${escapeHtml(prompt.type)}</span></div>
          <h3>${escapeHtml(prompt.title)}</h3><p>${escapeHtml(prompt.category || 'General')} · ${isPrivate ? 'Private' : (scheduled ? 'Scheduled' : escapeHtml(prompt.status))}</p>
          ${isPrivate ? `<span class="private-badge">🔒 Private · Hidden</span>` : ''}
          ${scheduled ? `<span class="scheduled-badge">Scheduled · ${escapeHtml(formatScheduleLabel(prompt.publish_at))}</span>` : ''}
          <div class="admin-prompt-actions"><button type="button" data-edit-prompt="${escapeHtml(prompt.id)}">Edit</button><button type="button" class="delete-btn" data-delete-prompt="${escapeHtml(prompt.id)}">Delete</button></div>
        </div>
      </article>`; }).join('') : '<div class="content-card empty-state">No prompts match these filters.</div>';
    const from = filtered.length ? start + 1 : 0, to = Math.min(start + PAGE_SIZE, filtered.length);
    $('#listSummary').textContent = `Showing ${from}–${to} of ${filtered.length} prompts · ordered by prompt number`;
    renderPagination(totalPages);
  }
  function populateCategoryFilters() {
    const categories = [...new Set((state.categories || []).filter((c) => c.is_published !== false).map((c) => c.name).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    const current = $('#categoryFilter').value;
    $('#categoryFilter').innerHTML = '<option value="all">All categories</option>' + categories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    if (categories.includes(current)) $('#categoryFilter').value = current;

  }

  function renderSitePageSeoForm() {
    const key = $('#seoPageKey')?.value || 'home';
    const definition = SEO_PAGE_DEFINITIONS[key] || SEO_PAGE_DEFINITIONS.home;
    const row = state.sitePageSeoRows.find(item => item.page_key === key) || {};
    $('#seoPagePathNote').textContent = `Page URL: ${row.page_path || definition.path}`;
    $('#pageSeoTitleEn').value = row.seo_title_en || '';
    $('#pageSeoTitleHi').value = row.seo_title_hi || '';
    $('#pageSeoDescriptionEn').value = row.seo_description_en || '';
    $('#pageSeoDescriptionHi').value = row.seo_description_hi || '';
    $('#pageSeoSearchPhrases').value = row.seo_search_phrases || '';
    setMessage($('#sitePageSeoMessage'), row.updated_at ? `Last saved: ${new Date(row.updated_at).toLocaleString()}` : 'No custom SEO settings saved for this page yet.');
  }
  async function loadSitePageSeo() {
    const message = $('#sitePageSeoMessage');
    setMessage(message, 'Loading page SEO settings…');
    try {
      const { data, error } = await client.from('site_page_seo').select('*').order('page_key');
      if (error) throw error;
      state.sitePageSeoRows = data || [];
      renderSitePageSeoForm();
    } catch (error) {
      setMessage(message, `SEO Manager database setup is incomplete: ${error.message || 'Could not load settings.'} Run supabase/seo-admin-manager-migration.sql in Supabase SQL Editor, then refresh Admin.`, true);
    }
  }
  $('#seoPageKey')?.addEventListener('change', renderSitePageSeoForm);
  $('#sitePageSeoForm')?.addEventListener('submit', async event => {
    event.preventDefault();
    const button = $('#saveSitePageSeoBtn');
    button.disabled = true;
    setMessage($('#sitePageSeoMessage'), 'Saving page SEO…');
    try {
      const key = $('#seoPageKey').value;
      const definition = SEO_PAGE_DEFINITIONS[key];
      if (!definition) throw new Error('Choose a valid website page.');
      const payload = {
        page_key: key,
        page_label: definition.label,
        page_path: definition.path,
        seo_title_en: $('#pageSeoTitleEn').value.trim(),
        seo_title_hi: $('#pageSeoTitleHi').value.trim(),
        seo_description_en: $('#pageSeoDescriptionEn').value.trim(),
        seo_description_hi: $('#pageSeoDescriptionHi').value.trim(),
        seo_search_phrases: $('#pageSeoSearchPhrases').value.trim(),
        updated_at: new Date().toISOString()
      };
      const { data, error } = await client.from('site_page_seo').upsert(payload, { onConflict: 'page_key' }).select('*').single();
      if (error) throw error;
      state.sitePageSeoRows = [...state.sitePageSeoRows.filter(item => item.page_key !== key), data];
      renderSitePageSeoForm();
      toast('Page SEO settings saved.');
    } catch (error) {
      setMessage($('#sitePageSeoMessage'), error.message || 'Could not save page SEO settings.', true);
    } finally { button.disabled = false; }
  });

  function populatePromptCategorySelect(selectedValue = '') {
    const select = $('#category');
    if (!select) return;
    const current = selectedValue || select.value || '';
    const managed = (state.categories || []).filter(item => item.is_published !== false);
    const names = [...new Set(managed.map(item => item.name).filter(Boolean))];
    select.innerHTML = '<option value="">Select a category</option>' + names.map(name => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('');
    if (names.includes(current)) select.value = current;
  }

  async function loadManagedCategories() {
    const [{ data: categories, error: categoryError }, { data: links, error: linkError }] = await Promise.all([
      client.from('prompt_categories').select('*').order('sort_order', { ascending: true }).order('name', { ascending: true }),
      client.from('prompt_category_items').select('category_id,prompt_id').order('sort_order', { ascending: true })
    ]);
    if (categoryError) throw categoryError;
    if (linkError) throw linkError;
    state.categories = categories || [];
    state.categoryAssignments = {};
    (links || []).forEach((link) => {
      const key = String(link.category_id);
      (state.categoryAssignments[key] ||= []).push(String(link.prompt_id));
    });
  }
  function renderCategories() {
    const host = $('#categoryGrid');
    if (!state.categories.length) {
      host.innerHTML = '<div class="content-card empty-state">No managed categories found. Run the Phase 1 category migration in Supabase, then refresh.</div>';
      return;
    }
    host.innerHTML = state.categories.map((category) => {
      const count = (state.categoryAssignments[String(category.id)] || []).length;
      return `<article class="category-manager-card"><div class="category-manager-top"><div><strong>${escapeHtml(category.name)}</strong><small>${escapeHtml(category.name_hi || '')} · ${count} assigned prompt cards · ${category.is_published ? 'Published' : 'Hidden'}</small></div><span class="category-count">${count}</span></div><div class="category-manager-actions"><button type="button" data-edit-category="${category.id}">Edit / Select cards</button><button type="button" class="danger" data-delete-category="${category.id}">Delete</button></div></article>`;
    }).join('');
  }
  function renderCategoryPromptChoices(selectedIds = []) {
    const search = ($('#categoryPromptSearch')?.value || '').trim().toLowerCase();
    const prompts = state.prompts.filter((prompt) => {
      const haystack = `${prompt.title || ''} ${prompt.category || ''} ${prompt.type || ''}`.toLowerCase();
      return !search || haystack.includes(search);
    });
    $('#categoryPromptChoices').innerHTML = prompts.length ? prompts.map((prompt) => `
      <label class="category-prompt-choice">
        <input type="checkbox" name="categoryPromptIds" value="${escapeHtml(prompt.id)}" ${selectedIds.includes(String(prompt.id)) ? 'checked' : ''}>
        ${prompt.image_url ? `<img data-fpl-src="${escapeHtml(prompt.image_url)}" alt="" loading="lazy" decoding="async">` : '<span class="thumb-placeholder">✦</span>'}
        <span><strong>${escapeHtml(prompt.title)}</strong><small>#${escapeHtml(prompt.id)} · ${escapeHtml(prompt.category || 'General')} · ${escapeHtml(prompt.type)}</small></span>
      </label>`).join('') : '<div class="category-manager-empty">No matching prompts.</div>';
  }
  function renderSelectedCategoryCards(selectedIds = []) {
    const ids = selectedIds.map(String);
    const selected = state.prompts.filter((prompt) => ids.includes(String(prompt.id)));
    $('#categorySelectedSummary').textContent = `${selected.length} ${selected.length === 1 ? 'card' : 'cards'} selected`;
    $('#categorySelectedCards').innerHTML = selected.length ? selected.map((prompt) => `
      <div class="category-selected-chip">
        ${prompt.image_url ? `<img data-fpl-src="${escapeHtml(prompt.image_url)}" alt="" loading="lazy" decoding="async">` : '<span class="category-selected-placeholder">▧</span>'}
        <span><strong>${escapeHtml(prompt.title)}</strong><small>#${escapeHtml(prompt.id)} · ${escapeHtml(prompt.category || 'General')}</small></span>
        <button type="button" data-remove-category-prompt="${escapeHtml(prompt.id)}" aria-label="Remove ${escapeHtml(prompt.title)}">×</button>
      </div>`).join('') : '<span class="category-selection-empty">No cards selected yet.</span>';
  }
  function openCategoryEditor(category = null) {
    $('#categoryEditorForm').reset();
    $('#categoryRecordId').value = category?.id || '';
    $('#categoryEditorTitle').textContent = category ? `Edit category: ${category.name}` : 'Add category';
    $('#categoryName').value = category?.name || '';
    $('#categorySeoTitleEn').value = category?.seo_title_en || '';
    $('#categorySeoTitleHi').value = category?.seo_title_hi || '';
    $('#categorySeoDescriptionEn').value = category?.seo_description_en || '';
    $('#categorySeoDescriptionHi').value = category?.seo_description_hi || '';
    $('#categorySeoSearchPhrases').value = category?.seo_search_phrases || '';
    $('#categoryPublished').checked = category ? !!category.is_published : true;
    $('#categoryPromptSearch').value = '';
    const selected = state.categoryAssignments[String(category?.id || '')] || [];
    renderCategoryPromptChoices(selected);
    renderSelectedCategoryCards(selected);
    $('#categoryCardPicker').hidden = true;
    $('#toggleCategoryCardPicker').textContent = '＋ Select cards';
    setMessage($('#categoryEditorMessage'));
    $('#categoryEditorDialog').showModal();
  }
  async function saveManagedCategory(event) {
    event.preventDefault();
    const button = $('#saveCategoryBtn');
    button.disabled = true;
    setMessage($('#categoryEditorMessage'), 'Saving category…');
    try {
      const id = $('#categoryRecordId').value;
      const payload = {
        name: $('#categoryName').value.trim(),
        name_hi: '',
        seo_title_en: $('#categorySeoTitleEn').value.trim(),
        seo_title_hi: $('#categorySeoTitleHi').value.trim(),
        seo_description_en: $('#categorySeoDescriptionEn').value.trim(),
        seo_description_hi: $('#categorySeoDescriptionHi').value.trim(),
        seo_search_phrases: $('#categorySeoSearchPhrases').value.trim(),
        is_published: $('#categoryPublished').checked
      };
      if (!payload.name) throw new Error('Enter a category name.');
      let categoryId = id;
      if (id) {
        const { error } = await client.from('prompt_categories').update({...payload, updated_at:new Date().toISOString()}).eq('id', id);
        if (error) throw error;
      } else {
        const { data, error } = await client.from('prompt_categories').insert(payload).select('id').single();
        if (error) throw error;
        categoryId = data.id;
      }
      const selectedIds = $$('#categoryPromptChoices input[name="categoryPromptIds"]:checked').map((input) => Number(input.value));
      const { error: deleteError } = await client.from('prompt_category_items').delete().eq('category_id', categoryId);
      if (deleteError) throw deleteError;
      if (selectedIds.length) {
        const rows = selectedIds.map((promptId, index) => ({category_id:Number(categoryId), prompt_id:promptId, sort_order:index}));
        const { error: insertError } = await client.from('prompt_category_items').insert(rows);
        if (insertError) throw insertError;
      }
      await loadManagedCategories();
      renderCategories();
      populateCategoryFilters(); populatePromptCategorySelect($('#category').value);
      $('#categoryEditorDialog').close();
      toast('Category saved successfully.');
    } catch (error) {
      setMessage($('#categoryEditorMessage'), error.message || 'Could not save category.', true);
    } finally { button.disabled = false; }
  }
  async function deleteManagedCategory(id) {
    const category = state.categories.find((item) => String(item.id) === String(id));
    if (!category || !confirm(`Delete category "${category.name}"? Prompts themselves will not be deleted.`)) return;
    try {
      const { error } = await client.from('prompt_categories').delete().eq('id', id);
      if (error) throw error;
      await loadManagedCategories();
      renderCategories();
      toast('Category deleted. Its prompts remain safe.');
    } catch (error) { toast(error.message || 'Could not delete category.', true); }
  }
  $('#addCategoryBtn')?.addEventListener('click', () => openCategoryEditor());
  $('#closeCategoryEditorBtn')?.addEventListener('click', () => $('#categoryEditorDialog').close());
  $('#cancelCategoryEditorBtn')?.addEventListener('click', () => $('#categoryEditorDialog').close());
  $('#categoryEditorForm')?.addEventListener('submit', saveManagedCategory);
  $('#toggleCategoryCardPicker')?.addEventListener('click', () => {
    const picker = $('#categoryCardPicker');
    picker.hidden = !picker.hidden;
    $('#toggleCategoryCardPicker').textContent = picker.hidden ? '＋ Select cards' : '− Close card picker';
    if (!picker.hidden) $('#categoryPromptSearch').focus();
  });
  $('#categoryPromptSearch')?.addEventListener('input', () => {
    const selected = $$('#categoryPromptChoices input[name="categoryPromptIds"]:checked').map((input) => String(input.value));
    renderCategoryPromptChoices(selected);
  });
  $('#categoryPromptChoices')?.addEventListener('change', () => {
    const selected = $$('#categoryPromptChoices input[name="categoryPromptIds"]:checked').map((input) => String(input.value));
    renderSelectedCategoryCards(selected);
  });
  $('#categorySelectedCards')?.addEventListener('click', (event) => {
    const remove = event.target.closest('[data-remove-category-prompt]');
    if (!remove) return;
    const id = String(remove.dataset.removeCategoryPrompt);
    const selected = $$('#categoryPromptChoices input[name="categoryPromptIds"]:checked')
      .map((input) => String(input.value)).filter((value) => value !== id);
    renderCategoryPromptChoices(selected);
    renderSelectedCategoryCards(selected);
  });
  $('#categoryGrid')?.addEventListener('click', (event) => {
    const edit = event.target.closest('[data-edit-category]');
    const del = event.target.closest('[data-delete-category]');
    if (edit) openCategoryEditor(state.categories.find((item) => String(item.id) === edit.dataset.editCategory));
    if (del) deleteManagedCategory(del.dataset.deleteCategory);
  });
  function renderMedia() {
    const images = state.prompts.filter((p) => p.image_url);
    $('#mediaCount').textContent = `${images.length} ${images.length === 1 ? 'image' : 'images'}`;
    $('#mediaGrid').innerHTML = images.length ? images.map((p) => `<article class="media-card"><div class="media-thumb media-landscape-thumb"><img data-fpl-src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.title)}" loading="lazy" decoding="async"></div><div class="media-info"><strong>${escapeHtml(p.title)}</strong><small>Prompt #${escapeHtml(p.id)} · ${escapeHtml(p.type)}</small><div class="media-actions"><button class="media-download" type="button" data-download-media="${escapeHtml(p.image_url)}" data-download-name="${escapeHtml(p.title)}">Download image ↓</button><button class="media-open" type="button" data-edit-prompt="${escapeHtml(p.id)}">Edit image ↗</button></div></div></article>`).join('') : '<div class="content-card empty-state">No sample images have been uploaded yet.</div>';
  }
  $('#mediaGrid').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-download-media]');
    if (!button) return;
    const url = button.dataset.downloadMedia;
    const name = (button.dataset.downloadName || 'prompt-image').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'prompt-image';
    const originalText = button.textContent;
    button.disabled = true; button.textContent = 'Preparing…';
    try {
      const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
      if (!response.ok) throw new Error(`Image download failed (${response.status}).`);
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a'); anchor.href = objectUrl;
      const ext = (blob.type.split('/')[1] || 'webp').replace('jpeg', 'jpg');
      anchor.download = `${name}.${ext}`; document.body.appendChild(anchor); anchor.click(); anchor.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      toast('Image downloaded.');
    } catch (error) {
      window.open(url, '_blank', 'noopener,noreferrer');
      toast('Opened image in a new tab. Use Save image as to download.', true);
    } finally { button.disabled = false; button.textContent = originalText; }
  });
  $('#promptSearch').addEventListener('input', () => { state.page = 1; renderPromptList(); });
  ['#typeFilter', '#statusFilter', '#categoryFilter'].forEach((selector) => $(selector).addEventListener('change', () => { state.page = 1; renderPromptList(); }));
  $('#adminPagination').addEventListener('click', (event) => {
    const button = event.target.closest('[data-page]');
    if (!button || button.disabled) return;
    const page = Number(button.dataset.page);
    if (!Number.isInteger(page) || page < 1) return;
    state.page = page; renderPromptList();
  });
  $$('[data-metric-filter]').forEach((button) => button.addEventListener('click', () => {
    switchView('prompts');
    $('#promptSearch').value = ''; $('#typeFilter').value = 'all'; $('#categoryFilter').value = 'all';
    $('#statusFilter').value = button.dataset.metricFilter === 'published' || button.dataset.metricFilter === 'draft' ? button.dataset.metricFilter : 'all';
    state.page = 1;
    if (button.dataset.metricFilter === 'trending') {
      const results = filteredPrompts().filter((p) => p.is_trending);
      $('#promptCards').innerHTML = results.map(renderPromptCardCompact).join('') || '<div class="empty-state">No trending prompts.</div>';
      $('#listSummary').textContent = `${results.length} trending prompts`;
      $('#adminPagination').innerHTML = '';
    } else renderPromptList();
  }));
  function renderPromptCardCompact(prompt) {
    const displayNumber = promptDisplayNumber(prompt);
    return `<article class="admin-prompt-card"><a class="admin-prompt-thumb" href="../prompt.html?id=${encodeURIComponent(prompt.id)}" target="_blank">${(prompt.thumbnail_url || prompt.image_url) ? `<img data-fpl-src="${escapeHtml(prompt.thumbnail_url || prompt.image_url)}" alt="${escapeHtml(prompt.title)}" loading="lazy" decoding="async">` : '<span class="thumb-placeholder">✦</span>'}</a><div class="admin-prompt-card-body"><div class="admin-prompt-card-top"><span class="prompt-no">#${displayNumber}</span><span class="type-pill">${escapeHtml(prompt.type)}</span></div><h3>${escapeHtml(prompt.title)}</h3><p>${escapeHtml(prompt.category)}</p><div class="admin-prompt-actions"><button data-edit-prompt="${escapeHtml(prompt.id)}">Edit</button><button class="delete-btn" data-delete-prompt="${escapeHtml(prompt.id)}">Delete</button></div></div></article>`;
  }

  // Upload images to the public prompt-images bucket. Only admin users can write there (RLS).
  async function uploadPublicImage(file) {
    if (!file) return '';
    if (file.size > 5 * 1024 * 1024) throw new Error('Each image must be 5 MB or smaller.');
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
    if (!allowed.includes(file.type)) throw new Error('Use a JPG, PNG, WebP or AVIF image.');
    const extension = (file.name.split('.').pop() || 'webp').toLowerCase().replace(/[^a-z0-9]/g, '') || 'webp';
    const token = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const path = `${Date.now()}-${token}.${extension}`;
    const { error } = await client.storage.from('prompt-images').upload(path, file, { upsert: false, contentType: file.type, cacheControl: '31536000' });
    if (error) {
      const message = error.message || 'Unknown Storage upload error';
      if (/row.level security|permission denied|not authorized/i.test(message)) {
        throw new Error(`Sample image upload was blocked by Supabase Storage permissions. Run the new supabase/admin-save-rls-repair.sql migration, then confirm this signed-in account has a row in public.admin_users. Original error: ${message}`);
      }
      throw new Error(`Sample image upload failed: ${message}`);
    }
    return client.storage.from('prompt-images').getPublicUrl(path).data.publicUrl;
  }

  // -------- Prompt editor: ordered prompt and about content blocks. --------
  function normaliseDetailImageWidth(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return 80;
    return Math.min(100, Math.max(50, Math.round(number / 5) * 5));
  }
  function updateDetailImageWidthControl(value = $('#detailImageWidth').value) {
    const width = normaliseDetailImageWidth(value);
    $('#detailImageWidth').value = String(width);
    $('#detailImageWidthValue').textContent = `${width}%`;
  }
  function resetEditorForm() {
    $('#promptForm').reset();
    updateDetailImageWidthControl(80);
    $('#howToUse').value = DEFAULT_HOW_TO_USE;
    $('#showHowToUse').checked = true;
    if ($('#publishAt')) $('#publishAt').value = '';
    updateScheduleHint('#publishAt', '#publishAtHint', $('#status')?.value === 'published');
    $('#promptForm').dataset.dirty = 'false';
    $('#promptId').value = '';
    state.imageUrl = '';
    state.thumbnailUrl = '';
    state.variantImageUrls = { portrait: '', instagram: '' };
    state.legacyPromptVariants = [];
    state.contentBlockCount = 0;
    state.editingPrompt = null;
    state.promptAutoDraftId = null;
    state.selectedRelatedPromptIds = [];
    renderSelectedRelatedPromptCards();
    $('#contentBlockList').innerHTML = '';
    $('#sectionChooser').hidden = true;
    $('#imageFile').value = '';
    $('#thumbnailFile').value = '';
    $('#thumbnailAboutText').value = '';
    $('#portraitImageFile').value = ''; $('#instagramImageFile').value = '';
    $('#portraitAspectRatio').value = '9:16'; $('#instagramAspectRatio').value = '4:5';
    $('#portraitDuration').value = ''; $('#instagramDuration').value = '';
    $('#portraitPromptText').value = ''; $('#instagramPromptText').value = '';
    $('#portraitAboutText').value = '';
    $('#instagramAboutText').value = '';
    showCurrentImage(''); showCurrentThumbnail(''); showVariantImage('portrait', ''); showVariantImage('instagram', '');
    setMessage($('#saveMessage'));
    setAutosaveStatus('#promptAutosaveStatus', '', '');
    refreshContentBlockNumbers();
  }
  function findPromptFormatVariant(variants, key) {
    const terms = key === 'portrait' ? ['portrait', 'story'] : ['instagram', 'insta'];
    return (Array.isArray(variants) ? variants : []).find((variant) => {
      const marker = `${variant?.format_key || ''} ${variant?.name || ''} ${variant?.layout || ''}`.toLowerCase();
      return terms.some((term) => marker.includes(term));
    }) || null;
  }
  function showVariantImage(key, url) {
    const line = $(`#${key}CurrentImage`);
    if (!line) return;
    line.innerHTML = url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener">Current sample image · Open preview ↗</a>` : 'No image selected.';
  }
  function selectedPromptPreviewHtml(prompt) {
    const imageUrl = prompt?.thumbnail_url || prompt?.image_url || '';
    return `<article class="selected-prompt-chip">
      <div class="selected-prompt-chip-image">${imageUrl ? `<img data-fpl-src="${escapeHtml(imageUrl)}" alt="" loading="lazy" decoding="async">` : '<span>✦</span>'}</div>
      <div class="selected-prompt-chip-copy"><strong>${escapeHtml(prompt?.title || 'Prompt')}</strong><small>${escapeHtml(prompt?.type || 'Photo')}</small></div>
    </article>`;
  }
  function renderSelectedRelatedPromptCards() {
    const host = $('#selectedRelatedPromptCards');
    if (!host) return;
    const selected = state.selectedRelatedPromptIds
      .map(id => state.prompts.find(prompt => String(prompt.id) === String(id)))
      .filter(Boolean);
    $('#relatedPromptSelectionCount').textContent = selected.length
      ? `${selected.length} related ${selected.length === 1 ? 'card' : 'cards'} selected`
      : 'No related cards selected';
    host.innerHTML = selected.length
      ? selected.map(selectedPromptPreviewHtml).join('')
      : '<span class="category-selection-empty">Automatic related prompts will be shown until you select cards.</span>';
  }
  function renderRelatedPromptChoices() {
    const host = $('#relatedPromptChoices');
    if (!host) return;
    const search = ($('#relatedPromptSearch').value || '').trim().toLowerCase();
    const type = $('#relatedPromptTypeFilter').value || 'all';
    const currentId = String(state.editingPrompt?.id || '');
    const candidates = state.prompts
      .filter(prompt => String(prompt.id) !== currentId && prompt.status === 'published')
      .filter(prompt => type === 'all' || prompt.type === type)
      .filter(prompt => !search || String(prompt.title || '').toLowerCase().includes(search));
    host.innerHTML = candidates.length ? candidates.map(prompt => {
      const id = String(prompt.id);
      const imageUrl = prompt.thumbnail_url || prompt.image_url || '';
      const checked = state.relatedPromptDraftIds.includes(id);
      return `<label class="prompt-picker-card ${checked ? 'is-selected' : ''}">
        <input type="checkbox" data-related-prompt-choice="${escapeHtml(id)}" ${checked ? 'checked' : ''}>
        <span class="prompt-picker-card-image">${imageUrl ? `<img data-fpl-src="${escapeHtml(imageUrl)}" alt="" loading="lazy" decoding="async">` : '<span>✦</span>'}</span>
        <span class="prompt-picker-card-copy"><strong>${escapeHtml(prompt.title || 'Untitled prompt')}</strong><small>${escapeHtml(prompt.type || 'Photo')} · #${escapeHtml(prompt.id)}</small></span>
      </label>`;
    }).join('') : '<div class="empty-state">No matching published prompts found.</div>';
    $('#relatedPromptPickerCount').textContent = `${state.relatedPromptDraftIds.length} selected`;
  }
  function openRelatedPromptPicker() {
    state.relatedPromptDraftIds = [...state.selectedRelatedPromptIds];
    $('#relatedPromptSearch').value = '';
    $('#relatedPromptTypeFilter').value = 'all';
    renderRelatedPromptChoices();
    $('#relatedPromptPickerDialog').showModal();
  }
  $('#chooseRelatedPromptsBtn').addEventListener('click', openRelatedPromptPicker);
  $('#closeRelatedPromptPickerBtn').addEventListener('click', () => $('#relatedPromptPickerDialog').close());
  $('#cancelRelatedPromptPickerBtn').addEventListener('click', () => $('#relatedPromptPickerDialog').close());
  $('#relatedPromptSearch').addEventListener('input', renderRelatedPromptChoices);
  $('#relatedPromptTypeFilter').addEventListener('change', renderRelatedPromptChoices);
  $('#relatedPromptChoices').addEventListener('change', event => {
    const checkbox = event.target.closest('[data-related-prompt-choice]');
    if (!checkbox) return;
    const id = checkbox.dataset.relatedPromptChoice;
    const next = new Set(state.relatedPromptDraftIds);
    if (checkbox.checked) next.add(id); else next.delete(id);
    state.relatedPromptDraftIds = [...next];
    renderRelatedPromptChoices();
  });
  $('#applyRelatedPromptPickerBtn').addEventListener('click', () => {
    state.selectedRelatedPromptIds = [...state.relatedPromptDraftIds];
    renderSelectedRelatedPromptCards();
    $('#relatedPromptPickerDialog').close();
  });

  function setAutosaveStatus(selector, text, kind = '') {
    const el = $(selector);
    if (!el) return;
    if (!text) { el.textContent = ''; el.className = 'autosave-status'; el.hidden = true; return; }
    el.textContent = text;
    el.className = `autosave-status${kind ? ` is-${kind}` : ''}`;
    el.hidden = false;
  }
  function formatAutosaveTime() {
    try { return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
    catch { return 'now'; }
  }
  const PROMPT_DRAFT_BACKUP_KEY = 'fpl_admin_prompt_new_draft_v1';
  const SAPUA_DRAFT_BACKUP_KEY = 'fpl_admin_sapua_new_draft_v1';
  let promptAutoTimer = null;
  let promptBackupTimer = null;
  let promptAutoSaving = false;
  let promptAutoPending = false;
  let promptAutoActive = false;
  let sapuaAutoTimer = null;
  let sapuaBackupTimer = null;
  let sapuaAutoSaving = false;
  let sapuaAutoPending = false;
  let sapuaAutoActive = false;
  let sapuaAutoDraftSortOrder = null;

  function canAutoSavePrompt() {
    return !$('#editorModal').hidden && promptAutoActive;
  }
  function hasMeaningfulPromptDraft() {
    const title = ($('#title')?.value || '').trim();
    const promptEn = ($('#promptEn')?.value || '').trim();
    const about = ($('#aboutText')?.value || '').trim();
    const hasBlock = $$('.content-block-editor', $('#contentBlockList')).some((w) => {
      if (w.dataset.blockType === 'prompt') return ($('.block-title', w)?.value || '').trim() || ($('.block-prompt-text', w)?.value || '').trim();
      return ($('.about-heading', w)?.value || '').trim() || ($('.about-information', w)?.value || '').trim();
    });
    return title.length >= 1 || promptEn.length >= 1 || about.length >= 1 || hasBlock;
  }
  function collectPromptContentBlocksSnapshot() {
    const blocks = [];
    for (const wrap of $$('.content-block-editor', $('#contentBlockList'))) {
      if (wrap.dataset.blockType === 'prompt') {
        const title = ($('.block-title', wrap)?.value || '').trim();
        const prompt_text = ($('.block-prompt-text', wrap)?.value || '').trim();
        if (!title && !prompt_text) continue;
        blocks.push({
          type: 'prompt',
          title,
          prompt_type: $('.block-prompt-type', wrap)?.value || 'Photo',
          layout: $('.block-layout:checked', wrap)?.value || 'landscape',
          category: ($('.block-category', wrap)?.value || '').trim() || 'General',
          about_text: ($('.block-about', wrap)?.value || '').trim(),
          prompt_text,
          aspect_ratio: ($('.block-aspect-ratio', wrap)?.value || '').trim(),
          duration: ($('.block-duration', wrap)?.value || '').trim(),
          image_url: ($('.block-image-url', wrap)?.value || '').trim()
        });
      } else {
        const heading = ($('.about-heading', wrap)?.value || '').trim();
        const content = ($('.about-information', wrap)?.value || '').trim();
        const url = ($('.about-url', wrap)?.value || '').trim();
        const image_url = ($('.about-image-url', wrap)?.value || '').trim();
        if (!heading && !content) continue;
        blocks.push({ type: 'about', heading, content, url: /^https?:\/\//i.test(url) ? url : '', image_url });
      }
    }
    return blocks;
  }
  function collectPromptVariantsSnapshot() {
    const variants = [];
    [
      { key: 'portrait', name: 'Portrait / Story', layout: 'portrait', ratio: '#portraitAspectRatio', duration: '#portraitDuration', about: '#portraitAboutText', prompt: '#portraitPromptText' },
      { key: 'instagram', name: 'Instagram Post', layout: 'instagram', ratio: '#instagramAspectRatio', duration: '#instagramDuration', about: '#instagramAboutText', prompt: '#instagramPromptText' }
    ].forEach((def) => {
      const prompt_text = ($(def.prompt)?.value || '').trim();
      const image_url = state.variantImageUrls[def.key] || '';
      if (prompt_text || image_url) {
        variants.push({
          format_key: def.key,
          name: def.name,
          layout: def.layout,
          aspect_ratio: ($(def.ratio)?.value || '').trim() || (def.key === 'portrait' ? '9:16' : '4:5'),
          duration: ($(def.duration)?.value || '').trim(),
          about_text: ($(def.about)?.value || '').trim(),
          prompt_text,
          image_url
        });
      }
    });
    return [...variants, ...(state.legacyPromptVariants || [])];
  }
  function buildPromptDraftPayload() {
    const promptText = ($('#promptEn')?.value || '').trim();
    const titleRaw = ($('#title')?.value || '').trim();
    return {
      title: titleRaw || 'Untitled Draft',
      title_hi: $('#titleHi')?.value.trim() || '',
      type: $('#type')?.value || 'Photo',
      category: ($('#category')?.value || '').trim() || 'General',
      seo_title_en: ($('#promptSeoTitleEn')?.value || '').trim(),
      seo_title_hi: ($('#promptSeoTitleHi')?.value || '').trim(),
      seo_description_en: ($('#promptSeoDescriptionEn')?.value || '').trim(),
      seo_description_hi: ($('#promptSeoDescriptionHi')?.value || '').trim(),
      seo_search_phrases: ($('#promptSeoSearchPhrases')?.value || '').trim(),
      seo_article: typeof collectPromptGuideForm === 'function' ? collectPromptGuideForm() : null,
      prompt_en: promptText,
      prompt_hi: $('#promptHi')?.value.trim() || '',
      content_text: promptText,
      about_text: ($('#aboutText')?.value || '').trim(),
      thumbnail_about_text: ($('#thumbnailAboutText')?.value || '').trim(),
      how_to_use: ($('#howToUse')?.value || '').trim() || DEFAULT_HOW_TO_USE,
      show_how_to_use: $('#showHowToUse') ? $('#showHowToUse').checked : true,
      prompt_variants: collectPromptVariantsSnapshot(),
      related_prompts: [],
      related_prompt_ids: [...state.selectedRelatedPromptIds].map(Number).filter(Number.isFinite),
      extra_sections: [],
      content_blocks: collectPromptContentBlocksSnapshot(),
      aspect_ratio: ($('#aspectRatio')?.value || '').trim(),
      duration: ($('#duration')?.value || '').trim(),
      image_url: state.imageUrl || '',
      thumbnail_url: state.thumbnailUrl || state.imageUrl || '',
      detail_image_width: normaliseDetailImageWidth($('#detailImageWidth')?.value),
      sort_order: Number(state.editingPrompt?.sort_order ?? 0),
      is_trending: $('#isTrending') ? $('#isTrending').checked : false,
      status: ($('#status')?.value === 'private' || state.editingPrompt?.status === 'private') ? 'private' : 'draft',
      publish_at: fromLocalDateTimeInput($('#publishAt')?.value),
      updated_at: new Date().toISOString()
    };
  }
  function writePromptLocalBackup() {
    if (!canAutoSavePrompt() || !hasMeaningfulPromptDraft()) return;
    try {
      const payload = buildPromptDraftPayload();
      localStorage.setItem(PROMPT_DRAFT_BACKUP_KEY, JSON.stringify({ id: state.promptAutoDraftId || null, payload, savedAt: Date.now() }));
    } catch (_) {}
  }
  function clearPromptLocalBackup() {
    try { localStorage.removeItem(PROMPT_DRAFT_BACKUP_KEY); } catch (_) {}
  }
  async function savePromptDraftNow(force = false) {
    if (!canAutoSavePrompt()) return;
    if (!force && !hasMeaningfulPromptDraft()) return;
    if (!hasMeaningfulPromptDraft()) return;
    if (promptAutoSaving) { promptAutoPending = true; return; }
    promptAutoSaving = true;
    setAutosaveStatus('#promptAutosaveStatus', 'Auto-saving draft…', 'saving');
    try {
      const payload = buildPromptDraftPayload();
      const existingId = state.promptAutoDraftId || ($('#promptId').value ? Number($('#promptId').value) : null);
      const result = existingId
        ? await client.from('prompts').update(payload).eq('id', existingId).select('id').single()
        : await client.from('prompts').insert(payload).select('id').single();
      if (result.error) throw result.error;
      const savedId = Number(result.data?.id || existingId);
      if (savedId) {
        state.promptAutoDraftId = savedId;
        $('#promptId').value = String(savedId);
        state.editingPrompt = { ...(state.editingPrompt || {}), ...payload, id: savedId };
        $('#editorSequence').textContent = payload.status === 'private' ? `· PRIVATE #${savedId}` : `· AUTO-DRAFT #${savedId}`;
        const selectedCategory = state.categories.find(item => item.name === payload.category);
        if (selectedCategory) {
          client.from('prompt_category_items')
            .upsert({ category_id: Number(selectedCategory.id), prompt_id: savedId, sort_order: 0 }, { onConflict: 'category_id,prompt_id' })
            .then(() => {}, () => {});
        }
      }
      clearPromptLocalBackup();
      $('#promptForm').dataset.dirty = 'false';
      setAutosaveStatus('#promptAutosaveStatus', `✓ Auto-saved as ${payload.status === 'private' ? 'Private' : 'Draft'} · ${formatAutosaveTime()}`, 'saved');
    } catch (err) {
      writePromptLocalBackup();
      console.warn('Prompt auto-draft save paused:', err);
      setAutosaveStatus('#promptAutosaveStatus', 'Draft backed up on this device', 'error');
    } finally {
      promptAutoSaving = false;
      if (promptAutoPending) {
        promptAutoPending = false;
        savePromptDraftNow(false);
      }
    }
  }
  function schedulePromptAutosave() {
    if (!canAutoSavePrompt()) return;
    clearTimeout(promptBackupTimer);
    clearTimeout(promptAutoTimer);
    promptBackupTimer = setTimeout(writePromptLocalBackup, 100);
    if (!hasMeaningfulPromptDraft()) return;
    promptAutoTimer = setTimeout(() => { savePromptDraftNow(false); }, 700);
  }
  function restorePromptBackupIfAny() {
    try {
      const raw = localStorage.getItem(PROMPT_DRAFT_BACKUP_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const p = parsed?.payload;
      if (!p || (!p.title && !p.prompt_en && !p.about_text)) { clearPromptLocalBackup(); return; }
      if (!window.confirm(`Recover your unsaved prompt draft (“${p.title || 'Untitled Draft'}”)?`)) {
        clearPromptLocalBackup();
        return;
      }
      if (parsed.id) { state.promptAutoDraftId = Number(parsed.id); $('#promptId').value = String(parsed.id); }
      $('#title').value = p.title === 'Untitled Draft' ? '' : (p.title || '');
      if ($('#titleHi')) $('#titleHi').value = p.title_hi || '';
      $('#type').value = p.type || 'Photo';
      if (p.category) $('#category').value = p.category;
      $('#promptSeoTitleEn').value = p.seo_title_en || '';
      $('#promptSeoTitleHi').value = p.seo_title_hi || '';
      $('#promptSeoDescriptionEn').value = p.seo_description_en || '';
      $('#promptSeoDescriptionHi').value = p.seo_description_hi || '';
      $('#promptSeoSearchPhrases').value = p.seo_search_phrases || '';
      if (p.seo_article) fillPromptGuideForm(p.seo_article);
      $('#promptEn').value = p.prompt_en || '';
      if ($('#promptHi')) $('#promptHi').value = p.prompt_hi || '';
      $('#aboutText').value = p.about_text || '';
      $('#thumbnailAboutText').value = p.thumbnail_about_text || '';
      $('#howToUse').value = p.how_to_use || DEFAULT_HOW_TO_USE;
      $('#showHowToUse').checked = p.show_how_to_use !== false;
      $('#aspectRatio').value = p.aspect_ratio || '16:9';
      $('#duration').value = p.duration || '';
      $('#isTrending').checked = !!p.is_trending;
      if ($('#publishAt')) $('#publishAt').value = toLocalDateTimeInput(p.publish_at);
      if (p.image_url) { state.imageUrl = p.image_url; showCurrentImage(p.image_url); }
      if (p.thumbnail_url) { state.thumbnailUrl = p.thumbnail_url; showCurrentThumbnail(p.thumbnail_url); }
      state.selectedRelatedPromptIds = Array.isArray(p.related_prompt_ids) ? p.related_prompt_ids.map(String) : [];
      renderSelectedRelatedPromptCards();
      (Array.isArray(p.content_blocks) ? p.content_blocks : []).forEach((block) => addContentBlock(block.type === 'about' ? 'about' : 'prompt', block));
      setAutosaveStatus('#promptAutosaveStatus', 'Restored unsaved draft', 'saving');
      schedulePromptAutosave();
    } catch (_) { clearPromptLocalBackup(); }
  }

  function canAutoSaveSapua() {
    const dlg = $('#sapuaEditorDialog');
    return Boolean(dlg && dlg.open && sapuaAutoActive);
  }
  function collectSapuaSectionsSnapshot() {
    const sections = [];
    $$('.sapua-content-section-editor', $('#sapuaContentSectionsList')).forEach((row) => {
      const heading = ($('.sapua-section-heading', row)?.value || '').trim();
      const description = ($('.sapua-section-description', row)?.value || '').trim();
      const link_title = ($('.sapua-section-link-title', row)?.value || '').trim();
      const link_url = ($('.sapua-section-link-url', row)?.value || '').trim();
      const video_url = ($('.sapua-section-video-url', row)?.value || '').trim();
      const image_url = ($('.sapua-section-image-url', row)?.value || '').trim();
      if (heading || description || link_title || link_url || video_url || image_url) {
        sections.push({ heading, description, link_title, link_url, video_url, image_url });
      }
    });
    return sections;
  }
  function hasMeaningfulSapuaDraft() {
    const title = ($('#sapuaTitle')?.value || '').trim();
    const desc = ($('#sapuaDescription')?.value || '').trim();
    const prompt = ($('#sapuaPrompt')?.value || '').trim();
    const prompt2 = ($('#sapuaPrompt2')?.value || '').trim();
    const about = ($('#sapuaAbout')?.value || '').trim();
    const hasSection = collectSapuaSectionsSnapshot().length > 0;
    return (
      (title && title !== DEFAULT_SAPUA_TITLE) ||
      (desc && desc !== 'Create a funny Sapua video with Google Flow AI.') ||
      (prompt && prompt !== DEFAULT_SAPUA_PROMPT) ||
      Boolean(prompt2) ||
      (about && about !== DEFAULT_SAPUA_ABOUT) ||
      hasSection
    );
  }
  function buildSapuaDraftPayload() {
    return {
      title: ($('#sapuaTitle')?.value || '').trim() || DEFAULT_SAPUA_TITLE,
      description: ($('#sapuaDescription')?.value || '').trim(),
      seo_title_en: ($('#sapuaSeoTitleEn')?.value || '').trim(),
      seo_title_hi: ($('#sapuaSeoTitleHi')?.value || '').trim(),
      seo_description_en: ($('#sapuaSeoDescriptionEn')?.value || '').trim(),
      seo_description_hi: ($('#sapuaSeoDescriptionHi')?.value || '').trim(),
      seo_search_phrases: ($('#sapuaSeoSearchPhrases')?.value || '').trim(),
      image_url: ($('#sapuaImage')?.value || '').trim() || DEFAULT_SAPUA_IMAGE_URL,
      video_url: ($('#sapuaVideo')?.value || '').trim() || DEFAULT_SAPUA_VIDEO_URL,
      thumbnail_url: ($('#sapuaThumbnail')?.value || '').trim() || ($('#sapuaImage')?.value || '').trim() || DEFAULT_SAPUA_IMAGE_URL,
      about_text: ($('#sapuaAbout')?.value || '').trim() || DEFAULT_SAPUA_ABOUT,
      prompt_text: ($('#sapuaPrompt')?.value || '').trim() || DEFAULT_SAPUA_PROMPT,
      prompt_text_2: ($('#sapuaPrompt2')?.value || '').trim(),
      content_sections: collectSapuaSectionsSnapshot(),
      is_published: false,
      publish_at: fromLocalDateTimeInput($('#sapuaPublishAt')?.value)
    };
  }
  function writeSapuaLocalBackup() {
    if (!canAutoSaveSapua() || !hasMeaningfulSapuaDraft()) return;
    try {
      localStorage.setItem(SAPUA_DRAFT_BACKUP_KEY, JSON.stringify({ id: state.sapuaAutoDraftId || null, payload: buildSapuaDraftPayload(), savedAt: Date.now() }));
    } catch (_) {}
  }
  function clearSapuaLocalBackup() {
    try { localStorage.removeItem(SAPUA_DRAFT_BACKUP_KEY); } catch (_) {}
  }
  async function saveSapuaDraftNow() {
    if (!canAutoSaveSapua() || !hasMeaningfulSapuaDraft()) return;
    if (sapuaAutoSaving) { sapuaAutoPending = true; return; }
    sapuaAutoSaving = true;
    setAutosaveStatus('#sapuaAutosaveStatus', 'Auto-saving draft…', 'saving');
    try {
      const record = buildSapuaDraftPayload();
      const existingId = state.sapuaAutoDraftId || ($('#sapuaRecordId').value ? Number($('#sapuaRecordId').value) : null);
      if (existingId) {
        if (sapuaAutoDraftSortOrder !== null) record.sort_order = sapuaAutoDraftSortOrder;
        const { error } = await client.from('sapua_items').update(record).eq('id', existingId);
        if (error) throw error;
      } else {
        const { data: firstItem, error: orderError } = await client.from('sapua_items').select('sort_order').order('sort_order', { ascending: true }).order('id', { ascending: true }).limit(1).maybeSingle();
        if (orderError) throw orderError;
        sapuaAutoDraftSortOrder = firstItem ? Number(firstItem.sort_order ?? 0) - 1 : 0;
        record.sort_order = sapuaAutoDraftSortOrder;
        const { data, error } = await client.from('sapua_items').insert(record).select('id').single();
        if (error) throw error;
        state.sapuaAutoDraftId = Number(data.id);
        $('#sapuaRecordId').value = String(data.id);
        $('#sapuaEditorHeading').textContent = 'Add Sapua card · Auto-Draft';
      }
      clearSapuaLocalBackup();
      setAutosaveStatus('#sapuaAutosaveStatus', `✓ Auto-saved as Draft · ${formatAutosaveTime()}`, 'saved');
    } catch (err) {
      writeSapuaLocalBackup();
      console.warn('Sapua auto-draft save paused:', err);
      setAutosaveStatus('#sapuaAutosaveStatus', 'Draft backed up on this device', 'error');
    } finally {
      sapuaAutoSaving = false;
      if (sapuaAutoPending) {
        sapuaAutoPending = false;
        saveSapuaDraftNow();
      }
    }
  }
  function scheduleSapuaAutosave() {
    if (!canAutoSaveSapua()) return;
    clearTimeout(sapuaBackupTimer);
    clearTimeout(sapuaAutoTimer);
    sapuaBackupTimer = setTimeout(writeSapuaLocalBackup, 100);
    if (!hasMeaningfulSapuaDraft()) return;
    sapuaAutoTimer = setTimeout(() => { saveSapuaDraftNow(); }, 700);
  }
  function restoreSapuaBackupIfAny() {
    try {
      const raw = localStorage.getItem(SAPUA_DRAFT_BACKUP_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const p = parsed?.payload;
      if (!p) { clearSapuaLocalBackup(); return; }
      if (!window.confirm(`Recover your unsaved Sapua draft (“${p.title || DEFAULT_SAPUA_TITLE}”)?`)) {
        clearSapuaLocalBackup();
        return;
      }
      if (parsed.id) { state.sapuaAutoDraftId = Number(parsed.id); $('#sapuaRecordId').value = String(parsed.id); }
      $('#sapuaTitle').value = p.title || DEFAULT_SAPUA_TITLE;
      $('#sapuaDescription').value = p.description || '';
      $('#sapuaSeoTitleEn').value = p.seo_title_en || '';
      $('#sapuaSeoTitleHi').value = p.seo_title_hi || '';
      $('#sapuaSeoDescriptionEn').value = p.seo_description_en || '';
      $('#sapuaSeoDescriptionHi').value = p.seo_description_hi || '';
      $('#sapuaSeoSearchPhrases').value = p.seo_search_phrases || '';
      $('#sapuaImage').value = p.image_url || DEFAULT_SAPUA_IMAGE_URL;
      $('#sapuaThumbnail').value = p.thumbnail_url || DEFAULT_SAPUA_IMAGE_URL;
      $('#sapuaVideo').value = p.video_url || DEFAULT_SAPUA_VIDEO_URL;
      $('#sapuaAbout').value = p.about_text || DEFAULT_SAPUA_ABOUT;
      $('#sapuaPrompt').value = p.prompt_text || DEFAULT_SAPUA_PROMPT;
      setSapuaPrompt2Visible(Boolean(p.prompt_text_2 && String(p.prompt_text_2).trim()), p.prompt_text_2 || '');
      renderSapuaContentSections(p.content_sections || []);
      $('#sapuaPublished').checked = false;
      if ($('#sapuaPublishAt')) $('#sapuaPublishAt').value = toLocalDateTimeInput(p.publish_at);
      setAutosaveStatus('#sapuaAutosaveStatus', 'Restored unsaved draft', 'saving');
      scheduleSapuaAutosave();
    } catch (_) { clearSapuaLocalBackup(); }
  }
  async function flushPendingLocalDrafts() {
    let flushedPrompt = false;
    let flushedSapua = false;
    try {
      const rawP = localStorage.getItem(PROMPT_DRAFT_BACKUP_KEY);
      if (rawP) {
        const parsed = JSON.parse(rawP);
        const p = parsed?.payload;
        if (p && (String(p.title || '').trim() || String(p.prompt_en || '').trim() || String(p.about_text || '').trim())) {
          const safePayload = { ...p, status: p.status === 'private' ? 'private' : 'draft', updated_at: new Date().toISOString() };
          let res;
          if (parsed.id) {
            res = await client.from('prompts').update(safePayload).eq('id', Number(parsed.id)).select('id').maybeSingle();
            if (res.error || !res.data) {
              res = await client.from('prompts').insert(safePayload).select('id').single();
            }
          } else {
            res = await client.from('prompts').insert(safePayload).select('id').single();
          }
          if (!res.error) {
            clearPromptLocalBackup();
            flushedPrompt = true;
          }
        } else {
          clearPromptLocalBackup();
        }
      }
    } catch (e) { console.warn('Could not flush prompt backup draft:', e); }

    try {
      const rawS = localStorage.getItem(SAPUA_DRAFT_BACKUP_KEY);
      if (rawS) {
        const parsed = JSON.parse(rawS);
        const s = parsed?.payload;
        if (s) {
          const safeRecord = { ...s, is_published: false };
          let err = null;
          if (parsed.id) {
            const upd = await client.from('sapua_items').update(safeRecord).eq('id', Number(parsed.id)).select('id').maybeSingle();
            if (upd.error || !upd.data) {
              const { data: firstItem } = await client.from('sapua_items').select('sort_order').order('sort_order', { ascending: true }).order('id', { ascending: true }).limit(1).maybeSingle();
              safeRecord.sort_order = firstItem ? Number(firstItem.sort_order ?? 0) - 1 : 0;
              const ins = await client.from('sapua_items').insert(safeRecord);
              err = ins.error;
            }
          } else {
            const { data: firstItem } = await client.from('sapua_items').select('sort_order').order('sort_order', { ascending: true }).order('id', { ascending: true }).limit(1).maybeSingle();
            safeRecord.sort_order = firstItem ? Number(firstItem.sort_order ?? 0) - 1 : 0;
            const ins = await client.from('sapua_items').insert(safeRecord);
            err = ins.error;
          }
          if (!err) {
            clearSapuaLocalBackup();
            flushedSapua = true;
          }
        } else {
          clearSapuaLocalBackup();
        }
      }
    } catch (e) { console.warn('Could not flush Sapua backup draft:', e); }

    if (flushedPrompt) {
      await loadPrompts();
      toast('Your typed prompt was auto-saved to Draft.');
    }
    if (flushedSapua) {
      await loadSapuaItems();
      toast('Your typed Sapua card was auto-saved to Draft.');
    }
  }
  window.addEventListener('beforeunload', () => {
    writePromptLocalBackup();
    writeSapuaLocalBackup();
  });
  window.addEventListener('pagehide', () => {
    writePromptLocalBackup();
    writeSapuaLocalBackup();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    writePromptLocalBackup();
    writeSapuaLocalBackup();
    if (canAutoSavePrompt() && hasMeaningfulPromptDraft()) savePromptDraftNow(false);
    if (canAutoSaveSapua() && hasMeaningfulSapuaDraft()) saveSapuaDraftNow();
  });

  function openEditor(prompt = null) {
    resetEditorForm();
    state.editingPrompt = prompt;
    populatePromptCategorySelect(prompt?.category || '');
    $('#editorModal').hidden = false;
    document.body.style.overflow = 'hidden';
    $('#editorTitle').textContent = prompt ? 'Edit prompt' : 'Create a prompt';
    $('#editorSequence').textContent = prompt ? `· PROMPT #${promptDisplayNumber(prompt)}` : '· NEW ITEM — WILL BE #1';
    if (prompt) {
      $('#promptId').value = prompt.id;
      $('#title').value = prompt.title || '';
      if ($('#titleHi')) $('#titleHi').value = prompt.title_hi || '';
      $('#promptSeoTitleEn').value = prompt.seo_title_en || '';
      $('#promptSeoTitleHi').value = prompt.seo_title_hi || '';
      $('#promptSeoDescriptionEn').value = prompt.seo_description_en || '';
      $('#promptSeoDescriptionHi').value = prompt.seo_description_hi || '';
      $('#promptSeoSearchPhrases').value = prompt.seo_search_phrases || '';
      fillPromptGuideForm(prompt.seo_article || null);
      $('#type').value = prompt.type || 'Photo';
      $('#category').value = prompt.category || '';
      $('#aboutText').value = prompt.about_text || '';
      $('#thumbnailAboutText').value = prompt.thumbnail_about_text || '';
      updateDetailImageWidthControl(prompt.detail_image_width ?? 80);
      $('#promptEn').value = prompt.content_text || prompt.prompt_en || '';
      if ($('#promptHi')) $('#promptHi').value = prompt.prompt_hi || '';
      $('#howToUse').value = prompt.how_to_use || DEFAULT_HOW_TO_USE;
      $('#showHowToUse').checked = prompt.show_how_to_use !== false;
      $('#aspectRatio').value = prompt.aspect_ratio || '16:9';
      $('#duration').value = prompt.duration || '';
      $('#status').value = prompt.status || 'draft';
      $('#isTrending').checked = !!prompt.is_trending;
      if ($('#publishAt')) $('#publishAt').value = toLocalDateTimeInput(prompt.publish_at);
      updateScheduleHint('#publishAt', '#publishAtHint', ($('#status').value || 'draft') === 'published');
      state.selectedRelatedPromptIds = Array.isArray(prompt.related_prompt_ids) ? prompt.related_prompt_ids.map(id => String(id)) : [];
      renderSelectedRelatedPromptCards();
      state.imageUrl = prompt.image_url || '';
      state.thumbnailUrl = prompt.thumbnail_url || prompt.image_url || '';
      showCurrentImage(state.imageUrl);
      showCurrentThumbnail(state.thumbnailUrl);
      const storedVariants = Array.isArray(prompt.prompt_variants) ? prompt.prompt_variants : [];
      const portrait = findPromptFormatVariant(storedVariants, 'portrait');
      const instagram = findPromptFormatVariant(storedVariants, 'instagram');
      state.variantImageUrls = { portrait: portrait?.image_url || '', instagram: instagram?.image_url || '' };
      state.legacyPromptVariants = storedVariants.filter((variant) => variant !== portrait && variant !== instagram);
      if (portrait) {
        $('#portraitAspectRatio').value = portrait.aspect_ratio || '9:16';
        $('#portraitDuration').value = portrait.duration || '';
        $('#portraitPromptText').value = portrait.prompt_text || '';
        $('#portraitAboutText').value = portrait.about_text || prompt.about_text || '';
        showVariantImage('portrait', state.variantImageUrls.portrait);
      }
      if (instagram) {
        $('#instagramAspectRatio').value = instagram.aspect_ratio || '4:5';
        $('#instagramDuration').value = instagram.duration || '';
        $('#instagramPromptText').value = instagram.prompt_text || '';
        $('#instagramAboutText').value = instagram.about_text || prompt.about_text || '';
        showVariantImage('instagram', state.variantImageUrls.instagram);
      }
      (Array.isArray(prompt.content_blocks) ? prompt.content_blocks : []).forEach((block) => addContentBlock(block.type === 'about' ? 'about' : 'prompt', block));
    } else {
      $('#aspectRatio').value = '16:9';
      fillPromptGuideForm(null);
      promptAutoActive = true;
      setAutosaveStatus('#promptAutosaveStatus', 'Auto-draft ON', '');
      restorePromptBackupIfAny();
    }
    if (prompt) {
      promptAutoActive = prompt.status === 'draft' || prompt.status === 'private';
      if (promptAutoActive) setAutosaveStatus('#promptAutosaveStatus', prompt.status === 'private' ? 'Auto-save Private ON' : 'Auto-draft ON', '');
    }
    $('#promptForm').dataset.dirty = 'false';
    setTimeout(() => $('#title').focus(), 40);
  }
  async function closeEditor(saved = false) {
    clearTimeout(promptAutoTimer);
    clearTimeout(promptBackupTimer);
    const isDraftFlow = promptAutoActive;
    const hasDraftText = hasMeaningfulPromptDraft();
    let savedToDraft = false;
    if (!saved && isDraftFlow && hasDraftText) {
      await savePromptDraftNow(true);
      savedToDraft = true;
    }
    if (!saved && !isDraftFlow && $('#promptForm').dataset.dirty === 'true') {
      const discard = window.confirm('Discard the unsaved changes to this published prompt?');
      if (!discard) return;
    }
    promptAutoActive = false;
    $('#editorModal').hidden = true;
    document.body.style.overflow = '';
    resetEditorForm();
    if (savedToDraft) {
      toast('Saved in Draft — it stays there until you delete it.');
      loadPrompts();
    }
  }
  function showCurrentImage(url) {
    const line = $('#currentImage');
    line.innerHTML = url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener">Current sample image · Open preview ↗</a>` : 'No sample image selected.';
  }
  function showCurrentThumbnail(url) {
    const line = $('#currentThumbnail');
    if (!line) return;
    line.innerHTML = url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener">Current thumbnail · Open preview ↗</a>` : 'No thumbnail selected. The sample image will be used by default.';
  }
  $('#thumbnailFile')?.addEventListener('change', () => {
    const file = $('#thumbnailFile').files[0];
    if (file) showCurrentThumbnail(`${file.name} · ${(file.size / 1024 / 1024).toFixed(2)} MB · Will upload when you save`);
    $('#promptForm').dataset.dirty = 'true';
  });
  function refreshContentBlockNumbers() {
    $$('.content-block-editor', $('#contentBlockList')).forEach((wrap, index) => {
      const label = $('.content-block-number', wrap);
      if (label) label.textContent = `SECTION ${String(index + 1).padStart(2, '0')}`;
    });
  }
  function addContentBlock(type, data = {}) {
    state.contentBlockCount += 1;
    const wrap = document.createElement('article');
    wrap.className = `content-block-editor content-block-${type}`;
    wrap.dataset.blockType = type;
    const header = `<div class="content-block-head"><div><span class="content-block-number"></span><strong>${type === 'prompt' ? 'Prompt section' : 'About / information section'}</strong></div><button type="button" class="remove-content-block">Remove section</button></div>`;
    if (type === 'prompt') {
      wrap.innerHTML = `${header}
        <div class="form-grid">
          <label>Prompt title<input class="block-title" required maxlength="180" value="${escapeHtml(data.title || '')}" placeholder="e.g. Birthday Couple Portrait"></label>
          <label>Prompt type<select class="block-prompt-type"><option value="Photo" ${data.prompt_type === 'Video' ? '' : 'selected'}>Photo</option><option value="Video" ${data.prompt_type === 'Video' ? 'selected' : ''}>Video</option></select></label>
          <div class="full-span block-format-chooser"><strong>Choose prompt format</strong><div class="block-format-options"><label class="block-format-option"><input type="radio" class="block-layout" name="block-layout-${state.contentBlockCount}" value="landscape" ${!data.layout || data.layout === 'landscape' ? 'checked' : ''}><span><b>Landscape</b><small>Image above prompt</small></span></label><label class="block-format-option"><input type="radio" class="block-layout" name="block-layout-${state.contentBlockCount}" value="portrait" ${data.layout === 'portrait' ? 'checked' : ''}><span><b>Portrait / Story</b><small>Image beside prompt</small></span></label><label class="block-format-option"><input type="radio" class="block-layout" name="block-layout-${state.contentBlockCount}" value="instagram" ${data.layout === 'instagram' ? 'checked' : ''}><span><b>Instagram Post</b><small>Image beside prompt</small></span></label></div></div>
          <label class="full-span">Category<input class="block-category" maxlength="80" list="categorySuggestions" value="${escapeHtml(data.category || '')}" placeholder="e.g. Birthday, Portrait"></label>
          <label class="full-span">About this prompt<textarea class="block-about" rows="2" placeholder="Write a short description in any language…">${escapeHtml(data.about_text || '')}</textarea></label>
          <label class="full-span">Prompt<textarea class="block-prompt-text" rows="5" required placeholder="Write the complete prompt in any language…">${escapeHtml(data.prompt_text || '')}</textarea></label>
          
          <label>Aspect ratio<input class="block-aspect-ratio" value="${escapeHtml(data.aspect_ratio || '')}" placeholder="e.g. 4:5, 16:9, 1:1"></label>
          <label>Duration<input class="block-duration" value="${escapeHtml(data.duration || '')}" placeholder="e.g. 10 seconds"></label>
          <label class="full-span">Sample image <span class="field-hint">JPG, PNG, WebP or AVIF · Maximum 5 MB</span><input class="block-image-file" type="file" accept="image/jpeg,image/png,image/webp,image/avif"><span class="block-image-note image-preview-line">${data.image_url ? `Current image: ${escapeHtml(data.image_url)}` : 'No image selected.'}</span><input type="hidden" class="block-image-url" value="${escapeHtml(data.image_url || '')}"></label>
        </div>`;
    } else {
      wrap.innerHTML = `${header}
        <div class="form-grid">
          <label class="full-span">Heading<input class="about-heading" required maxlength="160" value="${escapeHtml(data.heading || '')}" placeholder="e.g. About this collection"></label>
          <label class="full-span">Information<textarea class="about-information" rows="4" placeholder="Write information in any language…">${escapeHtml(data.content || '')}</textarea></label>
          <label class="full-span">Link URL (optional)<input class="about-url" type="url" value="${escapeHtml(data.url || '')}" placeholder="https://example.com"></label>
          <label class="full-span">Image (optional) <span class="field-hint">JPG, PNG, WebP or AVIF · Maximum 5 MB</span><input class="about-image-file" type="file" accept="image/jpeg,image/png,image/webp,image/avif"><span class="about-image-note image-preview-line">${data.image_url ? `Current image: ${escapeHtml(data.image_url)}` : 'No image selected.'}</span><input type="hidden" class="about-image-url" value="${escapeHtml(data.image_url || '')}"></label>
        </div>`;
    }
    wrap.querySelector('.remove-content-block').addEventListener('click', () => {
      wrap.remove();
      refreshContentBlockNumbers();
      $('#promptForm').dataset.dirty = 'true';
    });
    const fileInput = wrap.querySelector(type === 'prompt' ? '.block-image-file' : '.about-image-file');
    const note = wrap.querySelector(type === 'prompt' ? '.block-image-note' : '.about-image-note');
    fileInput.addEventListener('change', () => {
      const file = fileInput.files[0];
      if (file) note.textContent = `${file.name} · ${(file.size / 1024 / 1024).toFixed(2)} MB · Will upload when you save`;
    });
    wrap.addEventListener('input', () => { $('#promptForm').dataset.dirty = 'true'; });
    wrap.addEventListener('change', () => { $('#promptForm').dataset.dirty = 'true'; });
    $('#contentBlockList').appendChild(wrap);
    refreshContentBlockNumbers();
    $('#sectionChooser').hidden = true;
    $('#promptForm').dataset.dirty = 'true';
    wrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  async function collectContentBlocks() {
    const blocks = [];
    for (const wrap of $$('.content-block-editor', $('#contentBlockList'))) {
      if (wrap.dataset.blockType === 'prompt') {
        const title = $('.block-title', wrap).value.trim();
        const prompt_text = $('.block-prompt-text', wrap).value.trim();
        const file = $('.block-image-file', wrap).files[0];
        let image_url = $('.block-image-url', wrap).value.trim();
        if (file) image_url = await uploadPublicImage(file);
        if (!title || !prompt_text) throw new Error('Each added prompt section needs a title and prompt text.');
        blocks.push({
          type: 'prompt', title, prompt_type: $('.block-prompt-type', wrap).value, layout: $('.block-layout:checked', wrap).value,
          category: $('.block-category', wrap).value.trim() || 'General',
          about_text: $('.block-about', wrap).value.trim(), prompt_text,
          aspect_ratio: $('.block-aspect-ratio', wrap).value.trim(),
          duration: $('.block-duration', wrap).value.trim(), image_url
        });
      } else {
        const heading = $('.about-heading', wrap).value.trim();
        const content = $('.about-information', wrap).value.trim();
        const url = $('.about-url', wrap).value.trim();
        const file = $('.about-image-file', wrap).files[0];
        let image_url = $('.about-image-url', wrap).value.trim();
        if (file) image_url = await uploadPublicImage(file);
        if (!heading) throw new Error('Each About section needs a heading.');
        if (url && !/^https?:\/\//i.test(url)) throw new Error('About section links must start with https:// or http://.');
        blocks.push({ type: 'about', heading, content, url, image_url });
      }
    }
    return blocks;
  }
  $('#addSectionBtn').addEventListener('click', () => {
    $('#sectionChooser').hidden = !$('#sectionChooser').hidden;
  });
  $('#addPromptBlockBtn').addEventListener('click', () => addContentBlock('prompt'));
  $('#addAboutBlockBtn').addEventListener('click', () => addContentBlock('about'));
  $('#closeEditorBtn').addEventListener('click', () => closeEditor(false));
  $('#cancelBtn').addEventListener('click', () => closeEditor(false));
  // The editor never closes by clicking outside or pressing Escape; explicit close asks before discarding.
  $('#editorModal').addEventListener('click', (event) => { if (event.target === $('#editorModal')) { event.preventDefault(); event.stopPropagation(); } });
  $('#homeSectionModal').addEventListener('click', (event) => { if (event.target === $('#homeSectionModal')) { event.preventDefault(); event.stopPropagation(); } });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!$('#editorModal').hidden || !$('#homeSectionModal').hidden) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  $('#promptForm').addEventListener('input', () => { $('#promptForm').dataset.dirty = 'true'; schedulePromptAutosave(); });
  $('#promptForm').addEventListener('change', () => { $('#promptForm').dataset.dirty = 'true'; schedulePromptAutosave(); });
  async function collectPromptFormatVariants(oldPrompt = {}) {
    const variants = [];
    const definitions = [
      { key: 'portrait', name: 'Portrait / Story', layout: 'portrait', ratio: '#portraitAspectRatio', duration: '#portraitDuration', about: '#portraitAboutText', prompt: '#portraitPromptText', file: '#portraitImageFile' },
      { key: 'instagram', name: 'Instagram Post', layout: 'instagram', ratio: '#instagramAspectRatio', duration: '#instagramDuration', about: '#instagramAboutText', prompt: '#instagramPromptText', file: '#instagramImageFile' }
    ];
    for (const definition of definitions) {
      const prompt_text = $(definition.prompt).value.trim();
      const file = $(definition.file).files[0];
      let image_url = state.variantImageUrls[definition.key] || '';
      if (file) image_url = await uploadPublicImage(file);
      if (prompt_text || image_url) {
        variants.push({
          format_key: definition.key,
          name: definition.name,
          layout: definition.layout,
          aspect_ratio: $(definition.ratio).value.trim() || (definition.key === 'portrait' ? '9:16' : '4:5'),
          duration: $(definition.duration).value.trim(),
          about_text: $(definition.about).value.trim(),
          prompt_text,
          image_url
        });
      }
    }
    // Preserve any older custom prompt variants that do not correspond to the two fixed formats.
    return [...variants, ...(state.legacyPromptVariants || [])];
  }
  ['portrait','instagram'].forEach((key) => {
    const fileInput = $(`#${key}ImageFile`);
    fileInput?.addEventListener('change', () => {
      const file = fileInput.files[0];
      if (file) $(`#${key}CurrentImage`).textContent = `${file.name} · ${(file.size / 1024 / 1024).toFixed(2)} MB · Will upload when you save`;
    });
  });

  $('#showHowToUse').addEventListener('change', () => { $('#promptForm').dataset.dirty = 'true'; });
  if ($('#publishAt')) {
    const syncPromptSchedule = () => {
      const iso = fromLocalDateTimeInput($('#publishAt').value);
      if (iso && isScheduledFuture(iso) && $('#status').value === 'draft') $('#status').value = 'published';
      updateScheduleHint('#publishAt', '#publishAtHint', $('#status').value === 'published');
    };
    $('#publishAt').addEventListener('change', syncPromptSchedule);
    $('#publishAt').addEventListener('input', syncPromptSchedule);
    $('#status').addEventListener('change', () => updateScheduleHint('#publishAt', '#publishAtHint', $('#status').value === 'published'));
    $('#clearPublishAtBtn')?.addEventListener('click', () => {
      $('#publishAt').value = '';
      $('#promptForm').dataset.dirty = 'true';
      updateScheduleHint('#publishAt', '#publishAtHint', $('#status').value === 'published');
    });
  }
  $('#detailImageWidth')?.addEventListener('input', () => {
    updateDetailImageWidthControl($('#detailImageWidth').value);
    $('#promptForm').dataset.dirty = 'true';
  });

  $('#promptForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    clearTimeout(promptAutoTimer);
    clearTimeout(promptBackupTimer);
    promptAutoActive = false;
    const button = $('#saveBtn'); button.disabled = true; setMessage($('#saveMessage'), 'Saving prompt and ordered sections…');
    try {
      const file = $('#imageFile').files[0];
      if (file) state.imageUrl = await uploadPublicImage(file);
      const thumbnailFile = $('#thumbnailFile').files[0];
      if (thumbnailFile) state.thumbnailUrl = await uploadPublicImage(thumbnailFile);
      if (!state.thumbnailUrl) state.thumbnailUrl = state.imageUrl || (state.editingPrompt?.image_url || '');
      const contentBlocks = await collectContentBlocks();
      const promptVariants = await collectPromptFormatVariants(state.editingPrompt || {});
      const promptText = $('#promptEn').value.trim();
      const oldPrompt = state.editingPrompt || {};
      const seoArticle = collectPromptGuideForm();
      const payload = {
        title: $('#title').value.trim(), title_hi: $('#titleHi')?.value.trim() || '', type: $('#type').value, category: $('#category').value.trim() || 'General',
        seo_title_en: $('#promptSeoTitleEn').value.trim(), seo_title_hi: $('#promptSeoTitleHi').value.trim(),
        seo_description_en: $('#promptSeoDescriptionEn').value.trim(), seo_description_hi: $('#promptSeoDescriptionHi').value.trim(),
        seo_search_phrases: $('#promptSeoSearchPhrases').value.trim(),
        seo_article: seoArticle,
        prompt_en: promptText, prompt_hi: $('#promptHi')?.value.trim() || '', content_text: promptText, about_text: $('#aboutText').value.trim(), thumbnail_about_text: $('#thumbnailAboutText').value.trim(), how_to_use: $('#howToUse').value.trim() || DEFAULT_HOW_TO_USE, show_how_to_use: $('#showHowToUse').checked,
        // Preserve legacy arrays for prompts created before the ordered section builder existed.
        prompt_variants: promptVariants,
        related_prompts: Array.isArray(oldPrompt.related_prompts) ? oldPrompt.related_prompts : [],
        related_prompt_ids: [...state.selectedRelatedPromptIds].map(Number).filter(Number.isFinite),
        extra_sections: Array.isArray(oldPrompt.extra_sections) ? oldPrompt.extra_sections : [],
        content_blocks: contentBlocks,
        aspect_ratio: $('#aspectRatio').value.trim(), duration: $('#duration').value.trim(), image_url: state.imageUrl, thumbnail_url: state.thumbnailUrl || state.imageUrl,
        detail_image_width: normaliseDetailImageWidth($('#detailImageWidth').value), sort_order: Number(oldPrompt.sort_order ?? 0),
        is_trending: $('#isTrending').checked, status: $('#status').value, publish_at: fromLocalDateTimeInput($('#publishAt')?.value), updated_at: new Date().toISOString()
      };
      const id = $('#promptId').value;
      const result = id
        ? await client.from('prompts').update(payload).eq('id', Number(id)).select('id').single()
        : await client.from('prompts').insert(payload).select('id').single();
      if (result.error) throw result.error;
      const savedPromptId = Number(result.data?.id || id);
      const selectedCategory = state.categories.find(item => item.name === payload.category);
      if (selectedCategory && savedPromptId) {
        const { error: linkError } = await client.from('prompt_category_items')
          .upsert({category_id:Number(selectedCategory.id), prompt_id:savedPromptId, sort_order:0}, {onConflict:'category_id,prompt_id'});
        if (linkError) throw linkError;
      }
      // Notify visitors only when a genuinely new prompt is published live right now (not scheduled for later).
      const scheduledForLater = payload.status === 'published' && isScheduledFuture(payload.publish_at);
      const shouldNotifyVisitors = payload.status === 'published' && !scheduledForLater && (!id || oldPrompt.status !== 'published' || isScheduledFuture(oldPrompt.publish_at));
      let notificationMessage = '';
      let notificationFailed = false;
      if (shouldNotifyVisitors && savedPromptId) {
        try {
          const { data: sessionData } = await client.auth.getSession();
          const accessToken = sessionData?.session?.access_token;
          if (!accessToken) throw new Error('Admin session expired.');
          const notifyResponse = await fetch('/api/push/send', {
            method: 'POST',
            headers: { 'content-type': 'application/json', authorization: `Bearer ${accessToken}` },
            body: JSON.stringify({ promptId: savedPromptId, title: payload.title, body: 'A new prompt has just been published on AI Artist Craft.' })
          });
          const notifyResult = await notifyResponse.json().catch(() => ({}));
          if (!notifyResponse.ok) throw new Error(notifyResult.error || `Notification service returned ${notifyResponse.status}.`);
          console.info('New prompt notification result:', notifyResult);
          notificationMessage = notifyResult.duplicate ? 'This prompt notification was already created.' : `Published. Push alerts sent to ${Number(notifyResult.sent || 0)} subscribed devices; in-site update saved.`;
        } catch (notifyError) {
          console.warn('Prompt was saved, but visitor notifications could not be sent:', notifyError);
          notificationFailed = true;
          notificationMessage = 'Prompt saved, but notification setup is incomplete. Check Cloudflare secrets and the SQL migration.';
        }
      }
      clearPromptLocalBackup();
      closeEditor(true); await loadPrompts();
      if (scheduledForLater) toast(`Prompt scheduled! Auto-publishes on ${formatScheduleLabel(payload.publish_at)}.`);
      else if (payload.status === 'private') toast('Saved as Private — completely hidden from the website.');
      else if (!shouldNotifyVisitors) toast(id ? 'Prompt updated successfully.' : 'New prompt saved as draft.');
      else toast(notificationMessage || 'Prompt published. Visitor notifications have been processed.', notificationFailed);
    } catch (error) {
      if (!state.editingPrompt || state.editingPrompt.status !== 'published') promptAutoActive = true;
      setMessage($('#saveMessage'), error.message || 'Could not save this prompt. Check the Supabase Admin permissions and required database migrations.', true);
    }
    finally { button.disabled = false; }
  });

  async function deletePrompt(id) {
    const prompt = state.prompts.find((p) => String(p.id) === String(id));
    if (!prompt || !window.confirm(`Delete prompt #${promptDisplayNumber(prompt)} — “${prompt.title}”? This cannot be undone.`)) return;
    try {
      const { error } = await client.from('prompts').delete().eq('id', Number(id));
      if (error) throw error;
      try {
        const raw = localStorage.getItem(PROMPT_DRAFT_BACKUP_KEY);
        if (raw && String(JSON.parse(raw)?.id) === String(id)) clearPromptLocalBackup();
      } catch (_) {}
      await loadPrompts(); toast(`Prompt #${promptDisplayNumber(prompt)} deleted.`);
    } catch (error) { toast(error.message || 'Could not delete prompt.', true); }
  }

  // Homepage-wide settings, information pages and visitor complaint inbox.
  const defaultHomepageSettings = {
    hero: { title1:'Free Gemini Photo Editing Prompts', title2:'Free Google Flow Video Prompts', subtitle:'New AI Trending Photo & Video Prompts Every Day — Copy And Paste For Gemini, ChatGPT, Flow AI And Other Creative Tools.', fontFamily:'Poppins', title1Size:32, title2Size:29 },
    search: { buttonText:'Search', complaintText:'Complaint', buttonStart:'#6688ea', buttonEnd:'#874bb0', hoverAnimation:true },
    navLinks: [
      {label:'New Prompts',url:'#latest',enabled:true},{label:'Photo Prompts',url:'#photo',enabled:true},
      {label:'Video Prompts',url:'sapua.html',enabled:true},{label:'AI Story Prompt',url:'story.html',enabled:true}
    ],
    footer: {background:'#071a33',textColor:'#f5f7ff',fontFamily:'Poppins',fontSize:13},
    contactEmail:'',
    socialSection:{title:'Follow Us on Social Media',description:'Connect with FreePromptLibraryAI on your favourite platforms.'},
    socials:[{platform:'WhatsApp',url:''},{platform:'Instagram',url:''},{platform:'Facebook',url:''},{platform:'Threads',url:''}]
  };
  const DEFAULT_SAPUA_HOW_TO_USE = {
    title: 'How to Use Sapua Video Prompts',
    intro: 'Follow these simple steps to create your Sapua video with Google Flow AI using the character photo as a reference.',
    steps: [
      {title:'Watch the sample video',description:'Watch the example video on this page to understand the scene, actions and expected style.'},
      {title:'Download the Sapua photo',description:'Use the Download Sapua Photo button above the video to save the character reference image.'},
      {title:'Copy the video prompt',description:'Select Copy Prompt and copy the complete Sapua video instructions.'},
      {title:'Open Google Flow AI',description:'Open Google Flow in your browser or app and start a new video project.'},
      {title:'Upload the reference photo',description:'Choose the downloaded Sapua character photo as the reference image so the same character identity is maintained.'},
      {title:'Set format and generate',description:'Choose vertical 9:16, set the duration requested by the prompt, paste the prompt and generate your video.'}
    ]
  };
  const defaultTrendingCards = [
    {key:'sapua',kind:'sapua',title:'Sapua Video Prompt',subtitle:'Explore the Sapua video collection and choose a prompt.',image:'assets/trending-sapua.svg',url:'sapua.html',action:'sapua',fixed:true},
    {key:'all',title:'All Photo Prompts',subtitle:'Browse all published AI photo prompts.',image:'assets/trending-all.svg',url:'all-prompts.html?view=photo',action:'all'},
    {key:'celebration',title:'All Celebration Prompt',subtitle:'Birthday, Wedding, Festival and Engagement prompts.',image:'assets/trending-celebration.svg',url:'all-prompts.html?view=celebration',action:'celebration'},
    {key:'photo',title:'Photo Editing Prompts',subtitle:'Portrait, Couple, Fashion, Saree and Creative Photo Prompts',image:'assets/trending-photo.svg',url:'#photo',action:'photo'}
  ];
  function normaliseHomeButtons(items){
    const source=Array.isArray(items)?items:defaultHomepageSettings.navLinks;
    const result=source.filter(item=>item&&item.label&&item.url&&!/categor(y|ies)|શ્રેણી|श्रेणि/i.test(String(item.label))&&!/#categories?(?:$|[?&])/i.test(String(item.url))).map(item=>({...item}));
    // Move legacy defaults to the new required destinations without overwriting custom destinations.
    const video=result.find(item=>/video prompts?/i.test(String(item.label||'')));
    if(video&&['#video','#latest',''].includes(video.url)) video.url='sapua.html';
    const story=result.find(item=>/story/i.test(String(item.label||'')));
    if(story&&['#footer','#latest',''].includes(story.url)) story.url='story.html';
    return result;
  }
  function normaliseTrendingCards(items){
    const raw=Array.isArray(items)?items:[];
    const sapua=raw.find(item=>item&&(item.key==='sapua'||item.kind==='sapua'||item.url==='sapua.html'||/sapua/i.test(String(item.title||''))||/sapua\.html/i.test(String(item.url||''))))||defaultTrendingCards[0];
    const others=raw.filter(item=>item&&item!==sapua&&item.key!=='sapua').map(item=>({...item}));
    if(!others.length) others.push(...defaultTrendingCards.slice(1).map(item=>({...item})));
    return [{...defaultTrendingCards[0],...sapua,key:'sapua',kind:'sapua',fixed:true,url:'sapua.html',action:'sapua'},...others];
  }
  const mergeSettings = (base, incoming) => ({...base, ...(incoming || {})});

  async function loadHomepageSettings() {
    try {
      const {data,error}=await client.from('site_settings').select('settings').eq('id',1).maybeSingle();
      if(error)throw error;
      const saved=data?.settings||{};
      state.siteSettings={
        ...defaultHomepageSettings,...saved,
        hero:mergeSettings(defaultHomepageSettings.hero,saved.hero),
        search:mergeSettings(defaultHomepageSettings.search,saved.search),
        footer:mergeSettings(defaultHomepageSettings.footer,saved.footer),
        socialSection:mergeSettings(defaultHomepageSettings.socialSection,saved.socialSection),
        navLinks:normaliseHomeButtons(saved.navLinks),
        socials:Array.isArray(saved.socials)?saved.socials:defaultHomepageSettings.socials,
        trendingCards:normaliseTrendingCards(saved.trendingCards)
      };
      const {hero,search,footer}=state.siteSettings;
      if($('#socialSectionHeading')){
        $('#socialSectionHeading').value=state.siteSettings.socialSection.title||defaultHomepageSettings.socialSection.title;
        $('#socialSectionDescription').value=state.siteSettings.socialSection.description||defaultHomepageSettings.socialSection.description;
      }
      if($('#homeHeroTitle1')){
        $('#homeHeroTitle1').value=hero.title1||'';$('#homeHeroTitle2').value=hero.title2||'';$('#homeHeroSubtitle').value=hero.subtitle||'';
        $('#homeHeroFont').value=hero.fontFamily||'Poppins';$('#homeHeroTitle1Size').value=hero.title1Size||32;$('#homeHeroTitle2Size').value=hero.title2Size||29;
        $('#homeSearchButtonText').value=search.buttonText||'Search';$('#homeComplaintButtonText').value=search.complaintText??'Complaint';$('#homeComplaintEnabled').checked=search.complaintEnabled!==false;
        $('#homeSearchButtonStart').value=search.buttonStart||'#6688ea';$('#homeSearchButtonEnd').value=search.buttonEnd||'#874bb0';$('#homeSearchHover').checked=search.hoverAnimation!==false;
        $('#homeFooterBg').value=footer.background||'#071a33';$('#homeFooterText').value=footer.textColor||'#f5f7ff';$('#homeFooterFont').value=footer.fontFamily||'Poppins';$('#homeFooterFontSize').value=footer.fontSize||13;
        $('#homeContactEmail').value=state.siteSettings.contactEmail||'';
        const socialMap=Object.fromEntries(state.siteSettings.socials.map(x=>[String(x.platform||'').toLowerCase(),x.url||'']));
        $('#homeSocialWhatsapp').value=socialMap.whatsapp||'';$('#homeSocialInstagram').value=socialMap.instagram||'';$('#homeSocialFacebook').value=socialMap.facebook||'';$('#homeSocialThreads').value=socialMap.threads||'';
        if($('#homeSocialYoutube'))$('#homeSocialYoutube').value=socialMap.youtube||'';
        if($('#homeSocialTelegram'))$('#homeSocialTelegram').value=socialMap.telegram||'';
        if($('#homeSocialX'))$('#homeSocialX').value=socialMap.x||socialMap.twitter||'';
        const how=state.siteSettings.howToUse||{};
        const steps=Array.isArray(how.steps)?how.steps:[];
        $('#homeHowTitle').value=how.title||'How to Use Our Prompts';
        $('#homeHowIntro').value=how.intro||'No Photoshop or editing experience needed. Follow these simple steps to create your image or video with an AI app.';
        [1,2,3,4].forEach((number,index)=>{
          const step=steps[index]||{};
          $(`#homeHowStep${number}Title`).value=step.title||[['Copy a prompt'],['Open your AI app'],['Upload your photo'],['Paste & generate']][index][0];
          $(`#homeHowStep${number}Text`).value=step.description||[
            'Open any prompt you like and use the Copy Prompt button to copy the complete instructions.',
            'Open Gemini, ChatGPT, Google Flow or another AI image or video generator.',
            'When the prompt needs a reference, upload a clear, well-lit photo of your subject.',
            'Paste the prompt, press Generate or Send, review your result and save it.'
          ][index];
        });
        setMessage($('#homepageSettingsMessage'),'Homepage settings loaded.',false);
      }
      renderHomeButtonsAdminList(state.siteSettings.navLinks);
    } catch(error) {
      if($('#homepageSettingsMessage')) setMessage($('#homepageSettingsMessage'),`${error.message||'Could not load homepage settings.'} Check the site_settings table and its Admin permissions.`,true);
      if($('#homeButtonsAdminList')) $('#homeButtonsAdminList').innerHTML=`<div class="content-card empty-state">${escapeHtml(error.message||'Could not load homepage buttons.')}</div>`;
    }
  }

  function homeButtonDestinationName(url){
    if(url==='#latest')return 'New Prompts section';
    if(url==='#photo')return 'Photo Prompts section';
    if(url==='sapua.html')return 'Sapua Video Collection';
    if(url==='story.html')return 'AI Story Coming Soon page';
    if(/^prompt\.html\?id=\d+$/i.test(url))return 'Selected prompt card';
    return url||'No destination';
  }
  function renderHomeButtonsAdminList(items=state.siteSettings?.navLinks||defaultHomepageSettings.navLinks){
    const host=$('#homeButtonsAdminList');if(!host)return;
    host.innerHTML=items.length?items.map((item,index)=>`<article class="home-button-admin-card">
      <span class="home-button-number">${String(index+1).padStart(2,'0')}</span>
      <div class="home-button-copy"><strong>${escapeHtml(item.label||'Homepage button')}</strong><small>${escapeHtml(homeButtonDestinationName(item.url))}</small><span class="home-button-state ${item.enabled===false?'is-hidden':''}">${item.enabled===false?'Hidden':'Visible'}</span></div>
      <div class="home-button-actions"><button type="button" class="btn btn-outline btn-small" data-edit-home-button="${index}">Edit</button><button type="button" class="btn btn-quiet btn-small" data-delete-home-button="${index}">Remove</button></div>
    </article>`).join(''):'<div class="content-card empty-state">No homepage buttons yet. Add your first button.</div>';
    $$('[data-edit-home-button]',host).forEach(button=>button.addEventListener('click',()=>openHomeButtonEditor(Number(button.dataset.editHomeButton))));
    $$('[data-delete-home-button]',host).forEach(button=>button.addEventListener('click',()=>removeHomeButton(Number(button.dataset.deleteHomeButton))));
  }
  function populateHomeButtonPromptOptions(selected=''){
    const select=$('#homeButtonPromptId');if(!select)return;
    const prompts=state.prompts.filter(prompt=>prompt.status==='published');
    select.innerHTML='<option value="">Choose a published prompt</option>'+prompts.map(prompt=>`<option value="${escapeHtml(prompt.id)}">${escapeHtml(prompt.title)} · ${escapeHtml(prompt.type)}</option>`).join('');
    select.value=String(selected||'');
  }
  function updateHomeButtonDestinationFields(){
    const value=$('#homeButtonDestination').value;
    $('#homeButtonPromptField').hidden=value!=='prompt';
    $('#homeButtonCustomField').hidden=value!=='custom';
  }
  function openHomeButtonEditor(index=-1){
    state.homeButtonEditIndex=index;
    const item=index>=0?(state.siteSettings?.navLinks||[])[index]:{label:'New button',url:'#latest',enabled:true};
    $('#homeButtonDialogTitle').textContent=index>=0?'Edit homepage button':'Add homepage button';
    $('#homeButtonLabel').value=item?.label||'';
    let destination=item?.url||'#latest';
    if(/^prompt\.html\?id=\d+$/i.test(destination)){
      $('#homeButtonDestination').value='prompt';populateHomeButtonPromptOptions(destination.split('=')[1]);
    }else if(['#latest','#photo','sapua.html','story.html'].includes(destination)){
      $('#homeButtonDestination').value=destination;
      populateHomeButtonPromptOptions();
    }else{
      $('#homeButtonDestination').value='custom';$('#homeButtonCustomUrl').value=destination;populateHomeButtonPromptOptions();
    }
    $('#homeButtonEnabled').checked=item?.enabled!==false;
    updateHomeButtonDestinationFields();setMessage($('#homeButtonMessage'),'');
    $('#homeButtonDialog').showModal();
  }
  async function saveHomeButton(event){
    event.preventDefault();const button=$('#saveHomeButton');button.disabled=true;
    try{
      const current=normaliseHomeButtons(state.siteSettings?.navLinks);
      const label=$('#homeButtonLabel').value.trim();let url=$('#homeButtonDestination').value;
      if(url==='prompt'){
        const id=$('#homeButtonPromptId').value;if(!id)throw new Error('Choose a prompt card first.');
        url=`prompt.html?id=${encodeURIComponent(id)}`;
      }else if(url==='custom'){
        url=$('#homeButtonCustomUrl').value.trim();
        if(!url)throw new Error('Enter a destination URL.');
        if(!/^https?:\/\//i.test(url)&&! /^(page\.html\?slug=[a-z0-9-]+(?:#[a-z0-9-]+)?|prompt\.html\?id=\d+|sapua\.html|story\.html)$/i.test(url)&&!/^#[A-Za-z0-9_-]+$/.test(url))throw new Error('Enter a valid website path or an http/https URL.');
      }
      if(!label)throw new Error('Enter a button name.');
      const payload={label,url,enabled:$('#homeButtonEnabled').checked};
      if(state.homeButtonEditIndex>=0)current[state.homeButtonEditIndex]=payload;else current.push(payload);
      const {data,error}=await client.from('site_settings').select('settings').eq('id',1).maybeSingle();if(error)throw error;
      const settings={...(data?.settings||{}),navLinks:current};
      const {error:saveError}=await client.from('site_settings').upsert({id:1,settings,updated_at:new Date().toISOString()},{onConflict:'id'});if(saveError)throw saveError;
      state.siteSettings={...(state.siteSettings||{}),...settings,navLinks:current};
      $('#homeButtonDialog').close();renderHomeButtonsAdminList(current);toast('Homepage button saved.');
    }catch(error){setMessage($('#homeButtonMessage'),error.message||'Could not save homepage button.',true);}finally{button.disabled=false;}
  }
  async function removeHomeButton(index){
    const current=normaliseHomeButtons(state.siteSettings?.navLinks);
    const item=current[index];if(!item||!confirm(`Remove homepage button "${item.label}"?`))return;
    current.splice(index,1);
    try{
      const {data,error}=await client.from('site_settings').select('settings').eq('id',1).maybeSingle();if(error)throw error;
      const settings={...(data?.settings||{}),navLinks:current};
      const {error:saveError}=await client.from('site_settings').upsert({id:1,settings,updated_at:new Date().toISOString()},{onConflict:'id'});if(saveError)throw saveError;
      state.siteSettings={...(state.siteSettings||{}),...settings,navLinks:current};renderHomeButtonsAdminList(current);toast('Homepage button removed.');
    }catch(error){toast(error.message||'Could not remove button.',true);}
  }
  $('#addHomeButtonBtn')?.addEventListener('click',()=>openHomeButtonEditor(-1));
  $('#closeHomeButtonDialog')?.addEventListener('click',()=>$('#homeButtonDialog').close());
  $('#cancelHomeButtonDialog')?.addEventListener('click',()=>$('#homeButtonDialog').close());
  $('#homeButtonDestination')?.addEventListener('change',updateHomeButtonDestinationFields);
  $('#homeButtonForm')?.addEventListener('submit',saveHomeButton);

  let activeTrendingIndex = -1;
  async function readSiteSettings() {
    const {data,error}=await client.from('site_settings').select('settings').eq('id',1).maybeSingle();
    if(error) throw error;
    const settings=data?.settings||{};
    return {settings,cards:normaliseTrendingCards(settings.trendingCards)};
  }
  function resolveTrendPrompt(id){return state.prompts.find(prompt=>String(prompt.id)===String(id))||null;}
  function trendPromptDescription(prompt){return String(prompt?.content_text||prompt?.prompt_en||prompt?.about_text||'').replace(/\s+/g,' ').trim().slice(0,190);}
  function renderTrendingPromptChoices(){
    const host=$('#trendPromptChoices');if(!host)return;
    const search=($('#trendPromptSearch').value||'').trim().toLowerCase();
    const type=$('#trendPromptType').value||'all';
    const candidates=state.prompts.filter(prompt=>prompt.status==='published')
      .filter(prompt=>type==='all'||prompt.type===type)
      .filter(prompt=>!search||String(prompt.title||'').toLowerCase().includes(search));
    host.innerHTML=candidates.length?candidates.map(prompt=>{
      const id=String(prompt.id),image=prompt.thumbnail_url||prompt.image_url||'';
      const selected=id===state.trendDraftPromptId;
      return `<label class="prompt-picker-card ${selected?'is-selected':''}"><input type="radio" name="trendPromptChoice" data-trend-prompt-choice="${escapeHtml(id)}" ${selected?'checked':''}><span class="prompt-picker-card-image">${image?`<img data-fpl-src="${escapeHtml(image)}" alt="" loading="lazy" decoding="async">`:'<span>✦</span>'}</span><span class="prompt-picker-card-copy"><strong>${escapeHtml(prompt.title||'Untitled prompt')}</strong><small>${escapeHtml(prompt.type)} · #${escapeHtml(id)}</small></span></label>`;
    }).join(''):'<div class="empty-state">No published prompts found.</div>';
    $('#trendPromptCount').textContent=state.trendDraftPromptId?'1 card selected':'Choose one card';
  }
  function openTrendPromptPicker(){
    state.trendDraftPromptId=$('#trendPromptId').value||'';
    $('#trendPromptSearch').value='';$('#trendPromptType').value='all';renderTrendingPromptChoices();$('#trendPromptPickerDialog').showModal();
  }
  $('#chooseTrendPromptBtn')?.addEventListener('click',openTrendPromptPicker);
  $('#closeTrendPromptPickerBtn')?.addEventListener('click',()=>$('#trendPromptPickerDialog').close());
  $('#cancelTrendPromptPickerBtn')?.addEventListener('click',()=>$('#trendPromptPickerDialog').close());
  $('#trendPromptSearch')?.addEventListener('input',renderTrendingPromptChoices);
  $('#trendPromptType')?.addEventListener('change',renderTrendingPromptChoices);
  $('#trendPromptChoices')?.addEventListener('change',event=>{
    const radio=event.target.closest('[data-trend-prompt-choice]');if(!radio)return;
    state.trendDraftPromptId=radio.dataset.trendPromptChoice;renderTrendingPromptChoices();
  });
  $('#applyTrendPromptPickerBtn')?.addEventListener('click',()=>{
    const prompt=resolveTrendPrompt(state.trendDraftPromptId);if(!prompt)return;
    $('#trendPromptId').value=String(prompt.id);$('#trendTitle').value=prompt.title||'';
    $('#trendSubtitle').value=trendPromptDescription(prompt);
    const image=prompt.thumbnail_url||prompt.image_url||'';$('#trendImage').value=image;
    $('#trendImagePreview').textContent=image?'Using selected prompt thumbnail.':'Selected prompt has no image.';
    $('#trendUrl').value=`prompt.html?id=${encodeURIComponent(prompt.id)}`;
    $('#trendPromptPickerDialog').close();
  });
  $('#clearTrendPromptBtn')?.addEventListener('click',()=>{
    $('#trendPromptId').value='';state.trendDraftPromptId='';
    $('#trendSelectedPromptLabel').textContent='No existing prompt selected';
    if(activeTrendingIndex>=0&&!normaliseTrendingCards(state.siteSettings?.trendingCards)[activeTrendingIndex]?.fixed){
      $('#trendUrl').value='#latest';
    }
  });
  $('#trendImageFile')?.addEventListener('change',()=>{
    const file=$('#trendImageFile').files[0];if(file)$('#trendImagePreview').textContent=`${file.name} · ${(file.size/1024/1024).toFixed(2)} MB · Will upload when saved`;
  });
  async function loadTrendingManager(){
    const host=$('#trendingManagementGrid');if(!host)return;host.innerHTML='<div class="loading-row">Loading trending cards…</div>';
    try{
      const {cards}=await readSiteSettings();state.siteSettings={...(state.siteSettings||{}),trendingCards:cards};
      host.innerHTML=cards.map((card,index)=>{
        const prompt=card.promptId?resolveTrendPrompt(card.promptId):null;
        const image=card.image||(prompt?.thumbnail_url||prompt?.image_url||'');
        const title=card.title||prompt?.title||'Untitled trending card';
        const subtitle=card.subtitle||trendPromptDescription(prompt)||'No description';
        return `<article class="trend-manage-card ${index===0?'trend-manage-card-fixed':''}">
          <span class="trend-manage-number">${String(index+1).padStart(2,'0')}</span>
          <span class="trend-manage-thumb">${image?`<img data-fpl-src="${escapeHtml(image)}" alt="${escapeHtml(title)}" loading="lazy" decoding="async" width="640" height="360">`:'<span class="trend-thumb-placeholder">✦</span>'}</span>
          <span class="trend-manage-copy"><strong>${escapeHtml(title)}</strong><small>${escapeHtml(subtitle)}</small><em>${index===0?'Fixed first position · Edit card →':'Edit card →'}</em></span>
          <button type="button" class="btn btn-outline btn-small trend-edit-action" data-trend-index="${index}">Edit</button>
          ${index===0?'':'<button type="button" class="btn btn-quiet btn-small trend-remove-action" data-remove-trend-index="'+index+'">Remove</button>'}
        </article>`;
      }).join('');
      $$('[data-trend-index]',host).forEach(btn=>btn.addEventListener('click',()=>openTrendingEditor(Number(btn.dataset.trendIndex),cards)));
      $$('[data-remove-trend-index]',host).forEach(btn=>btn.addEventListener('click',()=>removeTrendingCard(Number(btn.dataset.removeTrendIndex))));
    }catch(error){host.innerHTML=`<div class="content-card empty-state">${escapeHtml(error.message||'Could not load trending cards.')}</div>`;}
  }
  function openTrendingEditor(index=-1,cards=null){
    const list=cards||normaliseTrendingCards(state.siteSettings?.trendingCards);
    const isNew=index<0;const card=isNew?{title:'',subtitle:'',image:'',url:'#latest',promptId:'',key:''}:list[index];
    activeTrendingIndex=index;state.trendDraftPromptId=String(card.promptId||'');state.trendOriginalImageUrl=card.image||'';
    const fixed=!isNew&&index===0;
    $('#trendEditHeading').textContent=isNew?'Add new trending card':`Edit Trending Card ${index+1}`;
    $('#trendEditSubheading').textContent=fixed?'Sapua is permanently fixed at position 1. You can edit its title, description and thumbnail.':'Select an existing prompt card or create a custom trending card.';
    $('#trendCardKey').value=card.key||'';$('#trendTitle').value=card.title||'';$('#trendSubtitle').value=card.subtitle||'';
    $('#trendImage').value=card.image||'';$('#trendImageFile').value='';$('#trendImagePreview').textContent=card.image?'Current thumbnail is set.':'No thumbnail uploaded.';
    $('#trendUrl').value=fixed?'sapua.html':(card.url||'#latest');$('#trendPromptId').value=card.promptId||'';
    $('#trendPromptSelectionArea').hidden=fixed;$('#trendSapuaLockNote').hidden=!fixed;$('#trendUrlField').hidden=fixed;
    const prompt=card.promptId?resolveTrendPrompt(card.promptId):null;
    $('#trendSelectedPromptLabel').textContent=prompt?`${prompt.title} · ${prompt.type}`:'No existing prompt selected';
    setMessage($('#trendEditMessage'),'');$('#trendingEditDialog').showModal();
  }
  async function saveTrendingCard(event){
    event.preventDefault();const submit=$('#trendEditForm button[type="submit"]');submit.disabled=true;
    try{
      const {settings,cards}=await readSiteSettings();
      const isNew=activeTrendingIndex<0;const isSapua=!isNew&&activeTrendingIndex===0;
      let image=$('#trendImage').value.trim();const file=$('#trendImageFile').files[0];if(file)image=await uploadPublicImage(file);
      const promptId=$('#trendPromptId').value||'';const prompt=promptId?resolveTrendPrompt(promptId):null;
      const title=$('#trendTitle').value.trim();const subtitle=$('#trendSubtitle').value.trim();
      if(!title)throw new Error('Enter a card title.');
      if(!image&&prompt)image=prompt.thumbnail_url||prompt.image_url||'';
      if(!image)throw new Error('Upload a thumbnail or select an existing prompt card with an image.');
      let url=isSapua?'sapua.html':$('#trendUrl').value.trim();
      if(!isSapua&&!url)url=prompt?`prompt.html?id=${encodeURIComponent(prompt.id)}`:'#latest';
      if(isNew){cards.splice(1,0,{key:`trend-${Date.now()}`,title,subtitle,image,url,promptId:prompt?Number(prompt.id):null});}
      else cards[activeTrendingIndex]={...cards[activeTrendingIndex],title,subtitle,image,url,promptId:prompt?Number(prompt.id):null,...(isSapua?{key:'sapua',kind:'sapua',fixed:true,url:'sapua.html'}:{})};
      cards[0]={...cards[0],key:'sapua',kind:'sapua',fixed:true,url:'sapua.html'};
      const {error}=await client.from('site_settings').upsert({id:1,settings:{...settings,trendingCards:cards},updated_at:new Date().toISOString()},{onConflict:'id'});if(error)throw error;
      $('#trendingEditDialog').close();toast(isNew?'New trending card added.':'Trending card saved.');await loadTrendingManager();
    }catch(error){setMessage($('#trendEditMessage'),error.message||'Could not save trending card.',true);}finally{submit.disabled=false;}
  }
  $('#closeTrendDialog')?.addEventListener('click',()=>$('#trendingEditDialog').close());
  $('#cancelTrendEdit')?.addEventListener('click',()=>$('#trendingEditDialog').close());
  $('#trendEditForm')?.addEventListener('submit',saveTrendingCard);
  $('#addTrendingCardBtn')?.addEventListener('click',()=>openTrendingEditor(-1));
  async function removeTrendingCard(index){
    if(index===0){toast('The Sapua Trending card is fixed in the first position and cannot be removed.',true);return;}
    const {settings,cards}=await readSiteSettings();const item=cards[index];if(!item||!confirm(`Remove trending card "${item.title||'Untitled'}"?`))return;
    cards.splice(index,1);
    const {error}=await client.from('site_settings').upsert({id:1,settings:{...settings,trendingCards:cards},updated_at:new Date().toISOString()},{onConflict:'id'});
    if(error)toast(error.message,true);else{toast('Trending card removed.');loadTrendingManager();}
  }

  async function loadSapuaItems(){
    const host=$('#sapuaAdminGrid');if(!host)return;
    host.innerHTML='<div class="loading-row">Loading Sapua cards…</div>';
    try{
      const {data,error}=await client.from('sapua_items').select('*').order('sort_order',{ascending:true}).order('id',{ascending:true});
      if(error)throw error;
      if(!data?.length){
        const starterPrompts = [
          ['Sapua Funny Expressions','Funny Sapua character reactions and expressions.','Create a 10-second vertical 9:16 video of Sapua, the same green snake with a yellow belly, making three funny facial expressions: curious, shocked, then cheeky. Preserve the exact reference character identity, smooth natural movement, clean background, and finish with a playful pose.'],
          ['Sapua Jungle Adventure','A playful Sapua moment in a lush jungle.','Create a 10-second vertical 9:16 video featuring the exact Sapua snake reference in a bright lush jungle. Sapua looks around curiously, notices a moving leaf, reacts with a funny surprised expression, then smiles at the camera. Keep the same green body, yellow belly, face and proportions.'],
          ['Sapua Dance Moment','A short, cheerful Sapua dance.','Create a 10-second vertical 9:16 video of the exact Sapua snake character doing a small funny rhythmic dance. Use gentle body sways and expressive head movement while keeping the green body, yellow belly, face and identity unchanged. End on a cheerful pose.'],
          ['Sapua Surprise Reaction','Sapua reacts to a funny surprise.','Create a 10-second vertical 9:16 comedy video with the exact Sapua snake reference. Sapua hears an unexpected sound, turns quickly, opens its eyes wide in surprise, then gives a funny relieved smile. Preserve all character details and use natural motion.'],
          ['Sapua Friendly Greeting','A friendly greeting from Sapua.','Create a 10-second vertical 9:16 video of the exact Sapua snake character greeting the viewer. Sapua leans toward the camera, gives a friendly expressive nod and a small wave-like body gesture, then smiles. Preserve character identity and proportions.'],
          ['Sapua Comedy Reaction','A quick comedy reaction clip.','Create a 10-second vertical 9:16 comedy clip featuring the exact Sapua snake reference. Sapua tries to look serious, gets distracted, makes an exaggerated funny face, then returns to a confident smile. Keep the same green body, yellow belly and face throughout.']
        ];
        const starters = starterPrompts.map((entry,index)=>({
          title:entry[0], description:entry[1], image_url:DEFAULT_SAPUA_IMAGE_URL,
          video_url:DEFAULT_SAPUA_VIDEO_URL, thumbnail_url:DEFAULT_SAPUA_IMAGE_URL,
          about_text:DEFAULT_SAPUA_ABOUT, prompt_text:entry[2],
          sort_order:index+1, is_published:true
        }));
        const {data:seeded,error:seedError}=await client.from('sapua_items').insert(starters).select('*');
        if(seedError)throw seedError;
        data=seeded||[];
      }
      host.innerHTML=data?.length?data.map(item=>{const scheduled=item.is_published&&isScheduledFuture(item.publish_at);return `<article class="sapua-admin-card">
        <img data-fpl-src="${escapeHtml(item.thumbnail_url || item.image_url)}" alt="" loading="lazy" decoding="async" onerror="this.style.opacity=.15">
        <div><strong>${escapeHtml(item.title)}</strong><small>${scheduled?'Scheduled':(item.is_published?'Published':'Draft')} · ${escapeHtml(item.description||'')}</small>
        ${scheduled?`<span class="scheduled-badge">Scheduled · ${escapeHtml(formatScheduleLabel(item.publish_at))}</span>`:''}
        <div class="sapua-admin-actions"><button type="button" data-sapua-edit="${item.id}">Edit</button><button type="button" data-sapua-delete="${item.id}">Delete</button></div></div></article>`;}).join(''):'<div class="content-card empty-state">No Sapua cards yet. Use Add Sapua card to create the first one.</div>';
      $$('[data-sapua-edit]',host).forEach(b=>b.addEventListener('click',()=>editSapuaItem(data.find(x=>String(x.id)===b.dataset.sapuaEdit))));
      $$('[data-sapua-delete]',host).forEach(b=>b.addEventListener('click',()=>deleteSapuaItem(b.dataset.sapuaDelete)));
    }catch(error){host.innerHTML=`<div class="content-card empty-state">${escapeHtml(error.message)}<br>Run supabase/sapua-collection-migration.sql in Supabase SQL Editor.</div>`;}
  }
  const DEFAULT_SAPUA_TITLE = 'Sapua Video Prompt';
  const DEFAULT_SAPUA_VIDEO_URL = 'https://www.instagram.com/reel/DfHvhxiscEb/';
  const DEFAULT_SAPUA_IMAGE_URL = 'https://freepromptlibraryai.pages.dev/assets/sapua-character-reference.webp';
  const DEFAULT_SAPUA_ABOUT = `ENGLISH
1. Watch the video first.
2. Download the Sapua character photo shown above.
3. Copy the video prompt below.
4. Open the Google Flow AI app, or search for Flow AI in Chrome.
5. Start a new project, choose Video, set the aspect ratio to 9:16, and set the duration to 10 seconds.
6. Select the Sapua photo and paste the copied prompt.
7. Wait for the video to finish generating.
8. Open the video in any editing app, add funny clips or sound effects if you like, and export it.

HINDI
1. सबसे पहले ऊपर दिया गया वीडियो देखें।
2. उसके बाद ऊपर दी गई Sapua की फोटो डाउनलोड करें।
3. अब नीचे दिया गया Video Prompt कॉपी करें।
4. Google Flow AI ऐप खोलें या Chrome में Flow AI सर्च करें।
5. New Project में जाकर Video चुनें, Aspect Ratio 9:16 रखें और Duration 10 सेकंड सेट करें।
6. Sapua की फोटो चुनें और कॉपी किया हुआ Prompt पेस्ट करें।
7. थोड़ी देर इंतज़ार करें; आपका वीडियो बन जाएगा।
8. वीडियो को किसी भी Editing App में खोलें, चाहें तो Funny Clips या Sound Effects जोड़ें और Export कर लें।`;
  const DEFAULT_SAPUA_PROMPT = `Use the uploaded Sapua character image as the exact character reference. Create a 10-second vertical 9:16 video. Preserve the same green snake body, yellow belly, face, large expressive eyes, and overall character identity. Animate natural head movement, lively facial reactions, and small expressive gestures. Keep the character centered and maintain consistent proportions, colors, and appearance throughout the video. Use smooth, believable motion and a clean, softly blurred outdoor background. Start immediately with an engaging action and finish with a clear ending. Do not redesign the character, add captions or logos, or introduce extra characters.`;
  function renderSapuaContentSections(sections=[]){
    const host=$('#sapuaContentSectionsList'); if(!host)return;
    host.innerHTML='';
    (Array.isArray(sections)?sections:[]).forEach((section,index)=>{
      const card=document.createElement('div');card.className='sapua-content-section-editor';
      card.innerHTML=`<div class="sapua-content-section-top"><strong>Section ${index+1}</strong><button type="button" class="btn btn-danger btn-small sapua-remove-content-section">Remove</button></div>
        <label>Section heading<input class="sapua-section-heading" maxlength="160" placeholder="Write a large section heading"></label>
        <label>Description<textarea class="sapua-section-description" rows="3" placeholder="Write the section information / About text"></textarea></label>
        <div class="sapua-section-link-panel"><strong>Clickable heading link</strong><small>Enter a heading and its URL. On the website, only the heading will appear as a clickable link; the URL itself will stay hidden.</small><div class="sapua-section-link-grid"><label>Link heading<input class="sapua-section-link-title" maxlength="120" placeholder="e.g. Watch the full tutorial"></label><label>Link URL<input class="sapua-section-link-url" type="url" maxlength="1000" placeholder="https://…"></label></div></div>
        <div class="sapua-section-video-panel"><strong>Video box (optional)</strong><small>Paste a YouTube, Instagram Reel or MP4 link. It will appear as an embedded video box on the website.</small><label>Video URL<input class="sapua-section-video-url" type="url" maxlength="1000" placeholder="https://…"></label></div>
        <label>Upload section photo (optional)<input class="sapua-section-image-file" type="file" accept="image/jpeg,image/png,image/webp,image/avif"><small>Choose JPG, PNG, WebP or AVIF. Maximum 5 MB.</small></label>
        <img class="sapua-section-image-preview" alt="Section image preview" loading="eager" decoding="async" hidden>
        <input class="sapua-section-image-url" type="hidden">
      `;
      $('.sapua-section-heading',card).value=section.heading||'';
      $('.sapua-section-description',card).value=section.description||'';
      $('.sapua-section-link-title',card).value=section.link_title||'';
      $('.sapua-section-link-url',card).value=section.link_url||'';
      $('.sapua-section-video-url',card).value=section.video_url||'';
      $('.sapua-section-image-url',card).value=section.image_url||'';
      const preview=$('.sapua-section-image-preview',card);
      if(section.image_url){preview.loading='eager';preview.decoding='async';preview.src=section.image_url;preview.hidden=false;}
      host.appendChild(card);
    });
  }
  $('#addSapuaContentSection').addEventListener('click',()=>{
    const current=[...$$('.sapua-content-section-editor',$('#sapuaContentSectionsList'))].map(row=>({
      heading:$('.sapua-section-heading',row).value,
      description:$('.sapua-section-description',row).value,
      link_title:$('.sapua-section-link-title',row).value,
      link_url:$('.sapua-section-link-url',row).value,
      video_url:$('.sapua-section-video-url',row).value,
      image_url:$('.sapua-section-image-url',row).value
    }));
    current.push({});renderSapuaContentSections(current);
    const rows=$$('.sapua-content-section-editor',$('#sapuaContentSectionsList'));rows[rows.length-1]?.scrollIntoView({block:'nearest',behavior:'smooth'});
  });
  $('#sapuaContentSectionsList').addEventListener('click',event=>{
    const remove=event.target.closest('.sapua-remove-content-section');if(!remove)return;
    remove.closest('.sapua-content-section-editor').remove();
    $$('.sapua-content-section-editor',$('#sapuaContentSectionsList')).forEach((row,i)=>{$('.sapua-content-section-top strong',row).textContent=`Section ${i+1}`;});
  });
  $('#sapuaContentSectionsList').addEventListener('change',event=>{
    const input=event.target.closest('.sapua-section-image-file');if(!input)return;
    const file=input.files?.[0];if(!file)return;
    const row=input.closest('.sapua-content-section-editor'),preview=$('.sapua-section-image-preview',row);
    if(file.size>5*1024*1024){setMessage($('#sapuaEditorMessage'),'Section image must be 5 MB or smaller.',true);input.value='';return;}
    preview.loading='eager';preview.decoding='async';preview.src=URL.createObjectURL(file);preview.hidden=false;
  });
  function openSapuaEditor(item=null){
    $('#sapuaEditorForm').reset();$('#sapuaRecordId').value=item?.id||'';
    $('#sapuaEditorHeading').textContent=item?'Edit Sapua card':'Add Sapua card';
    $('#sapuaTitle').value=item?.title||DEFAULT_SAPUA_TITLE;
    $('#sapuaSeoTitleEn').value=item?.seo_title_en||'';
    $('#sapuaSeoTitleHi').value=item?.seo_title_hi||'';
    $('#sapuaSeoDescriptionEn').value=item?.seo_description_en||'';
    $('#sapuaSeoDescriptionHi').value=item?.seo_description_hi||'';
    $('#sapuaSeoSearchPhrases').value=item?.seo_search_phrases||'';
    $('#sapuaDescription').value=item?.description||'Create a funny Sapua video with Google Flow AI.';
    $('#sapuaImage').value=item?.image_url||DEFAULT_SAPUA_IMAGE_URL;
    $('#sapuaImageFile').value='';$('#sapuaThumbnailFile').value='';
    $('#sapuaImagePreview').loading='eager';$('#sapuaImagePreview').decoding='async';$('#sapuaImagePreview').src=item?.image_url||DEFAULT_SAPUA_IMAGE_URL;$('#sapuaImagePreview').hidden=false;
    $('#sapuaThumbnailPreview').loading='eager';$('#sapuaThumbnailPreview').decoding='async';$('#sapuaThumbnailPreview').src=item?.thumbnail_url||DEFAULT_SAPUA_IMAGE_URL;$('#sapuaThumbnailPreview').hidden=false;
    $('#sapuaVideo').value=item?.video_url||DEFAULT_SAPUA_VIDEO_URL;
    $('#sapuaThumbnail').value=item?.thumbnail_url||DEFAULT_SAPUA_IMAGE_URL;
    $('#sapuaAbout').value=item?.about_text||DEFAULT_SAPUA_ABOUT;
    $('#sapuaPrompt').value=item?.prompt_text||DEFAULT_SAPUA_PROMPT;
    setSapuaPrompt2Visible(Boolean(item?.prompt_text_2&&String(item.prompt_text_2).trim()),item?.prompt_text_2||'');
    renderSapuaContentSections(item?.content_sections||[]);
    $('#sapuaPublished').checked=item?item.is_published!==false:false;
    if($('#sapuaPublishAt')) $('#sapuaPublishAt').value=toLocalDateTimeInput(item?.publish_at);
    updateScheduleHint('#sapuaPublishAt','#sapuaPublishAtHint',$('#sapuaPublished').checked);
    setMessage($('#sapuaEditorMessage'),'');
    state.sapuaAutoDraftId=item&&!item.is_published?Number(item.id):null;
    sapuaAutoDraftSortOrder=item?Number(item.sort_order??0):null;
    sapuaAutoActive=!item||!item.is_published;
    setAutosaveStatus('#sapuaAutosaveStatus',sapuaAutoActive?'Auto-draft ON':'','');
    const sapuaDialog=$('#sapuaEditorDialog');
    if(sapuaDialog.parentElement!==document.body) document.body.appendChild(sapuaDialog);
    sapuaDialog.showModal();
    if(!item) restoreSapuaBackupIfAny();
  }
  function bindSapuaImagePreview(inputSelector,previewSelector){
    $(inputSelector).addEventListener('change',()=>{
      const file=$(inputSelector).files?.[0];if(!file)return;
      if(file.size>5*1024*1024){setMessage($('#sapuaEditorMessage'),'Image must be 5 MB or smaller.',true);$(inputSelector).value='';return;}
      const preview=$(previewSelector);preview.loading='eager';preview.decoding='async';preview.src=URL.createObjectURL(file);preview.hidden=false;
    });
  }
  bindSapuaImagePreview('#sapuaImageFile','#sapuaImagePreview');
  bindSapuaImagePreview('#sapuaThumbnailFile','#sapuaThumbnailPreview');
  if($('#sapuaPublishAt')){
    const syncSapuaSchedule=()=>{
      const iso=fromLocalDateTimeInput($('#sapuaPublishAt').value);
      if(iso&&isScheduledFuture(iso)&&!$('#sapuaPublished').checked) $('#sapuaPublished').checked=true;
      updateScheduleHint('#sapuaPublishAt','#sapuaPublishAtHint',$('#sapuaPublished').checked);
    };
    $('#sapuaPublishAt').addEventListener('change',syncSapuaSchedule);
    $('#sapuaPublishAt').addEventListener('input',syncSapuaSchedule);
    $('#sapuaPublished').addEventListener('change',()=>updateScheduleHint('#sapuaPublishAt','#sapuaPublishAtHint',$('#sapuaPublished').checked));
    $('#clearSapuaPublishAtBtn')?.addEventListener('click',()=>{
      $('#sapuaPublishAt').value='';
      updateScheduleHint('#sapuaPublishAt','#sapuaPublishAtHint',$('#sapuaPublished').checked);
    });
  }
  // Keep the Sapua editor open until an explicit Close or Cancel action.
  $('#sapuaEditorDialog').addEventListener('cancel',event=>event.preventDefault());
  function editSapuaItem(item){openSapuaEditor(item);}
  async function closeSapuaEditor(saved=false){
    clearTimeout(sapuaAutoTimer);
    clearTimeout(sapuaBackupTimer);
    const isDraftFlow=sapuaAutoActive;
    const hasDraftText=hasMeaningfulSapuaDraft();
    let savedToDraft=false;
    if(!saved&&isDraftFlow&&hasDraftText){
      await saveSapuaDraftNow();
      savedToDraft=true;
    }
    sapuaAutoActive=false;
    state.sapuaAutoDraftId=null;
    sapuaAutoDraftSortOrder=null;
    setAutosaveStatus('#sapuaAutosaveStatus','','');
    $('#sapuaEditorDialog').close();
    if(savedToDraft){
      toast('Saved in Sapua Draft — it stays there until you delete it.');
      loadSapuaItems();
    }
  }
  function setSapuaPrompt2Visible(show, value = null) {
    const wrap = $('#sapuaPrompt2Wrap');
    const addBtn = $('#addSapuaPrompt2Btn');
    const field = $('#sapuaPrompt2');
    if (value !== null && field) field.value = value;
    if (wrap) wrap.hidden = !show;
    if (addBtn) addBtn.hidden = Boolean(show);
  }
  $('#addSapuaPrompt2Btn')?.addEventListener('click', () => {
    setSapuaPrompt2Visible(true);
    $('#sapuaPrompt2')?.focus();
    scheduleSapuaAutosave();
  });
  $('#removeSapuaPrompt2Btn')?.addEventListener('click', () => {
    if (($('#sapuaPrompt2')?.value || '').trim() && !window.confirm('Remove Part / Clip 2 prompt text?')) return;
    setSapuaPrompt2Visible(false, '');
    scheduleSapuaAutosave();
  });
  $('#sapuaEditorForm').addEventListener('input',()=>scheduleSapuaAutosave());
  $('#sapuaEditorForm').addEventListener('change',()=>scheduleSapuaAutosave());
  $('#addSapuaItemBtn').addEventListener('click',()=>openSapuaEditor());
  $('#closeSapuaDialog').addEventListener('click',()=>closeSapuaEditor(false));
  $('#cancelSapuaEdit').addEventListener('click',()=>closeSapuaEditor(false));
  $('#sapuaEditorForm').addEventListener('submit',async e=>{
    e.preventDefault();clearTimeout(sapuaAutoTimer);clearTimeout(sapuaBackupTimer);sapuaAutoActive=false;const btn=e.submitter;btn.disabled=true;
    try{
      let imageUrl=$('#sapuaImage').value.trim();
      let thumbnailUrl=$('#sapuaThumbnail').value.trim();
      const imageFile=$('#sapuaImageFile').files?.[0];
      const thumbnailFile=$('#sapuaThumbnailFile').files?.[0];
      if(imageFile){setMessage($('#sapuaEditorMessage'),'Uploading Sapua photo…');imageUrl=await uploadPublicImage(imageFile);$('#sapuaImage').value=imageUrl;}
      if(thumbnailFile){setMessage($('#sapuaEditorMessage'),'Uploading video thumbnail…');thumbnailUrl=await uploadPublicImage(thumbnailFile);$('#sapuaThumbnail').value=thumbnailUrl;}
      if(!imageUrl)throw new Error('Please upload a Sapua photo.');
      if(!thumbnailUrl)thumbnailUrl=imageUrl;
      const contentSections=[];
      const sectionRows=$$('.sapua-content-section-editor',$('#sapuaContentSectionsList'));
      for(let i=0;i<sectionRows.length;i++){
        const row=sectionRows[i],heading=$('.sapua-section-heading',row).value.trim();
        const description=$('.sapua-section-description',row).value.trim();
        const linkTitle=$('.sapua-section-link-title',row).value.trim();
        const linkUrl=$('.sapua-section-link-url',row).value.trim();
        const sectionVideoUrl=$('.sapua-section-video-url',row).value.trim();
        let sectionImage=$('.sapua-section-image-url',row).value.trim();
        const sectionFile=$('.sapua-section-image-file',row).files?.[0];
        if(sectionFile){setMessage($('#sapuaEditorMessage'),`Uploading section ${i+1} photo…`);sectionImage=await uploadPublicImage(sectionFile);}
        if(linkUrl&&!/^https?:\/\//i.test(linkUrl))throw new Error(`Section ${i+1}: link must start with https:// or http://`);
        if(sectionVideoUrl&&!/^https?:\/\//i.test(sectionVideoUrl))throw new Error(`Section ${i+1}: video link must start with https:// or http://`);
        if(heading||description||linkTitle||linkUrl||sectionVideoUrl||sectionImage){
          if(!heading)throw new Error(`Please add a heading to section ${i+1}.`);
          if(linkTitle&&!linkUrl)throw new Error(`Please add a URL for the link in section ${i+1}.`);
          if(linkUrl&&!linkTitle)throw new Error(`Please add a clickable heading for the link in section ${i+1}.`);
          contentSections.push({heading,description,link_title:linkTitle,link_url:linkUrl,video_url:sectionVideoUrl,image_url:sectionImage});
        }
      }
      const record={title:$('#sapuaTitle').value.trim(),description:$('#sapuaDescription').value.trim(),seo_title_en:$('#sapuaSeoTitleEn').value.trim(),seo_title_hi:$('#sapuaSeoTitleHi').value.trim(),seo_description_en:$('#sapuaSeoDescriptionEn').value.trim(),seo_description_hi:$('#sapuaSeoDescriptionHi').value.trim(),seo_search_phrases:$('#sapuaSeoSearchPhrases').value.trim(),image_url:imageUrl,video_url:$('#sapuaVideo').value.trim(),thumbnail_url:thumbnailUrl,about_text:$('#sapuaAbout').value.trim()||DEFAULT_SAPUA_ABOUT,prompt_text:$('#sapuaPrompt').value.trim()||DEFAULT_SAPUA_PROMPT,prompt_text_2:($('#sapuaPrompt2')?.value||'').trim(),content_sections:contentSections,is_published:$('#sapuaPublished').checked,publish_at:fromLocalDateTimeInput($('#sapuaPublishAt')?.value)};
      const id=$('#sapuaRecordId').value;
      let query;
      if(id){
        // Editing a card keeps its current position in the collection.
        query=client.from('sapua_items').update(record).eq('id',id);
      }else{
        // New Sapua cards always receive an order value before every existing card.
        const {data:firstItem,error:orderError}=await client.from('sapua_items').select('sort_order').order('sort_order',{ascending:true}).order('id',{ascending:true}).limit(1).maybeSingle();
        if(orderError)throw orderError;
        record.sort_order=firstItem ? Number(firstItem.sort_order ?? 0)-1 : 0;
        query=client.from('sapua_items').insert(record);
      }
      const {error}=await query;if(error)throw error;
      clearSapuaLocalBackup();
      const sapuaScheduled=record.is_published&&isScheduledFuture(record.publish_at);
      await closeSapuaEditor(true);toast(sapuaScheduled?`Sapua card scheduled! Auto-publishes on ${formatScheduleLabel(record.publish_at)}.`:'Sapua card saved.');loadSapuaItems();
    }catch(error){
      if(!$('#sapuaRecordId').value||!$('#sapuaPublished').checked)sapuaAutoActive=true;
      setMessage($('#sapuaEditorMessage'),error.message||'Could not save Sapua card.',true);
    }finally{btn.disabled=false;}
  });
  async function deleteSapuaItem(id){
    if(!confirm('Delete this Sapua card?'))return;
    const {error}=await client.from('sapua_items').delete().eq('id',id);
    if(error)toast(error.message,true);else{
      try{
        const raw=localStorage.getItem(SAPUA_DRAFT_BACKUP_KEY);
        if(raw&&String(JSON.parse(raw)?.id)===String(id)) clearSapuaLocalBackup();
      }catch(_){}
      toast('Sapua card deleted.');loadSapuaItems();
    }
  }

  function renderSapuaHowToAdminPreview(settings = DEFAULT_SAPUA_HOW_TO_USE) {
    $('#sapuaHowToPreviewTitle').textContent = settings.title || DEFAULT_SAPUA_HOW_TO_USE.title;
    $('#sapuaHowToPreviewIntro').textContent = settings.intro || DEFAULT_SAPUA_HOW_TO_USE.intro;
    const steps = Array.isArray(settings.steps) && settings.steps.length ? settings.steps : DEFAULT_SAPUA_HOW_TO_USE.steps;
    $('#sapuaHowToPreviewSteps').innerHTML = steps.map((step,index) => `<article class="sapua-howto-preview-card"><b>${index+1}</b><strong>${escapeHtml(step.title||`Step ${index+1}`)}</strong><p>${escapeHtml(step.description||'')}</p></article>`).join('');
  }
  function fillSapuaHowToForm(settings = DEFAULT_SAPUA_HOW_TO_USE) {
    $('#sapuaHowToAdminTitle').value = settings.title || DEFAULT_SAPUA_HOW_TO_USE.title;
    $('#sapuaHowToAdminIntro').value = settings.intro || DEFAULT_SAPUA_HOW_TO_USE.intro;
    const steps = Array.isArray(settings.steps) && settings.steps.length ? settings.steps : DEFAULT_SAPUA_HOW_TO_USE.steps;
    $('#sapuaHowToStepFields').innerHTML = steps.map((step,index) => `<article class="sapua-howto-step-editor"><div class="sapua-howto-step-editor-title"><b>STEP ${index+1}</b></div><label>Step heading<input class="sapua-how-step-title" maxlength="100" value="${escapeHtml(step.title||'')}" required></label><label>Step description<textarea class="sapua-how-step-description" rows="2" maxlength="400">${escapeHtml(step.description||'')}</textarea></label></article>`).join('');
  }
  async function readSiteSettingsFresh() {
    const {data,error}=await client.from('site_settings').select('settings').eq('id',1).maybeSingle();
    if(error)throw error;
    return data?.settings||{};
  }
  async function loadSapuaHowToSettings() {
    try {
      const current=await readSiteSettingsFresh();
      const saved={...DEFAULT_SAPUA_HOW_TO_USE,...(current.sapuaHowToUse||{})};
      if(!Array.isArray(saved.steps)||!saved.steps.length)saved.steps=DEFAULT_SAPUA_HOW_TO_USE.steps;
      state.sapuaHowToSettings=saved;
      renderSapuaHowToAdminPreview(saved);
      fillSapuaHowToForm(saved);
      setMessage($('#sapuaHowToAdminMessage'),'Sapua How to Use settings loaded.');
    } catch(error) { setMessage($('#sapuaHowToAdminMessage'),error.message||'Could not load Sapua How to Use settings.',true); }
  }
  function openSapuaHowToEditor() {
    fillSapuaHowToForm(state.sapuaHowToSettings||DEFAULT_SAPUA_HOW_TO_USE);
    setMessage($('#sapuaHowToAdminMessage'));
    $('#sapuaHowToDialog').showModal();
  }
  $('#openSapuaHowToDialog').addEventListener('click',openSapuaHowToEditor);
  $('#closeSapuaHowToDialog').addEventListener('click',()=>$('#sapuaHowToDialog').close());
  $('#cancelSapuaHowToDialog').addEventListener('click',()=>$('#sapuaHowToDialog').close());
  $('#sapuaHowToForm').addEventListener('submit',async event=>{
    event.preventDefault();
    const button=$('#saveSapuaHowToBtn');button.disabled=true;
    setMessage($('#sapuaHowToAdminMessage'),'Saving Sapua How to Use…');
    try {
      const current=await readSiteSettingsFresh();
      const sapuaHowToUse={
        title:$('#sapuaHowToAdminTitle').value.trim()||DEFAULT_SAPUA_HOW_TO_USE.title,
        intro:$('#sapuaHowToAdminIntro').value.trim(),
        steps:$$('#sapuaHowToStepFields .sapua-howto-step-editor').map((row,index)=>({
          title:$('.sapua-how-step-title',row).value.trim()||`Step ${index+1}`,
          description:$('.sapua-how-step-description',row).value.trim()
        }))
      };
      if(!sapuaHowToUse.steps.length)throw new Error('Add at least one How to Use step.');
      const settings={...current,sapuaHowToUse};
      const {error}=await client.from('site_settings').upsert({id:1,settings,updated_at:new Date().toISOString()},{onConflict:'id'});
      if(error)throw error;
      state.sapuaHowToSettings=sapuaHowToUse;
      renderSapuaHowToAdminPreview(sapuaHowToUse);
      setMessage($('#sapuaHowToAdminMessage'),'Sapua How to Use saved successfully.');
      toast('Sapua How to Use saved.');
      $('#sapuaHowToDialog').close();
    } catch(error) { setMessage($('#sapuaHowToAdminMessage'),error.message||'Could not save Sapua How to Use.',true); }
    finally { button.disabled=false; }
  });

  async function loadSocialSectionSettings(){
    const message=$('#socialSectionSettingsMessage');
    try{
      const {data,error}=await client.from('site_settings').select('settings').eq('id',1).maybeSingle();
      if(error)throw error;
      const saved=data?.settings||{};
      const social=mergeSettings(defaultHomepageSettings.socialSection,saved.socialSection);
      $('#socialSectionHeading').value=social.title||defaultHomepageSettings.socialSection.title;
      $('#socialSectionDescription').value=social.description||defaultHomepageSettings.socialSection.description;
      state.siteSettings={...defaultHomepageSettings,...saved,socialSection:social};
      setMessage(message,'Social Media section settings loaded.');
    }catch(error){setMessage(message,error.message||'Could not load Social Media section settings.',true);}
  }

  $('#socialSectionSettingsForm')?.addEventListener('submit',async event=>{
    event.preventDefault();
    const button=$('#saveSocialSectionSettingsBtn');
    button.disabled=true;
    setMessage($('#socialSectionSettingsMessage'),'Saving Social Media section…');
    try{
      // Re-read the current JSON so this small editor never overwrites homepage,
      // trending, social links, buttons or custom section settings.
      const {data,error}=await client.from('site_settings').select('settings').eq('id',1).maybeSingle();
      if(error)throw error;
      const current=data?.settings||{};
      const socialSection={
        title:$('#socialSectionHeading').value.trim()||defaultHomepageSettings.socialSection.title,
        description:$('#socialSectionDescription').value.trim()||defaultHomepageSettings.socialSection.description
      };
      const settings={...current,socialSection};
      const {error:saveError}=await client.from('site_settings').upsert({id:1,settings,updated_at:new Date().toISOString()},{onConflict:'id'});
      if(saveError)throw saveError;
      state.siteSettings={...defaultHomepageSettings,...settings,socialSection};
      setMessage($('#socialSectionSettingsMessage'),'Social Media section saved successfully.');
      toast('Social Media section saved.');
    }catch(error){setMessage($('#socialSectionSettingsMessage'),error.message||'Could not save Social Media section.',true);}
    finally{button.disabled=false;}
  });

  $('#homepageSettingsForm').addEventListener('submit',async event=>{
    event.preventDefault();
    // Homepage Builder moves each settings group into its own dialog and removes
    // the original hidden Save button. Use the actual dialog submitter instead
    // of querying the removed #saveHomepageSettingsBtn element.
    const button=event.submitter || $('#homepageSettingsForm dialog[open] button[type="submit"]') || $('#saveHomepageSettingsBtn');
    if(button)button.disabled=true;
    setMessage($('#homepageSettingsMessage'),'Saving homepage settings…');
    try{
      const current=state.siteSettings||defaultHomepageSettings;
      const settings={
        ...current,
        hero:{title1:$('#homeHeroTitle1').value.trim(),title2:$('#homeHeroTitle2').value.trim(),subtitle:$('#homeHeroSubtitle').value.trim(),fontFamily:$('#homeHeroFont').value,title1Size:Number($('#homeHeroTitle1Size').value)||32,title2Size:Number($('#homeHeroTitle2Size').value)||29},
        search:{buttonText:$('#homeSearchButtonText').value.trim()||'Search',complaintText:$('#homeComplaintButtonText').value.trim(),complaintEnabled:$('#homeComplaintEnabled').checked,buttonStart:$('#homeSearchButtonStart').value,buttonEnd:$('#homeSearchButtonEnd').value,hoverAnimation:$('#homeSearchHover').checked},
        navLinks:Array.isArray(current.navLinks)?current.navLinks:defaultHomepageSettings.navLinks,
        footer:{background:$('#homeFooterBg').value,textColor:$('#homeFooterText').value,fontFamily:$('#homeFooterFont').value,fontSize:Number($('#homeFooterFontSize').value)||13},
        contactEmail:$('#homeContactEmail').value.trim(),
        socialSection:mergeSettings(defaultHomepageSettings.socialSection,current.socialSection),
        socials:[
          {platform:'WhatsApp',url:$('#homeSocialWhatsapp').value.trim()},
          {platform:'Instagram',url:$('#homeSocialInstagram').value.trim()},
          {platform:'Facebook',url:$('#homeSocialFacebook').value.trim()},
          {platform:'Threads',url:$('#homeSocialThreads').value.trim()},
          {platform:'YouTube',url:$('#homeSocialYoutube')?.value.trim()||''},
          {platform:'Telegram',url:$('#homeSocialTelegram')?.value.trim()||''},
          {platform:'X',url:$('#homeSocialX')?.value.trim()||''}
        ],
        howToUse:{
          title:$('#homeHowTitle').value.trim()||'How to Use Our Prompts',
          intro:$('#homeHowIntro').value.trim(),
          steps:[
            {title:$('#homeHowStep1Title').value.trim(),description:$('#homeHowStep1Text').value.trim()},
            {title:$('#homeHowStep2Title').value.trim(),description:$('#homeHowStep2Text').value.trim()},
            {title:$('#homeHowStep3Title').value.trim(),description:$('#homeHowStep3Text').value.trim()},
            {title:$('#homeHowStep4Title').value.trim(),description:$('#homeHowStep4Text').value.trim()}
          ]
        },
        trendingCards:normaliseTrendingCards(current.trendingCards)
      };
      for(const social of settings.socials){if(social.url&&!/^https?:\/\//i.test(social.url))throw new Error(`${social.platform} link must start with https:// or http://.`);}
      const {error}=await client.from('site_settings').upsert({id:1,settings,updated_at:new Date().toISOString()},{onConflict:'id'});if(error)throw error;
      state.siteSettings=settings;setMessage($('#homepageSettingsMessage'),'Homepage controls saved successfully.');toast('Homepage controls saved.');
    }catch(error){setMessage($('#homepageSettingsMessage'),error.message||'Could not save homepage controls.',true);}
    finally{if(button)button.disabled=false;}
  });

  function addContentPageSection(data={}){
    const row=document.createElement('article');row.className='page-content-section-editor';
    row.innerHTML=`<div class="dynamic-row-head"><strong>Heading and description</strong><button type="button" class="remove-dynamic">Remove</button></div><label>Heading<input class="page-section-heading" maxlength="180" required value="${escapeHtml(data.heading||'')}" placeholder="Section heading"></label><label>Description<textarea class="page-section-content" rows="5" maxlength="10000" placeholder="Write the section information here…">${escapeHtml(data.content||'')}</textarea></label>`;
    row.querySelector('.remove-dynamic').addEventListener('click',()=>row.remove());$('#contentPageSectionList').appendChild(row);
  }
  async function loadContentPage(slug='about'){
    state.currentPageSlug=slug;setMessage($('#contentPageMessage'),'Loading page…');$('#contentPageSectionList').innerHTML='';
    try{
      const {data,error}=await client.from('content_pages').select('*').eq('slug',slug).maybeSingle();if(error)throw error;
      const defaults={about:'About Us',contact:'Contact Us',privacy:'Privacy Policy',terms:'Terms & Conditions',disclaimer:'Disclaimer',dmca:'DMCA'};
      $('#contentPageTitle').value=data?.title||defaults[slug]||'Information';$('#contentPageIntro').value=data?.intro||'';$('#contentPagePublished').value=String(data?.is_published!==false);
      (Array.isArray(data?.sections)?data.sections:[]).forEach(addContentPageSection);
      setMessage($('#contentPageMessage'),data?'Page loaded.':'New page draft ready.');
    }catch(error){setMessage($('#contentPageMessage'),`${error.message||'Could not load page.'} Run homepage-control-complaints-migration.sql in Supabase first.`,true);}
  }
  $('#contentPageSlug').addEventListener('change',()=>loadContentPage($('#contentPageSlug').value));
  $$('[data-content-page]').forEach(button=>button.addEventListener('click',()=>{const slug=button.dataset.contentPage;$('#contentPageSlug').value=slug;loadContentPage(slug);$('#contentPageForm').scrollIntoView({behavior:'smooth',block:'start'});}));
  $('#addContentPageSectionBtn').addEventListener('click',()=>addContentPageSection());
  $('#contentPageForm').addEventListener('submit',async event=>{
    event.preventDefault();const button=$('#saveContentPageBtn');button.disabled=true;setMessage($('#contentPageMessage'),'Saving information page…');
    try{
      const sections=$$('.page-content-section-editor',$('#contentPageSectionList')).map(row=>({heading:$('.page-section-heading',row).value.trim(),content:$('.page-section-content',row).value.trim()}));
      if(sections.some(x=>!x.heading))throw new Error('Every information block needs a heading.');
      const payload={slug:$('#contentPageSlug').value,title:$('#contentPageTitle').value.trim(),intro:$('#contentPageIntro').value.trim(),sections,is_published:$('#contentPagePublished').value==='true',updated_at:new Date().toISOString()};
      const {error}=await client.from('content_pages').upsert(payload,{onConflict:'slug'});if(error)throw error;
      setMessage($('#contentPageMessage'),'Information page saved. It is now available on the website if published.');toast('Information page saved.');
    }catch(error){setMessage($('#contentPageMessage'),error.message||'Could not save information page.',true);}finally{button.disabled=false;}
  });

  function renderComplaints(){
    const rows=state.complaints;$('#complaintsTotal').textContent=rows.length;$('#complaintsNew').textContent=rows.filter(x=>x.status==='new').length;$('#complaintsProgress').textContent=rows.filter(x=>['in_progress','waiting_customer'].includes(x.status)).length;$('#complaintsResolved').textContent=rows.filter(x=>['resolved','closed'].includes(x.status)).length;$('#navComplaintCount').textContent=rows.filter(x=>x.status==='new').length;
    const host=$('#complaintsList');
    const statusLabel={new:'New',in_progress:'In Progress',waiting_customer:'Waiting for Customer',resolved:'Resolved',closed:'Closed'};
    host.innerHTML=rows.length?rows.map(item=>{
      const st=String(item.status||'new');
      const stText=statusLabel[st]||st;
      return `<article class="complaint-admin-card" data-status="${escapeHtml(st)}">
        <div class="complaint-admin-main">
          <div class="complaint-admin-top">
            <div class="complaint-title-group">
              <span class="complaint-ticket-pill">${escapeHtml(item.complaint_number||'Ticket pending')}</span>
              <strong class="complaint-subject">${escapeHtml(item.subject)}</strong>
              <span class="complaint-status-badge status-${escapeHtml(st)}">${escapeHtml(stText)}</span>
            </div>
            <span class="complaint-date">${new Date(item.created_at).toLocaleString()}</span>
          </div>
          <div class="complaint-message-box">
            <div class="complaint-admin-contact"><b>${escapeHtml(item.name)}</b><a href="mailto:${escapeHtml(item.email)}">${escapeHtml(item.email)}</a></div>
            <p class="complaint-admin-message">${escapeHtml(item.message)}</p>
          </div>
          <label class="complaint-reply-label">Admin reply<textarea data-reply-text="${item.id}" rows="3" maxlength="5000" placeholder="Write a clear reply to the customer…">${escapeHtml(item.admin_reply||'')}</textarea></label>
        </div>
        <div class="complaint-footer-bar">
          <div class="complaint-footer-left">
            <label class="complaint-status-field"><span>Status</span><select data-complaint-status="${item.id}" aria-label="Complaint status"><option value="new" ${st==='new'?'selected':''}>New</option><option value="in_progress" ${st==='in_progress'?'selected':''}>In Progress</option><option value="waiting_customer" ${st==='waiting_customer'?'selected':''}>Waiting for Customer</option><option value="resolved" ${st==='resolved'?'selected':''}>Resolved</option><option value="closed" ${st==='closed'?'selected':''}>Closed</option></select></label>
            <span class="complaint-reply-meta">${item.replied_at?'Last replied: '+new Date(item.replied_at).toLocaleString():'No reply sent yet'}</span>
          </div>
          <div class="complaint-admin-actions">
            <button type="button" class="btn complaint-delete-btn" data-delete-complaint="${item.id}">Delete</button>
            <button type="button" class="btn btn-primary complaint-save-btn" data-send-complaint-reply="${item.id}">Save &amp; Email Reply</button>
          </div>
        </div>
      </article>`;
    }).join(''):'<div class="empty-state">No complaints or suggestions have been received yet.</div>';
  }
  async function loadComplaints(){
    $('#complaintsList').innerHTML='<div class="loading-row">Loading complaints…</div>';
    try{const {data,error}=await client.from('complaints').select('*').order('created_at',{ascending:false}).limit(300);if(error)throw error;state.complaints=data||[];renderComplaints();}
    catch(error){$('#complaintsList').innerHTML=`<div class="empty-state">${escapeHtml(error.message||'Could not load complaints.')}<br><small>Run supabase/complaint-tracking-email-migration.sql in Supabase, then refresh.</small></div>`;}
  }
  $('#refreshComplaintsBtn').addEventListener('click',loadComplaints);
  $('#complaintsList').addEventListener('change',async event=>{
    const select=event.target.closest('[data-complaint-status]');if(!select)return;select.disabled=true;
    try{const {error}=await client.from('complaints').update({status:select.value,updated_at:new Date().toISOString()}).eq('id',Number(select.dataset.complaintStatus));if(error)throw error;await loadComplaints();toast('Complaint status updated.');}
    catch(error){toast(error.message||'Could not update complaint.',true);select.disabled=false;}
  });
  $('#complaintsList').addEventListener('click',async event=>{
    const replyButton=event.target.closest('[data-send-complaint-reply]');
    if(replyButton){const id=Number(replyButton.dataset.sendComplaintReply),field=$(`[data-reply-text="${id}"]`),card=replyButton.closest('.complaint-admin-card'),status=card.querySelector(`[data-complaint-status="${id}"]`).value,reply=field.value.trim();if(!reply){toast('Write a reply before sending.',true);return;}replyButton.disabled=true;replyButton.textContent='Sending…';try{const {data:{session}}=await client.auth.getSession();const r=await fetch('/api/complaints/reply',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session?.access_token||''}`},body:JSON.stringify({id,reply,status})});const result=await r.json();if(!r.ok||!result.ok)throw new Error(result.error||'Could not send reply.');await loadComplaints();toast(result.email_sent?'Reply saved and emailed to customer.':'Reply saved, but email could not be sent. Check Resend settings.');}catch(error){toast(error.message||'Could not send reply.',true);replyButton.disabled=false;replyButton.textContent='Save & Email Reply';}return;}
    const button=event.target.closest('[data-delete-complaint]');if(!button)return;if(!window.confirm('Delete this complaint?'))return;
    try{const {error}=await client.from('complaints').delete().eq('id',Number(button.dataset.deleteComplaint));if(error)throw error;await loadComplaints();toast('Complaint deleted.');}
    catch(error){toast(error.message||'Could not delete complaint.',true);}
  });

  // Homepage section builder. Existing Photo/Video sections and custom sections all use
  // selected prompt IDs, so cards always show the current saved thumbnail and title.
  function renderHomeSelectedCards() {
    const host = $('#homeSelectedCards');
    if (!host) return;
    const selected = state.selectedHomePromptIds
      .map(id => state.prompts.find(prompt => String(prompt.id) === String(id)))
      .filter(Boolean);
    const legacy = state.legacyHomeItems || [];
    const total = selected.length + legacy.length;
    host.innerHTML = total ? [
      ...selected.map(prompt => {
        const imageUrl = prompt.thumbnail_url || prompt.image_url || '';
        return `<article class="home-selected-prompt">
          <div class="home-selected-prompt-image">${imageUrl ? `<img data-fpl-src="${escapeHtml(imageUrl)}" alt="" loading="lazy" decoding="async">` : '<span>✦</span>'}</div>
          <div class="home-selected-prompt-copy"><strong>${escapeHtml(prompt.title || 'Prompt')}</strong><small>${escapeHtml(prompt.type || 'Photo')}</small></div>
          <button type="button" data-remove-home-prompt="${escapeHtml(prompt.id)}" aria-label="Remove ${escapeHtml(prompt.title)}">×</button>
        </article>`;
      }),
      ...legacy.map((item,index) => `<article class="home-selected-prompt legacy-home-item"><div class="home-selected-prompt-image">${item.image_url?`<img data-fpl-src="${escapeHtml(item.image_url)}" alt="" loading="lazy" decoding="async">`:'<span>✦</span>'}</div><div class="home-selected-prompt-copy"><strong>${escapeHtml(item.title||'Legacy card')}</strong><small>Existing custom card</small></div><button type="button" data-remove-legacy-home="${index}" aria-label="Remove card">×</button></article>`)
    ].join('') : '<span class="category-selection-empty">No prompt cards selected. Use “Select prompt cards” to choose Photo or Video cards.</span>';
    $('#homeSelectedCards').dataset.count = String(total);
  }

  function renderHomePromptChoices() {
    const host = $('#homePromptChoices');
    if (!host) return;
    const search = ($('#homePromptSearch').value || '').trim().toLowerCase();
    const type = $('#homePromptTypeFilter').value || 'all';
    const candidates = state.prompts
      .filter(prompt => prompt.status === 'published')
      .filter(prompt => type === 'all' || prompt.type === type)
      .filter(prompt => !search || String(prompt.title || '').toLowerCase().includes(search));
    host.innerHTML = candidates.length ? candidates.map(prompt => {
      const id = String(prompt.id);
      const imageUrl = prompt.thumbnail_url || prompt.image_url || '';
      const checked = state.homePromptDraftIds.includes(id);
      return `<label class="prompt-picker-card ${checked ? 'is-selected' : ''}">
        <input type="checkbox" data-home-prompt-choice="${escapeHtml(id)}" ${checked ? 'checked' : ''}>
        <span class="prompt-picker-card-image">${imageUrl ? `<img data-fpl-src="${escapeHtml(imageUrl)}" alt="" loading="lazy" decoding="async">` : '<span>✦</span>'}</span>
        <span class="prompt-picker-card-copy"><strong>${escapeHtml(prompt.title || 'Untitled prompt')}</strong><small>${escapeHtml(prompt.type || 'Photo')} · #${escapeHtml(prompt.id)}</small></span>
      </label>`;
    }).join('') : '<div class="empty-state">No matching published prompt cards found.</div>';
    $('#homePromptPickerCount').textContent = `${state.homePromptDraftIds.length} selected`;
  }

  function openHomePromptPicker() {
    state.homePromptDraftIds = [...state.selectedHomePromptIds];
    $('#homePromptSearch').value = '';
    $('#homePromptTypeFilter').value = 'all';
    renderHomePromptChoices();
    $('#homePromptPickerDialog').showModal();
  }
  $('#chooseHomePromptsBtn').addEventListener('click', openHomePromptPicker);
  $('#closeHomePromptPickerBtn').addEventListener('click', () => $('#homePromptPickerDialog').close());
  $('#cancelHomePromptPickerBtn').addEventListener('click', () => $('#homePromptPickerDialog').close());
  $('#homePromptSearch').addEventListener('input', renderHomePromptChoices);
  $('#homePromptTypeFilter').addEventListener('change', renderHomePromptChoices);
  $('#homePromptChoices').addEventListener('change', event => {
    const checkbox = event.target.closest('[data-home-prompt-choice]');
    if (!checkbox) return;
    const id = checkbox.dataset.homePromptChoice;
    const next = new Set(state.homePromptDraftIds);
    if (checkbox.checked) next.add(id); else next.delete(id);
    state.homePromptDraftIds = [...next];
    renderHomePromptChoices();
  });
  $('#applyHomePromptPickerBtn').addEventListener('click', () => {
    state.selectedHomePromptIds = [...state.homePromptDraftIds];
    renderHomeSelectedCards();
    $('#homePromptPickerDialog').close();
  });
  $('#homeSelectedCards').addEventListener('click', event => {
    const remove = event.target.closest('[data-remove-home-prompt]');
    if (remove) {
      state.selectedHomePromptIds = state.selectedHomePromptIds.filter(id => String(id) !== String(remove.dataset.removeHomePrompt));
      renderHomeSelectedCards();
    }
    const removeLegacy = event.target.closest('[data-remove-legacy-home]');
    if (removeLegacy) {
      state.legacyHomeItems.splice(Number(removeLegacy.dataset.removeLegacyHome),1);
      renderHomeSelectedCards();
    }
  });

  function toggleHomeBuilderType() {
    const cards = $('#homeSectionType').value === 'cards';
    $('#homeCardFields').hidden = !cards;
    $('#homeInfoFields').hidden = cards;
  }
  $('#homeSectionType').addEventListener('change', toggleHomeBuilderType);

  function openHomeSectionEditor(section = null) {
    $('#homeSectionForm').reset();
    state.selectedHomePromptIds = [];
    state.homePromptDraftIds = [];
    state.legacyHomeItems = [];
    state.homeSectionKey = section?.section_key || null;
    $('#homeSectionId').value = section?.id || '';
    $('#homeModalTitle').textContent = section ? 'Edit homepage section' : 'Add homepage section';
    $('#homeSectionTitle').value = section?.title || '';
    $('#homeSectionType').value = section?.section_type || 'cards';
    $('#homeSectionPlacement').value = section?.placement || 'after_latest';
    $('#homeSectionDescription').value = section?.description || '';
    $('#homeSectionContent').value = section?.content || '';
    $('#homeSectionPublished').value = String(section?.is_published !== false);
    $('#homeSectionPublished').disabled = false;
    $('#homeSectionOrder').value = section?.sort_order ?? 0;
    const existingItems = Array.isArray(section?.items) ? section.items : [];
    state.selectedHomePromptIds = [...new Set(existingItems.map(item=>item?.prompt_id).filter(value=>value!==null&&value!==undefined).map(String))];
    state.legacyHomeItems = existingItems.filter(item=>item && (item.prompt_id===null || item.prompt_id===undefined));
    const builtIn = ['photo_prompts','video_prompts'].includes(state.homeSectionKey);
    $('#homeSectionType').disabled = builtIn;
    $('#homeSectionPlacement').disabled = builtIn;
    $('#homeModalTitle').textContent = builtIn
      ? (state.homeSectionKey==='photo_prompts'?'Edit Photo Prompts section':'Edit Video Prompts section')
      : (section ? 'Edit homepage section' : 'Add homepage section');
    if (builtIn) {
      $('#homeSectionType').value = 'cards';
      $('#homeSectionPlacement').value = 'after_latest';
      $('#homeSectionPublished').value = 'true';
      $('#homeSectionPublished').disabled = true;
    }
    renderHomeSelectedCards();
    toggleHomeBuilderType();
    setMessage($('#homeSaveMessage'));
    $('#homeSectionModal').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeHomeSectionEditor() {
    $('#homeSectionModal').hidden = true;
    document.body.style.overflow = '';
    $('#homeSectionForm').reset();
    $('#homeSelectedCards').innerHTML = '';
    $('#homeSectionType').disabled = false;
    $('#homeSectionPlacement').disabled = false;
    $('#homeSectionPublished').disabled = false;
    state.selectedHomePromptIds = [];
    state.legacyHomeItems = [];
    state.homeSectionKey = null;
  }
  $('#addHomeSectionBtn').addEventListener('click', () => openHomeSectionEditor());
  $('#closeHomeModalBtn').addEventListener('click', closeHomeSectionEditor);
  $('#cancelHomeBtn').addEventListener('click', closeHomeSectionEditor);

  async function collectHomeCards() {
    const items = [];
    for (const id of state.selectedHomePromptIds) {
      const prompt = state.prompts.find(item => String(item.id) === String(id));
      if (!prompt || prompt.status !== 'published') continue;
      const description = String(prompt.content_text || prompt.prompt_en || '').replace(/\s+/g,' ').trim().slice(0,180);
      items.push({
        prompt_id: Number(prompt.id),
        title: prompt.title || '',
        description,
        image_url: prompt.thumbnail_url || prompt.image_url || '',
        prompt_type: prompt.type || 'Photo',
        button_label: 'Get Prompt'
      });
    }
    // Preserve any existing manually-created legacy cards unless the admin removes them.
    state.legacyHomeItems.forEach(item => items.push(item));
    return items;
  }

  async function loadHomeSections() {
    const host = $('#homeSectionList');
    host.innerHTML = '<div class="content-card loading-row">Loading homepage sections…</div>';
    try {
      const { data, error } = await client.from('homepage_sections').select('*')
        .order('placement', { ascending: true }).order('sort_order', { ascending: true }).order('id', { ascending: true });
      if (error) throw error;
      state.homeSections = data || [];
      host.innerHTML = state.homeSections.length ? state.homeSections.map(section => {
        const builtInLabel = section.section_key==='photo_prompts' ? 'Built-in Photo Prompts' :
          section.section_key==='video_prompts' ? 'Built-in Video Prompts' : 'Custom section';
        return `<article class="home-section-admin-card"><div><div class="home-section-meta">
          <span class="status-pill ${section.is_published ? 'published' : 'draft'}">${section.is_published ? 'Published' : 'Draft'}</span>
          <span>${escapeHtml(builtInLabel)}</span>
          <span>${section.section_type === 'cards' ? `${(section.items || []).length} cards` : 'Information section'}</span>
          <span>After: ${escapeHtml(String(section.placement||'after_latest').replace('after_', '').replaceAll('_', ' '))}</span>
        </div><h3>${escapeHtml(section.title)}</h3><p>${escapeHtml(section.description || section.content || '')}</p></div>
        <div class="admin-prompt-actions"><button type="button" data-edit-home-section="${section.id}">Edit</button>
        ${section.section_key ? '' : `<button type="button" class="delete-btn" data-delete-home-section="${section.id}">Delete</button>`}</div></article>`;
      }).join('') : '<div class="content-card empty-state">No homepage sections yet. Run the homepage sections migration, then add your first section.</div>';
    } catch (error) {
      host.innerHTML = `<div class="content-card empty-state">${escapeHtml(error.message)}<br><small>Run supabase/homepage-sections-related-prompts-migration.sql in Supabase SQL Editor.</small></div>`;
    }
  }

  $('#homeSectionForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = $('#saveHomeSectionBtn'); button.disabled = true; setMessage($('#homeSaveMessage'), 'Saving homepage section…');
    try {
      const type = $('#homeSectionType').value;
      const items = type === 'cards' ? await collectHomeCards() : [];
      if (type === 'cards' && !items.length) throw new Error('Select at least one published prompt card for this section.');
      const payload = {
        section_key: state.homeSectionKey,
        title: $('#homeSectionTitle').value.trim(),
        description: $('#homeSectionDescription').value.trim(),
        placement: state.homeSectionKey ? 'after_latest' : $('#homeSectionPlacement').value,
        section_type: type,
        content: $('#homeSectionContent').value.trim(),
        items,
        is_published: state.homeSectionKey ? true : $('#homeSectionPublished').value === 'true',
        sort_order: Number($('#homeSectionOrder').value) || 0,
        updated_at: new Date().toISOString()
      };
      const id = $('#homeSectionId').value;
      const result = id ? await client.from('homepage_sections').update(payload).eq('id', Number(id)) : await client.from('homepage_sections').insert(payload);
      if (result.error) throw result.error;
      closeHomeSectionEditor(); await loadHomeSections(); toast('Homepage section saved.');
    } catch (error) { setMessage($('#homeSaveMessage'), error.message || 'Could not save this section.', true); }
    finally { button.disabled = false; }
  });
  async function deleteHomeSection(id) {
    if (!window.confirm('Delete this homepage section?')) return;
    const { error } = await client.from('homepage_sections').delete().eq('id', Number(id));
    if (error) toast(error.message, true); else { await loadHomeSections(); toast('Homepage section deleted.'); }
  }

  // Only database-recorded events are shown. No sample or fabricated totals.
  const number = (value) => Number(value || 0).toLocaleString();
  async function loadAnalytics() {
    $('#analyticsViews').textContent = '…';
    try {
      const [a,b,c,d,e] = await Promise.all([client.rpc('get_analytics_overview'),client.rpc('get_analytics_yearly'),client.rpc('get_prompt_view_stats'),client.rpc('get_analytics_page_stats'),client.rpc('get_analytics_source_stats')]);
      for (const r of [a,b,c,d,e]) if(r.error) throw r.error;
      const summary=Array.isArray(a.data)?a.data[0]:a.data;
      state.analytics={summary:summary||{},yearly:b.data||[],prompts:c.data||[],pages:d.data||[],sources:e.data||[]};
      $('#analyticsViews').textContent=number(summary?.total_visits); $('#analyticsTotal').textContent=number(summary?.total_visitors);
      $('#analyticsToday').textContent=number(summary?.today_visitors); $('#analyticsYesterday').textContent=number(summary?.yesterday_visitors);
      $('#analyticsMonth').textContent=number(summary?.month_visitors); $('#analyticsYear').textContent=number(summary?.year_visitors);
      const years=[...new Set(state.analytics.yearly.map(r=>String(r.year)))].sort((x,y)=>Number(y)-Number(x));
      const selected=$('#analyticsYearFilter').value;
      $('#analyticsYearFilter').innerHTML='<option value="all">All years</option>'+years.map(y=>`<option value="${y}">${y}</option>`).join('');
      if(years.includes(selected)) $('#analyticsYearFilter').value=selected;
      renderPageAnalytics();renderYearlyAnalytics();renderPromptAnalytics();renderSourceAnalytics();
    } catch(error) {
      const msg=`Live analytics could not load: ${escapeHtml(error.message||'Database request failed.')}. Run supabase/analytics-reset-and-setup.sql in Supabase SQL Editor, then refresh.`;
      ['#pageAnalytics','#yearlyAnalytics','#promptAnalytics','#sourceAnalytics'].forEach(s=>{if($(s))$(s).innerHTML=`<div class="empty-state">${msg}</div>`;});
      ['#analyticsViews','#analyticsTotal','#analyticsToday','#analyticsYesterday','#analyticsMonth','#analyticsYear'].forEach(s=>$(s).textContent='—');
    }
  }
  function renderPageAnalytics() {
    const rows=state.analytics?.pages||[];
    $('#pageAnalytics').innerHTML=rows.length?`<table class="analytics-table"><thead><tr><th>Page</th><th>Recorded views</th><th>Unique browsers</th></tr></thead><tbody>${rows.map(r=>`<tr><td><a href="${escapeHtml(r.page_path)}" target="_blank" rel="noopener">${escapeHtml(r.page_path)}</a></td><td>${number(r.views)}</td><td>${number(r.visitors)}</td></tr>`).join('')}</tbody></table>`:'<div class="empty-state">No page loads recorded yet. After setup, totals begin at 0 and increase as visitors open pages.</div>';
  }
  function renderSourceAnalytics() {
    const rows=state.analytics?.sources||[];
    $('#sourceAnalytics').innerHTML=rows.length?`<table class="analytics-table"><thead><tr><th>Source</th><th>Recorded views</th><th>Unique browsers</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${escapeHtml(r.traffic_source||'direct')}</td><td>${number(r.views)}</td><td>${number(r.visitors)}</td></tr>`).join('')}</tbody></table>`:'<div class="empty-state">No traffic source data recorded yet.</div>';
  }
  function renderYearlyAnalytics() {
    const rows = state.analytics?.yearly || [];
    $('#yearlyAnalytics').innerHTML = rows.length ? `<table class="analytics-table"><thead><tr><th>Year</th><th>Visits</th><th>Unique visitors</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${escapeHtml(r.year)}</td><td>${number(r.visits)}</td><td>${number(r.visitors)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty-state">No visits have been recorded yet.</div>';
  }
  function renderPromptAnalytics() {
    const year = $('#analyticsYearFilter').value;
    let rows = state.analytics?.prompts || [];
    if (year !== 'all') rows = rows.filter((r) => String(r.year) === year);
    $('#promptAnalytics').innerHTML = rows.length ? `<table class="analytics-table"><thead><tr><th>Prompt</th><th>Year</th><th>Views</th><th>Visitors</th></tr></thead><tbody>${rows.map((r) => `<tr><td><a href="../prompt.html?id=${encodeURIComponent(r.prompt_id)}" target="_blank" rel="noopener">#${escapeHtml(r.prompt_id)} · ${escapeHtml(r.title)}</a></td><td>${escapeHtml(r.year)}</td><td>${number(r.views)}</td><td>${number(r.visitors)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty-state">No prompt page views have been recorded yet.</div>';
  }
  function switchAnalyticsTab(tab) {
    const next = tab === 'report' ? 'report' : 'overview';
    state.analyticsTab = next;
    const overviewPane = $('#analyticsOverviewPane');
    const reportPane = $('#analyticsReportPane');
    if (overviewPane) overviewPane.hidden = next !== 'overview';
    if (reportPane) reportPane.hidden = next !== 'report';
    $$('[data-analytics-tab]').forEach(btn => {
      const active = btn.dataset.analyticsTab === next;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    if (next === 'report') loadMonthlyReport(reportState.selectedMonth);
    else loadAnalytics();
  }
  $$('[data-analytics-tab]').forEach(btn => {
    btn.addEventListener('click', () => switchAnalyticsTab(btn.dataset.analyticsTab));
  });
  $('#refreshAnalyticsBtn').addEventListener('click', () => {
    if (state.analyticsTab === 'report') loadMonthlyReport(reportState.selectedMonth);
    else loadAnalytics();
  });
  $('#analyticsYearFilter').addEventListener('change', renderPromptAnalytics);

  // =========================================================
  // Professional Monthly Report Dashboard (IST accurate)
  // =========================================================
  const reportState = { months: [], selectedMonth: '', metric: 'views', daily: [], pages: [], sources: [], prompts: [] };
  const SOURCE_META = {
    direct: { label: 'Direct / Typed URL', color: '#4364dc' },
    google: { label: 'Google Search', color: '#188038' },
    instagram: { label: 'Instagram', color: '#d62976' },
    facebook: { label: 'Facebook', color: '#1877f2' },
    threads: { label: 'Threads', color: '#1f1f1f' },
    whatsapp: { label: 'WhatsApp', color: '#1fa855' },
    youtube: { label: 'YouTube', color: '#d93025' },
    bing: { label: 'Bing Search', color: '#00809d' },
    chatgpt: { label: 'ChatGPT', color: '#10a37f' },
    twitter: { label: 'X / Twitter', color: '#111111' },
    x: { label: 'X / Twitter', color: '#111111' },
    telegram: { label: 'Telegram', color: '#26a5e4' },
    pinterest: { label: 'Pinterest', color: '#bd081c' }
  };
  function prettySource(raw) {
    const clean = String(raw || 'direct').trim().toLowerCase() || 'direct';
    for (const [k, meta] of Object.entries(SOURCE_META)) {
      if (clean === k || clean.includes(k)) return meta;
    }
    return { label: clean.charAt(0).toUpperCase() + clean.slice(1), color: '#6b46c8' };
  }
  function formatMonthKey(key) {
    const m = /^(\d{4})-(\d{2})$/.exec(String(key || ''));
    if (!m) return String(key || '—');
    const d = new Date(Number(m[1]), Number(m[2]) - 1, 1);
    return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }
  function currentIstMonthKey() {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit' }).formatToParts(new Date());
    const y = parts.find(p => p.type === 'year')?.value || String(new Date().getFullYear());
    const mo = parts.find(p => p.type === 'month')?.value || String(new Date().getMonth() + 1).padStart(2, '0');
    return `${y}-${mo}`;
  }
  function daysInMonthKey(key) {
    const m = /^(\d{4})-(\d{2})$/.exec(String(key || ''));
    if (!m) return 30;
    return new Date(Number(m[1]), Number(m[2]), 0).getDate();
  }
  function formatDelta(current, prev) {
    if (!prev || prev <= 0) return { text: 'vs prev: no prior data', cls: '' };
    const pct = Math.round(((current - prev) / prev) * 100);
    if (pct > 0) return { text: `↑ +${pct}% vs previous month`, cls: 'delta-up' };
    if (pct < 0) return { text: `↓ ${pct}% vs previous month`, cls: 'delta-down' };
    return { text: '0% change vs previous month', cls: '' };
  }
  async function loadMonthlyReport(requestedMonth = '') {
    if (!$('#reportDailyChart')) return;
    try {
      const mRes = await client.rpc('get_analytics_months');
      if (mRes.error) throw mRes.error;
      reportState.months = mRes.data || [];
      const fallbackMonth = currentIstMonthKey();
      const monthOptions = reportState.months.length ? reportState.months.map(r => r.month_key) : [fallbackMonth];
      if (!monthOptions.includes(fallbackMonth)) monthOptions.unshift(fallbackMonth);
      const chosen = requestedMonth && monthOptions.includes(requestedMonth)
        ? requestedMonth
        : (reportState.selectedMonth && monthOptions.includes(reportState.selectedMonth) ? reportState.selectedMonth : monthOptions[0]);
      reportState.selectedMonth = chosen;

      const select = $('#reportMonthSelect');
      if (select) {
        select.innerHTML = monthOptions.map(k => `<option value="${escapeHtml(k)}">${escapeHtml(formatMonthKey(k))}</option>`).join('');
        select.value = chosen;
      }

      const [dailyRes, pagesRes, sourcesRes, promptsRes] = await Promise.all([
        client.rpc('get_analytics_monthly_daily', { p_month: chosen }),
        client.rpc('get_analytics_monthly_pages', { p_month: chosen }),
        client.rpc('get_analytics_monthly_sources', { p_month: chosen }),
        client.rpc('get_analytics_monthly_prompts', { p_month: chosen })
      ]);
      for (const r of [dailyRes, pagesRes, sourcesRes, promptsRes]) if (r.error) throw r.error;
      reportState.daily = dailyRes.data || [];
      reportState.pages = pagesRes.data || [];
      reportState.sources = sourcesRes.data || [];
      reportState.prompts = promptsRes.data || [];
      renderMonthlyReport();
    } catch (error) {
      const msg = `Monthly report could not load: ${escapeHtml(error.message || 'Database error.')}. Run supabase/monthly-analytics-report.sql in Supabase SQL Editor, then click Refresh.`;
      ['#reportDailyChart', '#reportSourcesWrap', '#reportMonthsWrap', '#reportPagesWrap', '#reportPromptsWrap'].forEach(sel => {
        if ($(sel)) $(sel).innerHTML = `<div class="empty-state">${msg}</div>`;
      });
      ['#reportVisitors', '#reportViews', '#reportAvgViews', '#reportTopSource', '#reportTopPage'].forEach(sel => {
        if ($(sel)) $(sel).textContent = '—';
      });
    }
  }
  function renderMonthlyReport() {
    const monthKey = reportState.selectedMonth;
    const totalViews = reportState.pages.reduce((sum, r) => sum + Number(r.views || 0), 0);
    const monthSummary = reportState.months.find(m => m.month_key === monthKey);
    const totalVisitors = Number(monthSummary?.visitors ?? reportState.daily.reduce((s, r) => s + Number(r.visitors || 0), 0));
    const idx = reportState.months.findIndex(m => m.month_key === monthKey);
    const prevSummary = idx >= 0 ? reportState.months[idx + 1] : null;
    const avgViews = totalVisitors > 0 ? (totalViews / totalVisitors).toFixed(1) : '0.0';

    $('#reportVisitors').textContent = number(totalVisitors);
    $('#reportViews').textContent = number(totalViews);
    $('#reportAvgViews').textContent = avgViews;

    const vDelta = formatDelta(totalVisitors, Number(prevSummary?.visitors || 0));
    const pDelta = formatDelta(totalViews, Number(prevSummary?.views || 0));
    $('#reportVisitorsDelta').textContent = vDelta.text;
    $('#reportVisitorsDelta').className = vDelta.cls;
    $('#reportViewsDelta').textContent = pDelta.text;
    $('#reportViewsDelta').className = pDelta.cls;

    const peakDay = reportState.daily.reduce((best, cur) => (Number(cur.views || 0) > Number(best?.views || 0) ? cur : best), null);
    $('#reportPeakDay').textContent = peakDay && Number(peakDay.views) > 0
      ? `Peak day: ${peakDay.day} ${formatMonthKey(monthKey).split(' ')[0]} (${number(peakDay.views)} views)`
      : 'Peak day: —';

    const topSource = reportState.sources[0];
    if (topSource) {
      const meta = prettySource(topSource.traffic_source);
      const pct = totalViews > 0 ? Math.round((Number(topSource.views) / totalViews) * 100) : 0;
      $('#reportTopSource').textContent = meta.label;
      $('#reportTopSourceMeta').textContent = `${number(topSource.views)} views (${pct}%)`;
    } else {
      $('#reportTopSource').textContent = '—';
      $('#reportTopSourceMeta').textContent = 'No traffic recorded';
    }

    const topPage = reportState.pages[0];
    if (topPage) {
      $('#reportTopPage').textContent = topPage.page_path;
      $('#reportTopPageMeta').textContent = `${number(topPage.views)} views · ${number(topPage.visitors)} visitors`;
    } else {
      $('#reportTopPage').textContent = '—';
      $('#reportTopPageMeta').textContent = 'No pages opened';
    }

    $('#reportChartTitle').textContent = `Daily traffic — ${formatMonthKey(monthKey)}`;
    renderReportChart();
    renderReportSources(totalViews);
    renderReportMonthsTable();
    renderReportPagesTable(totalViews);
    renderReportPromptsTable();
  }
  function renderReportChart() {
    const metric = reportState.metric === 'visitors' ? 'visitors' : 'views';
    const totalDays = daysInMonthKey(reportState.selectedMonth);
    const byDay = new Map(reportState.daily.map(r => [Number(r.day), r]));
    let maxVal = 0;
    for (let d = 1; d <= totalDays; d += 1) {
      const v = Number(byDay.get(d)?.[metric] || 0);
      if (v > maxVal) maxVal = v;
    }
    if (maxVal === 0) {
      $('#reportDailyChart').innerHTML = '<div class="empty-state">No traffic recorded in this month yet.</div>';
      return;
    }
    const cols = [];
    for (let d = 1; d <= totalDays; d += 1) {
      const row = byDay.get(d);
      const val = Number(row?.[metric] || 0);
      const views = Number(row?.views || 0);
      const visitors = Number(row?.visitors || 0);
      const heightPct = val > 0 ? Math.max(4, Math.round((val / maxVal) * 100)) : 2;
      const cls = val === 0 ? 'is-zero' : (val === maxVal ? 'is-peak' : '');
      const title = `Day ${d} (${formatMonthKey(reportState.selectedMonth)}): ${number(views)} views, ${number(visitors)} visitors`;
      cols.push(`<div class="report-day-col" title="${escapeHtml(title)}">
        <span class="report-day-val">${val > 0 ? escapeHtml(String(val)) : ''}</span>
        <div class="report-day-bar-wrap"><div class="report-day-bar ${cls}" style="height:${heightPct}%"></div></div>
        <span class="report-day-num">${d}</span>
      </div>`);
    }
    $('#reportDailyChart').innerHTML = `<div class="report-bars-chart">${cols.join('')}</div>`;
  }
  function renderReportSources(totalViews) {
    const rows = reportState.sources || [];
    $('#reportSourcesCount').textContent = `${rows.length} source${rows.length === 1 ? '' : 's'}`;
    if (!rows.length) {
      $('#reportSourcesWrap').innerHTML = '<div class="empty-state">No traffic sources recorded for this month.</div>';
      return;
    }
    $('#reportSourcesWrap').innerHTML = rows.map(r => {
      const meta = prettySource(r.traffic_source);
      const views = Number(r.views || 0);
      const visitors = Number(r.visitors || 0);
      const pct = totalViews > 0 ? Math.round((views / totalViews) * 100) : 0;
      return `<div class="report-source-row">
        <div class="report-source-head">
          <span class="report-source-name"><i class="report-source-dot" style="background:${meta.color}"></i>${escapeHtml(meta.label)}</span>
          <span class="report-source-meta">${number(views)} views · ${number(visitors)} visitors (${pct}%)</span>
        </div>
        <div class="report-progress-track"><div class="report-progress-fill" style="width:${Math.max(2, pct)}%;background:${meta.color}"></div></div>
      </div>`;
    }).join('');
  }
  function renderReportMonthsTable() {
    const rows = reportState.months || [];
    if (!rows.length) {
      $('#reportMonthsWrap').innerHTML = '<div class="empty-state">No monthly history recorded yet.</div>';
      return;
    }
    $('#reportMonthsWrap').innerHTML = `<table class="analytics-table"><thead><tr><th>Month</th><th>Views</th><th>Visitors</th><th>Avg/Visitor</th></tr></thead><tbody>${rows.map(r => {
      const active = r.month_key === reportState.selectedMonth ? 'is-active' : '';
      const avg = Number(r.visitors) > 0 ? (Number(r.views) / Number(r.visitors)).toFixed(1) : '0.0';
      return `<tr class="report-month-row ${active}" data-report-month="${escapeHtml(r.month_key)}">
        <td>${escapeHtml(formatMonthKey(r.month_key))}</td>
        <td>${number(r.views)}</td>
        <td>${number(r.visitors)}</td>
        <td>${avg}</td>
      </tr>`;
    }).join('')}</tbody></table>`;
    $$('[data-report-month]', $('#reportMonthsWrap')).forEach(tr => {
      tr.addEventListener('click', () => loadMonthlyReport(tr.dataset.reportMonth));
    });
  }
  function renderReportPagesTable(totalViews) {
    const filter = ($('#reportPageSearch')?.value || '').trim().toLowerCase();
    const allRows = reportState.pages || [];
    const rows = filter ? allRows.filter(r => String(r.page_path || '').toLowerCase().includes(filter)) : allRows;
    if (!rows.length) {
      $('#reportPagesWrap').innerHTML = '<div class="empty-state">No matching pages recorded for this month.</div>';
      return;
    }
    $('#reportPagesWrap').innerHTML = `<table class="analytics-table"><thead><tr><th>Page</th><th>Views</th><th>Visitors</th><th>Share</th></tr></thead><tbody>${rows.map(r => {
      const views = Number(r.views || 0);
      const pct = totalViews > 0 ? Math.round((views / totalViews) * 100) : 0;
      return `<tr>
        <td><a href="${escapeHtml(r.page_path)}" target="_blank" rel="noopener">${escapeHtml(r.page_path)}</a></td>
        <td>${number(views)}</td>
        <td>${number(r.visitors)}</td>
        <td><div class="report-inline-bar"><div class="report-progress-track"><div class="report-progress-fill" style="width:${Math.max(2, pct)}%"></div></div><span>${pct}%</span></div></td>
      </tr>`;
    }).join('')}</tbody></table>`;
  }
  function renderReportPromptsTable() {
    const rows = reportState.prompts || [];
    if (!rows.length) {
      $('#reportPromptsWrap').innerHTML = '<div class="empty-state">No prompt detail views recorded for this month.</div>';
      return;
    }
    $('#reportPromptsWrap').innerHTML = `<table class="analytics-table"><thead><tr><th>Prompt</th><th>Views</th><th>Visitors</th></tr></thead><tbody>${rows.map(r =>
      `<tr><td><a href="../prompt.html?id=${encodeURIComponent(r.prompt_id)}" target="_blank" rel="noopener">#${escapeHtml(r.prompt_id)} · ${escapeHtml(r.title)}</a></td><td>${number(r.views)}</td><td>${number(r.visitors)}</td></tr>`
    ).join('')}</tbody></table>`;
  }
  function exportMonthlyReportCsv() {
    const key = reportState.selectedMonth || currentIstMonthKey();
    const escCsv = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      ['AI Artist Craft Monthly Report', formatMonthKey(key)].map(escCsv).join(','),
      '',
      'Section,Item,Views,Unique Visitors'
    ];
    reportState.daily.forEach(r => lines.push(['Daily', `${key}-${String(r.day).padStart(2, '0')}`, r.views, r.visitors].map(escCsv).join(',')));
    reportState.sources.forEach(r => lines.push(['Source', prettySource(r.traffic_source).label, r.views, r.visitors].map(escCsv).join(',')));
    reportState.pages.forEach(r => lines.push(['Page', r.page_path, r.views, r.visitors].map(escCsv).join(',')));
    reportState.prompts.forEach(r => lines.push(['Prompt', `#${r.prompt_id} ${r.title}`, r.views, r.visitors].map(escCsv).join(',')));
    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-artist-craft-report-${key}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
  $('#reportMonthSelect')?.addEventListener('change', e => loadMonthlyReport(e.target.value));
  $('#refreshReportBtn')?.addEventListener('click', () => loadMonthlyReport(reportState.selectedMonth));
  $('#exportReportCsvBtn')?.addEventListener('click', exportMonthlyReportCsv);
  $('#printReportBtn')?.addEventListener('click', () => window.print());
  $('#reportPageSearch')?.addEventListener('input', () => {
    const total = reportState.pages.reduce((s, r) => s + Number(r.views || 0), 0);
    renderReportPagesTable(total);
  });
  $$('.report-toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      reportState.metric = btn.dataset.reportMetric === 'visitors' ? 'visitors' : 'views';
      $$('.report-toggle-btn').forEach(b => b.classList.toggle('active', b === btn));
      renderReportChart();
    });
  });

  // Global admin event delegation.
  document.addEventListener('click', (event) => {
    const action = event.target.closest('[data-action]');
    if (action?.dataset.action === 'new-prompt') openEditor();
    if (action?.dataset.action === 'view-prompts') switchView('prompts');
    const edit = event.target.closest('[data-edit-prompt]');
    if (edit) { const prompt = state.prompts.find((p) => String(p.id) === edit.dataset.editPrompt); if (prompt) openEditor(prompt); }
    const remove = event.target.closest('[data-delete-prompt]'); if (remove) deletePrompt(remove.dataset.deletePrompt);
    const category = event.target.closest('[data-category]');
    if (category) { switchView('prompts'); $('#categoryFilter').value = category.dataset.category; state.page = 1; renderPromptList(); }
    const editHome = event.target.closest('[data-edit-home-section]');
    if (editHome) { const section = state.homeSections.find((s) => String(s.id) === editHome.dataset.editHomeSection); if (section) openHomeSectionEditor(section); }
    const deleteHome = event.target.closest('[data-delete-home-section]'); if (deleteHome) deleteHomeSection(deleteHome.dataset.deleteHomeSection);
  });

  // Homepage Builder: split the existing, proven settings form into independent edit dialogs.
  function initialiseHomepageBuilderDialogs(){
    const settingsForm=$('#homepageSettingsForm');
    if(settingsForm && !settingsForm.dataset.dialogised){
      settingsForm.dataset.dialogised='true';
      const host=document.createElement('div');host.className='builder-launch-card-grid';host.id='homepageControlCards';
      const status=document.createElement('p');status.id='homepageSettingsMessage';status.className='form-message';status.setAttribute('role','status');status.setAttribute('aria-live','polite');host.appendChild(status);
      settingsForm.parentElement.insertBefore(host,settingsForm);
      const headings=$$('.builder-settings-subhead',settingsForm);
      const groups=[];
      headings.forEach((heading,index)=>{
        // Start with the heading, then collect its following fields up to the next heading.
        // The previous loop checked the current heading first and exited immediately,
        // which created empty editors for all four homepage control cards.
        const nodes=[heading];
        let node=heading.nextElementSibling;
        while(node && !node.classList?.contains('builder-settings-subhead') && !node.classList?.contains('builder-form-actions')){
          nodes.push(node);
          node=node.nextElementSibling;
        }
        groups.push({heading:heading.querySelector('strong')?.textContent||`Homepage section ${index+1}`,nodes});
      });
      // Each group is moved into a modal. The existing single Supabase save routine remains the source of truth.
      groups.forEach((group,index)=>{
        const card=document.createElement('article');card.className='builder-launch-card';
        card.innerHTML=`<div><strong>${escapeHtml(group.heading)}</strong><small>Edit this homepage area independently.</small></div><button type="button" class="btn btn-outline btn-small" data-open-builder-dialog="${index}">Edit</button>`;
        host.appendChild(card);
        const dialog=document.createElement('dialog');dialog.className='builder-edit-dialog';dialog.dataset.builderDialog=String(index);
        const body=document.createElement('div');body.className='builder-dialog-body';
        group.nodes.forEach(el=>body.appendChild(el));
        dialog.innerHTML=`<div class="builder-dialog-head"><div><span class="eyebrow">HOMEPAGE BUILDER</span><h2>${escapeHtml(group.heading)}</h2></div><button type="button" class="builder-dialog-close builder-page-back" data-dialog-cancel aria-label="Back to Homepage Builder">← Back to Homepage Builder</button></div>`;
        dialog.appendChild(body);
        const actions=document.createElement('div');actions.className='builder-dialog-actions';
        actions.innerHTML='<p class="form-message" aria-live="polite"></p><button type="button" class="btn btn-secondary" data-dialog-cancel>Cancel</button><button type="submit" class="btn btn-primary">Save changes</button>';
        dialog.appendChild(actions);settingsForm.appendChild(dialog);
        dialog.addEventListener('cancel',event=>event.preventDefault());
      });
      const oldActions=$('.builder-form-actions',settingsForm);if(oldActions)oldActions.remove();
      // The settings form is now only a submit container for its dialogs. Hide any
      // leftover inline controls so fields appear only after the matching Edit click.
      settingsForm.querySelectorAll(':scope > :not(dialog)').forEach(el=>el.remove());
      settingsForm.addEventListener('submit',()=>{
        const active=settingsForm.querySelector('dialog[open]');if(!active)return;
        const started=Date.now();
        const waitForSave=()=>{
          const message=$('#homepageSettingsMessage')?.textContent||'';
          if(/saved successfully/i.test(message)){if(active.open)active.close();return;}
          if(/could not save|invalid navigation|must start with/i.test(message))return;
          if(Date.now()-started<30000)setTimeout(waitForSave,250);
        };
        setTimeout(waitForSave,250);
      });
    }
    // Convert the information-page list into launch cards; the old inline editor is now inside a modal.
    const pageSection=$('#contentPageForm')?.closest('.homepage-builder-card');
    if(pageSection && !pageSection.dataset.dialogised){
      pageSection.dataset.dialogised='true';
      const shortcuts=$('.builder-page-shortcuts',pageSection);
      if(shortcuts){
        shortcuts.classList.add('builder-launch-card-grid');
        shortcuts.innerHTML=[['about','About Us'],['contact','Contact Us'],['privacy','Privacy Policy'],['terms','Terms & Conditions'],['disclaimer','Disclaimer'],['dmca','DMCA']].map(([slug,label])=>`<article class="builder-launch-card"><div><strong>${label}</strong><small>Edit page title, introduction and content blocks.</small></div><button type="button" class="btn btn-outline btn-small" data-open-content-page="${slug}">Edit</button></article>`).join('');
        // Follow Us belongs with the information-page cards, not the header controls.
        const homepageControlCards=$('#homepageControlCards');
        const followCard=[...(homepageControlCards?.querySelectorAll('.builder-launch-card') || [])].find(card=>card.querySelector('strong')?.textContent.trim()==='Follow Us');
        if(followCard)shortcuts.appendChild(followCard);
      }
      const form=$('#contentPageForm');const dialog=$('#contentPageDialog');
      if(form&&dialog){
        dialog.appendChild(form);
        const oldShortcuts=shortcuts;
        dialog.addEventListener('cancel',event=>event.preventDefault());
        pageSection.appendChild(dialog);
        pageSection.querySelectorAll('[data-open-content-page]').forEach(button=>button.addEventListener('click',async()=>{
          const slug=button.dataset.openContentPage;$('#contentPageSlug').value=slug;$('#contentPageDialogTitle').textContent=`Edit ${button.textContent.trim()} page`;
          await loadContentPage(slug);dialog.showModal();
        }));
        dialog.querySelectorAll('[data-dialog-cancel]').forEach(button=>button.addEventListener('click',()=>dialog.close()));
        form.addEventListener('submit',()=>{
          const started=Date.now();const waitForPageSave=()=>{
            const message=$('#contentPageMessage')?.textContent||'';
            if(/Information page saved/i.test(message)){if(dialog.open)dialog.close();return;}
            if(/Could not save|Every information block/i.test(message))return;
            if(Date.now()-started<30000)setTimeout(waitForPageSave,250);
          };setTimeout(waitForPageSave,250);
        });
      }
    }
    document.querySelectorAll('[data-open-builder-dialog]').forEach(button=>button.addEventListener('click',()=>{
      const dialog=document.querySelector(`dialog[data-builder-dialog="${button.dataset.openBuilderDialog}"]`);if(dialog)dialog.showModal();
    }));
    document.querySelectorAll('dialog.builder-edit-dialog [data-dialog-cancel]').forEach(button=>button.addEventListener('click',()=>button.closest('dialog').close()));
  }
  initialiseHomepageBuilderDialogs();

  // About the Creator Manager (saves into site_settings.settings.creatorProfile — zero SQL needed)
  function defaultCreatorProfile() {
    return { ...(window.FPL_DEFAULT_CREATOR || {
      enabled: true,
      kicker: 'FOUNDER & CREATOR',
      name: 'Dabhi Bharat',
      tagline: 'AI Photo Editing Prompt Creator · Sapua Video Prompts · Bilingual AI Guides',
      location: 'Saiyad Rajpara, Una, Gir Somnath, Gujarat 362550, India',
      email: 'contact@aiartistcraft.com',
      photoUrl: '/assets/creator-dabhi-bharat.jpg',
      bioHeading: 'Why I Built AI Artist Craft',
      bio: 'Hi, I am Dabhi Bharat from Gujarat, India. I created AI Artist Craft to make high-quality AI photo editing and Sapua video creation simple and free for everyone.\n\nEvery prompt and English/Hindi guide on this website is carefully drafted, tested, and organized so beginners and professionals alike can get clean, realistic results in minutes.',
      buttonText: 'Contact Me ↗',
      buttonUrl: '/page?slug=contact'
    }) };
  }
  function getCreatorFormData() {
    return {
      enabled: !!$('#creatorEnabled')?.checked,
      kicker: ($('#creatorKicker')?.value || '').trim(),
      name: ($('#creatorName')?.value || '').trim() || 'Dabhi Bharat',
      tagline: ($('#creatorTagline')?.value || '').trim(),
      location: ($('#creatorLocation')?.value || '').trim(),
      email: ($('#creatorEmail')?.value || '').trim(),
      photoUrl: ($('#creatorPhotoUrl')?.value || '').trim(),
      bioHeading: ($('#creatorBioHeading')?.value || '').trim(),
      bio: ($('#creatorBio')?.value || '').trim(),
      buttonText: ($('#creatorButtonText')?.value || '').trim(),
      buttonUrl: ($('#creatorButtonUrl')?.value || '').trim()
    };
  }
  function renderCreatorAdminPreview() {
    const host = $('#creatorAdminPreview');
    if (!host) return;
    const p = getCreatorFormData();
    const imgHtml = p.photoUrl
      ? `<img src="${escapeHtml(p.photoUrl)}" alt="${escapeHtml(p.name)}" style="width:72px;height:72px;border-radius:50%;object-fit:cover;object-position:center 22%;border:3px solid #fff;box-shadow:0 6px 16px rgba(105,89,203,0.28)">`
      : `<div style="width:72px;height:72px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#6959cb,#a855f7);color:#fff;font-size:28px;font-weight:800;border:3px solid #fff">${escapeHtml((p.name||'A').charAt(0).toUpperCase())}</div>`;
    host.innerHTML = `<div style="display:flex;align-items:center;gap:16px;padding:16px;border-radius:16px;background:linear-gradient(135deg,#f4f0ff,#fdf2f8);border:1px solid #e4dcf7;opacity:${p.enabled ? '1' : '0.55'}">${imgHtml}<div><div style="font-size:11px;font-weight:800;letter-spacing:.12em;color:#6b4fc6">${escapeHtml(p.kicker || 'FOUNDER & CREATOR')} ${p.enabled ? '· VISIBLE' : '· HIDDEN'}</div><div style="font-size:20px;font-weight:800;color:#1f1b38">${escapeHtml(p.name)}</div><div style="font-size:13px;color:#4f496b">${escapeHtml(p.location)}${p.email ? ' · ' + escapeHtml(p.email) : ''}</div></div></div>`;
  }
  function fillCreatorForm(profile) {
    const p = { ...defaultCreatorProfile(), ...(profile || {}) };
    if ($('#creatorEnabled')) $('#creatorEnabled').checked = p.enabled !== false;
    if ($('#creatorKicker')) $('#creatorKicker').value = p.kicker || '';
    if ($('#creatorName')) $('#creatorName').value = p.name || '';
    if ($('#creatorTagline')) $('#creatorTagline').value = p.tagline || '';
    if ($('#creatorLocation')) $('#creatorLocation').value = p.location || '';
    if ($('#creatorEmail')) $('#creatorEmail').value = p.email || '';
    if ($('#creatorPhotoUrl')) $('#creatorPhotoUrl').value = p.photoUrl || '';
    if ($('#creatorBioHeading')) $('#creatorBioHeading').value = p.bioHeading || '';
    if ($('#creatorBio')) $('#creatorBio').value = p.bio || '';
    if ($('#creatorButtonText')) $('#creatorButtonText').value = p.buttonText || '';
    if ($('#creatorButtonUrl')) $('#creatorButtonUrl').value = p.buttonUrl || '';
    if ($('#creatorPhotoFile')) $('#creatorPhotoFile').value = '';
    if ($('#creatorPhotoNote')) $('#creatorPhotoNote').textContent = 'JPG, PNG, or WebP. Circular crop focuses on your face automatically.';
    renderCreatorAdminPreview();
  }
  async function loadCreatorSettings() {
    try {
      const { data, error } = await client.from('site_settings').select('settings').eq('id', 1).maybeSingle();
      if (error) throw error;
      fillCreatorForm(data?.settings?.creatorProfile || defaultCreatorProfile());
    } catch (error) {
      fillCreatorForm(defaultCreatorProfile());
      if ($('#creatorSaveMessage')) setMessage($('#creatorSaveMessage'), error.message || 'Could not load Creator profile.', true);
    }
  }
  async function saveCreatorProfile(event) {
    if (event) event.preventDefault();
    const btn = $('#saveCreatorBtn');
    const msg = $('#creatorSaveMessage');
    if (btn) btn.disabled = true;
    try {
      if (msg) setMessage(msg, 'Saving creator profile…', false);
      const profile = getCreatorFormData();
      const file = $('#creatorPhotoFile')?.files?.[0];
      if (file) {
        if (msg) setMessage(msg, 'Uploading photo…', false);
        profile.photoUrl = await uploadPublicImage(file);
        if ($('#creatorPhotoUrl')) $('#creatorPhotoUrl').value = profile.photoUrl;
        if ($('#creatorPhotoFile')) $('#creatorPhotoFile').value = '';
      }
      const { data, error } = await client.from('site_settings').select('settings').eq('id', 1).maybeSingle();
      if (error) throw error;
      const settings = { ...(data?.settings || {}), creatorProfile: profile };
      const { error: saveError } = await client.from('site_settings').upsert({ id: 1, settings, updated_at: new Date().toISOString() }, { onConflict: 'id' });
      if (saveError) throw saveError;
      renderCreatorAdminPreview();
      if (msg) setMessage(msg, 'Creator profile saved! Changes are live on the website.', false);
      showToast('About the Creator updated');
    } catch (error) {
      if (msg) setMessage(msg, error.message || 'Could not save creator profile.', true);
    } finally {
      if (btn) btn.disabled = false;
    }
  }
  $('#creatorSettingsForm')?.addEventListener('submit', saveCreatorProfile);
  $('#creatorSettingsForm')?.addEventListener('input', renderCreatorAdminPreview);
  $('#creatorSettingsForm')?.addEventListener('change', renderCreatorAdminPreview);
  $('#creatorPhotoFile')?.addEventListener('change', () => {
    const file = $('#creatorPhotoFile')?.files?.[0];
    if (file && $('#creatorPhotoNote')) $('#creatorPhotoNote').textContent = `Selected: ${file.name} (${(file.size / 1024).toFixed(0)} KB) · Will upload when you save.`;
  });
  $('#creatorRemovePhotoBtn')?.addEventListener('click', () => {
    if ($('#creatorPhotoUrl')) $('#creatorPhotoUrl').value = '';
    if ($('#creatorPhotoFile')) $('#creatorPhotoFile').value = '';
    if ($('#creatorPhotoNote')) $('#creatorPhotoNote').textContent = 'Photo removed — click Save Creator Profile to apply.';
    renderCreatorAdminPreview();
  });
  $('#creatorHideBtn')?.addEventListener('click', () => {
    if ($('#creatorEnabled')) $('#creatorEnabled').checked = false;
    renderCreatorAdminPreview();
    saveCreatorProfile();
  });
  $('#creatorResetBtn')?.addEventListener('click', () => {
    fillCreatorForm(defaultCreatorProfile());
    if ($('#creatorSaveMessage')) setMessage($('#creatorSaveMessage'), 'Defaults loaded — click Save Creator Profile to apply.', false);
  });

  // Celebration Themes Studio (stored in site_settings.settings.celebrationTheme — zero SQL needed!)
  let selectedCelebrationTheme = 'newyear';
  let selectedCelebrationStyle = 1;
  let celebrationPreviewLang = 'en';
  function getCelebrationEngine() { return window.FPL_CELEBRATION_ENGINE || null; }
  function renderCelebrationThemeCards() {
    const grid = $('#celebrationThemeGrid');
    const engine = getCelebrationEngine();
    if (!grid || !engine) return;
    const list = Object.values(engine.THEMES);
    grid.innerHTML = list.map((t) => {
      const selected = t.id === selectedCelebrationTheme;
      const pills = selected
        ? `<div class="celebration-card-pills"><span class="celebration-selected-pill">Selected</span>${t.id !== 'off' ? `<span class="celebration-style-pill">Style ${selectedCelebrationStyle}/3</span>` : ''}</div>`
        : '';
      return `<button type="button" class="celebration-theme-card ${selected ? 'is-selected' : ''}" data-cel-theme="${escapeHtml(t.id)}" title="${escapeHtml(selected && t.id !== 'off' ? 'Click again to switch design style' : 'Click to preview ' + t.name)}">
        <div class="celebration-card-top">
          <span class="celebration-swatch" style="background:${t.swatch}">${escapeHtml(t.icon)}</span>
          ${pills}
        </div>
        <strong>${escapeHtml(t.name)}</strong>
        <small>${escapeHtml(t.desc)}</small>
      </button>`;
    }).join('');
    grid.querySelectorAll('[data-cel-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.celTheme;
        const theme = engine.THEMES[id];
        if (!theme) return;
        if (id === selectedCelebrationTheme && id !== 'off') {
          selectedCelebrationStyle = (selectedCelebrationStyle % 3) + 1;
          if ($('#celEnabled')) $('#celEnabled').checked = true;
        } else {
          selectedCelebrationTheme = id;
          selectedCelebrationStyle = 1;
          if ($('#celEnabled')) $('#celEnabled').checked = id !== 'off';
          if ($('#celBadgeEn')) $('#celBadgeEn').value = theme.badgeEn || '';
          if ($('#celBadgeHi')) $('#celBadgeHi').value = theme.badgeHi || '';
          if ($('#celJapText')) $('#celJapText').value = theme.japDefault || '';
          if ($('#celShowJap')) $('#celShowJap').checked = Boolean(theme.japDefault);
        }
        renderCelebrationThemeCards();
        previewCelebrationForm();
      });
    });
  }
  function getCelebrationFormData() {
    return {
      enabled: Boolean($('#celEnabled')?.checked) && selectedCelebrationTheme !== 'off',
      theme: selectedCelebrationTheme || 'off',
      styleVariant: selectedCelebrationStyle || 1,
      showBadge: Boolean($('#celShowBadge')?.checked),
      showCenterpiece: Boolean($('#celShowCenterpiece')?.checked),
      showJap: Boolean($('#celShowJap')?.checked),
      japText: ($('#celJapText')?.value || '').trim(),
      badgeEn: ($('#celBadgeEn')?.value || '').trim(),
      badgeHi: ($('#celBadgeHi')?.value || '').trim(),
      intensity: $('#celIntensity')?.value || 'normal',
      showLights: Boolean($('#celShowLights')?.checked),
      showWatermark: Boolean($('#celShowWatermark')?.checked),
      watermarkText: ($('#celWatermarkText')?.value || '').trim(),
      endDate: ($('#celEndDate')?.value || '').trim()
    };
  }
  function fillCelebrationForm(raw) {
    const engine = getCelebrationEngine();
    const cfg = engine ? engine.normalizeConfig(raw) : { theme: 'newyear', styleVariant: 1, enabled: true };
    selectedCelebrationTheme = cfg.enabled ? cfg.theme : 'off';
    selectedCelebrationStyle = cfg.styleVariant || 1;
    if ($('#celEnabled')) $('#celEnabled').checked = Boolean(cfg.enabled && cfg.theme !== 'off');
    if ($('#celShowBadge')) $('#celShowBadge').checked = cfg.showBadge !== false;
    if ($('#celShowCenterpiece')) $('#celShowCenterpiece').checked = cfg.showCenterpiece !== false;
    if ($('#celShowJap')) $('#celShowJap').checked = cfg.showJap !== false;
    if ($('#celJapText')) $('#celJapText').value = cfg.japText || (engine?.THEMES?.[cfg.theme]?.japDefault || '');
    if ($('#celBadgeEn')) $('#celBadgeEn').value = cfg.badgeEn || '';
    if ($('#celBadgeHi')) $('#celBadgeHi').value = cfg.badgeHi || '';
    if ($('#celIntensity')) $('#celIntensity').value = cfg.intensity || 'normal';
    if ($('#celShowLights')) $('#celShowLights').checked = cfg.showLights !== false;
    if ($('#celShowWatermark')) $('#celShowWatermark').checked = cfg.showWatermark !== false;
    if ($('#celWatermarkText')) $('#celWatermarkText').value = cfg.watermarkText || '2027';
    if ($('#celEndDate')) $('#celEndDate').value = cfg.endDate || '';
    renderCelebrationThemeCards();
    previewCelebrationForm();
  }
  function previewCelebrationForm() {
    const engine = getCelebrationEngine();
    const hero = $('#celebrationPreviewHero');
    const chip = $('#celebrationActiveLabel');
    const cycleBtn = $('#celebrationCycleStyleBtn');
    if (!engine || !hero) return;
    const cfg = getCelebrationFormData();
    const active = Boolean(cfg.enabled && cfg.theme !== 'off');
    const t = engine.THEMES[cfg.theme] || engine.THEMES.off;
    const styleName = (engine.STYLE_LABELS && engine.STYLE_LABELS[cfg.styleVariant]) || `Style ${cfg.styleVariant}`;
    if (chip) chip.textContent = active ? `${t.icon} ${t.name} · ${styleName} (${cfg.styleVariant}/3)` : 'Normal Blue Header (Off)';
    if (cycleBtn) cycleBtn.disabled = !active;
    engine.mount(hero, cfg, { ignoreExpiry: true, forceAnimate: true, previewLang: celebrationPreviewLang });
  }
  async function loadCelebrationSettings() {
    const engine = getCelebrationEngine();
    if (!engine) return;
    try {
      const { data, error } = await client.from('site_settings').select('settings').eq('id', 1).maybeSingle();
      if (error) throw error;
      fillCelebrationForm(data?.settings?.celebrationTheme || engine.DEFAULT_CONFIG);
      if ($('#celebrationSaveMessage')) setMessage($('#celebrationSaveMessage'), '');
    } catch (error) {
      fillCelebrationForm(engine.DEFAULT_CONFIG);
      if ($('#celebrationSaveMessage')) setMessage($('#celebrationSaveMessage'), error.message || 'Could not load celebration settings.', true);
    }
  }
  async function saveCelebrationSettings(event) {
    if (event) event.preventDefault();
    const btn = $('#saveCelebrationBtn');
    const msg = $('#celebrationSaveMessage');
    if (btn) btn.disabled = true;
    try {
      if (msg) setMessage(msg, 'Saving celebration theme…', false);
      const cfg = getCelebrationFormData();
      const { data, error } = await client.from('site_settings').select('settings').eq('id', 1).maybeSingle();
      if (error) throw error;
      const settings = { ...(data?.settings || {}), celebrationTheme: cfg };
      const { error: saveError } = await client.from('site_settings').upsert({ id: 1, settings, updated_at: new Date().toISOString() }, { onConflict: 'id' });
      if (saveError) throw saveError;
      try { localStorage.setItem('aac-celebration-theme-v1', JSON.stringify(cfg)); } catch (_) {}
      previewCelebrationForm();
      if (msg) setMessage(msg, cfg.enabled ? 'Saved! Celebration animation is now LIVE on the homepage blue header.' : 'Saved! Homepage header is back to normal blue.', false);
      toast(cfg.enabled ? 'Celebration theme updated live!' : 'Celebration turned off.');
    } catch (error) {
      if (msg) setMessage(msg, error.message || 'Could not save celebration theme.', true);
    } finally {
      if (btn) btn.disabled = false;
    }
  }
  $('#celebrationForm')?.addEventListener('submit', saveCelebrationSettings);
  $('#celebrationForm')?.addEventListener('input', previewCelebrationForm);
  $('#celebrationForm')?.addEventListener('change', previewCelebrationForm);
  $$('[data-cel-preview-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      celebrationPreviewLang = btn.dataset.celPreviewLang === 'hi' ? 'hi' : 'en';
      $$('[data-cel-preview-lang]').forEach((b) => b.classList.toggle('active', b === btn));
      previewCelebrationForm();
    });
  });
  $('#celebrationCycleStyleBtn')?.addEventListener('click', () => {
    if (selectedCelebrationTheme === 'off') return;
    selectedCelebrationStyle = (selectedCelebrationStyle % 3) + 1;
    if ($('#celEnabled')) $('#celEnabled').checked = true;
    renderCelebrationThemeCards();
    previewCelebrationForm();
  });
  $('#celebrationQuickOffBtn')?.addEventListener('click', () => {
    selectedCelebrationTheme = 'off';
    selectedCelebrationStyle = 1;
    if ($('#celEnabled')) $('#celEnabled').checked = false;
    renderCelebrationThemeCards();
    saveCelebrationSettings();
  });
  $('#celebrationResetBtn')?.addEventListener('click', () => {
    const engine = getCelebrationEngine();
    if (!engine) return;
    const t = engine.THEMES[selectedCelebrationTheme] || engine.THEMES.newyear;
    selectedCelebrationStyle = 1;
    if ($('#celBadgeEn')) $('#celBadgeEn').value = t.badgeEn || '';
    if ($('#celBadgeHi')) $('#celBadgeHi').value = t.badgeHi || '';
    if ($('#celJapText')) $('#celJapText').value = t.japDefault || '';
    if ($('#celShowCenterpiece')) $('#celShowCenterpiece').checked = true;
    if ($('#celShowJap')) $('#celShowJap').checked = Boolean(t.japDefault);
    if ($('#celIntensity')) $('#celIntensity').value = 'normal';
    if ($('#celShowBadge')) $('#celShowBadge').checked = true;
    if ($('#celShowLights')) $('#celShowLights').checked = true;
    if ($('#celShowWatermark')) $('#celShowWatermark').checked = true;
    if ($('#celWatermarkText')) $('#celWatermarkText').value = '2027';
    if ($('#celEndDate')) $('#celEndDate').value = '';
    renderCelebrationThemeCards();
    previewCelebrationForm();
    if ($('#celebrationSaveMessage')) setMessage($('#celebrationSaveMessage'), 'Defaults loaded — click Save & Apply Live.', false);
  });

  // Clear guide form when creating a new prompt + wire Prompt Guide & FAQ helpers
  function renderPgFaqRows(list = []) {
    const host = $('#pgFaqRows');
    if (!host) return;
    const rows = Array.isArray(list) ? list : [];
    host.innerHTML = rows.map((f, i) => `
      <div class="pg-faq-admin-row" style="display:grid;gap:6px;padding:10px;border:1px solid #e2dcf4;border-radius:10px;background:#faf8ff">
        <div style="display:flex;gap:8px;align-items:center">
          <input type="text" class="pg-faq-q" value="${escapeHtml(f?.q || '')}" placeholder="Question ${i + 1}" style="flex:1">
          <button type="button" class="btn btn-quiet btn-small" data-remove-pg-faq="${i}" aria-label="Remove FAQ">×</button>
        </div>
        <textarea class="pg-faq-a" rows="2" placeholder="Clear helpful answer…">${escapeHtml(f?.a || '')}</textarea>
      </div>`).join('') || '<small style="color:#666">No FAQ added yet. Click "Auto-Fill" or "＋ Add FAQ".</small>';
  }
  function fillPromptGuideForm(article) {
    const a = article && typeof article === 'object' ? article : null;
    if ($('#pgIntroEn')) $('#pgIntroEn').value = a?.intro_en || '';
    if ($('#pgIntroHi')) $('#pgIntroHi').value = a?.intro_hi || '';
    if ($('#pgSteps')) $('#pgSteps').value = Array.isArray(a?.steps) ? a.steps.join('\n') : '';
    if ($('#pgIdeas')) $('#pgIdeas').value = Array.isArray(a?.ideas) ? a.ideas.join('\n') : '';
    renderPgFaqRows(Array.isArray(a?.faq) ? a.faq : []);
  }
  function collectPromptGuideForm() {
    const intro_en = ($('#pgIntroEn')?.value || '').trim();
    const intro_hi = ($('#pgIntroHi')?.value || '').trim();
    const steps = ($('#pgSteps')?.value || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const ideas = ($('#pgIdeas')?.value || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const faq = [...document.querySelectorAll('#pgFaqRows .pg-faq-admin-row')].map(row => ({
      q: (row.querySelector('.pg-faq-q')?.value || '').trim(),
      a: (row.querySelector('.pg-faq-a')?.value || '').trim()
    })).filter(f => f.q && f.a);
    if (!intro_en && !intro_hi && !steps.length && !ideas.length && !faq.length) return null;
    return { intro_en, intro_hi, steps, ideas, faq };
  }
  $('#pgFaqRows')?.addEventListener('click', event => {
    const btn = event.target.closest('[data-remove-pg-faq]');
    if (!btn) return;
    const current = [...document.querySelectorAll('#pgFaqRows .pg-faq-admin-row')].map(row => ({
      q: row.querySelector('.pg-faq-q')?.value || '',
      a: row.querySelector('.pg-faq-a')?.value || ''
    }));
    current.splice(Number(btn.dataset.removePgFaq), 1);
    renderPgFaqRows(current);
  });
  $('#addPgFaqBtn')?.addEventListener('click', () => {
    const current = [...document.querySelectorAll('#pgFaqRows .pg-faq-admin-row')].map(row => ({
      q: row.querySelector('.pg-faq-q')?.value || '',
      a: row.querySelector('.pg-faq-a')?.value || ''
    }));
    current.push({ q: '', a: '' });
    renderPgFaqRows(current);
  });
  $('#clearPromptGuideBtn')?.addEventListener('click', () => {
    fillPromptGuideForm(null);
    if ($('#promptGuideHint')) $('#promptGuideHint').textContent = 'Guide cleared — click Save prompt to remove it from this page.';
  });
  $('#autoFillPromptGuideBtn')?.addEventListener('click', () => {
    if (!window.FPLPromptGuide?.generate) {
      if ($('#promptGuideHint')) $('#promptGuideHint').textContent = 'Auto-fill helper did not load. Refresh Admin Panel.';
      return;
    }
    const generated = window.FPLPromptGuide.generate({
      title: $('#title')?.value || '',
      category: $('#category')?.value || '',
      aspect_ratio: $('#aspectRatio')?.value || '4:5',
      about_text: $('#aboutText')?.value || '',
      content_text: $('#promptEn')?.value || ''
    });
    fillPromptGuideForm(generated);
    if ($('#promptGuideHint')) $('#promptGuideHint').textContent = 'Draft generated from your Title, About, Ratio & Prompt — review/edit if you like, then click Save prompt!';
    showToast('Prompt Guide & FAQ auto-filled');
  });

  // Startup.
  (async () => {
    if (!client) { showLogin('Supabase client did not load. Check the Supabase scripts and refresh.', true); return; }
    try {
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      if (data.session?.user) { await verifyAdmin(data.session.user); showDashboard(); }
      else showLogin();
    } catch (error) { await client.auth.signOut(); showLogin(error.message || 'Unable to verify your session.', true); }
  })();
})();
