/* Sala en vivo: une la pantalla de la residente con la del tutor.
   Usa el mismo proyecto de Firebase que SINAPCHIS y SIN FILTRO (Realtime Database con entrada anónima):
     rooms/sinapchis-sala-n???????/host                          uid del tutor, que abre la sala
     rooms/sinapchis-sala-n???????/links/{uid~clave}/{guest,up,down}
   Quien lee un mensaje lo borra. Todo viaja cifrado con una clave que sale del código del enlace.
   Las reglas solo admiten «sinapchis-sala-» + hasta 8 letras: «n» + 7 no choca con SINAPCHIS (5) ni con SIN FILTRO («sf» + 5).
   Si no hay conexión, el curso y el examen funcionan igual. */
(function(){
var CFG={apiKey:'AIzaSyB4k4bn_an0H7p-i9CqpEUO92xx-XNe7OU',authDomain:'sinapchis-online.firebaseapp.com',databaseURL:'https://sinapchis-online-default-rtdb.firebaseio.com',projectId:'sinapchis-online',storageBucket:'sinapchis-online.firebasestorage.app',messagingSenderId:'1022187309289',appId:'1:1022187309289:web:0cb286637a4f8e12b1c878'};
var FBU='https://www.gstatic.com/firebasejs/11.10.0/',MAX=11000;   /* las reglas rechazan los mensajes muy largos */
var te=new TextEncoder(),td=new TextDecoder(),bloq=false,fbp=null,nada=function(){};
document.addEventListener('securitypolicyviolation',function(e){if(/gstatic\.com\/firebasejs|firebaseio\.com|identitytoolkit|securetoken/.test(e.blockedURI||''))bloq=true});

function firebase(){return fbp=fbp||Promise.all(['app','auth','database'].map(function(m){return import(FBU+'firebase-'+m+'.js')})).then(function(r){
    var a=r[0].getApps().filter(function(x){return x.name==='neuro'})[0]||r[0].initializeApp(CFG,'neuro'),A=r[1],d=r[2],au;
    try{au=A.initializeAuth(a,{persistence:[A.browserSessionPersistence,A.inMemoryPersistence]})}catch(e){au=A.getAuth(a)}
    return au.authStateReady().then(function(){return au.currentUser||A.signInAnonymously(au).then(function(c){return c.user})}).then(function(u){return{d:d,db:d.getDatabase(a),uid:u.uid}})
  }).catch(function(e){fbp=null;throw e})}
function a64(u){var s='';u.forEach(function(x){s+=String.fromCharCode(x)});return btoa(s)}
function de64(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}

window.nuevoCodigo=function(){var a='abcdefghjkmnpqrstuvwxyz23456789',r=crypto.getRandomValues(new Uint8Array(14)),s='';r.forEach(function(x){s+=a[x%a.length]});return s};

/* rol: 'r' residente, 't' tutor. alMsg(tipo,datos,hora) · alEstado('buscando'|'ok'|'ocupada'|'bloqueado'|'sin-cifrado')
   envia(tipo,datos,guarda): con guarda, el último mensaje de ese tipo se entrega también a quien llegue después. */
window.Sala=function(cod,rol,alMsg,alEstado){
  if(!(window.crypto&&crypto.subtle)){setTimeout(function(){alEstado('sin-cifrado')},0);return{envia:nada,cierra:nada}}
  var clave,X,room,fin=false,red=false,enl={},offs=[],loffs=[],ult={},reten={},n=0,ses=Date.now(),id=Math.random().toString(36).slice(2),vez=0,otra=0;
  function di(e){if(!fin)alEstado(e)}
  function suelta(l){l.forEach(function(f){try{f()}catch(e){}});l.length=0}
  function luego(f,ms){clearTimeout(otra);otra=setTimeout(function(){if(!fin)f()},ms)}

  function abre(b){try{b=de64(b)}catch(e){return}if(b.length<29)return;
    crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},clave,b.slice(12)).then(function(p){var m=JSON.parse(td.decode(p));
      if(fin||!m||m.r===rol)return;var u=ult[m.k];if(u&&(m.s<u[0]||(m.s===u[0]&&m.n<=u[1])))return;ult[m.k]=[m.s,m.n];alMsg(m.k,m.d,m.h)}).catch(nada)}
  function pon(l,b){X.d.set(X.d.push(l.sale),b).catch(nada)}
  function envia(k,d,guarda){if(!clave||fin)return;if(!guarda&&(!red||!Object.keys(enl).length))return;
    var iv=crypto.getRandomValues(new Uint8Array(12)),num=++n,m={k:k,d:d,r:rol,id:id,s:ses,n:num,h:Date.now()};
    crypto.subtle.encrypt({name:'AES-GCM',iv:iv},clave,te.encode(JSON.stringify(m))).then(function(c){c=new Uint8Array(c);var b=new Uint8Array(12+c.length);b.set(iv);b.set(c,12);b=a64(b);
      if(fin||b.length>MAX)return;if(guarda&&!(reten[k]&&reten[k].n>num))reten[k]={n:num,b:b};if(red)for(var e in enl)pon(enl[e],b)})}
  function une(key,ref){var d=X.d,l=enl[key]={ref:ref,sale:d.child(ref,rol==='t'?'down':'up')};
    l.off=d.onChildAdded(d.child(ref,rol==='t'?'up':'down'),function(s){d.remove(s.ref).catch(nada);abre(s.val())},nada);
    for(var k in reten)pon(l,reten[k].b)}
  function corta(key){var l=enl[key];if(!l)return;delete enl[key];ult={};try{l.off()}catch(e){}if(rol==='r'&&!fin)alMsg('adios')}
  function limpia(){suelta(loffs);Object.keys(enl).forEach(corta)}

  /* tutor: abre la sala y la recupera si el servidor la borra (la desconexión de la página anterior puede llegar tarde) */
  function abreSala(){var d=X.d,v=++vez;
    d.set(room,{host:X.uid}).catch(function(e){return d.get(d.child(room,'host')).then(function(s){if(s.val()!==X.uid)throw s.exists()?new Error('ocupada'):e})})
     .then(function(){return d.onDisconnect(room).remove()}).then(function(){if(fin){d.remove(room).catch(nada);return}if(v!==vez)return;limpia();di('ok');
      var links=d.child(room,'links'),rehaz=function(){if(v===vez&&red)luego(abreSala,900)};
      loffs.push(d.onValue(d.child(room,'host'),function(s){if(!s.exists())rehaz()},rehaz));
      loffs.push(d.onChildAdded(links,function(s){if(!enl[s.key])une(s.key,s.ref)},rehaz));
      loffs.push(d.onChildRemoved(links,function(s){corta(s.key)}))})
     .catch(function(e){if(v!==vez||fin)return;di(e.message==='ocupada'?'ocupada':'buscando');luego(abreSala,5000)})}

  /* residente: espera a que el tutor abra la sala y entra sola */
  function vigila(){suelta(loffs);var d=X.d;
    loffs.push(d.onValue(d.child(room,'host'),function(s){if(s.exists())entra();else{vez++;Object.keys(enl).forEach(corta)}},function(){luego(vigila,3000)}))}
  function entra(){if(Object.keys(enl).length||!red||fin)return;var d=X.d,v=++vez,key=X.uid+'~'+d.push(d.child(room,'links')).key,ref=d.child(room,'links/'+key);
    d.onDisconnect(ref).remove().then(function(){if(v===vez&&!fin)return d.set(ref,{guest:X.uid}).then(function(){
      if(v!==vez||fin){d.remove(ref).catch(nada);return}une(key,ref);
      var fuera=function(){if(!enl[key])return;corta(key);luego(vigila,900)};
      loffs.push(d.onValue(d.child(ref,'guest'),function(s){if(!s.exists())fuera()},fuera))})}).catch(function(){if(v===vez)luego(vigila,3000)})}

  function arranca(){di('buscando');firebase().then(function(x){if(fin)return;X=x;room=x.d.ref(x.db,'rooms/sinapchis-sala-'+tema);
      offs.push(x.d.onValue(x.d.ref(x.db,'.info/connected'),function(s){red=!!s.val();vez++;
        if(!red){limpia();di('buscando');return}if(rol==='t')abreSala();else{di('ok');vigila()}}))
    }).catch(function(){di(bloq?'bloqueado':'buscando');if(!bloq)luego(arranca,6000)})}
  var tema,lista=crypto.subtle.digest('SHA-256',te.encode('neuro-basica|'+cod)).then(function(h){h=new Uint8Array(h);tema='n';for(var i=0;i<7;i++)tema+=String.fromCharCode(97+h[i]%26);
    return crypto.subtle.digest('SHA-256',te.encode('clave|'+cod+'|neuro'))}).then(function(h){return crypto.subtle.importKey('raw',h,'AES-GCM',false,['encrypt','decrypt'])}).then(function(k){clave=k;arranca()});
  return{envia:function(k,d,g){lista.then(function(){envia(k,d,g)})},
    cierra:function(){if(fin)return;var l=enl;fin=true;clearTimeout(otra);suelta(offs);suelta(loffs);for(var k in l)try{l[k].off()}catch(e){}
      if(X){var d=X.d;if(rol==='t'){d.onDisconnect(room).cancel().catch(nada);d.get(d.child(room,'host')).then(function(s){if(s.val()===X.uid)return d.remove(room)}).catch(nada)}
        else for(k in l){d.onDisconnect(l[k].ref).cancel().catch(nada);d.remove(l[k].ref).catch(nada)}}}}};

