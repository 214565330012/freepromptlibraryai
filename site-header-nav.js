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

  // 3D-styled Santa in a reindeer-pulled sleigh travels above the Trending Prompt heading.
  (function addSantaSleighAboveTrending(){
    const style=document.createElement('style');
    style.id='fpl-santa-sleigh-style';
    style.textContent=`
      #trending{position:relative}
      .fpl-santa-flight{position:fixed;z-index:99999;left:0;top:0;width:160px;height:45px;pointer-events:none;animation:fpl-santa-flight 12s linear infinite;filter:drop-shadow(0 4px 3px rgba(30,20,70,.24))}
      .fpl-santa-flight svg{display:block;width:100%;height:100%;overflow:visible}
      @keyframes fpl-santa-flight{0%{transform:translateX(-115%)}100%{transform:translateX(calc(100vw + 115%))}}
      @media(max-width:600px){.fpl-santa-flight{width:145px;height:41px;animation-duration:10s}}
      @media(prefers-reduced-motion:reduce){.fpl-santa-flight{animation:none;left:calc(100% - 205px)}}
    `;
    if(!document.getElementById('fpl-santa-sleigh-style'))document.head.appendChild(style);
    const section=document.getElementById('trending');
    const heading=document.getElementById('trendingTitle');
    if(section&&heading&&!document.querySelector('.fpl-santa-flight')){
      const flight=document.createElement('div');
      flight.className='fpl-santa-flight';
      flight.setAttribute('aria-hidden','true');
      flight.innerHTML=`<svg viewBox="0 0 460 130" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="fpl-sleigh-red" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff6969"/><stop offset=".55" stop-color="#d71932"/><stop offset="1" stop-color="#7c1026"/></linearGradient>
          <linearGradient id="fpl-sleigh-gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff3a6"/><stop offset=".5" stop-color="#e6a52e"/><stop offset="1" stop-color="#9b5b12"/></linearGradient>
          <linearGradient id="fpl-santa-coat" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ff7777"/><stop offset="1" stop-color="#b5102c"/></linearGradient>
          <linearGradient id="fpl-reindeer" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d99a58"/><stop offset="1" stop-color="#75401f"/></linearGradient>
        </defs>
        <g stroke="#71401d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <path d="M50 72 Q92 37 133 64 Q162 77 192 72" stroke="#d6a348" stroke-width="2.5"/>
          <path d="M50 82 Q93 47 136 74 Q164 86 194 82" stroke="#f2d28b" stroke-width="2"/>
        </g>
        <g fill="url(#fpl-reindeer)" stroke="#75401f" stroke-width="2.2" stroke-linejoin="round">
          <g transform="translate(12 20)"><ellipse cx="25" cy="49" rx="21" ry="12"/><path d="M39 44 Q46 29 55 27 L61 34 Q51 38 53 50 L44 53Z"/><path d="M56 30 Q59 18 54 12 M58 23 Q69 18 70 10 M54 18 Q46 14 47 6" fill="none" stroke="#8c5429" stroke-width="3"/><path d="M14 58l-4 17m20-16 1 17m12-19 5 17" fill="none" stroke="#75401f" stroke-width="4"/><circle cx="57" cy="34" r="2.3" fill="#24150f"/><ellipse cx="63" cy="42" rx="4" ry="3" fill="#b51e2c"/></g>
          <g transform="translate(83 12) scale(.92)"><ellipse cx="25" cy="49" rx="21" ry="12"/><path d="M39 44 Q46 29 55 27 L61 34 Q51 38 53 50 L44 53Z"/><path d="M56 30 Q59 18 54 12 M58 23 Q69 18 70 10 M54 18 Q46 14 47 6" fill="none" stroke="#8c5429" stroke-width="3"/><path d="M14 58l-4 17m20-16 1 17m12-19 5 17" fill="none" stroke="#75401f" stroke-width="4"/><circle cx="57" cy="34" r="2.3" fill="#24150f"/><ellipse cx="63" cy="42" rx="4" ry="3" fill="#b51e2c"/></g>
        </g>
        <g transform="translate(198 19)">
          <path d="M12 67 Q39 54 73 65 L96 82 Q67 91 25 81Z" fill="url(#fpl-sleigh-red)" stroke="#81142a" stroke-width="3"/>
          <path d="M9 82 Q48 102 103 83 Q112 80 116 72" fill="none" stroke="url(#fpl-sleigh-gold)" stroke-width="5" stroke-linecap="round"/>
          <path d="M22 66 Q48 57 76 67" fill="none" stroke="#ffd978" stroke-width="4"/>
          <path d="M37 58 Q27 35 43 21 Q58 10 71 25 L82 55Z" fill="url(#fpl-santa-coat)" stroke="#8c1228" stroke-width="2"/>
          <circle cx="57" cy="19" r="15" fill="#f2bd91" stroke="#b97957" stroke-width="2"/>
          <path d="M42 17 Q40 1 57 1 Q73 2 73 17 Q57 11 42 17Z" fill="#d71932"/>
          <path d="M40 14 Q57 6 74 14" fill="none" stroke="#fff4e8" stroke-width="7" stroke-linecap="round"/>
          <circle cx="73" cy="4" r="6" fill="#fff"/>
          <path d="M46 28 Q56 42 69 28 Q66 48 55 47 Q46 42 46 28Z" fill="#fff" stroke="#e8d8cc" stroke-width="1.5"/>
          <circle cx="52" cy="19" r="1.8" fill="#34201a"/><circle cx="63" cy="19" r="1.8" fill="#34201a"/>
          <path d="M54 24 Q58 27 62 24" fill="none" stroke="#9c3d34" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M35 48 Q20 39 16 48" fill="none" stroke="#d71932" stroke-width="9" stroke-linecap="round"/>
          <path d="M16 48l-6 7" stroke="#f2bd91" stroke-width="6" stroke-linecap="round"/>
          <path d="M83 63l9 8" stroke="#f2bd91" stroke-width="6" stroke-linecap="round"/>
          <g fill="url(#fpl-sleigh-gold)"><circle cx="26" cy="72" r="3"/><circle cx="43" cy="76" r="3"/><circle cx="61" cy="77" r="3"/><circle cx="79" cy="76" r="3"/></g>
        </g>
      </svg>`;
      document.body.appendChild(flight);
      const placeFlight=()=>{const rect=heading.getBoundingClientRect();flight.style.top=Math.max(4,rect.top-48)+'px';};
      placeFlight();
      window.addEventListener('scroll',placeFlight,{passive:true});
      window.addEventListener('resize',placeFlight);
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
