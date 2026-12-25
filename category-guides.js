/* Unique bilingual (English + Hindi) guides for category pages and prompt detail pages. */
(() => {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const slugify = v => String(v ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

  const GUIDES = {
    'portrait-photo-prompt': {
      enTitle: 'How to Get Natural AI Portrait Results', hiTitle: 'नेचुरल AI पोर्ट्रेट कैसे बनाएं',
      enIntro: 'Portrait prompts work best when you preserve authentic facial proportions, skin texture, and natural eye catchlights. Always upload a sharp front-facing photo taken in even daylight.',
      hiIntro: 'अच्छे AI पोर्ट्रेट के लिए असली चेहरे के अनुपात, नेचुरल स्किन टेक्सचर और आंखों की स्वाभाविक चमक सुरक्षित रखें। साफ़ और अच्छी रोशनी वाली फोटो अपलोड करें।',
      ratio: '4:5 or 2:3', lighting: 'Soft window side light or 85mm studio softbox',
      enTips: ['Match the expression to your reference photo.', 'Ask for natural skin pores instead of airbrushed smoothing.', 'Use 85mm lens cues for flattering portrait depth.'],
      hiTips: ['रेफरेंस फोटो जैसा ही भाव रखें।', 'एयरब्रश की जगह नेचुरल स्किन टेक्सचर लिखें।', 'बेहतर डेप्थ के लिए 85mm लेंस का उल्लेख करें।']
    },
    'fashion-prompt': {
      enTitle: 'Editorial Fashion & Outfit Prompting Tips', hiTitle: 'फ़ैशन और आउटफ़िट AI प्रॉम्प्ट के टिप्स',
      enIntro: 'Describe real fabric physics—linen creases, georgette drape, tailored stitching, or embroidery—instead of generic words like "stylish clothes".',
      hiIntro: 'कपड़ों के प्रकार और बनावट को साफ़ लिखें—लिनन की सिलवटें, जॉर्जेट का बहाव, फिटेड सिलाई या बारीक कढ़ाई।',
      ratio: '4:5 or 9:16', lighting: 'Diffused softbox studio light or golden-hour backlight',
      enTips: ['Name exact fabric shades (burgundy, ivory, olive).', 'Describe shoes and posture for grounded full-body framing.', 'Keep accessories balanced for cleaner hands and jewelry.'],
      hiTips: ['सटीक रंग नाम लिखें (मैरून, आइवरी, ऑलिव)।', 'फ़ुल-बॉडी के लिए जूते और पोज़ स्पष्ट बताएं।', 'गहने संतुलित रखें जिससे हाथ साफ़ बनें।']
    },
    'wedding-prompt': {
      enTitle: 'Authentic Indian Wedding & Bridal Prompt Guide', hiTitle: 'रियल इंडियन वेडिंग और ब्राइडल प्रॉम्प्ट गाइड',
      enIntro: 'Balance grand venues, intricate embroidery (Banarasi silk, zari, sherwani), and warm venue lighting so portraits remain timeless.',
      hiIntro: 'बनारसी सिल्क, ज़री बॉर्डर, शेरवानी और गर्म लाइटिंग का उल्लेख करने से शादी की तस्वीरें हमेशा क्लासिक दिखती हैं।',
      ratio: '4:5 or 2:3', lighting: 'Warm mandap lights, chandeliers, or sunset courtyard glow',
      enTips: ['Use similarly lit photos of both partners.', 'Keep jewelry proportions realistic.', 'Avoid over-saturating red and gold tones.'],
      hiTips: ['दोनों की समान रोशनी वाली साफ़ फोटो चुनें।', 'गहनों का आकार संतुलित रखें।', 'लाल और सुनहरे रंग को ज़्यादा चमकदार न बनाएं।']
    },
    'couple-prompt': {
      enTitle: 'Two-Person AI Couple Photo Guide', hiTitle: 'दो लोगों की AI कपल फोटो गाइड',
      enIntro: 'Consistent lighting direction, realistic height ratios, and relaxed poses make combined two-photo couple portraits look genuinely captured together.',
      hiIntro: 'रोशनी की एक दिशा, ऊंचाई का सही अनुपात और स्वाभाविक पोज़ दो फोटो से बने कपल पोर्ट्रेट को असली दिखाते हैं।',
      ratio: '4:5 or 9:16', lighting: 'Golden hour rim light or calm lakeside overcast',
      enTips: ['Label left/right outfit clearly.', 'Prefer relaxed embraces over complex finger poses.', 'Match color temperature across both faces.'],
      hiTips: ['बाईं और दाईं ओर के कपड़े अलग-अलग साफ़ लिखें।', 'जटिल उंगलियों वाले पोज़ से बचें।', 'दोनों चेहरों पर समान रोशनी रखें।']
    },
    'birthday-prompt': {
      enTitle: 'Stylish Birthday Portrait & Poster Tips', hiTitle: 'स्टाइलिश बर्थडे पोर्ट्रेट और पोस्टर टिप्स',
      enIntro: 'Keep decor focused on 2 cohesive theme colors and leave clean space whenever adding names or greeting text.',
      hiIntro: 'सजावट के लिए 2 मैचिंग रंग चुनें और नाम या बधाई टेक्स्ट जोड़ने के लिए साफ़ जगह रखें।',
      ratio: '4:5 or 9:16', lighting: 'Warm party bokeh or sunlit garden glow',
      enTips: ['Put short text inside quotes or add text later in Canva.', 'Keep the subject framed in the upper two-thirds.', 'Avoid overcrowded neon balloon clutter.'],
      hiTips: ['छोटा टेक्स्ट कोटेशन मार्क में लिखें या बाद में ऐप से जोड़ें।', 'चेहरे को ऊपर दो-तिहाई हिस्से में रखें।', 'बहुत भीड़भाड़ वाले गुब्बारों से बचें।']
    },
    'baby-photo-prompt': {
      enTitle: 'Gentle Baby Photography Guide', hiTitle: 'क्यूट और नेचुरल बेबी फोटो गाइड',
      enIntro: 'Preserve exact infant age with soft morning window light, breathable cotton outfits, and simple timeless wooden props.',
      hiIntro: 'बच्चे की असली उम्र को कोमल रोशनी, कॉटन कपड़ों और सिंपल लकड़ी के प्रॉप्स के साथ सुरक्षित रखें।',
      ratio: '4:5 or 2:3', lighting: 'Bright diffused morning window light',
      enTips: ['Explicitly preserve natural infant age.', 'Choose soft neutral studio props.', 'Keep colors calm and warm.'],
      hiTips: ['असली उम्र बनाए रखने का स्पष्ट निर्देश दें।', 'सिंपल और सुरक्षित प्रॉप्स चुनें।', 'रंग हल्के और गर्म रखें।']
    },
    'baby-birthday-prompt': {
      enTitle: 'Baby Birthday & Cake-Smash Tips', hiTitle: 'बेबी बर्थडे और केक-स्मैश टिप्स',
      enIntro: 'Soft pastel balloons, gentle backdrops, and minimal milestone text keep attention squarely on the baby’s genuine smile.',
      hiIntro: 'पेस्टल गुब्बारे और साफ़ बैकग्राउंड रखने से ध्यान पूरी तरह बच्चे की मुस्कान पर रहता है।',
      ratio: '4:5 or 2:3', lighting: 'Soft even indoor daylight',
      enTips: ['Use 2–3 pastel shades.', 'Specify milestone numbers clearly.', 'Start from a bright smiling photo.'],
      hiTips: ['2–3 हल्के पेस्टल रंग चुनें।', 'उम्र संख्या साफ़ लिखें।', 'मुस्कुराती हुई साफ़ फोटो अपलोड करें।']
    },
    'children-photo-prompt': {
      enTitle: 'Creative Kids Portrait Tips', hiTitle: 'क्रिएटिव किड्स पोर्ट्रेट टिप्स',
      enIntro: 'Keep poses playful and age-accurate so fantasy swings, garden scenes, and creative backdrops still look unmistakably like your child.',
      hiIntro: 'पोज़ स्वाभाविक और उम्र के अनुसार रखें ताकि गार्डन या फैंटेसी थीम में भी बच्चा बिल्कुल असली लगे।',
      ratio: '4:5 or 2:3', lighting: 'Warm garden light or airy pastel glow',
      enTips: ['Lock the child’s natural age.', 'Pick joyful age-appropriate settings.', 'Skip harsh adult styling.'],
      hiTips: ['बच्चे की असली उम्र सुरक्षित रखें।', 'खुशनुमा और सरल थीम चुनें।', 'ज़्यादा वयस्क स्टाइल से बचें।']
    },
    'festival-photo-prompt': {
      enTitle: 'Indian Festival Portrait Tips', hiTitle: 'भारतीय त्योहार पोर्ट्रेट टिप्स',
      enIntro: 'Balance glowing diyas, rangoli, and marigold garlands with true-to-life skin tones so festive portraits feel radiant without orange casts.',
      hiIntro: 'दीये, रंगोली और गेंदे की माला के साथ प्राकृतिक स्किन टोन संतुलित रखें ताकि फोटो शानदार लगे।',
      ratio: '4:5 or 9:16', lighting: 'Warm diya glow balanced with soft dusk light',
      enTips: ['Name exact festive props.', 'Softly blur background lights.', 'Preserve natural skin warmth.'],
      hiTips: ['त्योहार की सही सजावट लिखें।', 'पीछे की लाइट्स हल्की ब्लर रखें।', 'ऑरेंज टोन से बचने के लिए नेचुरल स्किन लिखें।']
    },
    'devotional-bhkti': {
      enTitle: 'Respectful Devotional Portrait Guide', hiTitle: 'श्रद्धापूर्ण भक्ति पोर्ट्रेट गाइड',
      enIntro: 'Focus on serene sunrise light, tranquil temple environments, and dignified respectful presentation.',
      hiIntro: 'शांत सूर्योदय की किरणों, सौम्य मंदिर वातावरण और मर्यादित चित्रण पर ध्यान दें।',
      ratio: '4:5 or 9:16', lighting: 'Soft golden sunrise rays or calm lamp light',
      enTips: ['Keep expressions serene and respectful.', 'Use gentle mist instead of flashy neon.', 'Honor traditional iconography accurately.'],
      hiTips: ['शांत और विनम्र भाव चुनें।', 'चमकदार नियॉन के बजाय सौम्य रोशनी रखें।', 'धार्मिक प्रतीकों का सम्मान रखें।']
    },
    'saree-photo-prompt': {
      enTitle: 'Silk & Georgette Saree Portrait Tips', hiTitle: 'सिल्क और जॉर्जेट साड़ी पोर्ट्रेट टिप्स',
      enIntro: 'Name the exact saree weave (Banarasi, Kanjeevaram, georgette), zari border, neat pallu drape, and medium-scale jhumkas for crisp realism.',
      hiIntro: 'साड़ी का सटीक प्रकार, ज़री बॉर्डर, कंधे पर पल्लू और संतुलित झुमकों का वर्णन करें।',
      ratio: '4:5 or 2:3', lighting: 'Soft window light or courtyard golden hour',
      enTips: ['Specify blouse and pallu drape clearly.', 'Pair silks with antique gold jhumkas.', 'Refine waist pleats if needed.'],
      hiTips: ['ब्लाउज़ और पल्लू साफ़ बताएं।', 'सिल्क के साथ मीडियम गोल्ड झुमके रखें।', 'प्लीट्स सही न हों तो छोटा फ़ॉलो-अप दें।']
    }
  };

  function get(categoryName) {
    const key = slugify(categoryName);
    if (GUIDES[key]) return GUIDES[key];
    for (const [slug, val] of Object.entries(GUIDES)) {
      if (key.includes(slug.replace(/-photo-prompt|-prompt$/, ''))) return val;
    }
    return {
      enTitle: `Tips for ${categoryName || 'AI Photo'} Prompts`,
      hiTitle: `${categoryName || 'AI फोटो'} प्रॉम्प्ट के लिए उपयोगी टिप्स`,
      enIntro: 'Start with a clear, well-lit reference photo, keep facial features exact, and adjust one creative detail at a time for consistent natural outputs.',
      hiIntro: 'साफ़ और अच्छी रोशनी वाली रेफरेंस फोटो चुनें, असली चेहरे की पहचान सुरक्षित रखें और एक बार में केवल एक चीज़ बदलें।',
      ratio: '4:5 or 9:16', lighting: 'Even natural daylight or soft rim light',
      enTips: ['Use unfiltered reference images.', 'Keep lighting consistent.', 'Refine details with short follow-up prompts.'],
      hiTips: ['बिना फ़िल्टर वाली साफ़ फोटो चुनें।', 'एक ही लाइटिंग स्टाइल रखें।', 'छोटे सुधार के लिए फ़ॉलो-अप निर्देश दें।']
    };
  }

  function renderCategoryGuideBox(categoryName) {
    const g = get(categoryName);
    return `<section class="cat-guide-box" id="categoryGuideBox" aria-label="Category prompting guide">
      <div class="cat-guide-grid">
        <div class="cat-guide-col">
          <span class="cat-guide-badge">ENGLISH GUIDE</span>
          <h2>${esc(g.enTitle)}</h2>
          <p>${esc(g.enIntro)}</p>
          <p class="cat-guide-specs"><strong>Best Ratio:</strong> ${esc(g.ratio)} · <strong>Lighting:</strong> ${esc(g.lighting)}</p>
          <ul>${g.enTips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        </div>
        <div class="cat-guide-col">
          <span class="cat-guide-badge">हिन्दी गाइड</span>
          <h2>${esc(g.hiTitle)}</h2>
          <p>${esc(g.hiIntro)}</p>
          <ul>${g.hiTips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
          <a class="cat-guide-link" href="/guides">Read all 10 English &amp; Hindi AI Editing Guides →</a>
        </div>
      </div>
    </section>`;
  }

  function renderPromptInsightBox(item) {
    const g = get(item?.category || '');
    const ratio = item?.aspect_ratio || g.ratio;
    return `<section class="prompt-insight-box" id="promptInsightBox" aria-label="Prompt technique and result guide">
      <div class="cat-guide-grid">
        <div class="cat-guide-col">
          <span class="cat-guide-badge">TECHNIQUE &amp; RESULT (ENGLISH)</span>
          <h2>How to Get the Best Result from “${esc(item?.title || 'This Prompt')}”</h2>
          <p><strong>Technique behind this prompt:</strong> Built for <strong>${esc(item?.category || 'AI Photo Editing')}</strong> in <strong>${esc(ratio)}</strong> framing. ${esc(g.enIntro)}</p>
          <p><strong>Expected result:</strong> A natural, high-clarity portrait that preserves your reference face while adapting the outfit, pose, and lighting style (${esc(g.lighting)}).</p>
          <p><strong>How to customize safely:</strong> Change only one line at a time—such as outfit color, location, or expression—so facial identity remains accurate.</p>
        </div>
        <div class="cat-guide-col">
          <span class="cat-guide-badge">तरीक़ा और परिणाम (हिन्दी)</span>
          <h2>बेहतर परिणाम कैसे पाएं</h2>
          <p><strong>इस प्रॉम्प्ट के पीछे की तकनीक:</strong> यह <strong>${esc(item?.category || 'AI Photo Editing')}</strong> प्रॉम्प्ट <strong>${esc(ratio)}</strong> फ़ॉर्मेट के लिए तैयार किया गया है। ${esc(g.hiIntro)}</p>
          <p><strong>अपेक्षित परिणाम:</strong> आपकी रेफरेंस फोटो का असली चेहरा सुरक्षित रखते हुए साफ़ रोशनी और वास्तविक बनावट वाला पोर्ट्रेट तैयार होता है।</p>
          <a class="cat-guide-link" href="/guides/preserve-exact-face-identity">Face Identity &amp; Lighting Guide पढ़ें →</a>
        </div>
      </div>
    </section>`;
  }

  window.FPLCategoryGuides = { get, renderCategoryGuideBox, renderPromptInsightBox };
})();
