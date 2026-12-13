(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  let prompts = Array.isArray(window.PROMPTS) ? window.PROMPTS.slice() : [];
  let query = '';
  const params = new URLSearchParams(location.search);
  const view = (params.get('view') || 'all').toLowerCase();
  let celebrationPromptIds = new Set();
  const celebrationNames = ['Birthday','Birthday Prompt','Birthday Photo Prompt','Wedding','Wedding Prompt','Wedding Photo Prompt','Festival','Festival Prompt','Festival Photo Prompt','Engagement','Engagement Prompt','Engagement Photo Prompt'];
  const celebrationWords = /\b(birthday|wedding|festival|engagement)\b/i;

  const renderCard = prompt => {
    const title = prompt.title || 'Untitled Prompt';
    const description = String(prompt.content_text || prompt.prompt_en || prompt.about_text || '');
    const image = prompt.thumbnail_url || prompt.image_url || '';
    return `<a class="prompt-card" href="prompt.html?id=${encodeURIComponent(prompt.id)}" aria-label="Open ${esc(title)} prompt">
      <div class="card-image">${image ? `<img class="card-sample-image" data-fpl-src="${esc(image)}" alt="${esc(title)} thumbnail" width="640" height="360" loading="lazy" decoding="async">` : '<span class="card-image-placeholder" aria-hidden="true">✦</span>'}</div>
      <div class="card-body"><h3>${esc(title)}</h3><p>${esc(description.slice(0,175))}${description.length>175?'…':''}</p><span class="get-prompt">Get Prompt →</span></div>
    </a>`;
  };

  function belongsToView(item) {
    if (view === 'photo') return String(item.type || '').toLowerCase() === 'photo';
    if (view === 'celebration') {
      const id = Number(item.id);
      if (celebrationPromptIds.has(id)) return true;
      const category = String(item.category || '').trim();
      const text = [item.title, item.title_hi, item.category, item.type, item.prompt_en, item.prompt_hi, item.about_text].filter(Boolean).join(' ');
      return celebrationNames.some(name => category.toLowerCase() === name.toLowerCase()) || celebrationWords.test(text);
    }
    return true;
  }

  function draw() {
    const filtered = prompts.filter(item => {
      if (!belongsToView(item)) return false;
      if (!query) return true;
      const text = [item.title,item.title_hi,item.category,item.type,item.prompt_en,item.prompt_hi,item.about_text].filter(Boolean).join(' ').toLowerCase();
      return text.includes(query);
    });
    $('#allPromptsGrid').innerHTML = filtered.map(renderCard).join('');
    $('#allPromptsNoResults').hidden = filtered.length > 0;
    const count = $('#allPromptsCount');
    if (count) count.textContent = query ? `${filtered.length} matching prompts` : `${filtered.length} prompts in this collection`;
    if (window.FPLLazyLoad?.scan) window.FPLLazyLoad.scan($('#allPromptsGrid'));
  }

  function setCollectionHeading() {
    const heading = document.querySelector('.all-prompts-heading h1');
    const intro = document.querySelector('.all-prompts-heading > p');
    const subtitle = document.querySelector('.all-prompts-heading > span');
    if (view === 'photo') {
      document.title = 'All Photo Prompts | FreePromptLibraryAI';
      if (heading) heading.textContent = 'All Photo Prompts';
      if (intro) intro.textContent = 'EXPLORE ALL PHOTO PROMPTS';
      if (subtitle) subtitle.textContent = 'Browse every published AI photo prompt in one place.';
    } else if (view === 'celebration') {
      document.title = 'Birthday, Wedding, Festival & Engagement Prompts | FreePromptLibraryAI';
      if (heading) heading.textContent = 'All Celebration Prompts';
      if (intro) intro.textContent = 'EXPLORE CELEBRATION PROMPTS';
      if (subtitle) subtitle.textContent = 'Browse Birthday, Wedding, Festival and Engagement prompts together.';
    }
  }

  async function loadCelebrationAssignments(client) {
    if (!client || view !== 'celebration') return;
    try {
      const { data: categories, error: categoryError } = await client.from('prompt_categories').select('id,name').in('name', celebrationNames);
      if (categoryError) throw categoryError;
      const ids = (categories || []).map(item => Number(item.id));
      if (!ids.length) return;
      const { data: links, error: linkError } = await client.from('prompt_category_items').select('prompt_id').in('category_id', ids);
      if (linkError) throw linkError;
      celebrationPromptIds = new Set((links || []).map(item => Number(item.prompt_id)));
    } catch (error) {
      console.warn('Celebration category assignments could not be loaded; legacy category matching will be used.', error.message);
    }
  }

  async function load() {
    const client = window.supabaseClient;
    if (client) {
      try {
        const { data, error } = await client.from('prompts').select('*').eq('status','published').order('sort_order',{ascending:true}).order('id',{ascending:false});
        if (error) throw error;
        prompts = (data || []).map(row => ({...row,id:Number(row.id)}));
        window.PROMPTS = prompts;
        await loadCelebrationAssignments(client);
      } catch (error) {
        console.warn('Could not load the complete prompt collection; showing available bundled prompts.', error.message);
      }
    }
    draw();
  }

  $('#allPromptsSearch').addEventListener('submit', event => {
    event.preventDefault();
    query = $('#allPromptsSearchInput').value.trim().toLowerCase();
    draw();
  });
  const savedTheme = localStorage.getItem('fpl-theme') || 'light';
  document.documentElement.dataset.theme = savedTheme;
  const themeButton = $('#themeToggle');
  if (themeButton) {
    themeButton.textContent = savedTheme === 'dark' ? '☀' : '◐';
    themeButton.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      localStorage.setItem('fpl-theme', next);
      themeButton.textContent = next === 'dark' ? '☀' : '◐';
    });
  }
  const language = localStorage.getItem('fpl-language') === 'hi' ? 'hi' : 'en';
  document.querySelectorAll('[data-language]').forEach(button => {
    const active = button.dataset.language === language;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
    button.addEventListener('click', () => { localStorage.setItem('fpl-language', button.dataset.language); location.reload(); });
  });
  $('#year').textContent = new Date().getFullYear();
  const backToTop = $('#backToTop');
  if (backToTop) {
    const update = () => backToTop.classList.toggle('visible', window.scrollY > 320);
    window.addEventListener('scroll', update, {passive:true});
    update();
    backToTop.addEventListener('click', () => window.scrollTo({top:0,behavior:'smooth'}));
  }
  async function loadFooterSettings() {
    const client = window.supabaseClient;
    if (!client) return;
    try {
      const {data,error} = await client.from('site_settings').select('settings').eq('id',1).maybeSingle();
      if (error || !data?.settings) return;
      const settings = data.settings, footer = settings.footer || {}, root = document.documentElement;
      const color = (value,fallback) => /^#[0-9a-f]{6}$/i.test(String(value || '')) ? value : fallback;
      root.style.setProperty('--site-footer-bg', color(footer.background,'#071a33'));
      root.style.setProperty('--site-footer-color', color(footer.textColor,'#f5f7ff'));
      const email = String(settings.contactEmail || '').trim();
      if (email) $('#footerEmailLink').textContent = `Email: ${email}`;
      const socials = (Array.isArray(settings.socials) ? settings.socials : []).filter(item => item && item.url && /^https?:\/\//i.test(item.url));
      const brand = {instagram:['I','instagram'],facebook:['f','facebook'],threads:['t','threads'],whatsapp:['W','whatsapp']};
      $('#footerSocialLinks').innerHTML = socials.length ? socials.map(item => {
        const key = String(item.platform || '').toLowerCase();
        const mark = brand[key] || [(item.platform || 'S').slice(0,1).toUpperCase(),'social-generic'];
        return `<a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer"><span class="footer-social-mark ${mark[1]}">${mark[0]}</span>${esc(item.platform || 'Social')} ↗</a>`;
      }).join('') : '<span class="footer-social-empty">Social links will appear here.</span>';
    } catch (error) { console.debug('Footer settings could not be loaded.', error.message); }
  }
  setCollectionHeading();
  load();
  loadFooterSettings();
})();
