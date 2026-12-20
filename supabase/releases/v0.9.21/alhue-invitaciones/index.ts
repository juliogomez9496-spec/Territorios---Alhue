// Supabase Edge Function: alhue-invitaciones. Server-side only.
// Disable gateway JWT verification for this function ONLY: redemption is unauthenticated.
// Every administrative request is authenticated independently with auth.getUser and SQL role checks.
import { createClient } from 'npm:@supabase/supabase-js@2';
const ORIGIN='https://juliogomez9496-spec.github.io';
const URL=Deno.env.get('SUPABASE_URL')!;
const SERVICE=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const sb=createClient(URL,SERVICE,{auth:{persistSession:false,autoRefreshToken:false}});
const cors={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin','Cache-Control':'no-store','Content-Type':'application/json'};
const reply=(x:unknown,status=200)=>new Response(JSON.stringify(x),{status,headers:cors});
const fail=(m:string)=>{throw new Error(m)};
const digest=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
const randomToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
async function rpc(name:string,args:Record<string,unknown>){let {data,error}=await sb.rpc(name,args);if(error)fail(error.message);return data;}
Deno.serve(async(req)=>{
 if(req.headers.get('origin')!==ORIGIN)return reply({message:'Origen no permitido'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(req.method!=='POST')return reply({message:'Método no permitido'},405);
 try{
   const text=await req.text();if(text.length>4096)return reply({message:'Solicitud demasiado grande'},413);
   const b=JSON.parse(text), action=b.action, id=String(b.id||'').trim().toUpperCase();
   if(action==='redeem'){
     const token=String(b.token||''),password=String(b.password||'');
     if(!/^[A-Z][0-9]{3}$/.test(id)||!/^[0-9a-f]{64}$/.test(token)||password.length<12||new TextEncoder().encode(password).length>72)return reply({message:'Invitación o contraseña inválida. Usa al menos 12 caracteres, máximo 72 bytes.'},400);
     let claim:any;try{claim=await rpc('alhue_reclamar_v07',{p_identifier:id,p_hash:await digest(token)});}catch{return reply({message:'Invitación inválida, utilizada o vencida.'},400);}
     let uid:string|null=claim.uid;
     try{
       if(claim.accion==='alta'){
         let {data,error}=await sb.auth.admin.createUser({email:id.toLowerCase()+'@alhue.invalid',password,email_confirm:true});if(error||!data.user)fail(error?.message||'Cuenta no creada');uid=data.user!.id;
       }else if(claim.accion==='recuperacion'&&uid){let {error}=await sb.auth.admin.updateUserById(uid,{password});if(error)fail(error.message);}
       else fail('Acción inválida');
       await rpc('alhue_finalizar_v07',{p_identifier:id,p_claim:claim.claim,p_uid:uid,p_ok:true});
       return reply({ok:true,id});
     }catch{
       // Do not delete an Auth account on an ambiguous finalize response: it might have succeeded.
       // The administrator can inspect a failed reservation; no credentials or tokens are logged.
       try{await rpc('alhue_finalizar_v07',{p_identifier:id,p_claim:claim.claim,p_uid:uid,p_ok:false});}catch{}
       return reply({message:'No se pudo confirmar la activación. Intenta entrar con tu nueva contraseña o solicita ayuda al administrador. No reutilices el enlace.'},400);
     }
   }
   const auth=req.headers.get('authorization')||'';if(!auth.startsWith('Bearer '))return reply({message:'Autenticación requerida'},401);
   const {data,error}=await sb.auth.getUser(auth.slice(7));if(error||!data.user)return reply({message:'Sesión no válida'},401);
   if(!['auto','alias','list','invite','recover','disable','enable','cancel'].includes(action))return reply({message:'Acción no válida'},400);
   if(action!=='list'&&action!=='auto'&&!/^[A-Z][0-9]{3}$/.test(id))return reply({message:'Identificador inválido'},400);
   const token=action==='auto'||action==='invite'||action==='recover'?randomToken():null;
   try{
     const result=await rpc('alhue_admin_v0921',{p_alias:String(b.alias||'').trim(),p_actor:data.user.id,p_action:action,p_identifier:id,p_hash:token?await digest(token):null,p_hours:token?Number(b.hours||24):null});
     return reply(token?{...result,token}:result);
   }catch(e){const m=e instanceof Error?e.message:'Error';return reply({message:m==='No autorizado'?'No autorizado':m},m==='No autorizado'?403:400);}
 }catch{return reply({message:'Solicitud inválida o error del servicio'},400);}
});
