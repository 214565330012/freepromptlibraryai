(() => {
'use strict';
const markup=`<footer id="footer" class="site-unified-footer"><div class="footer-grid">
<div class="footer-brand-column"><a class="footer-logo" href="/"><img class="footer-logo-mark" src="/assets/apple-touch-icon.png?v=5" alt="" width="42" height="42">AI Artist<span>Craft</span></a><p>Free AI photo editing prompts, Sapua video prompts, interactive Prompt Builder, and practical EN/HI guides.</p></div>
<div class="footer-info-column"><h3>Information</h3><div id="footerInfoLinks"><a href="/prompt-builder">Prompt Builder</a><a href="/sapua">Sapua Video Prompts</a><a href="/all-prompts">All Photo Prompts</a><a href="/guides">Guides</a><a href="/page?slug=about">About Us</a><a href="/page?slug=contact">Contact Us</a><a href="/page?slug=privacy">Privacy Policy</a><a href="/page?slug=terms">Terms &amp; Conditions</a></div></div>
<div class="footer-support-column"><h3>Support</h3><div id="footerSupportLinks"><a href="/page?slug=disclaimer">Disclaimer</a><a href="/page?slug=dmca">DMCA</a><a href="/page?slug=contact#complaint">Complaint / Suggestion</a><a href="/track-complaint">Track Complaint</a></div><a id="footerEmailLink" class="footer-email-link" href="/page?slug=contact">Email us</a></div>
<div class="footer-follow-column"><h3>Follow Us</h3><div id="footerSocialLinks"><a href="/page?slug=contact">Connect with us ↗</a></div></div></div><div class="copyright">© <span id="siteFooterYear"></span> AI Artist Craft. All rights reserved.</div></footer>`;
const css=document.createElement('style');css.textContent=`
footer#footer.site-unified-footer{margin-top:24px;padding:58px max(5%,calc((100% - 1100px)/2)) 0;background:var(--site-footer-bg,#071a33);color:var(--site-footer-color,#f5f7ff);font-family:var(--site-footer-font,'Poppins',Arial,sans-serif)}
.site-unified-footer .footer-grid{max-width:1100px;margin:auto;display:grid;grid-template-columns:1.45fr 1fr 1fr 1fr;gap:34px;padding-bottom:38px}
.site-unified-footer .footer-logo{display:inline-flex;align-items:center;gap:10px;color:#fff;text-decoration:none;font-size:clamp(20px,2vw,27px);font-weight:800}.site-unified-footer .footer-logo-mark{display:block;width:42px;height:42px;flex:0 0 42px;border-radius:0;object-fit:contain}.site-unified-footer .footer-logo span{color:#b9a5ff}
.site-unified-footer .footer-grid p{font-size:var(--site-footer-font-size,13px);color:#c6d0e2;line-height:1.8;max-width:260px}
.site-unified-footer .footer-grid h3{font-size:calc(var(--site-footer-font-size,13px) + 2px);margin:0 0 16px;color:var(--site-footer-color,#fff);font-weight:800}
.site-unified-footer .footer-grid a:not(.footer-logo){display:block;text-decoration:none;font-size:var(--site-footer-font-size,13px);margin:11px 0;color:#c6d0e2;line-height:1.5}
.site-unified-footer .footer-grid a:hover{color:#fff}.site-unified-footer .footer-social-empty{font-size:11px;color:#9caec8}
.site-unified-footer .footer-social-mark{width:24px;height:24px;display:inline-grid;place-items:center;border-radius:50%;font:800 13px Arial,sans-serif;color:#fff;background:#6d59bd;margin-right:8px}
.site-unified-footer .footer-social-mark.instagram{background:linear-gradient(135deg,#f9ce34,#ee2a7b 52%,#6228d7)}.site-unified-footer .footer-social-mark.facebook{background:#1877f2}.site-unified-footer .footer-social-mark.threads{background:#171717}.site-unified-footer .footer-social-mark.whatsapp{background:#25d366}
.site-unified-footer .copyright{max-width:1100px;margin:auto;padding:17px 0;color:#aebdd3;font-size:11px;border-top:1px solid #ffffff28;text-align:center}
@media(max-width:760px){footer#footer.site-unified-footer{padding:38px 22px 0}.site-unified-footer .footer-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}.site-unified-footer .footer-grid>div:first-child{grid-column:1/-1}.site-unified-footer .footer-grid h3{margin-bottom:10px}.site-unified-footer .footer-grid a:not(.footer-logo){margin:8px 0}}
@media(max-width:360px){.site-unified-footer .footer-grid{gap:14px}.site-unified-footer .footer-grid a:not(.footer-logo){overflow-wrap:anywhere}}`;
document.head.appendChild(css);
document.querySelectorAll('.content-page-footer, #detailFooter').forEach(legacyFooter=>legacyFooter.remove());
const old=document.getElementById('footer');if(old)old.outerHTML=markup;else document.body.insertAdjacentHTML('beforeend',markup);
const year=document.getElementById('siteFooterYear');if(year)year.textContent=new Date().getFullYear();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const client=window.supabaseClient||null;if(!client)return;
client.from('site_settings').select('settings').eq('id',1).maybeSingle().then(({data,error})=>{
if(error||!data?.settings)return;const settings=data.settings,footer=settings.footer||{},root=document.documentElement;
const color=(v,f)=>/^#[0-9a-f]{3,8}$/i.test(String(v||''))?v:f;
const fonts=['Poppins','Inter','Roboto','Arial','Montserrat','Open Sans'],font=fonts.includes(footer.fontFamily)?footer.fontFamily:'Poppins';
root.style.setProperty('--site-footer-bg',color(footer.background,'#071a33'));root.style.setProperty('--site-footer-color',color(footer.textColor,'#f5f7ff'));root.style.setProperty('--site-footer-font',"'"+font+"',Arial,sans-serif");root.style.setProperty('--site-footer-font-size',Math.min(20,Math.max(10,Number(footer.fontSize)||13))+'px');
const email=String(settings.contactEmail||'').trim(),link=document.getElementById('footerEmailLink');if(link){link.href=email?'mailto:'+email:'/page?slug=contact';link.textContent=email||'Email us';}
const socials=(Array.isArray(settings.socials)?settings.socials:[]).filter(x=>x&&/^https?:\/\//i.test(String(x.url||''))),marks={instagram:['I','instagram'],facebook:['f','facebook'],threads:['t','threads'],whatsapp:['W','whatsapp']},grid=document.getElementById('footerSocialLinks');
if(grid)grid.innerHTML=socials.length?socials.map(x=>{const p=String(x.platform||'Social'),m=marks[p.toLowerCase()]||[p.slice(0,1).toUpperCase(),'social-generic'];return '<a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer"><span class="footer-social-mark '+m[1]+'">'+m[0]+'</span>'+esc(p)+' ↗</a>';}).join(''):'<a href="/page?slug=contact">Connect with us ↗</a>';
}).catch(()=>{});
})();