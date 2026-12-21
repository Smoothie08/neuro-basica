/* Guía visual paso a paso. Cada escena es un archivo viz/<id>.json con el dibujo SVG y sus pasos.
   Se puede montar en cualquier página: window.NeuroViz.mount(figure) con data-src="viz/<id>.json". */
(function(){
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
function mount(fig){
  if(fig.dataset.mounted)return;fig.dataset.mounted='1';
  fetch(fig.dataset.src).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(t){build(fig,t)})
  .catch(function(){fig.innerHTML='<p class="vizload">No se pudo cargar esta guía visual.</p>'});
}
function build(fig,src){
  var tmp=el('div');tmp.innerHTML=src.svg;var svg=tmp.querySelector('svg');var steps=src.steps;
  fig.innerHTML='';
  var head=el('div','viz__head'),ht=el('p',null,'Guía visual');ht.appendChild(el('strong',null,svg.getAttribute('data-title')||''));
  var big=el('button','viz__big','Ampliar');big.type='button';head.appendChild(ht);head.appendChild(big);
  var stage=el('div','viz__stage');stage.appendChild(svg);
  var cap=el('div','viz__cap'),num=el('p','viz__n'),txt=el('p','viz__t');cap.setAttribute('aria-live','polite');cap.appendChild(num);cap.appendChild(txt);
  var ctl=el('div','viz__ctl'),prev=el('button','btn','Anterior'),next=el('button','btn solid','Siguiente'),dots=el('div','viz__dots');
  prev.type=next.type='button';steps.forEach(function(){dots.appendChild(el('i'))});
  ctl.appendChild(prev);ctl.appendChild(dots);ctl.appendChild(next);
  fig.appendChild(head);fig.appendChild(stage);fig.appendChild(cap);fig.appendChild(ctl);
  var parts=svg.querySelectorAll('.p,.ps'),labels=svg.querySelectorAll('.l'),flows=svg.querySelectorAll('.f');
  var i=0,cam=steps[0].cam.slice(),raf=0;
  function setCam(c){svg.setAttribute('viewBox',c.join(' '))}
  function flyTo(to){
    cancelAnimationFrame(raf);
    if(reduce){cam=to.slice();setCam(cam);return}
    var from=cam.slice(),t0=null,dur=850;
    function f(ts){if(t0===null)t0=ts;var k=Math.min(1,(ts-t0)/dur),e=ease(k);
      for(var j=0;j<4;j++)cam[j]=from[j]+(to[j]-from[j])*e;setCam(cam);if(k<1)raf=requestAnimationFrame(f)}
    raf=requestAnimationFrame(f);
  }
  function show(n){
    i=Math.max(0,Math.min(steps.length-1,n));var s=steps[i],hi=s.hi||[],hi2=s.hi2||[],any=hi.length||hi2.length;
    parts.forEach(function(p){var a=hi.indexOf(p.id)>=0,b=hi2.indexOf(p.id)>=0;p.classList.toggle('hi',a);p.classList.toggle('hi2',b);p.classList.toggle('dim',!!any&&!a&&!b)});
    labels.forEach(function(l){l.classList.toggle('on',(s.show||[]).indexOf(l.id)>=0)});
    flows.forEach(function(f){f.classList.toggle('run',(s.run||[]).indexOf(f.id)>=0)});
    if(s.move)Object.keys(s.move).forEach(function(id){var m=s.move[id],e=svg.querySelector('#'+id);if(e){e.style.transform='translate('+m[0]+'px,'+m[1]+'px)';e.style.opacity=m[2]==null?1:m[2]}});
    flyTo(s.cam);
    num.textContent='PASO '+(i+1)+' DE '+steps.length;txt.textContent=s.cap;
    for(var d=0;d<dots.children.length;d++)dots.children[d].className=d===i?'on':'';
    prev.disabled=i===0;next.textContent=i===steps.length-1?'Volver al inicio':'Siguiente';
  }
  prev.addEventListener('click',function(){show(i-1)});
  next.addEventListener('click',function(){show(i===steps.length-1?0:i+1)});
  fig.tabIndex=0;
  fig.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){e.preventDefault();show(i+1)}else if(e.key==='ArrowLeft'){e.preventDefault();show(i-1)}else if(e.key==='Escape'&&fig.classList.contains('viz--big')){toggleBig()}});
  function toggleBig(){var on=fig.classList.toggle('viz--big');big.textContent=on?'Cerrar':'Ampliar';document.documentElement.style.overflow=on?'hidden':'';if(on)fig.focus()}
  big.addEventListener('click',toggleBig);
  setCam(cam);show(0);
}
window.NeuroViz={mount:mount,mountAll:function(root){(root||document).querySelectorAll('figure.viz[data-src]').forEach(mount)}};
})();
