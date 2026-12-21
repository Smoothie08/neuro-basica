/* Aprendizaje: progreso de cada persona, práctica por sesión, diagnóstico inicial y vista del tutor */
(function(){
var ESP=/[?&]espejo\b/.test(location.search);   /* espejo del tutor: no lee ni guarda nada */
var LS='neuro-progreso-v1',OLD='neuro-lecturas-leidas',QUIZ={1:'quiz/s01.json'},DIAG='quiz/diag.json';
function blank(){return {v:1,read:[],guides:{},quiz:{},diag:{}}}
function norm(j){var s=blank();if(!j||typeof j!=='object')return s;
  if(Array.isArray(j.read))j.read.forEach(function(n){n=+n;if(n>=1&&n<=13&&s.read.indexOf(n)<0)s.read.push(n)});
  if(j.guides&&typeof j.guides==='object')Object.keys(j.guides).forEach(function(k){if(/^[\w-]{1,40}$/.test(k))s.guides[k]=1});
  if(j.quiz&&typeof j.quiz==='object')Object.keys(j.quiz).forEach(function(k){var r=j.quiz[k];if(/^[\w-]{1,20}$/.test(k)&&r&&typeof r==='object')s.quiz[k]={f:+r.f||0,fo:r.fo?1:0,l:+r.l||0,lo:r.lo?1:0,n:+r.n||1,t:+r.t||0}});
  if(j.diag&&j.diag.pre&&typeof j.diag.pre==='object'&&j.diag.pre.a&&typeof j.diag.pre.a==='object'){var a={};Object.keys(j.diag.pre.a).forEach(function(k){if(/^[\w-]{1,20}$/.test(k))a[k]=+j.diag.pre.a[k]});s.diag.pre={at:+j.diag.pre.at||0,a:a}}
  return s}
function merge(a,b){var s=norm(a),o=norm(b);
  o.read.forEach(function(n){if(s.read.indexOf(n)<0)s.read.push(n)});s.read.sort(function(x,y){return x-y});
  Object.keys(o.guides).forEach(function(k){s.guides[k]=1});
  Object.keys(o.quiz).forEach(function(k){var x=s.quiz[k],y=o.quiz[k];if(!x||y.n>x.n||(y.n===x.n&&y.t>x.t))s.quiz[k]=y});
  if(o.diag.pre&&(!s.diag.pre||o.diag.pre.at<s.diag.pre.at))s.diag.pre=o.diag.pre;
  return s}
function loadLocal(){if(ESP)return blank();try{var j=JSON.parse(localStorage.getItem(LS)||'null');if(j)return norm(j);var o=JSON.parse(localStorage.getItem(OLD)||'[]');return norm({read:Array.isArray(o)?o:[]})}catch(e){return blank()}}
var S=loadLocal(),db=null,user=null,uid=null,owner=false,ref=null,ready=false,dead=false,writing=false,dirty=false,subs=[];
function emit(){subs.forEach(function(f){try{f()}catch(e){}})}
function synced(){return !!(ref&&ready&&!dead)}
function save(){if(ESP)return;try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}push();emit()}
function push(){if(!synced())return;if(writing){dirty=true;return}writing=true;dirty=false;
  var body=JSON.parse(JSON.stringify(S));body.at=Date.now();
  ref.set(body).then(function(){writing=false;if(dirty)push()},function(e){writing=false;var c=e&&e.code;
    if(c==='unavailable'||c==='resource_exhausted'){setTimeout(function(){push()},4000+Math.random()*3000)}else{dead=true;emit()}})}
function first(tries){var done=false,t=setTimeout(function(){done=true},10000);
  ref.get().then(function(snap){if(done)return;clearTimeout(t);
    if(!snap.exists&&snap.metadata&&snap.metadata.fromCache&&tries<3){setTimeout(function(){first(tries+1)},3000);return}
    var remote=snap.exists?norm(snap.data()):null,m=remote?merge(remote,S):S,changed=!remote||JSON.stringify(norm(m))!==JSON.stringify(remote);
    S=m;try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}ready=true;emit();
    var has=S.read.length||Object.keys(S.guides).length||Object.keys(S.quiz).length||S.diag.pre;if(changed&&has)push()
  },function(){clearTimeout(t)})}
