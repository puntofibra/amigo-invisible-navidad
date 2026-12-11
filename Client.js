(()=>{'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]),key='aip-puntofibra-navidad-v1',fmt=new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}),server=true,member=true;
const read=(k,f)=>{try{return JSON.parse(sessionStorage.getItem(key+k))??f}catch{return f}};
const write=(k,v)=>{try{sessionStorage.setItem(key+k,JSON.stringify(v))}catch{}};
const ID=n=>Array.from(crypto.getRandomValues(new Uint8Array(n/2)),v=>v.toString(16).padStart(2,'0')).join(''),clock=()=>Date.now();
let groups=read(server?(member?'-member':'-live'):'-demo',[]),mode=server?'live':'demo',board=null,tab='home',active=null,sound=read('-sound',true),thread='gift',prompt=null,audio=null,busy=false,configured=false;
const art='<svg class="art" viewBox="0 0 400 258" role="img" aria-label="Sobre rojo con sello de lacre dorado"><defs><linearGradient id="eb" x2="1" y2="1"><stop stop-color="#af5960"/><stop offset="1" stop-color="#64243b"/></linearGradient><linearGradient id="ef" x2="0" y2="1"><stop stop-color="#b55767"/><stop offset="1" stop-color="#6d2841"/></linearGradient><radialGradient id="wax" cx=".28" cy=".2"><stop stop-color="#f8d49a"/><stop offset=".7" stop-color="#bd8848"/><stop offset="1" stop-color="#86582c"/></radialGradient><filter id="sh"><feDropShadow dx="3" dy="14" stdDeviation="13" flood-opacity=".5"/></filter></defs><g fill="none" stroke="#e0c58f" opacity=".27"><circle cx="205" cy="127" r="115"/><circle cx="205" cy="127" r="92"/><circle cx="205" cy="127" r="103" stroke-dasharray="2 7"/><path d="M37 127h336M205 7v238" stroke-dasharray="1 9"/></g><g fill="#f3d9a1"><path class="star" d="M62 50l3 11 11 3-11 3-3 11-3-11-11-3 11-3z"/><path class="star" d="M320 49l2 11 11 2-11 2-2 11-2-11-11-2 11-2z"/><path class="star" d="M321 199l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/><circle class="star" cx="87" cy="192" r="3"/><circle class="star" cx="296" cy="30" r="2"/><circle class="star" cx="345" cy="116" r="2.5"/><circle class="star" cx="120" cy="30" r="2.5"/></g><g class="envelope" filter="url(#sh)"><g transform="rotate(-9 200 130)"><rect x="95" y="71" width="216" height="130" rx="8" fill="url(#eb)" stroke="#d3bb80"/><path d="M96 191l107-83 107 83v2a7 7 0 0 1-7 7H103a7 7 0 0 1-7-7z" fill="#873b52" stroke="#d38888"/><path d="M96 76l94 73a20 20 0 0 0 26 0l94-73q0-5-7-5H104q-8 0-8 5z" fill="url(#ef)" stroke="#d9aa98"/><path d="M110 82l88 67a8 8 0 0 0 10 0l88-67" stroke="#e1c997" stroke-opacity=".52" fill="none"/><circle cx="203" cy="148" r="24" fill="url(#wax)" stroke="#deb479" stroke-width="2"/><circle cx="203" cy="148" r="17" stroke="#754624" opacity=".62" fill="none"/><path d="M203 134l3 10 10 4-10 3-3 10-3-10-10-3 10-4z" fill="#704226"/></g></g></svg>';
const heads={home:'Resumen',people:'Participantes',wishes:'Mis deseos',chat:'Chat anónimo',groups:'Mis grupos'};
const panel=(title,body)=>'<section class="panel"><h2>'+title+'</h2>'+body+'</section>';
const btn=(a,label,c='outline')=>'<button class="btn '+c+'" data-action="'+a+'">'+label+'</button>';
const strip=(label,val,glyph)=>'<article class="card"><span class="card-icon" aria-hidden="true">'+glyph+'</span><span><small>'+label+'</small><b>'+val+'</b></span></article>';
const du=t=>new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short'}).format(new Date(t));
const dt=d=>d?du(d+'T12:00:00'):'Por decidir';
const first=n=>esc(Array.from(n||'?')[0].toUpperCase());
const pName=id=>esc(board.people.find(x=>x.id===id)?.name||'Participante');
const BROWSER_KEY='aip-admin-browser-key-v1';
const browserKey=()=>{try{return localStorage.getItem(BROWSER_KEY)||'';}catch{return '';}};
function localCall(){throw Error('El sitio público no admite un sorteo local.');}
async function remote(action,input){
 const allowed=['login','changeFirst','view','wishes','message','pick','pairExchange','ownerFinish','register','removeParticipant','exclude','removeRule','startTable','resetTable'];
 if(!allowed.includes(action))return {error:'Acción no disponible en este acceso.'};
 try{
  const res=await fetch(window.AIP_HTTP,{method:'POST',credentials:'omit',cache:'no-store',redirect:'follow',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action,input:{...input,deviceKey:browserKey()}}),signal:AbortSignal.timeout(18000)});
  if(!res.ok)throw Error('HTTP '+res.status);
  return await res.json();
 }catch{throw Error('No se pudo conectar con el sorteo. Prueba de nuevo en unos segundos.');}
}
const listKey=()=>mode==='live'?(member?'-member':'-live'):'-demo';
async function request(a,d={}){
  const r=mode==='live'?await remote(a,{group:active?.id,token:active?.token,...d}):localCall(a,{group:active?.id,token:active?.token,...d});
  if(r?.error)throw Error(r.error);
  if(r.changeRequired){firstPin(r.name,r.ticket);return r;}
  if(r.needsOwnerPin){ownerPin(r.ticket);return r;}
  if(r.pairTicket){
    const url=new URL(window.AIP_PUBLIC);if(url.href!=='https://puntofibra.github.io/amigo-invisible-navidad/'||!/^[a-f0-9]{64}$/.test(r.pairTicket))throw Error('No se pudo preparar la vinculación.');
    url.hash='vincular='+r.pairTicket;
    modal('Vincular este navegador','<p class="prose">Abre GitHub en este mismo navegador. El botón es de un solo uso y caduca en ocho minutos.</p><div class="chipbar"><a class="btn gold" target="_blank" rel="noopener noreferrer" href="'+esc(url.href)+'">Abrir GitHub y vincular</a></div>');return r;
  }
  if(r.needsPin){board=null;paint();setupPin(r.name);return r;}
  board=r.board;
  if(server&&a==='create')configured=true;
  if(r.session){active={id:board.id,token:r.session,name:board.name};groups=r.groups||[active,...groups.filter(g=>g.id!==active.id)];write(listKey(),groups);}
  paint();return r;
}
let noticeSeq=0;
function clearFormNotice(form){
 const bar=form?.querySelector('[data-app-notice]');if(!bar)return;
 for(const field of form.querySelectorAll('[data-app-invalid]')){
  field.removeAttribute('aria-invalid');field.removeAttribute('data-app-invalid');
  const rest=(field.getAttribute('aria-describedby')||'').split(/\s+/).filter(x=>x&&x!==bar.id);
  if(rest.length)field.setAttribute('aria-describedby',rest.join(' '));else field.removeAttribute('aria-describedby');
 }bar.remove();
}
function formNotice(form,message,field){
 clearFormNotice(form);
 const bar=document.createElement('div');bar.id='app-notice-'+(++noticeSeq);bar.className='app-notice';bar.dataset.appNotice='';bar.setAttribute('role','alert');
 const icon=document.createElement('span'); icon.className='app-notice-mark';icon.setAttribute('aria-hidden','true');icon.textContent='✦';
 const body=document.createElement('div'), label=document.createElement('strong'), copy=document.createElement('p');
 label.textContent='REVISAR ANTES DE SEGUIR';copy.textContent=message;body.append(label,copy);bar.append(icon,body);form.prepend(bar);
 if(field){field.setAttribute('aria-invalid','true');field.dataset.appInvalid='';field.setAttribute('aria-describedby',((field.getAttribute('aria-describedby')||'')+' '+bar.id).trim());}
}
function validateNotice(field){
 switch(field.name){
  case 'person':return 'Escribe tu nombre para continuar.';
  case 'pin':case 'pin2':return 'Introduce un PIN de 4 cifras.';
  case 'name':return 'Escribe un nombre para el grupo.';
  case 'budget':return 'Introduce un presupuesto entre 1 y 1.000 €.';
  case 'date':return 'Introduce una fecha válida.';
  case 'confirm':return 'Escribe VACIAR para confirmar el reinicio.';
  case 'text':return 'Escribe un mensaje antes de enviarlo.';
  default:return 'Revisa el campo marcado para continuar.';
 }
}
document.addEventListener('invalid',e=>{
 const field=e.target,form=field?.form;if(!form?.dataset?.form)return;e.preventDefault();
 const first=Array.from(form.elements).find(x=>x.willValidate&&x.validity&&!x.validity.valid);
 if(first!==field)return; formNotice(form,validateNotice(field),field);field.focus({preventScroll:true});
},true);
document.addEventListener('input',e=>{const form=e.target?.form;if(form?.dataset?.form)clearFormNotice(form);});
function toast(text,err=false){if(err&&$('#modal').open){const form=$('#modal form[data-form]');if(form){formNotice(form,text);return;}}const t=$('#toast');t.hidden=false;t.textContent=text;t.classList.toggle('err',err);clearTimeout(toast.timer);toast.timer=setTimeout(()=>{t.hidden=true},3800);}
function execute(fn){if(busy)return;busy=true;return Promise.resolve().then(fn).catch(e=>toast(e.message||'Algo no ha ido bien.',true)).finally(()=>busy=false);}
function change(t){if(board?.participant===false&&['wishes','chat'].includes(t))t='home';tab=t;paint();$('#main').focus({preventScroll:true});}
function soundOn(v=sound){sound=v;write('-sound',sound);const b=$('#sound');b.setAttribute('aria-pressed',String(sound));b.setAttribute('aria-label',sound?'Silenciar sonido':'Activar sonido');}
function armSound(){if(!sound)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){audio=audio||new AC();audio.resume().catch(()=>{});}}catch{}}
function revealPaper(celebrate){
 if(!board?.recipient)return;
 modal('Tu papelito','<div class="reveal-card"><div class="reveal-frame"><span class="micro">EL NOMBRE ES PARA TI</span><div class="opened"><h2>'+esc(board.recipient.name)+'</h2>'+(board.recipient.wishes.length?'<p>'+board.recipient.wishes.map(esc).join(' · ')+'</p>':'<p>Todavía no ha añadido deseos.</p>')+'</div></div></div><div class="chipbar reveal-tools">'+btn('tab-chat','Abrir chat anónimo','gold')+'</div>','seal-view table-reveal');
 if(celebrate){chime();confetti();}
}
function chime(){
  if(!sound)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  audio=audio||new AC();audio.resume().catch(()=>{});const start=audio.currentTime;
  [523.25,659.25,783.99,1046.5,1318.51].forEach((f,i)=>{const o=audio.createOscillator(),gain=audio.createGain(),t=start+i*.088;
    o.type=i>2?'sine':'triangle';o.frequency.value=f;gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.075,t+.023);gain.gain.exponentialRampToValueAtTime(.0001,t+.55);o.connect(gain);gain.connect(audio.destination);o.start(t);o.stop(t+.57)});
  }catch{}
}
function confetti(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const p=$('#celebrate');p.innerHTML=Array.from({length:42},(_,i)=>'<i style="left:'+(i*29%101)+'%;--c:'+['#e3b973','#f5e1b5','#e78690','#b43757'][i%4]+';--x:'+(i*17%134-68)+'px;--d:'+(1.35+(i%9)*.13)+'s;animation-delay:'+(i%8)*.04+'s;--spin:'+(i*21)+'deg"></i>').join('');
  setTimeout(()=>p.replaceChildren(),3000);
}
function modal(title,body,extra=''){const m=$('#modal');$('#modal-content').innerHTML='<section class="modal-inner '+extra+'"><button class="icon modal-close" type="button" aria-label="Cerrar" data-action="close">×</button><div class="micro">AMIGO INVISIBLE PRO</div><h2 id="modal-title">'+title+'</h2>'+body+'</section>';m.setAttribute('aria-labelledby','modal-title');if(!m.open)m.showModal();}
function close(){$('#modal').close();}
function participantRows(items,allowRemove=false){return '<div class="rows">'+items.map(p=>'<div class="row"><span class="identity"><span class="avatar">'+first(p.name)+'</span>'+esc(p.name)+(p.id===board.me?' <small class="muted">(tú)</small>':'')+'</span><span class="pill">'+(p.pending?'PIN pendiente':'Inscrito')+'</span>'+(allowRemove&&board.admin&&!board.drawn&&p.id!==board.me?'<button type="button" class="btn outline danger remove-person" data-action="remove-participant" data-id="'+esc(p.id)+'" aria-label="Eliminar a '+esc(p.name)+'">Eliminar</button>':'')+'</div>').join('')+'</div>'}
const foliage='<svg viewBox="0 0 220 110" class="foliage" aria-hidden="true"><g fill="none" stroke="#d7a170" stroke-width="1.5" opacity=".8"><path d="M7 97q47-69 145-81M4 104q88-56 209-32M13 100q63-54 173-57M34 75q-6-10 5-27m16 13q-4-15 12-29m17 18q-3-13 13-27m15 19q8-11 24-16m-69 49q11 0 21 9m5-24q17 0 27 9m-45 18q16 4 26 15m3-30q19 1 36 11m6-36q12-9 30-7M40 77q17-1 27 9m58-10q19 3 28 16m16-19q16 1 33 11"/></g><g fill="#e1a880"><circle cx="45" cy="72" r="3"/><circle cx="79" cy="53" r="3.6"/><circle cx="135" cy="47" r="2.8"/><circle cx="177" cy="65" r="2.4"/><circle cx="62" cy="90" r="2.7"/></g><g fill="#ea6a74"><circle cx="74" cy="81" r="5"/><circle cx="83" cy="74" r="4.3"/><circle cx="88" cy="85" r="4.8"/></g></svg>';
function paperMarkup(id,i,open){return '<button class="paper paper-'+(i%5)+'" type="button" data-action="pick" data-slot="'+esc(id)+'" aria-label="Coger papelito" '+(open?'':'disabled')+'><span class="paper-face"><span class="paper-fold"></span><span class="paper-wax" aria-hidden="true">✦</span></span></button>';}
function tableMarkup(){
 const t=board.table||{slots:[],total:board.people.length,live:false,legacy:board.drawn};
 const canPick=t.live&&board.participant!==false&&!board.recipient&&t.slots.length>0;
 let state='ESPERANDO A MANU',desc='Los papelitos están boca abajo. Podrás elegir el tuyo cuando Manu abra la mesa.';
 if(t.live&&t.slots.length){state='SORTEO ABIERTO';desc=board.participant===false?'La mesa está abierta para los participantes. Admin no coge papelito.':board.recipient?'Ya has elegido tu papelito. Puedes volver a abrirlo cuando quieras.':'Elige un papelito. Solo tú verás el nombre que te ha tocado.';}
 if((t.live&&!t.slots.length)||t.legacy){state='SORTEO COMPLETADO';desc='Ya se han cogido todos los papelitos de la mesa.';}
 const snow='<div class="table-snow" aria-hidden="true">'+Array.from({length:18},(_,i)=>'<i style="--x:'+(i*47%100)+'%;--y:'+(i*29%100)+'%;--d:'+(3+i%6)+'s;--delay:-'+(i%7)+'.3s"></i>').join('')+'</div>';
 return '<section class="draw-table '+(canPick?'table-live':'')+'" aria-labelledby="table-title"><div class="top-flourish">'+foliage+foliage+'</div>'+snow+
 '<div class="table-head"><span class="table-status"><i></i>'+state+'</span><h2 id="table-title">La mesa de <em>Navidad</em></h2><p>'+desc+'</p></div>'+
 '<div class="table-surface"><div class="table-inlay"></div>'+
 (t.slots.length?'<div class="paper-grid" aria-label="Papelitos que quedan">'+t.slots.map((x,i)=>paperMarkup(x,Number(x)||i,canPick)).join('')+'</div>':'<div class="table-empty"><span aria-hidden="true">✧</span><p>'+(t.total?'La mesa ya está vacía':'Añade a los participantes para preparar la mesa')+'</p></div>')+'</div>'+
 '<div class="table-footer"><span class="table-count" aria-live="polite"><b>'+t.slots.length+'</b> '+(t.slots.length===1?'papelito':'papelitos')+' de '+t.total+'</span><div class="table-actions">'+
 (board.admin&&!board.drawn?btn('start-table','Empieza el sorteo','gold'):'')+
  (server&&board.admin&&(board.drawn||board.people.length)?btn('reset-table','Reiniciar mesa','danger outline'):'')+
 (board.recipient?btn('reveal','Volver a ver mi papelito','gold'):'')+
 (t.live&&t.slots.length?btn('refresh','Actualizar mesa','outline'):'')+'</div></div></section>';
}
function dashboard(){return tableMarkup()+
 '<div class="card-grid">'+strip('Participantes',board.people.length+' personas','♧')+strip('Presupuesto',fmt.format(board.budget),'◇')+strip('Intercambio',dt(board.date),'◷')+'</div>'+
 '<div class="columns"><section class="panel"><div class="panel-head"><h2>Participantes</h2>'+btn('tab-people','Ver todos')+'</div>'+participantRows(board.people.slice(0,4))+(board.admin&&!board.drawn?'<div class="chipbar">'+btn('register','Añadir participante','outline')+'</div>':'')+'</section>'+
 panel('El intercambio',board.participant===false?'<p class="prose">Admin abre la mesa y gestiona el grupo. El resultado de cada participante es privado.</p>':'<p class="prose">El nombre se abre en privado. Tu lista de deseos solo la ve la persona que te regala.</p><div class="chipbar">'+btn('tab-wishes','Ver mis deseos')+'</div>')+'</div>';}
