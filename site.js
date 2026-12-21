(function(){
var $=function(id){return document.getElementById(id)};
var home=$('home'),lesson=$('lesson'),lend=$('lessonend'),jump=$('jump'),bar=$('progress');
var TOTAL=13,current=0,KEY='neuro-lecturas-leidas';
/* Clases: las guías visuales de una sesión, encadenadas a pantalla completa */
var CLASES={
  1:{title:'Sesión 1 · Introducción y generalidades',scenes:[{src:'viz/s1-sistema.json',short:'El sistema'},{src:'viz/s1-gris-blanca.json',short:'Gris y blanca'},{src:'viz/s1-cruce.json',short:'Cruzar'},{src:'viz/s1-planos.json',short:'Planos'},{src:'viz/s1-neurona.json',short:'La neurona'},{src:'viz/s1-glia.json',short:'Glía'}]},
  2:{title:'Sesión 2 · Neurofisiología fundamental',scenes:[{src:'viz/s2-reposo.json',short:'Reposo'},{src:'viz/s2-accion.json',short:'Potencial de acción'},{src:'viz/s2-saltatoria.json',short:'Mielina'},{src:'viz/s2-electrica.json',short:'Eléctrica y química'},{src:'viz/s2-sinapsis.json',short:'Sinapsis'},{src:'viz/s2-suma.json',short:'Sumar'}]},
  3:{title:'Sesión 3 · Nervio, unión neuromuscular y músculo',scenes:[{src:'viz/s3-cadena.json',short:'La cadena'},{src:'viz/s3-nervio.json',short:'El nervio'},{src:'viz/s3-patrones.json',short:'Patrones'},{src:'viz/s3-placa.json',short:'Placa motora'},{src:'viz/s3-diferencial.json',short:'¿Cuál falla?'}]},
  4:{title:'Sesión 4 · Médula espinal y vías sensitivas',scenes:[{src:'viz/s4-generalidades.json',short:'Generalidades'},{src:'viz/s4-corte.json',short:'Por dentro'},{src:'viz/s4-dermatomas.json',short:'Dermatomas'},{src:'viz/s4-vias.json',short:'Dos vías'},{src:'viz/s4-irrigacion.json',short:'Irrigación'},{src:'viz/s4-cono.json',short:'Cono y cauda'}]},
  5:{title:'Sesión 5 · Vías motoras y síndromes medulares',scenes:[{src:'viz/s5-nms-nmi.json',short:'Dos neuronas'},{src:'viz/s5-corticoespinal.json',short:'Corticoespinal'},{src:'viz/s5-extrapiramidal.json',short:'Extrapiramidal'},{src:'viz/s5-distribucion.json',short:'Parálisis'},{src:'viz/s5-sindromes.json',short:'Síndromes'},{src:'viz/s5-hernia.json',short:'Hernia discal'},{src:'viz/s5-terminal.json',short:'Cono y cauda'},{src:'viz/s5-semiologia.json',short:'Semiología'}]},
  6:{title:'Sesión 6 · Tallo encefálico, formación reticular y conciencia',scenes:[{src:'viz/s6-tallo.json',short:'Por niveles'},{src:'viz/s6-cortes.json',short:'Dos cortes'},{src:'viz/s6-irrigacion.json',short:'Irrigación'},{src:'viz/s6-alterno.json',short:'Síndrome alterno'},{src:'viz/s6-reticular.json',short:'Formación reticular'},{src:'viz/s6-coma.json',short:'Estados'},{src:'viz/s6-glasgow.json',short:'Glasgow'},{src:'viz/s6-neurotransmisores.json',short:'Moduladores'},{src:'viz/s6-dopamina.json',short:'Dopamina'},{src:'viz/s6-sueno.json',short:'Sueño'},{src:'viz/s6-narcolepsia.json',short:'Narcolepsia'}]},
  7:{title:'Sesión 7 · Pares craneales y sistemas sensoriales especiales',scenes:[{src:'viz/s7-mapa.json',short:'El mapa'},{src:'viz/s7-olfatorio.json',short:'I'},{src:'viz/s7-optico.json',short:'II'},{src:'viz/s7-ojos.json',short:'III · IV · VI'},{src:'viz/s7-trigemino.json',short:'V'},{src:'viz/s7-facial.json',short:'VII'},{src:'viz/s7-vestibular.json',short:'VIII'},{src:'viz/s7-bulbares.json',short:'IX – XII'},{src:'viz/s7-vecinos.json',short:'Vecinos'},{src:'viz/s7-alarmas.json',short:'Alarmas'}]}};
var klass=null;
function closeClass(){if(klass){klass.remove();klass=null;document.documentElement.style.overflow=''}}
function openClass(n){closeClass();if(!CLASES[n]||!window.NeuroStage)return;klass=document.createElement('div');document.body.appendChild(klass);document.documentElement.style.overflow='hidden';
  window.NeuroStage.classroom(klass,{title:CLASES[n].title,scenes:CLASES[n].scenes,onClose:function(){location.hash='sesion-'+n}})}
var titles={};document.querySelectorAll('.row').forEach(function(r){titles[+r.dataset.n]=r.querySelector('strong').textContent});
var NL=window.NeuroLearn;
function getRead(){if(NL)return NL.getRead();try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return []}}
function setRead(a){if(NL){NL.setRead(a);return}try{localStorage.setItem(KEY,JSON.stringify(a))}catch(e){}}
function paintRead(){var r=getRead();
  document.querySelectorAll('.row').forEach(function(c){c.classList.toggle('read',r.indexOf(+c.dataset.n)>=0)});
  var d=$('dots').children;for(var i=0;i<d.length;i++)d[i].className=r.indexOf(i+1)>=0?'on':'';
  $('trackmsg').textContent=r.length===0?'Aún no has marcado ninguna lectura como leída.':(r.length>=TOTAL?'Has leído las 13 lecturas.':'Has leído '+r.length+' de 13 lecturas.');
  if(current)$('markread').textContent=r.indexOf(current)>=0?'Quitar marca de leída':'Marcar como leída'}
function prog(){var h=document.documentElement,m=h.scrollHeight-h.clientHeight;bar.style.width=(current&&m>0?Math.min(100,h.scrollTop/m*100):0)+'%'}
window.addEventListener('scroll',prog,{passive:true});
function showHome(){current=0;view='';home.hidden=false;lesson.hidden=true;lend.hidden=true;jump.value='';paintRead();if(NL)NL.home($('learnhome'));prog();window.scrollTo(0,0)}
var view='';
function showView(name){current=0;view=name;home.hidden=true;lesson.hidden=false;lend.hidden=true;jump.value='';window.scrollTo(0,0);NL[name](lesson);prog()}
function showLesson(n){
  current=n;view='';home.hidden=true;lesson.hidden=false;lend.hidden=true;jump.value=String(n);
  lesson.innerHTML='<p class="loadmsg">Abriendo la sesión '+n+'…</p>';window.scrollTo(0,0);
  fetch('lessons/s'+(n<10?'0':'')+n+'.html').then(function(r){if(!r.ok)throw new Error(r.status);return r.text()}).then(function(t){
    if(current!==n)return;lesson.innerHTML=t;lend.hidden=false;
    if(CLASES[n]){var hero=lesson.querySelector('.lhero');if(hero){var cta=document.createElement('a');cta.className='classcta';cta.href='#clase-'+n;cta.innerHTML='<span>Clase animada</span><strong>Ver las '+CLASES[n].scenes.length+' guías visuales como una sola clase</strong>';hero.insertAdjacentElement('afterend',cta)}}if(window.NeuroViz)window.NeuroViz.mountAll(lesson);if(window.NeuroStage)window.NeuroStage.mountAll(lesson);if(NL)NL.practice(n,lesson);
    var p=$('prev'),x=$('next');
    p.href=n>1?'#sesion-'+(n-1):'#programa';p.textContent=n>1?'Sesión anterior':'Programa';
    if(n<TOTAL){x.href='#sesion-'+(n+1);$('nextlabel').textContent='Siguiente lectura · sesión '+(n+1);$('nexttitle').textContent=titles[n+1]||''}
    else{x.href='#programa';$('nextlabel').textContent='Fin del curso';$('nexttitle').textContent='Volver al programa'}
    paintRead();prog();
  }).catch(function(){if(current!==n)return;lesson.innerHTML='<p class="loadmsg">No se pudo abrir la sesión '+n+'. Revisa tu conexión y vuelve a intentarlo desde el programa.</p>'});
}
function route(){var c=/^#clase-(\d+)$/.exec(location.hash);if(c&&CLASES[+c[1]]){if(current!==+c[1])showLesson(+c[1]);openClass(+c[1]);return}closeClass();
  if(NL&&location.hash==='#diagnostico'){showView('diag');return}if(NL&&location.hash==='#tutor'){showView('tutor');return}
  var m=/^#sesion-(\d+)$/.exec(location.hash);var n=m?+m[1]:0;if(n>=1&&n<=TOTAL){if(current!==n)showLesson(n)}else showHome()}
window.addEventListener('hashchange',route);
jump.addEventListener('change',function(){location.hash=jump.value?'sesion-'+jump.value:'programa'});
$('markread').addEventListener('click',function(){if(!current)return;var r=getRead(),i=r.indexOf(current);if(i>=0)r.splice(i,1);else r.push(current);setRead(r);paintRead()});
lesson.addEventListener('click',function(e){
  var a=e.target.closest('[data-go]');
  if(a){e.preventDefault();var t=document.getElementById(a.getAttribute('data-go'));if(t){if(t.tagName==='DETAILS')t.open=true;t.scrollIntoView({block:'start'})}return}
  var term=e.target.closest('.term');if(term)openTerm(term);
});
lesson.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('term')){e.preventDefault();openTerm(e.target)}});
var pop=$('termpop');
function openTerm(el){$('termname').textContent=el.getAttribute('data-term')||el.textContent;$('termdef').textContent=el.getAttribute('data-def')||'';pop.hidden=false}
$('termclose').addEventListener('click',function(){pop.hidden=true});
document.addEventListener('keydown',function(e){if(e.key==='Escape')pop.hidden=true});
if(NL)NL.onChange(function(){paintRead();if(!current&&!view)NL.home($('learnhome'));else if(view==='tutor'&&!lesson.querySelector('.tcard'))NL.tutor(lesson)});
route();
})();
