(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  let prompts = Array.isArray(window.PROMPTS) ? window.PROMPTS.slice() : [], query='', page=1;
  const PAGE_SIZE=24, params=new URLSearchParams(location.search), view=(params.get('view')||'all').toLowerCase();
  let celebrationIds=new Set();
  const celebrationNames=['birthday','birthday prompt','birthday photo prompt','baby birthday prompt','wedding','wedding prompt','wedding photo prompt','festival','festival prompt','festival photo prompt','engagement','engagement prompt','mehendi','mehendi prompt'];
  const norm=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const photoType=item=>norm(item.prompt_type||item.type||'photo')==='photo';
  const isCelebration=item=>{
    if(celebrationIds.has(String(item.id))) return true;
    const category=norm(item.category), text=norm([item.title,item.title_hi,item.category,item.prompt_type,item.type,item.prompt_en,item.prompt_hi,item.about_text,item.content_text].filter(Boolean).join(' '));
    return celebrationNames.some(name=>category===name || text.includes(name.replace(' prompt','')));
  };
  const renderCard=item=>{
    const title=item.title||'Untitled Prompt', description=String(item.content_text||item.prompt_en||item.about_text||''), image=item.thumbnail_url||item.image_url||'';
    return `<a class="prompt-card" href="prompt.html?id=${encodeURIComponent(item.id)}" aria-label="Open ${esc(title)} prompt"><div class="card-image">${image?`<img class="card-sample-image" data-fpl-src="${esc(image)}" alt="${esc(title)} thumbnail" width="640" height="360" loading="lazy" decoding="async">`:'<span class="card-image-placeholder" aria-hidden="true">✦</span>'}</div><div class="card-body"><h3>${esc(title)}</h3><p>${esc(description.slice(0,175))}${description.length>175?'…':''}</p><span class="get-prompt">Get Prompt →</span></div></a>`;
  };
  function setHeading(){
    const heading=$('.all-prompts-heading h1'), intro=$('.all-prompts-heading > p'), subtitle=$('.all-prompts-heading > span');
    if(view==='photo'){document.title='All Photo Prompts | FreePromptLibraryAI';if(heading)heading.textContent='All Photo Prompts';if(intro)intro.textContent='EXPLORE ALL PHOTO PROMPTS';if(subtitle)subtitle.textContent='Browse every published AI photo prompt in one place.';}
    else if(view==='celebration'){document.title='All Celebration Prompts | FreePromptLibraryAI';if(heading)heading.textContent='All Celebration Prompts';if(intro)intro.textContent='EXPLORE CELEBRATION PROMPTS';if(subtitle)subtitle.textContent='Birthday, Baby Birthday, Wedding, Festival, Engagement and Mehendi prompts only.';}
  }
  function draw(){
    const filtered=prompts.filter(item=>(view==='photo'?photoType(item):view==='celebration'?isCelebration(item):true)&&(!query||norm([item.title,item.title_hi,item.category,item.type,item.prompt_en,item.prompt_hi,item.about_text].filter(Boolean).join(' ')).includes(query)));
    const pages=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE));page=Math.min(page,pages);
    const start=(page-1)*PAGE_SIZE,shown=filtered.slice(start,start+PAGE_SIZE);
    $('#allPromptsGrid').innerHTML=shown.map(renderCard).join('');
    $('#allPromptsNoResults').hidden=filtered.length>0;
    const count=$('#allPromptsCount');if(count)count.textContent=filtered.length?`Showing ${start+1}–${Math.min(start+PAGE_SIZE,filtered.length)} of ${filtered.length} prompts`:'0 prompts found';
    let pager=$('#allPromptsPagination');if(!pager){pager=document.createElement('nav');pager.id='allPromptsPagination';pager.className='fpl-pagination';pager.setAttribute('aria-label','Prompt pages');$('#allPromptsGrid').after(pager);}
    pager.innerHTML=pages>1?Array.from({length:pages},(_,i)=>`<button type="button" data-page="${i+1}" class="${i+1===page?'active':''}" ${i+1===page?'aria-current="page"':''}>${i+1}</button>`).join(''):'';
    if(window.FPLLazyLoad?.scan)window.FPLLazyLoad.scan($('#allPromptsGrid'));
  }
  document.addEventListener('click',e=>{const b=e.target.closest('#allPromptsPagination [data-page]');if(!b)return;page=Number(b.dataset.page);draw();window.scrollTo({top:0,behavior:'smooth'});});
  $('#allPromptsSearch').addEventListener('submit',e=>{e.preventDefault();query=norm($('#allPromptsSearchInput').value);page=1;draw();});
  async function load(){
    const client=window.supabaseClient;
    if(client){try{
      const {data,error}=await client.from('prompts').select('*').eq('status','published').order('sort_order',{ascending:true}).order('id',{ascending:false});
      if(error)throw error;prompts=(data||[]);window.PROMPTS=prompts;
      if(view==='celebration'){
        const {data:cats,error:catError}=await client.from('prompt_categories').select('id,name').eq('is_published',true);
        if(catError)throw catError;
        const wanted=new Set(celebrationNames);
        const ids=(cats||[]).filter(c=>wanted.has(norm(c.name))).map(c=>c.id);
        if(ids.length){const {data:links,error:linkError}=await client.from('prompt_category_items').select('prompt_id').in('category_id',ids);if(linkError)throw linkError;celebrationIds=new Set((links||[]).map(x=>String(x.prompt_id)));}
      }
    }catch(error){console.warn('Prompt collection loading issue',error);}}
    draw();
  }
  const theme=localStorage.getItem('fpl-theme')||'light';document.documentElement.dataset.theme=theme;
  const themeButton=$('#themeToggle');if(themeButton){themeButton.textContent=theme==='dark'?'☀':'◐';themeButton.addEventListener('click',()=>{const next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;localStorage.setItem('fpl-theme',next);themeButton.textContent=next==='dark'?'☀':'◐';});}
  const language=localStorage.getItem('fpl-language')==='hi'?'hi':'en';document.querySelectorAll('[data-language]').forEach(button=>{const active=button.dataset.language===language;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));button.addEventListener('click',()=>{localStorage.setItem('fpl-language',button.dataset.language);location.reload();});});
  const year=$('#year');if(year)year.textContent=new Date().getFullYear();
  const back=$('#backToTop');if(back){const update=()=>back.classList.toggle('visible',window.scrollY>320);window.addEventListener('scroll',update,{passive:true});update();back.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));}
  setHeading();load();
})();
