(() => {
  'use strict';
  const client = window.supabaseClient;
  const params = new URLSearchParams(location.search);
  const pathSlug = location.pathname.match(/^\/category\/([^/]+)\/?$/)?.[1];
  const slug = decodeURIComponent(pathSlug || params.get('slug') || '').replace(/\/+$/,'');
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = value => String(value || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const slugify = value => norm(value).replace(/\s+/g,'-');
  const title = $('categoryTitle'), desc = $('categoryDescription'), grid = $('categoryPromptGrid'), state = $('categoryPageState');
  const PAGE_SIZE = 24; let page = 1, matching = [];
  const aliases = {
    'couple prompt':['couple','couples','romantic couple','pre wedding','engagement'],
    'birthday prompt':['birthday','birthday party','birthday photo'],
    'fashion prompt':['fashion','outfit','style','model'],
    'baby photo prompt':['baby','infant','newborn'],
    'wedding prompt':['wedding','bride','groom','bridal','marriage'],
    'baby birthday prompt':['baby birthday','1st birthday','first birthday','kids birthday'],
    'portrait photo prompt':['portrait','headshot','profile photo'],
    'children photo prompt':['children','child','kids','kid photo'],
    'festival photo prompt':['festival','diwali','holi','navratri','eid','christmas','rakhi'],
    'mehendi prompt':['mehendi','henna']
  };
  function belongs(prompt, category, links) {
    const id = String(prompt.id);
    if (links.has(id)) return true;
    const wanted = norm(category.name), raw = norm(prompt.category);
    if (raw && (raw === wanted || raw === wanted.replace(/\b(prompt|photo)\b/g,'').trim() || wanted.startsWith(raw+' ') || raw.startsWith(wanted+' '))) return true;
    const terms = aliases[wanted] || [wanted.replace(/\b(prompt|photo)\b/g,'').trim()].filter(Boolean);
    const titleText = norm([prompt.title,prompt.title_hi,prompt.category,prompt.about_text,prompt.content_text,prompt.prompt_en,prompt.prompt_hi].filter(Boolean).join(' '));
    return terms.some(term => term && titleText.includes(norm(term)));
  }
  function card(prompt) {
    const image = prompt.thumbnail_url || prompt.image_url;
    const text = prompt.about_text || prompt.content_text || prompt.prompt_en || '';
    return `<a class="prompt-card" href="/prompt.html?id=${encodeURIComponent(prompt.id)}"><div class="card-image">${image ? `<img data-fpl-src="${esc(image)}" alt="${esc(prompt.title)}" loading="lazy" decoding="async">` : '<span class="card-image-placeholder">✦</span>'}</div><div class="card-body"><h3>${esc(prompt.title || 'Untitled Prompt')}</h3><p>${esc(String(text).slice(0,175))}${String(text).length>175?'…':''}</p><span class="get-prompt">Get Prompt →</span></div></a>`;
  }
  function draw() {
    const pages = Math.max(1, Math.ceil(matching.length / PAGE_SIZE)); page = Math.min(page,pages);
    const start = (page-1)*PAGE_SIZE, shown = matching.slice(start,start+PAGE_SIZE);
    grid.innerHTML = shown.map(card).join('');
    if (window.FPLLazyLoad?.scan) window.FPLLazyLoad.scan(grid);
    state.innerHTML = matching.length ? `<div class="collection-count">Showing ${start+1}–${Math.min(start+PAGE_SIZE,matching.length)} of ${matching.length} prompts</div><nav class="fpl-pagination" aria-label="Category pages">${Array.from({length:pages},(_,i)=>`<button type="button" data-page="${i+1}" class="${i+1===page?'active':''}" ${i+1===page?'aria-current="page"':''}>${i+1}</button>`).join('')}</nav>` : 'આ કેટેગરીમાં હજી કોઈ પ્રકાશિત કાર્ડ નથી.';
  }
  state.addEventListener('click', e => { const b=e.target.closest('[data-page]'); if(!b)return; page=Number(b.dataset.page); draw(); window.scrollTo({top:0,behavior:'smooth'}); });
  (async () => {
    if (!client || !slug) { state.textContent = 'Category not found.'; return; }
    try {
      const [{data:categories,error:ce},{data:prompts,error:pe}] = await Promise.all([
        client.from('prompt_categories').select('id,name').eq('is_published',true).order('sort_order').order('name'),
        client.from('prompts').select('*').eq('status','published').order('sort_order',{ascending:true}).order('id',{ascending:false})
      ]);
      if (ce) throw ce; if (pe) throw pe;
      const category = (categories||[]).find(item => slugify(item.name) === slug);
      if (!category) { title.textContent='Category not found'; desc.textContent='This category may have been renamed or unpublished.'; state.textContent='No category found.'; return; }
      title.textContent=category.name; desc.textContent=`Explore all published prompts in ${category.name.toLowerCase()}.`;
      document.title=`${category.name} | FreePromptLibraryAI`;
      const meta=document.querySelector('meta[name="description"]'); if(meta) meta.content=`Browse free AI photo and video prompts in ${category.name.toLowerCase()} on FreePromptLibraryAI.`;
      const canonical=document.querySelector('link[rel="canonical"]') || document.head.appendChild(Object.assign(document.createElement('link'),{rel:'canonical'})); canonical.href=`${location.origin}/category/${encodeURIComponent(slug)}/`;
      const {data:links,error:le}=await client.from('prompt_category_items').select('prompt_id').eq('category_id',category.id);
      if (le) console.warn('Category links unavailable; legacy categories will be checked.',le);
      const linked=new Set((links||[]).map(x=>String(x.prompt_id)));
      matching=(prompts||[]).filter(item=>belongs(item,category,linked));
      draw();
    } catch(error) { console.error('Category page load failed',error); state.textContent='Could not load this category. Please refresh and try again.'; }
  })();
})();
