(() => {
  'use strict';
  const $ = s => document.querySelector(s), client = window.supabaseClient || null;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sapuaPathMatch = location.pathname.match(/^\/sapua-prompts\/[^/]+?-(\d+)\/?$/);
  const id = new URLSearchParams(location.search).get('id') || sapuaPathMatch?.[1] || '';
  const slugify = value => String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'sapua';
  const sapuaPath = item => `/sapua-prompts/${slugify(item?.title)}-${encodeURIComponent(item?.id)}`;
  const DEFAULT_SAPUA_ABOUT = `ENGLISH
1. Watch the video first.
2. Download the Sapua character photo shown above.
3. Copy the video prompt below.
4. Open the Google Flow AI app, or search for Flow AI in Chrome.
5. Start a new project, choose Video, set the aspect ratio to 9:16, and set the duration to 10 seconds.
6. Select the Sapua photo and paste the copied prompt.
7. Wait for the video to finish generating.
8. Open the video in any editing app, add funny clips or sound effects if you like, and export it.

HINDI
1. सबसे पहले ऊपर दिया गया वीडियो देखें।
2. उसके बाद ऊपर दी गई Sapua की फोटो डाउनलोड करें।
3. अब नीचे दिया गया Video Prompt कॉपी करें।
4. Google Flow AI ऐप खोलें या Chrome में Flow AI सर्च करें।
5. New Project में जाकर Video चुनें, Aspect Ratio 9:16 रखें और Duration 10 सेकंड सेट करें।
6. Sapua की फोटो चुनें और कॉपी किया हुआ Prompt पेस्ट करें।
7. थोड़ी देर इंतज़ार करें; आपका वीडियो बन जाएगा।
8. वीडियो को किसी भी Editing App में खोलें, चाहें तो Funny Clips या Sound Effects जोड़ें और Export कर लें।`;
  const DEFAULT_SAPUA_PROMPT = `Use the uploaded Sapua character image as the exact character reference. Create a 10-second vertical 9:16 video. Preserve the same green snake body, yellow belly, face, large expressive eyes, and overall character identity. Animate natural head movement, lively facial reactions, and small expressive gestures. Keep the character centered and maintain consistent proportions, colors, and appearance throughout the video. Use smooth, believable motion and a clean, softly blurred outdoor background. Start immediately with an engaging action and finish with a clear ending. Do not redesign the character, add captions or logos, or introduce extra characters.`;
  const DEFAULT_SAPUA_HOW_TO_USE = {
    title: 'How to Use Sapua Video Prompts',
    intro: 'Follow these simple steps to create your Sapua video with Google Flow AI using the character photo as a reference.',
    steps: [
      { title: 'Watch the sample video', description: 'Watch the example video on this page to understand the scene, actions and expected style.' },
      { title: 'Download the Sapua photo', description: 'Use the Download Sapua Photo button above the video to save the character reference image.' },
      { title: 'Copy the video prompt', description: 'Select Copy Prompt and copy the complete Sapua video instructions.' },
      { title: 'Open Google Flow AI', description: 'Open Google Flow in your browser or app and start a new video project.' },
      { title: 'Upload the reference photo', description: 'Choose the downloaded Sapua character photo as the reference image so the same character identity is maintained.' },
      { title: 'Set format and generate', description: 'Choose vertical 9:16, set the duration requested by the prompt, paste the prompt and generate your video.' }
    ]
  };
  function videoMarkup(url, posterUrl = '') {
    const u = String(url || '').trim();
    const safePoster = /^https?:\/\//i.test(String(posterUrl || '')) ? esc(posterUrl) : '';
    const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    if (yt) return `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(yt[1])}?playsinline=1&rel=0" title="Sapua video" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    const ig = u.match(/instagram\.com\/(?:reel|p|tv)\/([A-Za-z0-9_-]+)/i);
    if (ig) {
      const reelUrl = `https://www.instagram.com/reel/${encodeURIComponent(ig[1])}/`;
      return `<a class="sapua-instagram-clean-play" href="${esc(reelUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Play Sapua video on Instagram">${safePoster ? `<img data-fpl-src="${safePoster}" alt="Sapua video thumbnail" loading="lazy" decoding="async">` : ''}<span class="sapua-clean-play-icon" aria-hidden="true">▶</span><span class="sapua-clean-play-label">Play video</span></a>`;
    }
    if (/\.mp4(?:$|\?)/i.test(u)) return `<video controls playsinline preload="metadata"${safePoster ? ` poster="${safePoster}"` : ''}><source src="${esc(u)}" type="video/mp4">Your browser does not support HTML video.</video>`;
    return `<div class="sapua-video-unavailable">Add a direct MP4, YouTube or Instagram Reel link in Admin to show the video.</div>`;
  }
  async function init() {
    if (!client) { $('#sapuaCollectionGrid').innerHTML = '<p class="sapua-empty">Supabase connection is not available.</p>'; return; }
    const { data, error } = await client.from('sapua_items').select('*').eq('is_published', true).order('sort_order', { ascending: true }).order('id', { ascending: true });
    if (error) { $('#sapuaCollectionGrid').innerHTML = '<p class="sapua-empty">Sapua collection is being prepared. Please try again later.</p>'; return; }
    const items = data || [];
    let publicSettings = {};
    try {
      const settingsResult = await client.from('site_settings').select('settings').eq('id', 1).maybeSingle();
      if (!settingsResult.error) publicSettings = settingsResult.data?.settings || {};
    } catch (_) { publicSettings = {}; }
    const howTo = { ...DEFAULT_SAPUA_HOW_TO_USE, ...(publicSettings.sapuaHowToUse || {}) };
    const howSteps = Array.isArray(howTo.steps) && howTo.steps.length ? howTo.steps : DEFAULT_SAPUA_HOW_TO_USE.steps;
    const STEP_TIPS = [
      'Tip: Watch the expression timing and camera angle once before generating your own clip.',
      'Tip: Always save the original clean reference file—avoid screenshots with text overlays.',
      'Tip: Use the Copy Prompt button so no character-lock lines are accidentally missed.',
      'Tip: Choose Video mode inside Google Flow and double-check you are signed in to the right project.',
      'Tip: Keep the same reference image across Episode 1, 2, and 3 for seamless consistency.',
      'Tip: Export at 1080×1920, 30fps and add short bold captions for Reels & Shorts viewers.'
    ];
    const renderHowTo = (titleSelector, introSelector, gridSelector) => {
      const titleNode = $(titleSelector), introNode = $(introSelector), gridNode = $(gridSelector);
      if (!titleNode || !introNode || !gridNode) return;
      titleNode.textContent = howTo.title || DEFAULT_SAPUA_HOW_TO_USE.title;
      introNode.textContent = howTo.intro || DEFAULT_SAPUA_HOW_TO_USE.intro;
      gridNode.innerHTML = howSteps.map((step, index) => {
        const tip = STEP_TIPS[index] || 'Tip: Review the clip carefully before exporting and posting.';
        return `<article class="how-step-card how-step-${['one', 'two', 'three', 'four'][index % 4]}"><b>${index + 1}</b><h3>${esc(step.title || `Step ${index + 1}`)}</h3><p>${esc(step.description || '')}</p><span class="sapua-step-tip"><strong>${tip.slice(0, 4)}</strong>${esc(tip.slice(4))}</span></article>`;
      }).join('');
    };
    if (id) {
      const item = items.find(x => String(x.id) === id);
      if (!item) { $('#sapuaCollectionView').hidden = false; $('#sapuaCollectionGrid').innerHTML = '<p class="sapua-empty">This Sapua prompt is not available.</p>'; return; }
      $('#sapuaCollectionView').hidden = true; $('#sapuaDetailView').hidden = false;
      $('#sapuaDetailTitle').textContent = item.title; $('#sapuaDetailDescription').textContent = item.description || '';
      const crumb = $('#sapuaCrumbTitle'); if (crumb) crumb.textContent = item.title || 'Prompt Details';
      const canonical = `${location.origin}${sapuaPath(item)}`;
      const seoTitle = item.seo_title_en || item.seo_title_hi || `${item.title} | Free Sapua Video Prompt Copy-Paste | AI Artist Craft`;
      const seoDescription = String(item.seo_description_en || item.seo_description_hi || item.description || item.about_text || `Explore the ${item.title} Sapua video prompt. Watch the example, download the character reference photo, and copy the prompt for AI video creation.`).replace(/\s+/g, ' ').trim().slice(0, 155);
      document.title = seoTitle;
      const setMeta = (selector, attr, key, value) => { let node = document.querySelector(selector); if (!node) { node = document.createElement('meta'); node.setAttribute(attr, key); document.head.appendChild(node); } node.setAttribute('content', value); };
      setMeta('meta[name="description"]', 'name', 'description', seoDescription);
      setMeta('meta[property="og:title"]', 'property', 'og:title', seoTitle);
      setMeta('meta[property="og:description"]', 'property', 'og:description', seoDescription);
      setMeta('meta[property="og:url"]', 'property', 'og:url', canonical);
      if (item.thumbnail_url || item.image_url) { setMeta('meta[property="og:image"]', 'property', 'og:image', item.thumbnail_url || item.image_url); setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', item.thumbnail_url || item.image_url); }
      const canonicalNode = document.querySelector('link[rel="canonical"]') || document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'canonical' })); canonicalNode.href = canonical;
      const seoSchema = { '@context': 'https://schema.org', '@type': 'CreativeWork', name: item.title, headline: item.title, description: seoDescription, url: canonical, genre: 'Sapua AI video prompt', isAccessibleForFree: true, ...((item.thumbnail_url || item.image_url) ? { image: item.thumbnail_url || item.image_url } : {}), ...(item.updated_at ? { dateModified: item.updated_at } : {}) };
      let schemaNode = document.getElementById('sapuaSchema'); if (!schemaNode) { schemaNode = document.createElement('script'); schemaNode.type = 'application/ld+json'; schemaNode.id = 'sapuaSchema'; document.head.appendChild(schemaNode); } schemaNode.textContent = JSON.stringify(seoSchema);
      const photo = $('#sapuaDetailPhoto'); photo.loading = 'eager'; photo.decoding = 'async'; photo.src = item.image_url; photo.alt = item.title + ' character photo';
      const download = $('#sapuaDownloadPhoto'); download.href = item.image_url; download.setAttribute('download', (String(item.title || 'sapua-character').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sapua-character') + '.webp');
      $('#sapuaVideoHost').innerHTML = videoMarkup(item.video_url, item.thumbnail_url || item.image_url);
      const aboutSource = String(item.about_text || '').trim() || DEFAULT_SAPUA_ABOUT;
      $('#sapuaAboutText').innerHTML = esc(aboutSource.replace(/FreePromptLibraryAI/gi, 'AI Artist Craft')).replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>').replace(/\r?\n/g, '<br>');
      const prompt = item.prompt_text || DEFAULT_SAPUA_PROMPT;
      const prompt2 = String(item.prompt_text_2 || '').trim();
      const words = String(prompt + (prompt2 ? ' ' + prompt2 : '')).trim().split(/\s+/).filter(Boolean).length;
      const wc = $('#sapuaSpecsWordCount'); if (wc) wc.textContent = words ? `${words} words` : '—';
      const ratioMatch = String(prompt || '').match(/\b(9:16|16:9|4:5|1:1|2:3)\b/);
      const sr = $('#sapuaSpecsRatio'); if (sr && ratioMatch) sr.textContent = ratioMatch[1];
      const durMatch = String(prompt || '').match(/\b(\d{1,2}(?:\s*[–-]\s*\d{1,2})?\s*seconds?)\b/i);
      const sd = $('#sapuaSpecsDuration'); if (sd && durMatch) sd.textContent = durMatch[1];
      const p1Eyebrow = $('#sapuaPromptEyebrow'), p1Title = $('#sapuaPromptHeadingTitle'), p1Btn = $('#sapuaCopyPrompt');
      const p2Section = $('#sapuaPromptSection2'), p2Text = $('#sapuaPromptText2'), p2Btn = $('#sapuaCopyPrompt2');
      const p1Text = $('#sapuaPromptText'); if (p1Text) p1Text.textContent = prompt;
      if (prompt2) {
        if (p1Eyebrow) p1Eyebrow.textContent = 'READY TO COPY · PART / CLIP 1';
        if (p1Title) p1Title.textContent = 'Part / Clip 1 Prompt';
        if (p1Btn) p1Btn.textContent = 'Copy Part 1 Prompt';
        if (p2Text) p2Text.textContent = prompt2;
        if (p2Section) p2Section.hidden = false;
      } else {
        if (p1Eyebrow) p1Eyebrow.textContent = 'READY TO COPY';
        if (p1Title) p1Title.textContent = 'Video Prompt';
        if (p1Btn) p1Btn.textContent = 'Copy Prompt';
        if (p2Text) p2Text.textContent = '';
        if (p2Section) p2Section.hidden = true;
      }
      renderHowTo('#sapuaHowToTitle', '#sapuaHowToIntro', '#sapuaHowToUse');
      const related = items.filter(x => String(x.id) !== id).slice(0, 4);
      const relSection = $('#sapuaRelatedSection'), relGrid = $('#sapuaRelatedGrid');
      if (relSection && relGrid) {
        if (related.length) {
          relGrid.innerHTML = related.map(r => `<a class="sapua-related-card" href="${sapuaPath(r)}">${(r.thumbnail_url || r.image_url) ? `<img src="${esc(r.thumbnail_url || r.image_url)}" alt="${esc(r.title)}" loading="lazy" decoding="async">` : ''}<div class="sapua-related-card-body"><h3>${esc(r.title)}</h3><span class="sapua-related-btn">Click Here · Open</span></div></a>`).join('');
          relSection.hidden = false;
        } else { relSection.hidden = true; }
      }
      const extraHost = $('#sapuaExtraSections');
      const extraSections = Array.isArray(item.content_sections) ? item.content_sections : [];
      extraHost.innerHTML = extraSections.map(section => {
        const heading = esc(section.heading || ''), description = esc(section.description || '').replace(/\r?\n/g, '<br>');
        const linkTitle = esc(section.link_title || ''), linkUrl = String(section.link_url || '').trim();
        const safeLink = /^https?:\/\//i.test(linkUrl) ? esc(linkUrl) : '';
        const sectionVideoUrl = String(section.video_url || '').trim();
        const imageUrl = String(section.image_url || '').trim();
        return `<section class="sapua-content-box sapua-extra-content-box">
         ${heading ? `<h2>${heading}</h2>` : ''}
         ${description ? `<div class="sapua-extra-description">${description}</div>` : ''}
         ${safeLink && linkTitle ? `<h3 class="sapua-extra-link-heading"><a href="${safeLink}" target="_blank" rel="noopener noreferrer">${linkTitle}</a></h3>` : ''}
         ${/^https?:\/\//i.test(sectionVideoUrl) ? `<div class="sapua-extra-video">${videoMarkup(sectionVideoUrl, imageUrl)}</div>` : ''}
         ${/^https?:\/\//i.test(imageUrl) ? `<img class="sapua-extra-image" src="${esc(imageUrl)}" alt="${heading}" loading="lazy" decoding="async">` : ''}
       </section>`;
      }).join('');
      const copy1Label = prompt2 ? 'Copy Part 1 Prompt' : 'Copy Prompt';
      $('#sapuaCopyPrompt').addEventListener('click', async () => { const btn = $('#sapuaCopyPrompt'); try { await navigator.clipboard.writeText(prompt); btn.textContent = 'Copied!'; setTimeout(() => btn.textContent = copy1Label, 1800); } catch (_) { btn.textContent = 'Copy unavailable'; setTimeout(() => btn.textContent = copy1Label, 1800); } });
      if (p2Btn && prompt2) {
        p2Btn.addEventListener('click', async () => { try { await navigator.clipboard.writeText(prompt2); p2Btn.textContent = 'Copied!'; setTimeout(() => p2Btn.textContent = 'Copy Part 2 Prompt', 1800); } catch (_) { p2Btn.textContent = 'Copy unavailable'; setTimeout(() => p2Btn.textContent = 'Copy Part 2 Prompt', 1800); } });
      }
    } else {
      const seoPage = window.FPL_ACTIVE_PAGE_SEO || {};
      const collectionTitle = seoPage.seo_title_en || seoPage.seo_title_hi || 'Sapua Video Prompts | AI Artist Craft';
      const collectionDescription = seoPage.seo_description_en || seoPage.seo_description_hi || 'Explore the Sapua video prompt collection on AI Artist Craft. Open individual Sapua cards to watch examples, download character references, and copy video prompts.';
      document.title = collectionTitle;
      const setMeta = (selector, attr, key, value) => { let node = document.querySelector(selector); if (!node) { node = document.createElement('meta'); node.setAttribute(attr, key); document.head.appendChild(node); } node.setAttribute('content', value); };
      setMeta('meta[name="description"]', 'name', 'description', collectionDescription);
      setMeta('meta[property="og:title"]', 'property', 'og:title', collectionTitle);
      setMeta('meta[property="og:description"]', 'property', 'og:description', collectionDescription);
      setMeta('meta[property="og:url"]', 'property', 'og:url', `${location.origin}/sapua`);
      if (items[0]?.thumbnail_url || items[0]?.image_url) { setMeta('meta[property="og:image"]', 'property', 'og:image', items[0].thumbnail_url || items[0].image_url); setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', items[0].thumbnail_url || items[0].image_url); }
      const canonicalNode = document.querySelector('link[rel="canonical"]') || document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'canonical' })); canonicalNode.href = `${location.origin}/sapua`;
      let schemaNode = document.getElementById('sapuaCollectionSchema'); if (!schemaNode) { schemaNode = document.createElement('script'); schemaNode.type = 'application/ld+json'; schemaNode.id = 'sapuaCollectionSchema'; document.head.appendChild(schemaNode); }
      schemaNode.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'CollectionPage', name: collectionTitle, description: collectionDescription, url: `${location.origin}/sapua`, mainEntity: { '@type': 'ItemList', numberOfItems: items.length, itemListElement: items.slice(0, 100).map((entry, index) => ({ '@type': 'ListItem', position: index + 1, name: entry.title, url: `${location.origin}${sapuaPath(entry)}` })) } });
      $('#sapuaCollectionGrid').innerHTML = items.length ? items.map(item => `<a class="sapua-story-card" href="${sapuaPath(item)}" aria-label="Get prompt: ${esc(item.title)}"><img src="${esc(item.thumbnail_url || item.image_url)}" alt="${esc(item.title)}" loading="lazy" decoding="async"><div class="sapua-card-content"><h3>${esc(item.title)}</h3><span class="sapua-get-prompt">Get Prompt</span></div></a>`).join('') : '<p class="sapua-empty">No Sapua prompts have been published yet.</p>';
      renderHowTo('#sapuaCollectionHowToTitle', '#sapuaCollectionHowToIntro', '#sapuaCollectionHowToUse');
    }
  }
  init();
})();