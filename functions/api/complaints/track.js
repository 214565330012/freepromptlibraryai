const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type"};
const json=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
export async function onRequestOptions(){return new Response(null,{status:204,headers:cors});}
export async function onRequestPost({request,env}){try{
 const b=await request.json(),ticket=String(b.complaint_number||'').trim().toUpperCase(),email=String(b.email||'').trim().toLowerCase();
 if(!/^AAC-\d{8}-\d{5,}$/.test(ticket)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:'Enter a valid complaint number and email.'},400);
 const base=String(env.SUPABASE_URL||'').replace(/\/$/,''),key=env.SUPABASE_SERVICE_ROLE_KEY;
 if(!base||!key) throw new Error('Complaint tracking database settings are missing in Cloudflare.');
 const q=new URLSearchParams({complaint_number:`eq.${ticket}`,email:`eq.${email}`,select:'complaint_number,name,subject,message,status,admin_reply,created_at,updated_at,replied_at',limit:'1'});
 const r=await fetch(`${base}/rest/v1/complaints?${q}`,{headers:{apikey:key,Authorization:`Bearer ${key}`}});if(!r.ok)throw new Error('Could not check complaint status.');
 const rows=await r.json();if(!rows.length)return json({error:'No complaint found with this number and email.'},404);
 return json({ok:true,complaint:rows[0]});
}catch(e){return json({error:e.message||'Could not check status.'},500);}}
