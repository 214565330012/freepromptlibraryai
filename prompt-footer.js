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
    if (emailLink) { emailLink.href = email ? `mailto:${email}` : 'page.html?slug=contact'; emailLink.textContent = email ? `Email: ${email}` : 'Email us'; }
    const socials = (Array.isArray(settings.socials) ? settings.socials : []).filter(item => item && /^https?:\/\//i.test(String(item.url || '')));
    const marks = {instagram:['I','instagram'],facebook:['f','facebook'],threads:['t','threads'],whatsapp:['W','whatsapp']};
    const grid = $('#footerSocialLinks');
    if (grid) grid.innerHTML = socials.length ? socials.map(item => {
      const platform = String(item.platform || 'Social'), key = platform.toLowerCase(), mark = marks[key] || [platform.slice(0,1).toUpperCase(),'social-generic'];
      const url = String(item.url).replace(/&/g,'&amp;').replace(/"/g,'&quot;');
      return `<a href="${url}" target="_blank" rel="noopener noreferrer"><span class="footer-social-mark ${mark[1]}">${mark[0]}</span>${platform.replace(/[<>&"]/g,'')} ↗</a>`;
    }).join('') : '<span class="footer-social-empty">Social links will appear here.</span>';
  }).catch(() => {});
})();
