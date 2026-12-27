(() => {
  const $ = (selector) => document.querySelector(selector);
  const year = $('#detailYear'); if (year) year.textContent = new Date().getFullYear();
  const client = window.supabaseClient || null;
  if (!client) return;
  client.from('site_settings').select('settings').eq('id', 1).maybeSingle().then(({data,error}) => {
    if (error || !data?.settings) return;
    const settings = data.settings, footer = settings.footer || {}, root = document.documentElement;
    const safeColor = (value,fallback) => /^#[0-9a-f]{3,8}$/i.test(String(value || '')) ? value : fallback;
    const safeFonts = ['Poppins','Inter','Roboto','Arial','Montserrat','Open Sans'];
    const font = safeFonts.includes(footer.fontFamily) ? footer.fontFamily : 'Poppins';
    root.style.setProperty('--site-footer-bg', safeColor(footer.background,'#071a33'));
    root.style.setProperty('--site-footer-color', safeColor(footer.textColor,'#f5f7ff'));
    root.style.setProperty('--site-footer-font', `'${font}', Arial, sans-serif`);
    root.style.setProperty('--site-footer-font-size', `${Math.min(20,Math.max(10,Number(footer.fontSize)||13))}px`);
    const email = String(settings.contactEmail || '').trim(), emailLink = $('#footerEmailLink');
    if (emailLink) { emailLink.href = email ? `mailto:${email}` : '/page?slug=contact'; emailLink.textContent = email || 'Email us'; }
    const socials = (Array.isArray(settings.socials) ? settings.socials : []).filter(item => item && /^https?:\/\//i.test(String(item.url || '')));
    const marks = {
      instagram: ['is-instagram', '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.6" r="1.2" fill="#fff" stroke="none"/></svg>'],
      facebook: ['is-facebook', '<svg viewBox="0 0 24 24" width="20" height="20" fill="#fff" aria-hidden="true"><path d="M13.6 21v-8.1h2.7l.4-3.2h-3.1V7.7c0-.9.3-1.6 1.6-1.6h1.7V3.2c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.4v3.2h2.8V21h3.4z"/></svg>'],
      threads: ['is-threads', '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="#fff" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12a7 7 0 1 0-2.5 5.4"/><path d="M15.6 12c0 2.1-1.3 3.4-3.2 3.4-1.7 0-2.9-1.1-2.9-2.6 0-1.7 1.5-2.7 3.8-2.7 1.5 0 3.1.4 4.1 1.4 1.1 1.1 1.4 2.7 1 4.2"/><path d="M9.6 9.3c.6-1 1.7-1.6 3.1-1.6 2.1 0 3.3 1.2 3.3 3.4"/></svg>'],
      whatsapp: ['is-whatsapp', '<svg viewBox="0 0 24 24" width="20" height="20" fill="#fff" aria-hidden="true"><path d="M12 2.2a9.6 9.6 0 0 0-8.2 14.6L2.5 21.8l5.1-1.3A9.6 9.6 0 1 0 12 2.2zm0 17.4a7.8 7.8 0 0 1-4-1.1l-.3-.2-3 .8.8-2.9-.2-.3A7.8 7.8 0 1 1 12 19.6zm4.3-5.8c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.4 6.4 0 0 1-3.1-2.7c-.2-.4.2-.3.6-1.1a.4.4 0 0 0 0-.4l-.7-1.7c-.2-.4-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.1 5 5 0 0 0 1.1 2.7 11.4 11.4 0 0 0 4.4 3.9c1.6.7 2.2.8 3 .6a2.6 2.6 0 0 0 1.7-1.2 2 2 0 0 0 .1-1.2c0-.1-.2-.2-.4-.3z"/></svg>'],
      youtube: ['is-youtube', '<svg viewBox="0 0 24 24" width="20" height="20" fill="#fff" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.5 2.5 0 0 0-1.8 1.8A26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3L10 15z"/></svg>'],
      telegram: ['is-telegram', '<svg viewBox="0 0 24 24" width="19" height="19" fill="#fff" aria-hidden="true"><path d="M21.4 4.2 2.9 11.3c-1.2.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.2-2.1 4.6 3.4c.8.5 1.5.2 1.7-.8l3-14.4c.3-1.2-.5-1.8-1.3-1.4zM8.5 13.7l9.2-5.8c.4-.3.8-.1.5.2l-7.6 6.9-.3 3.2-1.8-4.5z"/></svg>'],
      x: ['is-x', '<svg viewBox="0 0 24 24" width="18" height="18" fill="#fff" aria-hidden="true"><path d="M18.2 3h3l-6.6 7.5L22.3 21h-6l-4.7-6.2L6.2 21h-3l7-8L2.7 3h6.2l4.2 5.6L18.2 3zm-1 16.2h1.7L7.9 4.7H6.1l11.1 14.5z"/></svg>'],
      twitter: ['is-x', '<svg viewBox="0 0 24 24" width="18" height="18" fill="#fff" aria-hidden="true"><path d="M18.2 3h3l-6.6 7.5L22.3 21h-6l-4.7-6.2L6.2 21h-3l7-8L2.7 3h6.2l4.2 5.6L18.2 3zm-1 16.2h1.7L7.9 4.7H6.1l11.1 14.5z"/></svg>']
    };
    const fallbackSvg = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="#fff" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>';
    const grid = $('#footerSocialLinks');
    if (grid) grid.innerHTML = socials.length ? socials.map(item => {
      const platform = String(item.platform || 'Social'), key = platform.toLowerCase(), mark = marks[key] || ['social-generic', fallbackSvg];
      const url = String(item.url).replace(/&/g,'&amp;').replace(/"/g,'&quot;');
      const safeLabel = platform.replace(/[<>&"]/g,'');
      return `<a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="Follow on ${safeLabel}" title="${safeLabel}"><span class="footer-social-mark ${key} ${mark[0]}">${mark[1]}</span>${safeLabel} ↗</a>`;
    }).join('') : '<a href="/page?slug=contact">Connect with us ↗</a>';
  }).catch(() => {});
})();
