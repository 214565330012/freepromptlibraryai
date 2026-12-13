(() => {
  'use strict';
  const $=selector=>document.querySelector(selector);
  const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  let prompts=Array.isArray(window.PROMPTS)?window.PROMPTS.slice():[];
  let query='';
  const renderCard=prompt=>{
    const title=prompt.title||'Untitled Prompt';
    const description=String(prompt.content_text||prompt.prompt_en||prompt.about_text||'');
    const image=prompt.thumbnail_url||prompt.image_url||'';
    return `<a class="prompt-card" href="prompt.html?id=${encodeURIComponent(prompt.id)}" aria-label="Open ${esc(title)} prompt">
      <div class="card-image">${image?`<img class="card-sample-image" data-fpl-src="${esc(image)}" alt="${esc(title)} thumbnail" width="640" height="360" loading="lazy" decoding="async">`:'<span class="card-image-placeholder" aria-hidden="true">✦</span>'}</div>
      <div class="card-body"><h3>${esc(title)}</h3><p>${esc(description.slice(0,175))}${description.length>175?'…':''}</p><span class="get-prompt">Get Prompt →</span></div>
    </a>`;
  };
  function draw(){
    const filtered=prompts.filter(item=>{
      if(!query)return true;
      const text=[item.title,item.title_hi,item.category,item.type,item.prompt_en,item.prompt_hi].filter(Boolean).join(' ').toLowerCase();
      return text.includes(query);
    });
    $('#allPromptsGrid').innerHTML=filtered.map(renderCard).join('')||'';
    $('#allPromptsNoResults').hidden=filtered.length>0;
    $('#allPromptsCount').textContent=query?`${filtered.length} matching prompts`:`${prompts.length} prompts in the complete collection`;
    if(window.FPLLazyLoad?.scan)window.FPLLazyLoad.scan($('#allPromptsGrid'));
  }
  async function load(){
    const client=window.supabaseClient;
    if(client){
      try{
        const {data,error}=await client.from('prompts').select('*').eq('status','published').order('sort_order',{ascending:true}).order('id',{ascending:false});
        if(error)throw error;
        prompts=(data||[]).map(row=>({...row,id:Number(row.id)}));
        window.PROMPTS=prompts;
      }catch(error){console.warn('Could not load the full prompt collection; using the bundled fallback.',error.message);}
    }
    draw();
  }
  $('#allPromptsSearch').addEventListener('submit',event=>{event.preventDefault();query=$('#allPromptsSearchInput').value.trim().toLowerCase();draw();});
  const savedTheme=localStorage.getItem('fpl-theme')||'light';
  document.documentElement.dataset.theme=savedTheme;
  const themeButton=$('#themeToggle');
  if(themeButton){themeButton.textContent=savedTheme==='dark'?'☀':'◐';themeButton.addEventListener('click',()=>{const next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;localStorage.setItem('fpl-theme',next);themeButton.textContent=next==='dark'?'☀':'◐';});}
  const language=localStorage.getItem('fpl-language')==='hi'?'hi':'en';
  document.querySelectorAll('[data-language]').forEach(button=>{const active=button.dataset.language===language;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));button.addEventListener('click',()=>{localStorage.setItem('fpl-language',button.dataset.language);location.reload();});});
  $('#year').textContent=new Date().getFullYear();
  const backToTop=$('#backToTop');
  if(backToTop){const update=()=>backToTop.classList.toggle('visible',window.scrollY>320);window.addEventListener('scroll',update,{passive:true});update();backToTop.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));}
  async function loadFooterSettings(){
    const client=window.supabaseClient;if(!client)return;
    try{
      const {data,error}=await client.from('site_settings').select('settings').eq('id',1).maybeSingle();
      if(error||!data?.settings)return;
      const settings=data.settings,footer=settings.footer||{},root=document.documentElement;
      const color=(v,f)=>/^#[0-9a-f]{6}$/i.test(String(v||''))?v:f;
      root.style.setProperty('--site-footer-bg',color(footer.background,'#071a33'));
      root.style.setProperty('--site-footer-color',color(footer.textColor,'#f5f7ff'));
      const email=String(settings.contactEmail||'').trim();
      if(email)$('#footerEmailLink').textContent=`Email: ${email}`;
      const socials=(Array.isArray(settings.socials)?settings.socials:[]).filter(item=>item&&item.url&&/^https?:\/\//i.test(item.url));
      const brand={instagram:['I','instagram'],facebook:['f','facebook'],threads:['t','threads'],whatsapp:['W','whatsapp']};
      $('#footerSocialLinks').innerHTML=socials.length?socials.map(item=>{const key=String(item.platform||'').toLowerCase(),mark=brand[key]||[(item.platform||'S').slice(0,1).toUpperCase(),'social-generic'];return `<a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer"><span class="footer-social-mark ${mark[1]}">${mark[0]}</span>${esc(item.platform||'Social')} ↗</a>`;}).join(''):'<span class="footer-social-empty">Social links will appear here.</span>';
    }catch(error){console.debug('Footer settings could not be loaded.',error.message);}
  }
  load();loadFooterSettings();
})();