const $=s=>document.querySelector(s);
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
let cfg,book,doc,pf=null,els=[],done=[],cur=0;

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

function killBook(){if(pf){try{pf.destroy()}catch(e){}pf=null}}
async function route(){
  const b=cfg.books.find(x=>x.id===location.hash.slice(1));
  killBook();
  if(!b){$('#reader').hidden=true;$('#home').hidden=false;book=null;return}
  book=b;$('#home').hidden=true;$('#reader').hidden=false;
  $('#rTitle').textContent=b.title;$('#rCode').textContent=b.code||'';
  $('#stage').innerHTML='<div id="book"></div><div class="msg" id="msg">กำลังเปิดเอกสาร…</div>';
  try{doc=await pdfjsLib.getDocument(b.file).promise}
  catch(e){$('#msg').textContent='เปิดไฟล์ '+b.file+' ไม่ได้ ตรวจชื่อไฟล์ใน books.json';return}
  if(book!==b)return;
  const n=doc.numPages,p1=await doc.getPage(1),v=p1.getViewport({scale:1}),W=500,H=Math.round(W*v.height/v.width);
  els=[];done=[];
  for(let i=0;i<n;i++){const d=document.createElement('div');d.className='pg';if(i===0||i===n-1)d.dataset.density='hard';els.push(d)}
  const start=Math.min(+(ls.get('p:'+b.id)||0),n-1);
  pf=new St.PageFlip($('#book'),{width:W,height:H,size:'stretch',minWidth:240,maxWidth:800,minHeight:320,maxHeight:1200,
    showCover:true,usePortrait:true,maxShadowOpacity:.45,flippingTime:700,mobileScrollSupport:false,startPage:start});
  pf.loadFromHTML(els);
  pf.on('flip',e=>upd(e.data));
  $('#msg').remove();$('#pnum').max=n;upd(start);
}
async function paint(i){
  if(i<0||i>=els.length||done[i])return;done[i]=true;
  const pg=await doc.getPage(i+1),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:1000/v0.width});
  const c=document.createElement('canvas');c.width=v.width;c.height=v.height;
  try{await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;els[i].appendChild(c)}catch(e){done[i]=false}
}
function upd(i){
  cur=i;const n=els.length;
  for(let k=i-3;k<=i+4;k++)paint(k);
  let lab;
  if(i===0)lab='หน้า 1 (ปก)';
  else if(pf&&pf.getOrientation()==='portrait')lab='หน้า '+(i+1);
  else{const l=i%2?i:i-1;lab=l+1>=n?'หน้า '+n:'หน้า '+(l+1)+'-'+Math.min(l+2,n)}
  $('#plab').textContent=lab+' / '+n;$('#pnum').value=i+1;
  $('#pb').style.width=Math.min(100,(i+2)/n*100)+'%';
  ls.set('p:'+book.id,i);
}
$('#prev').onclick=()=>pf&&pf.flipPrev();
$('#next').onclick=()=>pf&&pf.flipNext();
$('#pnum').onchange=e=>{if(!pf)return;const i=Math.max(0,Math.min(els.length-1,(+e.target.value||1)-1));pf.turnToPage(i);upd(i)};
$('#back').onclick=()=>{location.hash=''};
addEventListener('keydown',e=>{if(!book||!pf||e.target.tagName==='INPUT')return;
  if(e.key==='ArrowRight')pf.flipNext();if(e.key==='ArrowLeft')pf.flipPrev();if(e.key==='Escape')$('#back').click()});
init();