function init(){var c=window.claude;if(!c||typeof c.use!=='function')return;
  Promise.all([c.use('db'),c.use('user')]).then(function(r){db=r[0];user=r[1];if(!user)return null;
    return Promise.all([typeof user.id==='function'?user.id():null,typeof user.isOwner==='function'?user.isOwner():false])
  }).then(function(r){if(!r)return;uid=r[0];owner=!!r[1];emit();if(db&&uid){try{ref=db.doc('progreso/'+uid)}catch(e){ref=null}if(ref)first(0)}}).catch(function(){})}

/* utilidades de DOM: todo texto entra con textContent */
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function fecha(ms){try{return new Date(ms).toLocaleDateString('es',{day:'numeric',month:'short'})}catch(e){return ''}}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
var cache={};function getJSON(u){return cache[u]||(cache[u]=fetch(u).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).catch(function(e){delete cache[u];throw e}))}

/* una pregunta a la vez */
function runQuiz(host,qs,opt){var k=0;host.innerHTML='';
  function draw(){if(k>=qs.length){opt.done();return}var q=qs[k];host.innerHTML='';
    var box=el('div','qz');box.appendChild(el('p','qz__n','Pregunta '+(k+1)+' de '+qs.length+(opt.feedback?' · '+q.c:'')));
    box.appendChild(el('p','qz__q',q.q));var list=el('div','qz__opts'),order=shuffle(q.o.map(function(_,i){return i}));if(!opt.feedback)order.push(-1);
    var fb=el('div','qz__fb');fb.hidden=true;
    order.forEach(function(i){var b=el('button','qz__o',i<0?'No lo sé':q.o[i]);b.type='button';if(i<0)b.classList.add('qz__o--idk');
      b.addEventListener('click',function(){var ok=i===q.a;opt.answer(q,i,ok);
        if(!opt.feedback){k++;draw();return}
        [].forEach.call(list.children,function(x){x.disabled=true});b.classList.add(ok?'is-ok':'is-no');
        if(!ok)[].forEach.call(list.children,function(x,j){if(order[j]===q.a)x.classList.add('is-ok')});
        fb.hidden=false;fb.appendChild(el('strong',ok?'ok':'no',ok?'Correcto.':'No es esa.'));fb.appendChild(el('p',null,q.why));
        var row=el('div','qz__row');if(q.sec){var a=el('a','btn','Repasar esta parte');a.href='#';a.setAttribute('data-go',q.sec);row.appendChild(a)}
        var nx=el('button','btn solid',k+1<qs.length?'Siguiente':'Ver resultado');nx.type='button';nx.addEventListener('click',function(){k++;draw()});row.appendChild(nx);fb.appendChild(row);nx.focus()});
      list.appendChild(b)});
    box.appendChild(list);box.appendChild(fb);host.appendChild(box)}
  draw()}

