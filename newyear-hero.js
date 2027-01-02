/* ==========================================================================
   AI Artist Craft — 24-Theme Choreographed Festival Engine (Blue Hero ONLY)
   - ZERO images — 100% luminous pure HTML5 Canvas vector line-art & CSS.
   - Keeps EXACT normal blue hero height/padding (pill pinned at top edge!).
   - Leaves top white header (.home-topbar) and all other pages untouched.
   - Choreographed multi-stage transformations (pure vector line-art):
       * Maha Shivratri  -> Trishul/Damru -> Shivling (kalash drip) -> Nandi
       * Holi            -> True opaque matte gulal powder bursts & pigment specks
       * Ram Navami      -> Bow pulls -> Arrow shoots UP -> Ram Bhagavan line-art
       * Hanuman Jayanti -> Golden Gada -> vanishes -> Flying Hanuman line-art
       * Navratri        -> Dandiya sticks clack & vanish -> Maa Navdurga line-art
       * Janmashtami     -> Bansuri + Mor Pankh -> vanishes -> Bal Krishna line-art
       * Raksha Bandhan  -> Rich braided pearl-dori Rakhi + ruby lotus medallion
       * 14 Jan Uttarayan-> Flying kites + tails + strings + sun + firkis
       * 26 Jan / 15 Aug -> Tiranga dhwaj wash + spinning Ashoka Chakra
       * New Year        -> 3D crystal prism + fireworks + foil confetti ONLY here
   - 3 distinct design styles (styleVariant: 1 | 2 | 3) for every theme.
   ========================================================================== */
