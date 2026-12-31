'use strict';
// Server-side GA4 Measurement Protocol. Never accept form data, URLs or record IDs
// as event parameters. An explicit deployment flag, reviewed production origin and
// visitor opt-in are all required. No analytics in local/demo/preview.
const PRODUCTION_ORIGIN='https://maheshcommunications.in';
function settings(env=process.env){
 const measurementId=String(env.GA4_MEASUREMENT_ID||'').trim();
 const apiSecret=String(env.GA4_API_SECRET||'').trim();
 return Object.freeze({
  enabled:env.NODE_ENV==='production'&&env.DEPLOYMENT_STAGE!=='preview'&&
   env.PUBLIC_ORIGIN===PRODUCTION_ORIGIN&&env.GA4_ENABLED==='yes'&&
   /^G-[A-Z0-9]{8,20}$/.test(measurementId)&&apiSecret.length>=16,
  measurementId,apiSecret
 });
}
function payload(name,visitor){
 if(!['page_view','generate_lead'].includes(name)||!visitor||visitor.consent!==true)return null;
 if(typeof visitor.client_id!=='string'||!/^\d{1,10}\.\d{1,13}$/.test(visitor.client_id))return null;
 if(!Number.isSafeInteger(visitor.session_id)||visitor.session_id<1)return null;
 // Only two pseudonymous random/session values and fixed public page metadata.
 // Even if the caller passes other fields, never include them.
 return {
  client_id:visitor.client_id,
  consent:{ad_user_data:'DENIED',ad_personalization:'DENIED'},
  events:[{name,params:{session_id:visitor.session_id,page_location:PRODUCTION_ORIGIN+'/',page_title:'Mahesh Communications'}}]
 };
}
function send(config,name,visitor,fetcher=fetch){
 if(!config.enabled)return Promise.resolve(false);
 const body=payload(name,visitor);if(!body)return Promise.resolve(false);
 const url=new URL('https://www.google-analytics.com/mp/collect');
 url.searchParams.set('measurement_id',config.measurementId);
 url.searchParams.set('api_secret',config.apiSecret);
 return Promise.resolve().then(()=>fetcher(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(4000)}))
  .then(r=>r.ok).catch(()=>false); // No logging of secrets or customer-supplied values.
}
module.exports={settings,payload,send};