/* práctica de una sesión */
function practice(n,root){if(!QUIZ[n])return;var core=root.querySelector('.core');if(!core)return;
  var sec=el('section','sec practice');sec.id='practica-'+n;sec.appendChild(el('h2',null,'Práctica'));
  sec.appendChild(el('p','practice__lead','Preguntas cortas sobre esta lectura. Cada respuesta se guarda, y las que falles te dicen qué parte repasar.'));
  var host=el('div');sec.appendChild(host);var anchor=root.querySelector('#sec-'+n+'-14');
  if(anchor&&anchor.parentNode===core)anchor.insertAdjacentElement('afterend',sec);else core.appendChild(sec);
  if(ESP)return;
  host.appendChild(el('p','loadmsg','Abriendo las preguntas…'));
  getJSON(QUIZ[n]).then(function(d){var qs=d.questions;
    function rec(q,i,ok){var r=S.quiz[q.id]||{n:0};if(!r.n){r.f=i;r.fo=ok?1:0}r.l=i;r.lo=ok?1:0;r.n=(r.n||0)+1;r.t=Date.now();S.quiz[q.id]=r;save()}
    function start(list){runQuiz(host,list,{feedback:true,answer:rec,done:summary})}
    function summary(){host.innerHTML='';var done=qs.filter(function(q){return S.quiz[q.id]}),firstOk=done.filter(function(q){return S.quiz[q.id].fo}).length,bad=qs.filter(function(q){return S.quiz[q.id]&&!S.quiz[q.id].lo});
      var box=el('div','qz qz--sum');box.appendChild(el('p','qz__n','Resultado'));box.appendChild(el('p','qz__score',firstOk+' de '+qs.length+' al primer intento'));
      if(bad.length){box.appendChild(el('p','qz__q','Para repasar'));var ul=el('ul','qz__rev'),seen={};
        bad.forEach(function(q){if(seen[q.c])return;seen[q.c]=1;var li=el('li'),a=el('a',null,q.c);a.href='#';a.setAttribute('data-go',q.sec);li.appendChild(a);ul.appendChild(li)});box.appendChild(ul)}
      else box.appendChild(el('p',null,'No te queda ninguna pregunta fallada.'));
      var row=el('div','qz__row');if(bad.length){var b=el('button','btn solid','Repetir las que fallé');b.type='button';b.addEventListener('click',function(){start(bad)});row.appendChild(b)}
      var all=el('button','btn','Repetir todas');all.type='button';all.addEventListener('click',function(){start(qs)});row.appendChild(all);box.appendChild(row);host.appendChild(box)}
    var pend=qs.filter(function(q){return !S.quiz[q.id]});
    if(!pend.length)summary();else if(pend.length===qs.length){host.innerHTML='';var box=el('div','qz'),b=el('button','btn solid','Empezar · '+qs.length+' preguntas');b.type='button';b.addEventListener('click',function(){start(qs)});box.appendChild(b);host.appendChild(box)}
    else start(pend)
  }).catch(function(){host.innerHTML='';host.appendChild(el('p','loadmsg','No se pudieron abrir las preguntas. Revisa tu conexión y vuelve a abrir la sesión.'))})}

/* diagnóstico inicial */
function diag(host){host.innerHTML='';var w=el('div','lview');w.appendChild(el('p','eyebrow2','Antes de la sesión 1'));w.appendChild(el('h1',null,'Diagnóstico inicial'));host.appendChild(w);
  if(S.diag.pre){w.appendChild(el('p',null,'Ya lo hiciste el '+fecha(S.diag.pre.at)+'. Se hace una sola vez al inicio y se repite al terminar el curso, para comparar.'));var a=el('a','btn solid','Volver al programa');a.href='#programa';w.appendChild(a);return}
  w.appendChild(el('p',null,'Diez preguntas, una por tema del curso. Sirven para saber de dónde partes, no para calificarte: si no sabes una, marca «No lo sé» en vez de adivinar. No verás las respuestas correctas ahora; las mismas preguntas vuelven al final.'));
  var area=el('div');w.appendChild(area);var b=el('button','btn solid','Empezar');b.type='button';area.appendChild(b);
  b.addEventListener('click',function(){area.innerHTML='';area.appendChild(el('p','loadmsg','Abriendo las preguntas…'));
    getJSON(DIAG).then(function(d){var ans={};runQuiz(area,d.questions,{feedback:false,answer:function(q,i){ans[q.id]=i},done:function(){
      S.diag.pre={at:Date.now(),a:ans};save();area.innerHTML='';area.appendChild(el('p','qz__score','Listo. Quedó registrado.'));
      area.appendChild(el('p',null,'Ya puedes empezar con la lectura de la sesión 1.'));var a=el('a','btn solid','Ir a la sesión 1');a.href='#sesion-1';area.appendChild(a)}})
    }).catch(function(){area.innerHTML='';area.appendChild(el('p','loadmsg','No se pudieron abrir las preguntas. Revisa tu conexión y vuelve a intentarlo.'))})})}

