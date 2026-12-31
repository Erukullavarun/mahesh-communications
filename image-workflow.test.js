'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const {PGlite}=require('@electric-sql/pglite'),{createApp}=require('./live-server');
test('extracted ZIP: relative image paths, embedded artwork, static catalog, every PNG served',async t=>{
 const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
 const script=html.slice(html.indexOf('const paths='),html.indexOf('renderCatalog();document.getElementById'));
 const catalog={innerHTML:''};vm.runInNewContext(script+'\nrenderCatalog()', {document:{getElementById:()=>catalog}});
 const images=[...catalog.innerHTML.matchAll(/<img src="([^"]+)"/g)].map(x=>x[1]);
 assert.equal(images.length,9);assert.ok(images.every(x=>!x.startsWith('/')&&x.endsWith('.png')));
 assert.equal((catalog.innerHTML.match(/class="service"/g)||[]).length,15);
 for(const name of ['logo.png','hero.png',...images]){const bytes=fs.readFileSync(path.join(__dirname,name));assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');}
 const sprite=html.match(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/);assert.ok(sprite);assert.equal(Buffer.from(sprite[1],'base64').subarray(0,4).toString(),'RIFF');
 assert.ok(!html.includes('src="/whatsapp-logo.svg"'));
 const db=new PGlite();const random=()=>crypto.randomBytes(32).toString('hex');
 const server=await createApp({db,origin:'http://127.0.0.1',ownerPassword:random(),staffPassword:random(),secure:false});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(async()=>{await new Promise(resolve=>server.close(resolve));await db.close()});
 const base='http://127.0.0.1:'+server.address().port;
 for(const name of ['logo.png','hero.png',...images,'whatsapp-logo.svg']){
  const r=await fetch(base+'/'+name);assert.equal(r.status,200,name);assert.match(r.headers.get('content-type'),name.endsWith('.png')?/image\/png/:/image\/svg/);
  assert.deepEqual(Buffer.from(await r.arrayBuffer()),fs.readFileSync(path.join(__dirname,name)));
 }
 const page=await (await fetch(base+'/')).text();assert.match(page,/src="hero.png"/);assert.match(page,/src="logo.png"/);
 const admin=await(await fetch(base+'/admin')).text();assert.match(admin,/src="logo.png"/);
});