/* ── Guiar ── El tutor señala, toca o desplaza; en la pantalla de ella solo se obedece esto. */
var css='.guia{position:fixed;left:-26px;top:-26px;width:52px;height:52px;border-radius:50%;border:4px solid #3BC48A;background:rgba(59,196,138,.22);box-shadow:0 0 0 2px rgba(15,25,35,.65);opacity:0;transition:transform .12s linear,opacity .3s;pointer-events:none;z-index:2147483000}.guia.on{opacity:1}.guia::after{content:"Tutor";position:absolute;left:50%;top:100%;transform:translate(-50%,5px);padding:2px 9px;border-radius:10px;background:#0F1923;color:#fff;font:700 13px/1.4 system-ui,sans-serif}'+
 '.guia.abajo::after{top:auto;bottom:100%;transform:translate(-50%,-5px)}.guia.toca{background:rgba(59,196,138,.75)}'+
 '.capa{position:absolute;inset:0;touch-action:none;cursor:crosshair}.capa.pulsa{cursor:pointer}.capa .guia{position:absolute}.capa .guia::after{display:none}'+
 '.modos{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.modos button{min-height:44px;padding:4px 18px;border-radius:22px;border:1px solid #8FA3B6;background:transparent;color:inherit;font:700 15px/1.2 "Nunito Sans",system-ui,sans-serif;cursor:pointer}.modos button[aria-pressed=true]{background:#2C4C69;border-color:#2C4C69;color:#fff}';
