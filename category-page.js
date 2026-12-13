(() => {
  const client = window.supabaseClient;
  const params = new URLSearchParams(location.search);
  const pathSlug = location.pathname.match(/^\/category\/([^/]+)\/?$/)?.[1];
  const slug = decodeURIComponent(pathSlug || params.get('slug') || '').replace(/\/+$/,'');
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const slugify = value => String(value || '').toLowerCase().trim().normalize('NFKD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const title = document.getElementById('categoryTitle');
  const desc = document.getElementById('categoryDescription');
  const grid = document.getElementById('categoryPromptGrid');
  const state = document.getElementById('categoryPageState');
  function card(prompt) {
    const image = prompt.thumbnail_url || prompt.image_url;
    const text = prompt.about_text || prompt.content_text || prompt.prompt_en || '';
    return `<a class="prompt-card" href="/prompt.html?id=${encodeURIComponent(prompt.id)}"><div class="card-image">${image ? `<img src="${esc(image)}" alt="${esc(prompt.title)}" loading="lazy" decoding="async">` : '<span class="card-image-placeholder">✦</span>'}</div><div class="card-body"><h3>${esc(prompt.title)}</h3><p>${esc(text.slice(0,175))}${text.length>175?'…':''}</p><span class="get-prompt">Get Prompt →</span></div></a>`;
  }
  (async () => {
    if (!client || !slug) { state.textContent = 'Category not found.'; return; }
    try {
      const {data:categories,error:categoryError} = await client.from('prompt_categories').select('id,name').eq('is_published',true);
      if (categoryError) throw categoryError;
      const category = (categories || []).find(item => slugify(item.name) === slug);
      if (!category) { title.textContent = 'Category not found'; desc.textContent = 'This category may have been renamed or unpublished.'; state.textContent = 'No category found.'; return; }
      title.textContent = category.name;
      desc.textContent = `Explore all published prompts in ${category.name.toLowerCase()}.`;
      document.title = `${category.name} | FreePromptLibraryAI`;
      document.querySelector('meta[name="description"]').setAttribute('content',`Browse free AI photo and video prompts in ${category.name.toLowerCase()} on FreePromptLibraryAI.`);
      let canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) { canonical = document.createElement('link'); canonical.rel='canonical'; document.head.appendChild(canonical); }
      canonical.href = `${location.origin}/category/${encodeURIComponent(slug)}/`;
      const {data:links,error:linkError} = await client.from('prompt_category_items').select('prompt_id,sort_order').eq('category_id',category.id).order('sort_order');
      if (linkError) throw linkError;
      const ids = (links || []).map(item => Number(item.prompt_id));
      if (!ids.length) { state.textContent = 'No prompts have been added to this category yet.'; return; }
      const {data:prompts,error:promptError} = await client.from('prompts').select('*').in('id',ids).eq('status','published');
      if (promptError) throw promptError;
      const byId = new Map((prompts || []).map(item => [Number(item.id),item]));
      const ordered = ids.map(id => byId.get(id)).filter(Boolean);
      grid.innerHTML = ordered.map(card).join('');
      state.textContent = ordered.length ? `${ordered.length} prompt${ordered.length===1?'':'s'} in this category.` : 'No published prompts in this category yet.';
    } catch (error) { console.error(error); state.textContent = 'Could not load this category. Please try again later.'; }
  })();
})();
