const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),net=require('node:net');
const {PGlite}=require('@electric-sql/pglite');
const {createApp}=require('./live-server');
const random=()=>crypto.randomBytes(32).toString('hex');
const requirements=require('./requirements');
test('persistent customer enquiry lifecycle, admin/staff permissions and restart',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mc-pg-')),ownerPassword=random(),staffPassword=random();
 let db,server,selectedOwner,selectedStaff;
 const port=await new Promise(resolve=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const port=s.address().port;s.close(()=>resolve(port));});});
 const base='http://127.0.0.1:'+port;
 async function start(){db=new PGlite(dir);server=await createApp({db,origin:base,ownerPassword:selectedOwner||ownerPassword,staffPassword:selectedStaff||staffPassword,secure:false,ownerSelectedPasswords:!!selectedOwner});await new Promise(resolve=>server.listen(port,'127.0.0.1',resolve));}
 async function stop(){if(server){await new Promise(resolve=>server.close(resolve));server=null;}if(db){await db.close();db=null;}}
 t.after(async()=>{await stop();fs.rmSync(dir,{recursive:true,force:true});});
 await start();
 async function request(route,data,session){const headers={};if(data){headers['Content-Type']='application/json';headers.Origin=base;}if(session){headers.Cookie=session.cookie;headers['X-CSRF-Token']=session.csrf;}return fetch(base+route,{method:data?'POST':'GET',headers,body:data?JSON.stringify(data):undefined});}
 async function login(username,password){const r=await request('/api/login',{username,password});assert.equal(r.status,200,await r.clone().text());return {cookie:r.headers.get('set-cookie').split(';')[0],...(await r.json())};}
 const config=await (await request('/api/config')).json();assert.equal(config.acceptEnquiries,true);assert.equal(config.services.length,Object.keys(requirements).length);
 const html=await (await request('/')).text();assert.match(html,/name="name" required maxlength="80" autocomplete="name" placeholder="Enter your name">/);assert.doesNotMatch(html,/Online submissions are not available yet/);
 assert.equal((await request('/api/admin/dashboard')).status,401);
 const owner=await login('admin',ownerPassword),staff=await login('staff1',staffPassword);
 const payload={name:'Local Example',mobile:'6000000000',service:'Aadhaar Card Assistance',application_type:'Address update',category:'',quantity:'1',fulfilment:'Shop pickup',prepared:['0'],consent:'yes',request_id:random(),token:random()};
 for(const invalid of [{...payload,name:''},{...payload,mobile:''},{...payload,mobile:'1234'},{...payload,application_type:'Unknown'},{...payload,document:'not accepted'}])assert.equal((await request('/api/enquiry',invalid)).status,400);
 const res=await request('/api/enquiry',payload);assert.equal(res.status,200,await res.clone().text());const first=await res.json();assert.match(first.trackingId,/^\d{12}$/);assert.equal(first.status,'New');
 assert.deepEqual(await (await request('/api/enquiry',payload)).json(),first);
 const notices=await (await request('/api/admin/notifications',undefined,owner)).json();assert.equal(notices.count,1);assert.equal(notices.notifications[0].tracking_id,first.trackingId);assert.equal(notices.notifications[0].name,payload.name);
 assert.equal((await request('/api/admin/notifications')).status,401);
 assert.equal((await request('/api/admin/notifications',undefined,staff)).status,403);
 assert.equal((await request('/api/admin/notification-read',{id:notices.notifications[0].id},staff)).status,403);
 assert.equal((await request('/api/admin/notification-read',{id:notices.notifications[0].id},owner)).status,200);
 assert.equal((await (await request('/api/admin/notifications',undefined,owner)).json()).count,0);
 const pdf=await request('/api/admin/enquiries-pdf',undefined,owner);assert.equal(pdf.status,200);assert.match(pdf.headers.get('content-type'),/application\/pdf/);assert.match(await pdf.text(),/%PDF-1.4/);assert.equal((await request('/api/admin/enquiries-pdf',undefined,staff)).status,403);
 const status=await (await request('/api/track-status',{id:first.trackingId})).json();assert.deepEqual(Object.keys(status).sort(),['status','trackingId','updated']);
 let dashboard=await (await request('/api/admin/dashboard',undefined,staff)).json();assert.equal(dashboard.records.length,1);const record=dashboard.records[0];assert.equal(record.name,payload.name);assert.equal(record.mobile,payload.mobile);assert.equal(record.prepared.length,1);assert.equal(record.trackingId,first.trackingId);assert.equal(record.token_hash,undefined);
 assert.equal((await request('/api/admin/service',{name:payload.service,active:false,unit:null},staff)).status,403);
 assert.equal((await request('/api/admin/update',{id:record.id,status:'Completed',unit:null},staff)).status,200);
 assert.equal((await (await request('/api/track-status',{id:first.trackingId})).json()).status,'Completed');
 for(const [service,spec] of Object.entries(requirements)){
  if(service===payload.service)continue;
  const p={...payload,service,application_type:Object.keys(spec.types)[0],request_id:random(),token:random(),prepared:[]};
  if(service==='Other Online Services'){assert.equal((await request('/api/enquiry',p)).status,400);p.other_service='Passport appointment assistance';}
  if(service==='ID Card Services'){p.category='School ID Cards';p.quantity='2';}
  const r=await request('/api/enquiry',p);assert.equal(r.status,200,await r.clone().text());assert.match((await r.json()).trackingId,/^\d{12}$/);
 }
 dashboard=await (await request('/api/admin/dashboard',undefined,owner)).json();assert.equal(dashboard.records.length,Object.keys(requirements).length);assert.ok(dashboard.records.some(r=>r.message.includes('Passport appointment assistance')));
 await stop();await start();
 assert.equal((await (await request('/api/admin/notifications',undefined,owner)).json()).count,Object.keys(requirements).length-1);
 dashboard=await (await request('/api/admin/dashboard',undefined,owner)).json();assert.equal(dashboard.records.length,Object.keys(requirements).length);assert.equal((await (await request('/api/track-status',{id:first.trackingId})).json()).status,'Completed');
 // Explicit owner-chosen long passphrases must rotate only credentials, invalidate
 // previous sessions, and preserve the customer data and tracking workflow.
 selectedOwner='Local Owner Passphrase!';selectedStaff='Local Staff Passphrase!';
 await stop();await start();
 assert.equal((await request('/api/admin/dashboard',undefined,owner)).status,401);
 assert.equal((await request('/api/admin/dashboard',undefined,staff)).status,401);
 assert.equal((await request('/api/login',{username:'admin',password:ownerPassword})).status,401);
 const rotatedOwner=await login('admin',selectedOwner),rotatedStaff=await login('staff1',selectedStaff);
 assert.equal((await (await request('/api/admin/dashboard',undefined,rotatedOwner)).json()).records.length,Object.keys(requirements).length);
 assert.equal((await (await request('/api/admin/dashboard',undefined,rotatedStaff)).json()).records.length,Object.keys(requirements).length);
 assert.equal((await (await request('/api/track-status',{id:first.trackingId})).json()).status,'Completed');
});
