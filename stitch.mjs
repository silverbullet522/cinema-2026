import {year} from './edition.mjs?v=18'
import {ticketTexture,texturePicker,bindTexture} from './tickets.mjs?v=18'

const monthKey=entry=>entry.show.date.slice(0,7)
const monthLabel=key=>key.slice(0,4)+'年'+Number(key.slice(5))+'月'

// Sort once before splitting. For a custom selection, the first occurrence
// determines each month's position and later picks join that same month.
export function groupTickets(input,quantity,order='chosen'){
 if(quantity!=='month'&&(!Number.isInteger(quantity)||quantity<1))throw new RangeError('Invalid number of tickets per image')
 const items=[...input]
 if(order!=='chosen')items.sort((a,b)=>(+a.serial- +b.serial)*(order==='old'?1:-1))
 if(quantity==='month'){
  const months=new Map()
  for(const entry of items){
   const key=monthKey(entry)
   if(!months.has(key))months.set(key,[])
   months.get(key).push(entry)
  }
  return [...months.values()]
 }
 const groups=[]
 for(let i=0;i<items.length;i+=quantity)groups.push(items.slice(i,i+quantity))
 return groups
}

// A selection is keyed by screening, so two visits to the same film stay separate.
// A filter changes the visible rows only, never the order already picked.
export function createPicker({$, $$, tr, ico, box, modal, language, getBook}){
 let active=false
 let ids=[]
 const chosen=new Set()
 const bar=$('#pick-bar')
 const showLabel=n=>tr('已选 '+n+' 张',n+'枚選択中')
 function update(){
  const visible=active&&document.body.classList.contains('collection')
  document.body.classList.toggle('picking',visible)
  bar.hidden=!visible
  const toggle=$('[data-do="begin-picks"]')
  if(toggle){
   toggle.setAttribute('aria-pressed',String(visible))
   toggle.innerHTML=visible?ico('close',17)+tr('取消选择','選択解除'):ico('stack',17)+tr('拼接票根','チケット連結')
  }
  const order=new Map(Array.from(chosen,(id,i)=>[id,i+1]))
  for(const button of $$('.pick-ticket')){
   const n=order.get(button.dataset.id)
   const face=button.previousElementSibling
   button.hidden=!visible
   button.setAttribute('aria-pressed',String(!!n))
   button.firstElementChild.textContent=n||''
   button.parentElement.classList.toggle('picked',!!n)
   face.inert=visible
  }
  for(const button of $$('[data-do="pick-month"]')){
   button.hidden=!visible
   const group=groupIds(button.dataset.month)
   const all=group.every(id=>chosen.has(id))
   button.setAttribute('aria-pressed',String(all))
   button.textContent=all?tr('取消本月','この月を解除'):tr('选本月','この月を選択')
  }
  if(!visible){bar.innerHTML='';return}
  const n=chosen.size
  const all=ids.length&&ids.every(id=>chosen.has(id))
  const thumbnails=Array.from(chosen).slice(-3).map(id=>{
   const e=getBook().entry(id)
   return `<i style="--stock:${e.paper};--print:${e.ink}">${ico('ticket',17)}</i>`
  }).join('')
  bar.innerHTML=`<div class="picked-total" role="status"><div class="slips">${thumbnails}</div><b>${showLabel(n)}</b></div>
    <button data-do="pick-visible" ${!ids.length?'disabled':''}>${all?tr('取消全选','表示分を解除'):tr('全选当前','表示分を選択')}</button>
    <button data-do="pick-clear" ${!n?'disabled':''}>${tr('清空','クリア')}</button>
    <button class="primary" data-do="compose" ${n<2?'disabled':''}>${ico('stack',17)}${tr('预览拼图','プレビュー')}</button>
    <button class="icon" data-do="begin-picks" aria-label="${tr('退出多选','選択を終了')}">${ico('close',17)}</button>`
 }
 function groupIds(month){return ids.filter(id=>getBook().entry(id)?.show.date.slice(5,7)===month)}
 function setRows(rows){
  ids=rows.map(s=>s.id)
  for(const id of chosen)if(!getBook().entry(id))chosen.delete(id)
  update()
 }
 function leave(){
  active=false;chosen.clear();ids=[]
  bar.hidden=true;bar.innerHTML=''
  document.body.classList.remove('picking')
 }
 function toggleGroup(group){
  const remove=group.every(id=>chosen.has(id))
  for(const id of group)remove?chosen.delete(id):chosen.add(id)
 }
 function action(button){
  const {do:act,id,month}=button.dataset
  switch(act){
   case 'begin-picks':
    active=!active
    chosen.clear()
    break
   case 'pick-ticket':if(active)toggleGroup([id]);break
   case 'pick-month':if(active)toggleGroup(groupIds(month));break
   case 'pick-visible':if(active)toggleGroup(ids);break
   case 'pick-clear':chosen.clear();break
   case 'compose':
    if(active&&chosen.size>1)preview(Array.from(chosen,id=>getBook().entry(id)))
    return
   case 'monthly':{
    const all=getBook()?.entries()||[]
    if(!all.length)modal('<div class="dialogbody"><h2 id="modalTitle">'+tr('暂无可导出的票根','保存できるチケットがありません')+'</h2></div>')
    else preview(all,'month')
    return
   }
   case 'film-sheet':
    preview(getBook().entries().filter(e=>e.show.film===button.dataset.movie))
    return
   default:return
  }
  update()
  if(!button.isConnected)bar.querySelector('[data-do="'+act+'"]')?.focus({preventScroll:true})
 }
 function preview(input,mode='chosen'){
  if(input.length<(mode==='chosen'?2:1))return
  const ja=language()
  let background='warm'
  try{if(localStorage.getItem('cinelog-sheet-background')==='black')background='black'}catch{}
  const n=input.length
  const heading=tr('拼接票根','チケット連結')
  const albumName=tr('电影票收藏册','映画半券帖')
  const covers=[['night',tr('午夜蓝','紺碧')],['wine',tr('酒红','葡萄色')],['pine',tr('松绿','常磐色')]]
  const orderLabel=(value,text)=>`<option value="${value}">${text}</option>`
  modal(`<div class="sheet-pane">
    <div class="sheet-view">
      <div class="sheet-frame" aria-busy="true">
        <div class="sheet-canvas"></div>
        <div class="sheet-progress"><span>${ico('ticket',25)}<b></b></span><progress max="${n}" value="0"></progress></div>
      </div>
      <button class="album-zoom" hidden aria-label="${tr('放大预览','拡大表示')}">${ico('find')}</button>
    </div>
    <section>
      <div class="overline"></div>
      <h2 id="modalTitle">${heading}</h2>
      <div class="layout-switch sheet-style" role="group" aria-label="${tr('拼图样式','スタイル')}">
        <button data-style="classic" aria-pressed="false">${tr('经典','クラシック')}</button>
        <button data-style="simple" aria-pressed="true">${tr('简约','シンプル')}</button>
        <button data-style="album" aria-pressed="false">${tr('收藏册','アルバム')}</button>
      </div>
${texturePicker(tr)}
      <div class="sheet-backdrop" role="group" aria-label="${tr('拼接背景','背景色')}">
        <span>${tr('拼接背景','背景色')}</span>
        <button data-backdrop="warm" aria-pressed="${background==='warm'}"><i aria-hidden="true"></i>${tr('暖白','生成り')}</button>
        <button data-backdrop="black" aria-pressed="${background==='black'}"><i aria-hidden="true"></i>${tr('黑色','ブラック')}</button>
      </div>
      <div class="cover-options" hidden>
      <div class="swatches" role="group" aria-label="${tr('封面颜色','表紙の色')}">
       ${covers.map(([id,label],i)=>`<button data-theme="${id}" aria-pressed="${i===0}"><i aria-hidden="true"></i>${label}</button>`).join('')}
      </div>
      <label class="album-name"><span>${tr('册名','題名')}</span><input aria-label="${tr('册名','題名')}" type="text" autocomplete="off" maxlength="24" placeholder="${albumName}"></label>
      </div>
      <div class="layout-switch sheet-layout" role="group" aria-label="${tr('排列方式','レイアウト')}">
        <button data-layout="1" aria-pressed="true">${ico('single',17)}${tr('单列长图','1列')}</button>
        <button data-layout="2" aria-pressed="false">${ico('double',17)}${tr('双列拼图','2列')}</button>
        <button data-layout="portrait" aria-pressed="false"><i aria-hidden="true"></i>${tr('竖版 3:4','縦 3:4')}</button>
      </div>
      <label class="select">${ico('sort',17)}<select aria-label="${tr('拼接顺序','並び順')}">
       ${orderLabel('chosen',tr('按选择顺序','選択順'))}
       ${orderLabel('old',tr('最早在前','古い順'))}
       ${orderLabel('new',tr('最新在前','新しい順'))}
      </select>${ico('down',14)}</label>
      <div class="batch-size">
       <label class="select">
        <span>${tr('每张图','1画像に')}</span>
        <select aria-label="${tr('每张图的票根数量','1画像のチケット枚数')}">
         ${orderLabel(n,tr('全部 '+n+' 张','全'+n+'枚'))}
         ${orderLabel('month',tr('按月份','月ごと'))}
         ${Array.from({length:n-1},(_,i)=>orderLabel(i+1,(i+1)+tr(' 张','枚'))).join('')}
        </select>${ico('down',14)}
       </label>
       <div class="portrait-quantity" hidden>${tr('每张图 4 张票根','1画像に4枚')}</div>
       <div class="sheet-pager" hidden>
        <button aria-label="${tr('上一张拼图','前の画像')}">${ico('left',16)}</button>
        <b aria-live="polite"></b>
        <button aria-label="${tr('下一张拼图','次の画像')}">${ico('right',16)}</button>
       </div>
      </div>
      <p class="sheet-size" role="status"></p>
      <div class="sheet-save"></div>
      <small>${tr('拼图包含每场的时间、影院、影厅和座位。','日時・映画館・スクリーン・座席が画像に含まれます。')}</small>
    </section>
  </div>`,'sheet-dialog')
  const pane=box.querySelector('.sheet-pane')
  const frame=pane.querySelector('.sheet-frame')
  const surface=frame.querySelector('.sheet-canvas')
  const zoom=pane.querySelector('.album-zoom')
  function magnify(on,point){
   const image=surface.querySelector('img')
   const rect=image?.getBoundingClientRect()
   const fx=point?(point.clientX-rect.left)/rect.width:.5
   const fy=point?(point.clientY-rect.top)/rect.height:0
   surface.classList.toggle('inspecting',on)
   zoom.title=on?tr('还原预览','元のサイズ'):tr('放大预览','拡大表示')
   zoom.setAttribute('aria-label',zoom.title)
   zoom.innerHTML=ico(on?'close':'find')
   frame.scrollLeft=on?fx*image.width-frame.clientWidth/2:0
   frame.scrollTop=on?fy*image.height-frame.clientHeight/2:0
  }
  zoom.onclick=()=>magnify(!surface.classList.contains('inspecting'))
  surface.onclick=e=>{if(e.target.tagName==='IMG')magnify(!surface.classList.contains('inspecting'),e)}
  const status=pane.querySelector('.sheet-size'),download=pane.querySelector('.sheet-save')
  const buttons=[...pane.querySelectorAll('[data-layout]')]
  const coversUI=[...pane.querySelectorAll('[data-theme]')]
  const styles=[...pane.querySelectorAll('[data-style]')]
  const backdrop=pane.querySelector('.sheet-backdrop')
  const tones=backdrop.querySelectorAll('[data-backdrop]')
  const coverOptions=pane.querySelector('.cover-options')
  const name=pane.querySelector('.album-name input')
  const [select,quantity]=pane.querySelectorAll('select')
  if(mode==='month'){select.value='old';quantity.value='month'}
  const pager=pane.querySelector('.sheet-pager')
  const [prev,next]=pager.querySelectorAll('button')
  const controls=pane.querySelectorAll('.layout-switch,.ticket-paper,.sheet-backdrop,.cover-options,section>.select,.batch-size')
  const process=frame.querySelector('.sheet-progress')
  const progress=process.querySelector('progress')
  let layout=mode==='portrait'?'portrait':'1'
  let style='simple',cover='night',controller,src,timer,page=0,zipSrc
  const dispose=()=>{
   clearTimeout(timer)
   controller?.abort()
   if(src){URL.revokeObjectURL(src);src=null}
   if(zipSrc){URL.revokeObjectURL(zipSrc);zipSrc=null}
   zoom.hidden=true
   magnify(false)
   surface.replaceChildren()
  }
  box.addEventListener('close',dispose,{once:true})
  async function compose(){
   dispose()
   const album=style==='album'
   const theme=album?cover:style
   const title=album?name.value.trim():''
   const portrait=layout==='portrait',columns=portrait?1:+layout
   const monthly=!portrait&&quantity.value==='month'
   pane.querySelector('.overline').textContent=year+'  /  '+(monthly?tr('按月导出','月別に保存'):tr('观影票根','映画半券'))
   for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.layout===layout))
   quantity.closest('label').hidden=portrait
   pane.querySelector('.portrait-quantity').hidden=!portrait
   const groups=groupTickets(input,portrait?4:monthly?'month':+quantity.value,select.value)
   const months=monthly?groups.map(group=>monthKey(group[0])):undefined
   const count=groups.length,items=groups[page],batch=count>1
   const period=monthly?monthLabel(months[page])+' · ':''
   const amount=monthly?tr(count+' 个月',count+'か月分'):tr(count+' 张图',count+'画像')
   const label=batch?tr('批量导出 '+amount+' · ZIP',amount+'を一括保存 · ZIP'):tr('保存拼图','画像を保存')
   pager.hidden=!batch
   pager.querySelector('b').textContent=(page+1)+' / '+count
   prev.disabled=page===0
   next.disabled=page===count-1
   controller=new AbortController()
   const signal=controller.signal
   const current=()=>!signal.aborted&&pane.isConnected&&box.open
   const report=(count,total)=>{
    if(!current())return
    progress.max=total;progress.value=count
    process.querySelector('b').textContent=count===total?tr('正在生成 PNG','PNG に変換中'):
     (album?tr('正在装订','製本中'):tr('正在拼接','作成中'))+'  '+count+' / '+total
   }
   const describe=({width,height})=>period+items.length+tr(' 张票根','枚')+'  ·  PNG  ·  '+width+' × '+height
   frame.setAttribute('aria-busy','true')
   frame.scrollTop=0
   download.innerHTML=`<button class="primary" disabled>${ico('save')}${label}</button>`
   process.hidden=false;report(0,items.length)
   try{
    const [{renderSheet,sheetSize},{timeStamp,packSheets}]=await Promise.all([
     import('./contact-sheet.mjs?v=18'),import('./ticket-pack.mjs?v=18')
    ])
    if(!current())return
    status.textContent=describe(sheetSize(items.length,columns,theme,portrait))
    const settings={ja,columns,portrait,signal,theme,title,background,texture:ticketTexture()}
    const result=await renderSheet({...settings,entries:items,progress:report})
    if(!current())return
    src=URL.createObjectURL(result.blob)
    const preview=new Image()
    preview.alt=(album?(title||albumName):heading)+' · '+period+items.length+tr(' 张票根','枚')
    // The PNG is ready. A background tab can defer decoding for display,
    // so don't hold up saving this file or rendering the rest of the batch.
    preview.decoding='async'
    preview.src=src
    status.textContent=describe(result)
    surface.classList.toggle('fit-album',result.height/result.width<2.05)
    surface.append(preview)
    zoom.hidden=false
    if(!batch){
     download.innerHTML=`<a class="primary" href="${src}">${ico('save')}${label}</a>`
     const link=download.querySelector('a')
     const filename=()=>timeStamp()+(monthly?'-'+months[0]:'')+'.png'
     link.download=filename()
     link.onclick=()=>{link.download=filename()}
     return
    }
    const run=download.querySelector('button')
    run.disabled=false
    run.onclick=async()=>{
     run.disabled=true
     for(const el of controls)el.inert=true
     const at=new Date()
     let completed=0
     const update=(i,done)=>{if(current()){
      status.textContent=(monthly?monthLabel(months[i])+' · ':'')+tr('正在导出第 '+(i+1)+' / '+count+' 张图','書き出し中 '+(i+1)+' / '+count)
      run.textContent=tr('已完成 ','作成済み ')+(completed+done)+' / '+n
     }}
     try{
      const make=await packSheets({count,months,signal,render:async i=>{
       update(i,0)
       const sheet=i===page?result:await renderSheet({...settings,entries:groups[i],progress:done=>update(i,done)})
       if(i===page)update(i,items.length)
       completed+=groups[i].length
       return sheet.blob
      }})
      if(!current())return
      // Only assemble the headers when saving. A second click can reuse all
      // the encoded PNG data, with fresh timestamps both inside and outside.
      const save=document.createElement('a')
      save.className='primary'
      save.innerHTML=ico('save')+tr('下载 ZIP · ','ZIP を保存 · ')+amount
      const prepare=date=>{
       if(zipSrc)URL.revokeObjectURL(zipSrc)
       zipSrc=URL.createObjectURL(make(date))
       save.href=zipSrc;save.download=timeStamp(date)+'.zip'
      }
      prepare(at)
      status.textContent=monthly?tr('共 '+n+' 张票根 · ','計'+n+'枚 · ')+amount:tr(n+' 张票根 · '+count+' 张拼图',n+'枚 · '+count+'画像')
      download.replaceChildren(save)
      save.click()
      save.onclick=()=>prepare(new Date())
     }catch{
      if(!current())return
      status.textContent=tr('导出失败，请重试。','保存できませんでした。再試行してください。')
      run.disabled=false;run.textContent=label
     }finally{
      for(const el of controls)el.inert=false
     }
    }
   }catch{
    if(!current())return
    status.textContent=tr('拼接失败，请重试或减少张数。','作成できませんでした。枚数を減らすか、もう一度お試しください。')
    download.innerHTML=`<button class="primary">${tr('重试','再試行')}</button>`
    download.querySelector('button').onclick=compose
   }finally{
    if(current()){frame.setAttribute('aria-busy','false');process.hidden=true}
   }
  }
  bindTexture(pane,compose)
  for(const b of tones)b.onclick=()=>{
   if(background===b.dataset.backdrop)return
   background=b.dataset.backdrop
   try{localStorage.setItem('cinelog-sheet-background',background)}catch{}
   for(const item of tones)item.setAttribute('aria-pressed',String(item===b))
   compose()
  }
  for(const b of styles)b.onclick=()=>{
   if(style===b.dataset.style)return
   style=b.dataset.style
   backdrop.hidden=style==='album'
   coverOptions.hidden=style!=='album'
   styles.forEach(item=>item.setAttribute('aria-pressed',String(item===b)))
   compose()
  }
  for(const b of coversUI)b.onclick=()=>{
   if(cover===b.dataset.theme)return
   cover=b.dataset.theme
   coversUI.forEach(item=>item.setAttribute('aria-pressed',String(item===b)))
   compose()
  }
  // Suspend export while typing or composing CJK text so an old image
  // cannot be saved under a new title.
  name.oninput=e=>{
   controller?.abort()
   clearTimeout(timer)
   download.innerHTML=`<button class="primary" disabled>${ico('save')}${tr('保存拼图','画像を保存')}</button>`
   if(!e.isComposing)timer=setTimeout(compose,380)
  }
  name.oncompositionend=()=>{clearTimeout(timer);timer=setTimeout(compose,380)}
  name.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)name.blur()}
  for(const b of buttons)b.onclick=()=>{
   if(layout===b.dataset.layout)return
   if(layout==='portrait'||b.dataset.layout==='portrait')page=0
   layout=b.dataset.layout
   compose()
  }
  select.onchange=quantity.onchange=()=>{page=0;compose()}
  prev.onclick=()=>{if(page>0){page--;compose()}}
  next.onclick=()=>{if(!next.disabled){page++;compose()}}
  compose()
 }
 document.addEventListener('keydown',e=>{
  if(active&&e.key==='Escape'&&!box.open){active=false;chosen.clear();update()}
 })
 return {action,setRows,leave,preview}
}
