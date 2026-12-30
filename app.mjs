import {year,archiveFile,draftKey,posterFile,posterPart,yearLink} from './edition.mjs?v=18'
import {ticketBook,posterOptions,ticketTexture,texturePicker,bindTexture,annualPapers} from './tickets.mjs?v=18'
import {createPicker} from './stitch.mjs?v=20'
import {recap,annualReview} from './recap.mjs?v=18'
import {summarize,formats,minutes,seal,unseal} from './model.mjs?v=18'
import {desktop,canEdit,latest,publish,openCloud,SyncError} from './sync.mjs?v=18'
const $=q=>document.querySelector(q)
const $$=q=>[...document.querySelectorAll(q)]
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icons={
 calendar:'M7 3v4m10-4v4M3 10h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 14h2m3 0h2m3 0h.1M7 17h2m3 0h2',
 stack:'M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5',
 single:'M3 3h18v7H3zM3 14h18v7H3z',
 double:'M3 3h7v18H3zM14 3h7v18h-7z',
 settings:'M10 2h4l.7 2.7 2.3 1.4 2.7-.7 2 3.5-2 2v2.4l2 2-2 3.5-2.7-.7-2.3 1.3L14 22h-4l-.7-2.6L7 18.1l-2.7.7-2-3.5 2-2v-2.4l-2-2 2-3.5 2.7.7 2.3-1.4zM15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 0 1 6.6 0',
 tune:'M3 7h4m4 0h10M3 17h10m4 0h4M9 5a2 2 0 1 1 0 4 2 2 0 0 1 0-4m6 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20',
 arrow:'M4 12h16m-7-7 7 7-7 7',
 shuffle:'M3 5h2c6 0 7 14 13 14h3m-4-4 4 4-4 4M3 19h2c2 0 3-1 5-4m4-7c2-3 3-3 5-3h2m-4-4 4 4-4 4',
 film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m10 0h4M3 15h4m10 0h4M7 12h10',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 list:'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12',
 bars:'M4 20V10h3v10zm7 0V4h3v16zm7 0V13h3v7z',
 find:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
 down:'m6 9 6 6 6-6',left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',
 close:'m6 6 12 12M6 18 18 6', plus:'M12 5v14M5 12h14',
 sort:'M4 6h10M4 11h7M4 16h4M17 5v15m-4-4 4 4 4-4',
 people:'M14 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM16 4a4 4 0 0 1 0 7M17 14q5 0 5 7',
 edit:'m15 5 4 4M4 16 17 3a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1z',
 bin:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
 repeat:'M3 11V9q0-4 4-4h13m-4-3 4 3-4 3m5 5v2q0 4-4 4H4m4 3-4-3 4-3',
 pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
 ticket:'M2 5h20v5a2 2 0 1 0 0 4v5H2v-5a2 2 0 1 0 0-4zM8 5v2m0 4v2m0 4v2',
 frame:'M4 3H2v4m18-4h2v4M4 21H2v-4m18 4h2v-4M6 7h12v10H6z',
 save:'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5'
}
const ico=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`
const mini=(act,icon,title,args='')=>`<button type="button" class="icon" data-do="${act}" title="${title}" aria-label="${title}" ${args}>${ico(icon)}</button>`
const box=$('#dialog')
const localName=draftKey
let original,view,db,changed=false,page='wall',mode='grid',slide=0,timer,undo,working=false
const ticketFace=()=>document.documentElement.dataset.ticketFace||'classic'
try{
 const face=localStorage.getItem('classic-ticket-typeface')
 if(['mincho','kaku'].includes(face))document.documentElement.dataset.ticketFace=face
}catch{}
let book=null,sealFilter='',filtersOpen=false
let query='',format='',venue='',month='',order='',kind=''
const langs=new URLSearchParams(location.search)
let ja=langs.get('lang')==='ja'
try{if(!langs.has('lang'))ja=localStorage.getItem('cinelog-lang')==='ja'}catch{}
const tr=(zh,jp)=>ja?jp:zh
const recapButton=()=>tr('保存年度回顾','年間まとめを保存')
const title=f=>ja?f.ja:(f.zh||f.ja)
const titleHTML=f=>'<strong>'+esc(title(f))+'</strong>'+(!ja&&f.zh?'<span lang="ja">'+esc(f.ja)+'</span>':'')
const terms={'其他制式':'その他','特别场':'特別上映','普通场':'通常上映','IMAX 激光 GT':'IMAX レーザー GT','IMAX 激光':'IMAX レーザー','中英字幕':'中国語・英語字幕','4K 修复':'4K リマスター'}
const term=t=>ja&&Object.hasOwn(terms,t)?terms[t]:t
const canonical=t=>Object.entries(terms).find(([,v])=>v===t)?.[0]||t
function yearLinks(){
 for(const link of $$('.editions a')){
  const target=link.dataset.year
  link.href=yearLink(target,page,ja)
  if(target===year)link.setAttribute('aria-current','page')
  else link.removeAttribute('aria-current')
 }
}
function language(){
 document.documentElement.lang=tr('zh-CN','ja')
 document.title=tr('映记 · '+year+' 观影手记','映記 · '+year+' 映画鑑賞記録')
 $('.editions').setAttribute('aria-label',tr('观影年份','鑑賞年'))
 yearLinks()
 $('#logo span').textContent=tr('映记','映記')
 $('#logo').setAttribute('aria-label',tr('映记首页','映記トップ'))
 $('nav').setAttribute('aria-label',tr('页面','メニュー'))
 $$('nav button').forEach((el,i)=>el.textContent=tr(['电影墙','年度回顾','观影票根'][i],['作品一覧','年間まとめ','鑑賞履歴'][i]))
 $('#hero h1').innerHTML=tr('银幕上的','映画と私の')+' <em>'+year+'<svg aria-hidden="true" viewBox="0 0 200 16"><path fill="currentColor" d="M1 15C30 4 145-6 197 6c4 2 2 3-2 3C133 3 72 6 1 15Z"/></svg></em>'
 $('footer span').textContent=tr('映记','映記')+'  /  CINELOG  '+year
 $('#top').textContent=tr('回到顶部 ↑','トップへ ↑')
 $('#language').innerHTML=ico('globe',17)+tr('日本語','中文')
 $('#language').lang=tr('ja','zh-CN')
}
$('#language').onclick=()=>{
 ja=!ja;try{localStorage.setItem('cinelog-lang',tr('zh','ja'))}catch{}
 const url=new URL(location.href)
 url.searchParams.set('lang',tr('zh','ja'));history.replaceState(null,'',url)
 query='';if(order==='name'&&ja)order='jname'
 $('#toast').hidden=true;language();if(view)render()
}
const film=id=>view.catalog.find(f=>f.id===id)
const byDate=(a,b)=>(b.date+b.start).localeCompare(a.date+a.start)
const picker=createPicker({$,$$,tr,ico,box,modal,language:()=>ja,getBook:()=>book})
const covers=year==='2025'?[null,'m2519','m2509','m2501','m2520','m2512']:[null,'m02','m06','m25','m07','m22']
const photo=i=>i===0?'img/tokyo.png':year==='2025'?'img/wide25'+i+'.jpg':i<3?'img/wide'+i+'.jpg':'img/cover'+(i-1)+'.webp'
const two=n=>String(n).padStart(2,'0')
function hero(){
 const s=view.summary
 $('#metrics').innerHTML=[[s.count,tr('场观影','回鑑賞')],[view.catalog.length,tr('部电影','作品')],[s.venues,tr('家影院','館')],page==='year'?[s.tickets,tr('张票','枚')]:[s.special,tr('场特殊放映','回特別上映')]].map(([num,t])=>`<div><b>${num}</b><span>${t}</span></div>`).join('')
 const f=film(covers[slide])
 const path=photo(slide)
 if(!$('#still').hasAttribute('src'))$('#still').src=path
 else if($('#still').getAttribute('src')!==path){
  const next=new Image()
  next.src=path;next.alt=''
  next.decode().then(()=>{
   if(path!==photo(slide))return
   const old=$('#still')
   old.removeAttribute('id');next.id='still'
   old.after(next)
   if(!reduce.matches)next.animate([{opacity:0},{opacity:1}],{duration:500,easing:'ease-out'}).finished.then(()=>old.remove())
   else old.remove()
   $('#hero').dataset.slide=slide
   $('.frame').classList.toggle('cinematic',!!slide)
  }).catch(()=>{})
 }
 $('#sky').hidden=!!slide
 $('#sky').setAttribute('aria-label',tr('点亮夜空，放一束烟花','夜空に花火を打ち上げる'))
 $('#caption').innerHTML=f?`<button data-film="${f.id}">${ico('frame',16)}${esc(title(f))}</button>`:''
 $('#orbit').innerHTML=mini('prev','left',tr('上一张封面','前のカバー'))+`<span class="slideNo">${two(slide+1)}</span><span class="rail">`+covers.map((x,i)=>`<button data-slide="${i}" aria-label="${tr('封面 ','カバー ')+two(i+1)}" aria-pressed="${i===slide}"><i></i></button>`).join('')+`</span><span class="slideNo end">${two(covers.length)}</span>`+mini('next','right',tr('下一张封面','次のカバー'))
 if(page==='year'){
  $('#gifts').innerHTML=`<button data-do="save-recap" class="admit">${ico('save',20)}${recapButton()}<i></i>${ico('arrow',17)}</button><button data-do="souvenir" class="lucky">${ico('ticket',18)}${tr('纪念海报','記念ポスター')}</button>`
  return
 }
 $('#gifts').innerHTML=`<button data-do="souvenir" class="admit">${ico('ticket',20)}${tr('年度纪念海报','記念ポスター')}<i></i>${ico('arrow',17)}</button><button data-do="random" class="lucky">${ico('shuffle',18)}${tr('随机回看','おまかせで一作')}</button>`
}
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let carousel=[],rollIndex=0
function step(n){
 if(!carousel.length)return
 rollIndex=(rollIndex+n+carousel.length)%carousel.length
 details(carousel[rollIndex])
}
function shuffle(){
 if(!view.catalog.length){toast(tr('片单还是空的','作品がありません'));return}
 const last=box.open?carousel[rollIndex]:''
 carousel=view.catalog.map(f=>f.id)
 for(let i=carousel.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[carousel[i],carousel[j]]=[carousel[j],carousel[i]]
 }
 if(carousel.length>1&&carousel[0]===last)carousel.reverse()
 rollIndex=0
 details(carousel[0])
}
function souvenir(annual=false){
 if(!view.catalog.length){toast(tr('片单还是空的','作品がありません'));return}
 const name=annual?tr('年度回顾','年間まとめ'):tr('年度纪念海报','年間記念ポスター')
 const catalog=[...new Set([...db.shows].sort(byDate).reverse().map(s=>s.film))].map(film)
 const review=annual?annualReview(db.shows):null
 const printView={catalog,summary:view.summary,review}
 const description=annual?tr('收录观影时长、常去影院、重看片单与观影日历。','鑑賞時間、映画館別の記録、再鑑賞作品、鑑賞カレンダーを1枚に。'):
  tr('按初次观看的顺序，收录 '+catalog.length+' 部电影。','初めて観た順に全'+catalog.length+'作品を収録。')
 const sizes=[[2904,3468],[2800,5483],[3000,3000,'1:1'],[2800,3500,'4:5'],[3000,4000,tr('3:4 竖版','3:4 縦')],[2800,4200,'2:3'],[2160,3840,'9:16']]
 const busy=`<span class="printing">${ico('film',26)}${tr('正在冲印…','作成中…')}</span>`
 modal(`<div class="giftContent">
  <div id="printPreview" aria-busy="true">${busy}</div>
  <section>
   <div class="overline">${year} &nbsp; / &nbsp; FILM ARCHIVE</div>
   <h2 id="modalTitle">${name}</h2>
   <p>${description}</p>
   <div class="printOptions">
    <label>${tr('画幅与尺寸','画像サイズ')}<select id="printSize">
     ${sizes.map(([w,h,r])=>`<option value="${w}x${h}">${w} × ${h}${r?' ('+r+')':''}</option>`).join('')}
     <option value="custom">${tr('自定义尺寸','カスタム')}</option>
    </select></label>
    <div id="printCustom" hidden>
     ${[tr('宽度','幅'),tr('高度','高さ')].map((label,i)=>`<label>${label} (px)<input type="number" min="600" max="8192" inputmode="numeric" value="${i?3468:2904}"></label>`).join('')}
    </div>
    ${texturePicker(tr,true)}
    <div class="printTones" role="group" aria-label="${tr('海报背景','背景色')}">
     <label><input type="radio" name="printTone" value="light" checked><span>${tr('暖白','アイボリー')}</span></label>
     <label><input type="radio" name="printTone" value="dark"><span>${tr('墨黑','墨黒')}</span></label>
    </div>
    <label class="printOnly" ${annual?'hidden':''}><input id="printPure" type="checkbox">${tr('纯海报墙','ポスターのみ')}</label>
   </div>
   <div id="printTools" aria-live="polite"></div>
  </section>
 </div>`,'gift')
 const preview=$('#printPreview'),tools=$('#printTools'),size=$('#printSize')
 const custom=$('#printCustom'),dims=$$('#printCustom input')
 const cache=new Map()
 let url,timer,version=0,pending=Promise.resolve()
 const active=id=>version===id&&preview.isConnected&&box.open
 function clear(){
  version++
  clearTimeout(timer)
  if(url)URL.revokeObjectURL(url)
  url=null
 }
 box.addEventListener('close',()=>{clear();cache.clear()},{once:true})
 function show(id){
  if(!active(id))return
  preview.innerHTML=`<button type="button" aria-label="${tr('放大预览','拡大表示')}"><img alt="${name}" src="${url}"></button>`
  preview.firstChild.onclick=()=>{
   const zoom=preview.classList.toggle('zoom')
   box.classList.toggle('zoomed',zoom)
   preview.firstChild.setAttribute('aria-label',zoom?tr('缩小预览','縮小表示'):tr('放大预览','拡大表示'))
   preview.scrollTop=0
  }
 }
 async function generate(id){
  if(!active(id))return
  try{
   const [{validSize,renderSouvenir},{timeStamp}]=await Promise.all([import('./souvenir.mjs?v=18'),import('./ticket-pack.mjs?v=18')])
   if(!active(id))return
   const [width,height]=dims.map(d=>d.valueAsNumber)
   if(!validSize(width,height)){
    preview.textContent=tr('请输入有效尺寸','サイズを確認してください')
    tools.textContent=tr('宽高各 600–8192 像素，总计不超过 1600 万像素。','各辺600〜8192px、合計1600万画素以内。')
    return
   }
   const pure=$('#printPure').checked,dark=$('input[name="printTone"]:checked').value==='dark'
   const canvas=await renderSouvenir({view:printView,ja,width,height,pure,dark,texture:ticketTexture(),typeface:ticketFace(),cache})
   let blob
   try{
    if(!active(id))return
    blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
   }finally{canvas.width=canvas.height=0}
   if(!blob)throw Error('PNG')
   if(!active(id))return
   url=URL.createObjectURL(blob)
   show(id)
   const filename=()=>timeStamp()+'-'+width+'x'+height+'.png'
   tools.innerHTML=`<a href="${url}" download="${filename()}" class="primary">${ico('save')}${annual?tr('保存回顾图','画像を保存'):tr('保存高清海报','ポスターを保存')}</a><small>PNG &nbsp;·&nbsp; ${width} × ${height} px</small>`
   tools.firstChild.onclick=e=>{e.currentTarget.download=filename()}
  }catch{
   if(!active(id))return
   preview.textContent=tr('生成失败，请重试或选择较小的尺寸','作成に失敗しました。小さいサイズでお試しください')
   tools.innerHTML=`<button class="primary">${tr('重试','再試行')}</button>`
   tools.firstChild.onclick=()=>{cache.clear();refresh()}
  }finally{
   if(active(id))preview.setAttribute('aria-busy','false')
  }
 }
 function refresh(){
  clear()
  const id=version
  const paper=box.querySelector('.ticket-paper'),tone=annualPapers[ticketTexture()].name
  paper.hidden=$('#printPure').checked
  paper.querySelector('small').textContent=tone?tr(...tone):''
  custom.hidden=size.value!=='custom'
  if(custom.hidden)size.value.split('x').forEach((v,i)=>{dims[i].value=v})
  preview.setAttribute('aria-busy','true')
  preview.innerHTML=busy
  tools.textContent=''
  // Serialize full-resolution renders to limit memory on phones.
  timer=setTimeout(()=>{pending=pending.then(()=>generate(id))},custom.hidden?0:300)
 }
 bindTexture(box,refresh)
 $('.printOptions').oninput=refresh
 refresh()
}
let pointerStart
$('#hero').onpointerdown=e=>{
 pointerStart=e.target.closest('#gifts,.slider')?null:[e.clientX,e.clientY]
}
$('#hero').onpointercancel=()=>{pointerStart=null}
$('#hero').onpointerup=e=>{
 if(!pointerStart)return
 const dx=e.clientX-pointerStart[0]
 if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(e.clientY-pointerStart[1])){
  slide=(slide+(dx<0?1:-1)+covers.length)%covers.length
  hero()
 }
 pointerStart=null
}
$('#sky').onclick=e=>{
 if(slide)return
 const rect=$('#hero').getBoundingClientRect()
 bloom(e.detail?e.clientX-rect.x:rect.width*.62,e.detail?e.clientY-rect.y:rect.height*.39)
}
function bloom(x,y){
 const canvas=$('#sparks')
 const {width:w,height:h}=canvas.getBoundingClientRect()
 if(!w||!h)return
 const scale=Math.min(2,devicePixelRatio)
 if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
 }
 const tone=['#ffd385','#9deaff','#ff938d','#ffe2ad'][Math.floor(Math.random()*4)]
 const size=Math.min(h*.35,w*.18)
 const now=performance.now()
 for(let i=0;i<106;i++){
  const a=(i+.5*Math.random())*2.4,r=size*(.25+.76*Math.random())
  flecks.push({x,y,dx:r*Math.cos(a),dy:r*Math.sin(a),tone:i%4?tone:'#fff6d2',when:now,life:1150+690*Math.random()})
 }
 flecks=flecks.slice(-520)
 if(!animation)animation=requestAnimationFrame(animateSky)
}
let flecks=[],animation=0
function animateSky(now){
 const c=$('#sparks'),g=c.getContext('2d'),scale=Math.min(2,devicePixelRatio)
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height)
 g.scale(scale,scale);g.globalCompositeOperation='lighter'
 flecks=slide?[]:flecks.filter(p=>now-p.when<p.life)
 for(const p of flecks){
  const t=Math.max(0,(now-p.when)/p.life),u=reduce.matches?.68:t
  const pos=v=>[p.x+p.dx*(1-Math.exp(-4*v)),p.y+p.dy*(1-Math.exp(-4*v))+v*v*67]
  const [x,y]=pos(u)
  g.strokeStyle=g.fillStyle=p.tone
  g.globalAlpha=Math.pow(1-t,1.6)
  g.lineWidth=1.25;g.beginPath();g.moveTo(...pos(Math.max(0,u-.042)));g.lineTo(x,y);g.stroke()
  g.fillRect(x-1,y-1,2,2)
 }
 animation=flecks.length?requestAnimationFrame(animateSky):0
}
function toast(msg,withUndo=false){
 clearTimeout(timer)
 $('#toast').hidden=false
 $('#toast').innerHTML=esc(msg)+(withUndo?`<button data-do="undo">${tr('撤销','元に戻す')}</button>`:'')
 timer=setTimeout(()=>$('#toast').hidden=true,withUndo?8500:3200)
}
function modal(html,cl=''){
 box.className=cl
 box.innerHTML=mini('close','close',tr('关闭','閉じる'))+html
 if(!box.open) box.showModal()
 box.scrollTop=0
}
const safePoster=s=>(posterFile(s)||/^https:\/\//.test(s))?s:'mark.svg'
function poster(f,extra=''){
 const src=posterOptions(f.id).some(p=>p.source!=='main'&&p.source===f.poster)?f.poster:safePoster(f.poster)
 const backup=f.basePoster?`data-backup="${esc(safePoster(f.basePoster))}"`:''
 return `<img src="${esc(src)}" alt="${esc(f.ja)} ${tr('日本版海报','日本版ポスター')}" referrerpolicy="no-referrer" ${backup} ${extra}>`
}
document.addEventListener('error',e=>{
 if(e.target.tagName==='IMG'&&!e.target.src.endsWith('mark.svg')){
  if(e.target.dataset.backup){
   e.target.src=e.target.dataset.backup
   delete e.target.dataset.backup
   return
  }
  e.target.src='./mark.svg'
  e.target.classList.add('failed')
 }
},true)
function badges(terms){
 return terms.map(t=>`<span class="tag ${/^IMAX/.test(t)?'blue':/4D/.test(t)?'gold':/Dolby/.test(t)?'violet':/ScreenX/.test(t)?'aqua':''}">${esc(term(t))}</span>`).join('')
}
const opts=(options,selected)=>options.map(e=>{
 const [v,l]=Array.isArray(e)?e:[e,e]
 return `<option value="${esc(v)}" ${v===selected?'selected':''}>${esc(term(l))}</option>`
}).join('')
function choice(name,label,list,val,icon=''){
 return `<label class="select">${icon?ico(icon,16):''}<select id="${name}" aria-label="${label}">${opts(list,val)}</select>${ico('down',14)}</label>`
}
function render(){
 yearLinks()
 const diary=page==='diary'
 if(!diary)picker.leave()
 book=db?ticketBook(db.shows,{ticketFace,editor:connected(),ja,tr,film,title,titleHTML,poster,ico,mini,term,esc}):null
 document.body.classList.toggle('collection',diary)
 $('#hero').hidden=diary
 $('#lobby').hidden=!diary
 $('#lobby').innerHTML=diary?book.lobby(view.summary):''
 $('#selection').hidden=true
 $('#selection').innerHTML=''
 if(!diary)hero()
 $$('nav button').forEach(b=>{
  if(b.dataset.page===page)b.setAttribute('aria-current','page')
  else b.removeAttribute('aria-current')

 })
 $('#access').innerHTML=ico('settings',17)+(connected()?tr('同步设置','同期設定'):tr('管理','管理'))
 $('#access').setAttribute('aria-label',$('#access').textContent)
 $('#access').classList.toggle('active',connected())
 banner()
 if(page==='year'){
  $('#toolbar').innerHTML=`<h2>${tr('年度回顾','一年を振り返る')}</h2>
   <button class="primary recap-save" data-do="save-recap">${ico('save',17)}${tr('保存为图片','画像を保存')}</button>`
  $('#filters').innerHTML=''
  stats()
  return
 }
 const orders=diary?[['',tr('最新在前','新しい順')],['old',tr('最早在前','古い順')]]:[['',tr('默认排序','標準順')],['most',tr('观看次数','鑑賞回数順')],...(ja?[]:[['name','中文片名']]),['jname',tr('日文片名','作品名順')]]
 if(diary)collectionControls(orders)
 else{
  $('#filters').innerHTML=''
 $('#toolbar').innerHTML=`<h2>${tr('年度片单','作品一覧')} <small id="count"></small></h2>
 <div class="controls"><label class="search">${ico('find',17)}<input id="query" type="search" value="${esc(query)}" placeholder="${tr('搜索中文或日文片名','作品名で検索')}" aria-label="${tr('搜索','検索')}"></label>
 ${choice('format',tr('放映制式','上映形式'),[['',tr('全部制式','全形式')],'IMAX','4DX','ScreenX','Dolby','4K','特别场','其他制式',['regular','普通场']],format)}
 ${choice('order',tr('排序方式','並び順'),orders,order,'sort')}
 <div class="switch">${mini('grid','grid',tr('海报视图','ポスター表示'),'aria-pressed="'+(mode==='grid')+'"')}${mini('list','list',tr('列表视图','リスト表示'),'aria-pressed="'+(mode==='list')+'"')}</div></div>`
 }
 $('#query').oninput=e=>{query=e.target.value;results()}
 for(const [name,set] of Object.entries({format:v=>format=v,order:v=>order=v,venue:v=>venue=v,month:v=>month=v,kind:v=>kind=v})){
  const el=$('#'+name)
  if(el)el.onchange=()=>{set(el.value);results()}
 }
 results()
}
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu,'')
function matches(f,s){
 const tags=s?formats(s.tags):f.formats
 return (!format||(format==='regular'?!tags.length:tags.includes(format)))&&
 normalize([title(f),f.ja,...tags.map(term),...(s?[s.venue,...s.seats,...s.tags.map(term),s.ticket,s.date]:[])].join(' ')).includes(normalize(query))
}
function results(){
 const journal=page==='diary'
 let rows
 if(journal){
  rows=db.shows.filter(s=>book.applies(s,sealFilter)&&matches(film(s.film),s)&&(!venue||s.venue===venue)&&(!month||+s.date.slice(5,7)===+month)&&(!kind||(kind==='multi'?s.seats.length>1:s.seats.length===1))).sort(byDate)
  if(order==='old')rows.reverse()
 }else{
  rows=view.catalog.filter(f=>matches(f))
  if(order==='most')rows.sort((a,b)=>b.count-a.count)
  if(order==='name')rows.sort((a,b)=>a.zh.localeCompare(b.zh,'zh-CN'))
  if(order==='jname')rows.sort((a,b)=>a.ja.localeCompare(b.ja,'ja'))
 }
 if(journal)filterDescription(rows.length)
 else $('#count').textContent=rows.length
 $('#results').innerHTML=!rows.length?`<div class="empty">${ico('find',30)}<h3>${tr(journal?'没有符合条件的场次':'没有符合条件的电影','該当する記録がありません')}</h3><button class="secondary" data-do="reset">${tr('清除筛选','絞り込みを解除')}</button></div>`:journal?book.gallery(rows,sealFilter):`<div class="films ${mode}">${rows.map(card).join('')}</div>`
 if(journal)picker.setRows(rows)
}
function card(f,i){
 const tags=f.formats.filter(t=>!['其他制式','特别场'].includes(t))
 const label=tags.length? ['IMAX','4DX','ScreenX','Dolby','4K'].find(t=>tags.includes(t)):null
 return `<button class="card" data-film="${f.id}"><span class="poster">${poster(f,i>11?'loading="lazy"':'')}
 ${posterPart(f.poster)?`<span class="poster-part">PART ${posterPart(f.poster)}</span>`:''}
 <span class="inspect">${ico('arrow',19)}</span>
 ${label?`<span class="stamp">${badges([label])}</span>`:''}
 ${f.count>1?`<span class="repeat">${ico('repeat',13)}${f.count}${tr(' 刷','回')}</span>`:''}</span>
 <span class="info">${titleHTML(f)}</span>
 <span class="details">${badges(f.formats)}<b>${f.count}${tr(' 场','回')}</b>${ico('right')}</span></button>`
}
function collectionControls(orders){
 const choices=choice('format',tr('放映制式','上映形式'),[['',tr('全部制式','全形式')],'IMAX','4DX','ScreenX','Dolby','4K','特别场','其他制式',['regular','普通场']],format)
  +choice('venue',tr('影院','映画館'),[['',tr('全部影院','全映画館')],...new Set(db.shows.map(s=>s.venue))],venue)
  +choice('month',tr('月份','月'),[['',tr('全部月份','すべての月')],...Array.from({length:12},(_,i)=>[''+(i+1),(i+1)+'月'])],month)
  +choice('kind',tr('观影人数','人数'),[['',tr('全部人数','人数指定なし')],['multi',tr('多人同行','複数人')],['solo',tr('单人观影','ひとり')]],kind)
  +choice('order',tr('排序方式','並び順'),orders,order,'sort')
 $('#toolbar').innerHTML=`<div class="collection-controls">
  <label class="search">${ico('find',17)}<input id="query" type="search" value="${esc(query)}" placeholder="${tr('搜索片名、影院或座位','作品名・映画館・座席で検索')}" aria-label="${tr('搜索','検索')}"></label>
  <button data-do="toggle-filters" aria-controls="filters" aria-expanded="${filtersOpen}">${ico('tune',16)}${tr('筛选','絞り込み')}</button>
  <div class="ticket-tools">
   <button class="secondary" data-do="pack" aria-label="${tr('整套纪念票','全ての記念券を一括保存')}" title="${tr('下载全年所有场次的纪念票','全上映回のチケットを保存')}">${ico('save',17)}<span>${tr('整套纪念票','一括保存')}</span></button>
   <button class="primary" data-do="begin-picks" aria-pressed="false">${ico('stack',17)}${tr('拼接票根','チケット連結')}</button>
   ${connected()?`<button class="secondary" data-do="add" aria-label="${tr('新增场次','記録を追加')}">${ico('plus',17)}<span>${tr('新增场次','記録を追加')}</span></button>`:''}
  </div></div>`
 $('#filters').innerHTML=choices
 $('#filters').classList.toggle('exposed',filtersOpen)
}
function filterDescription(n){
 const chip=(key,value)=>`<button data-dismiss="${key}">${esc(value)}${ico('close',13)}</button>`
 const parts=[]
 if(sealFilter)parts.push(chip('stamp',book.find(sealFilter).name))
 for(const name of ['format','venue','month','kind']){
  const el=$('#'+name)
  if(el.value)parts.push(chip(name,el.selectedOptions[0].textContent))
 }
 const el=$('#selection')
 el.hidden=!parts.length&&!query
 el.innerHTML=parts.join('')+`<span role="status">${tr('找到 '+n+' 场',n+'回の記録')}</span><button data-do="reset">${tr('清除筛选','リセット')}</button>`
}
function keepsake(id){
 const entry=book.entry(id)
 if(!entry)return
 const {show,film:f}=entry
 modal(`<div class="print-panel">
  <div class="overline">${year} &nbsp; / &nbsp; № ${esc(entry.serial)}</div>
  <h2 id="modalTitle">${esc(title(f))}</h2>
  <div class="exposure" aria-busy="true"></div>
  ${texturePicker(tr)}
  <div class="print-bottom">
   <div class="ticket-type" role="group" aria-label="${tr('日文片名字体','作品名の書体')}">
    <span>${tr('日文片名','書体')}</span>
    <button type="button" data-face="classic">${tr('经典','クラシック')}</button>
    <button type="button" data-face="kaku">${tr('角黑体','角ゴシック')}</button>
    <button type="button" data-face="mincho">${tr('明朝体','明朝体')}</button>
   </div>
   <div class="receive"></div>
  </div>
  <p class="print-message" role="status"></p>
 </div>`,'collectible')
 const target=box.querySelector('.exposure'),receive=box.querySelector('.receive')
 const message=box.querySelector('.print-message')
 const controls=box.querySelectorAll('.ticket-type button')
 let src,revision=0
 function release(){
  if(src)URL.revokeObjectURL(src)
  src=null
 }
 box.addEventListener('close',release,{once:true})
 async function expose(){
  const generation=++revision
  const current=()=>generation===revision&&box.open&&target.isConnected
  for(const b of controls)b.setAttribute('aria-pressed',String(b.dataset.face===ticketFace()))
  receive.replaceChildren()
  message.textContent=''
  target.setAttribute('aria-busy','true')
  if(!src)target.innerHTML=`<span role="status">${ico('ticket',28)}${tr('正在印制…','印刷中…')}</span>`
  let canvas
  try{
   const [{renderMemento},{timeStamp}]=await Promise.all([import('./memento.mjs?v=18'),import('./ticket-pack.mjs?v=18')])
   if(!current())return
   canvas=await renderMemento({...entry,ja,typeface:ticketFace(),texture:ticketTexture()})
   if(!current())return
   const blob=await new Promise(done=>canvas.toBlob(done,'image/png'))
   if(!blob)throw Error('PNG')
   if(!current())return
   release()
   src=URL.createObjectURL(blob)
   target.innerHTML=`<img alt="${esc(title(f))} · ${esc(show.date)} ${esc(show.start)} · ${esc(show.venue)} · ${esc(show.screen)} · ${esc(show.seats.join(' / '))}" src="${src}">`
   if(generation!==1)target.firstChild.style.animation='none'
   receive.innerHTML=`<a class="primary" href="${src}" download="${timeStamp()}.png">${ico('save',17)}${tr('保存纪念票','チケットを保存')}</a><small>PNG · ${canvas.width} × ${canvas.height}</small>`
   receive.firstChild.onclick=e=>{e.currentTarget.download=timeStamp()+'.png'}
   if(canvas.dataset.posterFallback==='true')message.textContent=tr('海报未载入，已使用 CINELOG 图案。','ポスターの代わりに CINELOG ロゴを表示しています。')
   if(canvas.dataset.posterFallback==='main')message.textContent=tr('本场海报未载入，已使用主海报。','この回のポスターを読み込めないため、メイン画像を使用しました。')
  }catch{
   if(current()){
    release()
    target.innerHTML=`<button class="secondary">${tr('生成失败，重新印制','作成できませんでした。再試行')}</button>`
    target.firstChild.onclick=expose
   }
  }finally{
   if(current())target.setAttribute('aria-busy','false')
   if(canvas)canvas.width=canvas.height=0
  }
 }
 bindTexture(box,expose)
 for(const b of controls)b.onclick=()=>{
  if(b.dataset.face===ticketFace())return
  document.documentElement.dataset.ticketFace=b.dataset.face
  try{localStorage.setItem('classic-ticket-typeface',ticketFace())}catch{}
  expose()
 }
 expose()
}
function inspect(id,showId){
 carousel=$$('#results [data-film]').map(b=>b.dataset.film)
 carousel=[...new Set(carousel)]
 if(!carousel.includes(id)||carousel.length<2)carousel=view.catalog.map(f=>f.id)
 rollIndex=carousel.indexOf(id)
 details(id,showId)
}
function details(id,showId){
 const f=book?.entry(showId)?.film||film(id)
 if(!f)return
 const shows=db.shows.filter(s=>s.film===id).sort(byDate)
 modal(`<div class="filmModal"><aside><button data-do="zoom" aria-label="${tr('缩放海报','ポスターの拡大・縮小')}">${poster(f)}</button></aside><section><div class="overline">${year} &nbsp; / &nbsp; ${f.count}${tr(' 场','回')}</div>
 <h2 id="modalTitle">${esc(title(f))}${!ja&&f.provisional?'<small>暂译</small>':''}</h2>${ja||!f.zh?'':'<p lang="ja">'+esc(f.ja)+'</p>'}
 ${shows.length>1?`<button class="combine-visits" data-do="film-sheet" data-movie="${esc(id)}">${ico('stack',17)}${tr('拼接这 '+shows.length+' 场',shows.length+'回分を1枚にまとめる')}</button>`:''}
 ${shows.map(book.compact).join('')}
 <div class="browseFilm">${mini('back','left',tr('上一部','前の作品'))}<span>${two(rollIndex+1)} <i>/</i> ${two(carousel.length)}</span>${mini('forward','right',tr('下一部','次の作品'))}<button data-do="random">${ico('shuffle',16)}${tr('随机回看','ランダム')}</button></div>
 </section></div>`,'wide')
}
function stats(){
 $('#results').innerHTML=recap({view,review:annualReview(db.shows),ja,esc,poster,title})
}
function changePage(p,filter=''){
 const url=new URL(location.href)
 url.searchParams.delete('print')
 url.searchParams.delete('show')
 url.searchParams.delete('shows')
 url.searchParams.delete('printMonth')
 url.searchParams.delete('posters')
 if(p==='wall')url.searchParams.delete('tab')
 else url.searchParams.set('tab',p==='diary'?'tickets':'year')
 history.replaceState(null,'',url)
 page=p;filtersOpen=false;query=order=month=venue=kind=sealFilter='';format=filter;render()
}


function printCollection(){
 if(!view.catalog.length){toast(tr('片单还是空的','作品がありません'));return}
 const entries=book.entries()
 modal(`<div class="dialogbody bundle">
  <div class="overline">${year} &nbsp; / &nbsp; FILM ARCHIVE</div>
  <h2 id="modalTitle">${tr('全套电影纪念票','全上映回の記念チケット')}</h2>
  <p>${tr('每场一张，共 '+entries.length+' 张。票面包含观影日期、时间、影院、影厅和全部座位。','上映回ごとに1枚、合計'+entries.length+'枚。日時、映画館、スクリーンと全座席が印刷されます。')}</p>
  <div class="bundle-fan">${view.catalog.slice(0,3).map(f=>poster(f)).join('')}</div>
  ${texturePicker(tr)}
  <progress max="${entries.length}" value="0"></progress><p role="status"></p>
  <div class="batch-link"><button class="secondary" data-do="close">${tr('取消','キャンセル')}</button></div>
 </div>`,'bundle-box')
 const pane=$('.bundle')
 const target=pane.querySelector('.batch-link')
 const cancel=target.innerHTML
 let controller,src
 function release(){
  controller?.abort()
  if(src)URL.revokeObjectURL(src)
  src=null
 }
 box.addEventListener('close',release,{once:true})
 bindTexture(pane,prepare)
 prepare()
 async function prepare(){
  release()
  controller=new AbortController()
  const {signal}=controller
  const batch=entries.map(entry=>({...entry,texture:ticketTexture()}))
  target.innerHTML=cancel
  const progress=(done,total)=>{
   pane.querySelector('progress').value=done
   pane.querySelector('[role=status]').textContent=tr('正在印制','印刷中')+'   '+done+' / '+total
  }
  progress(0,entries.length)
  try{
   const {packTickets,timeStamp}=await import('./ticket-pack.mjs?v=18')
   const zip=await packTickets({entries:batch,ja,progress,signal})
   if(signal.aborted||!box.open||!pane.isConnected)return
   src=URL.createObjectURL(zip)
   pane.querySelector('[role=status]').textContent=entries.length+tr(' 张票根','枚')+'  ·  ZIP  ·  '+(zip.size/1048576).toFixed(1)+' MB'
   target.innerHTML=`<a class="primary" download="${timeStamp()}.zip" href="${src}">${ico('save',18)}${tr('保存整套纪念票','全ての記念券を保存')}</a>`
   target.querySelector('a').onclick=e=>{e.currentTarget.download=timeStamp()+'.zip'}
  }catch{
   if(pane.isConnected&&box.open&&!signal.aborted){
    pane.querySelector('[role=status]').textContent=tr('生成失败，请重试或逐张保存。','作成に失敗しました。再試行するか1枚ずつ保存してください。')
    target.innerHTML=`<button class="primary" data-do="pack">${tr('重试','再試行')}</button>`
   }
  }
 }
}

// Reading the collection is open to everyone. Editing uses only this device's
// credentials. Drafts and the optional device credential never enter the archive.
let token='',state='ready',pending=null,remoteBusy=false,refreshAt=0,retryTimer,failures=0,editorEpoch=0
const connected=()=>desktop||!!token
const strings={
 ready:['所有场次均已公开','鑑賞記録はすべて公開されています'],
 checking:['正在读取 GitHub','GitHub から取得中'],
 saving:['正在同步到 GitHub…','GitHub に保存中…'],
 ok:['已同步到 GitHub','GitHub と同期済み'],
 read:['所有场次均可自由查看','すべての記録を閲覧できます'],
 pending:['修改已保存在本机，等待同步','この端末に保存済み · 同期待ち'],
 offline:['网络暂不可用，稍后自动重试','接続できません。自動的に再試行します'],
 limit:['GitHub 请求受限，稍后重试','GitHub の利用制限中です。後で再試行します'],
 auth:['GitHub 未授权或无写入权限','GitHub の認証または書き込み権限をご確認ください'],
 invalid:['云端存档无效，已暂停写入','サーバーのデータを確認できないため保存を停止しました'],
 conflict:['有冲突，已保留两边的记录','変更が競合しました。両方の記録を保持しています'],
 race:['云端有更新，正在重试','更新があったため、再試行します'],
 stale:['另一个标签页有修改，请刷新页面','別のタブで変更されました。再読み込みしてください'],
 local:['无法读取此浏览器中的修改，已暂停同步','端末の変更を読み込めないため同期を停止しました']
}
const statusText=()=>tr(...strings[state])
function banner(){
 const el=$('#banner')
 el.hidden=!connected()
 if(el.hidden){el.innerHTML='';return}
 const problem=['stale','local','conflict','auth','invalid','offline','limit'].includes(state)
 el.classList.toggle('success',state==='ok')
 el.classList.toggle('warning',problem)
 const action=state==='conflict'?tr('处理冲突','競合を解決'):tr('同步设置','同期設定')
 el.innerHTML=`<span role="status">${ico('repeat',15)}${esc(statusText())}${changed&&problem?tr(' · 修改未上传',' · 未送信'):''}</span>
 <div><button data-do="manage">${action}</button><button data-do="refresh" ${remoteBusy?'disabled':''}>${tr('刷新','更新')}</button></div>`
}
function showState(s){state=s;banner()}
function draftNow(){return JSON.parse(localStorage.getItem(localName))}
function currentDraft(){return (draftNow()?.id||null)===(pending?.id||null)}
function updateView(records){
 db=records;view=summarize(db)
 if(venue&&!db.shows.some(s=>s.venue===venue))venue=''
 if(!box.open)render()
}
function retry(e){
 const reason=e instanceof SyncError?e.message:'offline'
 showState(reason)
 if(connected()&&['race','offline','limit'].includes(reason)){
  clearTimeout(retryTimer)
  retryTimer=setTimeout(()=>synchronize(),reason==='limit'?120000:Math.min(120000,4000*2**failures++))
 }
}
async function synchronize(){
 if(!db||remoteBusy||working||['local','stale','conflict'].includes(state))return
 if(box.open){clearTimeout(retryTimer);retryTimer=setTimeout(synchronize,10000);return}
 const epoch=editorEpoch
 clearTimeout(retryTimer)
 remoteBusy=true
 const saving=changed&&connected()
 showState(saving?'saving':'checking')
 try{
  if(connected()&&!currentDraft())throw new SyncError('stale')
  if(saving){
   const {archive,records}=await publish({token,draft:pending,onCurrent:()=>editorEpoch===epoch&&currentDraft()})
   if(editorEpoch!==epoch)return
   if(!currentDraft())throw new SyncError('stale')
   if(JSON.stringify(records)!==JSON.stringify(db))undo=null
   original=archive;localStorage.removeItem(localName)
   pending=null;changed=false
   updateView(records);showState('ok')
  }else{
   const {data}=await latest(token)
   if(epoch!==editorEpoch)return
   if(connected()&&!currentDraft())throw new SyncError('stale')
   if(!changed&&JSON.stringify(original)!==JSON.stringify(data)){
    if(box.open){showState('ready');return}
    original=data;undo=null;updateView(openCloud(data))
   }
   showState(connected()?'ok':'read')
  }
  failures=0;refreshAt=Date.now()
 }catch(e){if(epoch===editorEpoch)retry(e)}
 finally{if(epoch===editorEpoch){remoteBusy=false;banner()}}
}
function autoRefresh(){
 if(!db||box.open||document.hidden||remoteBusy||working||['conflict','invalid','auth','stale','local'].includes(state))return
 if(Date.now()-refreshAt>(connected()?30000:180000))synchronize()
}
window.addEventListener('online',autoRefresh)
document.addEventListener('visibilitychange',autoRefresh)
setInterval(()=>{if(connected())autoRefresh()},30000)
window.addEventListener('storage',e=>{
 if(!db||!connected())return
 if(e.key===localName){
  if(!e.newValue&&!pending){refreshAt=0;showState('ready');if(!box.open)synchronize()}
  else if(!currentDraft())showState('stale')
 }
 if(e.key===logoutFlag&&!desktop)signOut()
})
const logoutFlag='cinelog-2026-disconnect'
async function deviceCredential(value){
 const vault=await new Promise((ok,fail)=>{
  const req=indexedDB.open('cinelog-2026-editor',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('device')
  req.onsuccess=()=>ok(req.result)
  req.onerror=()=>fail(req.error)
 })
 try{
  const op=async(mode,fn)=>new Promise((ok,fail)=>{
   const tx=vault.transaction('device',mode)
   const result=fn(tx.objectStore('device'))
   tx.oncomplete=()=>ok(result.result)
   tx.onabort=()=>fail(tx.error)
  })
  if(value===null)return await op('readwrite',s=>s.delete('editor'))
  if(value){
   const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
   const box=await seal(value,key)
   return await op('readwrite',s=>s.put({key,box},'editor'))
  }
  const saved=await op('readonly',s=>s.get('editor'))
  return saved?await unseal(saved.box,saved.key):''
 }finally{vault.close()}
}
function signOut(){
 editorEpoch++;clearTimeout(retryTimer);remoteBusy=false
 token='';pending=null;changed=false;undo=null
 box.close();box.innerHTML='';$('#toast').hidden=true
 state='read';updateView(openCloud(original))
}
function resumeDraft(){
 try{
  const draft=draftNow()
  if(!draft)return
  if(!draft.id)throw Error()
  for(const data of [draft.base,draft.records])openCloud({version:2,...data})
  pending=draft;changed=true;db=draft.records
 }catch{state='local'}
}
box.addEventListener('close',()=>{if(db&&!working&&!remoteBusy&&!box.open&&state==='ready')autoRefresh()})
async function commit(next,msg,saveUndo=true){
 if(working||!connected()||!next)return
 if(remoteBusy){alert(tr('正在同步，请稍后再保存。','同期中です。少し待ってから保存してください。'));return}
 if(['local','stale','conflict'].includes(state)||!currentDraft()){alert(tr('请检查同步设置，以免覆盖其他更改。','ほかの変更を上書きしないように同期設定を確認してください。'));return}
 working=true
 try{
  const draft={id:crypto.randomUUID(),records:openCloud({version:2,...next}),base:pending?.base||openCloud(original)}
  localStorage.setItem(localName,JSON.stringify(draft))
  pending=draft;undo=saveUndo?db:null;changed=true
  box.close();box.innerHTML='';state='pending';updateView(next);toast(msg,saveUndo)
 }catch{
  alert(tr('未保存，请检查场次内容及本机存储。','保存できませんでした。記録と端末の容量をご確認ください。'));return
 }finally{working=false}
 synchronize()
}
const issueToken='https://github.com/settings/personal-access-tokens/new?name=CineLog-2026&target_name=silverbullet522&contents=write&expires_in=90'
function manage(){
 const stored=!!token
 const saved=changed
 const busy=remoteBusy||working
 const modeLabel=desktop?tr('已使用这台电脑的 Git 登录','このパソコンの Git で認証'):connected()?tr('此浏览器已连接','このブラウザは接続済み'):tr('管理观影记录','鑑賞記録の管理')
 const connect=`<form id="connect">
 <p>${tr('只需在编辑设备上授权。查看记录无需令牌。','編集する端末でのみ認証が必要です。閲覧にはトークンは不要です。')}</p>
 <a href="${issueToken}" target="_blank" rel="noopener noreferrer">${tr('在 GitHub 创建细粒度令牌 ↗','GitHub で Fine-grained token を作成 ↗')}</a>
 <p>${tr('选择 Only select repositories，仅勾选 cinema-2026。将 Contents 设为 Read and write。无需其他权限。','Only select repositories で cinema-2026 のみを選び、Contents を Read and write に設定してください。')}</p>
 <label>${tr('GitHub 令牌','GitHub トークン')}<input type="password" name="pat" placeholder="github_pat_…" autocomplete="off" required></label>
 <label class="check"><input type="checkbox" name="remember">${tr('在此浏览器加密记住令牌','このブラウザに暗号化して保存')}</label>
 <button class="primary" ${busy?'disabled':''}>${tr('连接并自动同步','接続して自動同期')}</button></form>`
 modal(`<div class="dialogbody"><h2 id="modalTitle">${tr('同步与备份','同期とバックアップ')}</h2>
 <h3>${year} · ${modeLabel}</h3><p class="syncmessage">${esc(statusText())}</p>
 ${state==='conflict'?`<p>${tr('两台设备更改了同一条记录。请先导出本机备份，再选择保留哪个版本。','同じ記録に別の変更があります。先に端末のバックアップを保存してから、残す版を選択してください。')}</p>
 <button class="secondary" id="useCloud">${tr('采用云端版本','クラウド版を使う')}</button><button class="secondary" id="useLocal">${tr('用本机完整版本覆盖云端','端末の全記録で上書き')}</button>`:''}
 ${!desktop&&(!connected()||state==='auth')?connect:''}
 ${!desktop&&(stored||token)?`<button id="disconnect" class="secondary">${tr('在此浏览器断开','接続を解除')}</button>`:''}
 ${connected()&&!busy&&state!=='conflict'?`<button id="again" class="primary">${tr('立即同步','今すぐ同期')}</button>`:''}
 <p id="error" role="alert"></p>
 <p>${tr('所有观影详情公开显示，保存、删除与撤销会自动同步到 GitHub。','鑑賞記録はすべて公開されます。保存・削除・元に戻す操作は GitHub に自動で同期されます。')}</p>
 ${connected()?`<details><summary>${tr('备份与恢复','バックアップと復元')}</summary>
 <button class="secondary" id="download">${ico('save')}${tr('导出备份','バックアップを保存')}</button>
 <label>${tr('从 '+archiveFile+' 恢复',archiveFile+' から復元')}<input id="restore" type="file" accept=".json"></label>
 ${saved?`<button id="revert" class="secondary">${tr('放弃未同步修改','未送信の変更を破棄')}</button>`:''}
 </details>`:''}</div>`)
 const error=txt=>{if($('#error'))$('#error').textContent=txt}
 if($('#connect'))$('#connect').onsubmit=async e=>{
  e.preventDefault()
  if(remoteBusy||working)return
  const form=e.target,epoch=editorEpoch,pat=form.elements.pat.value.trim()
  if(!/^github_pat_[a-zA-Z0-9_]+$/.test(pat)){error(tr('请使用细粒度令牌。','Fine-grained token を使用してください。'));return}
  form.querySelector('button').disabled=true
  try{
   if(!await canEdit(pat))throw Error('Permission')
   await latest(pat)
   if(epoch!==editorEpoch||!box.open||!form.isConnected)return
   if(form.elements.remember.checked)await deviceCredential(pat)
   else await deviceCredential(null).catch(()=>{})
   editorEpoch++;remoteBusy=false;token=pat;form.reset();box.close();box.innerHTML=''
   resumeDraft();updateView(db);await synchronize()
  }catch{error(tr('连接失败，请检查令牌、仓库权限和网络。','接続できません。トークン、権限、ネットワークをご確認ください。'))}
  finally{form.querySelector('button').disabled=false}
 }
 if($('#disconnect'))$('#disconnect').onclick=async()=>{
  if(remoteBusy||working)return
  try{await deviceCredential(null)}catch{}
  signOut()
  try{localStorage.setItem(logoutFlag,String(Date.now()))}catch{}
 }
 if(!connected())return
 if($('#again'))$('#again').onclick=()=>{box.close();synchronize()}
 $('#download').onclick=async()=>{
  const file=new Blob([JSON.stringify({version:2,...db},null,1)],{type:'application/json'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(file);a.download=archiveFile;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 $('#restore').onchange=async e=>{
  try{
   const data=openCloud(JSON.parse(await e.target.files[0].text()))
   if(confirm(tr('要用此备份替换记录并同步吗？','バックアップから全記録を復元して同期しますか？')))await commit(data,tr('已恢复存档','復元しました'))
  }catch{error(tr('请使用新版公开存档文件。','公開形式のバックアップを選択してください。'))}
 }
 async function resolve(keep){
  if(remoteBusy||working||!pending||!currentDraft())return
  if(!confirm(keep?tr('将用本机全部记录替换云端版本，其他设备的更改可能丢失。确定吗？','端末の全記録で上書きします。他の端末の変更が失われる可能性があります。続けますか？'):tr('放弃本机未上传的修改并读取云端版本？','未送信の変更を破棄し、クラウド版を読み込みますか？')))return
  const epoch=editorEpoch
  try{
   const {data}=await latest(token)
   const records=openCloud(data)
   if(epoch!==editorEpoch||!currentDraft()||!box.open)return
   if(keep){
    const draft={...pending,id:crypto.randomUUID(),base:records}
    localStorage.setItem(localName,JSON.stringify(draft));pending=draft
   }else{
    localStorage.removeItem(localName);changed=false;pending=undo=null
   }
   original=data;box.close();state='ready'
   if(keep)await synchronize()
   else{updateView(records);showState(connected()?'ok':'read')}
  }catch{error(tr('无法读取最新存档，请稍后重试。','最新データを取得できません。もう一度お試しください。'))}
 }
 for(const el of $$('#useCloud,#revert'))el.onclick=()=>resolve(false)
 if($('#useLocal'))$('#useLocal').onclick=()=>resolve(true)
}


const field=(label,name,value,extra='',type='text')=>`<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" ${extra} required></label>`
function edit(id){
 const row=db.shows.find(s=>s.id===id)
 const f=row?film(row.film):{}
 const venues=[...new Set(db.shows.map(s=>s.venue))]
 modal(`<div class="dialogbody"><h2 id="modalTitle">${row?tr('修改场次','鑑賞記録を編集'):tr('新增场次','鑑賞記録を追加')}</h2>
 <form id="editform">
 ${row?'':`<label>${tr('影片','作品')}<select name="pick">${opts([['',tr('添加新电影','作品を追加')],...view.catalog.map(x=>[x.id,title(x)])],'')}</select></label>`}
 <div id="filmFields">
 ${ja?'':field('中文片名','zh',f.zh,'maxlength="100"')}
 ${field(tr('日本官网片名','公式の作品名'),'ja',f.ja,'maxlength="160"')}
 <label>${tr('日版海报路径或 HTTPS 图片网址','ポスターのパスまたは HTTPS 画像 URL')}<input name="poster" value="${esc(f.poster)}" maxlength="1200" placeholder="https://…"></label>
 ${ja?'':`<label class="check"><input type="checkbox" name="provisional" ${f.provisional?'checked':''}>中文片名为暂译</label>`}
 ${row&&f.count>1?`<small>${tr('以上是电影墙的共用资料。只换这张票的海报，请在下方选择。','ここまでは作品の共通情報です。この回のポスターは下で変更できます。')}</small>`:''}
 </div>
 <label>${tr('本场票根海报','この回のポスター')}<select name="edition"></select></label>
 <label id="edition-url" hidden>${tr('本场海报的公开 HTTPS 图片网址','公開ポスターの HTTPS 画像 URL')}<input name="artwork" type="url" maxlength="1200" placeholder="https://…" disabled>
 <small>${tr('请使用可公开访问、允许跨域导出的竖版图片。','外部利用（CORS）に対応した公開の縦長画像を指定してください。')}</small></label>
 ${field(tr('观影日期（日本时间）','鑑賞日（日本時間）'),'date',row?.date,`min="${year}-01-01" max="${year}-12-31"`,'date')}
 <div class="pair">${field(tr('开始','開始'),'start',row?.start,'','time')}${field(tr('结束（选填）','終了（任意）'),'end',row?.end,'','time').replace(' required','')}</div>
 ${field(tr('影院','映画館'),'venue',row?.venue,'list="venues" maxlength="90"')}<datalist id="venues">${opts(venues,'')}</datalist>
 <div class="pair">${field(tr('影厅号','スクリーン'),'screen',row?.screen,'maxlength="60"')}${field(tr('座位 · 多人用逗号分隔','座席（複数はカンマ区切り）'),'seats',row?.seats.join(', '),'placeholder="F11, F12" maxlength="150"')}</div>
 <label>${tr('票种（选填）','券種（任意）')}<input name="ticket" value="${esc(row?.ticket)}" maxlength="80"></label>
 <label>${tr('放映制式与其他标签','上映形式・タグ')}<input name="tags" maxlength="150" value="${esc(row?.tags.map(term).join(', '))}" placeholder="${tr('IMAX 激光, 字幕','IMAX レーザー, 字幕')}"></label>
 <p id="error" role="alert"></p>
 <div class="actions"><button type="button" data-do="close" class="secondary">${tr('取消','キャンセル')}</button><button type="submit" class="primary">${tr('保存','保存')}</button></div>
 </form></div>`,'editor')
 const form=$('#editform')
 const {edition,artwork}=form.elements
 const labels={main:tr('电影墙主海报','メインポスター'),classic:tr('初映版海报','初公開版ポスター'),teaser:tr('先导海报','ティザーポスター'),screenx:'ScreenX',imax:'IMAX'}
 function showURL(){
  const custom=edition.value==='custom'
  $('#edition-url').hidden=!custom
  artwork.disabled=!custom
  artwork.required=custom
 }
 function listEditions(id){
  const current=row?.ticketPoster||''
  const custom=current.startsWith('https://')
  const choices=posterOptions(id).map(p=>[p.source,labels[p.key]])
  edition.innerHTML=opts([['',tr('自动匹配','自動選択')],...choices,['custom',tr('指定其他图片…','画像 URL を指定…')]],custom?'custom':current)
  artwork.value=custom?current:''
  showURL()
 }
 listEditions(row?.film)
 edition.onchange=showURL
 if(!row)form.elements.pick.onchange=e=>{
  $('#filmFields').hidden=!!e.target.value
  for(const i of $$('#filmFields input'))i.disabled=!!e.target.value
  listEditions(e.target.value)
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  const data=Object.fromEntries(new FormData(form))
  const err=msg=>$('#error').textContent=msg
  const next=structuredClone(db)
  const movieId=row?.film||data.pick||crypto.randomUUID()
  if(!data.pick){
   const {ja:jname,poster}=data
   const zh=ja?(f.zh||''):data.zh.trim()
   if((!ja&&!zh)||!jname.trim())return err(tr('请填写两种片名。','作品名を入力してください。'))
   if(poster&&poster!=='mark.svg'&&safePoster(poster)==='mark.svg')return err(tr('请使用 HTTPS 图片地址或原有海报路径。','HTTPS の画像 URL または既存のポスターを指定してください。'))
   const movie={id:movieId,zh:zh.trim(),ja:jname.trim(),poster:poster||'mark.svg',provisional:ja?!!f.provisional:!!data.provisional}
   if(row)Object.assign(next.films.find(m=>m.id===movieId),movie)
   else next.films.push(movie)
  }
  const split=s=>[...new Set(s.split(/[,，、]/).map(x=>x.trim()).filter(Boolean))]
  const seats=split(data.seats.normalize('NFKC').toUpperCase().replace(/\s/g,''))
  if(!seats.length||!data.venue.trim()||!data.screen.trim())return err(tr('请填写影院、影厅和座位。','映画館、スクリーン、座席を入力してください。'))
  const item={id:row?.id||crypto.randomUUID(),film:movieId,date:data.date,start:data.start,end:data.end,venue:data.venue.trim(),screen:data.screen.trim(),seats,tags:split(data.tags).map(canonical),ticket:data.ticket.trim()}
  if(item.end&&!minutes(item))return err(tr('请检查开始和结束时间。','開始・終了時刻を確認してください。'))
  if(next.shows.some(s=>s.id!==item.id&&s.date===item.date&&s.start===item.start&&s.venue===item.venue&&s.screen===item.screen))return err(tr('这个场次已存在，请在原场次中追加座位。','同じ上映回があります。既存の記録に座席を追加してください。'))
  const chosen=data.edition==='custom'?data.artwork.trim():data.edition
  if(chosen)item.ticketPoster=chosen
  if(row)next.shows[next.shows.findIndex(s=>s.id===id)]=item
  else next.shows.push(item)
  try{openCloud({version:2,...next})}
  catch{return err(tr('请检查海报网址和场次资料，请勿填写带有密钥的网址。','ポスター URL と鑑賞情報を確認してください。認証情報を含む URL は使用できません。'))}
  await commit(next,tr('场次已保存','保存しました'))
 }
}
function del(id){
 const s=db.shows.find(s=>s.id===id)
 modal(`<div class="dialogbody"><h2 id="modalTitle">${tr('删除这场观影记录？','この鑑賞記録を削除しますか？')}</h2><h3>${esc(title(film(s.film)))}</h3><p>${esc(s.date)} · ${esc(s.start)}<br>${esc(s.venue)} · ${esc(s.seats.join(' / '))}</p><p>${tr('将同步删除本场并更新片单和统计。影院官网的记录不会改变。','作品一覧と統計にも反映されます。映画館の記録は変更されません。')}</p><div class="actions"><button class="secondary" data-do="close">${tr('取消','キャンセル')}</button><button class="danger" id="confirm">${tr('确认删除','削除する')}</button></div></div>`)
 $('#confirm').onclick=()=>{
  const next=structuredClone(db)
  next.shows=next.shows.filter(x=>x.id!==id)
  next.films=next.films.filter(f=>next.shows.some(s=>s.film===f.id))
  commit(next,tr('已删除本场','削除しました'))
 }
}
$('#logo').onclick=()=>{changePage('wall');window.scrollTo(0,0)}
$('#top').onclick=()=>window.scrollTo({top:0,behavior:'smooth'})
$('#access').onclick=()=>{if(db)manage()}
box.onclick=e=>{if(e.target===box){const r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close()}}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||!view)return
 const d=b.dataset,a=d.do
 if(d.page){
  changePage(d.page)
  if(d.page==='year')$('#toolbar').scrollIntoView({block:'start'})
 }
 if(d.film)inspect(d.film,b.closest('[data-show]')?.dataset.show)
 if(a==='back'||a==='forward')step(a==='back'?-1:1)
 if(a==='zoom')box.classList.toggle('enlarge')
 if(a==='random')shuffle()
 if(a==='souvenir')souvenir()
 if(a==='save-recap')souvenir(true)
 if(d.cinema){
  changePage('diary')
  venue=d.cinema
  $('#venue').value=venue
  results()
  $('#toolbar').scrollIntoView({block:'start'})
 }
 if(d.format){changePage('wall',d.format);$('#toolbar').scrollIntoView()}
 if(a==='prev'||a==='next'||d.slide!=null){
  slide=d.slide!=null?+d.slide:(slide+(a==='prev'?-1:1)+covers.length)%covers.length
  hero()
 }
 if(['grid','list'].includes(a)){mode=a;render()}
 if(a==='reset')changePage(page)
 if(a==='close')box.close()
 if(a==='pack')printCollection()
 if(!db)return
 if(a==='stamps')modal(book.album(d.seal||sealFilter),'album')
 picker.action(b)
 if(a==='keepsake')keepsake(d.id)
 if(a==='seal-filter'){
  box.close()
  sealFilter=d.seal;query=order=venue=month=kind=format='';filtersOpen=false
  render()
  $('#sift').scrollIntoView({block:'start'})
 }
 if(a==='toggle-filters'){
  filtersOpen=!filtersOpen
  b.setAttribute('aria-expanded',String(filtersOpen))
  $('#filters').classList.toggle('exposed',filtersOpen)
 }
 if(d.dismiss==='stamp'){sealFilter='';results()}
 else if(d.dismiss){
  const select=$('#'+d.dismiss)
  select.value='';select.onchange({target:select})
 }

 if(a==='manage')manage()
 if(a==='refresh')synchronize()
 if(!connected())return
 if(remoteBusy&&['edit','add','delete','undo'].includes(a)){toast(tr('同步中，请稍候','同期が完了するまでお待ちください'));return}
 if(a==='edit'||a==='add')edit(d.id)
 if(a==='delete')del(d.id)
 if(a==='undo'&&undo)commit(undo,tr('已撤销','元に戻しました'),false)
})
box.addEventListener('keydown',e=>{
 if(!box.classList.contains('wide'))return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
})
async function start(){
 language()
 if(location.hash)history.replaceState(null,'',location.pathname+location.search)
 const tab=langs.get('tab')
 const dest=tab==='tickets'?'diary':tab==='year'?'year':'wall'
 if(dest==='diary'){
  document.body.classList.add('collection')
  $('#lobby').hidden=false
  $('#lobby').innerHTML='<div class="wrap lobby-title"><div class="kicker"><i></i>TICKET COLLECTION</div><h1>'+tr('观影票根','鑑賞記録')+' <em>'+year+'</em></h1></div>'
 }else{
  $('#still').src=photo(0)
  $('#hero').hidden=false
 }
 try{
  try{
   const res=await fetch('./'+archiveFile+'?v=18',{cache:'no-cache'})
   if(!res.ok)throw Error()
   original=await res.json();db=openCloud(original)
  }catch{
   const {data}=await latest()
   original=data;db=openCloud(data)
  }
  if(desktop)resumeDraft()
  view=summarize(db)
  changePage(dest)
 }catch{
  $('#results').innerHTML=ja?'<p>読み込めませんでした。<a href="?year='+year+'">再読み込み</a></p>':'<p>片单加载失败。请检查网络，<a href="?year='+year+'">重新载入</a>。</p>'
  return
 }
 if(!desktop){
  const epoch=editorEpoch
  try{
   const saved=await deviceCredential()
   if(saved&&epoch===editorEpoch&&!box.open&&!token){
    token=saved;resumeDraft();updateView(db)
   }
  }catch{}
 }
 if(!box.open&&dest==='diary'&&langs.has('show'))keepsake(langs.get('show'))
 if(!box.open&&['group','portrait'].includes(langs.get('print'))&&dest==='diary'){
  const portrait=langs.get('print')==='portrait'
  const ids=new Set((langs.get('shows')||'').split(','))
  const group=portrait&&!langs.has('shows')?book.entries():Array.from(ids,id=>book.entry(id)).filter(Boolean)
  picker.preview(group,portrait?'portrait':'chosen')
 }
 if(!box.open&&langs.get('print')==='monthly'&&dest==='diary'){
  const period=langs.get('printMonth')
  const group=period?book.entries().filter(e=>e.show.date.startsWith(period+'-')):[]
  if(group.length){
   if(langs.get('posters')==='main')for(const e of group)e.film=film(e.show.film)
   picker.preview(group,'month')
  }else $('[data-do="monthly"]')?.click()
 }
 if(!box.open&&langs.get('print')==='poster')souvenir()
 if(!box.open&&langs.get('print')==='recap')souvenir(true)
 if(!box.open&&langs.get('print')==='tickets'&&dest==='diary')printCollection()
 if(!box.open)synchronize()
}
start()