function estilo(){if(document.getElementById('guia-css'))return;var s=document.createElement('style');s.id='guia-css';s.textContent=css;document.head.appendChild(s)}
function aro(padre){var a=document.createElement('div'),t;a.className='guia';a.setAttribute('aria-hidden','true');padre.appendChild(a);
  return function(x,y,toca){a.style.transform='translate('+x+'px,'+y+'px)';a.className='guia on'+(toca?' toca':'')+(y>innerHeight-70?' abajo':'');clearTimeout(t);t=setTimeout(function(){a.className='guia'},toca?900:2600)}}
/* Lo que el tutor no puede hacer por ella: responder, confirmar una respuesta o salir de la sala. */
var SUYO='.op,.toc,.hp,[data-k=ok],.qz__o,.pildora,a[target=_blank],input,select,textarea';
var muestra=null;
window.Guia={
  recibe:function(k,d){if(!/^(punto|toca|rueda)$/.test(k)||!Array.isArray(d)||!d.every(isFinite))return;estilo();muestra=muestra||aro(document.body);var x=d[0],y=d[1];
    if(k!=='rueda')muestra(x,y,k==='toca');if(k==='punto')return;var e=document.elementFromPoint(x,y);if(!e)return;
    if(k==='rueda'){for(;e&&e!==document.body&&e!==document.documentElement;e=e.parentElement)if(e.scrollHeight>e.clientHeight+2&&/auto|scroll/.test(getComputedStyle(e).overflowY)){e.scrollTop+=d[2];return}window.scrollBy(0,d[2]);return}
    if(e.closest(SUYO))return;(e.closest('button,a,summary,[role=button]')||e).dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window,clientX:x,clientY:y}))},
  /* marco: caja que contiene el espejo · mandos: dónde van los botones · escala(): px de pantalla por px de ella */
  dirige:function(marco,mandos,escala,envia){estilo();var c=document.createElement('div'),mia,tocar=false,ab=null,ut=0,rd=0;c.className='capa';marco.appendChild(c);mia=aro(c);
    mandos.classList.add('modos');[['Señalar',false],['Tocar por ella',true]].forEach(function(o){var b=document.createElement('button');b.type='button';b.textContent=o[0];b.setAttribute('aria-pressed',o[1]===tocar);
      b.onclick=function(){tocar=o[1];c.classList.toggle('pulsa',tocar);[].forEach.call(mandos.children,function(z){z.setAttribute('aria-pressed',z===b)})};mandos.appendChild(b)});
    function en(e){var r=c.getBoundingClientRect(),k=escala();return[Math.round((e.clientX-r.left)/k),Math.round((e.clientY-r.top)/k)]}
    function punto(e,t){var p=en(e),r=c.getBoundingClientRect();mia(e.clientX-r.left,e.clientY-r.top,t);envia(t?'toca':'punto',p)}
    function rueda(e,dy){rd+=dy;if(Date.now()-ut<90)return;ut=Date.now();envia('rueda',en(e).concat(Math.round(rd)));rd=0}
    c.addEventListener('pointerdown',function(e){c.setPointerCapture(e.pointerId);ab={y:e.clientY,x:e.clientX,m:false};if(!tocar)punto(e)});
    c.addEventListener('pointermove',function(e){if(!ab)return;if(!tocar){if(Date.now()-ut>90){ut=Date.now();punto(e)}return}
      if(ab.m||Math.hypot(e.clientX-ab.x,e.clientY-ab.y)>8){ab.m=true;rueda(e,(ab.y-e.clientY)/escala());ab.y=e.clientY}});
    c.addEventListener('pointerup',function(e){if(ab&&!ab.m)punto(e,tocar);ab=null});c.addEventListener('pointercancel',function(){ab=null});
    c.addEventListener('wheel',function(e){e.preventDefault();rueda(e,e.deltaY*(e.deltaMode?30:1))},{passive:false})}
};
})();