(() => {
  'use strict';

  const CACHE_KEY = 'aac-celebration-theme-v1';

  const THEMES = {
    off: {
      id: 'off', name: 'Normal (Off)', icon: '◌',
      desc: 'Clean original blue header with no celebration animation.',
      badgeEn: '', badgeHi: '', japDefault: '',
      swatch: 'linear-gradient(135deg,#3c5bd4,#6146c4,#9b3794)'
    },
    uttarayan: {
      id: 'uttarayan', name: '14 Jan · Uttarayan Kites', icon: '🪁',
      desc: 'Flying colorful kites with swaying tails, strings, sunbeams & firkis.',
      badgeEn: 'Happy Uttarayan · 14 Jan', badgeHi: 'मकर संक्रांति एवं उत्तरायण की शुभकामनाएँ',
      japDefault: '',
      swatch: 'linear-gradient(135deg,#ff9f43,#feca57,#1dd1a1)',
      palette: [[255,159,67],[254,202,87],[255,107,107],[72,219,251],[29,209,161],[255,255,255]],
      bulbs: [[255,214,102],[255,146,72],[118,238,196],[255,250,220]],
      beams: ['rgba(255,218,118,.28)','rgba(255,168,88,.20)','rgba(110,235,210,.16)'],
      ghosts: ['rgba(255,224,132,.24)','rgba(112,234,214,.22)'],
      badgeBorder: 'rgba(255,214,102,.88)',
      badgeBg: 'linear-gradient(118deg,rgba(255,159,67,.34),rgba(255,255,255,.20),rgba(29,209,161,.28))',
      spark: '#ffd86b', mode: 'kites', extraKind: 'kite', fireworks: false, topDecor: 'none'
    },
    republic: {
      id: 'republic', name: '26 Jan · Republic Day', icon: '🇮🇳',
      desc: 'Satin Tiranga dhwaj + spinning Ashoka Chakra → Mahatma Gandhi (Bapu) profile.',
      badgeEn: 'Happy Republic Day · 26 Jan', badgeHi: 'गणतंत्र दिवस की हार्दिक शुभकामनाएँ',
      japDefault: 'जय हिन्द, वन्दे मातरम्',
      swatch: 'linear-gradient(180deg,#ff7e14 0%,#ffffff 50%,#0f9d3a 100%)',
      palette: [[255,126,20],[255,255,255],[15,157,58],[10,43,143]],
      bulbs: [[255,153,51],[255,255,255],[24,190,64]],
      beams: ['rgba(255,146,38,.18)','rgba(255,255,255,.16)','rgba(15,157,58,.18)'],
      ghosts: ['rgba(255,164,68,.28)','rgba(46,204,102,.26)'],
      badgeBorder: 'rgba(10,43,143,.72)',
      badgeBg: 'linear-gradient(90deg,rgba(255,126,20,.90) 0%,rgba(10,43,143,.78) 50%,rgba(15,157,58,.90) 100%)',
      spark: '#fff4c8', mode: 'tiranga', isFlag: true, extraKind: 'ember', fireworks: false, topDecor: 'none',
      japColor: [10,43,143]
    },
    independence: {
      id: 'independence', name: '15 Aug · Independence Day', icon: '🇮🇳',
      desc: 'Satin Tiranga dhwaj + spinning Ashoka Chakra → Mahatma Gandhi (Bapu) profile.',
      badgeEn: 'Happy Independence Day · 15 August', badgeHi: 'स्वतंत्रता दिवस की हार्दिक शुभकामनाएँ',
      japDefault: 'जय हिन्द, वन्दे मातरम्',
      swatch: 'linear-gradient(180deg,#ff7e14 0%,#ffffff 50%,#0f9d3a 100%)',
      palette: [[255,126,20],[255,255,255],[15,157,58],[10,43,143]],
      bulbs: [[255,153,51],[255,255,255],[24,190,64]],
      beams: ['rgba(255,146,38,.18)','rgba(255,255,255,.16)','rgba(15,157,58,.18)'],
      ghosts: ['rgba(255,164,68,.30)','rgba(46,204,102,.28)'],
      badgeBorder: 'rgba(10,43,143,.72)',
      badgeBg: 'linear-gradient(90deg,rgba(255,126,20,.90) 0%,rgba(10,43,143,.78) 50%,rgba(15,157,58,.90) 100%)',
      spark: '#fff4c8', mode: 'tiranga', isFlag: true, extraKind: 'ember', fireworks: false, topDecor: 'none',
      japColor: [10,43,143]
    },
    mahashivratri: {
      id: 'mahashivratri', name: 'Maha Shivratri', icon: '🔱',
      desc: 'Morphs behind text: Trishul → Shivling (kalash drip) → Nandi + drifting mist.',
      badgeEn: 'Har Har Mahadev · Maha Shivratri', badgeHi: 'महाशिवरात्रि की हार्दिक शुभकामनाएँ',
      japDefault: 'हर हर महादेव, ॐ नमः शिवाय',
      swatch: 'linear-gradient(135deg,#38bdf8,#a5b4fc,#ffffff)',
      palette: [[186,230,255],[255,255,255],[165,180,252],[103,232,249],[224,242,254]],
      bulbs: [[186,230,255],[255,255,255],[165,180,252]],
      beams: ['rgba(162,226,255,.22)','rgba(255,255,255,.16)','rgba(165,180,252,.18)'],
      ghosts: ['rgba(186,232,255,.24)','rgba(196,204,255,.22)'],
      badgeBorder: 'rgba(186,230,255,.88)',
      badgeBg: 'linear-gradient(118deg,rgba(56,189,248,.34),rgba(255,255,255,.16),rgba(129,140,248,.32))',
      spark: '#bae6fd', mode: 'shiva', extraKind: 'mist', fireworks: false, topDecor: 'none',
      japColor: [214,244,255]
    },
    holi: {
      id: 'holi', name: 'Holi Colors', icon: '🎨',
      desc: 'Real matte flying gulal powder bursts & pigment specks across header.',
      badgeEn: 'Happy Holi', badgeHi: 'होली की हार्दिक शुभकामनाएँ',
      japDefault: '',
      swatch: 'linear-gradient(135deg,#db126b,#facc15,#0284c7)',
      palette: [[219,18,107],[250,204,21],[22,163,74],[6,182,212],[234,88,12],[147,51,234]],
      bulbs: [[236,72,153],[250,204,21],[14,165,233],[34,197,94]],
      beams: ['rgba(219,18,107,.16)','rgba(250,204,21,.14)','rgba(6,182,212,.14)'],
      ghosts: ['rgba(255,126,196,.22)','rgba(104,238,255,.22)'],
      badgeBorder: 'rgba(255,255,255,.88)',
      badgeBg: 'linear-gradient(118deg,rgba(219,18,107,.78),rgba(245,158,11,.74),rgba(2,132,199,.78))',
      spark: '#fde047', mode: 'holi', extraKind: 'gulal', fireworks: false, topDecor: 'none'
    },
    ramnavami: {
      id: 'ramnavami', name: 'Ram Navami', icon: '🏹',
      desc: 'Bhagva flags + Bow pulls & shoots arrow UP → Lord Ram glowing line-art!',
      badgeEn: 'Jai Shri Ram · Happy Ram Navami', badgeHi: 'राम नवमी की हार्दिक शुभकामनाएँ',
      japDefault: 'जय श्री राम, श्री राम, जय सिया राम',
      swatch: 'linear-gradient(135deg,#ff6a00,#ffb703,#ffe599)',
      palette: [[255,134,20],[255,196,52],[255,232,140],[255,96,24],[255,255,255]],
      bulbs: [[255,196,52],[255,120,24],[255,236,160]],
      beams: ['rgba(255,192,54,.28)','rgba(255,122,24,.22)','rgba(255,238,164,.18)'],
      ghosts: ['rgba(255,204,78,.28)','rgba(255,142,48,.24)'],
      badgeBorder: 'rgba(255,214,108,.92)',
      badgeBg: 'linear-gradient(118deg,rgba(255,108,14,.58),rgba(255,192,42,.40),rgba(255,108,14,.52))',
      spark: '#ffe07a', mode: 'bow', extraKind: 'ember', fireworks: false, topDecor: 'bhagva',
      japColor: [255,218,112]
    },
    hanumanjayanti: {
      id: 'hanumanjayanti', name: 'Hanuman Jayanti', icon: '🚩',
      desc: 'Bhagva flags + Golden Gada fades into flying Lord Hanuman line-art + राम राम!',
      badgeEn: 'Happy Hanuman Jayanti', badgeHi: 'हनुमान जयंती की हार्दिक शुभकामनाएँ',
      japDefault: 'राम राम, राम, जय बजरंगबली',
      swatch: 'linear-gradient(135deg,#ea580c,#f97316,#facc15)',
      palette: [[255,118,22],[255,172,42],[255,224,96],[255,82,24],[255,248,214]],
      bulbs: [[255,142,30],[255,216,76],[255,96,30]],
      beams: ['rgba(255,136,28,.30)','rgba(255,208,72,.24)','rgba(255,96,30,.20)'],
      ghosts: ['rgba(255,148,38,.30)','rgba(255,216,84,.24)'],
      badgeBorder: 'rgba(255,208,96,.92)',
      badgeBg: 'linear-gradient(118deg,rgba(234,88,12,.60),rgba(255,176,32,.40),rgba(220,68,14,.54))',
      spark: '#ffd86b', mode: 'gada', extraKind: 'ember', fireworks: false, topDecor: 'bhagva',
      japColor: [255,206,96]
    },
    navratri: {
      id: 'navratri', name: 'Navratri / Garba', icon: '💃',
      desc: 'Dandiya sticks clack with sparks & vanish → Maa Navdurga glowing line-art!',
      badgeEn: 'Happy Navratri', badgeHi: 'नवरात्रि की हार्दिक शुभकामनाएँ',
      japDefault: 'જય માતાજી, जय माता दी',
      swatch: 'linear-gradient(135deg,#ff527b,#ffb703,#2ec4b6)',
      palette: [[255,183,3],[255,82,123],[46,196,182],[255,232,160],[255,140,224],[255,255,255]],
      bulbs: [[255,196,52],[255,98,142],[76,228,208],[255,244,196]],
      beams: ['rgba(255,186,44,.24)','rgba(255,96,148,.22)','rgba(64,220,204,.18)'],
      ghosts: ['rgba(255,204,88,.24)','rgba(82,228,208,.22)'],
      badgeBorder: 'rgba(255,198,84,.88)',
      badgeBg: 'linear-gradient(118deg,rgba(255,82,123,.44),rgba(255,183,3,.34),rgba(46,196,182,.30))',
      spark: '#ffd166', mode: 'garba', extraKind: 'ember', fireworks: false, topDecor: 'lights',
      japColor: [255,212,118]
    },
    janmashtami: {
      id: 'janmashtami', name: 'Janmashtami', icon: '🦚',
      desc: 'Glowing Bansuri + Mor Pankh vanishes → cute Bal Krishna line-art!',
      badgeEn: 'Happy Janmashtami', badgeHi: 'जन्माष्टमी की हार्दिक शुभकामनाएँ',
      japDefault: 'राधे राधे, जय श्री कृष्णा',
      swatch: 'linear-gradient(135deg,#00b4d8,#10b981,#ffd166)',
      palette: [[16,185,129],[0,196,214],[255,214,92],[255,248,214],[110,231,210]],
      bulbs: [[255,216,96],[44,218,162],[72,216,255]],
      beams: ['rgba(255,220,108,.22)','rgba(34,211,168,.22)','rgba(72,202,255,.20)'],
      ghosts: ['rgba(255,222,118,.22)','rgba(54,224,182,.22)'],
      badgeBorder: 'rgba(255,218,108,.86)',
      badgeBg: 'linear-gradient(118deg,rgba(16,185,129,.36),rgba(0,180,216,.28),rgba(255,209,102,.30))',
      spark: '#ffd86b', mode: 'flute', extraKind: 'ember', fireworks: false, topDecor: 'none',
      japColor: [186,248,236]
    },
    rakhi: {
      id: 'rakhi', name: 'Raksha Bandhan', icon: '🧵',
      desc: 'Braided silk dori threads with pearl motis & ornate ruby-gold Rakhi wheel!',
      badgeEn: 'Happy Raksha Bandhan', badgeHi: 'रक्षाबंधन की हार्दिक शुभकामनाएँ',
      japDefault: 'रक्षाबंधन, Happy Rakhi',
      swatch: 'linear-gradient(135deg,#e11d48,#f59e0b,#fda4af)',
      palette: [[251,113,133],[255,208,102],[255,248,240],[225,29,72],[249,168,212]],
      bulbs: [[255,208,112],[251,118,148],[255,244,230]],
      beams: ['rgba(251,132,162,.24)','rgba(255,214,124,.24)','rgba(255,232,240,.18)'],
      ghosts: ['rgba(255,156,186,.24)','rgba(255,220,132,.22)'],
      badgeBorder: 'rgba(255,214,156,.92)',
      badgeBg: 'linear-gradient(118deg,rgba(225,29,72,.54),rgba(245,158,11,.44),rgba(244,114,182,.44))',
      spark: '#fde68a', mode: 'rakhi', extraKind: 'ember', fireworks: false, topDecor: 'none',
      japColor: [255,224,186]
    },
    newyear: {
      id: 'newyear', name: 'Happy New Year', icon: '✨',
      desc: '3D crystal prism, rocket fireworks, fairy lights & foil confetti.',
      badgeEn: 'Happy New Year 2027', badgeHi: 'नव वर्ष 2027 की शुभकामनाएँ',
      japDefault: '',
      swatch: 'linear-gradient(135deg,#ffd166,#7ee8ff,#ff80d4)',
      palette: [[255,226,128],[255,198,72],[110,234,255],[255,128,212],[255,255,255],[194,152,255]],
      bulbs: [[255,226,130],[118,234,255],[255,138,216],[255,250,230]],
      beams: ['rgba(255,232,148,.24)','rgba(116,232,255,.22)','rgba(255,134,216,.20)'],
      ghosts: ['rgba(255,232,168,.24)','rgba(132,232,255,.22)'],
      badgeBorder: 'rgba(255,228,138,.85)',
      badgeBg: 'linear-gradient(118deg,rgba(255,200,74,.28),rgba(255,255,255,.20),rgba(255,114,206,.28))',
      spark: '#ffe385', mode: 'prism', extraKind: 'confetti', fireworks: true, topDecor: 'lights'
    },
    diwali: {
      id: 'diwali', name: 'Diwali Lights', icon: '🪔',
      desc: 'Glowing Rangoli behind text, bottom row of diyas, lanterns & fireworks.',
      badgeEn: 'Happy Diwali', badgeHi: 'दीपावली की हार्दिक शुभकामनाएँ',
      japDefault: 'शुभ दीपावली, Happy Diwali',
      swatch: 'linear-gradient(135deg,#ff9f1a,#ffd32a,#ff3f8e)',
      palette: [[255,196,61],[255,145,25],[255,232,140],[255,96,170],[255,250,228]],
      bulbs: [[255,214,88],[255,148,28],[255,112,172],[255,244,196]],
      beams: ['rgba(255,214,96,.26)','rgba(255,148,42,.22)','rgba(255,118,184,.18)'],
      ghosts: ['rgba(255,216,108,.24)','rgba(255,162,72,.22)'],
      badgeBorder: 'rgba(255,208,92,.90)',
      badgeBg: 'linear-gradient(118deg,rgba(255,152,20,.38),rgba(255,216,90,.28),rgba(255,78,148,.34))',
      spark: '#ffd166', mode: 'rangoli', extraKind: 'lantern', fireworks: true, topDecor: 'lights',
      bottomDiyas: true, japColor: [255,224,126]
    },
    gujaratinewyear: {
      id: 'gujaratinewyear', name: 'Bestu Varas (Gujarati)', icon: '🪷',
      desc: 'Lotus mandala behind text, bottom diyas, fading સાલ મુબારક & fireworks.',
      badgeEn: 'Saal Mubarak · Bestu Varas', badgeHi: 'नूतन वर्ष अभिनंदन — साल मुबारक',
      japDefault: 'સાલ મુબારક, નૂતન વર્ષાભિનંદન, Saal Mubarak',
      swatch: 'linear-gradient(135deg,#f59e0b,#ec4899,#fde047)',
      palette: [[255,206,72],[255,118,186],[255,156,42],[255,244,196],[255,255,255]],
      bulbs: [[255,216,84],[255,112,174],[255,244,196]],
      beams: ['rgba(255,218,88,.26)','rgba(255,122,188,.22)','rgba(255,168,62,.20)'],
      ghosts: ['rgba(255,222,108,.26)','rgba(255,142,196,.22)'],
      badgeBorder: 'rgba(255,224,116,.92)',
      badgeBg: 'linear-gradient(118deg,rgba(245,158,11,.46),rgba(236,72,153,.34),rgba(250,204,21,.38))',
      spark: '#ffe27c', mode: 'lotus', extraKind: 'lantern', fireworks: true, topDecor: 'lights',
      bottomDiyas: true, japColor: [255,224,122]
    },
    ganesh: {
      id: 'ganesh', name: 'Ganesh Chaturthi', icon: '🌺',
      desc: 'Glowing golden lotus behind text, diyas & गणपति बप्पा मोरया jap.',
      badgeEn: 'Ganpati Bappa Morya', badgeHi: 'गणेश चतुर्थी की हार्दिक शुभकामनाएँ',
      japDefault: 'गणपति बप्पा मोरया, मंगल मूर्ति मोरया',
      swatch: 'linear-gradient(135deg,#f43f5e,#f59e0b,#fde047)',
      palette: [[255,164,46],[248,92,118],[255,218,92],[255,244,196],[255,146,192]],
      bulbs: [[255,200,66],[248,98,124],[255,244,196]],
      beams: ['rgba(255,186,58,.26)','rgba(244,82,112,.22)','rgba(255,234,152,.18)'],
      ghosts: ['rgba(255,200,88,.26)','rgba(248,116,140,.22)'],
      badgeBorder: 'rgba(255,214,102,.90)',
      badgeBg: 'linear-gradient(118deg,rgba(244,63,94,.42),rgba(245,158,11,.36),rgba(250,204,21,.28))',
      spark: '#fde047', mode: 'lotus', extraKind: 'lantern', fireworks: false, topDecor: 'bhagva',
      bottomDiyas: true, japColor: [255,222,126]
    },
    dussehra: {
      id: 'dussehra', name: 'Dussehra', icon: '✨',
      desc: 'Bhagva flags + Bow shoots arrow UP → Ram Bhagavan + Victory fireworks.',
      badgeEn: 'Happy Dussehra', badgeHi: 'दशहरा (विजयादशमी) की शुभकामनाएँ',
      japDefault: 'जय श्री राम, विजयादशमी',
      swatch: 'linear-gradient(135deg,#f97316,#eab308,#ef4444)',
      palette: [[255,196,52],[255,126,34],[244,78,62],[255,244,196],[255,255,255]],
      bulbs: [[255,208,68],[255,122,38],[255,82,72]],
      beams: ['rgba(255,208,62,.28)','rgba(255,122,36,.22)','rgba(255,96,76,.18)'],
      ghosts: ['rgba(255,216,84,.28)','rgba(255,134,54,.22)'],
      badgeBorder: 'rgba(255,214,98,.90)',
      badgeBg: 'linear-gradient(118deg,rgba(249,115,22,.50),rgba(234,179,8,.36),rgba(220,38,38,.38))',
      spark: '#fde047', mode: 'bow', extraKind: 'ember', fireworks: true, topDecor: 'bhagva',
      japColor: [255,220,108]
    },
    rathyatra: {
      id: 'rathyatra', name: 'Jagannath Rath Yatra', icon: '🛞',
      desc: 'Spinning temple Chariot Wheel behind text, crimson-saffron flags & jap.',
      badgeEn: 'Jai Jagannath · Rath Yatra', badgeHi: 'रथ यात्रा की हार्दिक शुभकामनाएँ',
      japDefault: 'जय जगन्नाथ, हरिबोल',
      swatch: 'linear-gradient(135deg,#dc2626,#f59e0b,#fde047)',
      palette: [[255,192,58],[249,115,22],[239,68,68],[255,240,186],[255,255,255]],
      bulbs: [[255,204,64],[249,115,22],[239,68,68]],
      beams: ['rgba(255,192,58,.28)','rgba(249,115,22,.22)','rgba(239,68,68,.20)'],
      ghosts: ['rgba(255,204,78,.28)','rgba(248,124,42,.22)'],
      badgeBorder: 'rgba(255,214,104,.92)',
      badgeBg: 'linear-gradient(118deg,rgba(220,38,38,.48),rgba(245,158,11,.42),rgba(250,204,21,.28))',
      spark: '#fde047', mode: 'wheel', extraKind: 'ember', fireworks: false, topDecor: 'bhagva',
      japColor: [255,218,116]
    },
    sharadpurnima: {
      id: 'sharadpurnima', name: 'Sharad Purnima', icon: '🌕',
      desc: 'Glowing full moon behind text, drifting night clouds & calm starlight.',
      badgeEn: 'Happy Sharad Purnima', badgeHi: 'शरद पूर्णिमा की हार्दिक शुभकामनाएँ',
      japDefault: '',
      swatch: 'linear-gradient(135deg,#cbd5e1,#fef08a,#93c5fd)',
      palette: [[254,249,195],[224,242,254],[255,255,255],[191,219,254]],
      bulbs: [[254,240,138],[224,242,254],[255,255,255]],
      beams: ['rgba(254,249,195,.24)','rgba(191,219,254,.20)','rgba(255,255,255,.16)'],
      ghosts: ['rgba(254,249,195,.24)','rgba(191,219,254,.20)'],
      badgeBorder: 'rgba(254,249,195,.88)',
      badgeBg: 'linear-gradient(118deg,rgba(147,197,253,.32),rgba(255,255,255,.22),rgba(254,240,138,.28))',
      spark: '#fef08a', mode: 'fullmoon', extraKind: 'cloud', fireworks: false, topDecor: 'none'
    },
    vasantpanchami: {
      id: 'vasantpanchami', name: 'Vasant Panchami', icon: '🌼',
      desc: 'Golden Surya sunburst behind text + floating 5-petal marigold blooms.',
      badgeEn: 'Happy Vasant Panchami', badgeHi: 'वसंत पंचमी की हार्दिक शुभकामनाएँ',
      japDefault: '',
      swatch: 'linear-gradient(135deg,#fde047,#f59e0b,#fffbeb)',
      palette: [[253,224,71],[251,191,36],[255,251,235],[255,196,68]],
      bulbs: [[253,224,71],[251,191,36],[255,251,235]],
      beams: ['rgba(253,224,71,.30)','rgba(251,191,36,.22)','rgba(255,251,235,.18)'],
      ghosts: ['rgba(253,224,71,.28)','rgba(251,191,36,.22)'],
      badgeBorder: 'rgba(254,240,138,.92)',
      badgeBg: 'linear-gradient(118deg,rgba(234,179,8,.42),rgba(253,224,71,.34),rgba(245,158,11,.36))',
      spark: '#fef08a', mode: 'sunburst', extraKind: 'flower', fireworks: false, topDecor: 'none'
    },
    eid: {
      id: 'eid', name: 'Eid Mubarak', icon: '🌙',
      desc: 'Crescent moon & 8-point star behind text + hanging lantern glow.',
      badgeEn: 'Eid Mubarak', badgeHi: 'ईद मुबारक',
      japDefault: 'ईद मुबारक, Eid Mubarak',
      swatch: 'linear-gradient(135deg,#ffd166,#7ee8fa,#9f7aea)',
      palette: [[255,228,142],[255,248,214],[142,232,255],[255,255,255],[204,186,255]],
      bulbs: [[255,226,138],[255,252,232],[148,228,255]],
      beams: ['rgba(255,232,150,.22)','rgba(148,228,255,.18)','rgba(206,184,255,.16)'],
      ghosts: ['rgba(255,232,156,.22)','rgba(162,228,255,.20)'],
      badgeBorder: 'rgba(255,230,148,.86)',
      badgeBg: 'linear-gradient(118deg,rgba(255,214,98,.26),rgba(255,255,255,.18),rgba(116,216,255,.24))',
      spark: '#ffe492', mode: 'moon', extraKind: 'ember', fireworks: false, topDecor: 'hanging',
      japColor: [255,232,152]
    },
    christmas: {
      id: 'christmas', name: 'Christmas & Snow', icon: '❄️',
      desc: 'Crystal snowflake behind text, fairy lights & soft drifting snowfall.',
      badgeEn: 'Merry Christmas', badgeHi: 'मेरी क्रिसमस',
      japDefault: '',
      swatch: 'linear-gradient(135deg,#e0f2fe,#ffd166,#fb7185)',
      palette: [[255,255,255],[214,244,255],[255,226,142],[255,148,176]],
      bulbs: [[255,232,148],[255,108,132],[112,238,168],[255,255,255]],
      beams: ['rgba(220,246,255,.24)','rgba(255,228,148,.20)','rgba(255,144,174,.16)'],
      ghosts: ['rgba(232,246,255,.24)','rgba(255,228,148,.20)'],
      badgeBorder: 'rgba(255,255,255,.86)',
      badgeBg: 'linear-gradient(118deg,rgba(255,108,132,.28),rgba(255,255,255,.22),rgba(52,211,153,.24))',
      spark: '#fff4d4', mode: 'snow', extraKind: 'snow', fireworks: false, topDecor: 'lights'
    },
    monsoon: {
      id: 'monsoon', name: 'Monsoon / Sawan', icon: '🌧️',
      desc: 'Diagonal silver rain streaks, bottom water ripples & soft sky glow.',
      badgeEn: 'Monsoon Special · Sawan', badgeHi: 'सावन और मानसून स्पेशल प्रॉम्प्ट्स',
      japDefault: '',
      swatch: 'linear-gradient(135deg,#0ea5e9,#38bdf8,#c7d2fe)',
      palette: [[186,230,255],[125,211,252],[255,255,255],[165,180,252]],
      bulbs: [[125,211,252],[186,230,255],[255,255,255]],
      beams: ['rgba(125,211,252,.22)','rgba(255,255,255,.14)','rgba(165,180,252,.18)'],
      ghosts: ['rgba(125,211,252,.22)','rgba(196,214,255,.20)'],
      badgeBorder: 'rgba(186,230,255,.84)',
      badgeBg: 'linear-gradient(118deg,rgba(14,165,233,.34),rgba(255,255,255,.18),rgba(99,102,241,.30))',
      spark: '#bae6fd', mode: 'rain', extraKind: 'rain', fireworks: false, topDecor: 'none'
    },
    valentine: {
      id: 'valentine', name: 'Valentine / Love', icon: '💖',
      desc: 'Double glowing heart outline behind text & floating glass hearts.',
      badgeEn: 'Valentine Couple Special', badgeHi: 'वैलेंटाइन कपल स्पेशल प्रॉम्प्ट्स',
      japDefault: '',
      swatch: 'linear-gradient(135deg,#ff3b7f,#fb7185,#ffd1dc)',
      palette: [[255,92,148],[255,158,188],[255,220,232],[255,214,122]],
      bulbs: [[255,92,148],[255,176,204],[255,232,160]],
      beams: ['rgba(255,92,148,.28)','rgba(255,176,204,.22)','rgba(255,220,148,.16)'],
      ghosts: ['rgba(255,112,164,.26)','rgba(255,196,214,.22)'],
      badgeBorder: 'rgba(255,204,224,.90)',
      badgeBg: 'linear-gradient(118deg,rgba(244,63,94,.42),rgba(255,114,174,.34),rgba(251,146,184,.30))',
      spark: '#ffd1dc', mode: 'heart', extraKind: 'heart', fireworks: false, topDecor: 'none'
    },
    birthday: {
      id: 'birthday', name: 'Birthday Special', icon: '🎈',
      desc: 'Rising pastel balloons with strings & glowing bottom candle lights.',
      badgeEn: 'Birthday AI Prompts Special', badgeHi: 'बर्थडे स्पेशल फोटो प्रॉम्प्ट्स',
      japDefault: '',
      swatch: 'linear-gradient(135deg,#f472b6,#fde047,#38bdf8)',
      palette: [[244,114,182],[253,224,71],[56,189,248],[167,139,250],[52,211,153]],
      bulbs: [[253,224,71],[244,114,182],[56,189,248],[255,255,255]],
      beams: ['rgba(253,224,71,.24)','rgba(244,114,182,.22)','rgba(56,189,248,.20)'],
      ghosts: ['rgba(253,224,71,.24)','rgba(244,114,182,.22)'],
      badgeBorder: 'rgba(255,232,160,.90)',
      badgeBg: 'linear-gradient(118deg,rgba(244,114,182,.34),rgba(253,224,71,.28),rgba(56,189,248,.28))',
      spark: '#fde047', mode: 'balloon', extraKind: 'balloon', fireworks: false, topDecor: 'lights',
      bottomDiyas: true
    }
  };

  const STYLE_LABELS = { 1: 'Classic Stage', 2: 'Grand Burst', 3: 'Royal Minimal' };

  const DEFAULT_CONFIG = {
    enabled: true,
    theme: 'newyear',
    styleVariant: 1,
    showBadge: true,
    showCenterpiece: true,
    showJap: true,
    japText: '',
    badgeEn: 'Happy New Year 2027',
    badgeHi: 'नव वर्ष 2027 की शुभकामनाएँ',
    intensity: 'normal',
    showLights: true,
    showWatermark: false,
    watermarkText: '',
    endDate: '2027-01-15'
  };

  const rgba = (rgb, a) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
  const smoothFade = (u) => {
    if (u <= 0 || u >= 1) return 0;
    if (u < 0.16) return u / 0.16;
    if (u > 0.84) return (1 - u) / 0.16;
    return 1;
  };

  function createCrystalGeometry() {
    const verts = [[0, -1.18, 0], [0, 1.18, 0]];
    const faces = [];
    const n = 8;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; verts.push([Math.cos(a) * 0.72, -0.44, Math.sin(a) * 0.72]); }
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2; verts.push([Math.cos(a) * 0.96, 0, Math.sin(a) * 0.96]); }
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; verts.push([Math.cos(a) * 0.68, 0.50, Math.sin(a) * 0.68]); }
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      faces.push({ idx: [0, 2 + i, 2 + k], tint: i });
      faces.push({ idx: [2 + i, 10 + i, 2 + k], tint: i + 2 });
      faces.push({ idx: [2 + k, 10 + i, 10 + k], tint: i + 4 });
      faces.push({ idx: [10 + i, 18 + i, 10 + k], tint: i + 1 });
      faces.push({ idx: [10 + k, 18 + i, 18 + k], tint: i + 3 });
      faces.push({ idx: [1, 18 + k, 18 + i], tint: i + 5 });
    }
    return { verts, faces };
  }
  const CRYSTAL = createCrystalGeometry();
  const ACTIVE_INSTANCES = new WeakMap();
  const PATH_CACHE = Object.create(null);

  function getVectorPath(key) {
    if (PATH_CACHE[key]) return PATH_CACHE[key];
    const map = window.FPL_CELEBRATION_PATHS;
    if (!map || !map[key] || typeof Path2D !== 'function') return null;
    try {
      PATH_CACHE[key] = new Path2D(map[key]);
      return PATH_CACHE[key];
    } catch (_) {
      return null;
    }
  }

  function drawVectorPath(ctx, key, cx, cy, halfSize, fillCol, strokeCol, glowCol, alpha) {
    const p = getVectorPath(key);
    if (!p || alpha <= 0.01) return false;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = alpha;
    const halo = ctx.createRadialGradient(0, 0, halfSize * 0.1, 0, 0, halfSize * 1.38);
    halo.addColorStop(0, glowCol); halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, halfSize * 1.38, 0, Math.PI * 2); ctx.fill();
    const k = halfSize / 95;
    ctx.scale(k, k);
    ctx.shadowColor = glowCol; ctx.shadowBlur = 14;
    ctx.fillStyle = fillCol; ctx.fill(p, 'evenodd');
    if (strokeCol) { ctx.strokeStyle = strokeCol; ctx.lineWidth = 0.8; ctx.stroke(p); }
    ctx.restore();
    return true;
  }

  function normalizeConfig(raw) {
    const merged = { ...DEFAULT_CONFIG, ...(raw && typeof raw === 'object' ? raw : {}) };
    if (!THEMES[merged.theme]) merged.theme = 'off';
    const v = Number(merged.styleVariant);
    merged.styleVariant = (v === 2 || v === 3) ? v : 1;
    const t = THEMES[merged.theme];
    if (!merged.badgeEn) merged.badgeEn = t.badgeEn || '';
    if (!merged.badgeHi) merged.badgeHi = t.badgeHi || '';
    merged.showCenterpiece = merged.showCenterpiece !== false;
    merged.showJap = merged.showJap !== false;
    merged.japText = String(merged.japText || '').trim();
    if (!['soft', 'normal', 'festive'].includes(merged.intensity)) merged.intensity = 'normal';
    return merged;
  }

  function isExpired(cfg) {
    const raw = String(cfg.endDate || '').trim();
    if (!raw) return false;
    const ts = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? Date.parse(`${raw}T23:59:59+05:30`) : Date.parse(raw);
    return Number.isFinite(ts) && Date.now() > ts;
  }

  function unmount(host) {
    if (!host) return;
    const prev = ACTIVE_INSTANCES.get(host);
    if (prev) { prev.destroy(); ACTIVE_INSTANCES.delete(host); }
    host.classList.remove('ny-active', 'ny-style-1', 'ny-style-2', 'ny-style-3', 'ny-theme-tiranga');
    host.querySelectorAll(':scope > .ny-flag-wash, :scope > .ny-spotlight-beams, :scope > .ny-year-ghost, :scope > .ny-canvas, :scope > .ny-badge, .ny-badge').forEach(el => el.remove());
    ['--ny-beam-a','--ny-beam-b','--ny-beam-c','--ny-ghost-a','--ny-ghost-b','--ny-badge-border','--ny-badge-bg','--ny-spark']
      .forEach(prop => host.style.removeProperty(prop));
    delete host.dataset.nyInit;
  }

  function mount(host, rawConfig, options = {}) {
    if (!host) return;
    unmount(host);
    const cfg = normalizeConfig(rawConfig);
    if (!cfg.enabled || cfg.theme === 'off' || (!options.ignoreExpiry && isExpired(cfg))) return;

    const theme = THEMES[cfg.theme];
    const variant = cfg.styleVariant;
    const baseMult = cfg.intensity === 'soft' ? 0.62 : (cfg.intensity === 'festive' ? 1.4 : 1.0);
    const mult = baseMult * (variant === 2 ? 1.32 : (variant === 3 ? 0.65 : 1.0));
    const reducedMotion = Boolean(
      !options.forceAnimate &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );

    const japPhrases = (cfg.japText || theme.japDefault || '')
      .split(',').map(s => s.trim()).filter(Boolean);

    host.dataset.nyInit = '1';
    host.classList.add('ny-active', `ny-style-${variant}`);
    if (theme.isFlag) host.classList.add('ny-theme-tiranga');
    host.style.setProperty('--ny-beam-a', theme.beams[0]);
    host.style.setProperty('--ny-beam-b', theme.beams[1]);
    host.style.setProperty('--ny-beam-c', theme.beams[2]);
    host.style.setProperty('--ny-ghost-a', theme.ghosts[0]);
    host.style.setProperty('--ny-ghost-b', theme.ghosts[1]);
    host.style.setProperty('--ny-badge-border', theme.badgeBorder);
    host.style.setProperty('--ny-badge-bg', theme.badgeBg);
    host.style.setProperty('--ny-spark', theme.spark);

    if (theme.isFlag) {
      const wash = document.createElement('div');
      wash.className = 'ny-flag-wash'; wash.setAttribute('aria-hidden', 'true');
      host.prepend(wash);
    }

    const beams = document.createElement('div');
    beams.className = 'ny-spotlight-beams'; beams.setAttribute('aria-hidden', 'true');
    if (variant === 2) beams.style.opacity = '0.54';
    if (variant === 3) beams.style.opacity = '0.16';
    host.prepend(beams);

    // Watermark "20 / 27" permanently removed from all themes as requested.

    const canvas = document.createElement('canvas');
    canvas.className = 'ny-canvas'; canvas.setAttribute('aria-hidden', 'true');
    host.prepend(canvas);

    // Mount badge flush near VERY TOP edge (position: absolute) — NEVER increases header height!
    let badgeLabel = null;
    const langListeners = [];
    if (cfg.showBadge && (cfg.badgeEn || cfg.badgeHi)) {
      const isHi = localStorage.getItem('fpl-language') === 'hi';
      const badge = document.createElement('div');
      badge.className = 'ny-badge bilingual-always';
      const spL = document.createElement('span'); spL.className = 'ny-badge-spark'; spL.setAttribute('aria-hidden', 'true'); spL.textContent = '✦';
      badgeLabel = document.createElement('span');
      badgeLabel.textContent = (options.previewLang === 'hi' || (!options.previewLang && isHi)) ? (cfg.badgeHi || cfg.badgeEn) : (cfg.badgeEn || cfg.badgeHi);
      const spR = document.createElement('span'); spR.className = 'ny-badge-spark'; spR.setAttribute('aria-hidden', 'true'); spR.textContent = '✦';
      badge.append(spL, badgeLabel, spR);
      host.appendChild(badge);
      if (!options.previewLang) {
        document.querySelectorAll('[data-language]').forEach(btn => {
          const fn = () => { if (badgeLabel) badgeLabel.textContent = btn.dataset.language === 'hi' ? (cfg.badgeHi || cfg.badgeEn) : (cfg.badgeEn || cfg.badgeHi); };
          btn.addEventListener('click', fn); langListeners.push([btn, fn]);
        });
      }
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = theme.palette;
    const randColor = () => palette[Math.floor(Math.random() * palette.length)];

    let width = 0, height = 0, dpr = 1, visible = true, destroyed = false;
    let rafId = 0, lastTime = 0, elapsed = 0, nextRocketIn = 0.65, nextGulalIn = 0.25, nextRippleIn = 0.4, lastPtr = 0;
    const sparkles = [], orbs = [], extras = [], gulalClouds = [], gulalSpecks = [], waterJets = [], japItems = [], rockets = [], sparks = [], ripples = [], touchSparks = [];

    const edgeX = () => Math.random() < 0.80
      ? (Math.random() < 0.5 ? Math.random() * width * 0.30 : width * (0.70 + Math.random() * 0.30))
      : width * (0.28 + Math.random() * 0.44);

    const makeSparkle = (init) => ({
      x: edgeX(), y: Math.random() * height, r: (variant === 2 ? 3.2 : 2.3) + Math.random() * 4.2,
      phase: init ? Math.random() * Math.PI * 2 : 0, speed: (1.2 + Math.random() * 2.0) * (0.85 + mult * 0.25),
      color: randColor(), eight: Math.random() < (variant === 2 ? 0.62 : 0.36)
    });

    const makeOrb = (init) => ({
      x: Math.random() * width, y: init ? Math.random() * height : height + 18,
      r: 5 + Math.random() * 12,
      vy: -(8 + Math.random() * 15) * (0.7 + mult * 0.35), vx: (Math.random() - 0.5) * 14,
      alpha: (theme.isFlag || theme.mode === 'holi') ? 0.08 : (0.11 + Math.random() * 0.16),
      color: randColor()
    });

    function makeJapItem(idx, total) {
      const zone = idx % 4;
      const m = width < 700;
      let x = 0, y = 0;
      if (zone === 0) { x = width * (0.08 + Math.random() * 0.22); y = height * (0.22 + Math.random() * 0.60); }
      else if (zone === 1) { x = width * (0.70 + Math.random() * 0.22); y = height * (0.22 + Math.random() * 0.60); }
      else if (zone === 2) { x = width * (0.18 + Math.random() * 0.64); y = height * (0.16 + Math.random() * 0.10); }
      else { x = width * (0.18 + Math.random() * 0.64); y = height * (0.82 + Math.random() * 0.12); }
      const life = 2.6 + Math.random() * 2.2;
      return {
        text: japPhrases[Math.floor(Math.random() * japPhrases.length)] || '',
        x, y, vy: -(4 + Math.random() * 7),
        size: (m ? 11 : 15) + Math.random() * (variant === 2 ? 10 : 7),
        age: (idx / Math.max(1, total)) * life,
        life, rot: (Math.random() - 0.5) * 0.12,
        color: theme.japColor || [255, 224, 128]
      };
    }

    // TRUE opaque matte Holi dry gulal powder throw (NO additive light blending!)
    function spawnGulalBurst(cx, cy, color, puffs, specks) {
      const baseAngle = Math.atan2(height * 0.4 - cy, width * 0.5 - cx);
      for (let i = 0; i < puffs; i++) {
        const spread = (Math.random() - 0.5) * 1.9;
        const a = baseAngle + spread;
        const speed = 26 + Math.random() * 115;
        const lobes = [];
        for (let l = 0; l < 4; l++) lobes.push({ ox: (Math.random()-0.5)*0.9, oy: (Math.random()-0.5)*0.9, rs: 0.55 + Math.random()*0.55 });
        gulalClouds.push({
          x: cx, y: cy, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 18,
          r: (width < 700 ? 12 : 16) + Math.random() * 16,
          life: 0, maxLife: 1.5 + Math.random() * 1.2,
          color: Math.random() < 0.85 ? color : randColor(), lobes
        });
      }
      for (let i = 0; i < specks; i++) {
        const spread = (Math.random() - 0.5) * 2.4;
        const a = baseAngle + spread;
        const speed = 45 + Math.random() * 185;
        gulalSpecks.push({
          x: cx, y: cy, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 22,
          r: 1.4 + Math.random() * 3.4,
          life: 0, maxLife: 0.9 + Math.random() * 1.1,
          color: Math.random() < 0.8 ? color : randColor()
        });
      }
      if (gulalClouds.length > 70) gulalClouds.splice(0, gulalClouds.length - 70);
      if (gulalSpecks.length > 260) gulalSpecks.splice(0, gulalSpecks.length - 260);
    }

    const makeExtra = (init) => {
      const kind = theme.extraKind;
      if (kind === 'confetti') {
        return {
          kind: 'confetti', x: edgeX(), y: init ? Math.random() * height : -14,
          w: 4.5 + Math.random() * 4.5, h: 8 + Math.random() * 7,
          vy: (20 + Math.random() * 24) * (0.75 + mult * 0.3),
          swayPhase: Math.random() * Math.PI * 2, swayAmp: 12 + Math.random() * 18,
          spin: Math.random() * Math.PI * 2, spinSpeed: (Math.random() - 0.5) * 4.5,
          color: randColor(), alpha: 0.78 + Math.random() * 0.22
        };
      }
      if (kind === 'kite') {
        const left = Math.random() < 0.5;
        return {
          kind: 'kite',
          x: init ? Math.random() * width : (left ? -40 : width + 40),
          y: height * (0.14 + Math.random() * 0.54),
          vx: (left ? 1 : -1) * (18 + Math.random() * 22) * (0.75 + mult * 0.3),
          vy: Math.sin(Math.random() * Math.PI * 2) * 5,
          size: (width < 700 ? 12 : 17) + Math.random() * 10,
          phase: Math.random() * Math.PI * 2,
          color: randColor(), color2: randColor()
        };
      }
      if (kind === 'ember') {
        return {
          kind: 'ember', x: Math.random() * width, y: init ? Math.random() * height : height + 10,
          vy: -(16 + Math.random() * 28) * (0.7 + mult * 0.3), vx: (Math.random() - 0.5) * 14,
          r: 1.4 + Math.random() * 2.4, phase: Math.random() * Math.PI * 2,
          alpha: 0.45 + Math.random() * 0.42, color: randColor()
        };
      }
      if (kind === 'mist' || kind === 'cloud') {
        return {
          kind, x: init ? Math.random() * width : -140,
          y: height * (0.18 + Math.random() * 0.66),
          vx: 10 + Math.random() * 16, w: 90 + Math.random() * 90, h: 20 + Math.random() * 18,
          alpha: kind === 'cloud' ? (0.14 + Math.random() * 0.12) : (0.08 + Math.random() * 0.09)
        };
      }
      if (kind === 'lantern') {
        return {
          kind: 'lantern', x: edgeX(), y: init ? Math.random() * height : height + 24,
          vy: -(12 + Math.random() * 14) * (0.7 + mult * 0.3), phase: Math.random() * Math.PI * 2,
          size: (width < 700 ? 9 : 12) + Math.random() * 4,
          color: Math.random() < 0.7 ? [255,198,72] : [255,138,52]
        };
      }
      if (kind === 'flower') {
        return {
          kind: 'flower', x: Math.random() * width, y: init ? Math.random() * height : -18,
          vy: 14 + Math.random() * 16, swayPhase: Math.random() * Math.PI * 2,
          r: 6 + Math.random() * 4.5, rot: Math.random() * Math.PI * 2, spin: (Math.random() - 0.5) * 1.4,
          color: Math.random() < 0.6 ? [253,224,71] : [255,180,32]
        };
      }
      if (kind === 'snow') {
        return { kind: 'snow', x: Math.random() * width, y: init ? Math.random() * height : -12, vy: (18 + Math.random() * 26) * (0.7 + mult * 0.3), r: 1.8 + Math.random() * 3.6, phase: Math.random() * Math.PI * 2, alpha: 0.55 + Math.random() * 0.40 };
      }
      if (kind === 'rain') {
        return { kind: 'rain', x: Math.random() * (width + 60), y: init ? Math.random() * height : -24, len: 16 + Math.random() * 22, speed: 270 + Math.random() * 190, alpha: 0.25 + Math.random() * 0.40 };
      }
      if (kind === 'heart') {
        return { kind: 'heart', x: edgeX(), y: init ? Math.random() * height : height + 20, vy: -(16 + Math.random() * 20) * (0.7 + mult * 0.3), size: (width < 700 ? 7 : 10) + Math.random() * 7, phase: Math.random() * Math.PI * 2, alpha: 0.52 + Math.random() * 0.38, color: randColor() };
      }
      if (kind === 'balloon') {
        return { kind: 'balloon', x: edgeX(), y: init ? Math.random() * height : height + 28, vy: -(15 + Math.random() * 18) * (0.7 + mult * 0.3), size: (width < 700 ? 8 : 11) + Math.random() * 5, phase: Math.random() * Math.PI * 2, color: randColor() };
      }
      return null;
    };

    function seed() {
      sparkles.length = 0; orbs.length = 0; extras.length = 0;
      gulalClouds.length = 0; gulalSpecks.length = 0; waterJets.length = 0; japItems.length = 0; ripples.length = 0;
      const m = width < 700;
      const spN = theme.extraKind === 'gulal' ? 0 : Math.round((m ? 12 : 20) * mult);
      const obN = (theme.isFlag || theme.extraKind === 'gulal') ? Math.round((m ? 3 : 5) * mult) : Math.round((m ? 5 : 9) * mult);
      const kind = theme.extraKind;
      const exN = kind === 'gulal' ? 0
        : kind === 'rain' ? Math.round((m ? 42 : 76) * mult)
        : kind === 'snow' ? Math.round((m ? 26 : 44) * mult)
        : kind === 'confetti' ? Math.round((m ? 12 : 20) * mult)
        : kind === 'kite' ? Math.round((m ? 6 : 10) * Math.max(0.8, mult))
        : kind === 'ember' ? Math.round((m ? 14 : 24) * mult)
        : kind === 'mist' ? Math.round((m ? 6 : 9) * Math.max(0.8, mult))
        : kind === 'lantern' ? Math.round((m ? 4 : 7) * Math.max(0.8, mult))
        : kind === 'flower' ? Math.round((m ? 10 : 15) * Math.max(0.8, mult))
        : kind === 'heart' ? Math.round((m ? 8 : 13) * Math.max(0.8, mult))
        : kind === 'balloon' ? Math.round((m ? 5 : 8) * Math.max(0.8, mult))
        : kind === 'cloud' ? Math.round((m ? 4 : 6) * Math.max(0.8, mult))
        : 0;
      for (let i = 0; i < spN; i++) sparkles.push(makeSparkle(true));
      for (let i = 0; i < obN; i++) orbs.push(makeOrb(true));
      for (let i = 0; i < exN; i++) { const e = makeExtra(true); if (e) extras.push(e); }

      if (kind === 'gulal') {
        spawnGulalBurst(width * 0.04, height * 0.85, [219,18,107], 6, 36);
        spawnGulalBurst(width * 0.96, height * 0.82, [250,204,21], 6, 36);
        spawnGulalBurst(width * 0.22, height * 0.98, [22,163,74], 5, 26);
        spawnGulalBurst(width * 0.80, height * 0.96, [6,182,212], 5, 26);
      }

      if (cfg.showJap && japPhrases.length) {
        const jN = Math.round((m ? 7 : 13) * (variant === 3 ? 0.65 : (variant === 2 ? 1.25 : 1.0)));
        for (let i = 0; i < jN; i++) japItems.push(makeJapItem(i, jN));
      }
    }

    function drawDiamond(x, y, r, alpha, color, eight) {
      if (alpha <= 0.02) return;
      ctx.save(); ctx.translate(x, y); ctx.globalAlpha = alpha;
      const inn = r * 0.22; ctx.fillStyle = rgba(color, 1);
      ctx.beginPath();
      ctx.moveTo(0,-r); ctx.lineTo(inn,-inn); ctx.lineTo(r,0); ctx.lineTo(inn,inn);
      ctx.lineTo(0,r); ctx.lineTo(-inn,inn); ctx.lineTo(-r,0); ctx.lineTo(-inn,-inn);
      ctx.closePath(); ctx.fill();
      if (eight) {
        const d = r * 0.65; ctx.rotate(Math.PI / 4); ctx.globalAlpha = alpha * 0.72;
        ctx.beginPath();
        ctx.moveTo(0,-d); ctx.lineTo(inn*0.65,-inn*0.65); ctx.lineTo(d,0); ctx.lineTo(inn*0.65,inn*0.65);
        ctx.lineTo(0,d); ctx.lineTo(-inn*0.65,inn*0.65); ctx.lineTo(-d,0); ctx.lineTo(-inn*0.65,-inn*0.65);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    function drawHeart(x, y, s, color, alpha) {
      ctx.save(); ctx.translate(x, y); ctx.globalAlpha = alpha;
      ctx.fillStyle = rgba(color, 0.92);
      ctx.shadowColor = rgba(color, 0.65); ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.38);
      ctx.bezierCurveTo(-s, -s * 0.3, -s * 0.95, -s * 1.15, 0, -s * 0.45);
      ctx.bezierCurveTo(s * 0.95, -s * 1.15, s, -s * 0.3, 0, s * 0.38);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    function drawAshokaChakra(cx, cy, r, rot, alpha, navyMode) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.globalAlpha = alpha;
      const strokeMain = navyMode ? '#0a2b8f' : '#ffffff';
      if (navyMode) {
        const halo = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.25);
        halo.addColorStop(0, 'rgba(255,255,255,.55)'); halo.addColorStop(0.75, 'rgba(14,54,160,.16)'); halo.addColorStop(1, 'rgba(14,54,160,0)');
        ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = strokeMain; ctx.lineWidth = Math.max(2.5, r * 0.068);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = strokeMain; ctx.beginPath(); ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = Math.max(1.2, r * 0.026);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2, aMid = a + (Math.PI / 24);
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.18, Math.sin(a) * r * 0.18);
        ctx.lineTo(Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94); ctx.stroke();
        ctx.beginPath(); ctx.arc(Math.cos(aMid) * r * 0.91, Math.sin(aMid) * r * 0.91, Math.max(1.4, r * 0.026), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // ============ PURE VECTOR LINE-ART DEITY & SYMBOL RENDERERS ============
    // All match the crisp glowing line-art aesthetic the user loved on Trishul!

    function drawTrishul(cx, cy, s, alpha) {
      if (alpha <= 0.01) return;
      ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha = alpha;
      const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, s * 1.35);
      halo.addColorStop(0, 'rgba(186,232,255,.32)'); halo.addColorStop(1, 'rgba(129,140,248,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, s * 1.35, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e0f2fe'; ctx.fillStyle = '#e0f2fe';
      ctx.shadowColor = 'rgba(103,232,249,.95)'; ctx.shadowBlur = 16;
      ctx.lineWidth = Math.max(3.6, s * 0.05); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, s * 0.92); ctx.lineTo(0, -s * 0.88); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -s * 1.04); ctx.lineTo(s * 0.09, -s * 0.78); ctx.lineTo(-s * 0.09, -s * 0.78); ctx.closePath(); ctx.fill();
      ctx.lineWidth = Math.max(3, s * 0.042);
      ctx.beginPath(); ctx.moveTo(-s * 0.36, -s * 0.62); ctx.quadraticCurveTo(-s * 0.40, -s * 0.22, 0, -s * 0.22); ctx.quadraticCurveTo(s * 0.40, -s * 0.22, s * 0.36, -s * 0.62); ctx.stroke();
      [-1, 1].forEach(d => {
        ctx.beginPath(); ctx.moveTo(d * s * 0.36, -s * 0.78); ctx.lineTo(d * s * 0.43, -s * 0.56); ctx.lineTo(d * s * 0.29, -s * 0.58); ctx.closePath(); ctx.fill();
      });
      // Damru hourglass
      ctx.fillStyle = 'rgba(186,230,255,.85)';
      ctx.beginPath(); ctx.moveTo(0, s * 0.08); ctx.lineTo(-s * 0.22, -s * 0.09); ctx.lineTo(-s * 0.22, s * 0.25); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, s * 0.08); ctx.lineTo(s * 0.22, -s * 0.09); ctx.lineTo(s * 0.22, s * 0.25); ctx.closePath(); ctx.fill();
      // Crescent moon
      ctx.save(); ctx.translate(s * 0.44, -s * 0.52); ctx.rotate(-0.4);
      ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.arc(0, 0, s * 0.20, 0.42, Math.PI * 2 - 0.42);
      ctx.quadraticCurveTo(s * 0.02, 0, Math.cos(0.42)*s*0.20, Math.sin(0.42)*s*0.20); ctx.fill();
      ctx.restore(); ctx.restore();
    }

    function drawShivling(cx, cy, s, alpha, t) {
      if (alpha <= 0.01) return;
      ctx.save(); ctx.translate(cx, cy + s * 0.08); ctx.globalAlpha = alpha;
      const halo = ctx.createRadialGradient(0, -s * 0.1, 8, 0, 0, s * 1.4);
      halo.addColorStop(0, 'rgba(186,232,255,.32)'); halo.addColorStop(1, 'rgba(129,140,248,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, s * 1.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e0f2fe'; ctx.fillStyle = 'rgba(224,242,254,.18)';
      ctx.shadowColor = 'rgba(103,232,249,.95)'; ctx.shadowBlur = 16;
      ctx.lineWidth = Math.max(2.8, s * 0.042); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // Domed Lingam
      ctx.beginPath();
      ctx.moveTo(-s * 0.26, s * 0.24);
      ctx.lineTo(-s * 0.26, -s * 0.34);
      ctx.arc(0, -s * 0.34, s * 0.26, Math.PI, 0, false);
      ctx.lineTo(s * 0.26, s * 0.24);
      ctx.fill(); ctx.stroke();
      // Tripundra 3 white sacred lines + red bindu
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.8, s * 0.024);
      [-0.20, -0.11, -0.02].forEach(oy => {
        ctx.beginPath(); ctx.moveTo(-s * 0.16, s * oy); ctx.quadraticCurveTo(0, s * (oy + 0.03), s * 0.16, s * oy); ctx.stroke();
      });
      ctx.fillStyle = '#fb7185'; ctx.beginPath(); ctx.arc(0, -s * 0.11, s * 0.042, 0, Math.PI * 2); ctx.fill();
      // Yoni / Jaladhari base + pouring spout on right
      ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = Math.max(2.8, s * 0.042);
      ctx.beginPath();
      ctx.moveTo(-s * 0.62, s * 0.24); ctx.lineTo(s * 0.88, s * 0.24);
      ctx.quadraticCurveTo(s * 0.94, s * 0.34, s * 0.72, s * 0.40);
      ctx.lineTo(-s * 0.54, s * 0.40); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Pedestal tier
      ctx.beginPath(); ctx.roundRect(-s * 0.42, s * 0.40, s * 0.84, s * 0.18, 6); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-s * 0.56, s * 0.58, s * 1.12, s * 0.14, 6); ctx.fill(); ctx.stroke();
      // Dripping Jal Abhishek drop from tiny overhead Kalash
      ctx.beginPath(); ctx.arc(0, -s * 0.94, s * 0.12, 0, Math.PI * 2); ctx.stroke();
      const drip = (t * 0.85) % 1;
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath(); ctx.ellipse(0, -s * 0.82 + drip * s * 0.30, s * 0.025, s * 0.05, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    function drawNandi(cx, cy, s, alpha) {
      if (alpha <= 0.01) return;
      drawVectorPath(ctx, 'nandi', cx, cy, s * 0.96, 'rgba(224,242,254,.92)', 'rgba(255,255,255,.78)', 'rgba(103,232,249,.62)', alpha);
    }

    function drawRamLineArt(cx, cy, s, alpha, t) {
      if (alpha <= 0.01) return;
      ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha = alpha * 0.6;
      ctx.strokeStyle = 'rgba(255,220,118,.34)'; ctx.lineWidth = 1.6;
      ctx.save(); ctx.rotate(t * 0.16);
      for (let i = 0; i < 16; i++) { ctx.rotate(Math.PI / 8); ctx.beginPath(); ctx.moveTo(s * 0.62, 0); ctx.lineTo(s * 1.18, 0); ctx.stroke(); }
      ctx.restore(); ctx.restore();
      drawVectorPath(ctx, 'ram', cx, cy, s * 1.02, 'rgba(254,230,138,.94)', 'rgba(255,251,235,.80)', 'rgba(255,168,32,.66)', alpha);
    }

    function drawHanumanLineArt(cx, cy, s, alpha, t) {
      if (alpha <= 0.01) return;
      const bob = Math.sin(t * 2.6) * 4;
      drawVectorPath(ctx, 'hanuman', cx, cy + bob, s * 1.04, 'rgba(254,215,170,.94)', 'rgba(255,247,237,.78)', 'rgba(255,126,24,.70)', alpha);
    }

    function drawNavdurgaLineArt(cx, cy, s, alpha) {
      if (alpha <= 0.01) return;
      ctx.save(); ctx.translate(cx, cy + s * 0.04); ctx.globalAlpha = alpha;
      const k = s / 100;
      const halo = ctx.createRadialGradient(0, 0, 8 * k, 0, 0, 132 * k);
      halo.addColorStop(0, 'rgba(225,29,72,.30)'); halo.addColorStop(0.55, 'rgba(253,224,71,.18)'); halo.addColorStop(1, 'rgba(253,224,71,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, 132 * k, 0, Math.PI * 2); ctx.fill();
      ctx.shadowColor = 'rgba(255,196,64,.82)'; ctx.shadowBlur = 12;
      // Concentric sacred temple halo rings
      ctx.strokeStyle = 'rgba(254,226,138,.55)'; ctx.lineWidth = 1.6 * k;
      ctx.beginPath(); ctx.arc(0, -2 * k, 96 * k, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -2 * k, 86 * k, 0, Math.PI * 2); ctx.stroke();
      // Rising Trishul crown behind Devi bindi
      ctx.fillStyle = '#fde68a'; ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 3 * k; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -108 * k); ctx.lineTo(-6 * k, -76 * k); ctx.lineTo(6 * k, -76 * k); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -78 * k); ctx.lineTo(0, -54 * k); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-24 * k, -82 * k); ctx.bezierCurveTo(-24 * k, -54 * k, 24 * k, -54 * k, 24 * k, -82 * k); ctx.stroke();
      // Iconic glowing crimson kumkum bindi + vertical cream tilak flame
      ctx.fillStyle = '#e11d48'; ctx.beginPath(); ctx.arc(0, -33 * k, 11 * k, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2.1 * k; ctx.beginPath(); ctx.arc(0, -33 * k, 14 * k, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath(); ctx.moveTo(0, -19 * k); ctx.bezierCurveTo(-5 * k, -10 * k, -3 * k, -2 * k, 0, 3 * k);
      ctx.bezierCurveTo(3 * k, -2 * k, 5 * k, -10 * k, 0, -19 * k); ctx.fill();
      // Sweeping calligraphy eyebrows
      ctx.fillStyle = '#fde68a';
      [-1, 1].forEach(d => {
        ctx.beginPath(); ctx.moveTo(d * 10 * k, -10 * k);
        ctx.bezierCurveTo(d * 30 * k, -30 * k, d * 58 * k, -26 * k, d * 80 * k, -6 * k);
        ctx.bezierCurveTo(d * 56 * k, -20 * k, d * 30 * k, -21 * k, d * 10 * k, -4 * k);
        ctx.closePath(); ctx.fill();
      });
      // Classic serene Padma-netra (elongated winged lotus eyes)
      [-1, 1].forEach(d => {
        ctx.fillStyle = '#fffbeb';
        ctx.beginPath(); ctx.moveTo(d * 11 * k, 12 * k);
        ctx.bezierCurveTo(d * 30 * k, -6 * k, d * 56 * k, -6 * k, d * 82 * k, 4 * k);
        ctx.bezierCurveTo(d * 58 * k, 1 * k, d * 32 * k, 3 * k, d * 13 * k, 14 * k);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fde68a';
        ctx.beginPath(); ctx.moveTo(d * 28 * k, 6 * k);
        ctx.bezierCurveTo(d * 33 * k, 16 * k, d * 47 * k, 16 * k, d * 52 * k, 6 * k);
        ctx.bezierCurveTo(d * 45 * k, 4 * k, d * 35 * k, 4 * k, d * 28 * k, 6 * k);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(d * 40 * k, 11 * k, 3 * k, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 1.8 * k;
        ctx.beginPath(); ctx.moveTo(d * 15 * k, 14 * k);
        ctx.bezierCurveTo(d * 34 * k, 22 * k, d * 56 * k, 20 * k, d * 72 * k, 8 * k); ctx.stroke();
      });
      // Nose curve + traditional golden-pearl Nath nose ring
      ctx.strokeStyle = '#fffbeb'; ctx.lineWidth = 2 * k;
      ctx.beginPath(); ctx.moveTo(-5 * k, 36 * k); ctx.bezierCurveTo(0, 41 * k, 6 * k, 40 * k, 10 * k, 35 * k); ctx.stroke();
      ctx.strokeStyle = '#fde68a'; ctx.beginPath(); ctx.arc(16 * k, 40 * k, 12 * k, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#e11d48'; ctx.beginPath(); ctx.arc(25.5 * k, 47.5 * k, 3.6 * k, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fffbeb'; ctx.beginPath(); ctx.arc(16.5 * k, 51.5 * k, 2.6 * k, 0, Math.PI * 2); ctx.fill();
      // Sculpted painted crimson lips (Cupid's bow)
      ctx.fillStyle = '#e11d48';
      ctx.beginPath(); ctx.moveTo(-22 * k, 60 * k);
      ctx.bezierCurveTo(-10 * k, 53 * k, -4 * k, 56 * k, 0, 58 * k);
      ctx.bezierCurveTo(4 * k, 56 * k, 10 * k, 53 * k, 22 * k, 60 * k);
      ctx.bezierCurveTo(8 * k, 63 * k, -8 * k, 63 * k, -22 * k, 60 * k); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-18 * k, 62 * k);
      ctx.bezierCurveTo(-8 * k, 72 * k, 8 * k, 72 * k, 18 * k, 62 * k);
      ctx.bezierCurveTo(8 * k, 65 * k, -8 * k, 65 * k, -18 * k, 62 * k); ctx.fill();
      ctx.restore();
    }

    function drawBalKrishnaLineArt(cx, cy, s, alpha) {
      if (alpha <= 0.01) return;
      drawVectorPath(ctx, 'krishna', cx, cy, s * 1.02, 'rgba(186,248,236,.94)', 'rgba(254,240,138,.78)', 'rgba(42,214,196,.66)', alpha);
    }

    function drawGaneshLineArt(cx, cy, s, alpha) {
      if (alpha <= 0.01) return;
      ctx.save(); ctx.translate(cx, cy + s * 0.02); ctx.globalAlpha = alpha;
      const k = s / 96;
      const halo = ctx.createRadialGradient(0, 0, 8 * k, 0, 0, 128 * k);
      halo.addColorStop(0, 'rgba(255,216,102,.32)'); halo.addColorStop(1, 'rgba(244,114,182,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, 128 * k, 0, Math.PI * 2); ctx.fill();
      ctx.shadowColor = 'rgba(255,198,64,.90)'; ctx.shadowBlur = 14;
      ctx.strokeStyle = '#fde68a'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // Rounded 3-tier royal Mukut crown
      ctx.lineWidth = 4.6 * k;
      ctx.beginPath(); ctx.moveTo(-26 * k, -42 * k);
      ctx.quadraticCurveTo(-24 * k, -72 * k, 0, -90 * k);
      ctx.quadraticCurveTo(24 * k, -72 * k, 26 * k, -42 * k); ctx.closePath(); ctx.stroke();
      ctx.lineWidth = 2.6 * k;
      ctx.beginPath(); ctx.moveTo(-21 * k, -56 * k); ctx.quadraticCurveTo(0, -64 * k, 21 * k, -56 * k); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-13 * k, -71 * k); ctx.quadraticCurveTo(0, -77 * k, 13 * k, -71 * k); ctx.stroke();
      // Iconic big symmetrical ears
      [-1, 1].forEach(d => {
        ctx.lineWidth = 5 * k;
        ctx.beginPath(); ctx.moveTo(d * 28 * k, -40 * k);
        ctx.bezierCurveTo(d * 88 * k, -58 * k, d * 94 * k, 2 * k, d * 42 * k, 22 * k);
        ctx.bezierCurveTo(d * 34 * k, 16 * k, d * 32 * k, 4 * k, d * 26 * k, -10 * k); ctx.stroke();
        ctx.lineWidth = 2.4 * k;
        ctx.beginPath(); ctx.moveTo(d * 38 * k, -26 * k);
        ctx.bezierCurveTo(d * 68 * k, -34 * k, d * 70 * k, -2 * k, d * 46 * k, 10 * k); ctx.stroke();
      });
      // Forehead arch + bold sweeping Ekadanta trunk with curl!
      ctx.lineWidth = 5 * k;
      ctx.beginPath(); ctx.moveTo(-30 * k, -40 * k); ctx.quadraticCurveTo(0, -49 * k, 30 * k, -40 * k); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-23 * k, -14 * k);
      ctx.bezierCurveTo(-25 * k, 22 * k, -11 * k, 56 * k, 16 * k, 58 * k);
      ctx.bezierCurveTo(38 * k, 58 * k, 42 * k, 34 * k, 24 * k, 34 * k);
      ctx.bezierCurveTo(12 * k, 34 * k, 12 * k, 47 * k, 22 * k, 46 * k); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(23 * k, -14 * k);
      ctx.bezierCurveTo(25 * k, 18 * k, 13 * k, 36 * k, -2 * k, 36 * k); ctx.stroke();
      // Sacred forehead Tilak + glowing crimson bindi
      ctx.lineWidth = 2.5 * k;
      ctx.beginPath(); ctx.moveTo(-13 * k, -29 * k); ctx.quadraticCurveTo(0, -23 * k, 13 * k, -29 * k); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-10 * k, -21 * k); ctx.quadraticCurveTo(0, -16 * k, 10 * k, -21 * k); ctx.stroke();
      ctx.fillStyle = '#e11d48'; ctx.beginPath(); ctx.arc(0, -35 * k, 5.2 * k, 0, Math.PI * 2); ctx.fill();
      // Serene half-moon eyes
      ctx.beginPath(); ctx.moveTo(-21 * k, -10 * k); ctx.quadraticCurveTo(-13 * k, -16 * k, -5 * k, -8 * k); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(5 * k, -8 * k); ctx.quadraticCurveTo(13 * k, -16 * k, 21 * k, -10 * k); ctx.stroke();
      // Authentic ivory tusks (left full, right slightly short)
      ctx.strokeStyle = '#fffbeb'; ctx.lineWidth = 4 * k;
      ctx.beginPath(); ctx.moveTo(-22 * k, 12 * k); ctx.bezierCurveTo(-34 * k, 28 * k, -20 * k, 36 * k, -10 * k, 28 * k); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(22 * k, 10 * k); ctx.bezierCurveTo(30 * k, 20 * k, 26 * k, 24 * k, 18 * k, 20 * k); ctx.stroke();
      // Graceful single curved lotus petal base
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2.6 * k;
      ctx.beginPath(); ctx.moveTo(-54 * k, 70 * k); ctx.quadraticCurveTo(0, 88 * k, 54 * k, 70 * k); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-36 * k, 76 * k); ctx.quadraticCurveTo(0, 62 * k, 36 * k, 76 * k); ctx.stroke();
      ctx.restore();
    }

    function drawGandhiVector(cx, cy, s, alpha) {
      if (alpha <= 0.01) return;
      ctx.save(); ctx.translate(cx, cy + s * 0.04); ctx.globalAlpha = alpha;
      const k = s / 95;
      const navy = '#0a287e';
      // Soft luminous white aura behind Bapu's silhouette
      const halo = ctx.createRadialGradient(0, 0, 8 * k, 0, 0, 128 * k);
      halo.addColorStop(0, 'rgba(255,255,255,.68)'); halo.addColorStop(0.62, 'rgba(255,255,255,.28)'); halo.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, 128 * k, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = navy;
      // Dignified rupee-note style Mahatma Gandhi side-profile facing LEFT
      ctx.beginPath();
      ctx.moveTo(28 * k, 56 * k);
      ctx.bezierCurveTo(32 * k, 34 * k, 48 * k, 24 * k, 58 * k, 4 * k);
      ctx.bezierCurveTo(68 * k, -30 * k, 48 * k, -74 * k, 2 * k, -76 * k);
      ctx.bezierCurveTo(-30 * k, -76 * k, -48 * k, -56 * k, -48 * k, -30 * k);
      ctx.bezierCurveTo(-49 * k, -18 * k, -52 * k, -10 * k, -62 * k, 5 * k);
      ctx.bezierCurveTo(-63 * k, 10 * k, -57 * k, 14 * k, -47 * k, 14 * k);
      ctx.bezierCurveTo(-53 * k, 20 * k, -52 * k, 27 * k, -43 * k, 31 * k);
      ctx.bezierCurveTo(-48 * k, 36 * k, -46 * k, 42 * k, -39 * k, 45 * k);
      ctx.bezierCurveTo(-41 * k, 57 * k, -28 * k, 66 * k, -10 * k, 62 * k);
      ctx.bezierCurveTo(-6 * k, 74 * k, -22 * k, 84 * k, -60 * k, 96 * k);
      ctx.lineTo(74 * k, 96 * k);
      ctx.bezierCurveTo(58 * k, 76 * k, 38 * k, 68 * k, 28 * k, 56 * k);
      ctx.closePath(); ctx.fill();
      // Crisp white negative-space details: spectacles, temple arm, ear, brow, moustache & khadi shawl!
      ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.lineWidth = 2.8 * k;
      ctx.beginPath(); ctx.arc(-37 * k, -11 * k, 12 * k, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-25 * k, -11 * k); ctx.lineTo(12 * k, -11 * k); ctx.stroke();
      // Subtle far lens edge tucked cleanly along nose bridge
      ctx.lineWidth = 2.0 * k;
      ctx.beginPath(); ctx.arc(-49 * k, -11 * k, 9 * k, Math.PI * 0.65, Math.PI * 1.4); ctx.stroke();
      // Dignified ear
      ctx.lineWidth = 2.7 * k;
      ctx.beginPath(); ctx.moveTo(12 * k, -14 * k);
      ctx.bezierCurveTo(28 * k, -22 * k, 34 * k, 14 * k, 17 * k, 23 * k);
      ctx.bezierCurveTo(10 * k, 21 * k, 10 * k, 8 * k, 18 * k, 5 * k); ctx.stroke();
      // Brow ridge, gentle forehead line, neat moustache, warm smile & draped shawl
      ctx.lineWidth = 2.0 * k;
      ctx.beginPath(); ctx.moveTo(-47 * k, -29 * k); ctx.quadraticCurveTo(-33 * k, -33 * k, -20 * k, -27 * k); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-40 * k, -46 * k); ctx.quadraticCurveTo(-26 * k, -49 * k, -14 * k, -45 * k); ctx.stroke();
      ctx.lineWidth = 2.6 * k;
      ctx.beginPath(); ctx.moveTo(-46 * k, 24 * k); ctx.quadraticCurveTo(-32 * k, 23 * k, -21 * k, 31 * k); ctx.stroke();
      ctx.lineWidth = 2.0 * k;
      ctx.beginPath(); ctx.moveTo(-40 * k, 37 * k); ctx.quadraticCurveTo(-32 * k, 40 * k, -25 * k, 34 * k); ctx.stroke();
      ctx.lineWidth = 2.6 * k;
      ctx.beginPath(); ctx.moveTo(-18 * k, 95 * k); ctx.quadraticCurveTo(14 * k, 70 * k, 48 * k, 95 * k); ctx.stroke();
      ctx.lineWidth = 2.0 * k;
      ctx.beginPath(); ctx.moveTo(-36 * k, 95 * k); ctx.quadraticCurveTo(-16 * k, 75 * k, 10 * k, 78 * k); ctx.stroke();
      ctx.restore();
    }

    function drawHoliPichkaris(t, dt) {
      // Twin brass-and-neon Pichkaris crossed RIGHT BEHIND the hero text!
      // TRUE ONE-WAY PHYSICS: fired color water flies strictly OUTWARD & AWAY — NEVER retracts back in!
      const m = width < 700;
      const cx = width * 0.5;
      const len = m ? 54 : 82;
      const nozzleDist = len + 18;
      const guns = [
        { x: cx - (m ? 68 : 138), y: height * 0.66, ang: -0.44, col: '#db126b', jet: [236, 28, 122], offset: 0.0 },
        { x: cx + (m ? 68 : 138), y: height * 0.66, ang: -Math.PI + 0.44, col: '#0284c7', jet: [14, 188, 232], offset: 0.5 }
      ];

      guns.forEach((g) => {
        const phase = (t * 0.72 + g.offset) % 1;
        // 0.00-0.28: pull back to reload (no spray) | 0.28-0.66: forceful push & spray OUT | 0.66-1.00: hold empty
        let plunger = 1; // 1 = pushed all way in, 0 = pulled back
        let firing = false;
        if (phase < 0.28) {
          plunger = 1 - (phase / 0.28);
        } else if (phase < 0.66) {
          const u = (phase - 0.28) / 0.38;
          plunger = u;
          firing = true;
        } else {
          plunger = 1;
        }

        // Emit detached flying color water droplets strictly FORWARD from nozzle tip!
        if (firing && dt > 0 && !reducedMotion) {
          const tipX = g.x + Math.cos(g.ang) * nozzleDist;
          const tipY = g.y + Math.sin(g.ang) * nozzleDist;
          const count = m ? 4 : 6;
          for (let i = 0; i < count; i++) {
            const spread = (Math.random() - 0.5) * 0.24;
            const a = g.ang + spread;
            const speed = (m ? 220 : 310) + Math.random() * 140;
            waterJets.push({
              x: tipX, y: tipY, px: tipX, py: tipY,
              vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
              r: 2.2 + Math.random() * 3.8,
              life: 0, maxLife: 0.78 + Math.random() * 0.52,
              color: Math.random() < 0.78 ? g.jet : randColor()
            });
          }
          if (waterJets.length > 260) waterJets.splice(0, waterJets.length - 260);
        }

        // Draw Pichkari body behind text
        ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.ang);
        ctx.globalAlpha = 0.78;
        const rodOff = -28 + plunger * 24;
        ctx.fillStyle = '#fde047'; ctx.fillRect(rodOff, -3.5, 32, 7);
        ctx.fillStyle = '#ea580c'; ctx.beginPath(); ctx.roundRect(rodOff - 8, -11, 10, 22, 4); ctx.fill();
        ctx.fillStyle = g.col; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(0, -10, len, 20, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.moveTo(len, -7); ctx.lineTo(len + 18, -2.5); ctx.lineTo(len + 18, 2.5); ctx.lineTo(len, 7); ctx.closePath(); ctx.fill();
        ctx.restore();
      });

      // Advance & render ALL detached water streams flying OUTWARD (never back in!)
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      for (let i = waterJets.length - 1; i >= 0; i--) {
        const w = waterJets[i];
        w.life += dt;
        if (w.life >= w.maxLife || w.x < -40 || w.x > width + 40 || w.y < -40 || w.y > height + 40) {
          waterJets.splice(i, 1); continue;
        }
        w.px = w.x; w.py = w.y;
        w.vy += 170 * dt; // Natural arc gravity
        w.x += w.vx * dt; w.y += w.vy * dt;
        const fade = 1 - (w.life / w.maxLife);
        ctx.strokeStyle = rgba(w.color, fade * 0.92);
        ctx.lineWidth = w.r * 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(w.px, w.py); ctx.lineTo(w.x, w.y); ctx.stroke();
        ctx.fillStyle = rgba([255, 255, 255], fade * 0.35);
        ctx.beginPath(); ctx.arc(w.x, w.y, Math.max(1, w.r * 0.48), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    function drawTopDecor(t) {
      if (!cfg.showLights || variant === 3) return;
      const m = width < 700;
      if (theme.topDecor === 'tiranga') {
        const bH = variant === 2 ? 9 : 6, amp = variant === 2 ? 5 : 3.5;
        [{ color: 'rgba(255,140,26,.94)', y: 0 }, { color: 'rgba(255,255,255,.92)', y: bH }, { color: 'rgba(19,136,8,.94)', y: bH * 2 }].forEach(s => {
          ctx.save(); ctx.fillStyle = s.color; ctx.beginPath(); ctx.moveTo(0, s.y);
          for (let x = 0; x <= width; x += 22) ctx.lineTo(x, s.y + Math.sin(x * 0.015 + t * 2.1) * amp);
          for (let x = width; x >= 0; x -= 22) ctx.lineTo(x, s.y + bH + Math.sin(x * 0.015 + t * 2.1) * amp);
          ctx.closePath(); ctx.fill(); ctx.restore();
        });
        return;
      }
      if (theme.topDecor === 'bhagva') {
        const count = m ? 8 : 14, step = width / count;
        ctx.save();
        ctx.strokeStyle = 'rgba(255,228,136,.72)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(0, 4);
        for (let x = 0; x <= width; x += 24) ctx.lineTo(x, 4 + Math.abs(Math.sin((x / width) * Math.PI * 3)) * 4);
        ctx.stroke();
        for (let i = 0; i < count; i++) {
          const x = i * step + 4, sway = Math.sin(t * 2.8 + i * 0.7) * 5;
          const fh = variant === 2 ? 26 : 19;
          const ropeY = 4 + Math.abs(Math.sin(((x + step * 0.4) / width) * Math.PI * 3)) * 4;
          const isAlt = theme.id === 'rathyatra' && i % 2 === 1;
          ctx.fillStyle = isAlt ? 'rgba(220,38,38,.90)' : (i % 2 === 0 ? 'rgba(255,108,16,.92)' : 'rgba(255,158,28,.90)');
          ctx.beginPath(); ctx.moveTo(x, ropeY); ctx.lineTo(x + step * 0.80, ropeY); ctx.lineTo(x + step * 0.40 + sway, ropeY + fh); ctx.closePath(); ctx.fill();
        }
        if (!m || variant === 2) {
          [[width * 0.04, 1], [width * 0.96, -1]].forEach(([px, dir]) => {
            const poleTop = height * 0.24, poleBot = height * 0.96;
            ctx.strokeStyle = 'rgba(255,214,108,.85)'; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.moveTo(px, poleBot); ctx.lineTo(px, poleTop); ctx.stroke();
            ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(px, poleTop, 3.6, 0, Math.PI * 2); ctx.fill();
            const fw = (m ? 30 : 46) * dir, wave = Math.sin(t * 3.4) * 5;
            ctx.fillStyle = theme.id === 'rathyatra' ? 'rgba(239,68,68,.92)' : 'rgba(255,112,18,.94)';
            ctx.beginPath(); ctx.moveTo(px, poleTop + 4);
            ctx.quadraticCurveTo(px + fw * 0.55, poleTop + 6 + wave, px + fw, poleTop + 15 - wave * 0.5);
            ctx.lineTo(px + fw * 0.72, poleTop + 21); ctx.lineTo(px + fw, poleTop + 28 + wave * 0.4);
            ctx.quadraticCurveTo(px + fw * 0.55, poleTop + 34, px, poleTop + 36); ctx.closePath(); ctx.fill();
          });
        }
        ctx.restore();
        return;
      }
      if (theme.topDecor === 'hanging') {
        const xs = m ? [0.14, 0.86] : [0.10, 0.22, 0.78, 0.90];
        xs.forEach((frac, idx) => {
          const lx = width * frac, len = (idx % 2 === 0 ? 38 : 26) + Math.sin(t * 1.4 + idx) * 2;
          ctx.save(); ctx.strokeStyle = 'rgba(255,228,140,.65)'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, len); ctx.stroke();
          const g = ctx.createRadialGradient(lx, len + 8, 1, lx, len + 8, 18);
          g.addColorStop(0, 'rgba(255,236,156,.78)'); g.addColorStop(1, 'rgba(255,204,72,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, len + 8, 18, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,214,102,.90)'; ctx.beginPath(); ctx.moveTo(lx, len); ctx.lineTo(lx + 6, len + 8); ctx.lineTo(lx, len + 16); ctx.lineTo(lx - 6, len + 8); ctx.closePath(); ctx.fill();
          ctx.restore();
        });
        return;
      }
      if (theme.topDecor === 'lights') {
        const bulbs = m ? 13 : 23, sag = m ? 14 : 22;
        ctx.save(); ctx.strokeStyle = 'rgba(255,232,168,.34)'; ctx.lineWidth = 1.1; ctx.beginPath();
        for (let i = 0; i <= 48; i++) { const u = i / 48, x = u * width, y = 3 + Math.abs(Math.sin(u * Math.PI * 2)) * sag; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.stroke(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < bulbs; i++) {
          const u = (i + 0.5) / bulbs, x = u * width, y = 3 + Math.abs(Math.sin(u * Math.PI * 2)) * sag;
          const w = 0.55 + 0.45 * Math.sin(t * 3.4 - i * 0.7), col = theme.bulbs[i % theme.bulbs.length];
          const gr = (m ? 7 : 10) * (0.8 + w * 0.45);
          const g = ctx.createRadialGradient(x, y, 0, x, y, gr);
          g.addColorStop(0, rgba([255,255,255], 0.88 * w)); g.addColorStop(0.32, rgba(col, 0.60 * w)); g.addColorStop(1, rgba(col, 0));
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, gr, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = rgba([255,255,255], 0.92); ctx.beginPath(); ctx.arc(x, y, m ? 1.6 : 2.1, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }

    function drawBottomDiyas(t) {
      if (!theme.bottomDiyas || !cfg.showLights) return;
      const m = width < 700, count = m ? 7 : 13, step = width / (count + 1);
      for (let i = 1; i <= count; i++) {
        const x = i * step, y = height - 6, flick = 0.78 + 0.22 * Math.sin(t * 8 + i * 1.9);
        ctx.save();
        if (theme.id === 'birthday') {
          ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.fillRect(x - 2, y - 9, 4, 9);
          const g = ctx.createRadialGradient(x, y - 12, 1, x, y - 12, 13 * flick);
          g.addColorStop(0, 'rgba(255,248,186,.9)'); g.addColorStop(0.45, 'rgba(255,168,42,.45)'); g.addColorStop(1, 'rgba(255,148,42,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 12, 13 * flick, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.ellipse(x, y - 12, 2.2, 4 * flick, 0, 0, Math.PI * 2); ctx.fill();
        } else {
          const g = ctx.createRadialGradient(x, y - 8, 1, x, y - 8, 16 * flick);
          g.addColorStop(0, 'rgba(255,244,172,.82)'); g.addColorStop(0.4, 'rgba(255,152,24,.40)'); g.addColorStop(1, 'rgba(255,122,20,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 8, 16 * flick, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(218,128,44,.95)'; ctx.beginPath(); ctx.arc(x, y - 2, 7, 0, Math.PI); ctx.fill();
          ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.ellipse(x, y - 8, 2.4, 4.8 * flick, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }

    function drawCenterpiece(t, dt) {
      if (!cfg.showCenterpiece) return;
      const m = width < 700, cx = width * 0.5, cy = height * 0.52;
      const alphaScale = variant === 2 ? 1.15 : (variant === 3 ? 0.65 : 1.0);
      const baseS = Math.min(height * 0.42, m ? 74 : 96) * (variant === 2 ? 1.10 : (variant === 3 ? 0.88 : 1.0));

      if (theme.mode === 'tiranga') {
        // Clean 2-Stage Patriotic Cycle (9.2s): Ashoka Chakra -> Mahatma Gandhi (Bapu) profile (candle/torch removed!)
        const c = t % 9.2;
        if (c < 4.6) {
          const r = Math.min(height * 0.43, width * 0.24) * (variant === 2 ? 1.12 : (variant === 3 ? 0.88 : 1.0));
          drawAshokaChakra(cx, cy, r, t * 0.26, Math.min(0.76, smoothFade(c / 4.6) * 0.64 * alphaScale), true);
        } else {
          drawGandhiVector(cx, cy, baseS, Math.min(0.84, smoothFade((c - 4.6) / 4.6) * 0.78 * alphaScale));
        }
        return;
      }

      if (theme.mode === 'holi') {
        drawHoliPichkaris(t, dt);
        return;
      }

      if (theme.mode === 'shiva') {
        // 3-Stage cycle: Trishul (0-3.5s) -> Shivling (3.5-7.0s) -> Nandi (7.0-10.5s)!
        const cycle = t % 10.5;
        if (cycle < 3.5) drawTrishul(cx, cy, baseS, Math.min(0.76, smoothFade(cycle / 3.5) * 0.72 * alphaScale));
        else if (cycle < 7.0) drawShivling(cx, cy, baseS, Math.min(0.76, smoothFade((cycle - 3.5) / 3.5) * 0.72 * alphaScale), t);
        else drawNandi(cx, cy, baseS, Math.min(0.76, smoothFade((cycle - 7.0) / 3.5) * 0.72 * alphaScale));
        return;
      }

      if (theme.mode === 'bow') {
        // Choreographed Ram Navami cycle (8.6s):
        //   0.0-1.6s: Bow appears & string PULLS back charging sparkles
        //   1.6-3.0s: String snaps & arrow SHOOTS UPWARD out of the top!
        //   3.0-8.6s: Lord Shri Ram glowing golden line-art rises behind text!
        const c = t % 8.6;
        if (c < 3.2) {
          const bowAlpha = Math.min(0.84, (c < 0.4 ? c / 0.4 : (c > 2.4 ? (3.2 - c) / 0.8 : 1)) * 0.78 * alphaScale);
          const pull = c < 1.6 ? Math.min(1, c / 1.45) : Math.max(0, 1 - (c - 1.6) * 14);
          const released = c >= 1.6;
          const shootT = released ? (c - 1.6) / 1.2 : 0;
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.62); // Angled upward skyward!
          ctx.globalAlpha = bowAlpha;
          ctx.strokeStyle = '#ffcb47'; ctx.lineWidth = Math.max(4.5, baseS * 0.058); ctx.lineCap = 'round';
          ctx.shadowColor = 'rgba(255,168,32,.92)'; ctx.shadowBlur = 16;
          const bendR = baseS * (0.98 - pull * 0.14);
          ctx.beginPath(); ctx.arc(-baseS * 0.34, 0, bendR, -Math.PI * 0.34, Math.PI * 0.34); ctx.stroke();
          const topX = -baseS * 0.34 + Math.cos(-Math.PI * 0.34) * bendR, topY = Math.sin(-Math.PI * 0.34) * bendR;
          const botX = -baseS * 0.34 + Math.cos(Math.PI * 0.34) * bendR, botY = Math.sin(Math.PI * 0.34) * bendR;
          const midX = (topX + botX) * 0.5 - pull * baseS * 0.44;
          const twang = released && shootT < 0.4 ? Math.sin(shootT * 65) * (1 - shootT / 0.4) * 12 : 0;
          ctx.strokeStyle = '#fffbeb'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(topX, topY); ctx.lineTo(midX + twang, 0); ctx.lineTo(botX, botY); ctx.stroke();
          // Arrow resting or shooting straight up-right out of the header!
          const aOff = released ? shootT * Math.max(width, height) * 1.15 : -pull * baseS * 0.44;
          ctx.save(); ctx.translate(aOff, 0);
          if (released) {
            ctx.strokeStyle = 'rgba(255,232,128,.65)'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(-baseS * 1.35, 0); ctx.lineTo(-baseS * 0.25, 0); ctx.stroke();
          }
          ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = Math.max(3, baseS * 0.036);
          ctx.beginPath(); ctx.moveTo(-baseS * 0.45, 0); ctx.lineTo(baseS * 0.95, 0); ctx.stroke();
          ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.moveTo(baseS * 1.14, 0); ctx.lineTo(baseS * 0.85, -baseS * 0.11); ctx.lineTo(baseS * 0.85, baseS * 0.11); ctx.closePath(); ctx.fill();
          drawDiamond(baseS * 1.14, 0, baseS * (0.12 + pull * 0.10), 0.95, [255,248,200], true);
          ctx.restore(); ctx.restore();
        } else {
          drawRamLineArt(cx, cy, baseS, Math.min(0.76, smoothFade((c - 3.2) / 5.4) * 0.72 * alphaScale), t);
        }
        return;
      }

      if (theme.mode === 'gada') {
        // Hanuman Jayanti cycle (8.2s): Golden Gada -> vanishes -> Flying Lord Hanuman line-art!
        const c = t % 8.2;
        if (c < 3.6) {
          const ga = smoothFade(c / 3.6) * 0.74 * alphaScale;
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.24 + Math.sin(t * 2) * 0.04); ctx.globalAlpha = ga;
          const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, baseS * 1.35);
          halo.addColorStop(0, 'rgba(255,198,64,.30)'); halo.addColorStop(1, 'rgba(255,102,22,0)');
          ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, baseS * 1.35, 0, Math.PI * 2); ctx.fill();
          ctx.shadowColor = 'rgba(255,136,24,.9)'; ctx.shadowBlur = 16;
          ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.roundRect(-baseS * 0.05, -baseS * 0.25, baseS * 0.10, baseS * 1.12, 6); ctx.fill();
          const mg = ctx.createRadialGradient(-baseS * 0.08, -baseS * 0.44, 4, 0, -baseS * 0.40, baseS * 0.34);
          mg.addColorStop(0, '#fff3b0'); mg.addColorStop(0.55, '#fbbf24'); mg.addColorStop(1, '#ea580c');
          ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(0, -baseS * 0.40, baseS * 0.30, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(255,250,220,.72)'; ctx.lineWidth = 1.6;
          for (let r = -2; r <= 2; r++) { ctx.beginPath(); ctx.ellipse(0, -baseS * 0.40, Math.abs(r)*baseS*0.09+4, baseS*0.29, 0, 0, Math.PI*2); ctx.stroke(); }
          ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.moveTo(0, -baseS * 0.90); ctx.lineTo(baseS * 0.09, -baseS * 0.68); ctx.lineTo(-baseS * 0.09, -baseS * 0.68); ctx.closePath(); ctx.fill();
          ctx.restore();
        } else {
          drawHanumanLineArt(cx, cy, baseS, Math.min(0.76, smoothFade((c - 3.6) / 4.6) * 0.72 * alphaScale), t);
        }
        return;
      }

      if (theme.mode === 'garba') {
        // Navratri cycle (8.6s):
        //   0.0-3.4s: Twin colorful Dandiya sticks swing IN, clack TWICE with spark bursts, vanish!
        //   3.4-8.6s: Maa Navdurga glowing crimson-gold vector line-art behind text!
        const c = t % 8.6;
        if (c < 3.4) {
          const da = smoothFade(c / 3.4) * 0.88 * alphaScale;
          // Two clack waves at ~0.9s and ~2.0s
          const beat = Math.abs(Math.sin((c / 3.4) * Math.PI * 2));
          const sep = beat * baseS * 0.56;
          ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha = da;
          ctx.lineWidth = Math.max(6, baseS * 0.085); ctx.lineCap = 'round';
          // Left Dandiya stick swinging inward
          ctx.save(); ctx.translate(-sep, 0); ctx.rotate(-0.48 + (1 - beat) * 0.25);
          ctx.strokeStyle = '#ff527b'; ctx.shadowColor = '#ff527b'; ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.moveTo(0, -baseS * 0.65); ctx.lineTo(0, baseS * 0.65); ctx.stroke();
          ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.4; ctx.setLineDash([6, 8]);
          ctx.beginPath(); ctx.moveTo(0, -baseS * 0.55); ctx.lineTo(0, baseS * 0.55); ctx.stroke();
          ctx.restore();
          // Right Dandiya stick swinging inward
          ctx.save(); ctx.translate(sep, 0); ctx.rotate(0.48 - (1 - beat) * 0.25);
          ctx.strokeStyle = '#ffb703'; ctx.shadowColor = '#ffb703'; ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.moveTo(0, -baseS * 0.65); ctx.lineTo(0, baseS * 0.65); ctx.stroke();
          ctx.strokeStyle = '#2ec4b6'; ctx.lineWidth = 2.4; ctx.setLineDash([6, 8]);
          ctx.beginPath(); ctx.moveTo(0, -baseS * 0.55); ctx.lineTo(0, baseS * 0.55); ctx.stroke();
          ctx.restore();
          // Golden clack spark burst right at collision!
          if (beat < 0.22) {
            const sb = 1 - beat / 0.22;
            drawDiamond(0, 0, baseS * (0.28 + sb * 0.42), sb, [255,244,160], true);
          }
          ctx.restore();
        } else {
          drawNavdurgaLineArt(cx, cy, baseS, Math.min(0.76, smoothFade((c - 3.4) / 5.2) * 0.72 * alphaScale));
        }
        return;
      }

      if (theme.mode === 'flute') {
        // Janmashtami cycle (8.2s): Bansuri + Mor Pankh -> vanishes -> Cute Bal Krishna line-art!
        const c = t % 8.2;
        if (c < 3.6) {
          const fa = smoothFade(c / 3.6) * 0.74 * alphaScale;
          ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha = fa;
          ctx.save(); ctx.translate(baseS * 0.26, -baseS * 0.14); ctx.rotate(0.48);
          const fg = ctx.createRadialGradient(0, -baseS * 0.32, 4, 0, -baseS * 0.32, baseS * 0.38);
          fg.addColorStop(0, '#ffd166'); fg.addColorStop(0.28, '#0284c7'); fg.addColorStop(0.58, '#10b981'); fg.addColorStop(1, 'rgba(16,185,129,0)');
          ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(0, -baseS * 0.32, baseS * 0.30, baseS * 0.44, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, baseS * 0.28); ctx.lineTo(0, -baseS * 0.56); ctx.stroke();
          ctx.restore();
          ctx.rotate(-0.22);
          ctx.fillStyle = '#fbbf24'; ctx.shadowColor = 'rgba(255,214,92,.85)'; ctx.shadowBlur = 14;
          ctx.beginPath(); ctx.roundRect(-baseS * 1.12, -baseS * 0.06, baseS * 2.24, baseS * 0.12, 10); ctx.fill();
          ctx.fillStyle = 'rgba(18,38,76,.62)';
          for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.arc(i * baseS * 0.22, 0, baseS * 0.028, 0, Math.PI * 2); ctx.fill(); }
          ctx.restore();
        } else {
          drawBalKrishnaLineArt(cx, cy, baseS, Math.min(0.76, smoothFade((c - 3.6) / 4.6) * 0.72 * alphaScale), t);
        }
        return;
      }

      if (theme.mode === 'rakhi') {
        // Redesigned RICH Raksha Bandhan: dual braided silk dori threads + pearl motis + layered ruby-gold Rakhi!
        ctx.save();
        ctx.globalAlpha = Math.min(0.84, 0.70 * alphaScale);
        // Upper & lower wavy silk braided dori threads spanning full width
        const drawDori = (yOff, col, w) => {
          ctx.strokeStyle = col; ctx.lineWidth = w;
          ctx.beginPath(); ctx.moveTo(0, cy + yOff + Math.sin(t * 1.6) * 5);
          for (let x = 0; x <= width; x += 28) ctx.lineTo(x, cy + yOff + Math.sin(x * 0.012 + t * 1.6) * 8);
          ctx.stroke();
        };
        drawDori(0, '#e11d48', 4.5);
        drawDori(5, '#fbbf24', 2.2);
        drawDori(-5, '#fda4af', 2.2);
        // Shimmering white pearl moti beads sliding along left & right thread!
        for (let i = -6; i <= 6; i++) {
          if (Math.abs(i) < 2) continue;
          const bx = cx + i * (m ? 34 : 52) + Math.sin(t * 1.8 + i) * 4;
          const by = cy + Math.sin(bx * 0.012 + t * 1.6) * 8;
          ctx.fillStyle = i % 2 === 0 ? '#fffbeb' : '#fde047';
          ctx.shadowColor = 'rgba(255,248,220,.9)'; ctx.shadowBlur = 8;
          ctx.beginPath(); ctx.arc(bx, by, i % 2 === 0 ? 5.5 : 4, 0, Math.PI * 2); ctx.fill();
        }
        // Richly layered rotating Rakhi medallion behind text!
        const r = Math.min(height * 0.40, 74) * (variant === 2 ? 1.12 : 1.0);
        ctx.translate(cx, cy); ctx.rotate(t * 0.22);
        // Outer scalloped crimson-rose lotus petals
        for (let i = 0; i < 16; i++) {
          ctx.save(); ctx.rotate((i / 16) * Math.PI * 2);
          ctx.fillStyle = i % 2 === 0 ? 'rgba(225,29,72,.58)' : 'rgba(251,113,133,.50)';
          ctx.beginPath(); ctx.ellipse(r * 0.72, 0, r * 0.28, r * 0.14, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        // Ring of 18 white glowing pearls (moti)
        ctx.fillStyle = '#fffbeb';
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2;
          ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54, 3.8, 0, Math.PI * 2); ctx.fill();
        }
        // Golden zari 8-point star + ruby gem center
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2); ctx.stroke();
        drawDiamond(0, 0, r * 0.42, 0.9, [253,224,71], true);
        const rg = ctx.createRadialGradient(-3, -3, 2, 0, 0, r * 0.22);
        rg.addColorStop(0, '#fecdd3'); rg.addColorStop(0.5, '#e11d48'); rg.addColorStop(1, '#881337');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, r * 0.20, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        return;
      }

      if (theme.mode === 'wheel') {
        const r = Math.min(height * 0.43, width * 0.24) * (variant === 2 ? 1.12 : (variant === 3 ? 0.85 : 1.0));
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.22);
        ctx.globalAlpha = Math.min(0.62, 0.44 * alphaScale);
        ctx.strokeStyle = '#fbbf24'; ctx.shadowColor = 'rgba(249,115,22,.85)'; ctx.shadowBlur = 14;
        ctx.lineWidth = Math.max(5, r * 0.09); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = Math.max(2, r * 0.035); ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.20, Math.sin(a) * r * 0.20);
          ctx.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96); ctx.stroke();
        }
        ctx.restore();
        return;
      }

      if (theme.mode === 'rangoli' || theme.mode === 'lotus') {
        if (theme.id === 'ganesh' || theme.id === 'gujaratinewyear') {
          // Morph Lotus Mandala -> Real Glowing Ganpati Bappa vector!
          const c = t % 8.4;
          if (c < 3.6) {
            const r = Math.min(height * 0.43, m ? 86 : 116) * (variant === 2 ? 1.14 : (variant === 3 ? 0.84 : 1.0));
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.20);
            ctx.globalAlpha = Math.min(0.60, smoothFade(c / 3.6) * 0.56 * alphaScale);
            for (let i = 0; i < 8; i++) {
              ctx.save(); ctx.rotate((i / 8) * Math.PI * 2);
              ctx.strokeStyle = rgba(palette[i % Math.min(3, palette.length)], 0.92); ctx.lineWidth = 2;
              ctx.beginPath(); ctx.ellipse(r * 0.56, 0, r * 0.42, r * 0.16, 0, 0, Math.PI * 2); ctx.stroke();
              ctx.restore();
            }
            ctx.strokeStyle = rgba(palette[0], 0.9); ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          } else {
            drawGaneshLineArt(cx, cy, baseS, Math.min(0.76, smoothFade((c - 3.6) / 4.8) * 0.72 * alphaScale));
          }
          return;
        }
        const r = Math.min(height * 0.43, m ? 86 : 116) * (variant === 2 ? 1.14 : (variant === 3 ? 0.84 : 1.0));
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.20);
        ctx.globalAlpha = Math.min(0.56, 0.38 * alphaScale);
        const petals = theme.mode === 'rangoli' ? 16 : 8;
        for (let i = 0; i < petals; i++) {
          ctx.save(); ctx.rotate((i / petals) * Math.PI * 2);
          ctx.strokeStyle = rgba(palette[i % Math.min(3, palette.length)], 0.92); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(r * 0.56, 0, r * 0.42, r * 0.16, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        ctx.strokeStyle = rgba(palette[0], 0.9); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        return;
      }

      if (theme.mode === 'kites') {
        const sx = cx, sy = height * 0.34, sr = variant === 2 ? 44 : 32;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, sr * 2.8);
        g.addColorStop(0, 'rgba(255,244,178,.34)'); g.addColorStop(0.5, 'rgba(255,172,54,.14)'); g.addColorStop(1, 'rgba(255,172,54,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, sr * 2.8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        if (!m && variant !== 3) {
          [[width * 0.08, 1], [width * 0.92, -1]].forEach(([fx, dir]) => {
            ctx.save(); ctx.translate(fx, height * 0.72); ctx.rotate(t * 0.8 * dir);
            ctx.strokeStyle = 'rgba(255,232,168,.55)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(-12, -20, 24, 40, 5); ctx.stroke();
            for (let y = -14; y <= 14; y += 5) { ctx.beginPath(); ctx.moveTo(-10, y); ctx.lineTo(10, y); ctx.stroke(); }
            ctx.restore();
          });
        }
        return;
      }

      if (theme.mode === 'prism') {
        const scale = variant === 2 ? 20 : (variant === 3 ? 13 : (m ? 14 : 18)), py = (m ? 16 : 20) + scale * 0.85;
        const sway = Math.sin(t * 1.15) * 0.08, rotY = t * 0.72, rotX = 0.24 + Math.sin(t * 0.8) * 0.08;
        const cy1 = Math.cos(rotY), sy1 = Math.sin(rotY), cx1 = Math.cos(rotX), sx1 = Math.sin(rotX);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const aura = ctx.createRadialGradient(cx, py, 0, cx, py, scale * 2.6);
        aura.addColorStop(0, 'rgba(255,246,206,.45)'); aura.addColorStop(0.5, rgba(palette[0], .20)); aura.addColorStop(1, rgba(palette[0], 0));
        ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(cx, py, scale * 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        const proj = CRYSTAL.verts.map(v => {
          const x1 = v[0]*cy1 - v[2]*sy1, z1 = v[0]*sy1 + v[2]*cy1;
          const y2 = v[1]*cx1 - z1*sx1, z2 = v[1]*sx1 + z1*cx1;
          return [cx + (x1*Math.cos(sway)-y2*Math.sin(sway))*scale, py + (x1*Math.sin(sway)+y2*Math.cos(sway))*scale, z2, x1, y2];
        });
        CRYSTAL.faces.map(f => {
          const a = proj[f.idx[0]], b = proj[f.idx[1]], c = proj[f.idx[2]];
          const nx = (b[4]-a[4])*(c[2]-a[2]) - (b[2]-a[2])*(c[4]-a[4]);
          const ny = (b[2]-a[2])*(c[3]-a[3]) - (b[3]-a[3])*(c[2]-a[2]);
          const nz = (b[3]-a[3])*(c[4]-a[4]) - (b[4]-a[4])*(c[3]-a[3]);
          const l = Math.max(0, (-0.36*nx - 0.56*ny + 0.74*nz) / (Math.hypot(nx,ny,nz)||1));
          return { a, b, c, z: (a[2]+b[2]+c[2])/3, l, tint: f.tint % palette.length };
        }).sort((p, q) => p.z - q.z).forEach(f => {
          const bs = palette[f.tint], mw = Math.pow(f.l, 2.2) * 0.76;
          ctx.beginPath(); ctx.moveTo(f.a[0], f.a[1]); ctx.lineTo(f.b[0], f.b[1]); ctx.lineTo(f.c[0], f.c[1]); ctx.closePath();
          ctx.fillStyle = `rgba(${Math.min(255,bs[0]*(0.48+f.l*0.56)+255*mw)|0},${Math.min(255,bs[1]*(0.48+f.l*0.56)+255*mw)|0},${Math.min(255,bs[2]*(0.48+f.l*0.56)+255*mw)|0},${f.z>-0.1?0.9:0.42})`;
          ctx.fill(); ctx.strokeStyle = `rgba(255,255,255,${f.l>0.6?0.72:0.24})`; ctx.lineWidth = 0.6; ctx.stroke();
        });
        return;
      }

      if (theme.mode === 'fullmoon') {
        const r = Math.min(height * 0.36, 70) * (variant === 2 ? 1.12 : (variant === 3 ? 0.82 : 1.0));
        ctx.save(); ctx.translate(cx, cy - 2);
        const halo = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 2.5);
        halo.addColorStop(0, 'rgba(255,252,226,.34)'); halo.addColorStop(0.45, 'rgba(191,219,254,.16)'); halo.addColorStop(1, 'rgba(191,219,254,0)');
        ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, r * 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(254,252,232,.36)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        return;
      }

      if (theme.mode === 'moon') {
        const r = Math.min(height * 0.32, 62) * (variant === 2 ? 1.12 : 0.94);
        ctx.save(); ctx.translate(cx, cy - 2);
        const halo = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 2.2);
        halo.addColorStop(0, 'rgba(255,232,150,.32)'); halo.addColorStop(1, 'rgba(255,232,150,0)');
        ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = Math.min(0.62, 0.44 * alphaScale);
        ctx.rotate(-0.35 + Math.sin(t * 0.9) * 0.05);
        ctx.fillStyle = '#ffe89c'; ctx.shadowColor = 'rgba(255,224,116,.85)'; ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.arc(0, 0, r, 0.38, Math.PI * 2 - 0.38); ctx.quadraticCurveTo(r * 0.1, 0, Math.cos(0.38)*r, Math.sin(0.38)*r); ctx.fill();
        drawDiamond(r * 0.72, -r * 0.25, 10, 0.9, [255, 255, 255], true);
        ctx.restore();
        return;
      }

      if (theme.mode === 'sunburst') {
        const r = Math.min(height * 0.42, 98);
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.22);
        const g = ctx.createRadialGradient(0, 0, 6, 0, 0, r * 1.6);
        g.addColorStop(0, 'rgba(255,251,210,.28)'); g.addColorStop(0.5, 'rgba(253,224,71,.14)'); g.addColorStop(1, 'rgba(245,158,11,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(254,240,138,${0.32 * alphaScale})`; ctx.lineWidth = 2.2;
        for (let i = 0; i < 16; i++) { ctx.rotate(Math.PI / 8); ctx.beginPath(); ctx.moveTo(r * 0.35, 0); ctx.lineTo(r * 1.12, 0); ctx.stroke(); }
        ctx.restore();
        return;
      }

      if (theme.mode === 'snow') {
        const r = Math.min(height * 0.36, 76);
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.18);
        ctx.globalAlpha = Math.min(0.46, 0.32 * alphaScale);
        ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2.4;
        for (let i = 0; i < 6; i++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r, 0);
          ctx.moveTo(r * 0.62, 0); ctx.lineTo(r * 0.80, -r * 0.18);
          ctx.moveTo(r * 0.62, 0); ctx.lineTo(r * 0.80, r * 0.18); ctx.stroke();
        }
        ctx.restore();
        return;
      }

      if (theme.mode === 'heart') {
        const s = Math.min(height * 0.38, 76) * (1 + Math.sin(t * 2.2) * 0.04);
        ctx.save(); ctx.translate(cx, cy + 12);
        ctx.strokeStyle = `rgba(255,158,188,${0.42 * alphaScale})`; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, s * 0.38);
        ctx.bezierCurveTo(-s, -s * 0.3, -s * 0.95, -s * 1.15, 0, -s * 0.45);
        ctx.bezierCurveTo(s * 0.95, -s * 1.15, s, -s * 0.3, 0, s * 0.38);
        ctx.closePath(); ctx.stroke(); ctx.restore();
      }
    }

    function drawGulalPowder(dt) {
      // STRICT source-over matte powder clouds + sharp pigment specks (looks like REAL Holi gulal!)
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      for (let i = gulalClouds.length - 1; i >= 0; i--) {
        const g = gulalClouds[i];
        g.life += dt;
        if (g.life >= g.maxLife) { gulalClouds.splice(i, 1); continue; }
        g.vx *= 0.955; g.vy = g.vy * 0.955 + 14 * dt;
        g.x += g.vx * dt; g.y += g.vy * dt; g.r += 14 * dt;
        const p = g.life / g.maxLife;
        const a = Math.sin(Math.min(1, p * 4) * Math.PI * 0.5) * (1 - p) * (variant === 2 ? 0.86 : 0.72);
        ctx.fillStyle = rgba(g.color, a);
        for (let l = 0; l < g.lobes.length; l++) {
          const lb = g.lobes[l];
          ctx.beginPath(); ctx.arc(g.x + lb.ox * g.r * 0.55, g.y + lb.oy * g.r * 0.55, g.r * lb.rs * 0.72, 0, Math.PI * 2); ctx.fill();
        }
      }
      for (let i = gulalSpecks.length - 1; i >= 0; i--) {
        const sp = gulalSpecks[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) { gulalSpecks.splice(i, 1); continue; }
        sp.vx *= 0.95; sp.vy = sp.vy * 0.95 + 48 * dt;
        sp.x += sp.vx * dt; sp.y += sp.vy * dt;
        const a = (1 - sp.life / sp.maxLife) * 0.95;
        ctx.fillStyle = rgba(sp.color, a);
        ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    function drawJapTexts(dt) {
      if (!cfg.showJap || !japItems.length) return;
      for (let i = 0; i < japItems.length; i++) {
        const j = japItems[i];
        j.age += dt; j.y += j.vy * dt;
        if (j.age >= j.life) { Object.assign(j, makeJapItem(i, japItems.length)); j.age = 0; continue; }
        const p = j.age / j.life;
        const alpha = Math.sin(p * Math.PI) * (variant === 2 ? 0.86 : (variant === 3 ? 0.56 : 0.72));
        if (alpha <= 0.02 || !j.text) continue;
        ctx.save(); ctx.translate(j.x, j.y); ctx.rotate(j.rot); ctx.globalAlpha = alpha;
        ctx.font = `800 ${Math.round(j.size)}px "Poppins", "Noto Sans Devanagari", "Noto Sans Gujarati", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.shadowColor = rgba(j.color, 0.90); ctx.shadowBlur = 12;
        ctx.fillStyle = rgba(j.color, 1); ctx.fillText(j.text, 0, 0);
        ctx.restore();
      }
    }

    function drawExtras(dt, t) {
      for (let i = extras.length - 1; i >= 0; i--) {
        const e = extras[i];
        if (e.kind === 'confetti') {
          e.y += e.vy * dt; e.swayPhase += 2.1 * dt; e.spin += e.spinSpeed * dt;
          if (e.y > height + 16) { Object.assign(e, makeExtra(false)); continue; }
          ctx.save(); ctx.translate(e.x + Math.sin(e.swayPhase) * e.swayAmp, e.y); ctx.rotate(e.spin * 0.5);
          const sx = Math.max(0.2, Math.abs(Math.cos(e.spin))); ctx.scale(sx, 1);
          ctx.fillStyle = rgba(sx > 0.9 ? [255,255,255] : e.color, e.alpha);
          ctx.fillRect(-e.w / 2, -e.h / 2, e.w, e.h); ctx.restore();
        } else if (e.kind === 'kite') {
          e.x += e.vx * dt; e.y += e.vy * dt + Math.sin(t * 2.2 + e.phase) * 0.35;
          if (e.x < -60 || e.x > width + 60 || e.y < -60 || e.y > height + 60) { Object.assign(e, makeExtra(false)); continue; }
          const s = e.size;
          ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(Math.sin(t * 2.4 + e.phase) * 0.16);
          ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = 0.85;
          ctx.beginPath(); ctx.moveTo(0, s * 0.1); ctx.quadraticCurveTo(e.vx > 0 ? -24 : 24, s * 3.5, e.vx > 0 ? -42 : 42, height + 60); ctx.stroke();
          ctx.fillStyle = rgba(e.color, 0.95); ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.84, 0); ctx.lineTo(0, s * 0.94); ctx.closePath(); ctx.fill();
          ctx.fillStyle = rgba(e.color2, 0.95); ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(-s * 0.84, 0); ctx.lineTo(0, s * 0.94); ctx.closePath(); ctx.fill();
          ctx.fillStyle = rgba(e.color, 0.95); ctx.beginPath(); ctx.moveTo(0, s * 0.90); ctx.lineTo(-s * 0.28, s * 1.32); ctx.lineTo(s * 0.28, s * 1.32); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = rgba(e.color2, 0.82); ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(0, s * 1.30); ctx.quadraticCurveTo(Math.sin(t * 4.5 + e.phase) * 14, s * 1.85, Math.sin(t * 3.2 + e.phase) * 18, s * 2.5); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,.76)'; ctx.lineWidth = 0.95;
          ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(0, s * 0.94); ctx.moveTo(-s * 0.84, 0); ctx.quadraticCurveTo(0, -s * 0.28, s * 0.84, 0); ctx.stroke();
          ctx.restore();
        } else if (e.kind === 'ember') {
          e.y += e.vy * dt; e.x += (e.vx + Math.sin(t * 2 + e.phase) * 9) * dt;
          if (e.y < -12) { Object.assign(e, makeExtra(false)); continue; }
          const flick = 0.55 + 0.45 * Math.sin(t * 4.5 + e.phase);
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 3.2);
          g.addColorStop(0, rgba([255,255,255], e.alpha * flick)); g.addColorStop(0.4, rgba(e.color, e.alpha * 0.65 * flick)); g.addColorStop(1, rgba(e.color, 0));
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else if (e.kind === 'mist' || e.kind === 'cloud') {
          e.x += e.vx * dt;
          if (e.x > width + e.w) { Object.assign(e, makeExtra(false)); continue; }
          ctx.save(); ctx.fillStyle = rgba([224,242,255], e.alpha);
          ctx.beginPath(); ctx.ellipse(e.x, e.y, e.w * 0.5, e.h * 0.5, 0, 0, Math.PI * 2);
          ctx.ellipse(e.x + e.w * 0.24, e.y + 4, e.w * 0.34, e.h * 0.42, 0, 0, Math.PI * 2);
          ctx.ellipse(e.x - e.w * 0.24, e.y + 4, e.w * 0.32, e.h * 0.38, 0, 0, Math.PI * 2);
          ctx.fill(); ctx.restore();
        } else if (e.kind === 'flower') {
          e.y += e.vy * dt; e.swayPhase += 1.6 * dt; e.rot += e.spin * dt;
          if (e.y > height + 20) { Object.assign(e, makeExtra(false)); continue; }
          ctx.save(); ctx.translate(e.x + Math.sin(e.swayPhase) * 14, e.y); ctx.rotate(e.rot);
          ctx.fillStyle = rgba(e.color, 0.88);
          for (let p = 0; p < 5; p++) { ctx.rotate((Math.PI * 2) / 5); ctx.beginPath(); ctx.ellipse(e.r * 0.65, 0, e.r * 0.58, e.r * 0.34, 0, 0, Math.PI * 2); ctx.fill(); }
          ctx.fillStyle = '#fffbeb'; ctx.beginPath(); ctx.arc(0, 0, e.r * 0.32, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else if (e.kind === 'lantern') {
          e.y += e.vy * dt; e.x += Math.sin(t * 1.1 + e.phase) * 8 * dt;
          if (e.y < -40) { Object.assign(e, makeExtra(false)); continue; }
          const s = e.size;
          ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(Math.sin(t + e.phase) * 0.06);
          const g = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 2.1);
          g.addColorStop(0, rgba([255,232,148], 0.55)); g.addColorStop(1, rgba(e.color, 0));
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, s * 2.1, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = rgba(e.color, 0.92); ctx.beginPath(); ctx.roundRect(-s * 0.55, -s * 0.72, s * 1.1, s * 1.44, 5); ctx.fill();
          ctx.fillStyle = 'rgba(255,252,224,.9)'; ctx.beginPath(); ctx.arc(0, s * 0.15, s * 0.28, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else if (e.kind === 'snow') {
          e.y += e.vy * dt; e.x += Math.sin(t * 1.4 + e.phase) * 14 * dt;
          if (e.y > height + 12) { Object.assign(e, makeExtra(false)); continue; }
          ctx.save(); ctx.fillStyle = rgba([255,255,255], e.alpha); ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        } else if (e.kind === 'rain') {
          e.y += e.speed * dt; e.x -= e.speed * 0.22 * dt;
          if (e.y > height + 24 || e.x < -30) { Object.assign(e, makeExtra(false)); continue; }
          ctx.save(); ctx.strokeStyle = rgba([214,242,255], e.alpha); ctx.lineWidth = 1.25; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - e.len * 0.22, e.y + e.len); ctx.stroke();
          ctx.restore();
        } else if (e.kind === 'heart') {
          e.y += e.vy * dt; e.x += Math.sin(t * 1.5 + e.phase) * 12 * dt;
          if (e.y < -24) { Object.assign(e, makeExtra(false)); continue; }
          drawHeart(e.x, e.y, e.size, e.color, e.alpha);
        } else if (e.kind === 'balloon') {
          e.y += e.vy * dt; e.x += Math.sin(t * 1.2 + e.phase) * 10 * dt;
          if (e.y < -36) { Object.assign(e, makeExtra(false)); continue; }
          const s = e.size;
          ctx.save(); ctx.translate(e.x, e.y);
          ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(0, s * 1.15); ctx.quadraticCurveTo(Math.sin(t*2+e.phase)*6, s*1.8, 0, s*2.4); ctx.stroke();
          ctx.fillStyle = rgba(e.color, 0.88);
          ctx.beginPath(); ctx.ellipse(0, 0, s * 0.86, s * 1.1, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.45)';
          ctx.beginPath(); ctx.ellipse(-s * 0.28, -s * 0.34, s * 0.2, s * 0.36, -0.35, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
    }

    function launchRocket(forceSide) {
      if (width < 120 || height < 80) return;
      const left = typeof forceSide === 'boolean' ? forceSide : Math.random() < 0.5;
      rockets.push({
        x: left ? width * (0.08 + Math.random() * 0.22) : width * (0.70 + Math.random() * 0.22),
        y: height + 8, vx: (Math.random() - 0.5) * 16, vy: -(height * 1.25 + Math.random() * 50),
        targetY: height * (0.20 + Math.random() * 0.30), color: palette[Math.floor(Math.random() * Math.min(4, palette.length))]
      });
    }

    function burstFirework(cx, cy, colorA, count) {
      const sp = width < 700 ? 48 : 66;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        const v = sp * (0.65 + Math.random() * 0.55);
        sparks.push({ x: cx, y: cy, px: cx, py: cy, vx: Math.cos(a)*v, vy: Math.sin(a)*v, life: 0, maxLife: 0.78 + Math.random()*0.45, color: i%3===0?[255,255,255]:colorA, size: 1.8+Math.random()*1.3 });
      }
      if (sparks.length > 200) sparks.splice(0, sparks.length - 200);
    }

    function spawnTouch(x, y, count) {
      if (theme.mode === 'holi') { spawnGulalBurst(x, y, randColor(), 4, 24); return; }
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2, v = 22 + Math.random() * 64;
        touchSparks.push({ x, y, vx: Math.cos(a)*v, vy: Math.sin(a)*v - 14, life: 0, maxLife: 0.48 + Math.random()*0.34, r: 2.2+Math.random()*3.2, color: randColor() });
      }
      if (touchSparks.length > 80) touchSparks.splice(0, touchSparks.length - 80);
    }

    function drawFrame(dt) {
      elapsed += dt;
      ctx.clearRect(0, 0, width, height);

      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < orbs.length; i++) {
        const o = orbs[i]; o.x += o.vx * dt; o.y += o.vy * dt;
        if (o.y < -o.r * 2) Object.assign(o, makeOrb(false));
        const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
        g.addColorStop(0, rgba(o.color, o.alpha)); g.addColorStop(0.55, rgba(o.color, o.alpha * 0.35)); g.addColorStop(1, rgba(o.color, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      if (theme.extraKind === 'gulal') {
        if (dt > 0 && !reducedMotion) {
          nextGulalIn -= dt;
          if (nextGulalIn <= 0) {
            const leftShot = Math.random() < 0.5;
            const sx = leftShot ? width * 0.14 : width * 0.86;
            const sy = height * (0.42 + Math.random() * 0.24);
            spawnGulalBurst(sx, sy, randColor(), width < 700 ? 6 : 10, width < 700 ? 32 : 52);
            // Secondary forceful bottom color throw!
            spawnGulalBurst(width * (0.20 + Math.random() * 0.60), height * 0.96, randColor(), width < 700 ? 3 : 5, width < 700 ? 16 : 26);
            nextGulalIn = (0.38 / Math.max(0.7, mult)) + Math.random() * 0.22;
          }
        }
        drawGulalPowder(dt);
      }

      if (theme.mode === 'rain' && dt > 0 && !reducedMotion) {
        nextRippleIn -= dt;
        if (nextRippleIn <= 0) {
          ripples.push({ x: Math.random() * width, y: height - 8 - Math.random() * 14, r: 2, maxR: 26 + Math.random() * 20 });
          nextRippleIn = 0.28 + Math.random() * 0.35;
        }
      }
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i]; rp.r += 34 * dt;
        if (rp.r >= rp.maxR) { ripples.splice(i, 1); continue; }
        ctx.save(); ctx.strokeStyle = rgba([214,242,255], (1 - rp.r / rp.maxR) * 0.45); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.28, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }

      drawTopDecor(elapsed);
      drawCenterpiece(elapsed, dt);
      drawExtras(dt, elapsed);
      drawJapTexts(dt);
      drawBottomDiyas(elapsed);

      for (let i = 0; i < sparkles.length; i++) {
        const s = sparkles[i]; s.phase += s.speed * dt;
        const w = 0.5 + 0.5 * Math.sin(s.phase);
        const center = s.x > width * 0.30 && s.x < width * 0.70;
        drawDiamond(s.x, s.y, s.r * (0.68 + w * 0.55), w * (center ? 0.34 : 0.86), s.color, s.eight);
      }

      const allowFireworks = (theme.fireworks || (variant === 2 && !['rain','fullmoon','holi','kites'].includes(theme.mode))) && variant !== 3;
      if (allowFireworks && !reducedMotion && dt > 0) {
        nextRocketIn -= dt;
        if (nextRocketIn <= 0) { launchRocket(); nextRocketIn = (1.6 / Math.max(0.7, mult)) + Math.random() * 1.1; }
      }
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = rockets.length - 1; i >= 0; i--) {
        const rk = rockets[i], py = rk.y; rk.x += rk.vx * dt; rk.y += rk.vy * dt;
        ctx.strokeStyle = rgba(rk.color, 0.9); ctx.lineWidth = 2.1; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(rk.x, py + 14); ctx.lineTo(rk.x, rk.y); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(rk.x, rk.y, 2, 0, Math.PI * 2); ctx.fill();
        if (rk.y <= rk.targetY) { burstFirework(rk.x, rk.y, rk.color, width < 700 ? 15 : 21); rockets.splice(i, 1); }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i]; sp.life += dt;
        if (sp.life >= sp.maxLife) { sparks.splice(i, 1); continue; }
        sp.px = sp.x; sp.py = sp.y; sp.vx *= 0.955; sp.vy = sp.vy * 0.955 + 52 * dt;
        sp.x += sp.vx * dt; sp.y += sp.vy * dt;
        const p = sp.life / sp.maxLife, a = (1 - p) * 0.94;
        ctx.strokeStyle = rgba(sp.color, a); ctx.lineWidth = Math.max(0.8, sp.size * (1 - p)); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sp.px, sp.py); ctx.lineTo(sp.x, sp.y); ctx.stroke();
      }
      for (let i = touchSparks.length - 1; i >= 0; i--) {
        const ts = touchSparks[i]; ts.life += dt;
        if (ts.life >= ts.maxLife) { touchSparks.splice(i, 1); continue; }
        ts.vx *= 0.94; ts.vy += 38 * dt; ts.x += ts.vx * dt; ts.y += ts.vy * dt;
        const a = 1 - ts.life / ts.maxLife;
        if (theme.mode === 'heart') drawHeart(ts.x, ts.y, ts.r * 1.9, ts.color, a);
        else drawDiamond(ts.x, ts.y, ts.r * (0.6 + a * 0.6), a, ts.color, false);
      }
      ctx.restore();
    }

    function resize() {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      if (reducedMotion) drawFrame(0);
    }

    function loop(ts) {
      if (destroyed || !visible || document.hidden || reducedMotion) { rafId = 0; return; }
      if (!lastTime) lastTime = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTime) / 1000));
      lastTime = ts;
      drawFrame(dt);
      rafId = window.requestAnimationFrame(loop);
    }

    const start = () => { if (!destroyed && !reducedMotion && !rafId && visible && !document.hidden) { lastTime = 0; rafId = window.requestAnimationFrame(loop); } };
    const stop = () => { if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; } };

    const onMove = (e) => {
      if (e.pointerType !== 'mouse') return;
      const now = performance.now(); if (now - lastPtr < 65) return; lastPtr = now;
      const r = host.getBoundingClientRect(); spawnTouch(e.clientX - r.left, e.clientY - r.top, 3);
    };
    const onDown = (e) => {
      if (e.target && e.target.closest('input,button,a,form')) return;
      const r = host.getBoundingClientRect(); spawnTouch(e.clientX - r.left, e.clientY - r.top, 12);
    };
    const onVis = () => { if (document.hidden) stop(); else start(); };
    if (!reducedMotion) {
      host.addEventListener('pointermove', onMove, { passive: true });
      host.addEventListener('pointerdown', onDown, { passive: true });
    }
    document.addEventListener('visibilitychange', onVis);

    let ro = null, io = null;
    if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(resize); ro.observe(host); }
    else window.addEventListener('resize', resize, { passive: true });
    if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver(es => { visible = Boolean(es[0] && es[0].isIntersecting); if (visible) start(); else stop(); }, { threshold: 0.01 });
      io.observe(host);
    }

    const timers = [];
    resize();
    if (!reducedMotion) {
      if ((theme.fireworks || (variant === 2 && !['rain','fullmoon','holi','kites'].includes(theme.mode))) && variant !== 3) {
        timers.push(window.setTimeout(() => { if (!destroyed && visible && !document.hidden) launchRocket(true); }, 260));
        timers.push(window.setTimeout(() => { if (!destroyed && visible && !document.hidden) launchRocket(false); }, 680));
      }
      start();
    }

    ACTIVE_INSTANCES.set(host, {
      destroy() {
        destroyed = true; stop(); timers.forEach(clearTimeout);
        if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
        if (io) io.disconnect();
        host.removeEventListener('pointermove', onMove);
        host.removeEventListener('pointerdown', onDown);
        document.removeEventListener('visibilitychange', onVis);
        langListeners.forEach(([el, fn]) => el.removeEventListener('click', fn));
      }
    });
  }

  window.FPL_CELEBRATION_ENGINE = { THEMES, STYLE_LABELS, DEFAULT_CONFIG, mount, unmount, normalizeConfig };

  async function bootPublic() {
    const hero = document.querySelector('body.home-page .hero');
    if (!hero) return;
    let initial = DEFAULT_CONFIG;
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) initial = normalizeConfig(JSON.parse(cached));
    } catch (_) {}
    mount(hero, initial);

    const client = window.supabaseClient;
    if (!client) return;
    try {
      const { data, error } = await client.from('site_settings').select('settings').eq('id', 1).maybeSingle();
      if (error || !data?.settings?.celebrationTheme) return;
      const remote = normalizeConfig(data.settings.celebrationTheme);
      const sigInit = JSON.stringify(initial), sigRemote = JSON.stringify(remote);
      try { localStorage.setItem(CACHE_KEY, sigRemote); } catch (_) {}
      if (sigRemote !== sigInit) mount(hero, remote);
    } catch (_) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootPublic, { once: true });
  else bootPublic();
})();
