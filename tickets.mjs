import {year,shortYear} from './edition.mjs?v=18'
import {postmark} from './postmarks.mjs?v=18'
import {formats} from './model.mjs?v=18'

const textures=[
 ['original','原版彩纸','彩色紙'],
 ['washi','手工和纸','手すき和紙'],
 ['linen','亚麻压纹','リネン'],
 ['kraft','牛皮纸','クラフト紙']
]
// Both annual prints have fixed stock. Individual tickets still sample their artwork.
export const annualPapers={
 original:{paper:'#f6e9ce',ink:'#382a1a'},
 washi:{paper:'#d2e7df',ink:'#163633',name:['青瓷色','青磁色']},
 linen:{paper:'#e6d6be',ink:'#392b22',name:['暖燕麦色','オートミール']},
 kraft:{paper:'#d8af78',ink:'#382314'}
}
let texture='original'
try{
 const saved=localStorage.getItem('cinelog-ticket-texture')
 if(textures.some(([id])=>id===saved))texture=saved
}catch{}
export const ticketTexture=()=>texture
export function texturePicker(tr,annual=false){
 const label=annual?tr('海报纸张','用紙'):tr('票根纸张','用紙')
 const swatch=id=>annual?` style="--stock:${annualPapers[id].paper}"`:''
 return `<div class="ticket-paper" role="group" aria-label="${label}">
  <span>${label}<small>${annual?'':tr('随海报配色','ポスターに合わせた色')}</small></span>
  <div>${textures.map(([id,zh,ja])=>`<button type="button" data-texture="${id}" aria-pressed="${id===texture}"><i aria-hidden="true"${swatch(id)}></i>${tr(zh,ja)}</button>`).join('')}</div>
 </div>`
}
export function bindTexture(pane,refresh){
 const buttons=pane.querySelectorAll('[data-texture]')
 for(const b of buttons)b.onclick=()=>{
  if(texture===b.dataset.texture)return
  texture=b.dataset.texture
  try{localStorage.setItem('cinelog-ticket-texture',texture)}catch{}
  for(const item of buttons)item.setAttribute('aria-pressed',String(item===b))
  refresh()
 }
}

