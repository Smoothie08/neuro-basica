/* Escenario ilustrado paso a paso, con cámara.
   Una escena es un JSON: {title, world:[w,h], art, groups, routes, steps, credit}.
   Se monta en cualquier página (lecturas o clases): NeuroStage.build(figure, escena). */
(function(){
var NS='http://www.w3.org/2000/svg';
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function S(t,a,p,txt){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,a[k]);if(txt!=null)e.textContent=txt;if(p)p.appendChild(e);return e}
function H(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function ease(u){return u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2}
function lerp(a,b,t){return a+(b-a)*t}
var uid=0;

function build(fig,sc,opts){
  opts=opts||{};var id='ns'+(++uid);
  fig.className='nstage'+(opts.embedded?' nstage--class':'');fig.innerHTML='';fig.tabIndex=0;
  var head=H('div','ns__head'),ht=H('p',null,opts.kicker||'Guía visual');ht.appendChild(H('strong',null,sc.title));
  var big=H('button','ns__big','Ampliar');big.type='button';head.appendChild(ht);if(!opts.embedded)head.appendChild(big);
  var stage=H('div','ns__stage');
  var svg=S('svg',{'class':'ns__svg',role:'img','aria-label':sc.title,preserveAspectRatio:'xMidYMid meet'},stage);
  var defs=S('defs',{},svg);
  var f=S('filter',{id:id+'g',x:'-60%',y:'-60%',width:'220%',height:'220%'},defs);S('feGaussianBlur',{stdDeviation:sc.glow||9,result:'b'},f);
  var m=S('feMerge',{},f);S('feMergeNode',{'in':'b'},m);S('feMergeNode',{'in':'SourceGraphic'},m);
  var art=S('g',{'class':'ns__art'},svg);art.innerHTML=sc.art;
  var ov=S('g',{'class':'ns__ov'},svg),fxg=S('g',{'class':'ns__fx'},svg);
  var chip=H('span','ns__chip');
  var cap=H('div','ns__cap'),ck=H('p','ns__k'),ctt=H('h4','ns__t'),cb=H('p','ns__b');cap.setAttribute('aria-live','polite');var kr=H('div','ns__kr');kr.appendChild(ck);kr.appendChild(chip);cap.appendChild(kr);cap.appendChild(ctt);cap.appendChild(cb);
  var ctl=H('div','ns__ctl'),prev=H('button','ns__btn','◀'),next=H('button','ns__btn ns__next','Siguiente'),dots=H('div','ns__dots');
  prev.type=next.type='button';prev.setAttribute('aria-label','Paso anterior');
  sc.steps.forEach(function(){dots.appendChild(H('i'))});
  ctl.appendChild(prev);ctl.appendChild(dots);ctl.appendChild(next);
  fig.appendChild(head);fig.appendChild(stage);fig.appendChild(cap);fig.appendChild(ctl);
  if(sc.credit){var cr=H('p','ns__credit');cr.innerHTML=sc.credit;fig.appendChild(cr)}

  /* grupos del dibujo */
  var G={};for(var g in sc.groups)G[g]=[].slice.call(art.querySelectorAll(sc.groups[g]));
  function setState(st){for(var g in G)G[g].forEach(function(e){var v=st[g]||'on';e.setAttribute('data-s',v);if(v==='hot')e.setAttribute('filter','url(#'+id+'g)');else e.removeAttribute('filter')})}

  /* cámara */
  var cam={cx:sc.world[0]/2,cy:sc.world[1]/2,w:sc.world[0]},tw=null,follow=null,vis=true,running=false,last=0,ticks=[],i=-1,timers=[];
  function asp(){var r=stage.getBoundingClientRect();return r.width&&r.height?r.height/r.width:1.2}
  function pxw(){return stage.getBoundingClientRect().width||380}
  function fit(b){var bw=b[2]-b[0],bh=b[3]-b[1];return[(b[0]+b[2])/2,(b[1]+b[3])/2,Math.max(bw,bh/asp())]}
  function apply(now){var cx=cam.cx,cy=cam.cy,w=cam.w;
    if(!tw&&!follow&&now&&!reduce){cx+=Math.sin(now/2600)*w*.004;cy+=Math.cos(now/3100)*w*.004}
    var h=w*asp();svg.setAttribute('viewBox',(cx-w/2).toFixed(2)+' '+(cy-h/2).toFixed(2)+' '+w.toFixed(2)+' '+h.toFixed(2))}
  function camTo(t,ms){follow=null;if(!ms||reduce){cam.cx=t[0];cam.cy=t[1];cam.w=t[2];tw=null;apply();return}
    var d=Math.hypot(t[0]-cam.cx,t[1]-cam.cy)/Math.max(cam.w,t[2]);
    tw={t0:performance.now(),ms:ms,f:[cam.cx,cam.cy,cam.w],t:t,dip:Math.min(.3,d*.22)}}
  function frame(now){if(!running)return;var dt=Math.min(.05,(now-last)/1000);last=now;
    if(tw){var u=Math.max(0,Math.min(1,(now-tw.t0)/tw.ms)),e=ease(u);cam.cx=lerp(tw.f[0],tw.t[0],e);cam.cy=lerp(tw.f[1],tw.t[1],e);cam.w=lerp(tw.f[2],tw.t[2],e)*(1+tw.dip*Math.sin(Math.PI*e));if(u>=1)tw=null}
    else if(follow){var p=follow.get();cam.cx+=(p[0]-cam.cx)*.08;cam.cy+=(p[1]-cam.cy)*.08;cam.w+=(follow.w-cam.w)*.05}
    apply(now);
    for(var k=ticks.length-1;k>=0;k--)if(ticks[k](now,dt)===false)ticks.splice(k,1);
    requestAnimationFrame(frame)}
  function start(){if(running||!vis)return;running=true;last=performance.now();requestAnimationFrame(frame)}
  function stop(){running=false}
  if('IntersectionObserver' in window){new IntersectionObserver(function(en){vis=en[0].isIntersecting;vis?start():stop()},{rootMargin:'120px'}).observe(fig)}

  /* capa de rótulos: tamaños en píxeles de pantalla, posiciones en el dibujo */
  function overlay(s,camW){
    var u=camW/pxw(),fs=(fig.classList.contains('nstage--big')?17:14.5)*u,g=S('g',{'class':'ns__ovg'},ov);
    function text(x,y,t,col,anchor,wt,k){k=k||1;return S('text',{x:x,y:y,'font-size':(fs*k).toFixed(2),fill:col||'#F3F6F9','text-anchor':anchor||'middle','font-weight':wt||700,'stroke':'#101C29','stroke-width':(fs*k*.28).toFixed(2),'paint-order':'stroke','stroke-linejoin':'round'},g,t)}
    (s.brackets||[]).forEach(function(b,n){var x=b.x,d=5*u,c=b.color||'#E9C46A';
      S('path',{d:'M'+(x-d)+','+b.y0+' L'+x+','+b.y0+' L'+x+','+b.y1+' L'+(x-d)+','+b.y1,fill:'none',stroke:c,'stroke-width':2.2*u,'stroke-linecap':'round','stroke-linejoin':'round'},g);
      text(x+7*u,(b.y0+b.y1)/2+fs*.35,b.text,c,'start',800)});
    (s.labels||[]).forEach(function(l){var c=l.color||'#F3F6F9',ty=l.to[1],dy=ty<l.at[1]?fs*.45:-fs*.95;
      S('line',{x1:l.at[0],y1:l.at[1],x2:l.to[0],y2:ty+dy,stroke:c,'stroke-width':1.6*u,opacity:.85},g);
      S('circle',{cx:l.at[0],cy:l.at[1],r:3.6*u,fill:c,stroke:'#101C29','stroke-width':1.2*u},g);
      text(l.to[0],ty,l.text,c,l.anchor)});
    (s.rings||[]).forEach(function(r,n){var c=r.color||'#F2B880';
      S('circle',{cx:r.at[0],cy:r.at[1],r:r.r,fill:'none',stroke:c,'stroke-width':2.6*u,'stroke-dasharray':(6*u)+' '+(5*u)},g);
      var p=S('circle',{cx:r.at[0],cy:r.at[1],r:r.r,fill:'none',stroke:c,'stroke-width':3*u,'class':'ns__ping'},g);p.style.animationDelay=(n*.35)+'s';p.style.transformOrigin=r.at[0]+'px '+r.at[1]+'px';
      if(r.text){if(r.to)S('line',{x1:r.at[0]+(r.to[0]>r.at[0]?r.r:-r.r),y1:r.at[1],x2:r.to[0]+(r.to[0]>r.at[0]?-4*u:4*u),y2:r.to[1]-fs*.3,stroke:c,'stroke-width':1.6*u,opacity:.8},g);
        text(r.to?r.to[0]:r.at[0],r.to?r.to[1]:r.at[1]+r.r+fs*1.3,r.text,c,r.anchor||(r.to?(r.to[0]>r.at[0]?'start':'end'):'middle'),800)}});
    (s.texts||[]).forEach(function(x){text(x.at[0],x.at[1],x.text,x.color||'#C9D6E2',x.anchor,800,x.size)});
    requestAnimationFrame(function(){g.classList.add('on')});return g}

  /* viaje de un impulso por una ruta, con la cámara detrás */
  function routeLen(pts){var cl=[0];for(var k=1;k<pts.length;k++)cl.push(cl[k-1]+Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]));return cl}
  function at(pts,cl,s){var lo=0,hi=cl.length-1;while(hi-lo>1){var md=(lo+hi)>>1;if(cl[md]<s)lo=md;else hi=md}var f2=(s-cl[lo])/Math.max(.001,cl[hi]-cl[lo]);return[lerp(pts[lo][0],pts[hi][0],f2),lerp(pts[lo][1],pts[hi][1],f2)]}
  function burst(x,y,col,u){for(var k=0;k<12;k++){var a=k/12*6.283,c=S('circle',{cx:x,cy:y,r:3*u,fill:col},fxg);
    if(c.animate){var an=c.animate([{transform:'translate(0,0)',opacity:1},{transform:'translate('+(Math.cos(a)*34*u)+'px,'+(Math.sin(a)*34*u)+'px)',opacity:0}],{duration:900,easing:'ease-out'});an.onfinish=(function(c){return function(){c.remove()}})(c)}else c.remove()}}
  function runner(tv){
    var pts=sc.routes[tv.route],cl=routeLen(pts),L=cl[cl.length-1],col=tv.color||'#F2C14E';
    var d='M'+pts.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1)}).join(' L');
    var tr=S('path',{d:d,fill:'none',stroke:col,'stroke-linecap':'round','stroke-linejoin':'round',opacity:.92,filter:'url(#'+id+'g)'},fxg);
    var halo=S('circle',{r:1,fill:col,opacity:.35},fxg),hd=S('circle',{r:1,fill:'#fff',stroke:col},fxg);
    function pos(q){if(tv.mode==='hop'){var f=q*(pts.length-1),k=Math.min(pts.length-2,Math.floor(f)),e=f-k;e=e<.45?0:ease((e-.45)/.55);return{p:[lerp(pts[k][0],pts[k+1][0],e),lerp(pts[k][1],pts[k+1][1],e)],s:lerp(cl[k],cl[k+1],e)}}
      var sv=L*(tv.linear?q:(q<.5?2*q*q:1-Math.pow(-2*q+2,2)/2));return{p:at(pts,cl,sv),s:sv}}
    return{pts:pts,col:col,done:false,
      draw:function(q,u){var o=pos(q);tr.setAttribute('stroke-width',3.2*u);tr.setAttribute('stroke-dasharray',L);tr.setAttribute('stroke-dashoffset',L-o.s);
        halo.setAttribute('cx',o.p[0]);halo.setAttribute('cy',o.p[1]);halo.setAttribute('r',11*u);hd.setAttribute('cx',o.p[0]);hd.setAttribute('cy',o.p[1]);hd.setAttribute('r',4.6*u);hd.setAttribute('stroke-width',2.2*u);return o.p},
      finish:function(){halo.remove()}}}
  function travel(tv,s,done){
    var all=[tv].concat(tv.also||[]),rs=all.map(runner),fol=tv.follow!==false,tf=fit(s.frame),fb=fol?fit([0,0,tv.box[0],tv.box[1]])[2]:tf[2],cur=rs[0].pts[0];
    if(reduce){rs.forEach(function(r){r.draw(1,tf[2]/pxw());r.finish()});done();return}
    rs.forEach(function(r){r.draw(0,fb/pxw())});camTo(fol?[cur[0],cur[1],fb]:tf,900);
    timers.push(setTimeout(function(){var t0=performance.now();if(fol)follow={get:function(){return cur},w:fb};
      ticks.push(function(now){var u=cam.w/pxw(),alive=false;
        rs.forEach(function(r,k){var q=Math.max(0,Math.min(1,(now-t0)/all[k].ms)),p=r.draw(q,u);if(k===0)cur=p;if(q>=1&&!r.done){r.done=true;burst(p[0],p[1],r.col,u);r.finish()}if(q<1)alive=true});
        if(!alive){timers.push(setTimeout(function(){done();var u2=tf[2]/pxw();rs.forEach(function(r){r.draw(1,u2)})},650));return false}return true})},1000))}
  /* partículas que circulan sin parar por una ruta: iones, neurotransmisor */
  function flows(list){list.forEach(function(fl){var pts=sc.routes[fl.route],cl=routeLen(pts),L=cl[cl.length-1],n=fl.n||5,r=fl.r||8,els=[];
    for(var k=0;k<n;k++)els.push(S('circle',{r:r,fill:fl.color,stroke:'#101C29','stroke-width':r*.2},fxg));
    function put(now){els.forEach(function(e,k){var q=((now/(fl.ms||2600))+k/n)%1,p=at(pts,cl,L*q);e.setAttribute('cx',p[0]);e.setAttribute('cy',p[1]);e.setAttribute('opacity',Math.max(0,Math.min(1,q*7,(1-q)*7)).toFixed(2))})}
    put(reduce?900:performance.now());if(!reduce)ticks.push(function(now){put(now);return true})})}
  function shifts(n){var sh={},k,g;for(k=0;k<=n;k++){var s=sc.steps[k];if(s.reset)sh={};for(g in (s.shift||{}))sh[g]=s.shift[g]}return sh}
  function setShift(sh){for(var g in G)G[g].forEach(function(e){var v=sh[g];e.style.transform=v?'translate('+v[0]+'px,'+v[1]+'px)':''})}
  function base(){var o={},g;for(g in (sc.base||{}))o[g]=sc.base[g];return o}
  function replay(n){var st=base(),k,g;for(k=0;k<=n;k++){var s=sc.steps[k];if(s.reset)st=base();for(g in (s.state||{}))st[g]=s.state[g]}return st}
  function go(n,opt){opt=opt||{};n=Math.max(0,Math.min(sc.steps.length-1,n));var s=sc.steps[n],jump=opt.instant||i<0;i=n;try{fig.dispatchEvent(new CustomEvent('ns:step',{bubbles:true,detail:{i:n,n:sc.steps.length}}))}catch(e){}
    timers.forEach(clearTimeout);timers=[];ticks.length=0;follow=null;fxg.innerHTML='';
    [].slice.call(ov.children).forEach(function(o){o.classList.remove('on');setTimeout(function(){o.remove()},jump?0:420)});
    setState(replay(n));setShift(shifts(n));
    var t=fit(s.frame);
    (s.trails||[]).forEach(function(tr){var pts=sc.routes[tr.route];S('path',{d:'M'+pts.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1)}).join(' L'),fill:'none',stroke:tr.color,'stroke-width':3.2*t[2]/pxw(),'stroke-linecap':'round','stroke-linejoin':'round',opacity:.85,filter:'url(#'+id+'g)'},fxg)});
    if(s.flows)flows(s.flows);
    function settle(ms){camTo(t,ms);timers.push(setTimeout(function(){overlay(s,t[2])},ms?Math.min(ms,900):0))}
    if(s.travel&&!jump)travel(s.travel,s,function(){settle(1500)});
    else if(s.travel){camTo(t,0);[s.travel].concat(s.travel.also||[]).forEach(function(tv){var r=runner(tv);r.draw(1,t[2]/pxw());r.finish()});overlay(s,t[2])}
    else settle(jump?0:(s.ms||1500));
    cap.classList.add('swap');setTimeout(function(){ck.textContent=s.k||'';ctt.textContent=s.t||'';cb.innerHTML=s.b||'';cap.classList.remove('swap')},jump?0:220);
    chip.textContent=(n+1)+' / '+sc.steps.length;
    for(var d=0;d<dots.children.length;d++)dots.children[d].className=d===n?'on':d<n?'past':'';
    prev.disabled=n===0&&!opts.onPrev;next.textContent=n===sc.steps.length-1?(opts.endLabel||'Repetir'):'Siguiente';start()}
  function nx(){if(i===sc.steps.length-1&&opts.onEnd)opts.onEnd();else go(i===sc.steps.length-1?0:i+1)}
  function pv(){if(i===0&&opts.onPrev)opts.onPrev();else go(i-1)}
  prev.addEventListener('click',pv);next.addEventListener('click',nx);
  [].forEach.call(dots.children,function(d,k){d.addEventListener('click',function(){go(k)})});
  stage.addEventListener('click',function(e){var r=stage.getBoundingClientRect();(e.clientX-r.left)<r.width*.3?pv():nx()});
  if(!opts.embedded)fig.addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key===' '){e.preventDefault();nx()}else if(e.key==='ArrowLeft'){e.preventDefault();pv()}else if(e.key==='Escape'&&fig.classList.contains('nstage--big'))toggle()});
  function toggle(){var on=fig.classList.toggle('nstage--big');big.textContent=on?'Cerrar':'Ampliar';document.documentElement.style.overflow=on?'hidden':'';if(on)fig.focus();setTimeout(function(){go(i,{instant:true})},60)}
  big.addEventListener('click',toggle);
  var rz;window.addEventListener('resize',function(){clearTimeout(rz);rz=setTimeout(function(){if(i>=0)go(i,{instant:true})},180)});
  go(0,{instant:true});
  if('ResizeObserver' in window)new ResizeObserver(function(){if(i<0||follow)return;var t=fit(sc.steps[i].frame);if(tw)tw.t=t;else{cam.cx=t[0];cam.cy=t[1];cam.w=t[2]}apply()}).observe(stage);
  return{go:go,next:nx,prev:pv,get step(){return i},get count(){return sc.steps.length}};
}
function mount(fig){if(fig.dataset.mounted)return;fig.dataset.mounted='1';
  fetch(fig.dataset.src).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(sc){fig.__stage=build(fig,sc)})
  .catch(function(){fig.innerHTML='<p class="vizload">No se pudo cargar esta guía visual.</p>'})}
