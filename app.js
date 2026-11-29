const $=s=>document.querySelector(s);
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
let cfg,book,doc,n=0,ratio=1.4,mode='',L=0,s=0,p=0,pw=0,leaves=[],slots=[],cache=[],bk=null,one=null,zt,rt,zi=0,gen=0;
const ZS=[1,1.5,2,3];

async function init(){
  try{cfg=await (await fetch('books.json')).json()}
  catch(e){$('#intro').textContent='Could not load books.json. Open the site through a web server, not by double-clicking the file.';return}
  const t=cfg.site;
  document.title=t.name;
  $('#logo').src=t.logo;$('#orgName').textContent=t.name;$('#orgSub').textContent=t.subtitle||'';
  $('#orgTag').textContent=t.tag||'';$('#heading').textContent=t.heading||'';
  $('#intro').textContent=t.intro||'';$('#footer').textContent=t.footer||'';
  buildCatalog();addEventListener('hashchange',route);route();
}

function buildCatalog(){
  const g=$('#catalog');g.innerHTML='';
  cfg.books.forEach(b=>{
    const a=document.createElement('a');a.className='card';a.href='#'+b.id;
    a.innerHTML=`<div class="cv"><span class="stamp">${b.level||''}</span></div>
      <h2>${b.title}</h2><div class="meta">${b.code||''}${b.year?' · '+b.year:''}</div>${b.summary?'<p>'+b.summary+'</p>':''}`;
    g.appendChild(a);
    const cv=a.querySelector('.cv');
    if(b.cover){const i=new Image();i.alt='';i.src=b.cover;cv.prepend(i)}
    else pdfjsLib.getDocument(b.file).promise.then(d=>d.getPage(1)).then(async pg=>{
      const v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:360/v0.width});
      const c=document.createElement('canvas');c.width=v.width;c.height=v.height;
      await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;cv.prepend(c)}).catch(()=>{});
  });
}

async function route(){
  const b=cfg.books.find(x=>x.id===location.hash.slice(1));
  clearTimeout(zt);
  if(!b){$('#reader').hidden=true;$('#home').hidden=false;book=null;setFocus(false);return}
  book=b;zi=0;gen++;$('#zlab').textContent='100%';$('#home').hidden=true;$('#reader').hidden=false;
  $('#rTitle').textContent=b.title;$('#rCode').textContent=b.code||'';
  $('#stage').innerHTML='<div class="msg">Opening document…</div>';cache=[];
  try{doc=await pdfjsLib.getDocument(b.file).promise}
  catch(e){$('#stage').innerHTML='<div class="msg">Could not open '+b.file+'. Check the file name in books.json.</div>';return}
  if(book!==b)return;
  n=doc.numPages;const v=(await doc.getPage(1)).getViewport({scale:1});ratio=v.height/v.width;
  $('#pnum').max=n;
  build(+(ls.get('q:'+b.id)||0));
}

function build(idx){
  const st=$('#stage');st.replaceChildren();
  const sw=st.clientWidth,sh=st.clientHeight;
  mode=sw>=760?'two':'one';
  const z=ZS[zi],sizer=document.createElement('div');sizer.id='sizer';st.appendChild(sizer);
  if(mode==='two'){
    L=Math.ceil(n/2);
    pw=Math.floor(Math.min((sw-40)/2,(sh-40)/ratio)*z);const ph=Math.floor(pw*ratio);fit(sizer,sw,sh,pw*2+40,ph+40);
    bk=document.createElement('div');bk.id='book';
    bk.style.cssText=`width:${pw*2}px;height:${ph}px;margin:${-ph/2}px 0 0 ${-pw}px`;
    leaves=[];slots=[];
    for(let k=0;k<L;k++){
      const lf=document.createElement('div');lf.className='leaf';
      lf.style.cssText=`left:${pw}px;width:${pw}px;height:${ph}px`;
      [2*k,2*k+1].forEach((i,j)=>{const f=document.createElement('div');f.className='face '+(j?'back':'front');lf.appendChild(f);slots[i]=f;
        if(cache[i]&&cache[i]!==1)f.appendChild(cache[i])});
      bk.appendChild(lf);leaves.push(lf);
    }
    sizer.appendChild(bk);
    setS(idx<=0?0:Math.min(L,Math.ceil(idx/2)),true);
  }else{
    pw=Math.floor(Math.min(sw-24,(sh-24)/ratio)*z);const ph=Math.floor(pw*ratio);fit(sizer,sw,sh,pw+24,ph+24);
    one=document.createElement('div');one.id='one';
    one.style.cssText=`width:${pw}px;height:${ph}px;margin:${-ph/2}px 0 0 ${-pw/2}px`;
    sizer.appendChild(one);setP(idx);
  }
  st.classList.toggle('zoomed',z>1);
  st.scrollLeft=(st.scrollWidth-st.clientWidth)/2;st.scrollTop=(st.scrollHeight-st.clientHeight)/2;
}

