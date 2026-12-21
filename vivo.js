/* Lecturas y clases en vivo. En index.html esta página puede ser:
   - la de la residente, si entró una vez con el enlace del tutor (?sala=CODIGO): publica lo que ve;
   - el espejo, dentro de vivo.html (?espejo): copia lo que llega y no guarda nada. */
(function(){
var ESPEJO=/[?&]espejo\b/.test(location.search),K='neuro-sala',NL=window.NeuroLearn;
var $=function(q){return document.querySelector(q)},$$=function(q){return [].slice.call(document.querySelectorAll(q))};
function lee(){try{return localStorage.getItem(K)}catch(e){return null}}

/* indicador siempre visible; durante la clase se pasa a su barra */
var pil=document.createElement('button');pil.type='button';pil.className='pildora';pil.hidden=true;
function rotulo(t){pil.hidden=!t;if(t){pil.className='pildora is-'+t;pil.textContent=t==='ve'?'Tutor viendo':t==='ok'?'Sala abierta':t==='no'?'Sin conexión':'Conectando'}
  var c=$('.nclass__bar'),d=c||$('nav.bar .barin');if(pil.parentNode!==d)d.insertBefore(pil,c?c.querySelector('.nclass__close'):null)}

/* trozos que cambian al practicar: viajan como árbol de etiquetas permitidas y se rehacen con textContent */
var ZONAS=['#learnhome','.practice','#lesson > .lview','#termpop'],OK=/^(div|p|span|strong|h1|h2|h3|ul|li|button|a|section)$/;
function arbol(e){return[e.tagName.toLowerCase(),e.className,(e.hidden?1:0)|(e.disabled?2:0),[].map.call(e.childNodes,function(c){return c.nodeType===3?c.data:c.nodeType===1&&OK.test(c.tagName.toLowerCase())?arbol(c):''})]}
function planta(a,p){if(typeof a==='string'){p.appendChild(document.createTextNode(a));return}if(!Array.isArray(a)||!OK.test(a[0]))return;var e=document.createElement(a[0]);e.className=String(a[1]);e.hidden=!!(a[2]&1);if(a[2]&2)e.disabled=true;(a[3]||[]).forEach(function(c){planta(c,e)});p.appendChild(e)}

if(ESPEJO){espejo();return}
var m=/[?&]sala=([a-z0-9]{8,30})\b/.exec(location.search),COD=m?m[1]:lee();
if(m){try{localStorage.setItem(K,COD)}catch(e){}history.replaceState(null,'',location.pathname+location.hash)}
if(COD&&/^[a-z0-9]{8,30}$/.test(COD))ella();

function ella(){
  var est='buscando',tut=0,vis=false,prev='',pz={},t=0;
  function pinta(){vis=Date.now()-tut<16000;rotulo(vis?'ve':est==='ok'?'ok':est==='buscando'?'va':'no')}
  function cuadro(){var c=$('.nclass'),k=c&&c.__clase;
    return{h:location.hash.slice(1),y:Math.round(scrollY),W:document.documentElement.clientWidth,H:innerHeight,osc:matchMedia('(prefers-color-scheme: dark)').matches,oc:document.hidden,leidas:NL.getRead(),
      det:$$('#lesson details').map(function(d,i){return d.open?i:-1}).filter(function(i){return i>=0}),
      figs:$$('#lesson figure.nstage').map(function(f){return f.__stage?[f.__stage.step,f.classList.contains('nstage--big')?1:0]:0}),
      clase:k?[k.cur,k.step]:null,pil:vis?'ve':'ok'}}
  function publica(fuerza){clearTimeout(t);t=0;pinta();var d=cuadro(),j=JSON.stringify(d);if(fuerza||j!==prev){prev=j;sala.envia('curso',d,true)}
    ZONAS.forEach(function(q,i){var e=$(q),a=e?arbol(e):null,s=JSON.stringify(a);if(fuerza||s!==pz[i]){pz[i]=s;sala.envia('z'+i,a,true)}})}
  function pronto(){if(!t)t=setTimeout(publica,90)}
  var sala=Sala(COD,'r',function(k,d){
    if(k==='aqui'){var nuevo=Date.now()-tut>16000;tut=Date.now();pinta();if(nuevo)publica(true)}
    else if(k==='adios'){tut=0;pinta()}
    else if(k==='ir'){if(d==='examen')location.href='examen.html#sala-'+COD;else if(/^(programa|diagnostico|(sesion|clase)-\d{1,2})$/.test(d))location.hash=d}
    else Guia.recibe(k,d)},function(e){est=e;if(e!=='ok')tut=0;pinta()});
  addEventListener('scroll',pronto,{passive:true});['click','keyup','toggle','ns:step'].forEach(function(e){document.addEventListener(e,pronto,true)});
  addEventListener('hashchange',pronto);addEventListener('resize',pronto);document.addEventListener('visibilitychange',function(){publica()});
  var ud=0;function dedo(e){var b=e.type==='pointerdown',n=Date.now();if(!vis||!e.isTrusted||(!b&&n-ud<130))return;ud=n;sala.envia('dedo',[Math.round(e.clientX),Math.round(e.clientY),b?1:0])}
  document.addEventListener('pointerdown',dedo,{passive:true});document.addEventListener('pointermove',dedo,{passive:true});
  setInterval(publica,1000);setInterval(function(){publica(true)},10000);
  $$('a[href="examen.html"]').forEach(function(a){a.href='examen.html#sala-'+COD});
  pil.title='Tu tutor puede ver esta página y señalarte cosas mientras la tengas abierta';
  pil.addEventListener('click',function(){if(confirm('Tu tutor puede ver esta página, y guiarte en ella, mientras la tengas abierta.\n\n¿Quieres salir de la sala? Para volver a entrar, abre otra vez su enlace.')){sala.cierra();try{localStorage.removeItem(K)}catch(e){}location.reload()}});
  pinta()}

function espejo(){
  var E=null,Z={},puesto={};document.documentElement.classList.add('espejo');document.body.setAttribute('inert','');
  var dedo=document.createElement('div'),td;dedo.className='vdedo';document.documentElement.appendChild(dedo);
  function aplica(){if(!E)return;
    document.documentElement.dataset.theme=E.osc?'dark':'light';
    if(location.hash.slice(1)!==E.h){location.replace('#'+E.h);return}
    if(JSON.stringify(NL.getRead())!==JSON.stringify(E.leidas))NL.espeja(E.leidas);
    var c=$('.nclass'),k=c&&c.__clase;if(E.clase&&k){if(k.cur!==E.clase[0])k.show(E.clase[0]);if(k.step!==E.clase[1])k.go(E.clase[1])}
    $$('#lesson details').forEach(function(d,i){var o=E.det.indexOf(i)>=0;if(d.open!==o)d.open=o});
    $$('#lesson figure.nstage').forEach(function(f,i){var v=E.figs[i],s=f.__stage;if(!v||!s)return;if((f.classList.contains('nstage--big')?1:0)!==v[1])f.querySelector('.ns__big').click();if(s.step!==v[0])s.go(v[0])});
    ZONAS.forEach(function(q,i){var a=Z[i],e=$(q),s=JSON.stringify(a);if(!a||!e||(puesto[i]===s&&e.__z===s))return;e.textContent='';e.hidden=!!(a[2]&1);a[3].forEach(function(x){planta(x,e)});e.__z=puesto[i]=s});
    rotulo(E.pil);if(Math.abs(scrollY-E.y)>1)scrollTo(0,E.y)}
  addEventListener('message',function(e){if(e.source!==parent)return;var d=e.data||{};
    if(d.curso){E=d.curso;aplica()}if(d.zona){Z[d.zona[0]]=d.zona[1];aplica()}
    if(d.dedo){dedo.style.transform='translate('+(+d.dedo[0]||0)+'px,'+(+d.dedo[1]||0)+'px)';dedo.className='vdedo on'+(d.dedo[2]?' toca':'');clearTimeout(td);td=setTimeout(function(){dedo.className='vdedo'},2500)}});
  setInterval(aplica,500);   /* las lecturas y los dibujos se cargan aparte: se insiste hasta que coincide */
  parent.postMessage({espejo:1},'*')}
})();