/* resumen en texto, para enviarlo cuando el progreso no llega a la cuenta */
function resumen(){return Promise.all([getJSON(DIAG),getJSON(QUIZ[1])]).then(function(r){var L=['Neuro básica · mi progreso ('+fecha(Date.now())+')','Lecturas leídas: '+(S.read.length?S.read.join(', '):'ninguna'),'Guías completadas: '+Object.keys(S.guides).length];
  if(S.diag.pre){var dq=r[0].questions,ok=dq.filter(function(q){return S.diag.pre.a[q.id]===q.a});L.push('Diagnóstico ('+fecha(S.diag.pre.at)+'): '+ok.length+' de '+dq.length);
    var no=dq.filter(function(q){return S.diag.pre.a[q.id]!==q.a}).map(function(q){return q.c+(S.diag.pre.a[q.id]===-1?' (no lo sé)':'')});if(no.length)L.push('  Sin acertar: '+no.join('; '))}
  var qs=r[1].questions,done=qs.filter(function(q){return S.quiz[q.id]});
  if(done.length){L.push('Práctica sesión 1: '+done.filter(function(q){return S.quiz[q.id].fo}).length+' de '+qs.length+' al primer intento ('+done.length+' respondidas)');
    var f={};done.forEach(function(q){if(!S.quiz[q.id].fo)f[q.c]=1});if(Object.keys(f).length)L.push('  Falló al primer intento: '+Object.keys(f).join('; '))}
  return L.join('\n')})}

/* tarjetas del programa */
function home(host){if(!host)return;host.innerHTML='';
  var c=el('div','lcard');c.appendChild(el('span','lcard__k','Antes de empezar'));
  if(S.diag.pre){c.appendChild(el('strong',null,'Diagnóstico inicial hecho'));c.appendChild(el('p',null,'Registrado el '+fecha(S.diag.pre.at)+'. Se repite al terminar el curso.'))}
  else{c.appendChild(el('strong',null,'Diagnóstico inicial'));c.appendChild(el('p',null,'Diez preguntas y unos cinco minutos, para saber de dónde partes.'));var a=el('a','btn solid','Hacer el diagnóstico');a.href='#diagnostico';c.appendChild(a)}
  host.appendChild(c);
  var note=el('p','lnote',synced()?'Tu progreso se guarda en tu cuenta. Tu tutor puede ver tus respuestas.':'Tu progreso se guarda solo en este dispositivo.');host.appendChild(note);
  var row=el('div','lrow');
  if(!owner&&(S.diag.pre||Object.keys(S.quiz).length)){var b=el('button','btn','Copiar resumen para mi tutor');b.type='button';var out=el('textarea','lcopy');out.readOnly=true;out.hidden=true;
    b.addEventListener('click',function(){resumen().then(function(t){out.value=t;out.hidden=false;try{navigator.clipboard.writeText(t).then(function(){b.textContent='Resumen copiado'},function(){})}catch(e){}}).catch(function(){})});row.appendChild(b);host.appendChild(row);host.appendChild(out)}
  if(owner){var t=el('a','btn','Vista del tutor');t.href='#tutor';row.appendChild(t);if(!row.parentNode)host.appendChild(row)}}

