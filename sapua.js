(() => {
 const $=s=>document.querySelector(s), client=window.supabaseClient||null;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const id=new URLSearchParams(location.search).get('id');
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
 function videoMarkup(url){
   const u=String(url||'');
   const yt=u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
   if(yt)return `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(yt[1])}" title="Sapua video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;
   const ig=u.match(/instagram\.com\/(?:reel|p|tv)\/([A-Za-z0-9_-]+)/i);
   if(ig)return `<iframe src="https://www.instagram.com/reel/${encodeURIComponent(ig[1])}/embed/" title="Sapua Instagram video" loading="lazy" allowfullscreen></iframe>`;
   if(/\.mp4(?:$|\?)/i.test(u))return `<video controls playsinline preload="metadata" src="${esc(u)}"></video>`;
   return `<div style="color:white;padding:24px;text-align:center">Video URL is not a supported Instagram, YouTube or MP4 link.</div>`;
 }
 async function init(){
   if(!client){$('#sapuaCollectionGrid').innerHTML='<p class="sapua-empty">Supabase connection is not available.</p>';return;}
   const {data,error}=await client.from('sapua_items').select('*').eq('is_published',true).order('sort_order',{ascending:true}).order('id',{ascending:true});
   if(error){$('#sapuaCollectionGrid').innerHTML='<p class="sapua-empty">Sapua collection is being prepared. Please try again later.</p>';return;}
   const items=data||[];
   if(id){
     const item=items.find(x=>String(x.id)===id);
     if(!item){$('#sapuaCollectionView').hidden=false;$('#sapuaCollectionGrid').innerHTML='<p class="sapua-empty">This Sapua story is not available.</p>';return;}
     $('#sapuaCollectionView').hidden=true;$('#sapuaDetailView').hidden=false;
     $('#sapuaDetailTitle').textContent=item.title;$('#sapuaDetailDescription').textContent=item.description||'';
     $('#sapuaVideoHost').innerHTML=videoMarkup(item.video_url);
     $('#sapuaDetailThumbnail').src=item.thumbnail_url||item.image_url;
     $('#sapuaAboutText').textContent=DEFAULT_SAPUA_ABOUT;
     $('#sapuaPromptText').textContent=item.prompt_text||DEFAULT_SAPUA_PROMPT;
     $('#sapuaCopyPrompt').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(item.prompt_text||DEFAULT_SAPUA_PROMPT);$('#sapuaCopyPrompt').textContent='Copied!';}catch(_){$('#sapuaCopyPrompt').textContent='Copy unavailable';}});
     $('#sapuaBack').addEventListener('click',()=>location.href='sapua.html');
   }else{
     $('#sapuaCollectionGrid').innerHTML=items.length?items.map(item=>`<a class="sapua-story-card" href="sapua.html?id=${encodeURIComponent(item.id)}"><img src="${esc(item.image_url)}" alt="${esc(item.title)}" loading="lazy"><div><h3>${esc(item.title)}</h3><p>${esc(item.description||'')}</p></div></a>`).join(''):'<p class="sapua-empty">No Sapua stories have been published yet.</p>';
   }
 }
 init();
})();