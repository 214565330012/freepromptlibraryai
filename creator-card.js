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

  const SOCIAL_SVGS = {
    instagram: {
      cls: 'is-instagram',
      svg: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.6" r="1.2" fill="#fff" stroke="none"/></svg>'
    },
    facebook: {
      cls: 'is-facebook',
      svg: '<svg viewBox="0 0 24 24" width="21" height="21" fill="#fff" aria-hidden="true"><path d="M13.6 21v-8.1h2.7l.4-3.2h-3.1V7.7c0-.9.3-1.6 1.6-1.6h1.7V3.2c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.4v3.2h2.8V21h3.4z"/></svg>'
    },
    threads: {
      cls: 'is-threads',
      svg: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12a7 7 0 1 0-2.5 5.4"/><path d="M15.6 12c0 2.1-1.3 3.4-3.2 3.4-1.7 0-2.9-1.1-2.9-2.6 0-1.7 1.5-2.7 3.8-2.7 1.5 0 3.1.4 4.1 1.4 1.1 1.1 1.4 2.7 1 4.2"/><path d="M9.6 9.3c.6-1 1.7-1.6 3.1-1.6 2.1 0 3.3 1.2 3.3 3.4"/></svg>'
    },
    whatsapp: {
      cls: 'is-whatsapp',
      svg: '<svg viewBox="0 0 24 24" width="21" height="21" fill="#fff" aria-hidden="true"><path d="M12 2.2a9.6 9.6 0 0 0-8.2 14.6L2.5 21.8l5.1-1.3A9.6 9.6 0 1 0 12 2.2zm0 17.4a7.8 7.8 0 0 1-4-1.1l-.3-.2-3 .8.8-2.9-.2-.3A7.8 7.8 0 1 1 12 19.6zm4.3-5.8c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.4 6.4 0 0 1-3.1-2.7c-.2-.4.2-.3.6-1.1a.4.4 0 0 0 0-.4l-.7-1.7c-.2-.4-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.1 5 5 0 0 0 1.1 2.7 11.4 11.4 0 0 0 4.4 3.9c1.6.7 2.2.8 3 .6a2.6 2.6 0 0 0 1.7-1.2 2 2 0 0 0 .1-1.2c0-.1-.2-.2-.4-.3z"/></svg>'
    },
    youtube: {
      cls: 'is-youtube',
      svg: '<svg viewBox="0 0 24 24" width="21" height="21" fill="#fff" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.5 2.5 0 0 0-1.8 1.8A26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3L10 15z"/></svg>'
    },
    telegram: {
      cls: 'is-telegram',
      svg: '<svg viewBox="0 0 24 24" width="20" height="20" fill="#fff" aria-hidden="true"><path d="M21.4 4.2 2.9 11.3c-1.2.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.2-2.1 4.6 3.4c.8.5 1.5.2 1.7-.8l3-14.4c.3-1.2-.5-1.8-1.3-1.4zM8.5 13.7l9.2-5.8c.4-.3.8-.1.5.2l-7.6 6.9-.3 3.2-1.8-4.5z"/></svg>'
    },
    x: {
      cls: 'is-x',
      svg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="#fff" aria-hidden="true"><path d="M18.2 3h3l-6.6 7.5L22.3 21h-6l-4.7-6.2L6.2 21h-3l7-8L2.7 3h6.2l4.2 5.6L18.2 3zm-1 16.2h1.7L7.9 4.7H6.1l11.1 14.5z"/></svg>'
    },
    twitter: {
      cls: 'is-x',
      svg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="#fff" aria-hidden="true"><path d="M18.2 3h3l-6.6 7.5L22.3 21h-6l-4.7-6.2L6.2 21h-3l7-8L2.7 3h6.2l4.2 5.6L18.2 3zm-1 16.2h1.7L7.9 4.7H6.1l11.1 14.5z"/></svg>'
    }
  };
  const FALLBACK_SOCIAL_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>';

  function buildSocialRow(socials) {
    const list = (Array.isArray(socials) ? socials : []).filter(item => item && /^https?:\/\//i.test(String(item.url || '').trim()));
    if (!list.length) return '';
    return `<div class="creator-social-bar" aria-label="Follow us on social media"><span class="creator-social-label">Follow us on</span><div class="creator-social-icons">${list.map(item => {
      const label = String(item.platform || 'Social').trim();
      const key = label.toLowerCase();
      const match = SOCIAL_SVGS[key] || { cls: 'is-generic', svg: FALLBACK_SOCIAL_SVG };
      return `<a class="creator-social-icon ${match.cls}" href="${esc(String(item.url).trim())}" target="_blank" rel="noopener noreferrer" aria-label="Follow on ${esc(label)}" title="${esc(label)}">${match.svg}</a>`;
    }).join('')}</div></div>`;
  }

  function renderInto(host, profile, socials) {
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
    const socialRowHtml = buildSocialRow(socials);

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
          ${socialRowHtml}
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

  function upgradeFooterSocialIcons() {
    const container = document.getElementById('footerSocialLinks');
    if (!container) return;
    container.querySelectorAll('a').forEach(link => {
      if (link.dataset.svgUpgraded === '1') return;
      const mark = link.querySelector('.footer-social-mark');
      if (!mark) return;
      const rawLabel = (link.textContent || '').replace(/↗/g, '').trim();
      const classHit = ['instagram', 'facebook', 'threads', 'whatsapp', 'youtube', 'telegram', 'twitter', 'x']
        .find(k => mark.classList.contains(k));
      const key = (classHit || rawLabel.replace(/^[A-Za-z]\s+/, '')).toLowerCase().trim();
      const cleanKey = Object.keys(SOCIAL_SVGS).find(k => key === k || key.includes(k));
      if (cleanKey) {
        const match = SOCIAL_SVGS[cleanKey];
        mark.classList.add(match.cls);
        mark.innerHTML = match.svg;
        const label = cleanKey.charAt(0).toUpperCase() + cleanKey.slice(1);
        if (!link.getAttribute('aria-label')) link.setAttribute('aria-label', `Follow on ${label}`);
        if (!link.getAttribute('title')) link.setAttribute('title', label);
      } else {
        mark.innerHTML = FALLBACK_SOCIAL_SVG;
        if (rawLabel && !link.getAttribute('aria-label')) link.setAttribute('aria-label', rawLabel);
      }
      link.dataset.svgUpgraded = '1';
    });
  }

  function observeFooterSocials() {
    upgradeFooterSocialIcons();
    const container = document.getElementById('footerSocialLinks');
    if (!container || typeof MutationObserver === 'undefined') return;
    const obs = new MutationObserver(() => upgradeFooterSocialIcons());
    obs.observe(container, { childList: true });
  }

  const hosts = getHosts();
  hosts.forEach(host => renderInto(host, DEFAULT_CREATOR, []));
  updateFooterCredit(DEFAULT_CREATOR);
  observeFooterSocials();

  const client = window.supabaseClient || null;
  if (!client) return;
  client.from('site_settings').select('settings').eq('id', 1).maybeSingle()
    .then(({ data, error }) => {
      if (error || !data?.settings) return;
      const merged = data.settings.creatorProfile ? { ...DEFAULT_CREATOR, ...data.settings.creatorProfile } : DEFAULT_CREATOR;
      const socials = Array.isArray(data.settings.socials) ? data.settings.socials : [];
      hosts.forEach(host => renderInto(host, merged, socials));
      updateFooterCredit(merged);
      upgradeFooterSocialIcons();
      if (window.FPLGetLanguage && window.FPLGetLanguage() === 'hi' && window.FPLApplyGlobalLanguage) {
        window.FPLApplyGlobalLanguage('hi', false);
      }
    })
    .catch(() => {});
})();
