'use strict';
const $=id=>document.getElementById(id), money=n=>n==null?'Awaiting quote':new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(n/100);let csrf='',data,tab='dashboard',selectedService=null,notificationTimer=null;const statuses=['New','Contacted','Awaiting Payment','Processing','Packing','Ready for Pickup','Ready for Dispatch','Dispatched','Out for Delivery','Delivered','Collected','Delivery Failed','Returned','Completed','Cancelled'];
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
async function api(p,b){return requestJson('/api/'+p,{method:b?'POST':'GET',headers:b?{'Content-Type':'application/json','X-CSRF-Token':csrf}:{},body:b?JSON.stringify(b):undefined});}
function el(t,s,c){let e=document.createElement(t);if(s!=null)e.textContent=s;if(c)e.className=c;return e;}function button(s,fn){let e=el('button',s);e.onclick=async()=>{try{await fn();}catch(x){$('notice').textContent=x.message;}};return e;}
function table(rows,cols){const wrap=el('div',null,'table-panel');const t=el('table'),head=el('thead'),h=el('tr'),body=el('tbody');cols.forEach(c=>{const th=el('th',c[0]);th.setAttribute('scope','col');h.append(th);});head.append(h);t.append(head);rows.forEach(r=>{const tr=el('tr');cols.forEach(c=>{const td=el('td'),v=c[1](r);if(v instanceof Node)td.append(v);else td.textContent=v??'';tr.append(td);});body.append(tr);});t.append(body);wrap.append(t);return wrap;}
function statusBadge(value){const tone=['Completed','Delivered','Collected'].includes(value)?'done':value==='New'?'new':['Cancelled','Returned','Delivery Failed'].includes(value)?'closed':'active';return el('span',value,'status-pill '+tone);}
function manageButton(x){const b=button('Manage',()=>edit(x));b.className='manage-button';return b;}
async function refresh(){data=await api('admin/dashboard');$('notice').textContent='';render();}
// Group existing certificate records by application type without changing stored enquiries.
const separateCertificates=new Map([
 'Caste Certificate','Family Member Certificate','EWS Certificate','OBC Certificate','Senior Citizen Certificate'
].map(name=>[name.toLowerCase(),name]));
const categoryNames=Object.keys(checklist).flatMap(name=>
 name==='Certificates Assistance'?[name,...separateCertificates.values()]:[name]);
