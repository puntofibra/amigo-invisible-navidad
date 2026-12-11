(()=>{'use strict';
let installPrompt=null;
const install=document.getElementById('pages-install'), share=document.getElementById('pages-share');
const modal=document.getElementById('modal'), content=document.getElementById('modal-content');
const standalone=matchMedia('(display-mode: standalone)');
function refreshInstall(){install.hidden=standalone.matches||navigator.standalone===true;}
function popup(title,body,link){
 const section=document.createElement('section');section.className='modal-inner';
 const h=document.createElement('h2');h.id='modal-title';h.textContent=title;
 const p=document.createElement('p');p.className='prose';p.textContent=body;
 section.append(h,p);
 if(link){const label=document.createElement('label');label.textContent='Enlace para participantes';
  const input=document.createElement('input');input.type='url';input.readOnly=true;input.value=link;
  input.addEventListener('focus',()=>input.select());label.append(input);
  const form=document.createElement('div');form.className='form';form.append(label);section.append(form);}
 const box=document.createElement('div');box.className='chipbar';
 const close=document.createElement('button');close.type='button';close.className='btn gold';close.textContent='Entendido';close.addEventListener('click',()=>modal.close());
 box.append(close);section.append(box);content.replaceChildren(section);modal.setAttribute('aria-labelledby',h.id);if(!modal.open)modal.showModal();
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;refreshInstall();});
window.addEventListener('appinstalled',()=>{installPrompt=null;install.hidden=true;});
standalone.addEventListener?.('change',refreshInstall);
install.addEventListener('click',async()=>{
 if(installPrompt){const ready=installPrompt;installPrompt=null;try{await ready.prompt();return;}catch{}}
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const android=/Android/.test(navigator.userAgent);
 if(ios)popup('Instalar la app','Abre el enlace en Safari, toca Compartir y elige «Añadir a pantalla de inicio». Si ves «Abrir como app web», déjalo activado.');
 else if(android)popup('Instalar la app','En Chrome, toca los tres puntos y elige «Instalar aplicación» o «Añadir a pantalla de inicio».');
 else popup('Instalar la app','Busca el icono de instalar en la barra de direcciones o la opción de instalar esta página en el menú de tu navegador.');
});
share.addEventListener('click',async()=>{
 const url=new URL('./',location.href).href;
 try{if(navigator.share){await navigator.share({title:'Amigo Invisible Pro',text:'Entra en nuestro Amigo Invisible con tu nombre y PIN.',url});return;}}catch(e){if(e.name==='AbortError')return;}
 try{if(navigator.clipboard){await navigator.clipboard.writeText(url);popup('Enlace copiado','Ya puedes pegarlo en WhatsApp o donde quieras.',url);return;}}catch{}
 popup('Compartir el enlace','Copia esta dirección y envíala a los participantes. No incluye ningún PIN.',url);
});
refreshInstall();
})();