// Each film keeps the same paper colour across its different poster editions.
const stocks=[
  ['#ffe1ae','#39250f','#ae471e'],
  ['#cfe3de','#152f31','#22726c'],
  ['#f4d7d3','#3e1d22','#ad3840'],
  ['#d2e3f3','#142a45','#295b97'],
  ['#e6dcf4','#2a213c','#6d4290'],
  ['#f6e9ce','#382a1a','#ab3e29'],
  ['#f8caaa','#49251e','#a62f1c']
]
const colors=[1,0,2,3,4,6,5,1,5,3,2,4,0,5,3,1,6,0,2,5,3,1,6,5,4,3,0,2,5,3,1,0,4,3,2]
const colors2025=[3,0,1,4,5,2,0,4,3,3,5,1,2,2,3,4,6,5,2,1,0,4]
export function stock(id){
 const match=/^m(25)?(\d{2})$/.exec(id)
 const palette=match?.[1]?colors2025:colors
 const hue=(match&&palette[Number(match[2])-1])??Array.from(id).reduce((n,c)=>(31*n+c.codePointAt(0))%stocks.length,0)
 const [paper,ink,dye]=stocks[hue]
 return {paper,ink,dye}
}
export function press(shows){
 // Number against the entire year, irrespective of the active filters and sort.
 const timeline=[...shows].sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start)||a.id.localeCompare(b.id))
 const prints=new Map(),seen=new Map()
 timeline.forEach((s,index)=>{
  const watch=1+(seen.get(s.film)||0)
  seen.set(s.film,watch)
  const hour=Number(s.start.slice(0,2))
  const seals=[s.seats.length>1?'duo':'standard']
  if(watch>1)seals.push('repeat')
  if(formats(s.tags).length)seals.push('special')
  if(hour>=20||hour<5)seals.push('night')
  prints.set(s.id,{serial:String(index+1).padStart(3,'0'),watch,seals})
 })
 return prints
}
// Pin the original screenings to the appropriate editions. Adding an earlier
// visit later must not move the ScreenX poster to a different showing.
const editions={
 m2510:[['main'],['classic','s2511']],
 m01:[['main','s04'],['teaser','s01']],
 m02:[['screenx','s23'],['imax','s22'],['main','s21']],
 m03:[['main','s18'],['teaser','s17']]
}
export function posterOptions(id){
 const choices=Object.hasOwn(editions,id)?editions[id]:[['main']]
 return choices.map(([key,screening])=>({
  key,screening,source:key==='main'?'main':`img/${id}-${key}.jpg`
 }))
}
export function screeningFilm(f,show,watch){
 const choices=posterOptions(f.id)
 const choice=choices.find(e=>e.screening===show.id)||choices[(watch-1)%choices.length]
 const source=show.ticketPoster||choice.source
 return source==='main'||source===f.poster?f:{...f,poster:source,basePoster:f.poster}
}
export function ticketBook(shows,{editor,ja,tr,film,title,titleHTML,poster,ico,mini,term,esc,ticketFace=()=>'classic'}){
 const records=press(shows)
 const byId=new Map(shows.map(s=>[s.id,s]))
 function entry(id){
  const show=byId.get(id)
  if(!show)return
  const {watch,serial}=records.get(id)
  return {film:screeningFilm(film(show.film),show,watch),show,serial,watch,texture:ticketTexture(),typeface:ticketFace(),...stock(show.film)}
 }
 const entries=()=>Array.from(records.keys(),entry)
 const seals=[
  ['standard',tr('独享银幕','ひとり映画'),tr('一个人看的场次','ひとりで観た回')],
  ['duo',tr('结伴同行','一緒に映画'),tr('同场两张票或以上','同じ回でチケットが2枚以上')],
  ['repeat',tr('再看一遍','もう一度'),tr('同一部电影，从第二次算起','同じ映画を2回目以降に観た回')],
  ['special',tr('特别放映','特別上映'),tr('IMAX、4DX 等特殊场次','IMAX・4DXなどの特別上映')],
  ['night',tr('夜场来客','レイトショー'),tr('晚八点至次日清晨五点前开场','20時から翌朝5時前に始まる回')]
 ].map(([id,name,note])=>({id,name,note,total:shows.filter(s=>records.get(s.id).seals.includes(id)).length}))
 const earned=seals.filter(s=>s.total).length
 const qty=n=>n+tr(' 场','回')
 const find=k=>seals.find(x=>x.id===k)
 const applies=(s,k)=>!k||records.get(s.id).seals.includes(k)
 const info=(f,s,detail=false)=>`<button class="keep" data-do="keepsake" data-id="${esc(s.id)}" title="${tr('查看本场纪念票','この回の記念券を表示')}">${ico('ticket',17)}${tr('纪念票','記念券')}</button>
  ${editor?`<span class="stub-actions">${mini('edit','edit',tr('修改场次','鑑賞記録を編集'),'data-id="'+esc(s.id)+'"')}${mini('delete','bin',tr('删除场次','鑑賞記録を削除'),'data-id="'+esc(s.id)+'"')}</span>`:detail?'' :`<button class="view-film" data-film="${esc(f.id)}">${tr('详情','詳細')}${ico('right',15)}</button>`}`
 const attrs=f=>{
  const {paper,ink,dye}=stock(f.id)
  return `style="--stock:${paper};--print:${ink};--dye:${dye}"`
 }
 const screen=s=>/^\d+$/.test(s.screen)?tr(esc(s.screen)+' 号厅','スクリーン '+esc(s.screen)):esc(s.screen)
 const clock=s=>`<time datetime="${esc(s.date)}T${esc(s.start)}">${esc(s.start)}</time>${s.end?`<span>–</span>${s.end<=s.start?`<small>${tr('次日','翌日')}</small>`:''}${esc(s.end)}`:`<small>${tr('开场','開映')}</small>`}`
 const groups=(s,n)=>{
  const together=s.seats.length>1?`<b>${ico('people',13)}${s.seats.length}${tr(' 人同行','人で鑑賞')}</b>`:''
  const watch=n>1?`<b>${ico('repeat',13)}${tr('第 '+n+' 刷',n+'回目')}</b>`:''
  const tags=s.tags.length?s.tags:['普通场']
  return `<span class="stub-tags">${together}${watch}${tags.map(t=>`<span>${esc(term(t))}</span>`).join('')}</span>`
 }
 const seat=s=>s.seats.map(code=>'<span>'+esc(code)+'</span>').join(' / ')
 function card(s,active){
  const {serial,watch,seals:m}=records.get(s.id)
  const f=screeningFilm(film(s.film),s,watch)
  const key=active||['duo','repeat','night','special','standard'].find(k=>m.includes(k))
  const weekday=new Date(s.date+'T00:00:00Z').getUTCDay()
  const day=ja?'日月火水木金土'[weekday]:'周'+'日一二三四五六'[weekday]
  const pic=esc(f.id)
  const fullTitle=esc(title(f))
  return `<article class="admission" data-show="${esc(s.id)}" ${attrs(f)}>
    <div class="pass">
      <button class="stub-art" data-film="${pic}" aria-label="${tr('查看电影','作品の詳細')} · ${fullTitle}">${poster(f,'loading="lazy"')}</button>
      <div class="stub-copy">
        <div class="stub-time">
          <time datetime="${esc(s.date)}">${esc(s.date.slice(5).replace('-','.'))}</time><span>${day}</span>
          <span class="showtime">${clock(s)}</span>
        </div>
        <button class="stub-title" data-film="${pic}" title="${fullTitle}">${titleHTML(f)}</button>
        <span class="stub-venue">${ico('pin',14)}<span lang="ja">${esc(s.venue)}</span><i></i><span>${screen(s)}</span></span>
        ${groups(s,watch)}
      </div>
      <div class="stub-foot">${info(f,s)}</div>
      <div class="stub-end">
        <button class="seal-print" data-do="stamps" data-seal="${key}" aria-label="${tr('集章册','スタンプ帳')} · ${find(key).name}" title="${find(key).name}">${postmark(key)}</button>
        <div class="stub-seat"><small>${s.seats.length>1?'SEATS':'SEAT'}</small><b class="${s.seats.length>1?'many':''}">${seat(s)}</b></div>
        <div class="stub-code"><i aria-hidden="true"></i><span>№ ${shortYear} · ${serial}</span></div>
      </div>
    </div>
    <button class="pick-ticket" data-do="pick-ticket" data-id="${esc(s.id)}" aria-label="${tr('选择','選択')} ${esc(s.date)} ${esc(s.start)} · ${fullTitle}" aria-pressed="false" hidden><span></span></button>
  </article>`
 }
 function gallery(rows,active){
  const groups=new Map()
  for(const s of rows){
   const month=s.date.slice(5,7)
   if(!groups.has(month))groups.set(month,[])
   groups.get(month).push(s)
  }
  return `<div class="ledger">${Array.from(groups,([m,items])=>{
   const name=['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'][+m-1]
   const count=items.reduce((n,s)=>n+s.seats.length,0)
   return `<section class="issue"><h3><b>${m}</b><span>月</span><small>${name}</small><i></i><span>${qty(items.length)} · ${count}${tr(' 张票','枚')}</span><button data-do="pick-month" data-month="${m}" hidden></button></h3>
     <div class="spreads">${items.map(s=>card(s,active)).join('')}</div></section>`
  }).join('')}</div>`
 }
 function compact(s){
  const f=film(s.film)
  const {serial,watch}=records.get(s.id)
  return `<div class="counterfoil" ${attrs(f)}>
    <div class="cf-date"><time>${esc(s.date.replaceAll('-','.'))}</time><span>№ ${serial}</span></div>
    <div class="cf-row"><span class="showtime">${clock(s)}</span><b>${seat(s)}</b></div>
    <span class="stub-venue">${ico('pin',14)}<span lang="ja">${esc(s.venue)}</span><i></i><span>${screen(s)}</span></span>
    ${groups(s,watch)}
    ${s.ticket?`<div class="cf-rate">${esc(s.ticket)}</div>`:''}
    <div class="stub-foot">${info(f,s,true)}</div>
   </div>`
 }
 function lobby(summary){
  const numbers=[[summary.count,tr('场观影','回鑑賞')],[summary.tickets,tr('张电影票','枚のチケット')],[summary.venues,tr('家影院','館')]]
  return `<div class="wrap lobby-title">
    <div class="kicker"><i></i>TICKET COLLECTION</div>
    <h1>${tr('观影票根','鑑賞記録')} <em>${year}</em></h1>
    <div class="metrics">${numbers.map(([n,t])=>`<div><b>${n}</b><span>${t}</span></div>`).join('')}</div>
    <div class="lobby-actions">
     <button data-do="monthly" class="monthly-link" ${summary.count?'':'disabled'} title="${tr('把全年票根按月分组，每月保存一张图','年間の半券を月ごとに1枚の画像にまとめて保存')}">${ico('calendar',20)}${tr('按月导出','月別に保存')}</button>
     <button data-do="stamps" class="book-link">${postmark('standard')}<span>${tr('我的集章册','スタンプ帳')}<b>${earned} / ${seals.length}</b></span>${ico('right',18)}</button>
    </div>
  </div>`
 }
 function album(focus){
  const colors=['#ffc46e','#92ddcf','#f59b8e','#bda6f7','#98c9ff']
  return `<section class="stampbook">
    <div class="overline">${year} &nbsp; / &nbsp; STAMPS</div>
    <h2 id="modalTitle">${tr('我的集章册','スタンプ帳')} <small>${earned} / ${seals.length}</small></h2>
    <p>${tr('点一枚印章，重温那些场次。每场可以集到多枚印章。','スタンプを選んで、その日の記録へ。1回で複数のスタンプが集まります。')}</p>
    <div class="imprints">${seals.map(({id,name,total,note},i)=>`<button data-do="seal-filter" data-seal="${id}" style="--stamp:${colors[i]}" class="${id===focus?'pressed':''}" ${!total?'disabled':''}>
     ${postmark(id)}<span><b>${name}</b><small>${note}</small></span>
     <strong>${total?qty(total):tr('待解锁','未獲得')}</strong>${ico('right',16)}</button>`).join('')}</div>
  </section>`
 }
 return {gallery,compact,lobby,album,applies,find,entry,entries}
}
