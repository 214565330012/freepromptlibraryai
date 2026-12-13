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
  const socialSectionSettings=settings.socialSection||{};
  const socialTitle=$('#sapuaSocialSectionTitle'), socialDescription=$('#sapuaSocialSectionSubtitle');
  if(socialTitle&&socialSectionSettings.title)socialTitle.textContent=socialSectionSettings.title;
  if(socialDescription&&socialSectionSettings.description)socialDescription.textContent=socialSectionSettings.description;
  const sapuaSocialSection=$('#sapuaSocialSection'), sapuaSocialGrid=$('#sapuaSocialLinkGrid');
  const brand={instagram:['I','instagram'],facebook:['f','facebook'],threads:['t','threads'],whatsapp:['W','whatsapp']};
  const safeText=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  if(sapuaSocialSection&&sapuaSocialGrid){
   sapuaSocialSection.hidden=!socials.length;
   sapuaSocialGrid.innerHTML=socials.map(item=>{const key=String(item.platform||'').toLowerCase(),mark=brand[key]||[(item.platform||'S').slice(0,1).toUpperCase(),'social-generic'];return `<a class="social-link-card" href="${safeText(item.url)}" target="_blank" rel="noopener noreferrer"><span class="social-link-icon ${mark[1]}">${mark[0]}</span><strong>${safeText(item.platform||'Social')}</strong><span>Follow ↗</span></a>`;}).join('');
  }
  const grid=$('#footerSocialLinks');
  const map={instagram:['I','instagram'],facebook:['f','facebook'],threads:['t','threads'],whatsapp:['W','whatsapp']};
  if(grid)grid.innerHTML=socials.length?socials.map(x=>{
    const k=String(x.platform||'').toLowerCase(),m=map[k]||[(x.platform||'S').slice(0,1).toUpperCase(),'social-generic'];
    return `<a href="${String(x.url).replace(/&/g,'&amp;').replace(/"/g,'&quot;')}" target="_blank" rel="noopener noreferrer"><span class="footer-social-mark ${m[1]}">${m[0]}</span>${String(x.platform||'Social').replace(/[<>&"]/g,'')} ↗</a>`;
  }).join(''):'<span class="footer-social-empty">Social links will appear here.</span>';
 }).catch(()=>{});
})();