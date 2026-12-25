/* Clean Both / English / Hindi reader toggle for AI Artist Craft guides.
   Both languages stay present in raw HTML for Google and AdSense crawlers. */
(() => {
  'use strict';
  const article = document.querySelector('.article-card');
  const en = article?.querySelector('.english-guide-section');
  const hi = article?.querySelector('.hindi-guide-section');
  if (!article || !en || !hi) return;

  const bar = document.createElement('div');
  bar.className = 'lang-filter-bar';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Choose guide reading language');
  bar.innerHTML = [
    ['both', 'English + हिन्दी'],
    ['en', 'English Only'],
    ['hi', 'केवल हिन्दी']
  ].map(([mode, label]) => `<button type="button" class="lang-filter-btn${mode === 'both' ? ' active' : ''}" data-guide-lang="${mode}">${label}</button>`).join('');

  const meta = article.querySelector('.article-meta');
  if (meta) meta.insertAdjacentElement('afterend', bar);
  else article.prepend(bar);

  const apply = mode => {
    en.hidden = mode === 'hi';
    hi.hidden = mode === 'en';
    bar.querySelectorAll('[data-guide-lang]').forEach(btn => {
      const active = btn.dataset.guideLang === mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  };

  bar.addEventListener('click', event => {
    const btn = event.target.closest('[data-guide-lang]');
    if (!btn) return;
    apply(btn.dataset.guideLang);
  });
})();
