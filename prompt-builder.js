(() => {
  'use strict';

  const RATIO_INFO = {
    '4:5': { label: '4:5 Portrait', use: 'Instagram feed posts & saree portraits' },
    '9:16': { label: '9:16 Vertical', use: 'Instagram Reels, Shorts & Sapua videos' },
    '2:3': { label: '2:3 Classic Print', use: 'Photo frames & wedding albums' },
    '1:1': { label: '1:1 Square', use: 'Profile photos & WhatsApp DP' },
    '16:9': { label: '16:9 Landscape', use: 'YouTube thumbnails & banners' }
  };

  const SUBJECTS = {
    portrait: {
      en: 'the person in the uploaded reference photo',
      hi: 'अपलोड की गई रेफरेंस फोटो वाले व्यक्ति',
      defaultOutfit: 'tailored dark olive linen shirt over a white crew-neck tee',
      defaultSetting: 'quiet modern café beside a tall glass window with soft street bokeh'
    },
    saree: {
      en: 'the woman in the uploaded reference photo',
      hi: 'अपलोड की गई रेफरेंस फोटो वाली महिला',
      defaultOutfit: 'deep maroon Banarasi silk saree with an antique gold zari border, neatly pleated pallu, and medium gold jhumkas',
      defaultSetting: 'carved sandstone heritage courtyard arches with warm textured walls'
    },
    couple: {
      en: 'the couple from both uploaded reference photos standing close together naturally',
      hi: 'दोनों रेफरेंस फोटो वाले कपल को एक-दूसरे के पास स्वाभाविक रूप से खड़े दिखाते हुए',
      defaultOutfit: 'coordinated ivory linen kurta set for him and blush pastel georgette saree for her',
      defaultSetting: 'scenic lakeside promenade at sunset with gentle water reflections'
    },
    wedding: {
      en: 'the bride and groom from the uploaded reference photos',
      hi: 'रेफरेंस फोटो वाले दूल्हा और दुल्हन',
      defaultOutfit: 'traditional embroidered crimson bridal lehenga with balanced jewelry and ivory sherwani with subtle gold work',
      defaultSetting: 'heritage palace mandap decorated with fresh marigolds and warm fairy lights'
    },
    birthday: {
      en: 'the celebrant from the uploaded reference photo',
      hi: 'अपलोड की गई रेफरेंस फोटो वाले व्यक्ति',
      defaultOutfit: 'crisp midnight-blue smart-casual blazer over a clean white shirt',
      defaultSetting: 'tastefully styled birthday corner with matte pastel balloons, minimal cake table, and warm bokeh lights'
    },
    baby: {
      en: 'the baby in the uploaded reference photo, strictly preserving exact infant age and innocent expression',
      hi: 'रेफरेंस फोटो वाले छोटे बच्चे की असली उम्र और मासूम मुस्कान को पूरी तरह सुरक्षित रखते हुए',
      defaultOutfit: 'soft cream knit cotton romper on a cozy neutral woven blanket',
      defaultSetting: 'bright airy indoor studio with natural wooden props and gentle pastel flowers'
    },
    fashion: {
      en: 'the model from the uploaded reference photo in a confident full-body editorial stance',
      hi: 'अपलोड की गई रेफरेंस फोटो वाले व्यक्ति को फ़ुल-बॉडी एडिटोरियल पोज़ में',
      defaultOutfit: 'structured beige trench coat over monochrome charcoal streetwear with minimal sneakers',
      defaultSetting: 'clean minimalist concrete architectural plaza with clean leading lines'
    },
    travel: {
      en: 'the traveler from the uploaded reference photo',
      hi: 'अपलोड की गई रेफरेंस फोटो वाले यात्री',
      defaultOutfit: 'breathable earthy-tone utility jacket, dark trousers, and classic leather daypack',
      defaultSetting: 'scenic mountain viewpoint overlooking misty valleys and layered clouds'
    },
    product: {
      en: 'the supplied product, preserving exact label text, logo, shape, and authentic material colors',
      hi: 'दिए गए प्रोडक्ट का असली आकार, लेबल टेक्स्ट और रंग बिल्कुल सुरक्षित रखते हुए',
      defaultOutfit: 'no extra props cluttering the frame; minimal matte stone pedestal display',
      defaultSetting: 'clean luxury tabletop studio with soft natural leaf shadows and subtle reflections'
    },
    sapua: {
      en: 'the exact green snake character with yellow belly and expressive large eyes from the uploaded Sapua reference image',
      hi: 'Sapua रेफरेंस फोटो वाले हरे और पीले पेट वाले कैरेक्टर का हुबहू डिज़ाइन रखते हुए',
      defaultOutfit: 'keep identical character proportions, colors, and smooth stylized 3D texture unchanged',
      defaultSetting: 'bright green village garden path with softly blurred trees and natural daylight'
    }
  };

  const LIGHTING_HI = {
    'golden hour late-afternoon sunlight with soft warm rim light along shoulders and hair': 'सुनहरी शाम की हल्की गर्म रोशनी और कंधों पर रिम लाइट',
    'soft diffused morning window light with gentle natural shadows': 'सुबह की खिड़की से आती मुलायम प्राकृतिक रोशनी',
    'balanced studio softbox key light with clean catchlights in the eyes': 'साफ़ स्टूडियो सॉफ्टबॉक्स लाइट और आंखों में नेचुरल चमक',
    'warm festive fairy lights and glowing chandelier bokeh': 'गर्म त्योहार की फेयरी लाइट्स और झूमर की हल्की चमक',
    'dramatic sculpted side lighting with rich editorial contrast': 'नाटकीय साइड लाइटिंग और क्लासिक एडिटोरियल कंट्रास्ट',
    'cool blue-hour city twilight balanced with warm tungsten storefront glow': 'नीली शाम की शहरी रोशनी और हल्की गर्म स्ट्रीट लाइट',
    'even overcast outdoor daylight with calm true-to-life skin tones': 'बादलों वाली प्राकृतिक दिन की रोशनी और असली स्किन टोन'
  };

  const CAMERA_HI = {
    'shot on an 85mm portrait lens with creamy shallow depth of field': '85mm पोर्ट्रेट लेंस और हल्का धुंधला बैकग्राउंड बोके',
    'shot on a 50mm lens at eye level with natural perspective': '50mm लेंस से आई-लेवल स्वाभाविक फ्रेमिंग',
    'shot on a 35mm documentary lens capturing candid environmental context': '35mm डॉक्यूमेंट्री लेंस से नैचुरल माहौल',
    'shot on a 24mm wide-angle lens with expansive architectural scenery': '24mm वाइड-एंगल लेंस से विस्तृत बैकग्राउंड',
    'smooth slow camera push-in with natural motion blur and steady framing': 'स्मूद स्लो कैमरा पुश-इन और स्थिर फ़्रेमिंग',
    'gentle low-angle tracking shot moving steadily with the subject': 'सब्जेक्ट के साथ चलता स्मूद लो-एंगल ट्रैकिंग शॉट'
  };

  const MOOD_HI = {
    'a gentle, relaxed natural smile looking toward the camera': 'कैमरे की ओर हल्की, स्वाभाविक मुस्कान',
    'a poised, confident editorial expression with relaxed shoulders': 'आत्मविश्वास भरा शांत एडिटोरियल भाव',
    'a candid joyful laugh caught naturally mid-moment': 'स्वाभाविक खुलकर हंसते हुए कैंडिड पल',
    'a serene, timeless gaze looking slightly off-camera': 'कैमरे से थोड़ा हटकर देखते हुए शांत भाव',
    'lively expressive reactions with playful natural movement': 'मज़ेदार, जीवंत भाव और प्राकृतिक हलचल'
  };

  const RANDOM_PRESETS = [
    { type: 'photo', subject: 'saree', ratio: '4:5', lighting: 'golden hour late-afternoon sunlight with soft warm rim light along shoulders and hair', camera: 'shot on an 85mm portrait lens with creamy shallow depth of field', mood: 'a gentle, relaxed natural smile looking toward the camera' },
    { type: 'photo', subject: 'couple', ratio: '4:5', lighting: 'even overcast outdoor daylight with calm true-to-life skin tones', camera: 'shot on a 50mm lens at eye level with natural perspective', mood: 'a candid joyful laugh caught naturally mid-moment' },
    { type: 'photo', subject: 'portrait', ratio: '2:3', lighting: 'soft diffused morning window light with gentle natural shadows', camera: 'shot on an 85mm portrait lens with creamy shallow depth of field', mood: 'a serene, timeless gaze looking slightly off-camera' },
    { type: 'photo', subject: 'fashion', ratio: '9:16', lighting: 'cool blue-hour city twilight balanced with warm tungsten storefront glow', camera: 'shot on a 35mm documentary lens capturing candid environmental context', mood: 'a poised, confident editorial expression with relaxed shoulders' },
    { type: 'video', subject: 'sapua', ratio: '9:16', duration: '10 seconds', lighting: 'even overcast outdoor daylight with calm true-to-life skin tones', camera: 'smooth slow camera push-in with natural motion blur and steady framing', mood: 'lively expressive reactions with playful natural movement' },
    { type: 'photo', subject: 'birthday', ratio: '4:5', lighting: 'warm festive fairy lights and glowing chandelier bokeh', camera: 'shot on a 50mm lens at eye level with natural perspective', mood: 'a candid joyful laugh caught naturally mid-moment' }
  ];

  const $ = id => document.getElementById(id);
  const state = { type: 'photo', lang: 'en', ratio: '4:5' };

  function syncOutfitAndSetting() {
    const sub = SUBJECTS[($('pbSubject').value)] || SUBJECTS.portrait;
    if (!$('pbOutfit').dataset.userEdited) $('pbOutfit').value = sub.defaultOutfit;
    if (!$('pbSetting').dataset.userEdited) $('pbSetting').value = sub.defaultSetting;
  }

  function buildPrompt() {
    const subKey = $('pbSubject').value || 'portrait';
    const sub = SUBJECTS[subKey] || SUBJECTS.portrait;
    const isVideo = state.type === 'video';
    const ratio = state.ratio;
    const duration = $('pbDuration').value || '8 seconds';
    const outfit = ($('pbOutfit').value || sub.defaultOutfit).trim();
    const setting = ($('pbSetting').value || sub.defaultSetting).trim();
    const lighting = $('pbLighting').value;
    const camera = $('pbCamera').value;
    const mood = $('pbMood').value;
    const identityLock = $('pbIdentity').checked;
    const naturalSkin = $('pbNatural').checked;
    const extraNote = ($('pbExtra').value || '').trim();

    const formatLineEn = isVideo
      ? `Create a ${duration} vertical/cinematic ${ratio} realistic AI video clip featuring ${sub.en}.`
      : `Create a photorealistic ${ratio} portrait photograph featuring ${sub.en}.`;
    const identityLineEn = identityLock
      ? (subKey === 'product'
        ? 'Do not alter any branding, text spelling, proportions, or product packaging details.'
        : 'Strictly preserve the exact facial features, eyes, hairline, age, and natural skin tone from the reference photo without beautifying or swapping identity.')
      : '';
    const detailLineEn = subKey === 'product'
      ? `Presentation: ${outfit}.`
      : `Outfit & styling: ${outfit}. Pose & expression: ${mood}.`;
    const envLineEn = `Setting: ${setting}. Lighting: ${lighting}. Camera: ${camera}.`;
    const realismLineEn = naturalSkin
      ? (subKey === 'product'
        ? 'Render crisp surface textures, physically believable reflections, and realistic studio shadows. No extra text or watermarks.'
        : 'Maintain authentic skin pores, stray hairs, realistic fabric folds, and true-to-life color grading. Avoid waxy CGI skin, extra logos, or watermarks.')
      : '';
    const extraEn = extraNote ? `Additional details: ${extraNote}.` : '';

    const enPrompt = [formatLineEn, identityLineEn, detailLineEn, envLineEn, realismLineEn, extraEn].filter(Boolean).join(' ');

    const hiParts = [
      isVideo
        ? `${sub.hi} के साथ ${duration} का ${ratio} फ़ॉर्मेट में रियलिस्टिक AI वीडियो बनाएं।`
        : `${sub.hi} का ${ratio} फ़ॉर्मेट में फोटो-रियलिस्टिक पोर्ट्रेट बनाएं।`,
      identityLock
        ? (subKey === 'product'
          ? 'प्रोडक्ट का लेबल टेक्स्ट, लोगो और असली रंग बिल्कुल न बदलें।'
          : 'रेफरेंस फोटो वाला असली चेहरा, आंखें, उम्र और प्राकृतिक स्किन टोन पूरी तरह सुरक्षित रखें।')
        : '',
      `कपड़े/स्टाइल: ${outfit}। भाव और पोज़: ${MOOD_HI[mood] || mood}।`,
      `लोकेशन: ${setting}। रोशनी: ${LIGHTING_HI[lighting] || lighting}। कैमरा: ${CAMERA_HI[camera] || camera}।`,
      naturalSkin ? 'नेचुरल स्किन टेक्सचर, कपड़ों की वास्तविक सिलवटें और संतुलित रंग रखें; बिना किसी वॉटरमार्क या अतिरिक्त टेक्स्ट के।' : '',
      extraNote ? `अतिरिक्त विवरण: ${extraNote}।` : ''
    ].filter(Boolean);
    const hiPrompt = hiParts.join(' ');

    const finalOutput = state.lang === 'en' ? enPrompt : state.lang === 'hi' ? hiPrompt : `ENGLISH:\n${enPrompt}\n\nहिन्दी:\n${hiPrompt}`;
    $('pbOutput').value = finalOutput;

    const words = finalOutput.trim().split(/\s+/).filter(Boolean).length;
    $('pbWordCount').textContent = `${words} words · ${finalOutput.length} chars`;
    const rInfo = RATIO_INFO[ratio] || RATIO_INFO['4:5'];
    $('pbRatioBadge').textContent = `${rInfo.label} · ${rInfo.use}`;
    $('pbDurationWrap').hidden = !isVideo;

    $('pbAnatomyList').innerHTML = [
      `<li><strong>1. Format:</strong> ${isVideo ? `${duration} video` : 'Photo'} in <code>${ratio}</code> aspect ratio</li>`,
      `<li><strong>2. Identity Lock:</strong> ${identityLock ? 'Enabled (preserves exact reference identity)' : 'Disabled'}</li>`,
      `<li><strong>3. Styling &amp; Mood:</strong> ${mood}</li>`,
      `<li><strong>4. Outfit / Texture:</strong> ${outfit.slice(0, 72)}${outfit.length > 72 ? '…' : ''}</li>`,
      `<li><strong>5. Environment &amp; Light:</strong> ${LIGHTING_HI[lighting] ? lighting.split(' with ')[0] : lighting}</li>`,
      `<li><strong>6. Realism Guard:</strong> ${naturalSkin ? 'Natural texture, no CGI buzzwords' : 'Custom style'}</li>`
    ].join('');
  }

  document.querySelectorAll('[data-pb-type]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.type = btn.dataset.pbType;
      document.querySelectorAll('[data-pb-type]').forEach(b => b.classList.toggle('active', b === btn));
      if (state.type === 'video' && state.ratio === '4:5') {
        state.ratio = '9:16';
        document.querySelectorAll('[data-pb-ratio]').forEach(b => b.classList.toggle('active', b.dataset.pbRatio === state.ratio));
      }
      buildPrompt();
    });
  });

  document.querySelectorAll('[data-pb-ratio]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.ratio = btn.dataset.pbRatio;
      document.querySelectorAll('[data-pb-ratio]').forEach(b => b.classList.toggle('active', b === btn));
      buildPrompt();
    });
  });

  document.querySelectorAll('[data-pb-lang]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.lang = btn.dataset.pbLang;
      document.querySelectorAll('[data-pb-lang]').forEach(b => b.classList.toggle('active', b === btn));
      buildPrompt();
    });
  });

  $('pbSubject').addEventListener('change', () => {
    delete $('pbOutfit').dataset.userEdited;
    delete $('pbSetting').dataset.userEdited;
    syncOutfitAndSetting();
    buildPrompt();
  });

  ['pbOutfit', 'pbSetting'].forEach(id => {
    $(id).addEventListener('input', () => {
      $(id).dataset.userEdited = 'true';
      buildPrompt();
    });
  });

  ['pbLighting', 'pbCamera', 'pbMood', 'pbDuration', 'pbIdentity', 'pbNatural', 'pbExtra'].forEach(id => {
    $(id).addEventListener('input', buildPrompt);
    $(id).addEventListener('change', buildPrompt);
  });

  $('pbCopyBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('pbOutput').value);
      $('pbStatus').textContent = 'Prompt copied! Paste it into Gemini, ChatGPT, or Google Flow.';
    } catch (_) {
      $('pbOutput').select();
      $('pbStatus').textContent = 'Select and copy the prompt above (Ctrl+C / Cmd+C).';
    }
    setTimeout(() => { $('pbStatus').textContent = ''; }, 3500);
  });

  $('pbRandomBtn').addEventListener('click', () => {
    const preset = RANDOM_PRESETS[Math.floor(Math.random() * RANDOM_PRESETS.length)];
    state.type = preset.type;
    state.ratio = preset.ratio;
    $('pbSubject').value = preset.subject;
    delete $('pbOutfit').dataset.userEdited;
    delete $('pbSetting').dataset.userEdited;
    syncOutfitAndSetting();
    $('pbLighting').value = preset.lighting;
    $('pbCamera').value = preset.camera;
    $('pbMood').value = preset.mood;
    if (preset.duration) $('pbDuration').value = preset.duration;
    document.querySelectorAll('[data-pb-type]').forEach(b => b.classList.toggle('active', b.dataset.pbType === state.type));
    document.querySelectorAll('[data-pb-ratio]').forEach(b => b.classList.toggle('active', b.dataset.pbRatio === state.ratio));
    $('pbStatus').textContent = 'Loaded a fresh creative combination!';
    buildPrompt();
  });

  $('pbResetBtn').addEventListener('click', () => {
    state.type = 'photo';
    state.ratio = '4:5';
    state.lang = 'en';
    $('pbSubject').value = 'portrait';
    delete $('pbOutfit').dataset.userEdited;
    delete $('pbSetting').dataset.userEdited;
    $('pbExtra').value = '';
    $('pbIdentity').checked = true;
    $('pbNatural').checked = true;
    syncOutfitAndSetting();
    document.querySelectorAll('[data-pb-type]').forEach(b => b.classList.toggle('active', b.dataset.pbType === state.type));
    document.querySelectorAll('[data-pb-ratio]').forEach(b => b.classList.toggle('active', b.dataset.pbRatio === state.ratio));
    document.querySelectorAll('[data-pb-lang]').forEach(b => b.classList.toggle('active', b.dataset.pbLang === state.lang));
    $('pbStatus').textContent = '';
    buildPrompt();
  });

  const year = document.getElementById('detailYear');
  if (year) year.textContent = new Date().getFullYear();

  syncOutfitAndSetting();
  buildPrompt();
})();
