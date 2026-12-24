(() => {
  'use strict';

  // One shared theme controller for every public page. Capture the click before
  // page-specific legacy handlers so a single tap can never toggle twice.
  const applySharedTheme = () => {
    let saved = 'light';
    try { saved = localStorage.getItem('fpl-theme') === 'dark' ? 'dark' : 'light'; } catch {}
    document.documentElement.dataset.theme = saved;
    const button = document.getElementById('themeToggle');
    if (button) {
      button.textContent = saved === 'dark' ? '☀' : '◐';
      button.setAttribute('aria-label', saved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      button.setAttribute('aria-pressed', String(saved === 'dark'));
    }
  };
  applySharedTheme();
  document.addEventListener('click', event => {
    const button = event.target.closest && event.target.closest('#themeToggle');
    if (!button) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('fpl-theme', next); } catch {}
    button.textContent = next === 'dark' ? '☀' : '◐';
    button.setAttribute('aria-label', next === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    button.setAttribute('aria-pressed', String(next === 'dark'));
  }, true);

  // Lightweight seasonal snowfall on public pages. Decorative only; never blocks interaction.
  (function addSeasonalSnow(){
    if (document.getElementById('fpl-seasonal-snow') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const style = document.createElement('style');
    style.id = 'fpl-seasonal-snow-style';
    style.textContent = `
      #fpl-seasonal-snow{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:40;contain:strict}
      #fpl-seasonal-snow .fpl-snowflake{position:absolute;top:-44px;color:#d7edff;opacity:var(--snow-opacity,.78);font-size:var(--snow-size,20px);line-height:1;filter:drop-shadow(0 1px 1px rgba(255,255,255,.45));animation:fpl-snow-fall var(--snow-duration,13s) linear var(--snow-delay,0s) infinite;will-change:transform}
      @keyframes fpl-snow-fall{0%{transform:translate3d(0,-30px,0) rotate(0deg)}100%{transform:translate3d(var(--snow-drift,35px),calc(100vh + 60px),0) rotate(300deg)}}
      @media(max-width:600px){#fpl-seasonal-snow .fpl-snowflake{font-size:var(--snow-size,17px);opacity:var(--snow-opacity,.68)}}
    `;
    document.head.appendChild(style);
    const layer = document.createElement('div');
    layer.id = 'fpl-seasonal-snow';
    layer.setAttribute('aria-hidden','true');
    const count = window.matchMedia('(max-width: 600px)').matches ? 30 : 48;
    const symbols = ['❄','❅','❆'];
    for(let i=0;i<count;i++){
      const flake=document.createElement('span');
      flake.className='fpl-snowflake';
      flake.textContent=symbols[i%symbols.length];
      flake.style.left=(Math.random()*100)+'%';
      flake.style.setProperty('--snow-size',(15+Math.random()*11)+'px');
      flake.style.setProperty('--snow-opacity',(0.52+Math.random()*0.36).toFixed(2));
      flake.style.setProperty('--snow-duration',(10+Math.random()*13)+'s');
      flake.style.setProperty('--snow-delay',(-Math.random()*22)+'s');
      flake.style.setProperty('--snow-drift',(-35+Math.random()*70)+'px');
      layer.appendChild(flake);
    }
    document.body.appendChild(layer);
  })();

  // Uttarayan season: a small animated kite flies behind the site title.
  (function addHeaderKiteAndLoadingKite(){
    const style=document.createElement('style');
    style.id='fpl-uttarayan-style';
    style.textContent=`
      .home-topbar-brand,.detail-brand,.content-page-brand{position:relative!important;isolation:isolate}
      .fpl-header-kite{position:absolute;z-index:0;left:42%;top:8px;font-size:27px;line-height:1;pointer-events:none;opacity:.9;transform-origin:center;animation:fpl-kite-fly 5.8s ease-in-out infinite}
      .home-topbar-brand>span:not(.home-brand-mark),.detail-brand>*:not(.fpl-header-kite),.content-page-brand>*:not(.fpl-header-kite){position:relative;z-index:1}
      @keyframes fpl-kite-fly{0%{transform:translate(-18px,13px) rotate(-13deg)}25%{transform:translate(16px,-5px) rotate(8deg)}50%{transform:translate(48px,7px) rotate(-7deg)}75%{transform:translate(22px,-12px) rotate(10deg)}100%{transform:translate(-18px,13px) rotate(-13deg)}}
      .fpl-kite-loading{position:relative!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:5px!important;min-height:76px!important;color:transparent!important;font-size:0!important}
      .fpl-kite-loading:before{content:'🪁';display:block;font-size:38px;line-height:1;animation:fpl-loading-kite 1.8s ease-in-out infinite}
      .fpl-kite-loading:after{content:'Loading';display:block;color:#73758a;font:600 13px/1.3 system-ui,sans-serif;letter-spacing:.2px}
      @keyframes fpl-loading-kite{0%,100%{transform:translate(0,3px) rotate(-9deg)}50%{transform:translate(9px,-9px) rotate(10deg)}}
      :root[data-theme="dark"] .fpl-kite-loading:after{color:#c7c3dc}
      @media(prefers-reduced-motion:reduce){.fpl-header-kite,.fpl-kite-loading:before{animation:none}}
      @media(max-width:600px){.fpl-header-kite{font-size:22px;top:8px;left:38%}.fpl-kite-loading:before{font-size:34px}}
    `;
    if(!document.getElementById('fpl-uttarayan-style')) document.head.appendChild(style);
    const addKite=()=>{
      document.querySelectorAll('.home-topbar-brand,.detail-brand,.content-page-brand').forEach(brand=>{
        if(!brand.querySelector('.fpl-header-kite')){
          const kite=document.createElement('span');kite.className='fpl-header-kite';kite.textContent='🪁';kite.setAttribute('aria-hidden','true');brand.appendChild(kite);
        }
      });
    };
    const markLoading=()=>{
      document.querySelectorAll('body *:not(script):not(style):not(.fpl-kite-loading)').forEach(el=>{
        if(el.children.length===0 && /^Loading(?:\\s|…|$)/i.test((el.textContent||'').trim())) el.classList.add('fpl-kite-loading');
      });
    };
    addKite();markLoading();
    const observer=new MutationObserver(()=>{addKite();markLoading();});
    observer.observe(document.body,{childList:true,subtree:true,characterData:true});
  })();

  // Festive Santa sleigh glides across the homepage hero heading without changing its size or layout.
  (function addSantaSleighToHero(){
    const style=document.createElement('style');
    style.id='fpl-santa-sleigh-style';
    style.textContent=`
      .hero-headings{position:relative;isolation:isolate}
      .fpl-santa-sleigh{position:absolute;z-index:5;top:-12px;left:0;width:max-content;white-space:nowrap;font-size:23px;line-height:1;pointer-events:none;text-shadow:0 1px 2px rgba(0,0,0,.18);animation:fpl-santa-cross 10s linear infinite}
      @keyframes fpl-santa-cross{0%{transform:translateX(-120%)}100%{transform:translateX(calc(100vw + 120%))}}
      @media(max-width:600px){.fpl-santa-sleigh{top:-9px;font-size:19px;animation-duration:9s}}
      @media(prefers-reduced-motion:reduce){.fpl-santa-sleigh{animation:none;left:calc(100% - 42px)}}
    `;
    if(!document.getElementById('fpl-santa-sleigh-style'))document.head.appendChild(style);
    const headings=document.querySelector('.hero-headings');
    if(headings&&!headings.querySelector('.fpl-santa-sleigh')){
      const sleigh=document.createElement('span');
      sleigh.className='fpl-santa-sleigh';
      sleigh.textContent='🎅🛷';
      sleigh.setAttribute('aria-hidden','true');
      headings.appendChild(sleigh);
    }
  })();

  const headers = [...document.querySelectorAll('.home-topbar,.detail-topbar,.content-page-header')];
  if (!headers.length) return;
  const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  headers.forEach(header => {
    if (header.querySelector('.sitewide-nav')) return;
    const nav=document.createElement('nav'); nav.className='sitewide-nav'; nav.setAttribute('aria-label','Main navigation');
    const cleanPath=location.pathname.replace(/\.html$/i,''); const onTrack=cleanPath.endsWith('/track-complaint'); const onContact=cleanPath.endsWith('/page') && new URLSearchParams(location.search).get('slug')==='contact'; const lastLabel=onTrack?'Complaint Form':(onContact?'Complaint Status':'Complaint'); const lastHref=onTrack?'/page?slug=contact#complaint':(onContact?'/track-complaint':'/page?slug=contact#complaint'); nav.innerHTML='<a class="site-nav-home" href="/" aria-label="Home"><span aria-hidden="true">⌂</span> Home</a><a class="site-nav-sapua" href="/sapua">Sapua Video Prompt</a><a class="site-nav-photo" href="/all-prompts">Photo Prompt</a><div class="site-nav-category category-nav-wrap"><button type="button" class="category-nav-button" id="categoryNavButton" aria-expanded="false" aria-controls="categoryNavMenu">Category <span aria-hidden="true">⌄</span></button><div class="category-nav-menu" id="categoryNavMenu" hidden><span class="category-nav-loading">Loading categories…</span></div></div><a class="site-nav-complaint" href="'+lastHref+'">'+lastLabel+'</a><div class="site-nav-custom" aria-label="More navigation"></div>';
    const brand=header.querySelector('.home-topbar-brand,.detail-brand,.content-page-brand');
    const controls=header.querySelector('.site-controls,.back-link');

    // Mobile-only drawer controls. The existing desktop navigation remains untouched.
    const menuButton=document.createElement('button');
    menuButton.type='button';
    menuButton.className='site-mobile-menu-toggle';
    menuButton.setAttribute('aria-label','Open navigation menu');
    menuButton.setAttribute('aria-expanded','false');
    menuButton.setAttribute('aria-controls','siteMobileDrawer');
    menuButton.innerHTML='<span aria-hidden="true">☰</span>';
    const overlay=document.createElement('div');
    overlay.className='site-mobile-menu-overlay';
    overlay.setAttribute('aria-hidden','true');
    const drawerHead=document.createElement('div');
    drawerHead.className='site-mobile-drawer-head';
    drawerHead.innerHTML='<span>Menu</span><button type="button" class="site-mobile-menu-close" aria-label="Close navigation menu">×</button>';
    nav.classList.add('site-mobile-drawer');
    nav.id='siteMobileDrawer';
    nav.insertBefore(drawerHead,nav.firstChild);
    header.appendChild(menuButton);

    const closeMenu=()=>{
      nav.classList.remove('is-open');
      overlay.classList.remove('is-visible');
      menuButton.setAttribute('aria-expanded','false');
      menuButton.setAttribute('aria-label','Open navigation menu');
      document.body.classList.remove('site-mobile-menu-open');
    };
    const openMenu=()=>{
      nav.classList.add('is-open');
      overlay.classList.add('is-visible');
      menuButton.setAttribute('aria-expanded','true');
      menuButton.setAttribute('aria-label','Close navigation menu');
      document.body.classList.add('site-mobile-menu-open');
    };
    menuButton.addEventListener('click',()=>nav.classList.contains('is-open')?closeMenu():openMenu());
    overlay.addEventListener('click',closeMenu);
    drawerHead.querySelector('.site-mobile-menu-close').addEventListener('click',closeMenu);
    nav.addEventListener('click',event=>{
      if(event.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu();});
    if (brand && brand.parentElement===header) {
      brand.insertAdjacentElement('afterend',nav);
    } else if (controls) {
      header.insertBefore(nav,controls);
    } else {
      header.appendChild(nav);
    }

    // Keep the drawer and overlay at document-body level on phones so no
    // header stacking context can place the dim layer above the menu.
    const navAnchor=document.createComment('sitewide navigation position');
    nav.parentNode.insertBefore(navAnchor,nav);
    document.body.appendChild(overlay);
    const mobileQuery=window.matchMedia('(max-width: 760px)');
    const syncNavPlacement=()=>{
      if(mobileQuery.matches){
        if(nav.parentNode!==document.body) document.body.appendChild(nav);
      } else if(navAnchor.parentNode && nav.parentNode!==navAnchor.parentNode){
        navAnchor.parentNode.insertBefore(nav,navAnchor.nextSibling);
      }
      if(!mobileQuery.matches){
        nav.classList.remove('is-open');
        overlay.classList.remove('is-visible');
        document.body.classList.remove('site-mobile-menu-open');
        menuButton.setAttribute('aria-expanded','false');
      }
    };
    syncNavPlacement();
    if(mobileQuery.addEventListener) mobileQuery.addEventListener('change',syncNavPlacement);
    else mobileQuery.addListener(syncNavPlacement);
  });
  const client=window.supabaseClient;
  const nav=document.querySelector('.sitewide-nav');
  if(client&&nav){
    client.from('site_settings').select('settings').eq('id',1).maybeSingle().then(({data,error})=>{
      if(error||!data?.settings)return;
      const custom=(Array.isArray(data.settings.navLinks)?data.settings.navLinks:[]).filter(x=>x&&x.enabled!==false&&x.label&&x.url&&!/^(home|sapua video prompt|photo prompt|photo prompts|new prompts|video prompts|ai story prompt|category)$/i.test(String(x.label).trim())&&!/^\/?(sapua(\.html)?|all-prompts(\.html)?|index(\.html)?)$/i.test(String(x.url).trim()));
      const host=nav.querySelector('.site-nav-custom');
      custom.forEach(item=>{const a=document.createElement('a');a.textContent=item.label;a.href=item.url;if(/^https?:\/\//i.test(item.url)){a.target='_blank';a.rel='noopener noreferrer';}host.appendChild(a);});
    }).catch(()=>{});
  }
})();


/* First-party page-view analytics: record each public full-page load once. */
(function trackRealPageView(){
  try {
    if (window.__fplPageViewTracked || !window.supabaseClient) return;
    window.__fplPageViewTracked = true;
    var key='fpl-analytics-visitor-v2', visitorId=localStorage.getItem(key);
    if(!visitorId){visitorId=crypto.randomUUID();localStorage.setItem(key,visitorId);}
    var match=location.pathname.match(/-(\d+)\/?$/), raw=new URLSearchParams(location.search).get('id')|| (match&&match[1]);
    var promptId=raw&&/^\d+$/.test(raw)?Number(raw):null, referrerHost=null;
    try { var ref=document.referrer?new URL(document.referrer):null; if(ref&&ref.hostname!==location.hostname) referrerHost=ref.hostname.slice(0,180); } catch(_){}
    var source=(new URLSearchParams(location.search).get('utm_source')||referrerHost||'direct').toLowerCase().slice(0,100);
    window.supabaseClient.from('page_views').insert({page_path:(location.pathname||'/').slice(0,400),prompt_id:promptId,visitor_id:visitorId,referrer_host:referrerHost,traffic_source:source})
      .then(function(r){if(r.error)console.warn('[Analytics] Page view not recorded:',r.error.message);})
      .catch(function(e){console.warn('[Analytics] Page view request failed:',e);});
  } catch(e) { console.warn('[Analytics] Tracking unavailable:',e); }
})();
