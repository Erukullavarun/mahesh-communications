'use strict';
const form=document.getElementById('preview-form'),pwd=document.getElementById('password'),toggle=document.getElementById('toggle'),submit=document.getElementById('submit'),status=document.getElementById('status');
toggle.addEventListener('click',()=>{
 const visible=pwd.type==='text';pwd.type=visible?'password':'text';
 toggle.textContent=visible?'Show':'Hide';toggle.setAttribute('aria-pressed',String(!visible));
});
form.addEventListener('submit',async e=>{
 e.preventDefault();if(submit.disabled)return;submit.disabled=true;status.textContent='Signing in…';
 try{
  const response=await fetch('/api/preview/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:form.elements.username.value,password:pwd.value}),credentials:'same-origin',cache:'no-store'});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||'Sign-in failed. Please try again.');
  pwd.value='';window.location.replace('/');
 }catch(err){status.textContent=err.message==='Failed to fetch'?'The preview is waking up. Please try again in a moment.':err.message;submit.disabled=false;pwd.focus();}
});
