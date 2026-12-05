(function(){
 const $=s=>document.querySelector(s);
 const year=$('#sapuaFooterYear'); if(year)year.textContent=new Date().getFullYear();
 const top=$('#backToTop'); if(top)top.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
 const client=window.supabaseClient;
 if(!client)return;
 client.from('site_settings').select('settings').eq('id',1).maybeSingle().then(({data,error})=>{
  if(error||!data?.settings)return;
  const settings=data.settings, footer=settings.footer||{}, root=document.documentElement;
  const color=(v,f)=>/^#[0-9a-f]{3,8}$/i.test(String(v||''))?v:f;
  root.style.setProperty('--site-footer-bg',color(footer.background,'#071a33'));
  root.style.setProperty('--site-footer-color',color(footer.textColor,'#f5f7ff'));
  const email=String(settings.contactEmail||'').trim(), emailLink=$('#footerEmailLink');
  if(emailLink){emailLink.href='page.html?slug=contact';emailLink.textContent=email?'Email: '+email:'Email us';}
  const socials=(Array.isArray(settings.socials)?settings.socials:[]).filter(x=>x&&x.url&&/^https?:\/\//i.test(x.url));
  const grid=$('#footerSocialLinks');
  const map={instagram:['I','instagram'],facebook:['f','facebook'],threads:['t','threads'],whatsapp:['W','whatsapp']};
  if(grid)grid.innerHTML=socials.length?socials.map(x=>{
    const k=String(x.platform||'').toLowerCase(),m=map[k]||[(x.platform||'S').slice(0,1).toUpperCase(),'social-generic'];
    return `<a href="${String(x.url).replace(/&/g,'&amp;').replace(/"/g,'&quot;')}" target="_blank" rel="noopener noreferrer"><span class="footer-social-mark ${m[1]}">${m[0]}</span>${String(x.platform||'Social').replace(/[<>&"]/g,'')} ↗</a>`;
  }).join(''):'<span class="footer-social-empty">Social links will appear here.</span>';
 }).catch(()=>{});
})();