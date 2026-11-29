const $=s=>document.querySelector(s);
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
let cfg,book,doc,pi=0,tok=0,zoomed=false;

async function init(){
  try{cfg=await (await fetch('books.json')).json()}
  catch(e){$('#intro').textContent='โหลด books.json ไม่ได้ (ต้องเปิดผ่านเว็บ ไม่ใช่ดับเบิลคลิกไฟล์)';return}
  const s=cfg.site;
  document.title=s.name;
  $('#logo').src=s.logo;$('#orgName').textContent=s.name;$('#orgSub').textContent=s.subtitle||'';
  $('#orgTag').textContent=s.tag||'';$('#heading').textContent=s.heading||'';
  $('#intro').textContent=s.intro||'';$('#footer').textContent=s.footer||'';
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
  if(!b){$('#reader').hidden=true;$('#home').hidden=false;book=null;return}
  book=b;$('#home').hidden=true;$('#reader').hidden=false;
  $('#rTitle').textContent=b.title;$('#rCode').textContent=b.code||'';
  $('#stage').textContent='กำลังเปิดเอกสาร…';
  try{doc=await pdfjsLib.getDocument(b.file).promise}catch(e){$('#stage').textContent='เปิดไฟล์ '+b.file+' ไม่ได้ ตรวจชื่อไฟล์ใน books.json';return}
  $('#ptot').textContent=doc.numPages;$('#pnum').max=doc.numPages;
  pi=Math.min(+(ls.get('p:'+b.id)||0),doc.numPages-1);draw();
}

async function draw(){
  const my=++tok,pg=await doc.getPage(pi+1);if(my!==tok)return;
  const avail=$('#stage').clientWidth-24,v0=pg.getViewport({scale:1});
  const w=zoomed?Math.min(avail*1.8,2200):Math.min(avail,900);
  const v=pg.getViewport({scale:w/v0.width*Math.max(devicePixelRatio||1,1.5)});
  const c=document.createElement('canvas');c.width=v.width;c.height=v.height;c.style.width=w+'px';c.style.height=(v.height*w/v.width)+'px';
  try{await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise}catch(e){return}
  if(my!==tok)return;
  $('#stage').replaceChildren(c);$('#stage').scrollTop=0;
  $('#pnum').value=pi+1;$('#pb').style.width=((pi+1)/doc.numPages*100)+'%';
  $('#prev').disabled=pi===0;$('#next').disabled=pi===doc.numPages-1;
  ls.set('p:'+book.id,pi);
}
const go=n=>{if(!doc)return;pi=Math.max(0,Math.min(doc.numPages-1,n));draw()};
$('#prev').onclick=()=>go(pi-1);$('#next').onclick=()=>go(pi+1);
$('#pnum').onchange=e=>go((+e.target.value||1)-1);
$('#back').onclick=()=>{location.hash=''};
$('#zoom').onclick=()=>{zoomed=!zoomed;$('#zoom').textContent=zoomed?'ย่อ':'ขยาย';draw()};
addEventListener('keydown',e=>{if(!book||e.target.tagName==='INPUT')return;
  if(e.key==='ArrowRight')go(pi+1);if(e.key==='ArrowLeft')go(pi-1);if(e.key==='Escape')$('#back').click()});
addEventListener('resize',()=>{if(book&&doc)draw()});
init();
