const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization"};
const json=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export async function onRequestOptions(){return new Response(null,{status:204,headers:cors});}
export async function onRequestPost({request,env}){try{
 const auth=request.headers.get('Authorization')||'';if(!auth.startsWith('Bearer '))return json({error:'Admin sign-in required.'},401);
 const base=String(env.SUPABASE_URL||'').replace(/\/$/,''),key=env.SUPABASE_SERVICE_ROLE_KEY;
 const u=await fetch(`${base}/auth/v1/user`,{headers:{apikey:key,Authorization:auth}});if(!u.ok)return json({error:'Admin session expired. Sign in again.'},401);
 const adminCheck=await fetch(`${base}/rest/v1/rpc/is_admin`,{method:'POST',headers:{apikey:key,Authorization:auth,'Content-Type':'application/json'},body:'{}'});if(!adminCheck.ok||!(await adminCheck.json()))return json({error:'Admin permission required.'},403);
 const b=await request.json(),id=Number(b.id),reply=String(b.reply||'').trim(),status=String(b.status||'waiting_customer');
 if(!Number.isInteger(id)||id<1||!reply||reply.length>5000||!['new','in_progress','waiting_customer','resolved','closed'].includes(status))return json({error:'Enter a reply and valid status.'},400);
 const q=new URLSearchParams({id:`eq.${id}`,select:'id,complaint_number,name,email,subject'});
 const get=await fetch(`${base}/rest/v1/complaints?${q}`,{headers:{apikey:key,Authorization:`Bearer ${key}`,Accept:'application/json'}});if(!get.ok){const detail=(await get.text()).slice(0,500);console.error('Complaint lookup failed',get.status,detail);throw new Error(`Complaint lookup failed (HTTP ${get.status}). ${detail||'Check Supabase service-role key and complaint table columns.'}`);}const rows=await get.json();if(!rows.length)return json({error:'Complaint not found.'},404);const c=rows[0];
 const upd=await fetch(`${base}/rest/v1/complaints?id=eq.${id}`,{method:'PATCH',headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({admin_reply:reply,status,replied_at:new Date().toISOString(),updated_at:new Date().toISOString()})});if(!upd.ok)throw new Error('Could not save admin reply.');
 let emailSent=true;try{const link=`${new URL(request.url).origin}/track-complaint.html`;const mail=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({from:env.COMPLAINT_FROM_EMAIL||'AI Artist Craft <contact@aiartistcraft.com>',to:[c.email],subject:`Reply to your complaint ${c.complaint_number}`,html:`<p>Hello ${esc(c.name)},</p><p>AI Artist Craft has replied to your complaint <b>${esc(c.complaint_number)}</b>.</p><blockquote>${esc(reply).replace(/\n/g,'<br>')}</blockquote><p>View your updated status: <a href="${link}">${link}</a></p>`})});if(!mail.ok)emailSent=false;}catch(_){emailSent=false;}
 return json({ok:true,email_sent:emailSent});
}catch(e){return json({error:e.message||'Could not send reply.'},500);}}