const opts=()=>board.people.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('');
function people(){return '<div class="columns">'+panel('Participantes',participantRows(board.people,true)+(board.admin&&!board.drawn?'<div class="chipbar">'+btn('register','Añadir participante','gold')+btn('share-entry','Compartir enlace')+'</div>':''))+
  (board.admin?panel('Administración','<p class="prose">Las exclusiones son direccionales: si A no puede regalar a B, la regla inversa se añade por separado.</p>'+
    ((!board.drawn)?'<form class="form" data-form="exclude"><div class="split"><label>Quién regala<select name="from">'+opts()+'</select></label><label>No puede regalar a<select name="to">'+opts()+'</select></label></div><div class="actions"><button class="btn outline">Añadir exclusión</button></div></form>':'<p class="prose">El sorteo ya está cerrado.</p>')+
    board.rules.map(([a,b])=>'<div class="row"><span>'+pName(a)+' → '+pName(b)+'</span>'+(!board.drawn?'<button class="btn danger" data-action="remove-rule" data-from="'+esc(a)+'" data-to="'+esc(b)+'">Quitar</button>':'')+'</div>').join('')+
    (!board.drawn?'<div class="chipbar">'+btn('start-table','Empieza el sorteo','gold')+'</div>':'')):'')+'</div>'}
