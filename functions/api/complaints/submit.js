const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type"};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
async function sendEmail(env,to,subject,html){
 if(!env.RESEND_API_KEY) throw new Error('Email service is not configured.');
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({from:env.COMPLAINT_FROM_EMAIL||'AI Artist Craft <contact@aiartistcraft.com>',to:[to],subject,html})});
 if(!r.ok) throw new Error(`Email provider returned ${r.status}`); return r.json();
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export async function onRequestOptions(){return new Response(null,{status:204,headers:cors});}
export async function onRequestPost({request,env}){
 try{
  const b=await request.json(); const name=String(b.name||'').trim(),email=String(b.email||'').trim().toLowerCase(),subject=String(b.subject||'').trim(),message=String(b.message||'').trim();
  if(!name||name.length>120||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||!subject||subject.length>180||message.length<5||message.length>5000) return json({error:'Please check your name, email, subject and message.'},400);
  if(String(b.website||'').trim()) return json({ok:true});
  const base=String(env.SUPABASE_URL||'').replace(/\/$/,''),key=env.SUPABASE_SERVICE_ROLE_KEY;
  if(!base||!key) throw new Error('Database service is not configured.');
  const r=await fetch(`${base}/rest/v1/complaints`,{method:'POST',headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({name,email,subject,message,status:'new'})});
  if(!r.ok) {
   const detail = await r.text().catch(() => '');
   console.error('Complaint insert failed:', r.status, detail.slice(0, 1200));
   let message = 'Could not save the complaint. Please check the complaint table and database settings.';
   try { const parsed = JSON.parse(detail); if (parsed.message) message = parsed.message; else if (parsed.hint) message = parsed.hint; } catch (_) {}
   throw new Error(message.slice(0, 350));
  }
  const [row]=await r.json(); if(!row?.complaint_number) throw new Error('Complaint was saved but ticket number was not generated. Run the complaint migration.');
  const link=`${new URL(request.url).origin}/track-complaint.html`;
  let emailSent=true; try{await sendEmail(env,email,`Complaint registered: ${row.complaint_number}`,`<p>Hello ${esc(name)},</p><p>Your message has been received by AI Artist Craft.</p><p><b>Complaint Number: ${esc(row.complaint_number)}</b></p><p>To check its status, visit <a href="${link}">${link}</a> and enter your complaint number and email address.</p><p>AI Artist Craft Support</p>`);}catch(e){emailSent=false;}
  return json({ok:true,complaint_number:row.complaint_number,email_sent:emailSent});
 }catch(e){return json({error:e.message||'Could not submit complaint.'},500);}
}