(() => {
 const $=s=>document.querySelector(s), client=window.supabaseClient||null;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const id=new URLSearchParams(location.search).get('id');
 function videoMarkup(url){
   const u=String(url||'');
   const yt=u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
   if(yt)return `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(yt[1])}" title="Sapua video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;
   if(/\.mp4(?:$|\?)/i.test(u))return `<video controls playsinline preload="metadata" src="${esc(u)}"></video>`;
   return `<div style="color:white;padding:24px;text-align:center">Video URL is not a supported YouTube or MP4 link.</div>`;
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
     $('#sapuaAboutText').textContent=item.about_text||'';
     $('#sapuaPromptText').textContent=item.prompt_text||'';
     $('#sapuaCopyPrompt').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(item.prompt_text||'');$('#sapuaCopyPrompt').textContent='Copied!';}catch(_){$('#sapuaCopyPrompt').textContent='Copy unavailable';}});
     $('#sapuaBack').addEventListener('click',()=>location.href='sapua.html');
   }else{
     $('#sapuaCollectionGrid').innerHTML=items.length?items.map(item=>`<a class="sapua-story-card" href="sapua.html?id=${encodeURIComponent(item.id)}"><img src="${esc(item.image_url)}" alt="${esc(item.title)}" loading="lazy"><div><h3>${esc(item.title)}</h3><p>${esc(item.description||'')}</p></div></a>`).join(''):'<p class="sapua-empty">No Sapua stories have been published yet.</p>';
   }
 }
 init();
})();