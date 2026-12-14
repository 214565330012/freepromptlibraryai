const $ = (selector) => document.querySelector(selector);

let activeFilter = 'All';
let appliedSearchTerm = '';
let activeSpecialFilter = 'All';
let PROMPT_DATA = window.PROMPTS || [];
const supabaseClient = window.supabaseClient || null;

// Use the browser's native scroll restoration.
// The previous custom restore loop repeatedly forced the saved Y position for up to
// 12 seconds (MutationObserver + ResizeObserver + image-load callbacks). That could
// pull visitors back to an old position while they were actively scrolling.
try {
  if ('scrollRestoration' in history) history.scrollRestoration = 'auto';
} catch (_) {}

function escapeText(value) {
  return String(value ?? '').replace(/[&<>\"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;', "'":'&#39;'}[char]));
}

async function loadPromptsFromSupabase() {
  if (!supabaseClient) return;
  try {
    const { data, error } = await supabaseClient.from('prompts').select('*').eq('status', 'published').order('sort_order', { ascending: true }).order('id', { ascending: false });
    if (error) throw error;
    PROMPT_DATA = (data || []).map((row) => ({...row, id:Number(row.id)}));
    window.PROMPTS = PROMPT_DATA;
    render();
    loadCustomHomepageSections();
  } catch (error) {
    console.warn('Could not load published prompts from Supabase; showing bundled prompts.', error);
  }
}

const palettes = {
  Photo:['#f4a6bc','#8b5cc4'],Portrait:['#d7a0ce','#6459c7'],Traditional:['#d8a15a','#b44c72'],
  Couple:['#ef9ab1','#7551aa'],Wedding:['#f3b69c','#9069bb'],Festival:['#efa74d','#c34f68'],
  Family:['#88b6d6','#7b69b8'],Fashion:['#d58db3','#5553a9'],Cinematic:['#6e85cb','#414b83'],
  Logo:['#6a8ee5','#744bb2'],'3D Art':['#9e82e8','#e18db9'],Video:['#6a8ce5','#6c58ad'],
  Nature:['#70b9a1','#4b7f9d'],Product:['#74a4ce','#7a6cae'],Travel:['#83b9d1','#6479b3'],
  YouTube:['#e67d84','#8d4e9e'],Sports:['#82a7cc','#5558a6'],Birthday:['#f0a0a7','#8660bf'],
  Background:['#8a80cf','#d78eac'],'Photo to Video':['#688fce','#7e65b1'],Dance:['#e398c1','#7857a8'],
  Social:['#83a7db','#6f58aa'],Automotive:['#667eab','#5b4a8b']
};

function palette(prompt) {
  return palettes[prompt.category] || palettes[prompt.type] || ['#8d82d5','#c58bb5'];
}

function renderCard(prompt, newTag = false) {
  const colors = palette(prompt);
  const detailUrl = `prompt.html?id=${encodeURIComponent(prompt.id)}`;
  const displayTitle = currentSiteLanguage === 'hi' && prompt.title_hi ? prompt.title_hi : prompt.title;
  const displayPrompt = currentSiteLanguage === 'hi' && prompt.prompt_hi ? prompt.prompt_hi : (prompt.content_text || prompt.prompt_en || '');
  return `<a class="prompt-card" href="${detailUrl}" aria-label="Open ${escapeText(displayTitle)} prompt">
    <div class="card-image" style="--a:${colors[0]};--b:${colors[1]}">
      ${(prompt.thumbnail_url || prompt.image_url) ? `<img class="card-sample-image" data-fpl-src="${escapeText(prompt.thumbnail_url || prompt.image_url)}" alt="${escapeText(prompt.title)} thumbnail" width="640" height="360" loading="lazy" decoding="async">` : '<span class="card-image-placeholder" aria-hidden="true">✦</span>'}
      ${newTag ? `<span class="new-tag">${siteText('newBadge')}</span>` : ''}
    </div>
    <div class="card-body">
      <h3>${escapeText(displayTitle)}</h3>
      <p>${escapeText(displayPrompt.slice(0,175))}${displayPrompt.length > 175 ? '…' : ''}</p>
      <span class="get-prompt">${siteText('getPrompt')} →</span>
    </div>
  </a>`;
}

function matchesSpecialFilter(prompt) {
  if (activeSpecialFilter === 'trending') return Boolean(prompt.is_trending);
  if (activeSpecialFilter === 'celebration') {
    const text = `${escapeText(prompt.title)} ${prompt.title_hi || ''} ${prompt.category || ''} ${prompt.prompt_en || ''}`.toLowerCase();
    return /(birthday|wedding|festival|engagement|mehendi|diwali|garba|celebration)/.test(text);
  }
  return true;
}

function getFilteredPrompts() {
  const query = appliedSearchTerm.toLowerCase().trim();
  return PROMPT_DATA.filter((prompt) => {
    const typeMatches = activeFilter === 'All' || prompt.type === activeFilter;
    const specialMatches = matchesSpecialFilter(prompt);
    const haystack = [prompt.title, prompt.title_hi, prompt.category, prompt.type, prompt.prompt_en, prompt.prompt_hi]
      .filter(Boolean).join(' ').toLowerCase();
    const searchMatches = !query || haystack.includes(query);
    return typeMatches && specialMatches && searchMatches;
  });
}

function render() {
  const filtered = getFilteredPrompts();

  // Keep the complete matching collection on one page: no numbered pagination or Next button.
  $('#latestGrid').innerHTML = filtered.slice(0, 24).map((prompt) => renderCard(prompt, true)).join('');
  $('#noResults').hidden = filtered.length !== 0;

  // Show every Photo and Video card in their respective homepage sections as well.
  $('#photoGrid').innerHTML = PROMPT_DATA.filter((prompt) => prompt.type === 'Photo').map((prompt) => renderCard(prompt)).join('');
  $('#videoGrid').innerHTML = PROMPT_DATA.filter((prompt) => prompt.type === 'Video').map((prompt) => renderCard(prompt)).join('');
}


// Website language switch translates the interface. User-authored prompt text stays
// exactly as entered in Admin; automatic translation of arbitrary content requires
// a separate translation provider/API.
const SITE_UI = {
  en: {
    getPrompt:'Get Prompt', newBadge:'NEW', previous:'Previous', next:'Next',
    noResults:'No prompts matched your search. Try another word.',
    subtitle:'New AI Trending Photo & Video Prompts Every Day — Copy And Paste For Gemini, ChatGPT, Flow AI And Other Creative Tools.',
    search:'Search', latestTitle:'New Prompts on FreePromptLibraryAI',
    latestSubtitle:'New copy-paste prompts added regularly – celebrations, portraits, couples and creative trends.',
    photoTitle:'Free AI Photo Editing Prompts', photoSubtitle:'Explore photo editing prompts for portraits, couples, weddings and more.',
    videoTitle:'Free AI Video Prompts', videoSubtitle:'Copy video prompts for cinematic clips, reels and photo animation.',
    howTitle:'How to Use These Prompts',
    chooseTitle:'Choose a Prompt', chooseText:'Browse the latest photo or video prompt collection.',
    getTitle:'Get the Prompt', getText:'Open the prompt and review its available formats.',
    copyTitle:'Copy and Create', copyText:'Paste it into Gemini, ChatGPT or your preferred creative app.',
    footerExplore:'Explore', footerInfo:'Information', footerSupport:'Support',
    footerAbout:'About Us', footerContact:'Contact Us', footerPrivacy:'Privacy Policy',
    footerTerms:'Terms & Conditions', footerDisclaimer:'Disclaimer', footerDmca:'DMCA', followUs:'Follow Us', complaint:'Complaint / Suggestion', emailUs:'Email us',
    footerCopyright:'All rights reserved.', navLatest:'New Prompts', navPhoto:'Photo Prompts',
    navVideo:'Video Prompts', navStory:'AI Story Prompt',
    trendingTitle:'🔥 Trending Prompt 🔥', trendingAll:'All Trending Prompts',
    trendingSapua:'Sapua Video Prompt', trendingCelebration:'All Celebration Prompt',
    trendingSubtitle:'Birthday, Wedding, Festival, Engagement, Mehendi, All Prompts',
  },
  hi: {
    getPrompt:'प्रॉम्प्ट देखें', newBadge:'नया', previous:'पिछला', next:'अगला',
    noResults:'आपकी खोज से कोई प्रॉम्प्ट नहीं मिला। कोई दूसरा शब्द आज़माएँ।',
    subtitle:'हर दिन नए ट्रेंडिंग AI फोटो और वीडियो प्रॉम्प्ट — Gemini, ChatGPT और अन्य क्रिएटिव टूल्स के लिए।',
    search:'खोजें', latestTitle:'FreePromptLibraryAI पर नए प्रॉम्प्ट',
    latestSubtitle:'नए फोटो और वीडियो प्रॉम्प्ट नियमित रूप से जोड़े जाते हैं।',
    photoTitle:'मुफ़्त AI फोटो एडिटिंग प्रॉम्प्ट', photoSubtitle:'पोर्ट्रेट, कपल, शादी और अन्य फोटो प्रॉम्प्ट देखें।',
    videoTitle:'मुफ़्त AI वीडियो प्रॉम्प्ट', videoSubtitle:'सिनेमैटिक क्लिप, रील और फोटो एनिमेशन के लिए प्रॉम्प्ट कॉपी करें।',
    howTitle:'इन प्रॉम्प्ट का उपयोग कैसे करें',
    chooseTitle:'प्रॉम्प्ट चुनें', chooseText:'नए फोटो या वीडियो प्रॉम्प्ट देखें।',
    getTitle:'प्रॉम्प्ट खोलें', getText:'प्रॉम्प्ट खोलें और उपलब्ध फ़ॉर्मेट देखें।',
    copyTitle:'कॉपी करें और बनाएँ', copyText:'इसे Gemini, ChatGPT या अपने पसंदीदा क्रिएटिव ऐप में पेस्ट करें।',
    footerExplore:'देखें', footerInfo:'जानकारी', footerSupport:'सहायता',
    footerAbout:'हमारे बारे में', footerContact:'संपर्क करें', footerPrivacy:'गोपनीयता नीति',
    footerTerms:'नियम और शर्तें', footerDisclaimer:'अस्वीकरण', footerDmca:'DMCA', followUs:'हमें फ़ॉलो करें', complaint:'शिकायत / सुझाव', emailUs:'ईमेल करें',
    footerCopyright:'सर्वाधिकार सुरक्षित।', navLatest:'नए प्रॉम्प्ट', navPhoto:'फोटो प्रॉम्प्ट',
    navVideo:'वीडियो प्रॉम्प्ट', navStory:'AI स्टोरी प्रॉम्प्ट',
    trendingTitle:'🔥 ट्रेंडिंग प्रॉम्प्ट 🔥', trendingAll:'सभी ट्रेंडिंग प्रॉम्प्ट',
    trendingSapua:'सपुआ वीडियो प्रॉम्प्ट', trendingCelebration:'सभी समारोह प्रॉम्प्ट',
    trendingSubtitle:'जन्मदिन, शादी, त्योहार, सगाई, मेहंदी और सभी प्रॉम्प्ट',
  }
};
let currentSiteLanguage = 'en';
function siteText(key) {
  return SITE_UI[currentSiteLanguage]?.[key] ?? SITE_UI.en[key] ?? key;
}
function applySiteLanguage(language) {
  currentSiteLanguage = language === 'hi' ? 'hi' : 'en';
  const text = SITE_UI[currentSiteLanguage];
  const setText = (selector, value) => { const element = $(selector); if (element && value != null) element.textContent = value; };
  setText('.hero-headings h1', currentSiteLanguage === 'hi' ? 'मुफ़्त Gemini फोटो एडिटिंग प्रॉम्प्ट' : 'Free Gemini Photo Editing Prompts');
  setText('.hero-headings h2', currentSiteLanguage === 'hi' ? 'मुफ़्त Google Flow वीडियो प्रॉम्प्ट' : 'Free Google Flow Video Prompts');
  setText('.hero-subtitle', text.subtitle); setText('#searchForm button', text.search);
  setText('#latest h2', text.latestTitle); setText('#latest .section-subtitle', text.latestSubtitle);
  if (!$('#photo h2')?.dataset.adminManaged) { setText('#photo h2', text.photoTitle); setText('#photo .section-subtitle', text.photoSubtitle); }
  if (!$('#video h2')?.dataset.adminManaged) { setText('#video h2', text.videoTitle); setText('#video .section-subtitle', text.videoSubtitle); }
  setText('.how-section h2', text.howTitle);
  setText('#noResults', text.noResults);
  setText('.how-grid article:nth-child(1) h3', text.chooseTitle); setText('.how-grid article:nth-child(1) p', text.chooseText);
  setText('.how-grid article:nth-child(2) h3', text.getTitle); setText('.how-grid article:nth-child(2) p', text.getText);
  setText('.how-grid article:nth-child(3) h3', 'Upload your photo'); setText('.how-grid article:nth-child(3) p', 'When the prompt needs a reference, upload a clear, well-lit photo of your subject.');
  setText('.how-grid article:nth-child(4) h3', text.copyTitle || 'Paste & generate'); setText('.how-grid article:nth-child(4) p', text.copyText);
  setText('.hero-nav a:nth-child(1)', text.navLatest); setText('.hero-nav a:nth-child(2)', text.navPhoto);
  setText('.hero-nav a:nth-child(3)', text.navVideo); setText('.hero-nav a:nth-child(4)', text.navStory); setText('#trendingTitle', text.trendingTitle);
  setText('.trending-card:nth-child(1) .trending-card-title', text.trendingSapua);
  setText('.trending-card:nth-child(2) .trending-card-title', text.trendingAll);
  setText('.trending-card:nth-child(3) .trending-card-title', text.trendingCelebration);
  setText('.footer-info-column h3', text.footerInfo);
  setText('.footer-support-column h3', text.footerSupport);
  setText('.footer-follow-column h3', text.followUs);
  setText('#searchComplaintLink', text.complaint);
  setText('#footerEmailLink', text.emailUs);
  const infoLinks = $('#footerInfoLinks');
  if (infoLinks) infoLinks.innerHTML = `<a href="page.html?slug=about">${escapeText(text.footerAbout)}</a><a href="page.html?slug=contact">${escapeText(text.footerContact)}</a><a href="page.html?slug=privacy">${escapeText(text.footerPrivacy)}</a><a href="page.html?slug=terms">${escapeText(text.footerTerms)}</a>`;
  const supportLinks = $('#footerSupportLinks');
  if (supportLinks) supportLinks.innerHTML = `<a href="page.html?slug=disclaimer">${escapeText(text.footerDisclaimer)}</a><a href="page.html?slug=dmca">${escapeText(text.footerDmca)}</a><a href="page.html?slug=contact#complaint">${escapeText(text.complaint)}</a><a href="page.html?slug=contact">${escapeText(text.footerContact)}</a>`;
  setText('.copyright a', currentSiteLanguage === 'hi' ? 'एडमिन' : 'Admin');
  const copyright = $('.copyright');
  if (copyright) {
    const year = $('#year')?.textContent || new Date().getFullYear();
    copyright.innerHTML = `© <span id="year">${escapeText(year)}</span> FreePromptLibraryAI. ${escapeText(text.footerCopyright)} · <a href="/admin/" style="color:inherit">Admin</a>`;
  }
  const input = $('#searchInput');
  if (input) input.placeholder = currentSiteLanguage === 'hi' ? 'कपल, साड़ी, कार्टून या त्योहार के प्रॉम्प्ट खोजें…' : 'Search Couple, Saree, Cartoon, Festival Prompts...';
  document.querySelectorAll('[data-language]').forEach((button) => {
    const active = button.dataset.language === currentSiteLanguage;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  document.documentElement.lang = currentSiteLanguage;
  localStorage.setItem('fpl-language', currentSiteLanguage);
  render();
  if (window.FPL_SITE_SETTINGS) applyConfiguredSiteSettings(window.FPL_SITE_SETTINGS);
  loadCustomHomepageSections();
}
(function setupSiteControls() {
  const savedTheme = localStorage.getItem('fpl-theme') || 'light';
  document.documentElement.dataset.theme = savedTheme;
  const themeButton = $('#themeToggle');
  if (themeButton) {
    themeButton.textContent = savedTheme === 'dark' ? '☀' : '◐';
    themeButton.setAttribute('aria-label', savedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    themeButton.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      localStorage.setItem('fpl-theme', next);
      themeButton.textContent = next === 'dark' ? '☀' : '◐';
      themeButton.setAttribute('aria-label', next === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    });
  }
  applySiteLanguage(localStorage.getItem('fpl-language') || 'en');
  document.querySelectorAll('[data-language]').forEach((button) => button.addEventListener('click', () => applySiteLanguage(button.dataset.language)));
})();

function getVisitorId(){
  try { let id=localStorage.getItem('fpl-visitor-id'); if(!id){id=crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random().toString(16).slice(2)}`;localStorage.setItem('fpl-visitor-id',id);} return id; }
  catch { const bytes=new Uint8Array(16);crypto.getRandomValues(bytes);bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;return [...bytes].map((b,i)=>`${[4,6,8,10].includes(i)?'-':''}${b.toString(16).padStart(2,'0')}`).join(''); }
}
function trackPageView(promptId=null){
  if(!supabaseClient) return;
  supabaseClient.from('page_views').insert({page_path:location.pathname, prompt_id:promptId, visitor_id:getVisitorId()})
    .then(({error})=>{if(error) console.debug('Page view analytics is not enabled yet.',error.message);})
    .catch(()=>{});
}
trackPageView(null);

async function loadCustomHomepageSections(){
  if(!supabaseClient) return;
  document.querySelectorAll('.custom-home-section').forEach(node=>node.remove());
  try{
    const {data,error}=await supabaseClient.from('homepage_sections').select('*')
      .eq('is_published',true).order('placement',{ascending:true})
      .order('sort_order',{ascending:true}).order('id',{ascending:true});
    if(error) throw error;
    const sections=data||[];

    const renderSelectedItems=(items, fallbackType=null)=>{
      const ids=(Array.isArray(items)?items:[]).map(item=>Number(item?.prompt_id)).filter(Number.isFinite);
      let prompts=ids.map(id=>PROMPT_DATA.find(p=>Number(p.id)===id)).filter(Boolean);
      if(!prompts.length && fallbackType){
        prompts=PROMPT_DATA.filter(p=>p.type===fallbackType);
      }
      if(prompts.length){
        return prompts.map(prompt=>renderCard(prompt,false)).join('');
      }
      return (Array.isArray(items)?items:[]).map(item=>{
        const imageUrl=item.image_url||'';
        return `<a class="prompt-card custom-home-card" href="${item.prompt_id?`prompt.html?id=${encodeURIComponent(item.prompt_id)}`:'#latest'}">
          <div class="card-image custom-home-card-image">${imageUrl?`<img data-fpl-src="${escapeText(imageUrl)}" alt="${escapeText(item.title||'Collection image')}" loading="lazy" decoding="async" width="640" height="360">`:'<span class="card-image-placeholder">✦</span>'}</div>
          <div class="card-body"><h3>${escapeText(item.title||'')}</h3><p>${escapeText(item.description||'')}</p><span class="get-prompt">Get Prompt →</span></div>
        </a>`;
      }).join('');
    };

    // The two built-in Photo and Video collections are managed in Admin just like custom sections.
    const photoSection=sections.find(section=>section.section_key==='photo_prompts');
    const videoSection=sections.find(section=>section.section_key==='video_prompts');
    const syncBuiltIn=(section,selector,fallbackType)=>{
      const host=document.querySelector(selector);
      if(!host) return;
      if(!section){ host.hidden=false; return; }
      host.hidden=section.is_published===false;
      const heading=host.querySelector('h2');
      const subtitle=host.querySelector('.section-subtitle');
      const grid=host.querySelector('.cards-grid');
      if(heading){ heading.textContent=section.title|| (fallbackType==='Photo'?'Free AI Photo Editing Prompts':'Free AI Video Prompts'); heading.dataset.adminManaged='true'; }
      if(subtitle) { subtitle.textContent=section.description||''; subtitle.dataset.adminManaged='true'; }
      if(grid) grid.innerHTML=renderSelectedItems(section.items,fallbackType);
    };
    syncBuiltIn(photoSection,'#photo','Photo');
    syncBuiltIn(videoSection,'#video','Video');

    const anchors={
      after_trending:document.querySelector('#trending'),
      after_latest:document.querySelector('#homeSapuaCollection') || document.querySelector('#latest'),
      after_photo:document.querySelector('#photo'),
      after_video:document.querySelector('#video'),
      after_categories:document.querySelector('#video'),
      after_howto:document.querySelector('.how-section')
    };
    const lastByPlacement=new Map();
    sections.filter(section=>!['photo_prompts','video_prompts'].includes(section.section_key)).forEach(section=>{
      const anchor=lastByPlacement.get(section.placement)||anchors[section.placement]||anchors.after_latest;
      if(!anchor) return;
      const node=document.createElement('section');
      node.className=`custom-home-section custom-home-${section.section_type||'info'}`;
      const heading=document.createElement('h2'); heading.textContent=section.title||''; node.appendChild(heading);
      if(section.description){const subtitle=document.createElement('p');subtitle.className='section-subtitle';subtitle.textContent=section.description;node.appendChild(subtitle);}
      if(section.section_type==='cards'){
        const grid=document.createElement('div');grid.className='cards-grid custom-home-card-grid';
        grid.innerHTML=renderSelectedItems(section.items);
        node.appendChild(grid);
      }else if(section.content){
        const content=document.createElement('div');content.className='custom-home-info-content';content.textContent=section.content;node.appendChild(content);
      }
      anchor.insertAdjacentElement('afterend',node);
      lastByPlacement.set(section.placement,node);
    });
  }catch(error){console.debug('Custom homepage sections are not enabled yet.',error.message);}
}

// Public, database-managed homepage controls. Only visual text/appearance and public links are read here.
let loadedSiteSettings = null;
const SITE_SAFE_FONTS = new Set(['Poppins','DM Sans','Manrope','Arial']);
function safeSiteUrl(value) {
  const url = String(value || '').trim();
  if (!url) return '#';
  if (/^#[A-Za-z0-9_-]+$/.test(url)) return url;
  if (/^(page\.html\?slug=[a-z0-9-]+(?:#[a-z0-9-]+)?|prompt\.html\?id=\d+|sapua\.html(?:\?id=\d+)?|story\.html)$/i.test(url)) return url;
  if (/^https?:\/\//i.test(url)) return url;
  return '#';
}
function safeColor(value, fallback) { return /^#[0-9a-f]{6}$/i.test(String(value || '')) ? value : fallback; }
function applyConfiguredSiteSettings(settings = loadedSiteSettings) {
  if (!settings || typeof settings !== 'object') return;
  loadedSiteSettings = settings;
  window.FPL_SITE_SETTINGS = settings;
  const hero = settings.hero || {};
  const search = settings.search || {};
  const footer = settings.footer || {};
  const font = SITE_SAFE_FONTS.has(hero.fontFamily) ? hero.fontFamily : 'Poppins';
  const root = document.documentElement;
  root.style.setProperty('--hero-font-family', `'${font}', Arial, sans-serif`);
  const title1Size=Math.min(56,Math.max(14,Number(hero.title1Size)||32));
  const title2Size=Math.min(52,Math.max(14,Number(hero.title2Size)||29));
  root.style.setProperty('--hero-title1-size', `${title1Size}px`);
  root.style.setProperty('--hero-title2-size', `${title2Size}px`);
  root.style.setProperty('--hero-title1-mobile-size', `${Math.min(21,Math.max(12,Math.round(title1Size*0.66)))}px`);
  root.style.setProperty('--hero-title2-mobile-size', `${Math.min(20,Math.max(12,Math.round(title2Size*0.69)))}px`);
  if (hero.title1) $('.hero-headings h1').textContent = hero.title1;
  if (hero.title2) $('.hero-headings h2').textContent = hero.title2;
  if (hero.subtitle) $('.hero-subtitle').textContent = hero.subtitle;
  const socialSectionSettings=settings.socialSection||{};
  const socialHeading=$('#socialSectionTitle');
  const socialDescription=$('#socialSectionSubtitle');
  if(socialHeading&&socialSectionSettings.title) socialHeading.textContent=socialSectionSettings.title;
  if(socialDescription&&socialSectionSettings.description) socialDescription.textContent=socialSectionSettings.description;
  const howToUse=settings.howToUse||{};
  const howSection=$('#howToUseSection');
  if(howSection){
    const howTitle=$('#howToUseTitle');
    const howIntro=$('#howToUseIntro');
    if(howTitle&&howToUse.title) howTitle.textContent=howToUse.title;
    if(howIntro&&howToUse.intro) howIntro.textContent=howToUse.intro;
    const howSteps=Array.isArray(howToUse.steps)?howToUse.steps:[];
    howSteps.slice(0,4).forEach((step,index)=>{
      const card=howSection.querySelectorAll('.how-step-card')[index];
      if(!card||!step)return;
      const title=card.querySelector('h3'),description=card.querySelector('p');
      if(title&&step.title)title.textContent=step.title;
      if(description&&step.description)description.textContent=step.description;
    });
  }
  const searchButton = $('#searchButton');
  if (searchButton) {
    if (search.buttonText) searchButton.textContent = search.buttonText;
    const first = safeColor(search.buttonStart,'#6688ea'), second = safeColor(search.buttonEnd,'#874bb0');
    searchButton.style.background = `linear-gradient(110deg,${first},${second})`;
    searchButton.style.color = '#fff';
    searchButton.classList.toggle('search-button-animated', search.hoverAnimation !== false);
  }
  const complaintLink = $('#searchComplaintLink');
  if (complaintLink) { const complaintText = search.complaintText ?? siteText('complaint'); complaintLink.textContent = complaintText; complaintLink.href = 'page.html?slug=contact#complaint'; complaintLink.hidden = search.complaintEnabled === false || !String(complaintText).trim(); }
  const nav = $('#nav');
  if (nav && Array.isArray(settings.navLinks)) {
    const categoryMenu = nav.querySelector('.category-nav-wrap');
    nav.innerHTML = '';
    const configuredLinks = settings.navLinks.filter(item => item && item.enabled !== false && item.label && item.url && !/categor(y|ies)|શ્રેણી|श्रेणि/i.test(String(item.label)) && !/#categories?(?:$|[?&])/i.test(String(item.url)));
    const normalizeDestination = item => {
      let destination = String(item?.url || '');
      if (/video prompts?/i.test(String(item?.label || '')) && ['#video','#latest'].includes(destination)) destination = 'sapua.html';
      if (/story/i.test(String(item?.label || '')) && ['#footer','#latest'].includes(destination)) destination = 'story.html';
      return destination.replace(/^\.\//, '');
    };
    const core = [
      { label:'New Prompts', url:'#latest', match:item => /new prompts?/i.test(String(item.label)) || normalizeDestination(item)==='#latest' },
      { label:'Photo Prompts', url:'#photo', match:item => /photo prompts?/i.test(String(item.label)) || normalizeDestination(item)==='#photo' },
      { label:'Sapua Video Prompt', url:'sapua.html', match:item => /sapua|video prompts?/i.test(String(item.label)) || normalizeDestination(item)==='sapua.html' },
      { label:'AI Story Prompt', url:'story.html', match:item => /story/i.test(String(item.label)) || normalizeDestination(item)==='story.html' }
    ];
    const used = new Set();
    const appendNavLink = (label, destination) => {
      const anchor = document.createElement('a');
      anchor.textContent = label;
      anchor.href = safeSiteUrl(destination);
      if (/^https?:\/\//i.test(destination)) { anchor.target = '_blank'; anchor.rel = 'noopener noreferrer'; }
      nav.appendChild(anchor);
    };
    // Keep a stable four-link order so mobile can hide only the first two and
    // always show Sapua, AI Story, and Category together on one line.
    core.forEach(item => {
      const index = configuredLinks.findIndex((candidate, i) => !used.has(i) && item.match(candidate));
      if (index >= 0) {
        used.add(index);
        const candidate = configuredLinks[index];
        appendNavLink(candidate.label, normalizeDestination(candidate));
      } else {
        appendNavLink(item.label, item.url);
      }
    });
    configuredLinks.forEach((item, index) => {
      if (used.has(index)) return;
      appendNavLink(item.label, normalizeDestination(item));
    });
    if (categoryMenu) nav.appendChild(categoryMenu);
  }
  const footerFont = SITE_SAFE_FONTS.has(footer.fontFamily) ? footer.fontFamily : 'Poppins';
  root.style.setProperty('--site-footer-bg', safeColor(footer.background,'#071a33'));
  root.style.setProperty('--site-footer-color', safeColor(footer.textColor,'#f5f7ff'));
  root.style.setProperty('--site-footer-font', `'${footerFont}', Arial, sans-serif`);
  root.style.setProperty('--site-footer-font-size', `${Math.min(20,Math.max(10,Number(footer.fontSize)||13))}px`);
  const email = String(settings.contactEmail || '').trim();
  const emailLink = $('#footerEmailLink');
  if (emailLink) { emailLink.href = 'page.html?slug=contact'; emailLink.textContent = email ? `Email: ${email}` : siteText('emailUs'); }
  renderConfiguredSocials(Array.isArray(settings.socials) ? settings.socials : []);
  if (Array.isArray(settings.trendingCards) && settings.trendingCards.length) {
    const host=document.querySelector('.trending-grid');
    if(host){
      const defaults=[
        {key:'sapua',title:'Sapua Video Prompt',subtitle:'Explore the Sapua video collection and choose a prompt.',image:'assets/trending-sapua.svg',url:'sapua.html',action:'sapua'},
        {key:'all',title:'All Photo Prompts',subtitle:'Browse all published AI photo prompts.',image:'assets/trending-all.svg',url:'all-prompts.html?view=photo',action:'all'},
        {key:'celebration',title:'All Celebration Prompt',subtitle:'Birthday, Wedding, Festival and Engagement prompts.',image:'assets/trending-celebration.svg',url:'all-prompts.html?view=celebration',action:'celebration'},
        {key:'photo',title:'Photo Editing Prompts',subtitle:'Portrait, Couple, Fashion, Saree and Creative Photo Prompts',image:'assets/trending-photo.svg',url:'#photo',action:'photo'}
      ];
      const raw=settings.trendingCards;
      const sapua=raw.find(card=>card&&(card.key==='sapua'||card.kind==='sapua'||card.url==='sapua.html'||/sapua/i.test(String(card.title||''))||/sapua\.html/i.test(String(card.url||''))))||defaults[0];
      const remaining=raw.filter(card=>card&&card!==sapua&&card.key!=='sapua');
      if(!remaining.length) remaining.push(...defaults.slice(1));
      const ordered=[{...defaults[0],...sapua,key:'sapua',url:'sapua.html',action:'sapua'},...remaining];
      const safe=(value)=>String(value||'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
      host.innerHTML=ordered.map((card,index)=>{
        const linked=card.promptId?PROMPT_DATA.find(prompt=>Number(prompt.id)===Number(card.promptId)):null;
        const title=card.title||linked?.title||`Trending card ${index+1}`;
        const image=card.image||linked?.thumbnail_url||linked?.image_url||'';
        const description=card.subtitle||String(linked?.content_text||linked?.prompt_en||linked?.about_text||'').replace(/\s+/g,' ').trim().slice(0,190);
        let href=index===0?'sapua.html':(linked?`prompt.html?id=${encodeURIComponent(linked.id)}`:(card.url||'#latest'));
        // The second and third collection cards always open their dedicated filtered pages.
        const action=String(card.action||card.key||'').toLowerCase();
        if(index===1 && !linked) href='all-prompts.html?view=photo';
        if(index===2 && !linked) href='all-prompts.html?view=celebration';
        if(index!==0 && !linked && (action==='all'||action==='photo-all')) href='all-prompts.html?view=photo';
        if(index!==0 && !linked && action==='celebration') href='all-prompts.html?view=celebration';
        const internalAction='';
        return `<a class="trending-card" href="${safe(href)}">
          ${image?`<img data-fpl-src="${safe(image)}" alt="${safe(title)}" loading="lazy" decoding="async" width="640" height="360">`:'<span class="trending-card-image-placeholder">✦</span>'}
          <div class="trending-card-title">${safe(title)}</div>
          ${description?`<div class="trending-card-subtitle">${safe(description)}</div>`:''}
        </a>`;
      }).join('');
      if(window.FPLLazyLoad?.scan) window.FPLLazyLoad.scan(host);
    }
  }
}
function renderConfiguredSocials(socials) {
  const visible = socials.filter(item => item && item.url && /^https?:\/\//i.test(item.url));
  const socialSection = $('#socialSection');
  const grid = $('#socialLinkGrid');
  const footerGrid = $('#footerSocialLinks');
  const brand = {instagram:{letter:'I',cls:'instagram'},facebook:{letter:'f',cls:'facebook'},threads:{letter:'t',cls:'threads'},whatsapp:{letter:'W',cls:'whatsapp'}};
  if (socialSection && grid) {
    socialSection.hidden = !visible.length;
    grid.innerHTML = visible.map(item => { const key=String(item.platform||'').toLowerCase(); const mark=brand[key]||{letter:(item.platform||'S').slice(0,1).toUpperCase(),cls:'social-generic'}; return `<a class="social-link-card" href="${escapeText(item.url)}" target="_blank" rel="noopener noreferrer"><span class="social-link-icon ${mark.cls}">${mark.letter}</span><strong>${escapeText(item.platform||'Social')}</strong><span>Follow ↗</span></a>`; }).join('');
  }
  if (footerGrid) footerGrid.innerHTML = visible.length ? visible.map(item => { const key=String(item.platform||'').toLowerCase(); const mark=brand[key]||{letter:(item.platform||'S').slice(0,1).toUpperCase(),cls:'social-generic'}; return `<a href="${escapeText(item.url)}" target="_blank" rel="noopener noreferrer"><span class="footer-social-mark ${mark.cls}">${mark.letter}</span>${escapeText(item.platform||'Social')} ↗</a>`; }).join('') : '<span class="footer-social-empty">Social links will appear here.</span>';
}
async function loadPublicSiteSettings() {
  if (!supabaseClient) return;
  try {
    const {data,error} = await supabaseClient.from('site_settings').select('settings').eq('id',1).maybeSingle();
    if (error) throw error;
    if (data?.settings) applyConfiguredSiteSettings(data.settings);
  } catch (error) { console.debug('Homepage controls are not enabled yet.', error.message); }
}


async function loadHomepageSapuaPreview(){
  const host=document.querySelector('#homeSapuaGrid');
  if(!host || !supabaseClient) return;
  try{
    const {data,error}=await supabaseClient.from('sapua_items').select('id,title,description,image_url,thumbnail_url,is_published,sort_order')
      .eq('is_published',true).order('sort_order',{ascending:true}).order('id',{ascending:true}).limit(10);
    if(error) throw error;
    const items=data||[];
    host.innerHTML=items.length?items.map(item=>{
      const image=item.thumbnail_url||item.image_url||'';
      return `<a class="home-sapua-card" href="sapua.html?id=${encodeURIComponent(item.id)}" aria-label="Get prompt: ${escapeText(item.title||'Sapua Video Prompt')}">
        <div class="home-sapua-card-image">${image?`<img data-fpl-src="${escapeText(image)}" alt="${escapeText(item.title||'Sapua video prompt')}" loading="lazy" decoding="async" width="640" height="1138">`:'<span class="home-sapua-image-placeholder">✦</span>'}</div>
        <div class="home-sapua-card-content"><h3>${escapeText(item.title||'Sapua Video Prompt')}</h3><span class="home-sapua-get-prompt">Get Prompt</span></div>
      </a>`;
    }).join(''):'<p class="home-sapua-loading">No Sapua prompts are available yet.</p>';
    if(window.FPLLazyLoad?.scan) window.FPLLazyLoad.scan(host);
  }catch(error){
    console.debug('Sapua homepage preview could not be loaded.',error.message);
    host.innerHTML='<p class="home-sapua-loading">Sapua prompts are temporarily unavailable.</p>';
  }
}

// Search is intentionally applied only on form submission (Search button or Enter).
$('#searchForm').addEventListener('submit', (event) => {
  event.preventDefault();
  appliedSearchTerm = $('#searchInput').value.trim();
  activeFilter = 'All';
  activeSpecialFilter = 'All';
  render();
  $('#latest').scrollIntoView({behavior:'smooth', block:'start'});
});

// Trending cards open the corresponding prompt collection below.
document.addEventListener('click', (event) => {
  const card = event.target.closest('[data-trend-action]');
  if (!card) return;
  {
    event.preventDefault();
    const action = card.dataset.trendAction;
    appliedSearchTerm = '';
    $('#searchInput').value = '';
    activeSpecialFilter = 'All';
    activeFilter = 'All';
    if (action === 'video') activeFilter = 'Video';
    if (action === 'all') activeSpecialFilter = 'trending';
    if (action === 'celebration') activeSpecialFilter = 'celebration';
    if (action === 'photo') activeFilter = 'Photo';
      render();
    $('#latest').scrollIntoView({behavior:'smooth', block:'start'});
  }
});

$('#mobileMenu').addEventListener('click', () => $('#nav').classList.toggle('open'));
$('#year').textContent = new Date().getFullYear();
render();
loadCustomHomepageSections();
loadPublicSiteSettings();
loadHomepageSapuaPreview();

// Load the CMS-managed collection after the local fallback has rendered.
loadPromptsFromSupabase();


// Floating back-to-top control
(() => { const button=document.getElementById('backToTop'); if(!button)return; const update=()=>button.classList.toggle('visible',window.scrollY>320); window.addEventListener('scroll',update,{passive:true}); update(); button.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'})); })();
