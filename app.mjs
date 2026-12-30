import {summarize,formats,minutes,seal,unseal,importKey} from './model.mjs?v=2'
import {desktop,deviceKey,latest,publish,openCloud,SyncError} from './sync.mjs?v=2'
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
const langs=new URLSearchParams(location.search)
let ja=langs.get('lang')==='ja'
try{if(!langs.has('lang'))ja=localStorage.getItem('cinelog-lang')==='ja'}catch{}
const tr=(zh,jp)=>ja?jp:zh
const title=f=>ja?f.ja:(f.zh||f.ja)
const titleHTML=f=>'<strong>'+esc(title(f))+'</strong>'+(!ja&&f.zh?'<span lang="ja">'+esc(f.ja)+'</span>':'')
const terms={'其他制式':'その他','特别场':'特別上映','普通场':'通常上映','IMAX 激光 GT':'IMAX レーザー GT','IMAX 激光':'IMAX レーザー','中英字幕':'中国語・英語字幕','4K 修复':'4K リマスター'}
const term=t=>ja&&Object.hasOwn(terms,t)?terms[t]:t
const canonical=t=>Object.entries(terms).find(([,v])=>v===t)?.[0]||t
function language(){
 document.documentElement.lang=tr('zh-CN','ja')
 document.title=tr('映记 · 2026 观影手记','映記 · 2026 映画鑑賞記録')
 $('#logo span').textContent=tr('映记','映記')
 $('#logo').setAttribute('aria-label',tr('映记首页','映記トップ'))
 $('nav').setAttribute('aria-label',tr('页面','メニュー'))
 $$('nav button').forEach((el,i)=>el.textContent=tr(['电影墙','年度统计','场次记录'][i],['作品一覧','年間統計','鑑賞履歴'][i]))
 $('h1').innerHTML='<em>2026</em> '+tr('观影手记','映画鑑賞記録')
 $('footer span').textContent=tr('映记','映記')+'  /  CINELOG  2026'
 $('#top').textContent=tr('回到顶部 ↑','トップへ ↑')
 $('#language').textContent=tr('日本語','中文')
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
const covers=['m02','m06','m25','m07','m22']
function hero(){
 const s=view.summary
 $('#metrics').innerHTML=[[s.count,tr('观影场次','鑑賞回数')],[view.catalog.length,tr('不同电影','作品数')],[s.venues,tr('到访影院','映画館数')],[s.special,tr('特殊场次','特別上映')]].map(([num,t])=>`<div><b>${num}</b><span>${t}</span></div>`).join('')
 const f=film(covers[slide])
 $('#still').src='img/cover'+slide+'.webp'
 $('#caption').innerHTML=f?`<button data-film="${f.id}">${ico('frame',16)} ${esc(title(f))}</button>`:''
 $('#orbit').innerHTML=mini('prev','left',tr('上一张剧照','前の場面写真'))+covers.map((x,i)=>`<button data-slide="${i}" aria-label="${tr('第 '+(i+1)+' 张剧照','場面写真 '+(i+1))}" aria-pressed="${i===slide}"><i></i></button>`).join('')+mini('next','right',tr('下一张剧照','次の場面写真'))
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
const safePoster=s=>/^(img\/m\d+\.webp$|https:\/\/)/.test(s)?s:'mark.svg'
function poster(f,extra=''){
 return `<img src="${esc(safePoster(f.poster))}" alt="${esc(f.ja)} ${tr('日本版海报','日本版ポスター')}" ${extra}>`
}
document.addEventListener('error',e=>{
 if(e.target.tagName==='IMG'&&!e.target.src.endsWith('mark.svg')){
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
 hero()
 $$('nav button').forEach(b=>{
  if(b.dataset.page===page)b.setAttribute('aria-current','page')
  else b.removeAttribute('aria-current')
  if(b.dataset.page==='diary')b.hidden=!db
 })
 $('#access').innerHTML=ico(db?'open':'lock',16)+(db?tr('已解锁','ロック解除済み'):tr('私密入口','ロック解除'))
 $('#access').setAttribute('aria-label',$('#access').textContent)
 $('#access').classList.toggle('active',!!db)
 banner()
 if(page==='year'){
  $('#toolbar').innerHTML=`<h2>${tr('年度统计','年間統計')}</h2>`
  $('#filters').innerHTML=''
  stats()
  return
 }
 const diary=page==='diary'
 const orders=diary?[['',tr('最新在前','新しい順')],['old',tr('最早在前','古い順')]]:[['',tr('默认排序','標準順')],['most',tr('观看次数','鑑賞回数順')],...(ja?[]:[['name','中文片名']]),['jname',tr('日文片名','作品名順')]]
 $('#toolbar').innerHTML=`<h2>${diary?tr('场次记录','鑑賞履歴'):tr('年度片单','年間作品リスト')} <small id="count"></small></h2>
 <div class="controls"><label class="search">${ico('find',17)}<input id="query" type="search" value="${esc(query)}" placeholder="${diary?tr('搜索片名、影院或座位','作品名・映画館・座席で検索'):tr('搜索中文或日文片名','作品名で検索')}" aria-label="${tr('搜索','検索')}"></label>
 ${choice('format',tr('放映制式','上映形式'),[['',tr('全部制式','全形式')],'IMAX','4DX','ScreenX','Dolby','4K','特别场','其他制式',['regular','普通场']],format)}
 ${choice('order',tr('排序方式','並び順'),orders,order,'sort')}
 ${diary?`<button class="primary" data-do="add">${ico('plus')}${tr('新增场次','記録を追加')}</button>`:`<div class="switch">${mini('grid','grid',tr('海报视图','ポスター表示'),'aria-pressed="'+(mode==='grid')+'"')}${mini('list','list',tr('列表视图','リスト表示'),'aria-pressed="'+(mode==='list')+'"')}</div>`}</div>`
 $('#filters').innerHTML=diary?choice('venue',tr('影院','映画館'),[['',tr('全部影院','全映画館')],...new Set(db.shows.map(s=>s.venue))],venue)+choice('month',tr('月份','月'),[['',tr('全部月份','すべての月')],...Array.from({length:12},(_,i)=>[''+(i+1),(i+1)+' 月'])],month)+choice('kind',tr('观影人数','人数'),[['',tr('全部人数','人数指定なし')],['multi',tr('多人同行','複数人')],['solo',tr('单人观影','ひとり')]],kind):''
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
  rows=db.shows.filter(s=>matches(film(s.film),s)&&(!venue||s.venue===venue)&&(!month||+s.date.slice(5,7)===+month)&&(!kind||(kind==='multi'?s.seats.length>1:s.seats.length===1))).sort(byDate)
  if(order==='old')rows.reverse()
 }else{
  rows=view.catalog.filter(f=>matches(f))
  if(order==='most')rows.sort((a,b)=>b.count-a.count)
  if(order==='name')rows.sort((a,b)=>a.zh.localeCompare(b.zh,'zh-CN'))
  if(order==='jname')rows.sort((a,b)=>a.ja.localeCompare(b.ja,'ja'))
 }
 $('#count').textContent=rows.length
 $('#results').innerHTML=!rows.length?`<div class="empty">${ico('find',30)}<h3>${tr(journal?'没有符合条件的场次':'没有符合条件的电影','該当する記録がありません')}</h3><button class="secondary" data-do="reset">${tr('清除筛选','絞り込みを解除')}</button></div>`:journal?journalHTML(rows):`<div class="films ${mode}">${rows.map(card).join('')}</div>`
}
function card(f,i){
 const tags=f.formats.filter(t=>!['其他制式','特别场'].includes(t))
 const label=tags.length? ['IMAX','4DX','ScreenX','Dolby','4K'].find(t=>tags.includes(t)):null
 return `<button class="card" data-film="${f.id}"><span class="poster">${poster(f,i>11?'loading="lazy"':'')}
 ${label?`<span class="stamp">${badges([label])}</span>`:''}
 ${f.count>1?`<span class="repeat">${ico('repeat',13)}${f.count}${tr(' 刷','回')}</span>`:''}</span>
 <span class="info">${titleHTML(f)}</span>
 <span class="details">${badges(f.formats)}<b>${f.count}${tr(' 场','回')}</b>${ico('right')}</span></button>`
}
function ticket(s){
 return `<div class="ticket">
 <div class="when"><time>${esc(s.date.replaceAll('-','.'))}</time> <span>${esc(s.start)} – ${s.end?(s.end<=s.start?tr('次日 ','翌日 '):'')+esc(s.end):tr('未记录','終了時刻不明')}</span></div>
 <div class="where">${ico('pin',15)}<span lang="ja">${esc(s.venue)}</span></div>
 <div class="seats">${ico('ticket',16)} ${/^\d+$/.test(s.screen)?tr(esc(s.screen)+' 号厅','スクリーン '+esc(s.screen)):esc(s.screen)} <span>·</span> ${s.seats.map(esc).join(' / ')}
 ${s.seats.length>1?`<strong>${ico('people',15)} ${s.seats.length}${tr(' 人同行','人で鑑賞')}</strong>`:''}</div>
 <div class="chips">${badges(s.tags.length?s.tags:['普通场'])}${s.ticket?'<span class="tag">'+esc(s.ticket)+'</span>':''}</div>
 <div class="editbar">${mini('edit','edit',tr('修改场次','鑑賞記録を編集'),'data-id="'+s.id+'"')}${mini('delete','bin',tr('删除场次','鑑賞記録を削除'),'data-id="'+s.id+'"')}</div></div>`
}
function journalHTML(rows){
 let last=''
 return '<div class="journal">'+rows.map(s=>{
  const f=film(s.film),m=s.date.slice(5,7)
  const head=m!==last?`<h3>${+m} 月 <small> / 2026</small></h3>`:''
  last=m
  return head+`<article><button data-film="${f.id}">${poster(f,'loading="lazy"')}<span class="info">${titleHTML(f)}</span></button>${ticket(s)}</article>`
 }).join('')+'</div>'
}
function details(id){
 const f=film(id)
 if(!f)return
 const shows=db?.shows.filter(s=>s.film===id).sort(byDate)
 modal(`<div class="filmModal"><aside>${poster(f)}</aside><section><div class="overline">2026 &nbsp; / &nbsp; ${f.count}${tr(' 场','回')}</div>
 <h2 id="modalTitle">${esc(title(f))}${!ja&&f.provisional?'<small>暂译</small>':''}</h2>${ja||!f.zh?'':'<p lang="ja">'+esc(f.ja)+'</p>'}
 ${db?shows.map(ticket).join(''):`<div class="chips">${badges(f.formats.length?f.formats:['普通场'])}</div><div class="gate">${ico('lock',17)}<span>${tr('解锁后可查看时间、影院和座位','ロックを解除すると日時・映画館・座席を確認できます')}</span><button data-do="unlock">${tr('解锁','解除')}</button></div>`}
 </section></div>`,'wide')
}
function stats(){
 const s=view.summary,peak=Math.max(...s.months,1)
 const sorted=view.catalog.filter(f=>f.count>1).sort((a,b)=>b.count-a.count)
 $('#results').innerHTML=`<div class="statGrid">
 <section class="months"><h3>${tr('每月观影','月別の鑑賞回数')} <small>${tr('场次','回数')}</small></h3>
 <div class="chart">${s.months.map((n,i)=>`<div><b>${n}</b><i class="${peak===n?'peak':''}" style="height:${Math.round(100*n/peak)}%"></i><span>${i+1}月</span></div>`).join('')}</div></section>
 <section class="totals">${[[Math.floor(s.duration/60)+'<small> '+tr('小时','時間')+' </small>'+s.duration%60+'<small> 分</small>',tr('累计放映时长（含映前时间）','合計上映時間（予告編等を含む）')+(s.unknown?tr(' · 未计 '+s.unknown+' 场',' · 終了時刻不明の'+s.unknown+'回を除く'):'')],[s.tickets,tr('电影票','チケット枚数')],[s.together,tr('多人同行场次','複数人で鑑賞した回数')]].map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('')}</section>
 <section><h3>${tr('特殊放映','特別上映')} <small>${tr('同一场可含多种制式','同じ回を複数の形式で集計')}</small></h3>${Object.entries(s.byFormat).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<button data-format="${esc(k)}" class="line"><strong>${esc(term(k))}</strong><i style="width:${100*n/Math.max(...Object.values(s.byFormat))}%"></i>${n}${tr(' 场','回')}</button>`).join('')||tr('暂无记录','記録がありません')}</section>
 <section><h3>${tr('重温的电影','繰り返し観た作品')}</h3>${sorted.map(f=>`<button class="again" data-film="${f.id}">${poster(f)}<span>${esc(title(f))}</span><b>× ${f.count}</b></button>`).join('')||tr('暂无记录','記録がありません')}</section></div>`
}
function changePage(p,filter=''){
 page=p;query=order=month=venue=kind='';format=filter;render()
}


function askKey(){
 modal(`<div class="dialogbody"><div class="medallion">${ico('lock',24)}</div><h2 id="modalTitle">${tr('解锁私密场次','鑑賞履歴のロックを解除')}</h2><p>${tr('打开保存在本地的私密入口，或在这里粘贴私密链接。解密在本机完成，刷新页面后自动锁定。','専用リンクを開くか、ここに貼り付けてください。この端末で復号し、ページを再読み込みするとロックされます。')}</p>
 <form id="keyform"><label>${tr('私密链接或密钥','専用リンクまたは鍵')}<input type="password" id="secret" placeholder="${tr('粘贴私密链接','リンクを貼り付ける')}" autocomplete="off" required></label><p role="alert" id="error"></p><button class="primary">${tr('解锁记录','ロック解除')}</button></form></div>`)
 $('#keyform').onsubmit=async e=>{
  e.preventDefault()
  try{await unlock($('#secret').value.trim().split('#key=').pop())}
  catch{$('#error').textContent=tr('未能解锁，请检查链接是否完整。','リンクを確認して再度お試しください。')}
 }
}
const tokenName='cinelog-2026-device-token'
let device,token='',state='ready',pending=null,remoteBusy=false,refreshAt=0,retryTimer,failures=0
const connected=()=>desktop||!!token
const strings={
 ready:['私密视图 · 日本时间','プライベート表示 · 日本時間'],
 checking:['正在读取 GitHub','GitHub から取得中'],
 saving:['正在同步到 GitHub…','GitHub に保存中…'],
 ok:['已同步到 GitHub','GitHub と同期済み'],
 read:['已读取 GitHub · 可启用自动同步','GitHub から取得済み · 自動同期を設定できます'],
 pending:['已在本机加密保存 · 待同步','この端末に暗号化して保存済み · 同期待ち'],
 offline:['网络暂不可用，稍后自动重试','接続できません。自動的に再試行します'],
 limit:['GitHub 请求受限，稍后重试','GitHub の利用制限中です。後で再試行します'],
 auth:['GitHub 未授权或无写入权限','GitHub の認証または書き込み権限をご確認ください'],
 invalid:['无法验证云端存档，已停止写入','サーバーのデータを確認できないため保存を停止しました'],
 conflict:['有冲突，已保留两边的记录','変更が競合しました。両方の記録を保持しています'],
 race:['云端有更新，正在重试','更新があったため再試行します'],
 stale:['另一个标签页有修改，请重新解锁','別のタブで変更されました。再度ロックを解除してください'],
 local:['无法读取此浏览器中的修改，已暂停同步','この端末の記録を読み込めないため同期を停止しました']
}
function statusText(){return tr(...strings[state])}
function banner(){
 const el=$('#banner')
 el.hidden=!db
 if(!db){el.innerHTML='';return}
 const problem=['stale','local','conflict','auth','invalid','offline','limit'].includes(state)
 el.classList.toggle('success',state==='ok')
 el.classList.toggle('warning',problem)
 const action=state==='conflict'?tr('处理冲突','競合を解決'):connected()?tr('同步设置','同期設定'):tr('开启自动同步','自動同期を設定')
 el.innerHTML=`<span role="status">${ico('open',15)}${esc(statusText())}${changed&&problem?tr(' · 修改未上传',' · 未送信'):''}</span>
 <div><button data-do="manage">${action}</button><button data-do="refresh" ${remoteBusy?'disabled':''}>${ico('repeat',15)}${tr('刷新','更新')}</button><button data-do="lock">${tr('锁定','ロック')}</button></div>`
}
function showState(s){state=s;banner()}
function draftNow(){return JSON.parse(localStorage.getItem(localName))}
function currentDraft(){return (draftNow()?.iv||null)===(pending?.iv||null)}
function updateView(records){
 db=records;view=summarize(db)
 if(venue&&!db.shows.some(s=>s.venue===venue))venue=''
 if(!box.open)render()
}
function retry(e){
 const reason=e instanceof SyncError?e.message:'offline'
 showState(reason)
 if(['race','offline','limit'].includes(reason)){
  clearTimeout(retryTimer)
  retryTimer=setTimeout(()=>synchronize(),reason==='limit'?120000:Math.min(120000,4000*2**failures++))
 }
}
async function synchronize(){
 if(!db||remoteBusy||working||state==='local'||state==='stale')return
 if(box.open){clearTimeout(retryTimer);retryTimer=setTimeout(synchronize,10000);return}
 const k=key
 clearTimeout(retryTimer)
 remoteBusy=true
 const saving=changed&&connected()
 showState(saving?'saving':'checking')
 try{
  if(!currentDraft())throw new SyncError('stale')
  if(saving){
   const saved=pending
   const {archive,records}=await publish({token,key:k,draft:saved,onCurrent:()=>key===k&&currentDraft()})
   if(k!==key)return
   if(!currentDraft())throw new SyncError('stale')
   if(JSON.stringify(records)!==JSON.stringify(db))undo=null
   original=archive;localStorage.removeItem(localName)
   pending=null;changed=false
   updateView(records)
   showState('ok')
  }else{
   const {data}=await latest(token)
   const content=await openCloud(data,k)
   if(k!==key)return
   if(!currentDraft())throw new SyncError('stale')
   if(!changed&&original.vault.iv!==data.vault.iv){
    if(box.open){showState('ready');return}
    original=data;undo=null;updateView(content)
   }
   showState(changed?'pending':connected()?'ok':'read')
  }
  failures=0;refreshAt=Date.now()
 }catch(e){if(k===key)retry(e)}
 finally{if(k===key){remoteBusy=false;banner()}}
}
function autoRefresh(){
 if(!db||box.open||document.hidden||remoteBusy||working||['conflict','invalid','auth','stale','local'].includes(state))return
 if(changed&&!connected())return
 if(Date.now()-refreshAt>(connected()?30000:120000))synchronize()
}
window.addEventListener('online',autoRefresh)
document.addEventListener('visibilitychange',autoRefresh)
setInterval(autoRefresh,30000)
window.addEventListener('storage',e=>{
 if(!db)return
 if(e.key===localName){
  if(!currentDraft())showState('stale')
  else if(!e.newValue&&!pending){
   refreshAt=0
   showState('ready')
   if(!box.open)synchronize()
  }
 }
 if(e.key===tokenName&&!e.newValue){token='';showState(changed?'pending':'read')}
})
async function unlock(raw){
 const k=await importKey(raw)
 let content=await unseal(original.vault,k)
 device=await deviceKey(raw)
 let warning=''
 state='ready';pending=null;changed=false;token=''
 try{
  const local=draftNow()
  if(local&&local.box!==original.vault.box){
   content=await unseal(local,k)
   pending=local;changed=true
   if(!local.base&&local.parent===original.vault.iv)pending.base=original.vault
   else if(!local.base){
    try{
     const old=await latest('',true)
     if(old.data.vault.iv===local.parent)pending.base=old.data.vault
    }catch{} // Without a verified common base, the conflict dialog protects both versions.
   }
  }else if(local)localStorage.removeItem(localName)
 }catch{state='local'}
 try{
  const stored=localStorage.getItem(tokenName)
  if(!desktop&&stored)token=await unseal(JSON.parse(stored),device)
 }catch{warning=tr('请在同步设置中重新授权','同期設定から再認証してください')}
 key=k;db=content;view=summarize(db)
 box.close();box.innerHTML=''
 changePage('diary')
 if(warning)toast(warning)
 synchronize()
}
function lock(){
 clearTimeout(retryTimer)
 db=key=device=undo=pending=null;changed=false;token='';view=original;remoteBusy=false
 box.close();box.innerHTML='';$('#banner').innerHTML='';$('#toast').hidden=true
 changePage('wall');toast(tr('已锁定私密记录','ロックしました'))
}
box.addEventListener('close',()=>{
 if(db&&!working&&!remoteBusy&&!box.open&&state==='ready')autoRefresh()
})
async function commit(next,msg,saveUndo=true){
 if(working||!key||!next)return
 if(remoteBusy){alert(tr('正在同步，请稍后再保存。','同期中です。少し待ってから保存してください。'));return}
 if(['local','stale'].includes(state)||!currentDraft()){alert(tr('请重新解锁，以免覆盖另一个标签页的修改。','再度ロックを解除してから保存してください。'));return}
 working=true
 try{
  const k=key,enc=await seal(next,k)
  if(key!==k)return
  if(!currentDraft())throw new SyncError('stale')
  const draft={...enc,parent:pending?.parent||original.vault.iv,base:pending?.base||original.vault}
  localStorage.setItem(localName,JSON.stringify(draft))
  pending=draft;undo=saveUndo?db:null;changed=true
  box.close();box.innerHTML='';state='pending'
  updateView(next)
  toast(msg,saveUndo)
 }catch(e){
  alert(e instanceof SyncError?tr(...strings.stale):tr('无法保存，请检查本地存储。','端末に保存できません。ブラウザの設定をご確認ください。'))
  return
 }finally{working=false}
 if(connected())synchronize()
 else manage()
}
const issueToken='https://github.com/settings/personal-access-tokens/new?name=CineLog-2026&target_name=silverbullet522&contents=write&expires_in=90'
function manage(){
 const stored=localStorage.getItem(tokenName)
 const saved=changed
 const busy=remoteBusy||working
 const modeLabel=desktop?tr('已使用这台电脑的 Git 登录','このパソコンの Git で認証'):connected()?tr('此浏览器已连接','このブラウザは接続済み'):tr('在此浏览器开启自动同步','このブラウザで自動同期を設定')
 const connect=`<form id="connect">
 <p>${tr('只需在编辑设备上授权。查看记录无需令牌。','編集する端末でのみ認証が必要です。閲覧にはトークンは不要です。')}</p>
 <a href="${issueToken}" target="_blank" rel="noopener noreferrer">${tr('在 GitHub 创建细粒度令牌 ↗','GitHub で Fine-grained token を作成 ↗')}</a>
 <p>${tr('选择 Only select repositories，仅勾选 cinema-2026。将 Contents 设为 Read and write。无需其他权限。','Only select repositories で cinema-2026 のみを選び、Contents を Read and write に設定してください。')}</p>
 <label>${tr('GitHub 令牌','GitHub トークン')}<input type="password" name="pat" placeholder="github_pat_…" autocomplete="off" required></label>
 <label class="check"><input type="checkbox" name="remember" checked>${tr('在此浏览器加密记住令牌','このブラウザに暗号化して保存')}</label>
 <button class="primary" ${busy?'disabled':''}>${tr('连接并自动同步','接続して自動同期')}</button></form>`
 modal(`<div class="dialogbody"><h2 id="modalTitle">${tr('同步与备份','同期とバックアップ')}</h2>
 <h3>${modeLabel}</h3><p class="syncmessage">${esc(statusText())}</p>
 ${state==='conflict'?`<p>${tr('两台设备更改了同一条记录。请先导出本机备份，再选择保留哪个版本。','同じ記録に別の変更があります。先に端末のバックアップを保存してから、残す版を選択してください。')}</p>
 <button class="secondary" id="useCloud">${tr('采用云端版本','クラウド版を使う')}</button><button class="secondary" id="useLocal">${tr('用本机完整版本覆盖云端','端末の全記録で上書き')}</button>`:''}
 ${!desktop&&(!connected()||state==='auth')?connect:''}
 ${!desktop&&(stored||token)?`<button id="disconnect" class="secondary">${tr('在此浏览器断开','接続を解除')}</button>`:''}
 ${connected()&&!busy&&state!=='conflict'?`<button id="again" class="primary">${tr('立即同步','今すぐ同期')}</button>`:''}
 <p id="error" role="alert"></p>
 <p>${tr('保存、删除和撤销会自动更新公开片单与统计。场次详情在本机加密后上传。令牌只用于向 GitHub 认证，过期后请重新连接。','保存・削除・元に戻す操作は公開リストと統計に反映されます。鑑賞記録は端末で暗号化して送信します。トークンは GitHub 認証専用です。期限切れの際は再接続してください。')}</p>
 <details><summary>${tr('加密备份与恢复','暗号化バックアップと復元')}</summary>
 <button class="secondary" id="download">${ico('save')}${tr('导出加密备份','バックアップを保存')}</button>
 <label>${tr('从 archive.json 恢复','archive.json から復元')}<input id="restore" type="file" accept=".json"></label>
 ${saved?`<button id="revert" class="secondary">${tr('放弃未同步修改','未送信の変更を破棄')}</button>`:''}
 </details></div>`)
 const error=txt=>{if($('#error'))$('#error').textContent=txt}
 if($('#connect'))$('#connect').onsubmit=async e=>{
  e.preventDefault()
  if(remoteBusy||working)return
  const form=e.target,k=key,pat=form.elements.pat.value.trim()
  if(!/^github_pat_[a-zA-Z0-9_]+$/.test(pat)){error(tr('请使用细粒度令牌。','Fine-grained token を使用してください。'));return}
  form.querySelector('button').disabled=true
  try{
   const {data}=await latest(pat)
   await openCloud(data,k)
   const secret=form.elements.remember.checked?await seal(pat,device):null
   if(k!==key||!box.open||!form.isConnected)return
   if(secret)localStorage.setItem(tokenName,JSON.stringify(secret))
   else localStorage.removeItem(tokenName)
   token=pat;form.reset();box.close();box.innerHTML=''
   await synchronize()
  }catch{error(tr('连接失败，请检查令牌、仓库权限和网络。','接続できません。トークン、権限、ネットワークをご確認ください。'))}
  finally{form.querySelector('button').disabled=false}
 }
 if($('#disconnect'))$('#disconnect').onclick=()=>{
  token='';localStorage.removeItem(tokenName);clearTimeout(retryTimer)
  box.close();showState(changed?'pending':'read')
 }
 if($('#again'))$('#again').onclick=()=>{box.close();synchronize()}
 $('#download').onclick=async()=>{
  const vault=await seal(db,key)
  const file=new Blob([JSON.stringify({version:1,...summarize(db),vault},null,1)],{type:'application/json'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(file);a.download='archive.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 $('#restore').onchange=async e=>{
  try{
   const data=await unseal(JSON.parse(await e.target.files[0].text()).vault,key)
   if(confirm(tr('要用此备份替换记录并同步吗？','バックアップから全記録を復元して同期しますか？')))await commit(data,tr('已恢复存档','復元しました'))
  }catch{error(tr('无法解密，请检查文件和私密链接。','復号できません。ファイルとリンクをご確認ください。'))}
 }
 async function resolve(keep){
  if(remoteBusy||working||!pending||!currentDraft())return
  if(!confirm(keep?tr('将用本机全部记录替换云端版本，其他设备的更改可能丢失。确定吗？','端末の全記録で上書きします。他の端末の変更が失われる可能性があります。続けますか？'):tr('放弃本机未上传的修改并读取云端版本？','未送信の変更を破棄し、クラウド版を読み込みますか？')))return
  const k=key
  try{
   const {data}=await latest(token)
   const records=await openCloud(data,k)
   if(k!==key||!currentDraft()||!box.open)return
   if(keep){
    const draft={...pending,base:data.vault,parent:data.vault.iv}
    localStorage.setItem(localName,JSON.stringify(draft));pending=draft
   }else{
    localStorage.removeItem(localName);changed=false;pending=undo=null
   }
   original=data;box.close()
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
 ${row&&f.count>1?`<small>${tr('修改片名或海报会同步到同一部电影的所有场次。','作品名とポスターの変更は同じ作品の全記録に反映されます。')}</small>`:''}
 </div>
 ${field(tr('观影日期（日本时间）','鑑賞日（日本時間）'),'date',row?.date,'min="2026-01-01" max="2026-12-31"','date')}
 <div class="pair">${field(tr('开始','開始'),'start',row?.start,'','time')}${field(tr('结束（选填）','終了（任意）'),'end',row?.end,'','time').replace(' required','')}</div>
 ${field(tr('影院','映画館'),'venue',row?.venue,'list="venues" maxlength="90"')}<datalist id="venues">${opts(venues,'')}</datalist>
 <div class="pair">${field(tr('影厅号','スクリーン'),'screen',row?.screen,'maxlength="60"')}${field(tr('座位 · 多人用逗号分隔','座席（複数はカンマ区切り）'),'seats',row?.seats.join(', '),'placeholder="F11, F12" maxlength="150"')}</div>
 <label>${tr('票种（选填）','券種（任意）')}<input name="ticket" value="${esc(row?.ticket)}" maxlength="80"></label>
 <label>${tr('放映制式与其他标签','上映形式・タグ')}<input name="tags" maxlength="150" value="${esc(row?.tags.map(term).join(', '))}" placeholder="${tr('IMAX 激光, 字幕','IMAX レーザー, 字幕')}"></label>
 <p id="error" role="alert"></p>
 <div class="actions"><button type="button" data-do="close" class="secondary">${tr('取消','キャンセル')}</button><button type="submit" class="primary">${tr('保存','保存')}</button></div>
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
  if(row)Object.assign(next.shows.find(s=>s.id===id),item)
  else next.shows.push(item)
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
 if(a==='refresh')synchronize()
 if(remoteBusy&&['edit','add','delete','undo'].includes(a)){toast(tr('同步中，请稍候','同期が完了するまでお待ちください'));return}
 if(a==='edit'||a==='add')edit(d.id)
 if(a==='delete')del(d.id)
 if(a==='undo'&&undo)commit(undo,tr('已撤销','元に戻しました'),false)
})
async function start(){
 language()
 let secret=new URLSearchParams(location.hash.slice(1)).get('key')
 if(location.hash)history.replaceState(null,'',location.pathname+location.search)
 try{
  const res=await fetch('./archive.json',{cache:'no-cache'})
  if(!res.ok)throw Error()
  original=await res.json()
  view=original
  changePage('wall')
 }catch{
  $('#results').innerHTML=ja?'<p>読み込めませんでした。<a href="./">再読み込み</a></p>':'<p>片单加载失败。请检查网络，<a href="./">重新载入</a>。</p>'
  return
 }
 if(secret){
  try{await unlock(secret)}catch{askKey();$('#error').textContent=tr('未能解锁，请检查私密链接或浏览器环境。','専用リンクまたはブラウザの設定をご確認ください。')}
  secret=null
 }else{
  try{
   const {data}=await latest()
   if(!db&&!box.open&&data.vault.iv!==original.vault.iv){view=original=data;render()}
  }catch{} // The Pages copy is still readable when GitHub API is unavailable.
 }
}
start()
