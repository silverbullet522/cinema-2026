import {summarize,formats,minutes,seal,unseal,importKey} from './model.mjs'
const $=q=>document.querySelector(q)
const $$=q=>[...document.querySelectorAll(q)]
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icons={
 lock:'M6 10h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2ZM7 10V7a5 5 0 1 1 10 0v3m-5 5v2',
 open:'M6 10h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2ZM7 10V7a5 5 0 0 1 10-1m-5 9v2',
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
const localName='cinelog-2026-personal-v1'
let original,view,db,key,changed=false,page='wall',mode='grid',slide=0,timer,undo,working=false
let query='',format='',venue='',month='',order='',kind=''
const film=id=>view.catalog.find(f=>f.id===id)
const byDate=(a,b)=>(b.date+b.start).localeCompare(a.date+a.start)
const covers=['m02','m06','m25','m07','m22']
function hero(){
 const s=view.summary
 $('#metrics').innerHTML=[[s.count,'观影场次'],[view.catalog.length,'不同电影'],[s.venues,'到访影院'],[s.special,'特殊场次']].map(([num,t])=>`<div><b>${num}</b><span>${t}</span></div>`).join('')
 const f=film(covers[slide])
 $('#still').src='img/cover'+slide+'.webp'
 $('#caption').innerHTML=f?`<button data-film="${f.id}">${ico('frame',16)} ${esc(f.zh)}</button>`:''
 $('#orbit').innerHTML=mini('prev','left','上一张剧照')+covers.map((x,i)=>`<button data-slide="${i}" aria-label="第 ${i+1} 张剧照" aria-pressed="${i===slide}"><i></i></button>`).join('')+mini('next','right','下一张剧照')
}
function toast(msg,withUndo=false){
 clearTimeout(timer)
 $('#toast').hidden=false
 $('#toast').innerHTML=esc(msg)+(withUndo?'<button data-do="undo">撤销</button>':'')
 timer=setTimeout(()=>$('#toast').hidden=true,withUndo?8500:3200)
}
function modal(html,cl=''){
 box.className=cl
 box.innerHTML=mini('close','close','关闭')+html
 if(!box.open) box.showModal()
 box.scrollTop=0
}
const safePoster=s=>/^(img\/m\d+\.webp$|https:\/\/)/.test(s)?s:'mark.svg'
function poster(f,extra=''){
 return `<img src="${esc(safePoster(f.poster))}" alt="${esc(f.ja)} 日本版海报" ${extra}>`
}
document.addEventListener('error',e=>{
 if(e.target.tagName==='IMG'&&!e.target.src.endsWith('mark.svg')){
  e.target.src='./mark.svg'
  e.target.classList.add('failed')
 }
},true)
function badges(terms){
 return terms.map(t=>`<span class="tag ${/^IMAX/.test(t)?'blue':/4D/.test(t)?'gold':/Dolby/.test(t)?'violet':/ScreenX/.test(t)?'aqua':''}">${esc(t)}</span>`).join('')
}
const opts=(options,selected)=>options.map(e=>{
 const [v,l]=Array.isArray(e)?e:[e,e]
 return `<option value="${esc(v)}" ${v===selected?'selected':''}>${esc(l)}</option>`
}).join('')
function choice(name,label,list,val,icon=''){
 return `<label class="select">${icon?ico(icon,16):''}<select id="${name}" aria-label="${label}">${opts(list,val)}</select>${ico('down',14)}</label>`
}
function render(){
 hero()
 $$('nav button').forEach(b=>{
  if(b.dataset.page===page)b.setAttribute('aria-current','page')
  else b.removeAttribute('aria-current')
  if(b.dataset.page==='diary')b.hidden=!db
 })
 $('#access').innerHTML=ico(db?'open':'lock',16)+(db?'已解锁':'私密入口')
 $('#access').classList.toggle('active',!!db)
 $('#banner').hidden=!db
 if(db)$('#banner').innerHTML=`<span>${ico('open',15)}${changed?'修改已加密保存在此浏览器，公开页尚未更新':'私密视图 · 时间均为日本时间'}</span><div><button data-do="manage">数据管理</button><button data-do="lock">锁定</button></div>`
 if(page==='year'){
  $('#toolbar').innerHTML='<h2>年度统计</h2>'
  $('#filters').innerHTML=''
  stats()
  return
 }
 const diary=page==='diary'
 const orders=diary?[['','最新在前'],['old','最早在前']]:[['','默认排序'],['most','观看次数'],['name','中文片名'],['jname','日文片名']]
 $('#toolbar').innerHTML=`<h2>${diary?'场次记录':'年度片单'} <small id="count"></small></h2>
 <div class="controls"><label class="search">${ico('find',17)}<input id="query" type="search" value="${esc(query)}" placeholder="${diary?'搜索片名、影院或座位':'搜索中文或日文片名'}" aria-label="搜索"></label>
 ${choice('format','放映制式',[['','全部制式'],'IMAX','4DX','ScreenX','Dolby','4K','特别场','其他制式',['regular','普通场']],format)}
 ${choice('order','排序方式',orders,order,'sort')}
 ${diary?`<button class="primary" data-do="add">${ico('plus')}新增场次</button>`:`<div class="switch">${mini('grid','grid','海报视图','aria-pressed="'+(mode==='grid')+'"')}${mini('list','list','列表视图','aria-pressed="'+(mode==='list')+'"')}</div>`}</div>`
 $('#filters').innerHTML=diary?choice('venue','影院',[['','全部影院'],...new Set(db.shows.map(s=>s.venue))],venue)+choice('month','月份',[['','全部月份'],...Array.from({length:12},(_,i)=>[''+(i+1),(i+1)+' 月'])],month)+choice('kind','观影人数',[['','全部人数'],['multi','多人同行'],['solo','单人观影']],kind):''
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
 normalize([f.zh,f.ja,...tags,...(s?[s.venue,...s.seats,...s.tags,s.date]:[])].join(' ')).includes(normalize(query))
}
function results(){
 const journal=page==='diary'
 let rows
 if(journal){
  rows=db.shows.filter(s=>matches(film(s.film),s)&&(!venue||s.venue===venue)&&(!month||+s.date.slice(5,7)===+month)&&(!kind||(kind==='multi'?s.seats.length>1:s.seats.length===1))).sort(byDate)
  if(order==='old')rows.reverse()
 }else{
  rows=view.catalog.filter(f=>matches(f))
  if(order==='most')rows.sort((a,b)=>b.count-a.count)
  if(order==='name')rows.sort((a,b)=>a.zh.localeCompare(b.zh,'zh-CN'))
  if(order==='jname')rows.sort((a,b)=>a.ja.localeCompare(b.ja,'ja'))
 }
 $('#count').textContent=rows.length
 $('#results').innerHTML=!rows.length?`<div class="empty">${ico('find',30)}<h3>没有符合条件的${journal?'场次':'电影'}</h3><button class="secondary" data-do="reset">清除筛选</button></div>`:journal?journalHTML(rows):`<div class="films ${mode}">${rows.map(card).join('')}</div>`
}
function card(f,i){
 const tags=f.formats.filter(t=>!['其他制式','特别场'].includes(t))
 const label=tags.length? ['IMAX','4DX','ScreenX','Dolby','4K'].find(t=>tags.includes(t)):null
 return `<button class="card" data-film="${f.id}"><span class="poster">${poster(f,i>11?'loading="lazy"':'')}
 ${label?`<span class="stamp">${badges([label])}</span>`:''}
 ${f.count>1?`<span class="repeat">${ico('repeat',13)}${f.count} 刷</span>`:''}</span>
 <span class="info"><strong>${esc(f.zh)}</strong><span lang="ja">${esc(f.ja)}</span></span>
 <span class="details">${badges(f.formats)}<b>${f.count} 场</b>${ico('right')}</span></button>`
}
function ticket(s){
 return `<div class="ticket">
 <div class="when"><time>${esc(s.date.replaceAll('-','.'))}</time> <span>${esc(s.start)} – ${s.end<=s.start?'次日 ':''}${esc(s.end)}</span></div>
 <div class="where">${ico('pin',15)}<span lang="ja">${esc(s.venue)}</span></div>
 <div class="seats">${ico('ticket',16)} ${esc(s.screen)} 号厅 <span>·</span> ${s.seats.map(esc).join(' / ')}
 ${s.seats.length>1?`<strong>${ico('people',15)} ${s.seats.length} 人同行</strong>`:''}</div>
 <div class="chips">${badges(s.tags.length?s.tags:['普通场'])}</div>
 <div class="editbar">${mini('edit','edit','修改场次','data-id="'+s.id+'"')}${mini('delete','bin','删除场次','data-id="'+s.id+'"')}</div></div>`
}
function journalHTML(rows){
 let last=''
 return '<div class="journal">'+rows.map(s=>{
  const f=film(s.film),m=s.date.slice(5,7)
  const head=m!==last?`<h3>${+m} 月 <small> / 2026</small></h3>`:''
  last=m
  return head+`<article><button data-film="${f.id}">${poster(f,'loading="lazy"')}<span class="info"><strong>${esc(f.zh)}</strong><span lang="ja">${esc(f.ja)}</span></span></button>${ticket(s)}</article>`
 }).join('')+'</div>'
}
function details(id){
 const f=film(id)
 if(!f)return
 const shows=db?.shows.filter(s=>s.film===id).sort(byDate)
 modal(`<div class="filmModal"><aside>${poster(f)}</aside><section><div class="overline">2026 &nbsp; / &nbsp; ${f.count} 场</div>
 <h2 id="modalTitle">${esc(f.zh)}${f.provisional?'<small>暂译</small>':''}</h2><p lang="ja">${esc(f.ja)}</p>
 ${db?shows.map(ticket).join(''):`<div class="chips">${badges(f.formats.length?f.formats:['普通场'])}</div><div class="gate">${ico('lock',17)}<span>解锁后可查看时间、影院和座位</span><button data-do="unlock">解锁</button></div>`}
 </section></div>`,'wide')
}
function stats(){
 const s=view.summary,peak=Math.max(...s.months,1)
 const sorted=view.catalog.filter(f=>f.count>1).sort((a,b)=>b.count-a.count)
 $('#results').innerHTML=`<div class="statGrid">
 <section class="months"><h3>每月观影 <small>场次</small></h3>
 <div class="chart">${s.months.map((n,i)=>`<div><b>${n}</b><i class="${peak===n?'peak':''}" style="height:${Math.round(100*n/peak)}%"></i><span>${i+1}月</span></div>`).join('')}</div></section>
 <section class="totals">${[[Math.floor(s.duration/60)+'<small> 小时 </small>'+s.duration%60+'<small> 分</small>','累计放映时长（含映前时间）'],[s.tickets,'电影票'],[s.together,'多人同行场次']].map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('')}</section>
 <section><h3>特殊放映 <small>同一场可含多种制式</small></h3>${Object.entries(s.byFormat).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<button data-format="${esc(k)}" class="line"><strong>${esc(k)}</strong><i style="width:${100*n/Math.max(...Object.values(s.byFormat))}%"></i>${n} 场</button>`).join('')||'暂无记录'}</section>
 <section><h3>重温的电影</h3>${sorted.map(f=>`<button class="again" data-film="${f.id}">${poster(f)}<span>${esc(f.zh)}</span><b>× ${f.count}</b></button>`).join('')||'暂无记录'}</section></div>`
}
function changePage(p,filter=''){
 page=p;query=order=month=venue=kind='';format=filter;render()
}


function askKey(){
 modal(`<div class="dialogbody"><div class="medallion">${ico('lock',24)}</div><h2 id="modalTitle">解锁私密场次</h2><p>打开保存在本地的私密入口，或在这里粘贴私密链接。解密在本机完成，刷新页面后自动锁定。</p>
 <form id="keyform"><label>私密链接或密钥<input type="password" id="secret" placeholder="粘贴私密链接" autocomplete="off" required></label><p role="alert" id="error"></p><button class="primary">解锁记录</button></form></div>`)
 $('#keyform').onsubmit=async e=>{
  e.preventDefault()
  try{await unlock($('#secret').value.trim().split('#key=').pop())}
  catch{$('#error').textContent='未能解锁，请检查链接是否完整。'}
 }
}
async function unlock(raw){
 const k=await importKey(raw)
 let content=await unseal(original.vault,k)
 let warning=''
 try{
  const local=JSON.parse(localStorage.getItem(localName))
  if(local&&local.box!==original.vault.box){
   if(local.parent===original.vault.iv){
    content=await unseal(local,k)
    changed=true
   }else warning='发布版本已变化，旧的本地修改未自动应用。可在数据管理中恢复。'
  }
 }catch{warning='本地存档不可用，已打开发布版本。'}
 key=k;db=content;view=summarize(db)
 box.close();box.innerHTML=''
 changePage('diary')
 if(warning)toast(warning)
}
function lock(){
 db=key=undo=null;changed=false;view=original
 box.close();box.innerHTML='';$('#banner').innerHTML='';$('#toast').hidden=true
 changePage('wall');toast('已锁定私密记录')
}
const field=(label,name,value,extra='',type='text')=>`<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" ${extra} required></label>`
function edit(id){
 const row=db.shows.find(s=>s.id===id)
 const f=row?film(row.film):{}
 const venues=[...new Set(db.shows.map(s=>s.venue))]
 modal(`<div class="dialogbody"><h2 id="modalTitle">${row?'修改':'新增'}场次</h2>
 <form id="editform">
 ${row?'':`<label>影片<select name="pick">${opts([['','添加新电影'],...view.catalog.map(x=>[x.id,x.zh])],'')}</select></label>`}
 <div id="filmFields">
 ${field('中文片名','zh',f.zh,'maxlength="100"')}
 ${field('日本官网片名','ja',f.ja,'maxlength="160"')}
 <label>日版海报路径或 HTTPS 图片网址<input name="poster" value="${esc(f.poster)}" maxlength="1200" placeholder="https://…"></label>
 <label class="check"><input type="checkbox" name="provisional" ${f.provisional?'checked':''}>中文片名为暂译</label>
 ${row&&f.count>1?'<small>修改片名或海报会同步到同一部电影的所有场次。</small>':''}
 </div>
 ${field('观影日期（日本时间）','date',row?.date,'min="2026-01-01" max="2026-12-31"','date')}
 <div class="pair">${field('开始','start',row?.start,'','time')}${field('结束（可跨日）','end',row?.end,'','time')}</div>
 ${field('影院','venue',row?.venue,'list="venues" maxlength="90"')}<datalist id="venues">${opts(venues,'')}</datalist>
 <div class="pair">${field('影厅号','screen',row?.screen,'maxlength="20"')}${field('座位 · 多人用逗号分隔','seats',row?.seats.join(', '),'placeholder="F11, F12" maxlength="150"')}</div>
 <label>放映制式与其他标签<input name="tags" maxlength="150" value="${esc(row?.tags.join(', '))}" placeholder="IMAX 激光, 字幕"></label>
 <p id="error" role="alert"></p>
 <div class="actions"><button type="button" data-do="close" class="secondary">取消</button><button type="submit" class="primary">保存到本机</button></div>
 </form></div>`,'editor')
 const form=$('#editform')
 if(!row)form.elements.pick.onchange=e=>{
  $('#filmFields').hidden=!!e.target.value
  for(const i of $$('#filmFields input'))i.disabled=!!e.target.value
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  const data=Object.fromEntries(new FormData(form))
  const err=msg=>$('#error').textContent=msg
  const next=structuredClone(db)
  const movieId=row?.film||data.pick||crypto.randomUUID()
  if(!data.pick){
   const {zh,ja,poster}=data
   if(!zh.trim()||!ja.trim())return err('请填写两种片名。')
   if(poster&&safePoster(poster)==='mark.svg')return err('请使用 HTTPS 图片地址或原有海报路径。')
   const movie={id:movieId,zh:zh.trim(),ja:ja.trim(),poster:poster||'mark.svg',provisional:!!data.provisional}
   if(row)Object.assign(next.films.find(m=>m.id===movieId),movie)
   else next.films.push(movie)
  }
  const split=s=>[...new Set(s.split(/[,，、]/).map(x=>x.trim()).filter(Boolean))]
  const seats=split(data.seats.normalize('NFKC').toUpperCase().replace(/[\s-]/g,''))
  if(!seats.length||!data.venue.trim()||!data.screen.trim())return err('请填写影院、影厅和座位。')
  const item={id:row?.id||crypto.randomUUID(),film:movieId,date:data.date,start:data.start,end:data.end,venue:data.venue.trim(),screen:data.screen.trim(),seats,tags:split(data.tags)}
  if(!minutes(item))return err('请检查开始和结束时间。')
  if(next.shows.some(s=>s.id!==item.id&&s.date===item.date&&s.start===item.start&&s.venue===item.venue&&s.screen===item.screen))return err('这个场次已存在，请在原场次中追加座位。')
  if(row)Object.assign(next.shows.find(s=>s.id===id),item)
  else next.shows.push(item)
  await commit(next,'场次已保存')
 }
}
function del(id){
 const s=db.shows.find(s=>s.id===id)
 modal(`<div class="dialogbody"><h2 id="modalTitle">删除这场观影记录？</h2><h3>${esc(film(s.film).zh)}</h3><p>${esc(s.date)} · ${esc(s.start)}<br>${esc(s.venue)} · ${esc(s.seats.join(' / '))}</p><p>将从本机片单和统计中移除本场。影院官网的记录不会改变。</p><div class="actions"><button class="secondary" data-do="close">取消</button><button class="danger" id="confirm">确认删除</button></div></div>`)
 $('#confirm').onclick=()=>{
  const next=structuredClone(db)
  next.shows=next.shows.filter(x=>x.id!==id)
  next.films=next.films.filter(f=>next.shows.some(s=>s.film===f.id))
  commit(next,'已删除本场')
 }
}
async function commit(next,msg,saveUndo=true){
 if(working||!key||!next)return
 working=true
 try{
  const k=key,enc=await seal(next,k)
  if(key!==k)return
  localStorage.setItem(localName,JSON.stringify({...enc,parent:original.vault.iv}))
  undo=saveUndo?db:null;db=next;changed=true;view=summarize(db)
  box.close();box.innerHTML='';changePage(page);toast(msg,saveUndo)
 }catch{alert('当前浏览器无法保存加密记录，请确认已允许本站使用本地存储。')}
 finally{working=false}
}
function manage(){
 const saved=localStorage.getItem(localName)
 modal(`<div class="dialogbody"><h2 id="modalTitle">数据管理</h2>
 <h3>本机修改</h3><p>修改只保存在当前浏览器。清除网站数据前请先导出备份。用同一个私密链接打开备份。</p>
 <button class="primary" id="download">${ico('save')}导出 archive.json</button>
 <h3>更新公开页面</h3><p>导出文件包含公开的片名、海报路径、制式和统计，以及加密的场次。把文件上传到仓库根目录并提交，Pages 会自动更新。请勿上传私密入口或密钥。</p>
 <a href="https://github.com/silverbullet522/cinema-2026/upload/main" target="_blank" rel="noopener noreferrer">前往 GitHub 上传 ↗</a>
 <h3>恢复存档</h3>
 <label>选择已导出的 archive.json<input id="restore" type="file" accept=".json"></label>
 ${saved?'<button id="old" class="secondary">读入本地存档</button>':''}
 <button id="revert" class="secondary">还原为已发布版本</button><p id="error" role="alert"></p></div>`)
 $('#download').onclick=async()=>{
  const vault=await seal(db,key)
  const file=new Blob([JSON.stringify({version:1,...summarize(db),vault},null,1)],{type:'application/json'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(file);a.download='archive.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 async function restore(read){
  try{
   const data=await unseal(await read(),key)
   if(confirm('要用选定的存档替换当前浏览器中的修改吗？'))await commit(data,'已恢复存档')
  }catch{$('#error').textContent='无法解密。请检查文件和私密链接是否匹配。'}
 }
 $('#restore').onchange=e=>restore(async()=>JSON.parse(await e.target.files[0].text()).vault)
 if(saved)$('#old').onclick=()=>restore(()=>JSON.parse(saved))
 $('#revert').onclick=async()=>{
  if(!confirm('还原为已发布版本会清除本机修改，确认继续？'))return
  const next=await unseal(original.vault,key)
  localStorage.removeItem(localName);changed=false;db=next;view=summarize(next)
  undo=null;box.close();changePage('diary');toast('已还原')
 }
}
$('#logo').onclick=()=>{changePage('wall');window.scrollTo(0,0)}
$('#top').onclick=()=>window.scrollTo({top:0,behavior:'smooth'})
$('#access').onclick=()=>db?manage():askKey()
box.onclick=e=>{if(e.target===box){const r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close()}}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||!view)return
 const d=b.dataset,a=d.do
 if(d.page)changePage(d.page)
 if(d.film)details(d.film)
 if(d.format){changePage('wall',d.format);$('#toolbar').scrollIntoView()}
 if(a==='prev'||a==='next'||d.slide!=null){
  slide=d.slide!=null?+d.slide:(slide+(a==='prev'?-1:1)+covers.length)%covers.length
  hero()
 }
 if(['grid','list'].includes(a)){mode=a;render()}
 if(a==='reset')changePage(page)
 if(a==='close')box.close()
 if(a==='unlock')askKey()
 if(!db)return
 if(a==='lock')lock()
 if(a==='manage')manage()
 if(a==='edit'||a==='add')edit(d.id)
 if(a==='delete')del(d.id)
 if(a==='undo'&&undo)commit(undo,'已撤销',false)
})
async function start(){
 let secret=new URLSearchParams(location.hash.slice(1)).get('key')
 if(location.hash)history.replaceState(null,'',location.pathname+location.search)
 try{
  const res=await fetch('./archive.json',{cache:'no-cache'})
  if(!res.ok)throw Error()
  original=await res.json()
  view=original
  changePage('wall')
 }catch{
  $('#results').innerHTML='<p>片单加载失败。请检查网络，<a href="./">重新载入</a>。</p>'
  return
 }
 if(secret){
  try{await unlock(secret)}catch{askKey();$('#error').textContent='未能解锁，请检查私密链接或浏览器环境。'}
  secret=null
 }
}
start()

