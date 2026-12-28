/* ==========================================================================
   AI Artist Craft — Universal English / हिन्दी Language Engine
   Covers all 20 public pages:
   - Auto-adds the English / हिन्दी switch where missing in .site-controls
   - Instant client-side switching with exact English restoration (no reload)
   - Translates nav, footer, creator card, Home (incl. 12 FAQs & 4 steps),
     All Prompts, Category, Sapua (incl. 6 FAQs), Photo Prompt detail,
     Guides hub + 10 Guide articles (syncs guide-lang.js), Prompt Builder,
     Information / Contact / Track Complaint & Story pages.
   Note: User/Admin-authored database prompt text uses *_hi fields when set.
   ========================================================================== */
(() => {
  'use strict';

  const ORIG_TEXT = new WeakMap();
  const ORIG_PH = new WeakMap();

  const getLang = () => {
    try { return localStorage.getItem('fpl-language') === 'hi' ? 'hi' : 'en'; } catch { return 'en'; }
  };

  // Exact text replacement map (trimmed original English -> natural Hindi)
  const EXACT_HI = new Map([
    // Global brand / controls / nav
    ['AI PHOTO & VIDEO PROMPTS', 'AI फोटो और वीडियो प्रॉम्प्ट'],
    ['Menu', 'मेनू'],
    ['Home', 'होम'],
    ['Sapua Video Prompt', 'सपुआ वीडियो प्रॉम्प्ट'],
    ['Photo Prompt', 'फोटो प्रॉम्प्ट'],
    ['Prompt Builder', 'प्रॉम्प्ट बिल्डर'],
    ['Guides', 'गाइड्स'],
    ['Category', 'श्रेणी'],
    ['Complaint', 'शिकायत'],
    ['Complaint Form', 'शिकायत फ़ॉर्म'],
    ['Complaint Status', 'शिकायत स्थिति'],
    ['Loading categories…', 'श्रेणियाँ लोड हो रही हैं…'],
    ['← Back to Home', '← होम पर वापस जाएं'],
    ['Back to Home', 'होम पर वापस जाएं'],

    // Unified footer
    ['Free AI photo editing prompts, Sapua video prompts, interactive Prompt Builder, and practical EN/HI guides.', 'मुफ़्त AI फोटो एडिटिंग प्रॉम्प्ट, सपुआ वीडियो प्रॉम्प्ट, इंटरैक्टिव प्रॉम्प्ट बिल्डर और आसान हिन्दी/अंग्रेज़ी गाइड्स।'],
    ['Free AI photo editing prompts, Sapua video prompts, and practical guides.', 'मुफ़्त AI फोटो एडिटिंग प्रॉम्प्ट, सपुआ वीडियो प्रॉम्प्ट और उपयोगी गाइड्स।'],
    ['Information', 'जानकारी'],
    ['Support', 'सहायता'],
    ['Follow Us', 'हमें फ़ॉलो करें'],
    ['Follow us on', 'हमें फ़ॉलो करें'],
    ['Sapua Video Prompts', 'सपुआ वीडियो प्रॉम्प्ट'],
    ['All Photo Prompts', 'सभी फोटो प्रॉम्प्ट'],
    ['Free AI Photo Prompts', 'फ्री AI फोटो प्रॉम्प्ट'],
    ['About Us', 'हमारे बारे में'],
    ['Contact Us', 'संपर्क करें'],
    ['Privacy Policy', 'गोपनीयता नीति'],
    ['Terms & Conditions', 'नियम और शर्तें'],
    ['Disclaimer', 'अस्वीकरण'],
    ['DMCA', 'DMCA'],
    ['Complaint / Suggestion', 'शिकायत / सुझाव'],
    ['Track Complaint', 'शिकायत ट्रैक करें'],
    ['Email us', 'ईमेल करें'],
    ['Connect with us ↗', 'हमसे जुड़ें ↗'],
    ['Created & maintained by', 'निर्माता एवं संचालक:'],

    // Buttons & common labels
    ['Search', 'खोजें'],
    ['Get Prompt', 'प्रॉम्प्ट देखें'],
    ['Get Prompt →', 'प्रॉम्प्ट देखें →'],
    ['See All', 'सभी देखें'],
    ['See All ➜', 'सभी देखें ➜'],
    ['Click Here · View All', 'यहाँ क्लिक करें · सभी देखें'],
    ['Click Here · Open Tutorial', 'यहाँ क्लिक करें · ट्यूटोरियल खोलें'],
    ['Click Here · Open Builder', 'यहाँ क्लिक करें · बिल्डर खोलें'],
    ['Click Here · View Guide', 'यहाँ क्लिक करें · गाइड देखें'],
    ['Click Here · Browse Prompts', 'यहाँ क्लिक करें · प्रॉम्प्ट देखें'],
    ['Click Here · Google Flow Tutorial', 'यहाँ क्लिक करें · Google Flow ट्यूटोरियल'],
    ['Click Here · Prompt Builder Tool', 'यहाँ क्लिक करें · प्रॉम्प्ट बिल्डर टूल'],
    ['Jump to Prompt ↓', 'प्रॉम्प्ट पर जाएँ ↓'],
    ['How to Use Steps ↓', 'उपयोग के चरण ↓'],
    ['Copy Prompt', 'प्रॉम्प्ट कॉपी करें'],
    ['Copied!', 'कॉपी हो गया!'],
    ['See more', 'और देखें'],
    ['Show less', 'कम देखें'],
    ['NEW', 'नया'],
    ['No prompts matched your search. Try another word.', 'आपकी खोज से कोई प्रॉम्प्ट नहीं मिला। कोई दूसरा शब्द आज़माएँ।'],
    ['Loading prompts…', 'प्रॉम्प्ट लोड हो रहे हैं…'],
    ['Loading Sapua prompts…', 'सपुआ प्रॉम्प्ट लोड हो रहे हैं…'],
    ['Previous', 'पिछला'],
    ['Next', 'अगला'],

    // Creator card
    ['FOUNDER & CREATOR', 'संस्थापक और क्रिएटर'],
    ['AI Photo Editing Prompt Creator · Sapua Video Prompts · Bilingual AI Guides', 'AI फोटो एडिटिंग प्रॉम्प्ट क्रिएटर · सपुआ वीडियो प्रॉम्प्ट · हिन्दी/अंग्रेज़ी AI गाइड्स'],
    ['Contact Me ↗', 'मुझसे संपर्क करें ↗'],
    ['About Us →', 'हमारे बारे में →'],
    ['Why I Built AI Artist Craft', 'मैंने AI Artist Craft क्यों बनाया'],
    ['Hi, I am Dabhi Bharat from Gujarat, India. I created AI Artist Craft to make high-quality AI photo editing and Sapua video creation simple and free for everyone.', 'नमस्ते, मैं भारत के गुजरात से डाभी भरत हूँ। मैंने AI Artist Craft इसलिए बनाया ताकि सभी लोग आसानी से और मुफ़्त में बेहतरीन AI फोटो एडिटिंग और सपुआ वीडियो बना सकें।'],
    ['Many creators find great AI images on social media but struggle to write clear prompts that preserve natural faces, lighting, and clothing textures. Every prompt and English/Hindi guide on this website is carefully drafted, tested, and organized so beginners and professionals alike can get clean, realistic results in minutes.', 'कई क्रिएटर्स को सोशल मीडिया पर शानदार AI तस्वीरें तो दिखती हैं, लेकिन असली चेहरा, प्राकृतिक रोशनी और कपड़ों की बनावट बनाए रखने वाला सही प्रॉम्प्ट लिखने में दिक्कत आती है। इस वेबसाइट पर हर प्रॉम्प्ट और हिन्दी/अंग्रेज़ी गाइड को सावधानीपूर्वक टेस्ट और व्यवस्थित किया गया है ताकि शुरुआती और अनुभवी दोनों कुछ ही मिनटों में शानदार परिणाम पा सकें।'],

    // Home page — Hero, Trending, Sections
    ['Free Gemini Photo Editing Prompts', 'मुफ़्त Gemini फोटो एडिटिंग प्रॉम्प्ट'],
    ['Free Google Flow Video Prompts', 'मुफ़्त Google Flow वीडियो प्रॉम्प्ट'],
    ['New AI Trending Photo & Video Prompts Every Day — Copy And Paste For Gemini, ChatGPT, Flow AI And Other Creative Tools.', 'हर दिन नए ट्रेंडिंग AI फोटो और वीडियो प्रॉम्प्ट — Gemini, ChatGPT, Flow AI और अन्य क्रिएटिव टूल्स के लिए कॉपी-पेस्ट करें।'],
    ['Trending Prompt', 'ट्रेंडिंग प्रॉम्प्ट'],
    ['Sapua Video Prompt', 'सपुआ वीडियो प्रॉम्प्ट'],
    ['Explore the Sapua video collection and choose a prompt.', 'सपुआ वीडियो कलेक्शन देखें और अपना पसंदीदा प्रॉम्प्ट चुनें।'],
    ['Browse all popular photo prompts.', 'सभी लोकप्रिय फोटो प्रॉम्प्ट देखें।'],
    ['All Celebration Prompt', 'सभी समारोह प्रॉम्प्ट'],
    ['Birthday, Wedding, Festival, Engagement, Mehendi, All Prompts', 'जन्मदिन, शादी, त्योहार, सगाई, मेहंदी और सभी प्रॉम्प्ट'],
    ['Photo Editing Prompts', 'फोटो एडिटिंग प्रॉम्प्ट'],
    ['Portrait, Couple, Fashion, Saree and Creative Photo Prompts', 'पोर्ट्रेट, कपल, फ़ैशन, साड़ी और क्रिएटिव फोटो प्रॉम्प्ट'],
    ['New Prompts on AI ARTIST CRAFT', 'AI Artist Craft पर नए प्रॉम्प्ट'],
    ['New copy-paste prompts added regularly – celebrations, portraits, couples and creative trends.', 'नए कॉपी-पेस्ट प्रॉम्प्ट नियमित रूप से जोड़े जाते हैं — समारोह, पोर्ट्रेट, कपल और नए ट्रेंड्स।'],
    ['Sapua Video Prompts Collection', 'सपुआ वीडियो प्रॉम्प्ट कलेक्शन'],
    ['Free AI Photo Editing Prompts', 'मुफ़्त AI फोटो एडिटिंग प्रॉम्प्ट'],
    ['Explore photo editing prompts for portraits, couples, weddings and more.', 'पोर्ट्रेट, कपल, शादी और अन्य फोटो एडिटिंग प्रॉम्प्ट देखें।'],
    ['Free AI Video Prompts', 'मुफ़्त AI वीडियो प्रॉम्प्ट'],
    ['Copy video prompts for cinematic clips, reels and photo animation.', 'सिनेमैटिक क्लिप, रील्स और फोटो एनिमेशन के लिए वीडियो प्रॉम्प्ट कॉपी करें।'],

    // Home — How to Use
    ['SIMPLE STEPS · GREAT RESULTS', 'आसान चरण · बेहतरीन परिणाम'],
    ['How to Use Our Prompts', 'हमारे प्रॉम्प्ट का उपयोग कैसे करें'],
    ['How to Use These Prompts', 'इन प्रॉम्प्ट का उपयोग कैसे करें'],
    ['No Photoshop or editing experience needed. Follow these simple steps to create your image or video with an AI app.', 'किसी Photoshop या एडिटिंग अनुभव की ज़रूरत नहीं। AI ऐप से फोटो या वीडियो बनाने के लिए ये आसान चरण अपनाएँ।'],
    ['Copy a prompt', 'प्रॉम्प्ट कॉपी करें'],
    ['Choose a Prompt', 'प्रॉम्प्ट चुनें'],
    ['Open any prompt you like and use the Copy Prompt button to copy the complete instructions.', 'अपना पसंदीदा प्रॉम्प्ट खोलें और Copy Prompt बटन से पूरे निर्देश कॉपी करें।'],
    ['Open your AI app', 'अपना AI ऐप खोलें'],
    ['Get the Prompt', 'प्रॉम्प्ट खोलें'],
    ['Open Gemini, ChatGPT, Google Flow or another AI image or video generator.', 'Gemini, ChatGPT, Google Flow या कोई अन्य AI इमेज/वीडियो जनरेटर खोलें।'],
    ['Upload your photo', 'अपनी फोटो अपलोड करें'],
    ['When the prompt needs a reference, upload a clear, well-lit photo of your subject.', 'जब प्रॉम्प्ट को रेफरेंस फोटो चाहिए, तो साफ़ और अच्छी रोशनी वाली फोटो अपलोड करें।'],
    ['Paste & generate', 'पेस्ट करें और बनाएँ'],
    ['Copy and Create', 'कॉपी करें और बनाएँ'],
    ['Paste the prompt, press Generate or Send, review your result and save it.', 'प्रॉम्प्ट पेस्ट करें, Generate या Send दबाएँ, परिणाम देखें और सेव करें।'],

    // Home — Guides Strip
    ['AI Photo & Video Editing Guides', 'AI फोटो और वीडियो एडिटिंग गाइड्स'],
    ['Practical step-by-step tutorials to help you get sharper, more natural AI portraits and consistent Sapua videos.', 'असली जैसे AI पोर्ट्रेट और एक समान सपुआ वीडियो बनाने के लिए आसान स्टेप-बाय-स्टेप ट्यूटोरियल।'],
    ['Interactive Tool', 'इंटरैक्टिव टूल'],
    ['Custom AI Prompt Builder (Gemini, ChatGPT & Flow)', 'कस्टम AI प्रॉम्प्ट बिल्डर (Gemini, ChatGPT और Flow)'],
    ['Pick subject, fabric, lighting, lens, and ratio to build a tailored 6-part prompt live.', 'विषय, कपड़ा, रोशनी, लेंस और साइज चुनकर लाइव 6-भाग वाला प्रॉम्प्ट बनाएँ।'],
    ['Beginner Guide', 'शुरुआती गाइड'],
    ['Complete Beginner\'s Guide to Gemini Photo Editing Prompts', 'Gemini फोटो एडिटिंग प्रॉम्प्ट की पूरी शुरुआती गाइड'],
    ['Learn the 6-part prompt structure used for realistic, repeatable photo edits.', 'असली और बार-बार सही आने वाली एडिटिंग के लिए 6-भाग वाला प्रॉम्प्ट फ़ॉर्मूला सीखें।'],
    ['Identity Tips', 'चेहरा पहचान टिप्स'],
    ['How to Preserve Exact Face Identity in AI Portraits', 'AI पोर्ट्रेट में असली चेहरा एक जैसा कैसे रखें'],
    ['Choose stronger reference photos and stop AI tools from changing your face.', 'बेहतर रेफरेंस फोटो चुनें और AI को आपका चेहरा बदलने से रोकें।'],
    ['Photography', 'फ़ोटोग्राफ़ी'],
    ['Best Lighting, Lens & Camera Keywords', 'बेस्ट लाइटिंग, लेंस और कैमरा कीवर्ड्स'],
    ['Upgrade flat outputs into natural DSLR-style portraits with golden hour and 85mm depth.', 'गोल्डन आवर और 85mm डेप्थ से सामान्य फोटो को DSLR जैसी असली तस्वीर में बदलें।'],
    ['Video Workflow', 'वीडियो वर्कफ़्लो'],
    ['Create Consistent Sapua Videos with Google Flow', 'Google Flow से एक समान सपुआ वीडियो बनाएँ'],
    ['Anchor character references, pace 8–10 second clips, and polish sound effects.', 'कैरेक्टर रेफरेंस स्थिर रखें, 8–10 सेकंड की क्लिप बनाएँ और साउंड इफेक्ट्स जोड़ें।'],

    // Home — 12 FAQs
    ['HELP & INFORMATION', 'सहायता और जानकारी'],
    ['Frequently Asked Questions', 'अक्सर पूछे जाने वाले सवाल'],
    ['Find quick answers about using prompts, supported AI tools and the Sapua Collection.', 'प्रॉम्प्ट के उपयोग, समर्थित AI टूल्स और सपुआ कलेक्शन से जुड़े त्वरित उत्तर यहाँ पाएँ।'],
    ['What is AI ARTIST CRAFT?', 'AI ARTIST CRAFT क्या है?'],
    ['AI ARTIST CRAFT is an online platform where you can discover creative AI photo editing prompts, image generation ideas, and video creation prompts. Explore different categories, find your favourite style, and use ready-to-copy prompts to create amazing AI content.', 'AI ARTIST CRAFT एक ऑनलाइन प्लेटफ़ॉर्म है जहाँ आपको क्रिएटिव AI फोटो एडिटिंग प्रॉम्प्ट, इमेज आइडियाज़ और वीडियो प्रॉम्प्ट मिलते हैं। अलग-अलग श्रेणियाँ देखें, अपनी पसंदीदा स्टाइल चुनें और कॉपी-पेस्ट प्रॉम्प्ट से शानदार AI कंटेंट बनाएँ।'],
    ['How do I use prompts from AI ARTIST CRAFT?', 'मैं AI ARTIST CRAFT के प्रॉम्प्ट का उपयोग कैसे करूँ?'],
    ['Using our prompts is simple. Browse the website, select a prompt you like, click the Get Prompt button, copy the prompt, and paste it into your preferred AI tool. Follow the instructions provided with the prompt to create your result.', 'हमारे प्रॉम्प्ट इस्तेमाल करना बहुत आसान है। वेबसाइट देखें, पसंद आया प्रॉम्प्ट चुनें, Get Prompt बटन दबाएँ, प्रॉम्प्ट कॉपी करें और अपने पसंदीदा AI टूल में पेस्ट कर दें।'],
    ['Which AI tools can I use with these prompts?', 'इन प्रॉम्प्ट का उपयोग किन AI टूल्स में किया जा सकता है?'],
    ['Our prompts can be used with supported AI platforms such as ChatGPT, Google Gemini, and other AI image or video generation tools. Results may vary depending on the AI platform you choose.', 'हमारे प्रॉम्प्ट ChatGPT, Google Gemini और अन्य AI इमेज या वीडियो जनरेशन टूल्स में उपयोग किए जा सकते हैं। चुने गए प्लेटफ़ॉर्म के हिसाब से परिणाम अलग-अलग हो सकते हैं।'],
    ['Can I create AI photos using my own picture?', 'क्या मैं अपनी खुद की फोटो से AI फोटो बना सकता हूँ?'],
    ['Yes! Many of our photo editing prompts are designed to work with your uploaded photograph. Open your preferred AI tool, upload a clear photo, paste the prompt, and generate your new AI creation. Always check the individual prompt instructions.', 'हाँ! हमारे कई फोटो एडिटिंग प्रॉम्प्ट आपकी अपलोड की गई फोटो के साथ काम करने के लिए बनाए गए हैं। साफ़ फोटो अपलोड करें, प्रॉम्प्ट पेस्ट करें और नई तस्वीर बनाएँ।'],
    ['Does AI ARTIST CRAFT offer video creation prompts?', 'क्या AI ARTIST CRAFT पर वीडियो बनाने के प्रॉम्प्ट मिलते हैं?'],
    ['Yes! Explore our video prompt collections to discover creative ideas for AI-generated videos. You can use compatible prompts with supported AI video generation platforms and turn your ideas into engaging videos.', 'हाँ! हमारे वीडियो प्रॉम्प्ट कलेक्शन में आपको AI वीडियो बनाने के लिए क्रिएटिव आइडियाज़ और तैयार प्रॉम्प्ट मिलते हैं।'],
    ['What is the Sapua Collection?', 'सपुआ कलेक्शन क्या है?'],
    ['Sapua Collection is a special section featuring creative Sapua character video prompts. Discover funny situations, entertaining dialogues, different scenes, and storytelling ideas to create your own Sapua-style AI videos.', 'सपुआ कलेक्शन एक ख़ास सेक्शन है जिसमें सपुआ कैरेक्टर के मज़ेदार वीडियो प्रॉम्प्ट, डायलॉग और सीन आइडियाज़ मिलते हैं जिनसे आप अपने खुद के सपुआ-स्टाइल AI वीडियो बना सकते हैं।'],
    ['Do I need professional editing skills to use these prompts?', 'क्या इन प्रॉम्प्ट को इस्तेमाल करने के लिए प्रोफ़ेशनल एडिटिंग आनी ज़रूरी है?'],
    ['No professional photo editing or video editing experience is required. Our ready-to-use prompts help beginners and content creators explore AI creativity with simple copy-and-paste steps.', 'नहीं, किसी प्रोफ़ेशनल एडिटिंग अनुभव की ज़रूरत नहीं है। हमारे तैयार प्रॉम्प्ट से नए यूज़र्स भी आसान कॉपी-पेस्ट से क्रिएटिव परिणाम पा सकते हैं।'],
    ['Can I customize a prompt before generating an image or video?', 'क्या मैं फोटो या वीडियो बनाने से पहले प्रॉम्प्ट बदल सकता हूँ?'],
    ['Yes! You can modify the prompt according to your preferences. Change backgrounds, outfits, poses, locations, dialogues, or other creative details to get a result that matches your idea.', 'हाँ! आप अपनी पसंद के अनुसार बैकग्राउंड, कपड़े, पोज़, लोकेशन, डायलॉग या अन्य विवरण बदलकर अपना मनचाहा परिणाम पा सकते हैं।'],
    ['Why does my AI-generated result look different from the example?', 'मेरा AI परिणाम उदाहरण फोटो से अलग क्यों दिखता है?'],
    ['AI tools may interpret the same prompt differently. Your result can depend on the AI model, uploaded reference photo, prompt instructions, and generation settings. You can try adjusting the prompt or using another compatible AI tool.', 'अलग-अलग AI टूल्स एक ही प्रॉम्प्ट को थोड़ा अलग तरीके से समझ सकते हैं। परिणाम AI मॉडल, रेफरेंस फोटो और सेटिंग्स पर निर्भर करता है।'],
    ['Do I need to create an account to use the website?', 'क्या वेबसाइट उपयोग करने के लिए अकाउंट बनाना ज़रूरी है?'],
    ['You can browse the available prompt collections directly on AI ARTIST CRAFT. Please check the website\'s current access requirements for individual features.', 'आप AI ARTIST CRAFT पर उपलब्ध प्रॉम्प्ट सीधे ब्राउज़ और उपयोग कर सकते हैं।'],
    ['How often are new prompts added?', 'नए प्रॉम्प्ट कितनी बार जोड़े जाते हैं?'],
    ['Explore our growing collection of creative prompts and visit the website regularly to discover new ideas, styles, and AI content inspiration.', 'हमारे बढ़ते प्रॉम्प्ट कलेक्शन को देखते रहें और नए आइडियाज़ व ट्रेंड्स के लिए नियमित रूप से वेबसाइट पर आते रहें।'],
    ['Is AI ARTIST CRAFT affiliated with Google or OpenAI?', 'क्या AI ARTIST CRAFT का Google या OpenAI से कोई आधिकारिक संबंध है?'],
    ['AI ARTIST CRAFT is an independent AI prompt collection platform. It is not officially affiliated with, sponsored by, or endorsed by Google, OpenAI, or other AI service providers. The names of third-party platforms are used only to describe compatibility.', 'AI ARTIST CRAFT एक स्वतंत्र AI प्रॉम्प्ट प्लेटफ़ॉर्म है। इसका Google, OpenAI या अन्य AI कंपनियों से कोई आधिकारिक संबंध नहीं है। उनके नाम केवल उपयोग की सुविधा बताने के लिए दिए गए हैं।'],
    ['Follow Us on Social Media', 'सोशल मीडिया पर हमें फ़ॉलो करें'],
    ['Connect with AI ARTIST CRAFT on your favourite platforms.', 'अपने पसंदीदा प्लेटफ़ॉर्म पर AI Artist Craft से जुड़ें।'],

    // All Prompts page
    ['EXPLORE ALL PHOTO PROMPTS', 'सभी फोटो प्रॉम्प्ट देखें'],
    ['Browse every published AI photo prompt in one place.', 'सभी प्रकाशित AI फोटो प्रॉम्प्ट एक ही जगह देखें।'],
    ['Browse every published free AI photo editing prompt to copy and paste for Gemini and ChatGPT.', 'Gemini और ChatGPT के लिए कॉपी-पेस्ट करने योग्य सभी प्रकाशित फ्री AI फोटो एडिटिंग प्रॉम्प्ट यहाँ देखें।'],
    ['EXPLORE CELEBRATION PROMPTS', 'सभी समारोह प्रॉम्प्ट देखें'],
    ['All Celebration Prompts', 'सभी समारोह प्रॉम्प्ट'],
    ['Birthday, Baby Birthday, Wedding, Festival, Engagement and Mehendi prompts only.', 'केवल जन्मदिन, बेबी बर्थडे, शादी, त्योहार, सगाई और मेहंदी प्रॉम्प्ट।'],

    // Category page
    ['Category Prompts', 'श्रेणी प्रॉम्प्ट'],
    ['Browse prompts in this category.', 'इस श्रेणी के सभी प्रॉम्प्ट देखें।'],

    // Sapua page
    ['EXPLORE THE COLLECTION', 'कलेक्शन देखें'],
    ['Choose a card to watch its example video, download the character reference photo, and copy its ready-to-use Google Flow prompt.', 'उदाहरण वीडियो देखने, कैरेक्टर रेफरेंस फोटो डाउनलोड करने और Google Flow प्रॉम्प्ट कॉपी करने के लिए कोई भी कार्ड चुनें।'],
    ['GOOGLE FLOW · STEP BY STEP', 'Google Flow · चरण दर चरण'],
    ['How to Use Sapua Video Prompts', 'सपुआ वीडियो प्रॉम्प्ट का उपयोग कैसे करें'],
    ['Follow these 6 clear steps to create consistent, funny 9:16 Sapua videos with Google Flow AI using the character reference photo.', 'कैरेक्टर रेफरेंस फोटो से Google Flow AI में मज़ेदार 9:16 सपुआ वीडियो बनाने के लिए ये 6 आसान चरण अपनाएँ।'],
    ['Follow these 6 clear steps to turn the character photo and copy-paste script into a crisp 9:16 Sapua video with Google Flow AI.', 'कैरेक्टर फोटो और स्क्रिप्ट से शानदार 9:16 सपुआ वीडियो बनाने के लिए ये 6 आसान चरण अपनाएँ।'],
    ['Quick Quality & Editing Checklist Before Publishing', 'पब्लिश करने से पहले त्वरित गुणवत्ता चेकलिस्ट'],
    ['Quick Quality & Publishing Tips', 'त्वरित गुणवत्ता और पब्लिशिंग टिप्स'],
    ['SAPUA CREATOR GUIDE · EN & हिन्दी', 'सपुआ क्रिएटर गाइड · हिन्दी और अंग्रेज़ी'],
    ['About the Sapua Video Prompt Collection', 'सपुआ वीडियो प्रॉम्प्ट कलेक्शन के बारे में'],
    ['LEARN & CUSTOMIZE', 'सीखें और कस्टमाइज़ करें'],
    ['Helpful Guides & Creative Tools', 'उपयोगी गाइड्स और क्रिएटिव टूल्स'],
    ['Sapua Google Flow Tutorial', 'सपुआ Google Flow ट्यूटोरियल'],
    ['Full step-by-step workflow for character consistency, pacing, and audio polish.', 'कैरेक्टर एकरूपता, पेसिंग और ऑडियो एडिटिंग की पूरी स्टेप-बाय-स्टेप विधि।'],
    ['Interactive Prompt Builder', 'इंटरैक्टिव प्रॉम्प्ट बिल्डर'],
    ['Build custom Sapua-style video or photo prompts with ratio and lighting controls.', 'रेशियो और लाइटिंग कंट्रोल के साथ कस्टम सपुआ वीडियो या फोटो प्रॉम्प्ट बनाएँ।'],
    ['Aspect Ratio Cheat Sheet', 'आस्पेक्ट रेशियो गाइड'],
    ['Understand 9:16 safe margins for Reels, YouTube Shorts, and WhatsApp Status.', 'Reels, YouTube Shorts और WhatsApp Status के लिए 9:16 सेफ़ एरिया समझें।'],
    ['Browse our full collection of copy-paste Gemini and ChatGPT photo editing prompts.', 'Gemini और ChatGPT फोटो एडिटिंग प्रॉम्प्ट का पूरा कलेक्शन देखें।'],
    ['HELP & ANSWERS', 'सहायता और उत्तर'],
    ['Sapua Video Prompts FAQ', 'सपुआ वीडियो प्रॉम्प्ट के सामान्य सवाल'],
    ['What are Sapua video prompts?', 'सपुआ वीडियो प्रॉम्प्ट क्या हैं?'],
    ['Sapua video prompts are structured 9:16 AI video generation scripts designed around the consistent green-and-yellow Sapua character. Pair each prompt with the reference photo in Google Flow or another compatible video generator.', 'सपुआ वीडियो प्रॉम्प्ट हरे और पीले सपुआ कैरेक्टर के लिए बनाई गई 9:16 AI वीडियो स्क्रिप्ट हैं। इन्हें Google Flow में रेफरेंस फोटो के साथ उपयोग करें।'],
    ['Which aspect ratio and duration work best for Sapua clips?', 'सपुआ क्लिप के लिए कौन सा रेशियो और समय सबसे अच्छा है?'],
    ['Vertical 9:16 format with 8 to 10 seconds per clip gives the cleanest motion for Instagram Reels, YouTube Shorts, and WhatsApp Status without cutting off the character.', 'Instagram Reels, YouTube Shorts और WhatsApp Status के लिए वर्टिकल 9:16 और 8–10 सेकंड की क्लिप सबसे साफ़ परिणाम देती है।'],
    ['How do I keep the Sapua character looking identical across multiple videos?', 'कई वीडियो में सपुआ कैरेक्टर को एक जैसा कैसे रखें?'],
    ['Upload the exact same Sapua character reference photo for every generation, include the identity-lock sentence describing the green body, yellow belly, and expressive eyes, and change only the scene, action, and camera angle.', 'हर बार एक ही सपुआ रेफरेंस फोटो अपलोड करें, कैरेक्टर पहचान वाली लाइन वैसी ही रखें और केवल सीन, एक्शन या कैमरा एंगल बदलें।'],
    ['Do I need paid editing software to finish a Sapua video?', 'क्या सपुआ वीडियो पूरा करने के लिए पेड एडिटिंग ऐप चाहिए?'],
    ['No. After generating the clip in Google Flow, you can combine scenes, trim pauses, and add light sound effects or captions in any free mobile video editor.', 'नहीं। Google Flow से क्लिप बनाने के बाद किसी भी मुफ़्त मोबाइल ऐप में सीन जोड़ें, खाली समय काटें और साउंड/कैप्शन डालें।'],
    ['Can I customize the dialogues or locations inside a Sapua prompt?', 'क्या मैं सपुआ प्रॉम्प्ट में डायलॉग या लोकेशन बदल सकता हूँ?'],
    ['Yes. Keep the core character identity lines untouched and edit only one variable at a time—such as the background location, prop, reaction, or dialogue line.', 'हाँ। कैरेक्टर पहचान वाली लाइनें न बदलें और एक बार में केवल एक चीज़—जैसे लोकेशन, प्रॉप, रिएक्शन या डायलॉग—बदलें।'],
    ['Is AI Artist Craft affiliated with Google Flow?', 'क्या AI Artist Craft का Google Flow से कोई संबंध है?'],
    ['No. AI Artist Craft is an independent prompt library and educational guide website. Third-party tool names are used only to describe compatibility.', 'नहीं। AI Artist Craft एक स्वतंत्र प्रॉम्प्ट लाइब्रेरी और गाइड वेबसाइट है। तीसरे पक्ष के नाम केवल जानकारी के लिए दिए गए हैं।'],
    ['SAPUA VIDEO PROMPT', 'सपुआ वीडियो प्रॉम्प्ट'],
    ['Prompt Details', 'प्रॉम्प्ट विवरण'],
    ['Download Sapua Photo', 'सपुआ फोटो डाउनलोड करें'],
    ['Character Photo', 'कैरेक्टर फोटो'],
    ['QUICK SPECS & COMPATIBILITY', 'मुख्य विवरण और संगतता'],
    ['Prompt Specifications', 'प्रॉम्प्ट स्पेसिफिकेशन'],
    ['ABOUT THIS PROMPT', 'इस प्रॉम्प्ट के बारे में'],
    ['About & Complete Guide', 'परिचय और पूरी गाइड'],
    ['READY TO COPY', 'कॉपी करने के लिए तैयार'],
    ['Video Prompt', 'वीडियो प्रॉम्प्ट'],
    ['KEEP EXPLORING', 'और देखें'],
    ['More Sapua Video Prompts', 'अन्य सपुआ वीडियो प्रॉम्प्ट'],

    // Photo prompt detail
    ['More Photo Prompts', 'अन्य फोटो प्रॉम्प्ट'],
    ['Prompt', 'प्रॉम्प्ट'],
    ['Back', 'वापस'],
    ['New to AI photo editing? Read our complete step-by-step guides:', 'AI फोटो एडिटिंग में नए हैं? हमारी पूरी स्टेप-बाय-स्टेप गाइड्स पढ़ें:'],
    ['Beginner\'s Gemini Guide (EN/HI) →', 'शुरुआती Gemini गाइड (हिन्दी/EN) →'],
    ['Keep Exact Face Identity →', 'असली चेहरा एक जैसा रखें →'],
    ['Fix Face & Hand Errors →', 'चेहरे व हाथ की गलतियाँ सुधारें →'],
    ['Try Prompt Builder Tool →', 'प्रॉम्प्ट बिल्डर टूल आज़माएँ →'],
    ['Install App', 'ऐप इंस्टॉल करें'],
    ['On iPhone: tap Share (↑) → Add to Home Screen.', 'iPhone पर: Share (↑) → Add to Home Screen दबाएँ।'],
    ['Open your browser menu (⋮) → Install app or Add to Home Screen.', 'ब्राउज़र मेनू (⋮) → Install app या Add to Home Screen चुनें।'],
    ['Add AI Artist Craft App', 'AI Artist Craft ऐप जोड़ें'],
    ['Quick home screen shortcut — free & fast.', 'होम स्क्रीन पर तेज़ शॉर्टकट — बिल्कुल मुफ़्त।'],
    ['Install', 'इंस्टॉल'],

    // Guides hub & articles
    ['ORIGINAL TUTORIALS & LEARNING HUB', 'मूल ट्यूटोरियल और लर्निंग हब'],
    ['Copy-pasting a prompt is only the first step. These practical bilingual (English & हिन्दी) guides explain how lighting, composition, reference photos, aspect ratios, and iterative editing work together so your AI portraits and Sapua videos look clean, natural, and true to the original subject.', 'प्रॉम्प्ट कॉपी करना केवल पहला कदम है। ये आसान हिन्दी और अंग्रेज़ी गाइड्स आपको लाइटिंग, कंपोज़िशन, रेफरेंस फोटो और आस्पेक्ट रेशियो की पूरी समझ देती हैं ताकि आपके AI पोर्ट्रेट और सपुआ वीडियो बिल्कुल असली और साफ़ बनें।'],
    ['Formatting', 'फ़ॉर्मेटिंग'],
    ['Troubleshooting', 'समस्या समाधान'],
    ['Traditional Style', 'पारंपरिक स्टाइल'],
    ['Couples & Weddings', 'कपल और शादी'],
    ['Creative Effects', 'क्रिएटिव इफ़ेक्ट्स'],
    ['Safety & Ethics', 'सुरक्षा और नीति'],
    ['Recommended Next Guides', 'अगली उपयोगी गाइड्स'],
    ['Read guide →', 'गाइड पढ़ें →'],

    // Prompt Builder
    ['1. Customize Your Prompt', '1. अपना प्रॉम्प्ट तैयार करें'],
    ['2. Your Custom Prompt', '2. आपका कस्टम प्रॉम्प्ट'],
    ['Prompt Type', 'प्रॉम्प्ट का प्रकार'],
    ['Subject / Scene Preset', 'विषय / सीन चुनें'],
    ['Outfit, Fabric & Color Details', 'कपड़े, फैब्रिक और रंग'],
    ['Location / Background Environment', 'लोकेशन / बैकग्राउंड'],
    ['Lighting Setup', 'लाइटिंग सेटअप'],
    ['Lens & Camera Style', 'लेंस और कैमरा स्टाइल'],
    ['Expression / Motion Mood', 'भाव / मोशन मूड'],
    ['Aspect Ratio', 'आस्पेक्ट रेशियो'],
    ['Video Duration', 'वीडियो की लंबाई'],
    ['Optional Custom Detail', 'अतिरिक्त विवरण (वैकल्पिक)'],
    ['Output Language', 'आउटपुट भाषा'],
    ['6-Part Structure Breakdown', '6-भाग संरचना का विवरण'],
    ['Randomize', 'रैंडम चुनें'],
    ['Reset', 'रीसेट करें'],

    // Information / Contact / Track Complaint / Story
    ['Already submitted a complaint?', 'क्या आपने पहले ही शिकायत दर्ज की है?'],
    ['Use your complaint number and email address to check its latest status and our reply.', 'ताज़ा स्थिति और हमारा जवाब देखने के लिए अपना शिकायत नंबर और ईमेल दर्ज करें।'],
    ['Track Your Complaint', 'अपनी शिकायत ट्रैक करें'],
    ['Complaint or suggestion', 'शिकायत या सुझाव'],
    ['Send us a message. Our team will review it in the admin panel.', 'हमें संदेश भेजें। हमारी टीम इसे देखकर जवाब देगी।'],
    ['Your name', 'आपका नाम'],
    ['Email address', 'ईमेल पता'],
    ['Email Address', 'ईमेल पता'],
    ['Subject', 'विषय'],
    ['Message', 'संदेश'],
    ['Submit Complaint', 'शिकायत भेजें'],
    ['CUSTOMER SUPPORT', 'ग्राहक सहायता'],
    ['Enter the complaint number sent to your email and the same email address used when submitting the complaint.', 'अपने ईमेल पर मिला शिकायत नंबर और शिकायत करते समय दिया गया वही ईमेल पता दर्ज करें।'],
    ['Complaint Number', 'शिकायत नंबर'],
    ['Check Status', 'स्थिति जाँचें'],
    ['AI Story Prompts', 'AI स्टोरी प्रॉम्प्ट'],
    ['Coming Soon! We are preparing creative AI story prompts for you. Please check back soon.', 'जल्द आ रहा है! हम आपके लिए क्रिएटिव AI स्टोरी प्रॉम्प्ट तैयार कर रहे हैं। कृपया जल्द वापस देखें।'],
    ['Direct Support Email', 'सीधा सहायता ईमेल'],
    ['Copyright, Attribution & DMCA', 'कॉपीराइट, श्रेय और DMCA'],
    ['Suggest a Prompt or Guide', 'नया प्रॉम्प्ट या गाइड सुझाएँ']
  ]);

  // Dynamic pattern translations (counts, read time, spec prefixes)
  const PATTERNS_HI = [
    [/^Showing\s+(\d+)[–-](\d+)\s+of\s+(\d+)\s+photo prompts$/i, (_, a, b, c) => `${c} में से ${a}–${b} फोटो प्रॉम्प्ट दिख रहे हैं`],
    [/^Showing\s+(\d+)[–-](\d+)\s+of\s+(\d+)\s+prompts$/i, (_, a, b, c) => `${c} में से ${a}–${b} प्रॉम्प्ट दिख रहे हैं`],
    [/^No published photo prompts found\.$/i, () => 'कोई प्रकाशित फोटो प्रॉम्प्ट नहीं मिला।'],
    [/^(\d+)\s+min read$/i, (_, m) => `${m} मिनट पढ़ें`],
    [/^(\d+)\s+words$/i, (_, w) => `${w} शब्द`],
    [/^(\d+)\s+prompts$/i, (_, n) => `${n} प्रॉम्प्ट`],
    [/^Type:\s*/i, () => 'प्रकार: '],
    [/^Format:\s*/i, () => 'फ़ॉर्मेट: '],
    [/^Duration:\s*/i, () => 'समय: '],
    [/^Reference Photo:\s*/i, () => 'रेफरेंस फोटो: '],
    [/^Compatible Tools:\s*/i, () => 'समर्थित टूल्स: '],
    [/^Prompt Length:\s*/i, () => 'प्रॉम्प्ट लंबाई: '],
    [/^Best Platforms:\s*/i, () => 'बेस्ट प्लेटफ़ॉर्म: '],
    [/^Audio & Dialogue:\s*/i, () => 'ऑडियो और डायलॉग: '],
    [/^Skill Level:\s*/i, () => 'स्तर: '],
    [/^Recommended Export:\s*/i, () => 'सुझाया गया एक्सपोर्ट: ']
  ];

  // Input placeholder translations
  const PLACEHOLDERS_HI = new Map([
    ['Search Couple, Saree, Cartoon, Festival Prompts...', 'कपल, साड़ी, कार्टून, त्योहार के प्रॉम्प्ट खोजें…'],
    ['Search prompts by title or category...', 'नाम या श्रेणी से प्रॉम्प्ट खोजें…']
  ]);

  function translateString(str) {
    const trimmed = str.trim();
    if (!trimmed) return null;
    if (EXACT_HI.has(trimmed)) return EXACT_HI.get(trimmed);
    for (const [re, fn] of PATTERNS_HI) {
      if (re.test(trimmed)) return trimmed.replace(re, fn);
    }
    return null;
  }

  function translateTextNode(node, toHindi) {
    if (!node || node.nodeType !== 3) return;
    if (node.parentElement && node.parentElement.closest('script, style, pre, textarea, code, .language-switch, .bilingual-always, #sapuaPromptText, #promptText, .prompt-code')) return;
    const raw = node.nodeValue;
    if (!raw || !raw.trim()) return;
    if (toHindi) {
      if (!ORIG_TEXT.has(node)) ORIG_TEXT.set(node, raw);
      const base = ORIG_TEXT.get(node);
      const hit = translateString(base);
      if (hit !== null) {
        const lead = base.match(/^\s*/)[0];
        const trail = base.match(/\s*$/)[0];
        node.nodeValue = lead + hit + trail;
      }
    } else if (ORIG_TEXT.has(node)) {
      node.nodeValue = ORIG_TEXT.get(node);
    }
  }

  function walkAndTranslate(root, toHindi) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      translateTextNode(node, toHindi);
    }
    root.querySelectorAll('input[placeholder], textarea[placeholder]').forEach(el => {
      if (toHindi) {
        if (!ORIG_PH.has(el)) ORIG_PH.set(el, el.getAttribute('placeholder') || '');
        const base = ORIG_PH.get(el);
        if (PLACEHOLDERS_HI.has(base)) el.setAttribute('placeholder', PLACEHOLDERS_HI.get(base));
      } else if (ORIG_PH.has(el)) {
        el.setAttribute('placeholder', ORIG_PH.get(el));
      }
    });
  }

  function ensureLanguageSwitch() {
    document.querySelectorAll('.home-topbar, .detail-topbar, .content-page-header').forEach(header => {
      if (header.querySelector('.language-switch')) return;
      let controls = header.querySelector('.site-controls');
      if (!controls) {
        controls = document.createElement('div');
        controls.className = 'site-controls';
        controls.setAttribute('aria-label', 'Website display settings');
        header.appendChild(controls);
      }
      const wrap = document.createElement('div');
      wrap.className = 'language-switch';
      wrap.setAttribute('role', 'group');
      wrap.setAttribute('aria-label', 'Choose website language');
      wrap.innerHTML =
        '<button type="button" class="language-option" data-language="en" aria-pressed="true">English</button>' +
        '<button type="button" class="language-option" data-language="hi" aria-pressed="false">हिन्दी</button>';
      controls.insertBefore(wrap, controls.firstChild);
    });
  }

  function syncButtons(lang) {
    document.querySelectorAll('[data-language]').forEach(btn => {
      const active = btn.dataset.language === lang;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function syncGuideArticleToggle(lang) {
    const bar = document.querySelector('.lang-filter-bar');
    if (!bar) return;
    const targetMode = lang === 'hi' ? 'hi' : 'both';
    const btn = bar.querySelector(`[data-guide-lang="${targetMode}"]`);
    if (btn && !btn.classList.contains('active')) btn.click();
  }

  function applyGlobalLanguage(language, syncGuide = false) {
    const lang = language === 'hi' ? 'hi' : 'en';
    const toHindi = lang === 'hi';
    document.documentElement.lang = lang;
    try { localStorage.setItem('fpl-language', lang); } catch {}
    ensureLanguageSwitch();
    syncButtons(lang);
    walkAndTranslate(document.body, toHindi);
    if (syncGuide) syncGuideArticleToggle(lang);
  }

  window.FPLGetLanguage = getLang;
  window.FPLApplyGlobalLanguage = applyGlobalLanguage;

  // Capture clicks on ALL [data-language] buttons across all 20 public pages
  document.addEventListener('click', event => {
    const btn = event.target.closest && event.target.closest('[data-language]');
    if (!btn) return;
    const lang = btn.dataset.language === 'hi' ? 'hi' : 'en';
    try { localStorage.setItem('fpl-language', lang); } catch {}
    // Run immediately + after page-specific handlers (app.js / detail.js) re-render
    applyGlobalLanguage(lang, true);
    setTimeout(() => applyGlobalLanguage(lang, false), 60);
    setTimeout(() => applyGlobalLanguage(lang, false), 350);
    setTimeout(() => applyGlobalLanguage(lang, false), 1000);
  }, true);

  const boot = () => {
    ensureLanguageSwitch();
    const lang = getLang();
    syncButtons(lang);
    if (lang === 'hi') {
      applyGlobalLanguage('hi', true);
      // Re-run after async Supabase renders populate cards/footer/creator card
      setTimeout(() => applyGlobalLanguage('hi', false), 450);
      setTimeout(() => applyGlobalLanguage('hi', false), 1300);
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    });
  }

  // AdSense-safe PWA Install App button in the footer brand column (all 20 public pages)
  (function initPwaInstallButton() {
    const isStandalone = () =>
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;
    if (isStandalone()) return;

    const DISMISS_KEY = 'aac-pwa-dismissed-at';
    const DISMISS_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
    let deferredPrompt = null;
    let tipNode = null;
    let btnNode = null;
    let bannerNode = null;
    let bannerTipNode = null;

    const isDismissedRecently = () => {
      try {
        const ts = Number(localStorage.getItem(DISMISS_KEY) || 0);
        return ts > 0 && (Date.now() - ts) < DISMISS_DAYS_MS;
      } catch { return false; }
    };

    const removeUi = () => {
      if (btnNode && btnNode.parentElement) btnNode.parentElement.remove();
      if (bannerNode) bannerNode.remove();
      btnNode = null;
      tipNode = null;
      bannerNode = null;
      bannerTipNode = null;
    };

    const showTip = (enText, targetTip) => {
      const node = targetTip || tipNode;
      if (!node) return;
      const isHi = getLang() === 'hi';
      node.textContent = isHi && EXACT_HI.has(enText) ? EXACT_HI.get(enText) : enText;
      node.hidden = false;
    };

    const triggerInstall = async (targetTip) => {
      if (deferredPrompt) {
        const promptEvt = deferredPrompt;
        deferredPrompt = null;
        try {
          promptEvt.prompt();
          const choice = await promptEvt.userChoice;
          if (choice && choice.outcome === 'accepted') removeUi();
        } catch {}
        return;
      }
      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
      showTip(
        isIos
          ? 'On iPhone: tap Share (↑) → Add to Home Screen.'
          : 'Open your browser menu (⋮) → Install app or Add to Home Screen.',
        targetTip
      );
    };

    const mountBanner = () => {
      if (isStandalone() || isDismissedRecently() || document.getElementById('pwaInstallBanner')) return;
      const card = document.createElement('aside');
      card.id = 'pwaInstallBanner';
      card.className = 'pwa-install-banner';
      card.setAttribute('role', 'region');
      card.setAttribute('aria-label', 'Install AI Artist Craft app');
      card.innerHTML =
        '<div class="pwa-banner-row">' +
          '<img class="pwa-banner-icon" src="/assets/pwa-icon-192.png?v=1" alt="" width="40" height="40">' +
          '<div class="pwa-banner-text">' +
            '<strong>Add AI Artist Craft App</strong>' +
            '<span>Quick home screen shortcut — free &amp; fast.</span>' +
          '</div>' +
          '<button type="button" class="pwa-banner-install">Install</button>' +
          '<button type="button" class="pwa-banner-close" aria-label="Close">×</button>' +
        '</div>' +
        '<p class="pwa-banner-tip" hidden role="status"></p>';

      const installBtn = card.querySelector('.pwa-banner-install');
      const closeBtn = card.querySelector('.pwa-banner-close');
      const bTip = card.querySelector('.pwa-banner-tip');

      installBtn.addEventListener('click', () => triggerInstall(bTip));
      closeBtn.addEventListener('click', () => {
        try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch {}
        card.remove();
        bannerNode = null;
        bannerTipNode = null;
      });

      document.body.appendChild(card);
      bannerNode = card;
      bannerTipNode = bTip;

      if (getLang() === 'hi') applyGlobalLanguage('hi', false);
    };

    const mount = () => {
      if (isStandalone() || document.getElementById('pwaInstallBtn')) return;
      const col = document.querySelector('footer#footer .footer-brand-column, footer#detailFooter .footer-brand-column');
      if (!col) return;

      const wrap = document.createElement('div');
      wrap.className = 'footer-pwa-install';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'pwaInstallBtn';
      btn.className = 'footer-pwa-btn';
      btn.setAttribute('aria-label', 'Install AI Artist Craft web app');
      btn.innerHTML =
        '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>' +
        '<span>Install App</span>';

      const tip = document.createElement('p');
      tip.className = 'footer-pwa-tip';
      tip.hidden = true;
      tip.setAttribute('role', 'status');

      btn.addEventListener('click', () => triggerInstall(tip));

      wrap.appendChild(btn);
      wrap.appendChild(tip);
      col.appendChild(wrap);
      btnNode = btn;
      tipNode = tip;

      if (getLang() === 'hi') applyGlobalLanguage('hi', false);
      // On iOS Safari (no beforeinstallprompt), show the Add to Home Screen card after 3.5s.
      // On Chrome/Edge, wait for beforeinstallprompt so tapping "Install" always triggers the real native dialog!
      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
      if (isIos) setTimeout(mountBanner, 3500);
    };

    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      deferredPrompt = e;
      if (tipNode) tipNode.hidden = true;
      if (bannerTipNode) bannerTipNode.hidden = true;
      mount();
      setTimeout(mountBanner, 800);
    });

    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      removeUi();
    });

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
    else mount();
  })();
})();