/* vista del tutor: solo el dueño lee el progreso de los demás */
function tutor(host){host.innerHTML='';var w=el('div','lview');w.appendChild(el('p','eyebrow2','Solo la ves tú'));w.appendChild(el('h1',null,'Vista del tutor'));host.appendChild(w);var area=el('div');w.appendChild(area);
  var back=el('a','btn','Volver al programa');back.href='#programa';
  function msg(t){area.innerHTML='';area.appendChild(el('p',null,t));area.appendChild(back)}
  if(!owner||!db){msg(owner?'No se pudo conectar con los datos guardados. Vuelve a abrir la página más tarde.':'Esta vista solo está disponible para quien creó el curso.');return}
  area.appendChild(el('p','loadmsg','Leyendo el progreso guardado…'));var late=setTimeout(function(){msg('Los datos no respondieron a tiempo. Vuelve a intentarlo en un momento.')},10000);
  Promise.all([db.collection('progreso').get(),getJSON(DIAG),getJSON(QUIZ[1])]).then(function(r){clearTimeout(late);var docs=r[0].docs.filter(function(d){return d.exists}),dq=r[1].questions,qs=r[2].questions;
    var ids=docs.map(function(d){return d.id});
    return (user&&typeof user.profiles==='function'?user.profiles(ids):Promise.resolve({})).then(function(ps){area.innerHTML='';
      var others=docs.filter(function(d){return d.id!==uid});
      if(!others.length)area.appendChild(el('p',null,'Todavía no hay progreso guardado de otra persona. Aparecerá aquí cuando tu residente abra el curso con su cuenta y responda algo.'));
      docs.sort(function(a,b){return (a.id===uid)-(b.id===uid)}).forEach(function(d){var s=norm(d.data()),p=(ps||{})[d.id],card=el('div','tcard');
        card.appendChild(el('h2',null,d.id===uid?'Tú':((p&&p.name)||'Residente')));
        card.appendChild(el('p','tcard__m','Lecturas leídas: '+s.read.length+' de 13 · Guías completadas: '+Object.keys(s.guides).length));
        card.appendChild(el('h3',null,'Diagnóstico inicial'));
        if(s.diag.pre){var ok=dq.filter(function(q){return s.diag.pre.a[q.id]===q.a}).length;card.appendChild(el('p','tcard__m',ok+' de '+dq.length+' · '+fecha(s.diag.pre.at)));
          var ul=el('ul','tchips');dq.forEach(function(q){var v=s.diag.pre.a[q.id],st=v===q.a?'ok':(v===-1||v==null?'idk':'no');ul.appendChild(el('li','is-'+st,'S'+q.s+' · '+q.c+(st==='ok'?' · acertó':st==='idk'?' · no lo sabe':' · falló')))});card.appendChild(ul)}
        else card.appendChild(el('p','tcard__m','Sin hacer.'));
        card.appendChild(el('h3',null,'Práctica · sesión 1'));var done=qs.filter(function(q){return s.quiz[q.id]});
        if(done.length){card.appendChild(el('p','tcard__m',done.filter(function(q){return s.quiz[q.id].fo}).length+' de '+qs.length+' al primer intento · '+done.length+' respondidas'));
          var f=[],still=[];done.forEach(function(q){if(!s.quiz[q.id].fo&&f.indexOf(q.c)<0)f.push(q.c);if(!s.quiz[q.id].lo&&still.indexOf(q.c)<0)still.push(q.c)});
          card.appendChild(el('p',null,f.length?'Falló al primer intento: '+f.join(', ')+'.':'No falló ninguna al primer intento.'));if(still.length)card.appendChild(el('p',null,'Aún sin corregir: '+still.join(', ')+'.'))}
        else card.appendChild(el('p','tcard__m','Sin empezar.'));
        area.appendChild(card)});
      area.appendChild(back)})
  }).catch(function(){clearTimeout(late);msg('No se pudo leer el progreso guardado. Vuelve a intentarlo en un momento.')})}

document.addEventListener('ns:step',function(e){var f=e.target,d=e.detail||{},src=f&&f.getAttribute&&(f.getAttribute('data-src')||f.getAttribute('data-scene'));
  if(!src||d.i!==d.n-1)return;var m=/viz\/([\w-]+)\.json$/.exec(src);if(m&&!S.guides[m[1]]){S.guides[m[1]]=1;save()}});

window.NeuroLearn={getRead:function(){return S.read.slice()},setRead:function(a){S.read=norm({read:a}).read;save()},onChange:function(f){subs.push(f)},espeja:function(a){if(ESP){S.read=norm({read:a}).read;emit()}},
  isOwner:function(){return owner},practice:practice,diag:diag,tutor:tutor,home:home};
if(!ESP)init();
})();
