const byId = (id) => document.getElementById(id);
const params = new URLSearchParams(window.location.search);
const prettyPromptMatch = window.location.pathname.match(/^\/(?:photo|video)-prompts\/[^/]+?-(\d+)\/?$/);
const requestedId = Number(params.get('id') || prettyPromptMatch?.[1] || 0);
let promptItem = (window.PROMPTS || []).find((item) => Number(item.id) === requestedId) || null;
let serverPromptItem = null;
try {
  const serverPromptNode = byId('serverPromptData');
  if (serverPromptNode) serverPromptItem = JSON.parse(serverPromptNode.textContent || 'null');
} catch (error) {
  console.warn('Server-rendered prompt data could not be parsed.', error);
}
if (serverPromptItem && Number(serverPromptItem.id) === requestedId) {
  promptItem = serverPromptItem;
  const existing = Array.isArray(window.PROMPTS) ? window.PROMPTS : [];
  window.PROMPTS = [serverPromptItem, ...existing.filter(item => Number(item.id) !== requestedId)];
}
let activePromptText = '';
const supabaseClient = window.supabaseClient || null;
const paletteByCategory = {
  Portrait:['#d9a0d0','#6559c7'], Traditional:['#d8a15a','#b44c72'], Couple:['#ef9ab1','#7551aa'],
  Wedding:['#f3b69c','#9069bb'], Festival:['#efa74d','#c34f68'], Family:['#88b6d6','#7b69b8'],
  Fashion:['#d58db3','#5553a9'], Cinematic:['#6e85cb','#414b83'], Logo:['#6a8ee5','#744bb2'],
  '3D Art':['#9e82e8','#e18db9'], '3D Animation':['#9e82e8','#e18db9'], Nature:['#70b9a1','#4b7f9d'],
  Product:['#74a4ce','#7a6cae'], Travel:['#83b9d1','#6479b3'], YouTube:['#e67d84','#8d4e9e'],
  Sports:['#82a7cc','#5558a6'], Birthday:['#f0a0a7','#8660bf'], Background:['#8a80cf','#d78eac'],
  'Photo to Video':['#688fce','#7e65b1'], Dance:['#e398c1','#7857a8'], 'Social Media':['#83a7db','#6f58aa'],
  Automotive:['#667eab','#5b4a8b']
};
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function formatRichAbout(value){return escapeHtml(String(value??'').replace(/FreePromptLibraryAI/gi,'AI Artist Craft')).replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>').replace(/\r?\n/g,'<br>');}
function localSlug(value){return String(value??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'prompt';}
function buildPromptPath(item){const section=String(item?.type||'Photo').toLowerCase().includes('video')?'video-prompts':'photo-prompts';return `/${section}/${localSlug(item?.title)}-${encodeURIComponent(item?.id)}`;}
function setPromptMeta(selector,attribute,key,value){let node=document.querySelector(selector);if(!node){node=document.createElement('meta');node.setAttribute(attribute,key);document.head.appendChild(node);}node.setAttribute('content',value);}
function showNotFound(){byId('notFound').hidden=false;byId('detailContent').hidden=true;document.title=`${detailText('notFound')} | AI Artist Craft`;}
function getDisplayTitle(item){return currentDetailLanguage === 'hi' && item.title_hi ? item.title_hi : (item.title || '');}
function getMainPromptText(item){return currentDetailLanguage === 'hi' && item.prompt_hi ? item.prompt_hi : (item.content_text || item.prompt_en || '');}
function getHowToUse(item){return item.how_to_use || detailText('defaultHowTo');}

function attachPromptSeeMore(preNode, limit=380){
  if(!preNode)return;
  const previous=preNode.nextElementSibling;
  if(previous&&previous.classList.contains('prompt-see-more'))previous.remove();
  preNode.classList.remove('prompt-is-collapsed','prompt-is-expanded');
  // Measure the full natural content before applying the collapsed height.
  preNode.style.maxHeight='none';
  preNode.style.overflow='visible';
  if(preNode.scrollHeight<=limit+8){preNode.style.maxHeight='';preNode.style.overflow='';return;}
  preNode.style.maxHeight='';
  preNode.style.overflow='';
  preNode.classList.add('prompt-is-collapsed');
  const button=document.createElement('button');
  button.type='button';
  button.className='prompt-see-more';
  button.textContent=currentDetailLanguage==='hi'?'और देखें':'See more';
  button.setAttribute('aria-expanded','false');
  button.addEventListener('click',()=>{
    const expanded=preNode.classList.toggle('prompt-is-expanded');
    preNode.classList.toggle('prompt-is-collapsed',!expanded);
    button.textContent=expanded
      ?(currentDetailLanguage==='hi'?'कम देखें':'See less')
      :(currentDetailLanguage==='hi'?'और देखें':'See more');
    button.setAttribute('aria-expanded',String(expanded));
  });
  preNode.insertAdjacentElement('afterend',button);
}
function refreshPromptSeeMore(root=document){
  root.querySelectorAll('#promptText,.format-variant-prompt-text,.content-block-prompt-text,.related-prompt-body pre').forEach(node=>attachPromptSeeMore(node));
}

function setActivePrompt(text, ratio=''){
  activePromptText=text||'';
  byId('promptText').textContent=activePromptText;attachPromptSeeMore(byId('promptText'));
  const fact=byId('activeFormatFact');
  if(fact) fact.textContent=ratio?`${detailText('selectedFormat')} ${ratio}`:'';
  byId('copyFeedback').textContent='';
}
function renderVariants(item){
  const host=byId('formatVariants');
  if(!host)return;
  const alternatives=Array.isArray(item.prompt_variants)?item.prompt_variants.filter(v=>v&&String(v.prompt_text||'').trim()):[];
  const normalized=alternatives.map((variant,index)=>{
    const marker=`${variant.format_key||''} ${variant.name||''} ${variant.layout||''}`.toLowerCase();
    const key=marker.includes('instagram')||marker.includes('insta')?'instagram':marker.includes('portrait')||marker.includes('story')?'portrait':(variant.format_key||`custom-${index+1}`);
    return {...variant,format_key:key,layout:variant.layout||(key==='landscape'?'landscape':'side'),name:variant.name||(key==='instagram'?'Instagram Post':key==='portrait'?'Portrait / Story':`Format ${index+1}`)};
  }).filter(variant=>variant.format_key!=='landscape');
  const order={portrait:0,instagram:1};
  normalized.sort((a,b)=>(order[a.format_key]??2)-(order[b.format_key]??2));
  host.innerHTML=normalized.map((variant,index)=>{
    const sideLayout=variant.layout!=='landscape';
    const variantImageUrl=variant.image_url||item.image_url||''; 
    const image=variantImageUrl?`<img data-fpl-src="${escapeHtml(variantImageUrl)}" alt="${escapeHtml(variant.name)} sample image" loading="lazy" decoding="async" fetchpriority="low">`:'<div class="format-variant-placeholder"><span>✦</span><small>Sample image</small></div>';
    const label=variant.format_key==='portrait'?'PORTRAIT / STORY FORMAT':variant.format_key==='instagram'?'INSTAGRAM POST FORMAT':String(variant.name).toUpperCase();
    const about=variant.about_text||item.about_text||item.about||detailText('defaultAbout');
    return `<article class="format-variant-card format-variant-fixed-layout" data-format-variant="${escapeHtml(variant.format_key)}">
      <header class="format-variant-heading"><div class="format-variant-kicker">${escapeHtml(label)}</div><h2>${escapeHtml(item.title||'Prompt')} · ${escapeHtml(variant.name)}</h2><div class="format-variant-meta">${variant.aspect_ratio?`<span>${detailText('aspectPrefix')} ${escapeHtml(variant.aspect_ratio)}</span>`:''}${variant.duration?`<span>${escapeHtml(variant.duration)}</span>`:''}</div></header>
      <div class="format-variant-image">${image}</div>
      <section class="format-variant-prompt"><div class="format-variant-prompt-heading"><h3>Prompt</h3><div class="format-variant-actions"><button type="button" class="copy-format-prompt" data-copy-format-prompt="${index}">Copy Prompt</button><span class="format-variant-copy-feedback" aria-live="polite"></span></div></div><pre class="format-variant-prompt-text">${escapeHtml(variant.prompt_text||'')}</pre></section>
      <section class="format-variant-about"><span class="section-eyebrow">ABOUT</span><h3>About this prompt</h3><div class="format-variant-about-copy">${formatRichAbout(about)}</div></section>
    </article>`;
  }).join('');
  host.hidden=!normalized.length;
  refreshPromptSeeMore(host);
  host.querySelectorAll('[data-copy-format-prompt]').forEach(button=>button.addEventListener('click',async()=>{
    const variant=normalized[Number(button.dataset.copyFormatPrompt)];
    const feedback=button.parentElement.querySelector('.format-variant-copy-feedback');
    try{
      if(navigator.clipboard&&window.isSecureContext) await navigator.clipboard.writeText(variant.prompt_text||'');
      else{const field=document.createElement('textarea');field.value=variant.prompt_text||'';field.style.position='fixed';field.style.opacity='0';document.body.appendChild(field);field.select();const ok=document.execCommand('copy');field.remove();if(!ok)throw new Error('Copy unavailable');}
      feedback.textContent=detailText('copied');
    }catch{feedback.textContent=detailText('selectCopy');}
  }));
}
async function copyCurrentPrompt(){
  try{
    if(navigator.clipboard&&window.isSecureContext) await navigator.clipboard.writeText(activePromptText);
    else{const field=document.createElement('textarea');field.value=activePromptText;field.style.position='fixed';field.style.opacity='0';document.body.appendChild(field);field.select();const ok=document.execCommand('copy');field.remove();if(!ok)throw new Error('Copy unavailable');}
    byId('copyFeedback').textContent=detailText('copied');
  }catch{byId('copyFeedback').textContent=detailText('selectCopy');}
}
function renderExtraSections(sections){
  const host=byId('extraSections');const valid=Array.isArray(sections)?sections:[];
  host.innerHTML=valid.map(section=>{
    const heading=section.heading||section.heading_en||section.heading_hi||'More information';
    const content=section.content||section.content_en||section.content_hi||section.paragraph_en||section.paragraph_hi||'';
    const image=section.image_url?`<img class="extra-section-image" src="${escapeHtml(section.image_url)}" alt="${escapeHtml(section.image_alt||heading)}" loading="lazy" decoding="async">`:'';
    return `<article class="extra-section-card">${image}<h2>${escapeHtml(heading)}</h2>${content?`<p>${escapeHtml(content)}</p>`:''}</article>`;
  }).join('');host.hidden=!valid.length;
}
function renderContentBlocks(blocks,item={}){
  const host=byId('contentBlocks');
  const valid=Array.isArray(blocks)?blocks.filter(block=>block&&((block.type==='about'&&block.heading)||(block.type==='prompt'&&block.title&&block.prompt_text))):[];
  if(!host)return;
  const showHow=item.show_how_to_use!==false;
  const sharedHow=item.how_to_use||detailText('defaultHowTo');
  host.innerHTML=valid.map((block,index)=>{
    const image=block.image_url?`<div class="content-block-image"><img data-fpl-src="${escapeHtml(block.image_url)}" alt="${escapeHtml(block.heading||block.title||'Section image')}" loading="lazy" decoding="async" fetchpriority="low"></div>`:'';
    if(block.type==='about'){
      const safeUrl=/^https?:\/\//i.test(block.url||'')?block.url:'';
      return `<article class="content-block-card content-block-about">${image}<div class="content-block-body"><span class="content-block-kicker">INFORMATION</span><h2>${escapeHtml(block.heading||'')}</h2>${block.content?`<p>${escapeHtml(block.content)}</p>`:''}${safeUrl?`<a class="content-block-link" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">Visit link ↗</a>`:''}</div></article>`;
    }
    const type=block.prompt_type||'Photo';
    const layout=['portrait','instagram'].includes(block.layout)?block.layout:'landscape';
    return `<article class="content-block-card content-block-prompt content-block-admin-vertical">
      <header class="content-block-heading-box">
        <div class="content-block-kicker">${layout==='portrait'?'PORTRAIT / STORY':layout==='instagram'?'INSTAGRAM POST':'ADDED PROMPT'} · ${escapeHtml(type).toUpperCase()}</div>
        <h2>${escapeHtml(block.title||'')}</h2>
        <div class="content-block-meta">${block.category?`<span>${escapeHtml(block.category)}</span>`:''}${block.aspect_ratio?`<span>${escapeHtml(block.aspect_ratio)}</span>`:''}${block.duration?`<span>${escapeHtml(block.duration)}</span>`:''}</div>
      </header>
      ${image}
      <div class="content-block-body">
        <section class="content-block-prompt-section">
          <div class="content-block-prompt-heading"><h3>Prompt</h3><div class="content-block-actions"><button type="button" class="copy-content-block" data-copy-content-block="${index}">Copy Prompt</button><span class="content-block-copy-feedback" aria-live="polite"></span></div></div>
          <pre class="content-block-prompt-text">${escapeHtml(block.prompt_text||'')}</pre>
        </section>
        ${block.about_text?`<section class="content-block-about-copy"><span class="section-eyebrow">ABOUT</span><h3>About this prompt</h3><div>${formatRichAbout(block.about_text)}</div></section>`:''}
      </div>
    </article>`;
  }).join('');
  host.hidden=!valid.length;
  refreshPromptSeeMore(host);
  host.querySelectorAll('[data-copy-content-block]').forEach(button=>button.addEventListener('click',async()=>{
    const block=valid[Number(button.dataset.copyContentBlock)];
    const feedback=button.parentElement.querySelector('.content-block-copy-feedback');
    try{
      if(navigator.clipboard&&window.isSecureContext) await navigator.clipboard.writeText(block.prompt_text||'');
      else{const field=document.createElement('textarea');field.value=block.prompt_text||'';field.style.position='fixed';field.style.opacity='0';document.body.appendChild(field);field.select();const ok=document.execCommand('copy');field.remove();if(!ok)throw new Error('Copy unavailable');}
      feedback.textContent=detailText('copied');
    }catch{feedback.textContent=detailText('selectCopy');}
  }));
}
function renderRelatedCollection(item){
  const section=byId('relatedCollection');
  const host=byId('relatedPromptDetails');
  if(section) section.hidden=true;
  if(host) host.innerHTML='';
}
function renderRelated(item){
  const allPrompts=window.PROMPTS||[];
  const selectedIds=Array.isArray(item.related_prompt_ids)
    ? item.related_prompt_ids.map(Number).filter(Number.isFinite)
    : [];
  const selected=selectedIds.length
    ? selectedIds.map(id=>allPrompts.find(candidate=>Number(candidate.id)===id)).filter(Boolean)
    : [];
  const related=selected.length
    ? selected
    : allPrompts.filter(candidate=>Number(candidate.id)!==Number(item.id)&&(candidate.category===item.category||candidate.type===item.type)).slice(0,3);
  byId('relatedGrid').innerHTML=related.map(candidate=>{
    const colors=paletteByCategory[candidate.category]||['#8d82d5','#c58bb5'];
    const imageUrl=candidate.thumbnail_url||candidate.image_url||'';
    const image=imageUrl?`<img data-fpl-src="${escapeHtml(imageUrl)}" alt="${escapeHtml(candidate.title)}" loading="lazy" decoding="async" fetchpriority="low" width="640" height="480">`:'';
    return `<a class="related-card" href="${buildPromptPath(candidate)}"><span class="related-art" style="--related-a:${colors[0]};--related-b:${colors[1]}">${image}</span><span class="related-type">${escapeHtml(candidate.type)} · ${escapeHtml(candidate.category)}</span><strong>${escapeHtml(candidate.title)}</strong><span class="related-open">Click Here · Open</span></a>`;
  }).join('');
  byId('relatedSection').hidden=!related.length;
}
function renderDetail(item){
  promptItem=item;const isVideo=item.type==='Video';const colors=paletteByCategory[item.category]||['#8d82d5','#c58bb5'];
  byId('detailKicker').textContent=isVideo?detailText('videoKicker'):detailText('photoKicker');
  byId('detailTitle').textContent=getDisplayTitle(item);byId('crumbTitle').textContent=getDisplayTitle(item)||'Prompt details';
  byId('detailTags').innerHTML=`<span>${escapeHtml(item.type)}</span><span>${escapeHtml(item.category)}</span>${item.aspect_ratio?`<span>${escapeHtml(item.aspect_ratio)}</span>`:''}`;
  const detailImageWidth = Number(item.detail_image_width);
  const safeDetailImageWidth = Number.isFinite(detailImageWidth) ? Math.min(100, Math.max(50, detailImageWidth)) : 80;
  byId('detailContent').style.setProperty('--prompt-detail-image-width', `${safeDetailImageWidth}%`);
  byId('previewArt').style.setProperty('--preview-a',colors[0]);byId('previewArt').style.setProperty('--preview-b',colors[1]);
  const thumbnailUrl=item.thumbnail_url||item.image_url||'';
  const thumbnailPanel=byId('detailThumbnailPanel'), thumbnailImage=byId('detailThumbnailImage');
  if(thumbnailUrl){thumbnailImage.src=thumbnailUrl;thumbnailImage.alt=`${item.title} AI ${isVideo?'video':'photo'} prompt preview`;thumbnailPanel.hidden=false;}else{thumbnailImage.removeAttribute('src');thumbnailPanel.hidden=true;}
  const sample=byId('sampleImage');
  if(item.image_url){sample.loading='lazy';sample.decoding='async';sample.fetchPriority='low';sample.alt=`${item.title} ${isVideo?'video':'photo'} prompt example`;sample.src=item.image_url;sample.hidden=false;byId('previewArt').classList.add('has-sample-image');byId('previewNote').hidden=true;byId('previewNote').textContent='';byId('previewIcon').hidden=true;byId('previewCategory').hidden=true;byId('previewName').hidden=true;byId('previewLabel').hidden=true;}
  else{sample.hidden=true;sample.removeAttribute('src');byId('previewArt').classList.remove('has-sample-image');byId('previewNote').hidden=false;byId('previewNote').textContent=detailText('previewNote');byId('previewIcon').hidden=false;byId('previewCategory').hidden=false;byId('previewName').hidden=false;byId('previewLabel').hidden=false;byId('previewIcon').textContent='✦';byId('previewCategory').textContent=`${String(item.category||'').toUpperCase()} ${isVideo?'VIDEO':'PHOTO'} PROMPT`;byId('previewName').textContent=getDisplayTitle(item);}
  const thumbnailAbout=(item.thumbnail_about_text||'').trim();
  const mainAbout=(item.about_text||item.about||'').trim();
  const sameAbout = thumbnailAbout && mainAbout && thumbnailAbout.toLowerCase().replace(/\s+/g,' ') === mainAbout.toLowerCase().replace(/\s+/g,' ');
  const combinedAbout = mainAbout
    ? (thumbnailAbout && !sameAbout ? `${mainAbout}\n\n${thumbnailAbout}` : mainAbout)
    : thumbnailAbout;
  const thumbPanel = byId('thumbnailAboutPanel'), thumbText = byId('thumbnailAboutContent');
  if (thumbText) thumbText.innerHTML = '';
  if (thumbPanel) thumbPanel.hidden = true;
  byId('aboutContent').innerHTML=formatRichAbout(combinedAbout);
  byId('mainImageAboutPanel').hidden=!combinedAbout;
  // Mount the Sapua-style 2-column bilingual creator guide inside the single visible About panel (once).
  document.querySelectorAll('.photo-about-extra-guide').forEach(node=>node.remove());
  const activeAboutPanel = combinedAbout ? byId('mainImageAboutPanel') : null;
  if (activeAboutPanel) {
    const ratioLabel = item.aspect_ratio || (isVideo ? '9:16' : '4:5');
    const guideMarkup = isVideo
      ? `<div class="photo-about-extra-guide"><div class="photo-about-cols">
          <div class="photo-about-col">
            <span class="photo-lang-pill">English Creator Guide</span>
            <h3>What This AI Video Prompt Includes</h3>
            <p>Designed for smooth <strong>${escapeHtml(ratioLabel)}</strong> vertical motion, this prompt balances consistent subject appearance, clear action pacing, and cinematic camera movement for Reels, Shorts, or status clips.</p>
            <h3>How to Build the Best Result</h3>
            <ul>
              <li><strong>Upload a sharp reference:</strong> Start with a clear, well-lit image so identity and outfits stay steady across every second.</li>
              <li><strong>Match format &amp; duration:</strong> Set aspect ratio to <code>${escapeHtml(ratioLabel)}</code> and follow the suggested clip length above.</li>
              <li><strong>Paste completely:</strong> Copy the full prompt below without dropping identity or lighting lines.</li>
              <li><strong>Finish cleanly:</strong> Trim dead pauses, add voice/SFX, and export in 1080×1920 HD.</li>
            </ul>
            <h3>Common Mistakes to Avoid</h3>
            <p>Mixing two different lighting moods inside one clip or requesting crowded multi-character motions can cause flickering. Keep one calm, consistent scene per generation.</p>
          </div>
          <div class="photo-about-col" lang="hi">
            <span class="photo-lang-pill">हिन्दी गाइड</span>
            <h3>इस AI वीडियो प्रॉम्प्ट में क्या शामिल है</h3>
            <p>यह प्रॉम्प्ट <strong>${escapeHtml(ratioLabel)}</strong> फ़ॉर्मेट में स्मूद मोशन, साफ़ कैमरा मूवमेंट और स्थिर कैरेक्टर लुक के लिए बनाया गया है ताकि Reels और Shorts क्लिप पेशेवर दिखें।</p>
            <h3>आसान स्टेप्स</h3>
            <ul>
              <li><strong>साफ़ रेफरेंस फोटो चुनें:</strong> बिना ब्लर या भारी फ़िल्टर वाली तस्वीर अपलोड करें।</li>
              <li><strong>सही सेटिंग रखें:</strong> ऊपर Specifications के अनुसार <code>${escapeHtml(ratioLabel)}</code> रेशियो और समय सेट करें।</li>
              <li><strong>पूरा प्रॉम्प्ट पेस्ट करें:</strong> नीचे के <em>Copy Prompt</em> बटन से पूरा टेक्स्ट कॉपी करें।</li>
              <li><strong>फाइनल एडिट:</strong> किसी भी मोबाइल ऐप में हल्के साउंड इफेक्ट्स और कैप्शन जोड़ें।</li>
            </ul>
            <h3>किन गलतियों से बचें</h3>
            <p>एक ही क्लिप में दो अलग रोशनी की शर्तें न मिलाएं और सोशल मीडिया पर AI-generated लेबल चालू रखें।</p>
          </div>
        </div></div>`
      : `<div class="photo-about-extra-guide"><div class="photo-about-cols">
          <div class="photo-about-col">
            <span class="photo-lang-pill">English Creator Guide</span>
            <h3>What This Photo Edit Includes</h3>
            <p>This <strong>${escapeHtml(item.category || 'AI Photo Editing')}</strong> prompt is structured in <code>${escapeHtml(ratioLabel)}</code> framing to protect your exact facial identity while applying authentic outfit textures, natural pose, balanced depth, and cohesive lighting.</p>
            <h3>How to Build the Best Result</h3>
            <ul>
              <li><strong>Use a clear daylight photo:</strong> Upload a sharp, front-facing reference image without heavy beauty filters, masks, or sunglasses.</li>
              <li><strong>Set the right ratio:</strong> Keep <code>${escapeHtml(ratioLabel)}</code> inside Gemini, ChatGPT, or your editor so clothing and head framing stay clean.</li>
              <li><strong>Copy the complete prompt:</strong> Paste the full prompt below first before making follow-up edits in the same chat.</li>
              <li><strong>Iterate one line at a time:</strong> Once the face matches well, tweak only color, background blur, or warmth individually.</li>
            </ul>
            <h3>Common Mistakes to Avoid</h3>
            <p>Avoid stacking buzzwords like "16K masterpiece" or mixing "bright midday sun" with "dark neon night" in one prompt—they create waxy CGI skin and pasted-on lighting. Ask for natural skin pores and fabric creases instead.</p>
          </div>
          <div class="photo-about-col" lang="hi">
            <span class="photo-lang-pill">हिन्दी गाइड</span>
            <h3>इस फोटो प्रॉम्प्ट में क्या-क्या शामिल है</h3>
            <p>यह <strong>${escapeHtml(item.category || 'AI Photo Editing')}</strong> प्रॉम्प्ट <code>${escapeHtml(ratioLabel)}</code> फ़ॉर्मेट के लिए बनाया गया है ताकि आपकी असली पहचान, चेहरे के अनुपात और स्किन टोन सुरक्षित रखते हुए असली कपड़े, पोज़ और रोशनी तैयार हो सके।</p>
            <h3>बेहतर फोटो आसानी से कैसे बनाएं</h3>
            <ul>
              <li><strong>साफ़ रेफरेंस फोटो अपलोड करें:</strong> दिन की रोशनी में ली गई, बिना फ़िल्टर वाली स्पष्ट सीधी फोटो चुनें।</li>
              <li><strong>सही रेशियो रखें:</strong> Gemini या ChatGPT में <code>${escapeHtml(ratioLabel)}</code> बताकर जनरेट करें ताकि सिर या कपड़े न कटें।</li>
              <li><strong>पूरा प्रॉम्प्ट एक साथ पेस्ट करें:</strong> नीचे के <em>Copy Prompt</em> बटन से पूरा टेक्स्ट बिना लाइन काटे पेस्ट करें।</li>
              <li><strong>एक बार में एक बदलाव करें:</strong> चेहरा सही आने के बाद उसी चैट में हल्का रंग या बैकग्राउंड ब्लर सुधारें।</li>
            </ul>
            <h3>किन गलतियों से बचें</h3>
            <p>"8K/16K masterpiece" जैसे शब्द बार-बार लिखने से त्वचा प्लास्टिक जैसी दिखती है। हमेशा नेचुरल स्किन टेक्सचर रखें और ऑनलाइन पोस्ट करते समय पारदर्शिता के लिए <em>AI-generated</em> लेबल ऑन रखें।</p>
          </div>
        </div></div>`;
    activeAboutPanel.insertAdjacentHTML('beforeend', guideMarkup);
  }
  const activePromptText = getMainPromptText(item) || '';
  const wordCount = activePromptText.trim() ? activePromptText.trim().split(/\s+/).filter(Boolean).length : 0;
  const setSpec = (id, val) => { const el = byId(id); if (el) el.textContent = val; };
  setSpec('specType', isVideo ? 'AI Video Prompt' : 'AI Photo Editing Prompt');
  setSpec('specCategory', item.category || (isVideo ? 'Video' : 'Portrait'));
  setSpec('specRatio', item.aspect_ratio || (isVideo ? '9:16 Vertical' : '4:5 Portrait'));
  setSpec('specTools', isVideo ? 'Google Flow · Veo · AI Video Apps' : 'Gemini · ChatGPT · AI Image Editors');
  setSpec('specWordCount', wordCount ? `${wordCount} words` : '—');
  setSpec('specPlatforms', isVideo ? 'Instagram Reels · YouTube Shorts · Status' : 'Instagram Feed · WhatsApp DP · Classic Print');
  const durItem = byId('specDurationItem');
  if (durItem) {
    if (isVideo && item.duration) { setSpec('specDuration', item.duration); durItem.hidden = false; }
    else durItem.hidden = true;
  }
  const facts=[[detailText('type'),item.type],[detailText('category'),item.category],[detailText('aspect'),item.aspect_ratio||detailText('notSpecified')]];if(isVideo&&item.duration)facts.push([detailText('duration'),item.duration]);
  byId('quickFacts').innerHTML=facts.map(([label,value])=>`<div class="fact-row"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join('');byId('quickFacts').hidden=true;
  setActivePrompt(getMainPromptText(item),item.aspect_ratio||'');renderVariants(item);
  byId('howToUseContent').textContent=getHowToUse(item);byId('howToUseContent').closest('.how-to-panel').hidden=item.show_how_to_use===false;
  renderExtraSections(item.extra_sections);renderRelatedCollection(item);renderContentBlocks(item.content_blocks,item);
  // Count every unique prompt rendered on this page (main + non-landscape variants + prompt content blocks).
  const variantPromptCount=Array.isArray(item.prompt_variants)
    ? item.prompt_variants.filter((v,idx)=>{
        if(!v||!String(v.prompt_text||'').trim())return false;
        const marker=`${v.format_key||''} ${v.name||''} ${v.layout||''}`.toLowerCase();
        const key=marker.includes('instagram')||marker.includes('insta')?'instagram':marker.includes('portrait')||marker.includes('story')?'portrait':(v.format_key||`custom-${idx+1}`);
        return key!=='landscape';
      }).length
    : 0;
  const blockPromptCount=Array.isArray(item.content_blocks)
    ? item.content_blocks.filter(b=>b&&b.type==='prompt'&&b.title&&String(b.prompt_text||'').trim()).length
    : 0;
  const totalPagePrompts=(activePromptText.trim()?1:0)+variantPromptCount+blockPromptCount;
  const hintEn=byId('detailHeadingHintEn');
  const hintHi=byId('detailHeadingHintHi');
  if(totalPagePrompts>1){
    if(hintEn)hintEn.innerHTML=`${totalPagePrompts} different prompts below — scroll till the end <span class="detail-heading-arrow" aria-hidden="true">↓</span>`;
    if(hintHi)hintHi.textContent=`नीचे ${totalPagePrompts} अलग-अलग प्रॉम्प्ट हैं — अंत तक देखें`;
  }else{
    if(hintEn)hintEn.innerHTML=`Scroll down to view &amp; copy the full prompt <span class="detail-heading-arrow" aria-hidden="true">↓</span>`;
    if(hintHi)hintHi.textContent='पूरा प्रॉम्प्ट देखने और कॉपी करने के लिए नीचे स्क्रॉल करें';
  }
  const oldInsight = byId('promptInsightBox'); if (oldInsight) oldInsight.remove();
  const oldArticle = byId('promptGuideArticle'); if (oldArticle) oldArticle.remove();
  const relSec = byId('relatedSection');
  if (window.FPLPromptGuide?.hasValidArticle(item.seo_article)) {
    if (relSec) relSec.insertAdjacentHTML('beforebegin', window.FPLPromptGuide.renderHtml(item.seo_article, item));
    const faqData = window.FPLPromptGuide.faqSchema(item.seo_article);
    if (faqData) {
      let faqNode = byId('faqSchema');
      if (!faqNode) { faqNode = document.createElement('script'); faqNode.type = 'application/ld+json'; faqNode.id = 'faqSchema'; document.head.appendChild(faqNode); }
      faqNode.textContent = JSON.stringify(faqData);
    }
  } else if (window.FPLCategoryGuides?.renderPromptInsightBox) {
    if (relSec) relSec.insertAdjacentHTML('beforebegin', window.FPLCategoryGuides.renderPromptInsightBox(item));
  }
  byId('detailContent').hidden=false;byId('notFound').hidden=true;
  const canonical=`${location.origin}${buildPromptPath(item)}`;
  const promptType=String(item.type||'Photo').toLowerCase();
  const seoTitle=item.seo_title_en||item.seo_title_hi||`${item.title} | Free AI ${promptType==='video'?'Video':'Photo Editing'} Prompt Copy-Paste | AI Artist Craft`;
  const desc=String(item.seo_description_en||item.seo_description_hi||item.about_text||item.thumbnail_about_text||item.content_text||item.prompt_en||`${item.title}: free AI ${promptType} prompt in ${item.category||'this collection'}. View details and copy the prompt.`).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,155);
  document.title=seoTitle;
  setPromptMeta('meta[name="description"]','name','description',desc);
  setPromptMeta('meta[property="og:title"]','property','og:title',seoTitle);
  setPromptMeta('meta[property="og:description"]','property','og:description',desc);
  setPromptMeta('meta[property="og:url"]','property','og:url',canonical);
  const image=item.thumbnail_url||item.image_url||'';
  if(image){setPromptMeta('meta[property="og:image"]','property','og:image',image);setPromptMeta('meta[name="twitter:image"]','name','twitter:image',image);}
  let canonicalNode=document.querySelector('link[rel="canonical"]');if(!canonicalNode){canonicalNode=document.createElement('link');canonicalNode.rel='canonical';document.head.appendChild(canonicalNode);}canonicalNode.href=canonical;
  const schema=byId('promptSchema');if(schema)schema.textContent=JSON.stringify({'@context':'https://schema.org','@type':'CreativeWork',name:item.title,headline:item.title,url:canonical,inLanguage:'en',description:desc,genre:item.category||item.type,isAccessibleForFree:true,...(image?{image}:{}),...(item.updated_at?{dateModified:item.updated_at}:{})});
  renderRelated(item);
}
byId('copyPrompt').addEventListener('click',copyCurrentPrompt);
document.querySelectorAll('#detailMain a[href^="#"]').forEach(link=>{
  const hash=link.getAttribute('href')||'';
  if(hash.length<2)return;
  const targetId=hash.slice(1);
  link.setAttribute('href',`${location.pathname}${location.search}#${targetId}`);
  link.addEventListener('click',event=>{
    const target=byId(targetId);
    if(!target)return;
    event.preventDefault();
    target.scrollIntoView({behavior:'smooth',block:'start'});
    history.replaceState(null,'',`${location.pathname}${location.search}#${targetId}`);
  });
});
byId('detailYear').textContent=new Date().getFullYear();
const DETAIL_UI = {
  en: {
    home:'Home', prompts:'Prompts', back:'← Back to Home', about:'About this prompt', aboutEyebrow:'ABOUT', readyEyebrow:'READY TO COPY', howEyebrow:'HOW TO USE', collectionEyebrow:'SAME COLLECTION', relatedEyebrow:'KEEP EXPLORING',
    prompt:'Prompt', defaultFormat:'Default', how:'How to use this prompt', relatedCollection:'More prompts in this collection',
    related:'Related prompts', viewAll:'View all prompts →', copy:'Copy Prompt',
    copied:'Copied successfully.', selectCopy:'Select the prompt text and copy it.',
    copyRelated:'Copy Prompt', copiedShort:'Copied', selectShort:'Select and copy',
    photoKicker:'FREE AI PHOTO PROMPT', videoKicker:'FREE AI VIDEO PROMPT',
    previewNote:'A sample image can be added from the Admin Panel.',
    selectedFormat:'Selected format:', type:'Type', category:'Category',
    aspect:'Aspect ratio', notSpecified:'Not specified', duration:'Suggested duration',
    promptPrefix:'PROMPT', aspectPrefix:'Aspect ratio:', browse:'Browse all prompts', viewPrompt:'View prompt →',
    notFound:'Prompt not found', notFoundDesc:'This prompt may have been removed or the link is incorrect.',
    defaultAbout:'A ready-to-use photo or video prompt from this collection.',
    defaultHowTo:'Copy the prompt, open your preferred photo or video generator, add a reference image when required, and paste the prompt.',
    footerDescription:'Free AI photo and video prompts.'
  },
  hi: {
    home:'होम', prompts:'प्रॉम्प्ट', back:'← होम पेज पर जाएँ', about:'इस प्रॉम्प्ट के बारे में', aboutEyebrow:'जानकारी', readyEyebrow:'कॉपी के लिए तैयार', howEyebrow:'उपयोग कैसे करें', collectionEyebrow:'इसी संग्रह में', relatedEyebrow:'और प्रॉम्प्ट देखें',
    prompt:'प्रॉम्प्ट', defaultFormat:'डिफ़ॉल्ट', how:'इस प्रॉम्प्ट का उपयोग कैसे करें', relatedCollection:'इस संग्रह के अन्य प्रॉम्प्ट',
    related:'संबंधित प्रॉम्प्ट', viewAll:'सभी प्रॉम्प्ट देखें →', copy:'प्रॉम्प्ट कॉपी करें',
    copied:'सफलतापूर्वक कॉपी हुआ।', selectCopy:'प्रॉम्प्ट चुनें और कॉपी करें।',
    copyRelated:'प्रॉम्प्ट कॉपी करें', copiedShort:'कॉपी हुआ', selectShort:'चुनें और कॉपी करें',
    photoKicker:'मुफ़्त AI फोटो प्रॉम्प्ट', videoKicker:'मुफ़्त AI वीडियो प्रॉम्प्ट',
    previewNote:'नमूना फोटो Admin Panel से जोड़ी जा सकती है।',
    selectedFormat:'चुना गया फ़ॉर्मेट:', type:'प्रकार', category:'श्रेणी',
    aspect:'आस्पेक्ट रेशियो', notSpecified:'निर्दिष्ट नहीं', duration:'सुझाई गई अवधि',
    promptPrefix:'प्रॉम्प्ट', aspectPrefix:'आस्पेक्ट रेशियो:', browse:'सभी प्रॉम्प्ट देखें', viewPrompt:'प्रॉम्प्ट देखें →',
    notFound:'प्रॉम्प्ट नहीं मिला', notFoundDesc:'यह प्रॉम्प्ट हटाया गया हो सकता है या लिंक गलत है।',
    defaultAbout:'इस संग्रह से तैयार उपयोग योग्य फोटो या वीडियो प्रॉम्प्ट।',
    defaultHowTo:'प्रॉम्प्ट कॉपी करें, अपना पसंदीदा फोटो या वीडियो जनरेटर खोलें, ज़रूरत होने पर रेफरेंस फोटो जोड़ें और प्रॉम्प्ट पेस्ट करें।',
    footerDescription:'मुफ़्त AI फोटो और वीडियो प्रॉम्प्ट।'
  }
};
let currentDetailLanguage = 'en';
function detailText(key) { return DETAIL_UI[currentDetailLanguage]?.[key] ?? DETAIL_UI.en[key] ?? key; }
function applyDetailLanguage(language) {
  currentDetailLanguage = language === 'hi' ? 'hi' : 'en';
  const t = DETAIL_UI[currentDetailLanguage];
  const setText = (selector, value) => { const node = document.querySelector(selector); if (node) node.textContent = value; };
  setText('.back-link', t.back);
  setText('.breadcrumbs a:first-child', t.home);
  setText('.breadcrumbs a:nth-of-type(2)', t.prompts);
  setText('.info-panel h2', t.about); setText('.info-panel .section-eyebrow', t.aboutEyebrow);
  setText('.prompt-panel h2', t.prompt); setText('.prompt-panel .section-eyebrow', t.readyEyebrow);
  setText('.copy-action', t.copy);
  setText('.how-to-panel h2', t.how); setText('.how-to-panel .section-eyebrow', t.howEyebrow);
  setText('.related-collection h2', t.relatedCollection); setText('.related-collection .section-eyebrow', t.collectionEyebrow);
  setText('.related-section h2', t.related); setText('.related-section .section-eyebrow', t.relatedEyebrow);
  setText('.related-section .view-all', 'Click Here · View All');
  setText('.detail-footer p', t.footerDescription);
  setText('#notFound h1', t.notFound);
  setText('#notFound p', t.notFoundDesc);
  setText('#notFound .primary-link', t.browse);
  document.querySelectorAll('[data-language]').forEach((button) => {
    const active = button.dataset.language === currentDetailLanguage;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  document.documentElement.lang = currentDetailLanguage;
  localStorage.setItem('fpl-language', currentDetailLanguage);
  if (promptItem) renderDetail(promptItem);
}
(function setupSiteControls() {
  const theme = localStorage.getItem('fpl-theme') || 'light';
  document.documentElement.dataset.theme = theme;
  const toggle = byId('themeToggle');
  if (toggle) {
    toggle.textContent = theme === 'dark' ? '☀' : '◐';
    toggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    toggle.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      localStorage.setItem('fpl-theme', next);
      toggle.textContent = next === 'dark' ? '☀' : '◐';
      toggle.setAttribute('aria-label', next === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    });
  }
  applyDetailLanguage(localStorage.getItem('fpl-language') || 'en');
  document.querySelectorAll('[data-language]').forEach((button) => button.addEventListener('click', () => applyDetailLanguage(button.dataset.language)));
})();

async function initDetail(){
  if(supabaseClient&&requestedId){
    try{const {data,error}=await supabaseClient.from('prompts').select('*').eq('id',requestedId).eq('status','published').maybeSingle();if(error)throw error;if(data){
      const normalized={...data,id:Number(data.id)};
      const existing=Array.isArray(window.PROMPTS)?window.PROMPTS:[];
      window.PROMPTS=[normalized,...existing.filter(p=>Number(p.id)!==requestedId)];
      // Related cards are selected by IDs in Admin. Load their real prompt metadata
      // here; the prompt detail route otherwise only has the one requested record.
      try{
        let relatedQuery=supabaseClient.from('prompts')
          .select('id,title,type,category,thumbnail_url,image_url,status')
          .eq('status','published').neq('id',requestedId);
        const selectedIds=Array.isArray(normalized.related_prompt_ids)
          ? normalized.related_prompt_ids.map(Number).filter(Number.isFinite)
          : [];
        if(selectedIds.length) relatedQuery=relatedQuery.in('id',selectedIds);
        else relatedQuery=relatedQuery.order('id',{ascending:false}).limit(80);
        const {data:relatedRows,error:relatedError}=await relatedQuery;
        if(relatedError) throw relatedError;
        const loaded=(relatedRows||[]).map(row=>({...row,id:Number(row.id)}));
        window.PROMPTS=[normalized,...loaded];
      }catch(relatedError){console.warn('Related prompt cards could not be loaded.',relatedError);}
      renderDetail(normalized);return;
    }
      if (serverPromptItem) { renderDetail(serverPromptItem); return; }
      showNotFound(); return;
    }
    catch(error){console.warn('Supabase detail load failed; using bundled prompt data.',error);}
  }
  if(promptItem){renderDetail(promptItem);}else if(byId('detailContent')?.dataset.serverRendered !== 'true') showNotFound();
}
initDetail();
