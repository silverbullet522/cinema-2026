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
   case 'film-sheet':
    preview(getBook().entries().filter(e=>e.show.film===button.dataset.movie))
    return
   default:return
  }
  update()
  if(!button.isConnected)bar.querySelector('[data-do="'+act+'"]')?.focus({preventScroll:true})
 }
 function preview(input){
  if(input.length<2)return
  const ja=language()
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
      <div class="overline">CINELOG &nbsp; / &nbsp; 2026</div>
      <h2 id="modalTitle">${heading}</h2>
      <div class="layout-switch sheet-style" role="group" aria-label="${tr('拼图样式','スタイル')}">
        <button data-style="simple" aria-pressed="true">${tr('简约','シンプル')}</button>
        <button data-style="album" aria-pressed="false">${tr('收藏册','アルバム')}</button>
      </div>
      <div class="cover-options" hidden>
      <div class="swatches" role="group" aria-label="${tr('封面颜色','表紙の色')}">
       ${covers.map(([id,label],i)=>`<button data-theme="${id}" aria-pressed="${i===0}"><i aria-hidden="true"></i>${label}</button>`).join('')}
      </div>
      <label class="album-name"><span>${tr('册名','題名')}</span><input aria-label="${tr('册名','題名')}" type="text" autocomplete="off" maxlength="24" placeholder="${albumName}"></label>
      </div>
      <div class="layout-switch" role="group" aria-label="${tr('排列方式','レイアウト')}">
        <button data-layout="1" aria-pressed="true">${ico('single',17)}${tr('单列长图','1列')}</button>
        <button data-layout="2" aria-pressed="false">${ico('double',17)}${tr('双列拼图','2列')}</button>
      </div>
      <label class="select">${ico('sort',17)}<select aria-label="${tr('拼接顺序','並び順')}">
       ${orderLabel('chosen',tr('按选择顺序','選択順'))}
       ${orderLabel('old',tr('最早在前','古い順'))}
       ${orderLabel('new',tr('最新在前','新しい順'))}
      </select>${ico('down',14)}</label>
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
  const coverOptions=pane.querySelector('.cover-options')
  const name=pane.querySelector('.album-name input')
  const select=pane.querySelector('select')
  const process=frame.querySelector('.sheet-progress')
  const progress=process.querySelector('progress')
  let columns=1,cover='night',controller,src,timer
  const dispose=()=>{
   clearTimeout(timer)
   controller?.abort()
   if(src){URL.revokeObjectURL(src);src=null}
   zoom.hidden=true
   magnify(false)
   surface.replaceChildren()
  }
  box.addEventListener('close',dispose,{once:true})
  async function compose(){
   dispose()
   const simple=coverOptions.hidden
   const theme=simple?'simple':cover
   const title=simple?'':name.value.trim()
   const items=[...input]
   if(select.value!=='chosen')items.sort((a,b)=>(+a.serial- +b.serial)*(select.value==='old'?1:-1))
   controller=new AbortController()
   const signal=controller.signal
   const current=()=>!signal.aborted&&pane.isConnected&&box.open
   const report=(count,total)=>{
    if(!current())return
    progress.value=count
    process.querySelector('b').textContent=(simple?tr('正在拼接','作成中'):tr('正在装订','製本中'))+'  '+count+' / '+total
   }
   const describe=({width,height})=>n+tr(' 张票根','枚')+'  ·  PNG  ·  '+width+' × '+height
   frame.setAttribute('aria-busy','true')
   frame.scrollTop=0
   download.innerHTML=`<button class="primary" disabled>${ico('save')}${tr('保存拼图','画像を保存')}</button>`
   process.hidden=false;report(0,n)
   try{
    const {renderSheet,sheetSize}=await import('./contact-sheet.mjs?v=7')
    if(!current())return
    status.textContent=describe(sheetSize(n,columns,theme))
    const result=await renderSheet({entries:items,ja,columns,signal,progress:report,theme,title})
    if(!current())return
    src=URL.createObjectURL(result.blob)
    const preview=new Image()
    preview.alt=(simple?heading:(title||albumName))+' · '+n+tr(' 张票根','枚')
    preview.src=src;await preview.decode()
    if(!current())return
    status.textContent=describe(result)
    surface.classList.toggle('fit-album',result.height/result.width<2.05)
    surface.append(preview)
    zoom.hidden=false
    download.innerHTML=`<a class="primary" download="CineLog-2026-Album-${theme}-${n}-${columns}col-${ja?'ja':'zh'}.png" href="${src}">${ico('save')}${tr('保存拼图','画像を保存')}</a>`
   }catch{
    if(!current())return
    status.textContent=tr('拼接失败，请重试或减少张数。','作成できませんでした。枚数を減らすか、もう一度お試しください。')
    download.innerHTML=`<button class="primary">${tr('重试','再試行')}</button>`
    download.querySelector('button').onclick=compose
   }finally{
    if(current()){frame.setAttribute('aria-busy','false');process.hidden=true}
   }
  }
  for(const b of styles)b.onclick=()=>{
   const simple=b.dataset.style==='simple'
   if(simple===coverOptions.hidden)return
   coverOptions.hidden=simple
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
   if(columns===+b.dataset.layout)return
   columns=+b.dataset.layout
   buttons.forEach(item=>item.setAttribute('aria-pressed',String(item===b)))
   compose()
  }
  select.onchange=compose
  compose()
 }
 document.addEventListener('keydown',e=>{
  if(active&&e.key==='Escape'&&!box.open){active=false;chosen.clear();update()}
 })
 return {action,setRows,leave}
}
