(() => {
  'use strict';
  const client=window.supabaseClient, u=window.FPLCategoryUtils;
  const pathSlug=location.pathname.match(/^\/category\/([^/]+)\/?$/)?.[1];
  const rawSlug=pathSlug || new URLSearchParams(location.search).get('slug') || '';
  let slug=''; try { slug=decodeURIComponent(rawSlug).replace(/\/+$/,''); } catch (_) { slug=String(rawSlug).replace(/\/+$/,''); }
  const $=id=>document.getElementById(id), esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const title=$('categoryTitle'), desc=$('categoryDescription'), grid=$('categoryPromptGrid'), state=$('categoryPageState');
  const PAGE_SIZE=24; let page=1, matching=[];
  const card=prompt=>{const image=prompt.thumbnail_url||prompt.image_url||'';const about=prompt.about_text||prompt.content_text||prompt.prompt_en||'';return `<a class="prompt-card" href="prompt.html?id=${encodeURIComponent(prompt.id)}"><div class="card-image">${image?`<img src="${esc(image)}" alt="${esc(prompt.title)}" loading="lazy" decoding="async">`:'<span class="card-image-placeholder">✦</span>'}</div><div class="card-body"><h3>${esc(prompt.title||'Untitled Prompt')}</h3><p>${esc(String(about).slice(0,175))}${String(about).length>175?'…':''}</p><span class="get-prompt">Get Prompt →</span></div></a>`;};
  function draw(){const pages=Math.max(1,Math.ceil(matching.length/PAGE_SIZE));page=Math.min(page,pages);const start=(page-1)*PAGE_SIZE;grid.innerHTML=matching.slice(start,start+PAGE_SIZE).map(card).join('');if(window.FPLLazyLoad?.scan)window.FPLLazyLoad.scan(grid);state.innerHTML=matching.length?`<div class="collection-count">Showing ${start+1}–${Math.min(start+PAGE_SIZE,matching.length)} of ${matching.length} prompts</div><nav class="fpl-pagination" aria-label="Category pages">${Array.from({length:pages},(_,i)=>`<button type="button" data-page="${i+1}" class="${i+1===page?'active':''}" ${i+1===page?'aria-current="page"':''}>${i+1}</button>`).join('')}</nav>`:'આ કેટેગરીમાં હજી કોઈ પ્રકાશિત કાર્ડ જોડાયેલું નથી.';}
  function drawDirectory(categories,links){title.textContent='Browse Categories';desc.textContent='Choose a category to explore its published prompts.';grid.innerHTML=categories.map(category=>{const count=(links.get(String(category.id))||new Set()).size;return `<a class="prompt-card category-directory-card" href="category.html?slug=${encodeURIComponent(u.slugify(category.name))}"><div class="card-body"><h3>${esc(category.name)}</h3><p>${count} published prompts</p><span class="get-prompt">Browse Category →</span></div></a>`;}).join('');state.textContent='';}
  state.addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(!b)return;page=Number(b.dataset.page);draw();window.scrollTo({top:0,behavior:'smooth'});});
  (async()=>{if(!client||!u){state.textContent='Category service unavailable. Please refresh.';return;}try{
    const [{data:prompts,error:pe},{data:categories,error:ce}] = await Promise.all([
      client.from('prompts').select('*').eq('status','published').order('sort_order',{ascending:true}).order('id',{ascending:false}),
      client.from('prompt_categories').select('id,name,is_published,sort_order').eq('is_published',true).order('sort_order').order('name')
    ]);
    if(pe)throw pe;if(ce)throw ce;const rows=prompts||[],cats=categories||[];
    const linkMap=new Map();if(cats.length){const {data:links,error:le}=await client.from('prompt_category_items').select('category_id,prompt_id');
      if(le) console.warn('Category links unavailable; falling back to prompts.category.',le);
      (links||[]).forEach(link=>{const key=String(link.category_id);if(!linkMap.has(key))linkMap.set(key,new Set());linkMap.get(key).add(String(link.prompt_id));});}
    if(!slug){drawDirectory(cats,linkMap);return;}
    const category=cats.find(item=>u.slugify(item.name)===slug);if(!category){title.textContent='Category not found';desc.textContent='Choose a category from the current Admin categories.';state.textContent='આ કેટેગરી Admin માં ઉપલબ્ધ નથી અથવા Publish કરેલી નથી.';return;}
    title.textContent=category.name;desc.textContent=`Explore all published prompts in ${category.name.toLowerCase()}.`;document.title=`${category.name} | FreePromptLibraryAI`;
    const meta=document.querySelector('meta[name="description"]');if(meta)meta.content=`Browse free AI photo and video prompts in ${category.name.toLowerCase()} on FreePromptLibraryAI.`;
    const linked=linkMap.get(String(category.id))||new Set();matching=rows.filter(p=>linked.has(String(p.id))||u.sameCategory(p,category.name));draw();
  }catch(error){console.error('Category page load failed',error);state.textContent='Could not load this category. Please refresh and try again.';}})();
})();