function enquiryCategory(record){
 if(record.service!=='Certificates Assistance')return record.service;
 return separateCertificates.get((record.applicationType||'').trim().toLowerCase())||record.service;
}
const completed=new Set(['Delivered','Collected','Completed']);
const historyViews={history:'All enquiries',completed:'Completed enquiries'};
for(const [key,label] of Object.entries(historyViews)){
 const item=el('button',label);
 item.type='button';
 item.dataset.tab=key;
 $('nav').insertBefore(item,$('nav').querySelector('[data-tab="records"]'));
}
function categoryGrid(records){
 const grid=el('div',null,'category-grid');
 for(const name of categoryNames){const count=records.filter(r=>enquiryCategory(r)===name).length;
  const tile=el('button',null,'category-tile');tile.type='button';
  const label=el('strong',name),number=el('span',String(count),'count');number.append(el('small',count===1?'enquiry':'enquiries'));
  const footer=el('span','View enquiries','category-link');footer.append(el('span','›','category-arrow'));
  tile.append(label,number,footer);tile.onclick=()=>navigate('records',name);grid.append(tile);
 }
 return grid;
}
function setMenu(open,restore=true){
 const side=$('side'),menu=$('menu'),main=$('admin-main');
 side.hidden=!open;$('menu-backdrop').hidden=!open;main.inert=open;
 menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Close navigation menu':'Open navigation menu');
 document.body.classList.toggle('navigation-open',open);
 if(open)$('menu-close').focus();else if(restore)menu.focus();
}
function navigate(next,category=null){
 tab=next;selectedService=next==='records'&&categoryNames.includes(category)?category:null;
 const labels={...historyViews,dashboard:'Overview',records:'Enquiries by category',delivery:'Delivery & pickup',services:'Service settings',review:'Document review',documents:'Google documents',logs:'Activity logs'};
 $('heading').textContent=selectedService?selectedService+' enquiries':labels[tab]||'Overview';
 for(const item of $('nav').querySelectorAll('[data-tab]')){const active=item.dataset.tab===tab&&(item.dataset.service||null)===selectedService;item.classList.toggle('selected',active);if(active)item.setAttribute('aria-current','page');else item.removeAttribute('aria-current');}
 setMenu(false,false);render();$('heading').focus();
}
function render(){
 let root=$('content');root.replaceChildren();let r=data.records;
 if(data.notificationsEnabled&&['dashboard','records','history','completed'].includes(tab)){const doc=el('a','Download enquiries PDF');doc.href='/api/admin/enquiries-pdf';doc.target='_blank';doc.rel='noopener noreferrer';doc.className='enquiries-pdf-link';root.append(doc);}
 if(tab==='dashboard'){
  const closed=new Set([...completed,'Cancelled','Returned']);
  const metrics=[['Total enquiries',r.length],['New enquiries',r.filter(x=>x.status==='New').length],['Active enquiries',r.filter(x=>x.status!=='New'&&!closed.has(x.status)).length],['Completed',r.filter(x=>completed.has(x.status)).length]];
  const grid=el('div',null,'stats');for(const [i,[label,value]] of metrics.entries()){let tile=el('div',null,'stat metric-'+i);tile.append(el('small',label),el('strong',String(value)));grid.append(tile);}
  const section=el('div',null,'section-heading');section.append(el('h2','Enquiries by service'));
  const historyHeading=el('div',null,'section-heading');
  historyHeading.append(el('h2','All enquiries'),button('View completed',()=>navigate('completed')));
  root.append(grid,section,categoryGrid(r),historyHeading);
 }
 if(tab==='completed')r=r.filter(x=>completed.has(x.status));
 if(tab==='records'&&!selectedService){root.append(categoryGrid(r));return;}
 if(tab==='records')r=r.filter(x=>enquiryCategory(x)===selectedService);
if(tab==='services'){root.append(table(data.services,[['Service',x=>x.name],['Price',x=>money(x.unit)],['Active',x=>x.active?'Yes':'No'],['Edit',x=>button('Edit',async()=>{let p=prompt('Unit price in rupees; blank for quote',x.unit==null?'':x.unit/100);if(p===null)return;let active=confirm('Enable this service? OK = enabled, Cancel = disabled');await api('admin/service',{name:x.name,unit:p.trim()===''?null:Math.round(Number(p)*100),active});await refresh();})]]));return;}
if(tab==='logs'){root.append(table(data.logs,[['Date',x=>x.at],['User',x=>x.actor],['Action',x=>x.action],['Record',x=>x.record_id]]));return;}
if(tab==='review'){root.append(el('p','Review service-specific requirements and document preparation.','muted'));root.append(table(r,[['Tracking ID',x=>x.trackingId||x.id],['Customer name',x=>x.name||'Not recorded'],['Mobile number',x=>x.mobile||'Not recorded'],['Service',x=>x.service],['Application type',x=>x.applicationType],['Prepared',x=>(x.prepared?.length||0)+' / '+(checklist[x.service]?.types[x.applicationType]?.length||0)],['Sample files',x=>x.samples?.length||0],['Review',x=>button('View documents',()=>edit(x))]]));return;}
if(tab==='documents'){root.append(button('Retry Google sync',async()=>{let x=await api('admin/sync',{});$('notice').textContent=JSON.stringify(x);await refresh();}));root.append(table(r,[['Tracking ID',x=>x.trackingId||x.id],['Sync',x=>x.error|| (x.dirty?'Pending':'Synced')],['Document',x=>{let a=el('a',x.doc_url?'Open private document':'Not generated');if(/^https:\/\/docs\.google\.com\//.test(x.doc_url||'')){a.href=x.doc_url;a.target='_blank';a.rel='noopener noreferrer';}return a;}]]));return;}
if(tab==='delivery')r=r.filter(x=>!x.fulfilment.startsWith('Digital'));let search=el('input');search.placeholder='Search reference, name, phone or status';search.setAttribute('aria-label','Search enquiries');let holder=el('div');function draw(){let term=search.value.toLowerCase();let matches=r.filter(x=>[x.id,x.trackingId,x.name,x.mobile,x.status,x.service,x.applicationType].join(' ').toLowerCase().includes(term));if(!matches.length){holder.replaceChildren(el('div',term?'No matching enquiries.':tab==='completed'?'No completed enquiries yet.':'No enquiries yet.','panel empty-state'));return;}holder.replaceChildren(table(matches,[['Tracking ID',x=>x.trackingId||x.id],['Customer name',x=>x.name||'Not recorded'],['Mobile number',x=>x.mobile||'Not recorded'],['Service',x=>x.service],['Application type',x=>x.applicationType],['Total',x=>money(x.total)],['Payment',x=>data.revenue?.mode==='disabled'?'Not enabled':x.paymentStatus],['Status',x=>statusBadge(x.status)],['Action',manageButton]]));}search.oninput=draw;const toolbar=el('div',null,'enquiry-toolbar');if(tab==='completed'||(tab==='records'&&selectedService))toolbar.append(button('All enquiries',()=>navigate('history')));
if(tab==='history')toolbar.append(button('View completed',()=>navigate('completed')));
if(tab==='records'&&selectedService)toolbar.append(button('All categories',()=>navigate('records')));toolbar.append(search,el('span',r.length+' enquiries','muted'));root.append(toolbar,holder);draw();}
function edit(x){let f=$('edit-form');f.elements.id.value=x.id;f.elements.status.replaceChildren(...statuses.map(s=>{let o=el('option',s);o.value=s;return o;}));f.elements.status.value=x.status;$('mark-completed').disabled=x.status==='Completed'||x.status==='Cancelled';f.elements.unit.value=x.unit==null?'':x.unit/100;f.elements.shipping.value=x.shipping/100;f.elements.courier.value=x.courier||'';f.elements.tracking.value=x.tracking||'';f.elements.notes.value=x.notes||'';$('summary').textContent=['Tracking ID: '+(x.trackingId||x.id),'Customer name: '+(x.name||'Not recorded'),'Mobile number: '+(x.mobile||'Not recorded'),x.service,x.category,x.quantity,x.fulfilment,x.address,x.pin,x.message].filter(Boolean).join(' · ');let panel=$('document-review');panel.replaceChildren(el('h3','Document review'),el('p',x.service+' · '+(x.applicationType||'Legacy enquiry')),el('p','Preparation is self-reported, not verified. Do not request sensitive identity documents through this website.','muted'));const items=checklist[x.service]?.types[x.applicationType]||[];for(const [i,label] of items.entries()){let row=el('div',null,'doc-review-row');row.append(el('strong',label));const file=(x.samples||[]).find(f=>Number(f.item)===i);row.append(el('p',(x.prepared||[]).includes(label)?'Marked prepared':'Not marked prepared','muted'));if(file){row.append(el('p','Sample uploaded · '+(file.original_size/1000000).toFixed(2)+' MB → '+(file.stored_size/1000000).toFixed(2)+' MB'));let a=el('a','Download sample document');a.href='/api/admin/sample?id='+encodeURIComponent(x.id)+'&item='+encodeURIComponent(file.item);row.append(a);}else row.append(el('small','No sample attachment'));panel.append(row);}if(!items.length)panel.append(el('p','No application-specific checklist available.'));if(x.hasArtwork){let a=el('a','Download fictional demo artwork');a.href='/api/admin/artwork?id='+encodeURIComponent(x.id);panel.append(a);}if(/^[6-9]\d{9}$/.test(x.mobile||'')&&!x.id.startsWith('DEMO-')){let call=el('a','Call customer');call.href='tel:+91'+x.mobile;let wa=el('a','WhatsApp customer');wa.href='https://wa.me/91'+x.mobile+'?text='+encodeURIComponent('Hello, regarding your enquiry '+(x.trackingId||x.id)+'.');wa.target='_blank';wa.rel='noopener noreferrer';let contacts=el('p');contacts.append(call,document.createTextNode(' · '),wa);panel.append(contacts);}$('edit-error').textContent='';$('edit').showModal();}
$('edit-form').onsubmit=async e=>{e.preventDefault();let b=Object.fromEntries(new FormData(e.target));b.unit=b.unit===''?null:Math.round(Number(b.unit)*100);b.shipping=Math.round(Number(b.shipping)*100);try{await api('admin/update',b);$('edit').close();await refresh();if(b.status==='Completed')$('notice').textContent='Completed. This record remains in All enquiries and Completed enquiries.';}catch(x){$('edit-error').textContent=x.message;}};$('mark-completed').onclick=()=>{const form=$('edit-form');if(confirm('Mark this enquiry completed? It will stay in All enquiries and Completed enquiries.')){form.elements.status.value='Completed';form.requestSubmit();}};$('close').onclick=()=>$('edit').close();async function enter(s){csrf=s.csrf;$('account-role').textContent=s.role==='staff'?'Staff':'Admin';for(const id of ['services','documents','logs']){const b=document.querySelector('[data-tab='+id+']');if(b)b.hidden=s.role==='staff';}await refresh();if(data.notificationsEnabled)setupNotifications();$('login').hidden=true;$('app').hidden=false;}$('login-form').onsubmit=async e=>{e.preventDefault();const submit=$('admin-submit');submit.disabled=true;$('login-error').textContent='';try{await enter(await api('login',Object.fromEntries(new FormData(e.target))));e.target.reset();setPasswordVisible(false);}catch(x){$('login-error').textContent=x.message;}finally{submit.disabled=false;}};$('logout').onclick=async()=>{await api('admin/logout',{});location.reload();};function setPasswordVisible(visible){$('admin-password').type=visible?'text':'password';const toggle=$('password-toggle');toggle.setAttribute('aria-label',visible?'Hide password':'Show password');toggle.setAttribute('aria-pressed',String(visible));if(visible){$('eye-open').setAttribute('hidden','');$('eye-closed').removeAttribute('hidden');}else{$('eye-open').removeAttribute('hidden');$('eye-closed').setAttribute('hidden','');}}
$('password-toggle').onclick=()=>setPasswordVisible($('admin-password').type==='password');
setPasswordVisible(false);
for(const name of categoryNames){const item=el('button',name);item.type='button';item.dataset.tab='records';item.dataset.service=name;$('service-nav').append(item);}
$('menu').onclick=()=>setMenu($('side').hidden);$('menu-close').onclick=()=>setMenu(false);$('menu-backdrop').onclick=()=>setMenu(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('side').hidden){e.preventDefault();setMenu(false);}});
$('nav').onclick=e=>{let b=e.target.closest('[data-tab]');if(!b)return;navigate(b.dataset.tab,b.dataset.service||null);};
api('admin/session').then(enter).catch(error=>{if(error.status!==401)$('login-error').textContent=error.message;});

// Returning visitors can load the public interface during a temporary hosting cold start.
if('serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register('/availability-worker.js').catch(()=>{});});}

// New enquiry notifications: owner-only endpoint, independent read state,
// 15-second badge refresh. No SMS, external messages or payment changes.
function setupNotifications(){
 if($('notification-bell'))return;
 const b=button('🔔 Notifications',()=>openNotifications());b.type='button';b.id='notification-bell';b.setAttribute('aria-label','New enquiry notifications');
 $('account-role').before(b);
 const d=el('dialog');d.id='notification-dialog';d.className='notification-dialog';
 const header=el('div',null,'section-heading');const close=button('Close',()=>d.close());close.type='button';header.append(el('h2','New enquiries'),close);
 const list=el('div');list.id='notification-list';d.append(header,list);document.body.append(d);
 refreshNotifications();if(!notificationTimer)notificationTimer=setInterval(refreshNotifications,15000);
}
async function refreshNotifications(){
 if(document.hidden||!data?.notificationsEnabled)return;
 try{const result=await api('admin/notifications');const bell=$('notification-bell');if(!bell)return;bell.textContent='🔔 Notifications'+(result.count?' ('+result.count+')':'');bell.setAttribute('aria-label','New enquiries unread: '+result.count);
  if($('notification-dialog')?.open)drawNotifications(result);
 }catch(e){ /* Retain previous badge on transient network failures. */ }
}
function drawNotifications(result){
 const list=$('notification-list');list.replaceChildren();
 if(!result.notifications.length){list.append(el('p','No unread enquiries.'));return;}
 const all=button('Mark all as read',async()=>{await api('admin/notification-read',{all:true});await refreshNotifications();});all.type='button';list.append(all);
 for(let i=0;i<result.notifications.length;i++){const n=result.notifications[i],row=el('div',null,'notification-row');const title=el('strong',(i+1)+'. '+n.name+' · '+n.service);const date=el('p','Tracking ID: '+n.tracking_id+' · '+new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'}).format(new Date(n.created))+' IST','muted');const view=button('View enquiry',async()=>{await refresh();const record=data.records.find(r=>r.id===n.id);if(!record){$('notice').textContent='Enquiry not found.';return;}await api('admin/notification-read',{id:n.id});$('notification-dialog').close();navigate('records',enquiryCategory(record));edit(record);await refreshNotifications();});view.type='button';row.append(title,date,view);list.append(row);}
}
async function openNotifications(){const d=$('notification-dialog');if(!d)return;d.showModal();$('notification-list').textContent='Loading…';try{drawNotifications(await api('admin/notifications'));}catch(e){$('notification-list').textContent=e.message;}}