/* Clase: varias escenas encadenadas como capítulos, a pantalla completa.
   def = {title, scenes:[{src, short}], onClose} */
function classroom(host,def){
  host.className='nclass';host.innerHTML='<p class="nclass__load">Preparando la clase…</p>';
  var cur=0,apis=[],figs=[],btns=[];
  function show(k,atEnd){k=Math.max(0,Math.min(figs.length-1,k));cur=k;
    figs.forEach(function(f,j){f.classList.toggle('on',j===k)});btns.forEach(function(b,j){b.className=j===k?'cur':j<k?'done':''});
    apis[k].go(atEnd?apis[k].count-1:0,{instant:true})}
  function key(e){if(!host.isConnected){document.removeEventListener('keydown',key);return}
    if(e.key==='ArrowRight'||e.key===' '||e.key==='PageDown'){e.preventDefault();apis[cur]&&apis[cur].next()}
    else if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();apis[cur]&&apis[cur].prev()}
    else if(e.key==='Escape'&&def.onClose)def.onClose()}
  return Promise.all(def.scenes.map(function(x){return fetch(x.src).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()})})).then(function(list){
    host.innerHTML='';var bar=H('div','nclass__bar'),br=H('p','nclass__brand',def.title),ch=H('div','nclass__chaps'),cl=H('button','nclass__close','Cerrar');cl.type='button';
    bar.appendChild(br);bar.appendChild(ch);bar.appendChild(cl);host.appendChild(bar);cl.addEventListener('click',function(){def.onClose&&def.onClose()});
    list.forEach(function(sc,k){var b=H('button');b.type='button';b.innerHTML=(k+1)+'<span>'+(def.scenes[k].short||sc.title)+'</span>';b.title=sc.title;b.addEventListener('click',function(){show(k)});ch.appendChild(b);btns.push(b);
      var f=document.createElement('figure');f.setAttribute('data-scene',def.scenes[k].src);host.appendChild(f);figs.push(f);f.classList.add('on');
      apis.push(build(f,sc,{embedded:true,kicker:'Parte '+(k+1)+' de '+list.length,endLabel:k<list.length-1?'Siguiente parte':'Fin',
        onEnd:function(){if(k<list.length-1)show(k+1);else if(def.onClose)def.onClose()},onPrev:k>0?function(){show(k-1,true)}:null}));f.classList.remove('on')});
    document.addEventListener('keydown',key);show(0);
    host.__clase={show:show,go:function(n){apis[cur].go(n)},get cur(){return cur},get step(){return apis[cur].step}};
  }).catch(function(){host.innerHTML='<p class="nclass__load">No se pudo abrir la clase.</p>'})}
window.NeuroStage={build:build,mount:mount,classroom:classroom,mountAll:function(root){(root||document).querySelectorAll('figure.nstage[data-src]').forEach(mount)}};
})();