function setS(ns,instant){
  const prev=instant?ns:s;s=Math.max(0,Math.min(L,ns));
  bk.classList.toggle('instant',!!instant);
  const z=k=>k<s?k:L-k;
  leaves.forEach((lf,k)=>{
    lf.style.transform=`rotateY(${k<s?-180:0}deg)`;
    lf.style.zIndex=(!instant&&((k<s)!==(k<prev)))?500:z(k);
  });
  clearTimeout(zt);zt=setTimeout(()=>leaves.forEach((lf,k)=>lf.style.zIndex=z(k)),instant?0:950);
  bk.style.transform=`translateX(${s===0?-pw/2:s===L?pw/2:0}px)`;
  for(let i=2*s-3;i<=2*s+4;i++)paint(i);
  const last=n%2===0&&s===L;
  const lab=s===0?'Cover':last?'Back cover':(2*s+1>n?`Page ${2*s}`:`Pages ${2*s}–${2*s+1}`);
  ui(lab+' of '+n,s/L,s?Math.min(n-1,2*s-1):0);
}

function setP(i){
  p=Math.max(0,Math.min(n-1,i));
  one.classList.remove('in');one.replaceChildren();void one.offsetWidth;one.classList.add('in');
  if(cache[p]&&cache[p]!==1)one.appendChild(cache[p]);else paint(p);
  paint(p+1);paint(p-1);
  ui(`Page ${p+1} of ${n}`,(p+1)/n,p);
}

function ui(label,frac,idx){
  $('#plab').textContent=label;$('#pnum').value=idx+1;
  $('#pb').style.width=Math.round(frac*100)+'%';ls.set('q:'+book.id,idx);
}

async function paint(i){
  if(i<0||i>=n||cache[i])return;cache[i]=1;const g=gen;
  const pg=await doc.getPage(i+1),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:Math.min(2600,Math.max(1000,Math.round(pw*(devicePixelRatio||1))))/v0.width});
  const c=document.createElement('canvas');c.width=v.width;c.height=v.height;
  try{await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise}catch(e){cache[i]=0;return}
  if(g!==gen)return;
  cache[i]=c;
  if(mode==='two'&&slots[i])slots[i].appendChild(c);
  else if(mode==='one'&&i===p&&one)one.appendChild(c);
}

const next=()=>{if(!book||!doc)return;mode==='two'?setS(s+1):setP(p+1)};
const prev=()=>{if(!book||!doc)return;mode==='two'?setS(s-1):setP(p-1)};
$('#next').onclick=next;$('#prev').onclick=prev;
$('#pnum').onchange=e=>{if(!doc)return;const i=Math.max(0,Math.min(n-1,(+e.target.value||1)-1));
  if(mode==='two'){const t=i===0?0:Math.ceil(i/2);setS(t,Math.abs(t-s)>1)}else setP(i)};
$('#back').onclick=()=>{location.hash=''};
let x0=null;
$('#stage').addEventListener('pointerdown',e=>{x0=e.clientX});
$('#stage').addEventListener('pointerup',e=>{
  if(x0===null)return;const d=e.clientX-x0;x0=null;if(zi>0)return;
  if(Math.abs(d)>45){d<0?next():prev();return}
  const r=$('#stage').getBoundingClientRect();(e.clientX>r.left+r.width/2?next:prev)();
});
addEventListener('keydown',e=>{if(!book||e.target.tagName==='INPUT')return;
  if(e.key==='ArrowRight')next();if(e.key==='ArrowLeft')prev();if(e.key==='Escape')$('#reader').classList.contains('focus')?setFocus(false):$('#back').click();
  if(e.key==='+'||e.key==='=')setZoom(1);if(e.key==='-')setZoom(-1);
  if(e.key==='f')setFocus(!$('#reader').classList.contains('focus'))});
addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{
  if(book&&doc)build(curIdx())},250)});
const curIdx=()=>mode==='two'?(s?Math.min(n-1,2*s-1):0):p;
function fit(el,sw,sh,w,h){el.style.width=Math.max(sw,w)+'px';el.style.height=Math.max(sh,h)+'px'}
function setZoom(d){const t=Math.max(0,Math.min(ZS.length-1,zi+d));if(t===zi||!doc||!book)return;
  zi=t;gen++;cache=[];$('#zlab').textContent=Math.round(ZS[zi]*100)+'%';build(curIdx())}
function setFocus(on){const r=$('#reader');if(r.classList.contains('focus')===on)return;
  r.classList.toggle('focus',on);$('#full').textContent=on?'Exit full screen':'Full screen';
  const rq=r.requestFullscreen||r.webkitRequestFullscreen;
  if(on&&rq)try{const q=rq.call(r);q&&q.catch&&q.catch(()=>{})}catch(e){}
  if(!on&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  setTimeout(()=>{if(book&&doc)build(curIdx())},150)}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)setFocus(false)});
$('#zin').onclick=()=>setZoom(1);$('#zout').onclick=()=>setZoom(-1);
$('#full').onclick=()=>setFocus(!$('#reader').classList.contains('focus'));
init();
