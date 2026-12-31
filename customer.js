'use strict';
let config=null,credential=null;const note=document.getElementById('mode-note'),submit=document.getElementById('submit-button'),feedback=document.getElementById('form-status'),tracking=document.getElementById('track-form'),result=document.getElementById('track-result');
async function requestJson(url, init, callerSignal) {
 const safeRead=init.method==='GET', maxAttempts=safeRead?5:1;
 for(let attempt=0;attempt<maxAttempts;attempt++){
  if(callerSignal?.aborted)throw callerSignal.reason;
  const timeout=AbortSignal.timeout(30000);
  const signal=callerSignal?AbortSignal.any([callerSignal,timeout]):timeout;
  let response, payload, retryable=false;
  try{
   response=await fetch(url,{...init,signal});
   if([502,503,504].includes(response.status)){
    retryable=true;
   }else{
    try{payload=await response.json();}catch{retryable=response.ok;}
    if(!retryable){
     if(!response.ok)throw Object.assign(new Error(payload?.error||'Request failed. Please try again.'),{status:response.status});
     return payload;
    }
   }
  }catch(error){
   if(callerSignal?.aborted)throw callerSignal.reason;
   if(error.status)throw error;
   retryable=true;
  }
  if(!retryable||attempt===maxAttempts-1)throw new Error(safeRead?'The service is temporarily unavailable. Please try again shortly.':'The service could not confirm your request. Please check its status before retrying.');
  await new Promise(resolve=>setTimeout(resolve,[1000,5000,12000,20000][attempt]||20000));
 }
}
async function api(p,data,options={}){return requestJson('/api/'+p,{...options,method:data?'POST':'GET',headers:data?{'Content-Type':'application/json'}:{},body:data?JSON.stringify(data):undefined},options.signal);}
// Optional analytics on the customer homepage only. No third-party script runs in
// the browser, so neither form contents nor query strings are exposed to a tag.
const analyticsStorage='mc-analytics-session';
let analyticsVisitor=null, analyticsViewSent=false;
function analyticsRead(){try{return JSON.parse(sessionStorage.getItem(analyticsStorage)||'null');}catch{return null;}}
function analyticsWrite(v){try{sessionStorage.setItem(analyticsStorage,JSON.stringify(v));}catch{}}
function analyticsStatus(){const status=document.getElementById('analytics-status');if(status)status.textContent=analyticsVisitor?'Optional Google Analytics enabled for this browser tab.':'Optional Google Analytics disabled.';}
function analyticsView(){if(!analyticsVisitor||analyticsViewSent)return;analyticsViewSent=true;api('analytics/view',analyticsVisitor).catch(()=>{});}
function setupAnalytics(){
 if(!config?.analyticsEnabled||config.preview||location.origin!=='https://maheshcommunications.in'||!['/','/index.html'].includes(location.pathname))return;
 const controls=document.getElementById('analytics-controls');
 if(!controls)return;controls.hidden=false;
 const stored=analyticsRead();
 if(stored?.consent===true&&typeof stored.client_id==='string'&&Number.isSafeInteger(stored.session_id)){analyticsVisitor=stored;analyticsView();}
 document.getElementById('analytics-allow').onclick=()=>{
  if(!analyticsVisitor){const n=crypto.getRandomValues(new Uint32Array(1))[0]||1;analyticsVisitor={consent:true,client_id:n+'.'+Date.now(),session_id:Date.now()};analyticsWrite(analyticsVisitor);analyticsView();}
  analyticsStatus();
 };
 document.getElementById('analytics-deny').onclick=()=>{analyticsVisitor=null;analyticsWrite({consent:false});analyticsStatus();};
 analyticsStatus();
}
const typeSelect=document.getElementById('application-type'),checkPanel=document.getElementById('checklist');
function drawChecklist(reset=false){
 const spec=checklist[service.value];
 const cash=service.value==='Cash Withdrawal & Deposit';
 const label=document.getElementById('type-label');
 if(label)label.textContent=cash?'Cash service *':'Application type *';
 if(reset){typeSelect.replaceChildren(new Option(cash?'Choose a cash service':'Choose application type',''));if(spec)for(const k of Object.keys(spec.types))typeSelect.add(new Option(k,k));}
 document.getElementById('application-heading').textContent=service.value||'Request a service';
 checkPanel.replaceChildren();
 if(cash && spec){checkPanel.textContent=spec.note;return;}
 const items=spec?.types[typeSelect.value];
 if(!items){checkPanel.textContent='Select an application type to see only its document requirements.';return;}
 const heading=document.createElement('strong');heading.textContent='Documents for '+typeSelect.value;checkPanel.append(heading);
 for(const [i,d] of items.entries()){
  const row=document.createElement('div');row.className='document-row';
  const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.name='prepared';c.value=String(i);l.className='check';l.append(c,document.createTextNode(' '+d+' — prepared'));row.append(l);
  checkPanel.append(row);
 }
 const p=document.createElement('p');p.textContent=spec.note;checkPanel.append(p);
 if(spec.source){const a=document.createElement('a');a.href=spec.source;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Open official requirements / service portal';checkPanel.append(a);}
 {const msg=document.createElement('p');msg.className='muted';msg.textContent='Mark documents you have prepared. Sensitive documents must be submitted through official or authorized channels, not this form.';checkPanel.append(msg);}
}
const enquiryWhatsApp=document.getElementById('enquiry-whatsapp');
function validOther(value){return value.length>=3&&value.length<=80&&/[\p{L}]/u.test(value)&&/^[-\p{L}\p{M}\p{N} &(),.'\/]+$/u.test(value)&&(value.match(/\p{N}/gu)||[]).length<=4;}
function refreshEnquiryActions(){
 const online=config?.acceptEnquiries===true;
 submit.disabled=!online;submit.hidden=!online;enquiryWhatsApp.hidden=online;
 let message='Hi Mahesh Communications, I would like to enquire about your services.';
 if(service.value){
  message='Hi Mahesh Communications, I would like to enquire about '+service.value+'.';
  if(typeSelect.value)message+=' Application type: '+typeSelect.value+'.';
 }
 if(service.value==='Other Online Services'){
  const other=form.elements.other_service.value.trim();
  if(validOther(other))message+=' Service required: '+other+'.';
 }
 enquiryWhatsApp.href='https://wa.me/917842345777?text='+encodeURIComponent(message);
}
service.addEventListener('change',()=>{drawChecklist(true);refreshEnquiryActions();});typeSelect.addEventListener('change',()=>{drawChecklist();refreshEnquiryActions();});
form.elements.other_service.addEventListener('input',refreshEnquiryActions);
enquiryWhatsApp.addEventListener('click',e=>{
 if(service.value==='Other Online Services'&&!validOther(form.elements.other_service.value.trim())){e.preventDefault();feedback.textContent='Enter the service required (3–80 characters, service name only).';form.elements.other_service.focus();}
});
drawChecklist(true);refreshEnquiryActions();
function deliveryFields(){let home=delivery.value.startsWith('Home');document.getElementById('address-field').classList.toggle('hidden',!home);form.elements.address.required=home;form.elements.address.disabled=!home;}delivery.addEventListener('change',deliveryFields);deliveryFields();
const originalOpen=openEnquiry;openEnquiry=function(n,c){originalOpen(n,c);const fixed=Boolean(n&&service.value===n);document.getElementById('service-picker').hidden=fixed;document.getElementById('selected-service').hidden=!fixed;document.getElementById('selected-service-name').textContent=fixed?n:'';drawChecklist(true);deliveryFields();credential=null;refreshEnquiryActions();};
api('config').then(c=>{config=c;setupAnalytics();let enabled=new Set(c.services.map(s=>s.name));for(let option of Array.from(service.options)){if(option.value&&!enabled.has(option.value))option.remove();}document.addEventListener('click',e=>{let tile=e.target.closest('[data-enquire]');if(tile?.dataset.enquire&&!enabled.has(tile.dataset.enquire)){document.getElementById('enquiry').close();alert('This service is currently unavailable.');}});note.hidden=c.preview;note.textContent=c.preview?'':c.mode==='demo'?'Local demonstration: use fictional customer details. No real money is collected.':c.mode==='test'?'Payment gateway test mode. Use test details only.':'Your request is saved when submitted. We will confirm any custom prices and delivery options.';drawChecklist();refreshEnquiryActions();}).catch(()=>{note.hidden=false;note.textContent='The enquiry service is temporarily unavailable. Please contact us by phone or WhatsApp.';refreshEnquiryActions();});
function makeKey(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');}
form.addEventListener('submit',async e=>{e.preventDefault();if(!config?.acceptEnquiries)return;if(service.value==='Other Online Services'&&form.elements.other_service.value.trim().length<3){feedback.textContent='Enter the service you require.';form.elements.other_service.focus();return;}submit.disabled=true;feedback.textContent='Saving your enquiry…';try{let b=Object.fromEntries(new FormData(form));if(!credential)credential={token:makeKey(),request_id:b.request_id};Object.assign(b,credential);b.prepared=new FormData(form).getAll('prepared');if(config.simpleEnquiries){delete b.organization;delete b.address;delete b.pin;}else if(analyticsVisitor)b.analytics=analyticsVisitor;
 let r=await api('enquiry',b);document.getElementById('enquiry').close();document.getElementById('receipt-id').value=r.trackingId;document.getElementById('receipt-status').textContent='Status: '+r.status;document.getElementById('copy-id').textContent='Copy tracking ID';document.getElementById('receipt').showModal();}catch(e){feedback.textContent=e.message+' You can retry without creating another enquiry.';}finally{submit.disabled=false;}});
const receipt=document.getElementById('receipt'),receiptId=document.getElementById('receipt-id');
document.getElementById('copy-id').onclick=async()=>{try{await navigator.clipboard.writeText(receiptId.value);document.getElementById('receipt-status').textContent='Tracking ID copied.';document.getElementById('copy-id').textContent='Copied';}catch{receiptId.focus();receiptId.select();document.getElementById('receipt-status').textContent='Select and copy the tracking ID manually.';}};
document.getElementById('receipt-track').onclick=()=>{receipt.close();openTracking();};
const trackDialog=document.getElementById('tracking'),trackButton=document.getElementById('track-submit');
let pendingTrack=null;
function clearTracking(){pendingTrack?.abort();pendingTrack=null;trackButton.disabled=false;result.replaceChildren();}
const showTracking=openTracking;openTracking=function(){clearTracking();showTracking();};
trackDialog.addEventListener('close',()=>{if(!trackDialog.open)clearTracking();});
tracking.elements.id.addEventListener('input',()=>{tracking.elements.id.value=tracking.elements.id.value.replace(/[^0-9]/g,'').slice(0,12);clearTracking();});
tracking.elements.id.addEventListener('paste',e=>{const text=e.clipboardData?.getData('text');if(typeof text!=='string')return;e.preventDefault();tracking.elements.id.value=text.replace(/[^0-9]/g,'').slice(0,12);clearTracking();});
tracking.addEventListener('submit',async e=>{
 e.preventDefault();
 const id=tracking.elements.id.value.trim();
 if(!/^\d{12}$/.test(id)){result.textContent='Please enter your 12-digit tracking ID.';return;}
 clearTracking();
 const request=new AbortController();pendingTrack=request;trackButton.disabled=true;result.textContent='Checking your order…';
 try{
  const r=await api('track-status',{id},{signal:request.signal});
  if(pendingTrack!==request||!trackDialog.open)return;
  result.replaceChildren();
  const h=document.createElement('h3');h.textContent='Current status: '+r.status;
  const p=document.createElement('p');p.textContent='Tracking ID: '+r.trackingId;
  const updated=document.createElement('p');updated.className='muted';updated.textContent='Last updated: '+new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(new Date(r.updated))+' IST';result.append(h,p,updated);
 }catch(e){
  if(pendingTrack===request&&trackDialog.open)result.textContent=e.name==='AbortError'?'':e.message;
 }finally{if(pendingTrack===request){pendingTrack=null;trackButton.disabled=false;}}
});

// Returning visitors can load the public interface during a temporary hosting cold start.
if('serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register('/availability-worker.js').catch(()=>{});});}
