(() => {
  'use strict';
  const headers = [...document.querySelectorAll('.home-topbar,.detail-topbar,.content-page-header')];
  if (!headers.length) return;
  const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  headers.forEach(header => {
    if (header.querySelector('.sitewide-nav')) return;
    const nav=document.createElement('nav'); nav.className='sitewide-nav'; nav.setAttribute('aria-label','Main navigation');
    const onTrack=location.pathname.endsWith('/track-complaint.html'); const onContact=location.pathname.endsWith('/page.html') && new URLSearchParams(location.search).get('slug')==='contact'; const lastLabel=onTrack?'Complaint Form':(onContact?'Complaint Status':'Complaint'); const lastHref=onTrack?'/page.html?slug=contact#complaint':(onContact?'/track-complaint.html':'/page.html?slug=contact#complaint'); nav.innerHTML='<a class="site-nav-home" href="/" aria-label="Home"><span aria-hidden="true">⌂</span> Home</a><a class="site-nav-sapua" href="/sapua.html">Sapua Video Prompt</a><a class="site-nav-photo" href="/all-prompts.html">Photo Prompt</a><div class="site-nav-category category-nav-wrap"><button type="button" class="category-nav-button" id="categoryNavButton" aria-expanded="false" aria-controls="categoryNavMenu">Category <span aria-hidden="true">⌄</span></button><div class="category-nav-menu" id="categoryNavMenu" hidden><span class="category-nav-loading">Loading categories…</span></div></div><a class="site-nav-complaint" href="'+lastHref+'">'+lastLabel+'</a><div class="site-nav-custom" aria-label="More navigation"></div>';
    const brand=header.querySelector('.home-topbar-brand,.detail-brand,.content-page-brand');
    const controls=header.querySelector('.site-controls,.back-link');
    if (brand && brand.parentElement===header) {
      brand.insertAdjacentElement('afterend',nav);
    } else if (controls) {
      header.insertBefore(nav,controls);
    } else {
      header.appendChild(nav);
    }
  });
  const client=window.supabaseClient;
  const nav=document.querySelector('.sitewide-nav');
  if(client&&nav){
    client.from('site_settings').select('settings').eq('id',1).maybeSingle().then(({data,error})=>{
      if(error||!data?.settings)return;
      const custom=(Array.isArray(data.settings.navLinks)?data.settings.navLinks:[]).filter(x=>x&&x.enabled!==false&&x.label&&x.url&&!/^(home|sapua video prompt|photo prompt|photo prompts|new prompts|video prompts|ai story prompt|category)$/i.test(String(x.label).trim())&&!/^(sapua\.html|all-prompts\.html|index\.html)$/i.test(String(x.url).trim()));
      const host=nav.querySelector('.site-nav-custom');
      custom.forEach(item=>{const a=document.createElement('a');a.textContent=item.label;a.href=item.url;if(/^https?:\/\//i.test(item.url)){a.target='_blank';a.rel='noopener noreferrer';}host.appendChild(a);});
    }).catch(()=>{});
  }
})();
