'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),{assets,customerPanelPage}=require('../customer-page');
const endpoint=process.env.MAHESH_SUPABASE_URL||"https://rvjctnyeqjruagyjcqia.supabase.co";
if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(endpoint||'')) throw Error('Set MAHESH_SUPABASE_URL to the dedicated project HTTPS URL (not the VIBRAHH URL).');
const out=path.join(root,'dist');fs.mkdirSync(out,{recursive:true});
for(const name of new Set(Object.values(assets))) {
 if(!fs.existsSync(path.join(root,name)))continue;
 if(name==='index.html'){
  let html=customerPanelPage(fs.readFileSync(path.join(root,name),'utf8'),false);
  const webOrigin=process.env.MAHESH_PUBLIC_ORIGIN||'https://maheshcommunications.in';if(!webOrigin.startsWith('https://')||new URL(webOrigin).origin!==webOrigin)throw Error('Set the exact website HTTPS origin.');
  html=html.replaceAll('https://maheshcommunications.in',webOrigin).replaceAll('https://maheshcommunications.onrender.com/logo.png',webOrigin+'/logo.png');
  if(process.env.MAHESH_INDEXABLE!=='yes')html=html.replace('index,follow,max-image-preview:large','noindex,nofollow');
  fs.writeFileSync(path.join(out,name),html);
 }else fs.copyFileSync(path.join(root,name),path.join(out,name));
}
fs.writeFileSync(path.join(out,'_redirects'),'/api/* '+endpoint+'/functions/v1/mahesh-api/api/:splat 200!\n/healthz '+endpoint+'/functions/v1/mahesh-api/healthz 200!\n/admin /admin.html 200\n');
fs.writeFileSync(path.join(out,'_headers'),'/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  X-Frame-Options: DENY\n  Content-Security-Policy: default-src \'self\'; script-src \'self\' \'unsafe-inline\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data: https:; connect-src \'self\'; form-action \'self\'; base-uri \'none\'; frame-ancestors \'none\'\n/admin*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-store\n/api/*\n  Cache-Control: no-store\n');
if(process.env.MAHESH_INDEXABLE==='yes'){const webOrigin=process.env.MAHESH_PUBLIC_ORIGIN||'https://maheshcommunications.in';fs.writeFileSync(path.join(out,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+webOrigin+'/</loc></url></urlset>\n');fs.writeFileSync(path.join(out,'robots.txt'),'User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: '+webOrigin+'/sitemap.xml\n');}
if(process.env.MAHESH_INDEXABLE!=='yes'){
 fs.writeFileSync(path.join(out,'robots.txt'),'User-agent: *\nDisallow: /\n');
 fs.rmSync(path.join(out,'sitemap.xml'),{force:true});
}
console.log('Static site built. Only deploy dist/; never publish the repository root.');
