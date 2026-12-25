/* Shared Prompt Guide & FAQ renderer + smart keyword-based Auto-Fill generator for Admin.
   Works identically on client pages and Admin Panel with zero external dependencies. */
(() => {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  function cleanText(raw) {
    return String(raw || '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/\*\*+/g, '')
      .replace(/\b(ENGLISH ABOUT|ENGLISH|HINDI ABOUT|HINDI)\s*:?\s*/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function detectDetails(item) {
    const hay = `${item?.title || ''} ${item?.category || ''} ${item?.about_text || ''} ${item?.content_text || ''} ${item?.prompt_en || ''}`.toLowerCase();
    const pick = (pairs, fallback) => {
      for (const [re, label] of pairs) if (re.test(hay)) return label;
      return fallback;
    };
    const outfits = [];
    for (const [re, label] of [
      [/banarasi|silk saree/, 'Banarasi / silk saree'],
      [/georgette saree|black saree/, 'black georgette saree'],
      [/white saree/, 'white embroidered saree'],
      [/saree/, 'traditional saree'],
      [/lehenga/, 'embroidered lehenga'],
      [/anarkali/, 'floral Anarkali gown'],
      [/sherwani/, 'ivory sherwani'],
      [/kurti|palazzo/, 'embroidered kurti and palazzo'],
      [/denim overalls/, 'denim overalls and white shirt'],
      [/tulle gown|princess/, 'pastel tulle gown'],
      [/formal suit|black suit|tailored/, 'tailored formal suit'],
      [/leather jacket/, 'textured black leather jacket'],
      [/linen|overshirt/, 'linen overshirt and trousers'],
      [/streetwear|oversized/, 'oversized streetwear'],
      [/hoodie|jacket/, 'layered jacket outfit']
    ]) if (re.test(hay) && !outfits.includes(label)) outfits.push(label);

    const setting = pick([
      [/rainy|rain\b|wet street|monsoon/, 'a moody rain-kissed street with natural reflections'],
      [/snow|glacier|ice|winter/, 'a serene snow-dusted atmospheric setting'],
      [/taj mahal/, 'the iconic Taj Mahal monument backdrop'],
      [/mughal|palace|courtyard|sandstone|heritage/, 'a grand heritage palace courtyard'],
      [/waterfall|mahadev|shiva|krishna|underwater|temple|divine/, 'a peaceful devotional and atmospheric backdrop'],
      [/g-wagon|mercedes|car\b/, 'a sleek luxury SUV golden-hour scene'],
      [/rocking horse/, 'a warm minimalist baby photography studio with a wooden rocking horse'],
      [/floral swing|swing/, 'a magical blooming garden floral swing'],
      [/lakeside|lake\b/, 'a calm golden-hour lakeside view'],
      [/beach|sunset beach/, 'a glowing sunset beach shoreline'],
      [/bougainvillea|garden|blossom/, 'a blooming natural garden backdrop'],
      [/balloon|birthday|cake/, 'a cohesive celebratory birthday studio setup'],
      [/glass cube|splash/, 'a cinematic water-splash fantasy studio set'],
      [/torn-paper|torn paper|collage/, 'an editorial collage / torn-paper studio frame'],
      [/double exposure|double-exposure/, 'a softly blended cinematic double-exposure canvas'],
      [/chalk/, 'an artistic chalk-sketch fantasy composition'],
      [/studio/, 'a clean controlled studio portrait backdrop']
    ], 'a clean, softly blurred cinematic environment');

    const lighting = pick([
      [/golden hour|sunset/, 'warm golden-hour rim light'],
      [/snow|glacier|blue/, 'cool crisp diffused daylight with soft mist'],
      [/rain|night|neon/, 'moody evening reflections and soft practical lights'],
      [/diya|candle|warm lamp|palace/, 'warm ambient golden glow'],
      [/underwater/, 'filtered shimmering aquatic rays'],
      [/softbox|studio/, 'balanced diffused studio softbox lighting'],
      [/dramatic|shadow|smoke|crimson/, 'high-contrast directional cinematic lighting']
    ], 'soft directional natural daylight');

    const subject = pick([
      [/couple|wedding|bride|groom/, 'two-person couple reference photos'],
      [/baby\b|infant|toddler/, 'a bright smiling baby reference photo'],
      [/little girl|little boy|child|kids|princess|ayansh/, 'a sharp, well-lit child reference photo'],
      [/woman|girl|bride|saree|lehenga|anarkali|kurti/, 'a clear front-facing female portrait'],
      [/man|boy|gentleman|sherwani|beard/, 'a clear front-facing male portrait']
    ], 'a sharp, unfiltered front-facing reference photo');

    return {
      outfit: outfits[0] || 'styled portrait attire',
      extraOutfits: outfits.slice(1, 3),
      setting,
      lighting,
      subject,
      ratio: String(item?.aspect_ratio || '').trim() || '4:5',
      isCouple: /couple|wedding|bride|groom/.test(hay),
      isKids: /baby|infant|child|kids|little girl|little boy|princess/.test(hay),
      isDoubleExp: /double exposure|double-exposure/.test(hay)
    };
  }

  function generate(item) {
    const title = String(item?.title || 'AI Photo Prompt').replace(/\s+/g, ' ').trim();
    const cat = String(item?.category || 'AI Photo Editing').trim();
    const d = detectDetails(item);
    const shortAbout = cleanText(item?.about_text || '');
    const firstSentence = (shortAbout.match(/^[^.!?]+[.!?]/) || [''])[0].trim();
    const ratio = d.ratio;

    const introEn = firstSentence
      ? `${firstSentence} Built specifically for the "${title}" concept in ${cat}, this ready-to-copy prompt places your subject in ${d.setting} with ${d.lighting} and ${ratio} framing.`
      : `The "${title}" prompt is designed for ${cat} creators who want a polished, realistic result in ${ratio} format featuring ${d.outfit}, ${d.setting}, and ${d.lighting}.`;

    const introHi = `यह "${title}" प्रॉम्प्ट ${cat} कैटेगरी के लिए तैयार किया गया है, जिसमें ${ratio} फ़ॉर्मेट, प्राकृतिक चेहरे की पहचान और संतुलित रोशनी के साथ साफ़ और आकर्षक परिणाम मिलता है।`;

    const steps = [
      `Open Google Gemini (or ChatGPT image editing) and upload ${d.subject} taken in clear, even light without heavy beauty filters.`,
      `Click "Copy Prompt" above on AI Artist Craft and paste the full "${title}" prompt right below your uploaded photo.`,
      `Keep the ${ratio} aspect ratio inside your instructions so the ${d.isDoubleExp ? 'double-exposure blend and headroom' : 'framing, outfit, and background'} are composed cleanly.`,
      `Inspect the generated face${d.isCouple ? 's (both partners)' : ''}, hands, and ${d.outfit} drape closely. Make small targeted follow-up edits inside the same chat instead of restarting from scratch.`
    ];

    const ideas = [
      `Swap the outfit tone: keep the same pose and ${d.setting}, but test an alternate color (emerald green, deep maroon, ivory cream, or pastel blue) for the ${d.outfit}.`,
      `Adjust lighting mood: try shifting from ${d.lighting} to soft overcast daylight or warm golden-hour rim light for a fresh photographic feel.`,
      `Create social formats: adapt the ${ratio} frame to 9:16 for Instagram Reels/WhatsApp Status or 1:1 for a crisp profile DP.`,
      d.isKids
        ? `Keep age authenticity locked: add "preserve exact natural age and playful innocent smile" when trying new props or outfits.`
        : d.isCouple
          ? `Match both faces naturally: ensure both reference photos share similar angle and daylight direction for realistic height and shadow balance.`
          : `Refine realism cleanly: add "authentic skin texture, subtle stray hairs, and natural film grain" if the first output looks slightly smooth.`
    ];

    const faq = [
      {
        q: `Can I use my own photo with the "${title}" prompt?`,
        a: `Yes. Upload ${d.subject} directly inside Gemini or ChatGPT, paste this prompt, and keep the identity-preservation instruction intact so your real face stays recognizable.`
      },
      {
        q: `Which aspect ratio works best for this ${cat} edit?`,
        a: `This prompt is tuned for ${ratio} framing, which keeps the subject, ${d.outfit}, and ${d.setting} balanced. Switch to 9:16 for full-screen Stories or 2:3 for photo prints.`
      },
      {
        q: `Why did the AI slightly change ${d.isCouple ? 'our faces' : 'my face'} or outfit?`,
        a: `Face drift usually happens when the uploaded photo is blurry, angled sharply, or filtered. Try a sharper front-facing reference image and ask in a follow-up: "Keep the exact face unchanged and only adjust the background."`
      },
      {
        q: `Can I customize the colors, background, or mood?`,
        a: `Absolutely. Change one line at a time—for example swap only the outfit shade or adjust ${d.lighting}—so the overall composition and realism stay strong.`
      }
    ];

    return { intro_en: introEn, intro_hi: introHi, steps, ideas, faq };
  }

  function hasValidArticle(article) {
    if (!article || typeof article !== 'object') return false;
    return !!(String(article.intro_en || '').trim() && (Array.isArray(article.steps) && article.steps.length || Array.isArray(article.faq) && article.faq.length));
  }

  function renderHtml(article, item) {
    if (!hasValidArticle(article)) return '';
    const title = String(item?.title || 'This Prompt').trim();
    const introEn = String(article.intro_en || '').trim();
    const introHi = String(article.intro_hi || '').trim();
    const steps = Array.isArray(article.steps) ? article.steps.map(s => String(s || '').trim()).filter(Boolean) : [];
    const ideas = Array.isArray(article.ideas) ? article.ideas.map(s => String(s || '').trim()).filter(Boolean) : [];
    const faq = Array.isArray(article.faq) ? article.faq.filter(f => f && String(f.q || '').trim() && String(f.a || '').trim()) : [];

    const introCard = introEn ? `<article class="pg-glass-card pg-intro">
      <span class="pg-badge">01 · Introduction</span>
      <h2>About “${esc(title)}”</h2>
      <p>${esc(introEn)}</p>
      ${introHi ? `<p class="pg-hi-note" lang="hi">${esc(introHi)}</p>` : ''}
    </article>` : '';

    const stepsCard = steps.length ? `<article class="pg-glass-card pg-steps">
      <span class="pg-badge">02 · Step-by-Step Guide</span>
      <h2>How to Create This Photo in Gemini &amp; ChatGPT</h2>
      <ol class="pg-step-list">${steps.map((s, i) => `<li><span class="pg-step-num">${i + 1}</span><span>${esc(s)}</span></li>`).join('')}</ol>
      <p class="pg-guide-cta"><a href="/guides/gemini-photo-editing-guide">Read the full Gemini Photo Editing Guide (EN &amp; हिन्दी) →</a></p>
    </article>` : '';

    const ideasCard = ideas.length ? `<article class="pg-glass-card pg-ideas">
      <span class="pg-badge">03 · Customization</span>
      <h2>Editing Ideas &amp; Pro Tips</h2>
      <ul class="pg-idea-list">${ideas.map(idea => `<li>${esc(idea)}</li>`).join('')}</ul>
    </article>` : '';

    const faqCard = faq.length ? `<article class="pg-glass-card pg-faq">
      <span class="pg-badge">04 · FAQ</span>
      <h2>Frequently Asked Questions</h2>
      <div class="pg-faq-list">${faq.map((f, i) => `<details class="pg-faq-item"${i === 0 ? ' open' : ''}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
    </article>` : '';

    return `<section class="pg-article-wrap" id="promptGuideArticle" aria-label="Prompt guide and FAQ">${introCard}${stepsCard}${ideasCard}${faqCard}</section>`;
  }

  function faqSchema(article) {
    const faq = Array.isArray(article?.faq) ? article.faq.filter(f => f && String(f.q || '').trim() && String(f.a || '').trim()) : [];
    if (!faq.length) return null;
    return {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faq.map(f => ({
        '@type': 'Question',
        name: String(f.q).trim(),
        acceptedAnswer: { '@type': 'Answer', text: String(f.a).trim() }
      }))
    };
  }

  window.FPLPromptGuide = { generate, hasValidArticle, renderHtml, faqSchema };
})();
