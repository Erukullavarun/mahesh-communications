const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const crypto=require('node:crypto');
const net=require('node:net');
const {spawn}=require('node:child_process');
const random=()=>crypto.randomBytes(32).toString('hex');

async function start(t, settings={}){
 const port=await new Promise((resolve,reject)=>{let s=net.createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{let p=s.address().port;s.close(()=>resolve(p));});});
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mc-test-'));
 const base='http://127.0.0.1:'+port,pw=random();
 const env={...process.env,NODE_ENV:settings.preview?'production':'test',DEPLOYMENT_STAGE:settings.preview?'preview':'local',HOST:'127.0.0.1',PORT:String(port),PUBLIC_ORIGIN:settings.preview?'https://preview.example.test':base,PAYMENT_MODE:settings.preview?'disabled':'demo',DATA_DIR:dir,ADMIN_USERNAME:'admin',ADMIN_INITIAL_PASSWORD:pw,PYTHON_COMMAND:'python3'};
 env.ENABLE_SYNTHETIC_ENQUIRIES=settings.synthetic===false?'no':'yes';
 delete env.GOOGLE_SYNC_URL;delete env.GOOGLE_SYNC_SECRET;
 const staffPw=random();if(settings.two){env.ACCOUNT_SETUP='two';env.OWNER_PASSWORD=pw;env.STAFF_PASSWORD=staffPw;}
 const child=spawn(process.execPath,['server.js'],{cwd:__dirname,env,stdio:'ignore'});
 t.after(async()=>{if(child.exitCode===null){child.kill();await new Promise(r=>child.once('exit',r));}fs.rmSync(dir,{recursive:true,force:true});});
 for(let i=0;i<50;i++){try{if((await fetch(base+'/healthz')).ok)break;}catch{} if(i===49)throw Error('Server not ready');await new Promise(r=>setTimeout(r,100));}
 let cookie='',csrf='';
 async function request(route, data, signed=false){
  const headers={};const cookies=[];
  if(signed){cookies.push(cookie);headers['x-csrf-token']=csrf;}
  if(cookies.length)headers.Cookie=cookies.join('; ');
  if(data!==undefined){headers['Content-Type']='application/json';headers.Origin=env.PUBLIC_ORIGIN;}
  return fetch(base+route,{method:data===undefined?'GET':'POST',headers,body:data===undefined?undefined:JSON.stringify(data)});
 }
 async function login(username='admin'){const r=await request('/api/login',{username,password:username==='staff1'?staffPw:pw});assert.equal(r.status,200);cookie=r.headers.get('set-cookie').split(';')[0];const session=await r.json();csrf=session.csrf;assert.ok(csrf);return session;}
 return {base,request,login};
}
test('local fictional application to admin, quote, demo payment, pickup and tracker',async t=>{
 const {request,login}=await start(t);
 const homepage=await (await request('/')).text();
 assert.match(homepage,/rel="canonical" href="https:\/\/maheshcommunications.in\//);
 const sitemap=await (await request('/sitemap.xml')).text();
 assert.match(sitemap,/<loc>https:\/\/maheshcommunications.in\/<\/loc>/);
 assert.match(await (await request('/robots.txt')).text(),/Sitemap: https:\/\/maheshcommunications.in\/sitemap.xml/);
 const key=random();
 const payload={name:'Fictional Test',mobile:'9000000000',service:'Aadhaar Card Assistance',application_type:'Address update',fulfilment:'Shop pickup',consent:'yes',request_id:random(),token:key,prepared:['0'],samples:[{item:'0',type:'image/png',data:'iVBORw0KGgoAAAANSUhEUgAAAHgAAAB4CAIAAAC2BqGFAAABHklEQVR4nO3QQREAIRDAsOP8e15UUB4kCjpdM/Nx3n874BVGR4yOGB0xOmJ0xOiI0RGjI0ZHjI4YHTE6YnTE6IjREaMjRkeMjhgdMTpidMToiNERoyNGR4yOGB0xOmJ0xOiI0RGjI0ZHjI4YHTE6YnTE6IjREaMjRkeMjhgdMTpidMToiNERoyNGR4yOGB0xOmJ0xOiI0RGjI0ZHjI4YHTE6YnTE6IjREaMjRkeMjhgdMTpidMToiNERoyNGR4yOGB0xOmJ0xOiI0RGjI0ZHjI4YHTE6YnTE6IjREaMjRkeMjhgdMTpidMToiNERoyNGR4yOGB0xOmJ0xOiI0RGjI0ZHjI4YHTE6YnTE6IjREaMjRkeMjhgdMTpidMToyAbEHQPt1IjfcAAAAABJRU5ErkJggg=='}],sample_consent:true};
 const r=await request('/api/enquiry',payload);assert.equal(r.status,200,await r.clone().text());const record=await r.json();assert.equal(record.status,'New');
 const duplicate=await request('/api/enquiry',payload);assert.equal(duplicate.status,200);assert.equal((await duplicate.json()).id,record.id);
 assert.equal((await request('/api/track',{id:record.id,token:key})).status,200);
 await login();
 const dashboard=await (await request('/api/admin/dashboard',undefined,true)).json();
 const entry=dashboard.records.find(x=>x.id===record.id);
 assert.equal(entry.applicationType,'Address update');assert.equal(entry.samples.length,1);assert.equal(entry.samples[0].label,'Accepted new address proof');
 const sample=await request('/api/admin/sample?id='+record.id+'&item=0',undefined,true);
 assert.equal(sample.status,200);assert.ok((await sample.arrayBuffer()).byteLength<=1000000);
 let quote=await request('/api/admin/update',{id:record.id,status:'Awaiting Payment',unit:10000,shipping:0},true);assert.equal(quote.status,200,await quote.clone().text());
 const checkout=await (await request('/api/checkout',{id:record.id,token:key})).json();assert.equal(checkout.amount,10000);
 const pay=await (await request('/api/demo-pay',{id:record.id,token:key})).json();assert.equal(pay.paid,true);
 let pickup=await request('/api/admin/update',{id:record.id,status:'Ready for Pickup',unit:10000,shipping:0},true);assert.equal(pickup.status,200);
 let track=await (await request('/api/track',{id:record.id,token:key})).json();assert.equal(track.status,'Ready for Pickup');assert.equal(track.paid,true);
});
test('public free demo without customer login, synthetic enquiries and protected admin',async t=>{
 const {base,request,login}=await start(t,{preview:true});
 const landing=await fetch(base+'/');assert.equal(landing.status,200);assert.equal(landing.headers.get('www-authenticate'),null);
 assert.equal(landing.headers.get('x-robots-tag'),'noindex, nofollow');assert.equal(landing.headers.get('cache-control'),'no-store');
 const html=await landing.text();assert.doesNotMatch(html,/Test enquiries only. Do not submit real documents/);assert.match(html,/Customer name \*/);assert.doesNotMatch(html,/PREVIEW —|PUBLIC DEMO —/);assert.match(html,/https:\/\/www.instagram.com\/brandova_solutions_\//);assert.match(html,/All rights reserved/);assert.doesNotMatch(html,/Private tracking key/);assert.match(html,/enquiry-form/);
 assert.match(html,/name="name" required/);assert.match(html,/name="mobile" type="tel" required/);assert.doesNotMatch(html,/name="(?:email|message)"|Customer demo sign in|preview-logout|<option>Home delivery/);
 assert.doesNotMatch(await (await fetch(base+'/customer.js')).text(),/Test tracking records may reset because this service uses temporary storage/);
 for(const asset of ['/customer.js','/requirements.js','/hero.webp','/logo.webp'])assert.equal((await fetch(base+asset)).status,200);
 for(const slug of ['aadhaar','pan','voter','ration','certificates','id-card','driving','banking','online']){
  assert.match(html,new RegExp(",'"+slug+"',"));
  const response=await fetch(base+'/service-'+slug+'.webp');
  assert.equal(response.status,200);
  assert.equal(response.headers.get('content-type'),'image/webp');
  const bytes=Buffer.from(await response.arrayBuffer());
  assert.equal(bytes.subarray(0,4).toString(),'RIFF');
  assert.equal(bytes.subarray(8,12).toString(),'WEBP');
 }
 assert.match(html,/services.map\(/);
 assert.doesNotMatch(html,/id="all-services"/);
 const whatsappLinks=[...html.matchAll(/href="(https:\/\/wa\.me\/[^"]+)"/g)].map(match=>new URL(match[1]));
 assert.equal(whatsappLinks.length,5);
 const whatsappAnchors=[...html.matchAll(/<a class="[^"]*whatsapp-link[^"]*" href="https:\/\/wa\.me\/[^"]+"[^>]*>(.*?)<\/a>/g)];
 assert.equal(whatsappAnchors.length,5);
 for(const match of whatsappAnchors){
  assert.match(match[1],/class="whatsapp-logo" src="\/whatsapp-logo.svg"/);
  assert.doesNotMatch(match[1],/data-icon="chat"/);
 }
 const logo=await fetch(base+'/whatsapp-logo.svg');
 assert.equal(logo.status,200);
 assert.equal(logo.headers.get('content-type'),'image/svg+xml');
 assert.match(await logo.text(),/viewBox="0 0 720 720"/);

 for(const link of whatsappLinks)assert.equal(link.pathname,'/919493835677');
 assert.equal(whatsappLinks.filter(link=>link.searchParams.get('text')==='Hi Mahesh Communications, I would like to enquire about your services.').length,4);
 assert.equal(whatsappLinks.filter(link=>link.searchParams.get('text')==='Hi Mahesh Communications, I would like an update on my order.').length,1);

 const index=await fetch(base+'/index.html');assert.doesNotMatch(await index.text(),/Test enquiries only. Do not submit real documents/);
 const legacy=await fetch(base+'/preview-login',{redirect:'manual'});assert.equal(legacy.status,303);assert.equal(legacy.headers.get('location'),'/');
 assert.equal((await request('/api/preview/login',{})).status,404);
 const admin=await fetch(base+'/admin');assert.equal(admin.status,200);assert.match(await admin.text(),/Admin &amp; staff sign in/);
 assert.equal((await request('/api/admin/dashboard')).status,401);
 assert.match(await (await request('/robots.txt')).text(),/Disallow: \//);
 assert.equal((await request('/sitemap.xml')).status,404);
 const cfg=await (await request('/api/config')).json();assert.equal(cfg.preview,true);assert.equal(cfg.mode,'disabled');assert.equal(cfg.analyticsEnabled,false);
 assert.equal((await request('/api/analytics/view',{consent:true,client_id:'1.2',session_id:3})).status,404);
 assert.equal((await request('/api/enquiry',{})).status,404);
 const payload={name:'Test Customer 1',mobile:'0000000001',service:'Aadhaar Card Assistance',application_type:'Address update',category:'',quantity:'1',fulfilment:'Shop pickup',consent:'yes',request_id:random(),token:random(),prepared:['0']};
 const r=await request('/api/demo-enquiry',payload);assert.equal(r.status,200,await r.clone().text());
 const record=await r.json();assert.match(record.id,/^DEMO-/);assert.equal(record.applicationType,'Address update');
 const dup=await request('/api/demo-enquiry',payload);const duplicate=await dup.json();assert.equal(duplicate.id,record.id);assert.match(record.trackingId,/^\d{12}$/);assert.equal(duplicate.trackingId,record.trackingId);
 const status=await (await request('/api/track-status',{id:record.trackingId})).json();assert.deepEqual(Object.keys(status).sort(),['status','trackingId','updated']);assert.equal(status.status,'New');
 assert.equal((await request('/api/track-status',{id:'abc'})).status,400);
 assert.equal((await request('/api/demo-enquiry',{...payload,name:'Sample'})).status,400);
 assert.equal((await request('/api/track',{id:record.id,token:payload.token})).status,404);
 assert.equal((await request('/api/checkout',{id:record.id,token:payload.token})).status,404);
 assert.equal((await request('/api/admin/dashboard')).status,401);
 await login();const data=await (await request('/api/admin/dashboard',undefined,true)).json();
 assert.equal(data.records.length,1);assert.equal(data.records[0].name,'Test Customer 1');assert.equal(data.records[0].mobile,'0000000001');assert.equal(data.records[0].email,'');assert.equal(data.records[0].samples.length,0);assert.equal(data.records[0].applicationType,'Address update');
 assert.equal((await request('/api/admin/update',{id:record.id,status:'Completed',unit:null,shipping:0},true)).status,200);assert.equal((await (await request('/api/track-status',{id:record.trackingId})).json()).status,'Completed');
 assert.equal((await request('/api/admin/logout',{},true)).status,200);assert.equal((await request('/api/admin/dashboard',undefined,true)).status,401);
});

test('analytics payload is opt-in, allowlisted and contains no customer or tracking data',async()=>{
 const a=require('./analytics.js');
 const conf={NODE_ENV:'production',PUBLIC_ORIGIN:'https://maheshcommunications.in',GA4_ENABLED:'yes',GA4_MEASUREMENT_ID:'G-1234567890',GA4_API_SECRET:'fictional-test-secret'};
 assert.equal(a.settings(conf).enabled,true);
 for(const e of [{NODE_ENV:'test'},{DEPLOYMENT_STAGE:'preview'},{GA4_ENABLED:'no'},{PUBLIC_ORIGIN:'https://preview.example.test'},{GA4_API_SECRET:''}])assert.equal(a.settings({...conf,...e}).enabled,false);
 let received=null;
 const fake=async(url,opts)=>{received=JSON.parse(opts.body);return {ok:true}};
 const visitor={consent:true,client_id:'1234.56789',session_id:123456789,name:'Fictional',phone:'9000000000',email:'fictional@example.invalid',document:'not sent',token:'not sent',id:'not sent',url:'https://example.invalid/private?token=secret'};
 assert.equal(await a.send(a.settings(conf),'generate_lead',visitor,fake),true);
 assert.deepEqual(received,{client_id:'1234.56789',consent:{ad_user_data:'DENIED',ad_personalization:'DENIED'},events:[{name:'generate_lead',params:{session_id:123456789,page_location:'https://maheshcommunications.in/',page_title:'Mahesh Communications'}}]});
 assert.equal(a.payload('admin_login',visitor),null);
 assert.equal(a.payload('generate_lead',{...visitor,consent:false}),null);
 assert.equal(a.payload('page_view',{...visitor,client_id:'email@example.invalid'}),null);
 received=null;assert.equal(await a.send(a.settings({...conf,DEPLOYMENT_STAGE:'preview'}),'page_view',visitor,fake),false);assert.equal(received,null);
});

test('admin hamburger navigation and category separation without revenue page',()=>{
 const vm=require('node:vm');
 class Element{
  constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.style={};this.attrs={};this.hidden=false;this.inert=false;this.textContent='';this.value='';this.classList={toggle:()=>{}};}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  setAttribute(k,v){this.attrs[k]=v;}
  removeAttribute(k){delete this.attrs[k];}
  focus(){this.focused=true;}
  querySelectorAll(){return this.children.flatMap(x=>x instanceof Element?[...(x.dataset.tab?[x]:[]),...x.querySelectorAll()]:[]);}
 }
 const nodes=new Map(),listeners={};
 const get=id=>{if(!nodes.has(id))nodes.set(id,new Element(id));return nodes.get(id)};
 const document={getElementById:get,createElement:tag=>new Element(tag),body:get('body'),addEventListener:(type,fn)=>{listeners[type]=fn;}};
 get('nav').append(get('service-nav'));get('side').hidden=true;
 const context=vm.createContext({document,Node:Element,checklist:require('./requirements.js'),fetch:async()=>({ok:false,json:async()=>({error:'Not signed in'})})});
 const source=fs.readFileSync(path.join(__dirname,'admin.js'),'utf8');vm.runInContext(source,context);
 const html=fs.readFileSync(path.join(__dirname,'admin.html'),'utf8');assert.match(html,/id="menu"[^>]+aria-expanded="false"/);assert.doesNotMatch(html,/data-tab="revenue"/);assert.doesNotMatch(html,/id="mode"/);assert.doesNotMatch(source,/Payment mode:|Google sync /);
 assert.equal(get('service-nav').children.length,Object.keys(require('./requirements.js')).length);
 assert.match(html,/id="admin-password"[^>]+type="password"/);assert.match(html,/id="password-toggle" type="button"/);
 assert.equal(get('admin-password').type,'password');get('password-toggle').onclick();assert.equal(get('admin-password').type,'text');assert.equal(get('password-toggle').attrs['aria-label'],'Hide password');get('password-toggle').onclick();assert.equal(get('admin-password').type,'password');

 get('menu').onclick();assert.equal(get('side').hidden,false);assert.equal(get('admin-main').inert,true);assert.equal(get('menu').attrs['aria-expanded'],'true');
 listeners.keydown({key:'Escape',preventDefault(){}});assert.equal(get('side').hidden,true);assert.equal(get('admin-main').inert,false);
 get('menu').onclick();get('menu-backdrop').onclick();assert.equal(get('side').hidden,true);
 const records=[{id:'FICTIONAL-A',name:'Example A',mobile:'9000000000',status:'New',service:'Aadhaar Card Assistance',applicationType:'Address update',total:null,paymentStatus:'Unpaid'},{id:'FICTIONAL-B',name:'Example B',mobile:'9000000001',status:'New',service:'PAN Card Assistance',applicationType:'Existing PAN – correction',total:null,paymentStatus:'Unpaid'}];
 context.fixture=records;
 vm.runInContext("data={records:fixture,revenue:{mode:'disabled'}}; navigate('records','Aadhaar Card Assistance')",context);
 const textOf=n=>typeof n==='string'?n:n.textContent+' '+n.children.map(textOf).join(' ');
 const visible=textOf(get('content'));assert.match(visible,/FICTIONAL-A/);assert.doesNotMatch(visible,/FICTIONAL-B/);assert.match(visible,/Not enabled/);
 vm.runInContext("navigate('records','PAN Card Assistance')",context);assert.match(textOf(get('content')),/FICTIONAL-B/);assert.doesNotMatch(textOf(get('content')),/FICTIONAL-A/);
 vm.runInContext("navigate('dashboard')",context);assert.match(textOf(get('content')),/Enquiries by service/);assert.doesNotMatch(textOf(get('content')),/Revenue|receipts/);assert.match(textOf(get('content')),/Recent enquiries/);assert.match(textOf(get('content')),/FICTIONAL-A/);assert.match(html,/id="account-role"/);
});

test('two-account preview has owner/staff roles and owner-only settings',async t=>{
 const {request,login}=await start(t,{preview:true,two:true});
 assert.equal((await login('staff1')).role,'staff');assert.equal((await request('/api/login',{username:'staff',password:'fictional-old-account-password'})).status,401);
 assert.equal((await request('/api/admin/service',{name:'Aadhaar Card Assistance',unit:null,active:true},true)).status,403);
 assert.equal((await request('/api/admin/sync',{},true)).status,403);
 const dashboard=await (await request('/api/admin/dashboard',undefined,true)).json();
 assert.deepEqual(dashboard.logs,[]);
 assert.equal((await login()).role,'admin');
 assert.equal((await request('/api/admin/service',{name:'Aadhaar Card Assistance',unit:null,active:true},true)).status,200);
});

test('customer tracking form resets, accepts copied IDs and ignores stale responses', async()=>{
 const vm=require('node:vm');
 const handlers=new Map();
 function node(){return {textContent:'',children:[],open:false,disabled:false,value:'',addEventListener(type,fn){handlers.set(this.type+':'+type,fn);},replaceChildren(){this.children=[];this.textContent='';},append(...items){this.children.push(...items);}};}
 const dialog={...node(),type:'dialog'},button={...node(),type:'button'},input={...node(),type:'input'},result=node(),tracking={...node(),type:'form',elements:{id:input}};
 const requests=[];
 const context={tracking,result,AbortController,Intl,Date,api:(path,data,options)=>new Promise(resolve=>requests.push({path,data,signal:options.signal,resolve})),document:{getElementById:id=>id==='tracking'?dialog:button,createElement:node},openTracking:()=>{dialog.open=true;input.value='';}};
 vm.createContext(context);
 const source=fs.readFileSync(path.join(__dirname,'customer.js'),'utf8');
 vm.runInContext(source.slice(source.indexOf("const trackDialog=")),context);
 const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
 assert.equal((html.match(/data-open="tracking"/g)||[]).length,2);
 assert.match(html,/id="track-submit"/);
 vm.runInContext('openTracking()',context);
 assert.equal(input.value,'');assert.equal(button.disabled,false);
 const paste=handlers.get('input:paste');paste({clipboardData:{getData:()=> '1234 5678 9012'},preventDefault(){}});
 assert.equal(input.value,'123456789012');
 const submit=handlers.get('form:submit');const first=submit({preventDefault(){}});
 assert.equal(requests[0].path,'track-status');assert.equal(requests[0].data.id,'123456789012');assert.equal(button.disabled,true);
 vm.runInContext('openTracking()',context);
 assert.equal(requests[0].signal.aborted,true);
 requests[0].resolve({status:'New',trackingId:'123456789012',updated:'2026-12-18T08:00:00Z'});await first;
 assert.equal(result.children.length,0);assert.equal(input.value,'');
 input.value='123456789012';const second=submit({preventDefault(){}});
 requests[1].resolve({status:'Completed',trackingId:'123456789012',updated:'2026-12-18T08:00:00Z'});await second;
 assert.equal(result.children[0].textContent,'Current status: Completed');assert.equal(button.disabled,false);
});

test('all nine services require both fictional contact fields and display them in admin',async t=>{
 const {base,request,login}=await start(t,{preview:true});
 const services=require('./requirements.js');
 const html=await (await fetch(base+'/')).text();
 assert.match(html,/id="other-service-field">Service required/);
 assert.match(html,/name="other_service" type="text" minlength="3" maxlength="80" autocomplete="off" disabled/);
 assert.match(html,/otherInput.required=other;otherInput.disabled=!other/);
 let i=0;
 for(const [service,definition] of Object.entries(services)){
  i++;
  const payload={name:'Test Customer '+i,mobile:'000000'+String(i).padStart(4,'0'),service,application_type:Object.keys(definition.types)[0],category:service==='ID Card Services'?'School ID Cards':'',quantity:'1',fulfilment:'Shop pickup',consent:'yes',request_id:random(),token:random(),prepared:[]};
  for(const invalid of [{name:''},{mobile:''},{name:'Real name'},{mobile:'9876543210'}]){
   const r=await request('/api/demo-enquiry',{...payload,...invalid});assert.equal(r.status,400,service+' must reject missing or real contact data');
  }
  if(service==='Other Online Services'){
   for(const other_service of [undefined,'','   ','A'.repeat(81),'9876543210','someone@example.test']){
    const r=await request('/api/demo-enquiry',{...payload,other_service});assert.equal(r.status,400,'Other services must require a short service-only description');
   }
   payload.other_service='Passport appointment assistance';
  }else{
   const invalid=await request('/api/demo-enquiry',{...payload,other_service:'Passport appointment assistance'});assert.equal(invalid.status,400);
  }
  const r=await request('/api/demo-enquiry',payload);assert.equal(r.status,200,await r.clone().text());
 }
 assert.equal(i,9);await login();const data=await (await request('/api/admin/dashboard',undefined,true)).json();assert.equal(data.records.length,9);
 for(const r of data.records){assert.match(r.name,/^Test Customer [0-9]+$/);assert.match(r.mobile,/^000000[0-9]{4}$/);}
 assert.equal(data.records.find(r=>r.service==='Other Online Services').message,'Service required: Passport appointment assistance');
 const adminSource=fs.readFileSync(path.join(__dirname,'admin.js'),'utf8');assert.match(adminSource,/Customer name/);assert.match(adminSource,/Mobile number/);
});

test('login errors are clear and repeated failed sign-ins remain rate limited',async t=>{
 const {request}=await start(t,{preview:true,two:true});
 for(let i=0;i<8;i++){
  const response=await request('/api/login',{username:'admin',password:'dummy-invalid-password'});
  assert.equal(response.status,401);
  assert.equal((await response.json()).error,'Incorrect username or password.');
 }
 const paused=await request('/api/login',{username:'admin',password:'dummy-invalid-password'});
 assert.equal(paused.status,429);
 const body=await paused.json();
 assert.match(body.error,/^Sign-in paused for security. Available again in about [0-9]+ minutes?\.$/);
 assert.ok(body.retryAfterSeconds>0);assert.equal(paused.headers.get('retry-after'),String(body.retryAfterSeconds));
 assert.doesNotMatch(body.error,/Too many attempts|Try again later/i);
 assert.equal(paused.headers.get('set-cookie'),null);
 assert.equal((await request('/api/admin/dashboard')).status,401);
});


test('successful staff and owner sign-ins do not consume failed-attempt limits',async t=>{
 const {request,login}=await start(t,{preview:true,two:true});
 for(let i=0;i<12;i++){
  assert.equal((await login(i%2===0?'staff1':'admin')).role,i%2===0?'staff':'admin');
 }
 const failed=await request('/api/login',{username:'staff1',password:'dummy-invalid-password'});
 assert.equal(failed.status,401);
 assert.equal((await failed.json()).error,'Incorrect username or password.');
 assert.equal((await login('staff1')).role,'staff');
 assert.equal((await login()).role,'admin');
});

test('hosted preview offers real contact through WhatsApp without accepting online enquiries',async t=>{
 const {base,request,login}=await start(t,{preview:true,synthetic:false});
 const html=await (await fetch(base)).text();
 assert.match(html,/Customer name \*/);assert.match(html,/Mobile number \*/);
 assert.match(html,/name="name" required[^>]+disabled/);assert.match(html,/name="mobile"[^>]+disabled/);
 assert.match(html,/Online submissions are not available yet/);
 assert.match(html,/id="submit-button" disabled hidden/);
 assert.match(html,/id="enquiry-whatsapp"/);
 assert.doesNotMatch(html,/Customer name \(test\)|Mobile number \(test\)|Submit test enquiry|Test Customer|test enquiry and records/);
 const config=await (await request('/api/config')).json();assert.equal(config.acceptEnquiries,false);
 const payload={name:'Test Customer 1',mobile:'0000000001',service:'Aadhaar Card Assistance',application_type:'Address update',category:'',quantity:'1',fulfilment:'Shop pickup',consent:'yes',request_id:random(),token:random(),prepared:['0']};
 assert.equal((await request('/api/enquiry',payload)).status,404);
 assert.equal((await request('/api/demo-enquiry',payload)).status,404);
 await login();assert.equal((await (await request('/api/admin/dashboard',undefined,true)).json()).records.length,0);
});

test('WhatsApp enquiry contains the selected service and type, not customer contact fields',()=>{
 const vm=require('node:vm');
 const source=fs.readFileSync(path.join(__dirname,'customer.js'),'utf8');
 const link={},submit={},service={value:'Aadhaar Card Assistance'},typeSelect={value:'Address update'};
 const form={elements:{name:{value:'Example Person'},mobile:{value:'0000000000'},other_service:{value:''}}};
 const context=vm.createContext({config:{acceptEnquiries:false},submit,enquiryWhatsApp:link,service,typeSelect,form});
 vm.runInContext(source.slice(source.indexOf('function validOther'),source.indexOf("service.addEventListener('change',()=>{drawChecklist")),context);
 vm.runInContext('refreshEnquiryActions()',context);
 assert.equal(submit.hidden,true);assert.equal(link.hidden,false);
 let url=new URL(link.href);assert.equal(url.pathname,'/919493835677');assert.match(url.searchParams.get('text'),/Aadhaar Card Assistance.*Address update/);assert.doesNotMatch(link.href,/Example|0000000000/);
 service.value='Other Online Services';typeSelect.value='';form.elements.other_service.value='Passport appointment assistance';
 vm.runInContext('refreshEnquiryActions()',context);assert.match(new URL(link.href).searchParams.get('text'),/Service required: Passport appointment assistance/);
 form.elements.other_service.value='999999999999';vm.runInContext('refreshEnquiryActions()',context);assert.doesNotMatch(link.href,/999999999999/);
 context.config.acceptEnquiries=true;vm.runInContext('refreshEnquiryActions()',context);assert.equal(submit.disabled,false);assert.equal(link.hidden,true);
});
