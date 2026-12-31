// Deploy with gateway verify_jwt=false: public enquiry/tracking routes must
// be available, while owner/staff routes authenticate their own HttpOnly
// sessions and CSRF token. The database remains private and RLS-protected.
import postgres from "npm:postgres@3.4.7";
import {createApp} from "./core.mjs";
import {edgeHandler} from "./adapter.mjs";
const env=(name:string)=>{const value=Deno.env.get(name);if(!value)throw Error("Missing server secret: "+name);return value;};
const origin=Deno.env.get("MAHESH_PUBLIC_ORIGIN")||"https://maheshcommunications.in";
if(!origin.startsWith("https://")||new URL(origin).origin!==origin)throw Error("Configure the exact public HTTPS origin.");
// The automatically supplied DB URL is server-only, never a browser key.
const sql=postgres(env("SUPABASE_DB_URL"),{prepare:false,max:1,idle_timeout:20,connect_timeout:10,ssl:{rejectUnauthorized:true}});
const tables=/\bmc_(users|sessions|limits|services|enquiries|logs|notification_reads)\b/g;
const db={
 query:async(s:string,values:unknown[]=[])=>await sql.begin(async tx=>{
  await tx.unsafe("SET LOCAL ROLE mahesh_api");
  return {rows:await tx.unsafe(s.replace(tables,"mahesh.$&"),values as never[])};
 }),
 exec:()=>{throw Error("Apply schema.sql and runtime-role.sql first.");}
};
let ready:Promise<(req:Request)=>Promise<Response>>|null=null;
Deno.serve(async(req:Request)=>{
 try {
  if(!ready)ready=createApp({db,origin,ownerPassword:Deno.env.get("MAHESH_OWNER_PASSWORD"),staffPassword:Deno.env.get("MAHESH_STAFF_PASSWORD"),bootstrap:false,secure:true,ownerSelectedPasswords:true,schemaPrepared:true,apiOnly:true}).then(edgeHandler).catch((e:unknown)=>{ready=null;throw e;});
  return await (await ready)(req);
 }catch{return Response.json({error:"Service temporarily unavailable. Please try again."},{status:503,headers:{"Cache-Control":"no-store"}});}
});
