'use strict';
const assets={'/hero.png':'hero.png','/logo.png':'logo.png','/service-aadhaar.png':'service-aadhaar.png','/service-banking.png':'service-banking.png','/service-certificates.png':'service-certificates.png','/service-driving.png':'service-driving.png','/service-id-card.png':'service-id-card.png','/service-online.png':'service-online.png','/service-pan.png':'service-pan.png','/service-ration.png':'service-ration.png','/service-voter.png':'service-voter.png','/':'index.html','/robots.txt':'robots.txt','/sitemap.xml':'sitemap.xml','/index.html':'index.html','/hero.webp':'hero.webp','/service-aadhaar.webp':'service-aadhaar.webp','/service-pan.webp':'service-pan.webp','/service-voter.webp':'service-voter.webp','/service-ration.webp':'service-ration.webp','/service-certificates.webp':'service-certificates.webp','/service-id-card.webp':'service-id-card.webp','/service-driving.webp':'service-driving.webp','/service-banking.webp':'service-banking.webp','/service-online.webp':'service-online.webp','/logo.webp':'logo.webp','/whatsapp-logo.svg':'whatsapp-logo.svg','/availability-worker.js':'availability-worker.js','/customer.js':'customer.js','/requirements.js':'requirements.js','/admin':'admin.html','/admin.html':'admin.html','/admin.js':'admin.js','/admin.css':'admin.css'};
function customerPanelPage(html,preview){
 const disabled=preview?' disabled':'';
 const sections={
  CONTACT:'<label>Customer name *<input name="name" required maxlength="80" autocomplete="name" placeholder="Enter your name"'+disabled+'></label><label>Mobile number *<input name="mobile" type="tel" required maxlength="10" inputmode="numeric" autocomplete="tel-national" pattern="[6-9][0-9]{9}" placeholder="10-digit mobile number"'+disabled+'></label>',
  ORG:'<input type="hidden" name="organization" value="" disabled>',
  DELIVERY_OPTION:'',
  ADDRESS:'<div id="pin-field" class="hidden"><input type="hidden" name="pin" disabled></div><div id="address-field" class="hidden"><input type="hidden" name="address" disabled></div>',
  MESSAGE:'',
  CONSENT:preview?'':'<label class="full check"><input type="checkbox" name="consent" value="yes" required>I agree to be contacted about my enquiry.</label>'
 };
 for(const [key,content] of Object.entries(sections)){
  const start='<!-- DEMO_'+key+'_START -->',end='<!-- DEMO_'+key+'_END -->';
  const a=html.indexOf(start),b=html.indexOf(end);
  if(a<0||b<a)throw Error('Missing demo form section: '+key);
  html=html.slice(0,a)+content+html.slice(b+end.length);
 }
 html=html.replace('<!-- PREVIEW_NOTICE -->','').replace('Tell us what you need. We will confirm the price and service availability before payment.',preview?'Online submissions are not available yet. Choose the service you need and enquire on WhatsApp.':'Choose a service and submit your enquiry. Our team will contact you about the requirements.');
 html=html.replace('The owner must approve the final privacy, retention, delivery and refund policies before launch.','');
 if(preview)html=html.replace('index,follow,max-image-preview:large','noindex,nofollow').replace('Enter the 12-digit tracking ID you received after submitting your enquiry.','Enter the 12-digit tracking ID provided for your order.').replace("['file','Fill Details','Name, mobile and requirements'],['card','Get Tracking ID','Save your reference']","['chat','Enquire on WhatsApp','Ask our team for assistance'],['card','Confirm Requirements','Discuss the next steps']");
 return html;
}
const mime={'.xml':'application/xml; charset=utf-8','.txt':'text/plain; charset=utf-8','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};

module.exports={assets,mime,customerPanelPage};