function wishes(){return panel('Lista de deseos','<p class="prose">Escribe hasta ocho ideas, una por línea. Solo podrá verlas quien te regale una vez hecho el sorteo.</p><form class="form" data-form="wishes"><label>Mis ideas<textarea name="list" maxlength="810" placeholder="Por ejemplo: un libro, una taza de cerámica…">'+esc(board.wishes.join('\n'))+'</textarea></label><div class="actions"><button class="btn gold">Guardar deseos</button></div></form>')}
function chat(){if(!board.recipient)return panel('Conversaciones secretas','<p class="prose">El chat se abre cuando elijas tu papelito.</p>');
  if(!board.threads.some(t=>t.id===thread))thread='gift';
  const list=board.threads.find(x=>x.id===thread)?.messages||[];
  return panel('Conversaciones secretas','<div class="chipbar"><button class="btn '+(thread==='gift'?'gold':'outline')+'" data-action="gift">A quien regalo</button>'+(board.threads.some(t=>t.id==='secret')?'<button class="btn '+(thread==='secret'?'gold':'outline')+'" data-action="secret">Quien me regala</button>':'')+btn('refresh','Actualizar')+'</div><p class="prose">No compartas datos personales ni pistas si quieres mantener la sorpresa.</p><div class="chat-list">'+(list.length?list.map(m=>'<div class="bubble '+(m.mine?'mine':'')+'">'+esc(m.text)+'</div>').join(''):'<p class="muted">Todavía no hay mensajes.</p>')+'</div><form class="form" data-form="message"><label>Mensaje<input name="text" required maxlength="180" placeholder="Una pista, una talla, un detalle…"></label><div class="actions"><button class="btn gold">Enviar</button></div></form>');
}
function groupList(){return panel('Mis grupos','<p class="prose">Abre un grupo guardado en este dispositivo o crea uno nuevo.</p>'+groups.map(g=>'<div class="row"><span>'+esc(g.name)+'</span><button class="btn outline" data-action="open" data-id="'+esc(g.id)+'">Abrir</button></div>').join('')+'<div class="chipbar">'+(member||configured?'':btn('create','Crear un grupo','gold'))+btn(active?'sign-out':'sign-in',active?'Cerrar sesión':'Entrar con PIN')+(server&&!member&&configured?btn('pair-issue','Vincular GitHub'):'')+'</div>');}
function paint(){
  const me=board?.people.find(p=>p.id===board.me);
  $('#profile').textContent=me?.name||'Mi cuenta';$('#role').textContent=board?(board.admin?'Organizador':'Participante'):'Sin grupo';$('#avatar').textContent=(me?.name||'?')[0];
  document.querySelectorAll('.nav[data-tab]').forEach(x=>{x.classList.toggle('current',x.dataset.tab===tab);if(x.dataset.tab===tab)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')});
  const label=mode==='demo'?'DEMO · DATOS FICTICIOS':(member?'':'ADMINISTRACIÓN');
  $('#new').hidden=member||(server&&configured);
  const controls=document.querySelectorAll('[data-tab="groups"],#install');
  if(member)controls.forEach(x=>x.hidden=true);
  const exit=$('#member-exit');if(exit)exit.hidden=!(member&&active);
  $('.sidebar nav').hidden=member&&!board;$('.navcap').hidden=member&&!board;
  document.querySelectorAll('.nav[data-tab="wishes"],.nav[data-tab="chat"]').forEach(x=>{x.hidden=board?.participant===false;});
  const head='<div class="main-title"><div><div class="micro">'+(tab==='home'?'CELEBRACIONES':esc(board?.name||'CELEBRACIONES'))+'</div><h1>'+esc(tab==='home'?(board?.name||'Amigo Invisible'):heads[tab])+'</h1></div>'+(label?'<span class="mode">'+label+'</span>':'')+'</div>';
  if(tab==='groups'&&!member){$('#main').innerHTML=head+groupList();return;}
  if(!board&&tab!=='home'){
    const empty={
      people:['Aún no hay participantes','Crea el grupo de Amigo Invisible o entra en el que ya existe para ver sus participantes.'],
      wishes:['Aún no puedes guardar deseos','Entra en tu grupo para abrir tu lista de deseos.'],
      chat:['Aún no hay conversación','Entra en tu grupo. El chat estará disponible cuando se haga el sorteo.']
    }[tab]||['Entra a tu grupo','Inicia sesión con tu nombre y PIN.'];
    $('#main').innerHTML=head+panel(empty[0],'<p class="prose">'+empty[1]+'</p><div class="chipbar">'+btn('sign-in','Entrar con nombre y PIN','gold')+(!member&&!configured&&tab==='people'?btn('create','Crear el grupo'):'')+'</div>');
    return;
  }
  if(!board){$('#main').innerHTML=head+'<section class="hero"><div class="hero-content"><span class="micro">✦ &nbsp; EDICIÓN PRO</span><h2>Que empiece <em>la magia.</em></h2><p>Un grupo, nombres secretos y una sorpresa para cada persona.</p>'+btn('sign-in','Entrar con nombre y PIN','gold')+(server&&!member&&configured?' '+btn('pair-issue','Vincular GitHub')+' '+btn('owner-recover','Recuperar mi PIN'):'')+(member||configured?'':' '+btn('create','Crear grupo'))+'</div>'+art+'</section>';return;}
  const views={home:dashboard,people,wishes,chat,};
  $('#main').innerHTML=head+(views[tab]||dashboard)();
  const chatbox=$('.chat-list');if(chatbox)chatbox.scrollTop=chatbox.scrollHeight;
}
const nameInput=(name='')=>'<label>Tu nombre<input name="person" required minlength="2" maxlength="40" autocomplete="username" value="'+esc(name)+'"></label>';
const pinInput=(name,label,autocomplete='new-password')=>'<label>'+label+'<input type="password" name="'+name+'" required inputmode="numeric" pattern="[0-9]{4}" minlength="4" maxlength="4" autocomplete="'+autocomplete+'" placeholder="4 cifras"></label>';
const pinPair=()=>'<div class="split">'+pinInput('pin','PIN de 4 cifras')+pinInput('pin2','Repite el PIN')+'</div>';
function create(){if(member||configured)return;modal('Crear el grupo','<form class="form" data-form="create">'+(server?'<input type="hidden" name="person" value="admin"><p class="prose">Cuenta: <strong>admin</strong>. Elige aquí tu PIN de administrador.</p>':nameInput())+pinPair()+'<label>Nombre del grupo<input name="name" required minlength="2" maxlength="60" placeholder="Navidad en casa"></label><div class="split"><label>Presupuesto (€)<input name="budget" type="number" min="1" max="1000" step=".01" required value="25"></label><label>Fecha del regalo<input name="date" type="date"></label></div><div class="actions"><button class="btn gold">Crear grupo</button></div></form>');}
function register(){modal('Registrar un participante','<p class="prose">Pon el nombre con el que entrará y un PIN inicial de cuatro cifras. Dáselos junto con el enlace general. En su primer acceso elegirá otro PIN.</p><form class="form" data-form="register">'+nameInput()+pinInput('pin','PIN inicial de 4 cifras')+'<div class="actions"><button class="btn gold">Registrar participante</button></div></form>')}
function firstPin(name,ticket){modal('Cambia tu PIN inicial','<p class="prose">Hola, '+esc(name)+'. Antes de entrar al grupo elige un PIN distinto del que te dio el administrador.</p><form class="form" data-form="changeFirst"><input type="hidden" name="ticket" value="'+esc(ticket)+'">'+pinPair()+'<div class="actions"><button class="btn gold">Guardar mi PIN y entrar</button></div></form>')}
function ownerPin(ticket){modal('Elige el PIN de admin','<p class="prose">Confirma un PIN nuevo. El provisional dejará de funcionar y conservarás el grupo.</p><form class="form" data-form="ownerFinish"><input type="hidden" name="ticket" value="'+esc(ticket)+'">'+pinPair()+'<div class="actions"><button class="btn gold">Guardar PIN y entrar</button></div></form>');}
function signIn(){modal('Entrar a mis grupos','<form class="form" data-form="login">'+nameInput(server&&!member?'admin':'')+pinInput('pin','Tu PIN de 4 cifras','current-password')+'<div class="actions"><button class="btn gold">Entrar</button></div></form>');}
function setupPin(name){modal('Protege tu acceso','<p class="prose">Antes de seguir, configura tu nombre y PIN. Lo usarás la próxima vez que entres.</p><form class="form" data-form="setupPin">'+nameInput(name)+pinPair()+'<div class="actions"><button class="btn gold">Guardar mi PIN</button></div></form>');}
function shareEntry(){
 const v=mode==='live'?window.AIP_PUBLIC:location.href;
 if(!v){toast('Todavía no hay enlace de participantes.',true);return;}
 const u=new URL(v);u.search='';u.hash='';
 let svg='';if(typeof qrcode==='function'){const qr=qrcode(0,'M');qr.addData(u.href);qr.make();svg=qr.createSvgTag({cellSize:4,margin:14,scalable:true});}
 const msg='Accede a Amigo Invisible Pro: '+u.href;
 modal('Enlace para participantes','<p class="prose">El mismo enlace funciona para todos. Entrégales su nombre y PIN inicial por separado.'+(mode==='demo'?' En la demo solo se conservan los datos en este navegador.':'')+'</p>'+
 '<div class="qr" role="img" aria-label="Código QR del acceso">'+svg+'</div><div class="form"><label>Enlace común<input id="invite-link" readonly value="'+esc(u.href)+'"></label></div>'+
 '<div class="chipbar">'+btn('copy','Copiar enlace','gold')+'<a class="btn outline" href="https://wa.me/?text='+encodeURIComponent(msg)+'" target="_blank" rel="noopener noreferrer">Abrir WhatsApp</a></div>');
}
async function setMode(v){mode=v;groups=read(listKey(),[]);active=groups[0]||null;board=null;tab='home';
  if(active){try{await request('view')}catch(e){active=null;board=null;toast(e.message,true);}}
  
  paint();
}
function copyField(id,msg){return execute(async()=>{const el=$(id);el.select();try{await navigator.clipboard.writeText(el.value);toast(msg)}catch{toast('Texto seleccionado. Pulsa Ctrl+C para copiarlo.')}});}
function removePerson(el){
 const person=board?.people.find(p=>p.id===el.dataset.id);
 if(!person||!board.admin||board.drawn||person.id===board.me)return;
 modal('Eliminar a '+esc(person.name),' <p class="prose">Se retirará de este grupo y su acceso dejará de funcionar. También se quitarán sus exclusiones. No se tocarán los demás participantes.</p><form class="form" data-form="removeParticipant"><input type="hidden" name="id" value="'+esc(person.id)+'"><div class="actions"><button type="button" class="btn outline" data-action="close">Cancelar</button><button type="submit" class="btn danger outline">Confirmar eliminación</button></div></form>');
}
function resetTableDialog(){
 if(!server||!board?.admin||(!board.drawn&&!board.people.length))return;
 modal('¿Reiniciar la mesa?','<p class="prose">Se borrarán todos los participantes, sus accesos, los papelitos, los resultados, los deseos, las exclusiones y los mensajes. La mesa quedará cerrada y vacía. Tu cuenta de admin y el enlace seguirán funcionando.</p><p class="prose"><strong>No se puede deshacer.</strong></p><form class="form" data-form="resetTable"><label>Escribe VACIAR para confirmar<input name="confirm" autocomplete="off" required maxlength="6" pattern="VACIAR" autocapitalize="characters"></label><div class="actions"><button type="button" class="btn outline" data-action="close">Cancelar</button><button type="submit" class="btn danger outline">Vaciar y reiniciar</button></div></form>');
}
const actions={
 'reset-table':resetTableDialog,
 'remove-participant':removePerson,
 close,create,'sign-in':signIn,'pair-issue':()=>execute(()=>request('pairIssue')),'owner-recover':()=>execute(()=>request('ownerBegin')),'sign-out':()=>{active=null;board=null;groups=[];write(listKey(),[]);change('home');toast('Sesión cerrada en este dispositivo.');},register,'share-entry':shareEntry,
 'start-table':()=>execute(async()=>{await request('startTable');change('home');toast('Mesa abierta. Ya se puede elegir un papelito.');}),
 pick:el=>{
   if(busy||el.disabled)return;armSound();const slot=el.dataset.slot;
   el.classList.add('paper-picked');el.setAttribute('aria-busy','true');
   execute(async()=>{try{await request('pick',{slot});await new Promise(ok=>setTimeout(ok,matchMedia('(prefers-reduced-motion: reduce)').matches?0:160));revealPaper(true);}
     catch(error){try{await request('view')}catch{}throw error;}finally{el.classList.remove('paper-picked');el.removeAttribute('aria-busy');}});
 },
 reveal:()=>{armSound();revealPaper(false);},
 copy:()=>copyField('#invite-link','Enlace copiado.'),
 gift:()=>{thread='gift';paint()},secret:()=>{thread='secret';paint()},refresh:()=>execute(()=>request('view')),
 'remove-rule':el=>execute(async()=>{await request('removeRule',{from:el.dataset.from,to:el.dataset.to});toast('Exclusión quitada.')}),
 open:el=>execute(async()=>{active=groups.find(g=>g.id===el.dataset.id);await request('view');change('home');}),
 demo:()=>execute(()=>setMode('demo')),live:()=>execute(()=>setMode('live'))
};
document.addEventListener('click',e=>{const a=e.target.closest('[data-action],[data-tab]');if(!a)return;
  e.preventDefault();if(a.dataset.tab){change(a.dataset.tab);return;}
  const k=a.dataset.action;if(k.startsWith('tab-')){close();change(k.slice(4));return;}
  if(actions[k])actions[k](a);
});
document.addEventListener('submit',e=>{const a=e.target.dataset.form;if(!a)return;e.preventDefault();
  const d=Object.fromEntries(new FormData(e.target));if(a==='wishes')d.list=d.list.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(a==='message')d.thread=thread;
  execute(async()=>{const r=await request(a,d);if(r.changeRequired||r.needsOwnerPin)return;if(a==='resetTable'){close();thread='gift';change('home');toast('Mesa vacía. Ya puedes añadir participantes nuevos.');return;}if(a==='register'||a==='removeParticipant'){close();change('people');toast(a==='register'?'Participante registrado.':'Participante eliminado.');return;}if(['create','login','setupPin','changeFirst','ownerFinish'].includes(a)){close();change('home');toast({create:'Grupo creado.',login:'Has iniciado sesión.',setupPin:'PIN guardado.',changeFirst:'PIN cambiado. Ya puedes entrar con él.',ownerFinish:'PIN de admin guardado. Ya puedes entrar.'}[a]);}
    else toast(a==='message'?'Mensaje enviado.':a==='exclude'?'Exclusión guardada.':'Deseos guardados.');});
});
$('#new').addEventListener('click',create);$('#sound').addEventListener('click',()=>{soundOn(!sound);if(sound)chime();toast(sound?'Sonido activado.':'Sonido silenciado.');});soundOn();
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;$('#install').hidden=false});
$('#install').addEventListener('click',()=>execute(async()=>{if(prompt){await prompt.prompt();prompt=null;$('#install').hidden=true}}));
if(location.protocol==='https:'&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
let polling=false;
async function refreshTable(){
 if(polling||!active||!board||tab!=='home'||document.hidden||busy||$('#modal').open||board.table?.legacy||(!board.table?.slots.length&&board.table?.live))return;
 const before=board,account=active,old=JSON.stringify(before.table),focusId=document.activeElement?.dataset?.slot;
 polling=true;
 try{
  const data={group:account.id,token:account.token};
  const r=mode==='live'?await remote('view',data):localCall('view',data);
  if(r?.board&&account===active&&board===before&&tab==='home'&&!busy&&!$('#modal').open&&(old!==JSON.stringify(r.board.table)||!!before.recipient!==!!r.board.recipient)){
   board=r.board;paint();if(focusId){const next=Array.from(document.querySelectorAll('.paper')).find(x=>x.dataset.slot===focusId&&!x.disabled);next?.focus({preventScroll:true});}
  }
 }catch{}finally{polling=false;}
}
window.setInterval(refreshTable,6000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshTable();});
window.addEventListener('storage',e=>{if(mode==='demo'&&e.key===key+'-state')refreshTable();});
paint();execute(async()=>{const m=location.hash.match(/^#vincular=([a-f0-9]{64})$/);if(m){history.replaceState(null,'',location.pathname+location.search);const linked=await remote('pairExchange',{ticket:m[1]});if(linked.error)throw Error(linked.error);try{localStorage.setItem(BROWSER_KEY,linked.deviceKey);if(browserKey()!==linked.deviceKey)throw Error();}catch{throw Error('No se puede guardar la vinculación en este navegador. Abre el enlace en Safari o Chrome normal.');}toast('Navegador vinculado. Ya puedes entrar como admin.');}if(server&&!member){const status=await remote('bootstrap',{});configured=!!status.configured;}await setMode(mode);});
})();