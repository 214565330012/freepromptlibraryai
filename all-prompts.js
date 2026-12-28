(() => {
  'use strict';
  const $=selector=>document.querySelector(selector), u=window.FPLCategoryUtils;
  const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  let prompts=Array.isArray(window.PROMPTS)?window.PROMPTS.slice():[],query='',page=1,loadError='';
  const PAGE_SIZE=24,params=new URLSearchParams(location.search),rawView=(params.get('view')||'photo').toLowerCase(),initialQ=(params.get('q')||'').trim();
  if(initialQ){query=u.norm(initialQ);const qInput=$('#allPromptsSearchInput');if(qInput)qInput.value=initialQ;}
  // Video prompts have their own dedicated Sapua Video Prompts page (/sapua).
  if(rawView==='video'){location.replace('/sapua');return;}
  const view=rawView==='celebration'?'celebration':'photo';
  let celebrationIds=new Set(), celebrationCategoryNames=[];
  const renderCard=item=>{const title=item.title||'Untitled Prompt',description=String(item.content_text||item.prompt_en||item.about_text||''),image=item.thumbnail_url||item.image_url||'';return `<a class="prompt-card" href="${u.promptPath(item)}" aria-label="Open ${esc(title)} prompt"><div class="card-image">${image?`<img class="card-sample-image" data-fpl-src="${esc(image)}" alt="${esc(title)} thumbnail" width="640" height="360" loading="lazy" decoding="async">`:'<span class="card-image-placeholder" aria-hidden="true">✦</span>'}</div><div class="card-body"><h3>${esc(title)}</h3><p>${esc(description.slice(0,175))}${description.length>175?'…':''}</p><span class="get-prompt">Get Prompt →</span></div></a>`;};
  function setCollectionSeo(title,description,canonical){
    document.title=title;
    const setMeta=(selector,attr,key,value)=>{let node=document.querySelector(selector);if(!node){node=document.createElement('meta');node.setAttribute(attr,key);document.head.appendChild(node);}node.setAttribute('content',value);};
    setMeta('meta[name="description"]','name','description',description);
    setMeta('meta[property="og:title"]','property','og:title',title);
    setMeta('meta[property="og:description"]','property','og:description',description);
    setMeta('meta[property="og:url"]','property','og:url',canonical);
    setMeta('meta[name="twitter:title"]','name','twitter:title',title);
    setMeta('meta[name="twitter:description"]','name','twitter:description',description);
    const link=document.querySelector('link[rel="canonical"]')||document.head.appendChild(Object.assign(document.createElement('link'),{rel:'canonical'}));link.href=canonical;
    let schema=document.getElementById('allPromptsSchema');if(!schema){schema=document.createElement('script');schema.type='application/ld+json';schema.id='allPromptsSchema';document.head.appendChild(schema);}
    const items=prompts.filter(item=>view==='celebration'?u.isPhoto(item)&&(celebrationIds.has(String(item.id))||celebrationCategoryNames.some(name=>u.norm(name)===u.norm(item.category||''))):u.isPhoto(item));
    schema.textContent=JSON.stringify({'@context':'https://schema.org','@type':'CollectionPage',name:title,description,url:canonical,mainEntity:{'@type':'ItemList',numberOfItems:items.length,itemListElement:items.slice(0,100).map((item,index)=>({'@type':'ListItem',position:index+1,name:item.title,url:`${location.origin}${u.promptPath(item)}`}))}});
  }
  function setHeading(){
    const heading=$('.all-prompts-heading h1'),intro=$('.all-prompts-heading > p'),subtitle=$('.all-prompts-heading > span');
    if(view==='celebration'){
      const title='Free AI Celebration Prompts – Birthday, Wedding & Festival | AI Artist Craft',description='Explore 100% free AI birthday, baby birthday, wedding, festival, engagement, and mehendi photo editing prompts ready to copy and paste for Gemini & ChatGPT.';
      if(heading)heading.textContent='All Celebration Prompts';if(intro)intro.textContent='EXPLORE CELEBRATION PROMPTS';if(subtitle)subtitle.textContent='Birthday, Baby Birthday, Wedding, Festival, Engagement and Mehendi prompts only.';
      setCollectionSeo(title,description,`${location.origin}/all-prompts?view=celebration`);
    }else{
      const title='Free AI Photo Prompts (Copy & Paste) – Gemini & ChatGPT | AI Artist Craft',description='Explore 100% free AI photo editing prompts ready to copy and paste for Gemini and ChatGPT. Saree, couple, birthday, wedding, festival, and portrait ideas.';
      if(heading)heading.textContent='Free AI Photo Prompts';if(intro)intro.textContent='EXPLORE ALL PHOTO PROMPTS';if(subtitle)subtitle.textContent='Browse every published free AI photo editing prompt to copy and paste for Gemini and ChatGPT.';
      setCollectionSeo(title,description,`${location.origin}/all-prompts`);
    }
  }
  function draw(){const celebrationNameSet=new Set(celebrationCategoryNames.map(u.norm));const filtered=prompts.filter(item=>(view==='celebration'?(u.isPhoto(item)&&(celebrationIds.has(String(item.id))||celebrationNameSet.has(u.norm(item.category||'')))):u.isPhoto(item))&&(!query||u.norm([item.title,item.title_hi,item.category,item.type,item.prompt_en,item.prompt_hi,item.about_text,item.content_text].filter(Boolean).join(' ')).includes(query)));const pages=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE));page=Math.min(page,pages);const start=(page-1)*PAGE_SIZE,shown=filtered.slice(start,start+PAGE_SIZE);const grid=$('#allPromptsGrid');grid.innerHTML=shown.map(renderCard).join('');$('#allPromptsNoResults').hidden=filtered.length>0;const count=$('#allPromptsCount');if(count)count.textContent=loadError?`Unable to load prompts: ${esc(loadError)}`:(filtered.length?`Showing ${start+1}–${Math.min(start+PAGE_SIZE,filtered.length)} of ${filtered.length} photo prompts`:'No published photo prompts found.');let pager=$('#allPromptsPagination');if(!pager){pager=document.createElement('nav');pager.id='allPromptsPagination';pager.className='fpl-pagination';pager.setAttribute('aria-label','Prompt pages');grid.after(pager);}pager.innerHTML=pages>1?Array.from({length:pages},(_,i)=>`<button type="button" data-page="${i+1}" class="${i+1===page?'active':''}" ${i+1===page?'aria-current="page"':''}>${i+1}</button>`).join(''):'';if(window.FPLLazyLoad?.scan)window.FPLLazyLoad.scan(grid);}
  document.addEventListener('click',e=>{const b=e.target.closest('#allPromptsPagination [data-page]');if(!b)return;page=Number(b.dataset.page);draw();window.scrollTo({top:0,behavior:'smooth'});});
  $('#allPromptsSearch')?.addEventListener('submit',e=>{e.preventDefault();query=u.norm($('#allPromptsSearchInput')?.value||'');page=1;draw();});
  async function load(){const client=window.supabaseClient;if(!client){loadError='Database connection unavailable.';draw();return;}try{const {data,error}=await client.from('prompts').select('*').eq('status','published').order('sort_order',{ascending:true}).order('id',{ascending:false});if(error)throw error;prompts=data||[];window.PROMPTS=prompts;if(view==='celebration'){const {data:cats,error:catError}=await client.from('prompt_categories').select('id,name').eq('is_published',true);if(catError)throw catError;const celebrationCats=(cats||[]).filter(c=>u.isCelebrationCategory(c.name));celebrationCategoryNames=celebrationCats.map(c=>c.name);const ids=celebrationCats.map(c=>c.id);if(ids.length){const {data:links,error:linkError}=await client.from('prompt_category_items').select('prompt_id').in('category_id',ids);if(linkError)throw linkError;celebrationIds=new Set((links||[]).map(x=>String(x.prompt_id)));}}}catch(error){console.warn('Prompt collection loading issue',error);loadError=error.message||'Please try again later.';prompts=[];}draw();setHeading();}
  const theme=localStorage.getItem('fpl-theme')||'light';document.documentElement.dataset.theme=theme;const themeButton=$('#themeToggle');if(themeButton){themeButton.textContent=theme==='dark'?'☀':'◐';themeButton.addEventListener('click',()=>{const next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;localStorage.setItem('fpl-theme',next);themeButton.textContent=next==='dark'?'☀':'◐';});}
  const language=localStorage.getItem('fpl-language')==='hi'?'hi':'en';document.querySelectorAll('[data-language]').forEach(button=>{const active=button.dataset.language===language;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));button.addEventListener('click',()=>{const next=button.dataset.language==='hi'?'hi':'en';localStorage.setItem('fpl-language',next);if(window.FPLApplyGlobalLanguage)window.FPLApplyGlobalLanguage(next,true);});});
  const year=$('#year');if(year)year.textContent=new Date().getFullYear();const back=$('#backToTop');if(back){const update=()=>back.classList.toggle('visible',window.scrollY>320);window.addEventListener('scroll',update,{passive:true});update();back.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));}
  setHeading();load();
})();
