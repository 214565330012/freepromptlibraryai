(() => {
  'use strict';
  const client = window.supabaseClient;
  const utils = window.FPLCategoryUtils;
  const params = new URLSearchParams(location.search);
  const pathSlug = location.pathname.match(/^\/category\/([^/]+)\/?$/)?.[1] || '';
  const requestedId = params.get('id') || '';
  const rawSlug = pathSlug || params.get('slug') || '';
  let slug = '';
  try { slug = decodeURIComponent(rawSlug).replace(/\/+$/, ''); }
  catch (_) { slug = String(rawSlug).replace(/\/+$/, ''); }
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const title = $('categoryTitle'), desc = $('categoryDescription'), grid = $('categoryPromptGrid'), state = $('categoryPageState');
  const PAGE_SIZE = 24;
  let page = 1, matching = [];

  const card = prompt => {
    const image = prompt.thumbnail_url || prompt.image_url || '';
    const about = prompt.about_text || prompt.content_text || prompt.prompt_en || '';
    return `<a class="prompt-card" href="prompt.html?id=${encodeURIComponent(prompt.id)}"><div class="card-image">${image ? `<img src="${esc(image)}" alt="${esc(prompt.title || 'Prompt image')}" loading="lazy" decoding="async">` : '<span class="card-image-placeholder">✦</span>'}</div><div class="card-body"><h3>${esc(prompt.title || 'Untitled Prompt')}</h3><p>${esc(String(about).slice(0,175))}${String(about).length>175?'…':''}</p><span class="get-prompt">Get Prompt →</span></div></a>`;
  };
  function draw() {
    const pages = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
    page = Math.min(page, pages);
    const start = (page - 1) * PAGE_SIZE;
    grid.innerHTML = matching.slice(start, start + PAGE_SIZE).map(card).join('');
    if (window.FPLLazyLoad?.scan) window.FPLLazyLoad.scan(grid);
    state.innerHTML = matching.length
      ? `<div class="collection-count">Showing ${start + 1}–${Math.min(start + PAGE_SIZE, matching.length)} of ${matching.length} prompts</div><nav class="fpl-pagination" aria-label="Category pages">${Array.from({length:pages},(_,i)=>`<button type="button" data-page="${i+1}" class="${i+1===page?'active':''}" ${i+1===page?'aria-current="page"':''}>${i+1}</button>`).join('')}</nav>`
      : 'આ કેટેગરીમાં હજી કોઈ પ્રકાશિત કાર્ડ જોડાયેલું નથી.';
  }
  function drawDirectory(categories, linkMap, publishedIds, prompts) {
    title.textContent = 'Browse Categories';
    desc.textContent = 'Choose a category to explore its published prompts.';
    const visible = categories.filter(category => {
      const linked = linkMap.get(String(category.id));
      return (linked && [...linked].some(id => publishedIds.has(id))) || prompts.some(p => utils.sameCategory(p, category.name));
    });
    grid.innerHTML = visible.map(category => {
      const linked = linkMap.get(String(category.id)) || new Set();
      const count = new Set([...linked].filter(id => publishedIds.has(id))).size || prompts.filter(p => utils.sameCategory(p, category.name)).length;
      return `<a class="prompt-card category-directory-card" href="category.html?id=${encodeURIComponent(category.id)}&slug=${encodeURIComponent(utils.slugify(category.name))}"><div class="card-body"><h3>${esc(category.name)}</h3><p>${count} published prompts</p><span class="get-prompt">Browse Category →</span></div></a>`;
    }).join('');
    state.textContent = visible.length ? '' : 'No published categories are available.';
  }
  state.addEventListener('click', event => {
    const button = event.target.closest('[data-page]');
    if (!button) return;
    page = Number(button.dataset.page);
    draw();
    window.scrollTo({top:0, behavior:'smooth'});
  });

  (async () => {
    if (!client || !utils) { state.textContent = 'Category service unavailable. Please refresh.'; return; }
    try {
      const [promptResult, categoryResult] = await Promise.all([
        client.from('prompts').select('*').eq('status', 'published').order('sort_order', {ascending:true}).order('id', {ascending:false}),
        client.from('prompt_categories').select('id,name,is_published,sort_order').eq('is_published', true).order('sort_order').order('name')
      ]);
      if (promptResult.error) throw promptResult.error;
      if (categoryResult.error) throw categoryResult.error;
      const prompts = promptResult.data || [];
      const categories = categoryResult.data || [];
      const publishedIds = new Set(prompts.map(p => String(p.id)));
      const ids = categories.map(c => c.id).filter(id => id !== null && id !== undefined);
      let links = [];
      if (ids.length) {
        const linkResult = await client.from('prompt_category_items').select('category_id,prompt_id').in('category_id', ids);
        if (linkResult.error) console.warn('Could not read category links; using prompts.category fallback.', linkResult.error);
        else links = linkResult.data || [];
      }
      const linkMap = new Map();
      links.forEach(link => {
        const key = String(link.category_id);
        if (!linkMap.has(key)) linkMap.set(key, new Set());
        linkMap.get(key).add(String(link.prompt_id));
      });
      if (!requestedId && !slug) { drawDirectory(categories, linkMap, publishedIds, prompts); return; }
      let category = requestedId ? categories.find(item => String(item.id) === String(requestedId)) : null;
      if (!category && slug) category = categories.find(item => utils.slugify(item.name) === slug);
      if (!category) {
        title.textContent = 'Category not found';
        desc.textContent = 'Choose a category from the current Admin categories.';
        state.textContent = 'આ કેટેગરી Admin માં ઉપલબ્ધ નથી અથવા Publish કરેલી નથી.';
        return;
      }
      title.textContent = category.name;
      desc.textContent = `Explore all published prompts in ${category.name.toLowerCase()}.`;
      document.title = `${category.name} | FreePromptLibraryAI`;
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.content = `Browse free AI photo and video prompts in ${category.name.toLowerCase()} on FreePromptLibraryAI.`;
      const linked = linkMap.get(String(category.id)) || new Set();
      matching = prompts.filter(prompt => linked.has(String(prompt.id)) || utils.sameCategory(prompt, category.name));
      draw();
    } catch (error) {
      console.error('Category page load failed', error);
      state.textContent = 'Could not load this category. Please refresh and try again.';
    }
  })();
})();
