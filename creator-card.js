/* Shared dynamic About the Creator card (Homepage, About page, Guides hub).
   Editable live from Admin Panel -> About the Creator (stored in site_settings.settings.creatorProfile). */
(() => {
  'use strict';
  const DEFAULT_CREATOR = {
    enabled: true,
    kicker: 'FOUNDER & CREATOR',
    name: 'Dabhi Bharat',
    tagline: 'AI Photo Editing Prompt Creator · Sapua Video Prompts · Bilingual AI Guides',
    location: 'Saiyad Rajpara, Una, Gir Somnath, Gujarat 362550, India',
    email: 'contact@aiartistcraft.com',
    photoUrl: '/assets/creator-dabhi-bharat.jpg',
    bioHeading: 'Why I Built AI Artist Craft',
    bio: 'Hi, I am Dabhi Bharat from Gujarat, India. I created AI Artist Craft to make high-quality AI photo editing and Sapua video creation simple and free for everyone.\n\nMany creators find great AI images on social media but struggle to write clear prompts that preserve natural faces, lighting, and clothing textures. Every prompt and English/Hindi guide on this website is carefully drafted, tested, and organized so beginners and professionals alike can get clean, realistic results in minutes.',
    buttonText: 'Contact Me ↗',
    buttonUrl: '/page?slug=contact'
  };

  window.FPL_DEFAULT_CREATOR = DEFAULT_CREATOR;

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  function safeUrl(value, fallback = '/page?slug=contact') {
    const s = String(value || '').trim();
    if (/^(\/|https?:\/\/|mailto:)/i.test(s)) return s;
    return fallback;
  }

  function renderInto(host, profile) {
    if (!host) return;
    if (profile.enabled === false) {
      host.hidden = true;
      host.innerHTML = '';
      return;
    }
    host.hidden = false;
    const isAboutPage = location.pathname.replace(/\.html$/i, '').endsWith('/page') && new URLSearchParams(location.search).get('slug') === 'about';
    const isCompact = host.dataset.creatorMode === 'compact';
    const name = String(profile.name || DEFAULT_CREATOR.name).trim();
    const initial = (name.charAt(0) || 'A').toUpperCase();
    const photoUrl = String(profile.photoUrl || '').trim();
    const avatarHtml = photoUrl && /^(\/|https?:\/\/)/i.test(photoUrl)
      ? `<img src="${esc(photoUrl)}" alt="${esc(name)} — Founder of AI Artist Craft" loading="lazy" decoding="async">`
      : `<span class="creator-avatar-fallback" aria-hidden="true">${esc(initial)}</span>`;
    const paragraphs = String(profile.bio || '')
      .split(/\r?\n\s*\r?\n|\r?\n/)
      .map(line => line.trim())
      .filter(Boolean)
      .map(line => `<p>${esc(line)}</p>`)
      .join('');
    const btnUrl = safeUrl(profile.buttonUrl, '/page?slug=contact');
    const isExternal = /^https?:\/\//i.test(btnUrl);
    const secondaryBtn = !isAboutPage
      ? `<a class="creator-cta-btn creator-cta-secondary" href="/page?slug=about">About Us →</a>`
      : '';

    host.innerHTML = `<article class="creator-glass-card" aria-label="About the Creator">
      <div class="creator-header-row">
        <div class="creator-avatar-ring">${avatarHtml}</div>
        <div class="creator-info-col">
          <span class="creator-kicker">${esc(profile.kicker || DEFAULT_CREATOR.kicker)}</span>
          <h2 class="creator-name">${esc(name)}</h2>
          ${profile.tagline ? `<p class="creator-tagline">${esc(profile.tagline)}</p>` : ''}
          <div class="creator-meta-list">
            ${profile.location ? `<span class="creator-meta-item">📍 ${esc(profile.location)}</span>` : ''}
            ${profile.email ? `<span class="creator-meta-item">✉ <a href="mailto:${esc(profile.email)}">${esc(profile.email)}</a></span>` : ''}
          </div>
          <div class="creator-actions">
            ${profile.buttonText ? `<a class="creator-cta-btn" href="${esc(btnUrl)}"${isExternal ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(profile.buttonText)}</a>` : ''}
            ${secondaryBtn}
          </div>
        </div>
      </div>
      ${(!isCompact && paragraphs) ? `<div class="creator-bio-block">${profile.bioHeading ? `<h3>${esc(profile.bioHeading)}</h3>` : ''}${paragraphs}</div>` : ''}
    </article>`;
  }

  function updateFooterCredit(profile) {
    const name = String(profile?.name || DEFAULT_CREATOR.name).trim();
    document.querySelectorAll('.copyright').forEach(node => {
      if (node.querySelector('.footer-creator-credit')) {
        const link = node.querySelector('.footer-creator-credit a');
        if (link) link.textContent = name;
        return;
      }
      if (profile?.enabled === false) return;
      const line = document.createElement('span');
      line.className = 'footer-creator-credit';
      line.innerHTML = `Created &amp; maintained by <a href="/page?slug=about#creator">${esc(name)}</a>`;
      node.appendChild(line);
    });
  }

  function getHosts() {
    const hosts = [...document.querySelectorAll('[data-creator-card]')];
    // Auto-mount on /page?slug=about right above contentPageCard
    const cleanPath = location.pathname.replace(/\.html$/i, '');
    const isAbout = cleanPath.endsWith('/page') && new URLSearchParams(location.search).get('slug') === 'about';
    if (isAbout && !hosts.length) {
      const card = document.querySelector('.content-page-card');
      if (card) {
        const section = document.createElement('section');
        section.id = 'creator';
        section.className = 'creator-section';
        section.style.padding = '0';
        section.style.margin = '0 0 24px';
        section.setAttribute('data-creator-card', 'true');
        card.insertAdjacentElement('beforebegin', section);
        hosts.push(section);
      }
    }
    return hosts;
  }

  const hosts = getHosts();
  hosts.forEach(host => renderInto(host, DEFAULT_CREATOR));
  updateFooterCredit(DEFAULT_CREATOR);

  const client = window.supabaseClient || null;
  if (!client) return;
  client.from('site_settings').select('settings').eq('id', 1).maybeSingle()
    .then(({ data, error }) => {
      if (error || !data?.settings?.creatorProfile) return;
      const merged = { ...DEFAULT_CREATOR, ...data.settings.creatorProfile };
      hosts.forEach(host => renderInto(host, merged));
      updateFooterCredit(merged);
    })
    .catch(() => {});
})();
