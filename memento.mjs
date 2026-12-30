// Each print represents one screening. The stub holds every seat in that show.
// The stripes are decorative, not a scannable cinema ticket.
const W=2680, H=1024, tear=2240
const sans='"Hiragino Sans","Yu Gothic UI","Microsoft YaHei","PingFang SC",system-ui,sans-serif'
const print='800 128px Barlow, Impact, sans-serif'
const slant='italic 400 180px Reel, Georgia, serif'
const jp='400 150px TicketJP,"Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans JP",sans-serif'
const cn='900 150px TicketSC,"Songti SC","Noto Serif CJK SC","SimSun","Microsoft YaHei",serif'
const formatNames={
  '特别场':'特別上映','其他制式':'その他','普通场':'通常上映',
  'IMAX 激光 GT':'IMAX レーザー GT','IMAX 激光':'IMAX レーザー',
  '中英字幕':'中国語・英語字幕','4K 修复':'4K リマスター'
}
const details='800 116px Barlow,'+sans

async function loadPhoto(src,timeout,external=false){
  const image=new Image()
  if(external){
    image.crossOrigin='anonymous'
    image.referrerPolicy='no-referrer'
  }
  let timer
  try{
    const loaded=new Promise(resolve=>{
      image.onload=image.onerror=resolve
      timer=setTimeout(resolve,timeout)
    })
    image.src=src
    if(image.decode)await Promise.race([loaded,image.decode().catch(()=>null)])
    else await loaded
    // A completed image can still be drawn if decode() is delayed in a
    // background tab. Let drawImage decode it synchronously in that case.
    return image.complete && image.naturalWidth && image.naturalHeight ? image : null
  }catch{return null}
  finally{clearTimeout(timer);image.onload=image.onerror=null}
}

async function artwork(path,explicit=false){
  // Only a poster explicitly selected for this screening may be fetched
  // off-site for export. Anonymous CORS keeps the canvas readable.
  if(explicit&&/^https:\/\//.test(path))return loadPhoto(path,8500,true)
  if(!/^img\/m(?:[0-9]+\.webp|[0-9]+-(?:teaser|imax|screenx)\.jpg)$/.test(path))return null
  const src=new URL(path,location.href)
  if(src.origin!==location.origin)return null
  const photo=await loadPhoto(src.href,18000) || await loadPhoto(src.href,30000)
  if(!photo)console.warn('Using a plain fallback after two failed poster loads:',path)
  return photo
}

// Tiny repeated paper fibres are laid below the ink. The photograph is drawn
// separately at the poster's original proportion, without a texture overlay.
function paperStock(c,paper,random){
  c.fillStyle=paper
  c.fillRect(0,0,W,H)
  const light=c.createLinearGradient(W*.2,0,W,H)
  light.addColorStop(0,'#fffdf22b')
  light.addColorStop(.5,'#ffffff06')
  light.addColorStop(1,'#673c1615')
  c.fillStyle=light
  c.fillRect(0,0,W,H)
  const tile=document.createElement('canvas')
  tile.width=241
  tile.height=223
  const t=tile.getContext('2d')
  const pixels=t.createImageData(tile.width,tile.height)
  for(let i=0;i<pixels.data.length;i+=4){
    const v=random()<.49?0:255
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v
    pixels.data[i+3]=Math.floor(random()*20)
  }
  t.putImageData(pixels,0,0)
  const pattern=c.createPattern(tile,'repeat')
  if(pattern){c.fillStyle=pattern;c.fillRect(0,0,W,H)}
  c.save()
  c.globalAlpha=.47
  c.fillStyle='#fffaf3'
  c.fillRect(0,0,tear,H)
  c.restore()
}

function pen(c,color){
  function line(x,y,x2,y2,weight=3,opacity=1,dash=[]){
    c.save()
    c.strokeStyle=color
    c.globalAlpha*=opacity
    c.lineWidth=weight
    c.setLineDash(dash)
    c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()
    c.restore()
  }
  // Fit to real glyph bounds rather than an approximate font baseline.
  function text(str,font,x,y,w,h,align='left',tracking=0,opacity=1){
    c.save()
    c.fillStyle=color
    c.font=font
    c.letterSpacing=tracking+'px'
    c.textBaseline='alphabetic'
    c.globalAlpha*=opacity
    const m=c.measureText(String(str))
    const l=m.actualBoundingBoxLeft||0
    const a=m.actualBoundingBoxAscent||0
    const tw=l+m.actualBoundingBoxRight||m.width||1
    const th=a+m.actualBoundingBoxDescent||h
    const scale=Math.min(h/th,w/tw)
    const dx=align==='center' ? .5 : align==='right'?1:0
    c.translate(x+(w-tw*scale)*dx,y+(h-th*scale)/2)
    c.scale(scale,scale)
    c.fillText(String(str),l,a)
    c.restore()
    return tw*scale
  }
  return {line,text}
}

function star(c,x,y,size,rays=5){
  c.beginPath()
  for(let i=0;i<rays*2;i++){
    const angle=i*Math.PI/rays-Math.PI/2
    const r=i%2?size*.42:size
    c.lineTo(x+r*Math.cos(angle),y+r*Math.sin(angle))
  }
  c.closePath()
  c.fill()
}

function reel(c,x,y,r,color){
  c.save()
  c.translate(x,y);c.scale(r/50,r/50)
  c.fillStyle=c.strokeStyle=color
  c.lineWidth=6;c.lineCap='round'
  const loops=(x,y,r)=>{c.moveTo(x+r,y);c.arc(x,y,r,0,Math.PI*2)}
  c.beginPath()
  loops(0,0,49)
  loops(0,0,5)
  for(let i=0;i<5;i++) {
    const a=i*2*Math.PI/5-.3
    loops(28*Math.cos(a),28*Math.sin(a),12)
  }
  c.fill('evenodd')
  c.beginPath();c.moveTo(0,46)
  c.bezierCurveTo(37,46,40,38,64,45)
  c.stroke()
  c.restore()
}

// A single scale across all lines keeps Latin letters, kana and kanji in
// proportion. Prefer phrase boundaries before trying a balanced CJK break.
function titleLines(c,title,font){
  c.save()
  c.font=font
  const glyphs=Array.from(title.trim())
  const em=c.measureText(title).width/150
  const rows=em<=11.5?1:em<=28?2:em<=48?3:4
  const lines=[]
  while(lines.length+1<rows&&glyphs.length>1){
    const ideal=c.measureText(glyphs.join('')).width/(rows-lines.length)
    let best=Infinity,at=1
    for(let i=1;i<glyphs.length;i++){
      const a=glyphs[i-1],b=glyphs[i]
      const current=c.measureText(glyphs.slice(0,i).join('')).width
      let penalty=Math.abs(current/ideal-1)
      if(/[A-Za-z0-9]/.test(a)&&/[A-Za-z0-9]/.test(b))penalty+=1
      if(/[（「『〈【(]/.test(a)||/[っゃゅょぁぃぅぇぉッャュョァィゥェォー：！？、。・／」』）\])]/.test(b))penalty+=1
      if(/[：／\s]/.test(a)||/[（「『]/.test(b))penalty-=.46
      if(/[のとをがでに、]/.test(a))penalty-=.15
      if(penalty<best){best=penalty;at=i}
      if(current>ideal*1.65)break
    }
    lines.push(glyphs.splice(0,at).join('').trim())
  }
  lines.push(glyphs.join('').trim())
  c.restore()
  return lines.filter(Boolean)
}

function titles(c,p,film,ja,x,w,ink){
  const primary=ja||!film.zh?film.ja:film.zh
  const subtitle=!ja&&film.zh&&film.ja!==film.zh?film.ja:''
  const font=ja||!film.zh?jp:cn
  const lines=titleLines(c,primary,font)
  const extra=subtitle?103:0
  const maxH=392-extra
  c.save()
  c.fillStyle=ink
  c.font=font
  c.letterSpacing=(primary.length<=5?8:0)+'px'
  c.textBaseline='alphabetic'
  const metrics=lines.map(line=>c.measureText(line))
  const ascent=Math.max(...metrics.map(m=>m.actualBoundingBoxAscent||120))
  const descent=Math.max(...metrics.map(m=>m.actualBoundingBoxDescent||0))
  const lefts=metrics.map(m=>m.actualBoundingBoxLeft||0)
  const widest=Math.max(...metrics.map((m,i)=>lefts[i]+m.actualBoundingBoxRight||m.width))
  const lineH=ascent+descent+37
  const block=lineH*lines.length-37
  const k=Math.min(w/widest,maxH/block,1.55)
  const y=444-(block*k+extra)/2
  c.translate(x,y)
  c.scale(k,k)
  lines.forEach((line,i)=>c.fillText(line,lefts[i],ascent+i*lineH))
  c.restore()
  if(subtitle)p.text(subtitle,jp,x,y+block*k+42,w,61,'left',2,.74)
}

function dateAndTime(c,p,show,ja,x,w,dye){
  const {date,start,end}=show
  const day=new Date(date+'T00:00:00Z').getUTCDay()
  const weekday=ja?'日月火水木金土'[day]:'周'+'日一二三四五六'[day]
  const hours=end?start+' – '+(end<=start?(ja?'翌日 ':'次日 '):'')+end:start+(ja?'  開映':'  开场')
  const accent=pen(c,dye)
  const used=accent.text(date.replaceAll('-','.'),print,x,68,w*.433,94,'left',3)
  const tagW=ja?78:124
  c.save()
  c.fillStyle=dye
  c.beginPath()
  c.roundRect(x+used+32,78,tagW,74,13)
  c.fill()
  c.restore()
  pen(c,'#fffaf1').text(weekday,'700 68px '+sans,x+used+32,94,tagW,42,'center',2)
  p.text(hours,details,x+w*.56,74,w*.44,82,'right',3)
  p.line(x,213,x+w,213,4,.85)
}

function badges(c,ja,show,film,watch,x,w,ink,dye){
  const values=show.tags.length?show.tags.map(t=>ja&&Object.hasOwn(formatNames,t)?formatNames[t]:t):[ja?'通常上映':'普通场']
  if(film.count>1)values.push(ja?watch+'回目 / 全'+film.count+'回':'第 '+watch+' / '+film.count+' 次')
  c.save()
  c.font=details
  const widths=values.map(t=>Math.max(121,c.measureText(t).width*.48+57))
  const total=widths.reduce((n,b)=>n+b+18,-18)
  c.translate(x,905)
  const k=Math.min(1,w/total)
  c.scale(k,k)
  let left=0
  values.forEach((name,i)=>{
    const solid=i===0&&show.tags.length>0
    const width=widths[i]
    c.beginPath()
    c.roundRect(left,-46,width,92,12)
    c.lineWidth=3
    c.fillStyle=dye
    c.strokeStyle=ink
    if(solid)c.fill()
    else c.stroke()
    pen(c,solid?'#fffaf1':ink).text(name,details,left+20,-24,width-40,48,'center',1)
    left+=width+18
  })
  c.restore()
}

// A dry-ink impression of the screening's sequence number in this year.
function impression(c,serial,dye,random){
  const stamp=document.createElement('canvas')
  stamp.width=stamp.height=360
  const s=stamp.getContext('2d')
  const p=pen(s,dye)
  s.translate(180,180)
  s.strokeStyle=s.fillStyle=dye
  for(const [r,weight] of [[166,8],[151,3]]){
    s.beginPath();s.lineWidth=weight;s.arc(0,0,r,0,Math.PI*2);s.stroke()
  }
  p.text('No.',slant,-68,-116,136,48,'center')
  p.text(serial,print,-130,-47,260,104,'center',7)
  for(const side of [-1,1])p.line(66*side,-88,91*side,-88,4)
  star(s,0,100,22)
  star(s,-54,92,13)
  star(s,54,92,13)
  s.globalCompositeOperation='destination-out'
  for(let i=0;i<3000;i++){
    s.globalAlpha=random()*.88
    s.fillRect(random()*340-170,random()*340-170,random()*4+.5,random()*3+.5)
  }
  c.save()
  c.translate(tear-205,829)
  c.rotate(-.18)
  c.globalAlpha=.87
  c.drawImage(stamp,-134,-134,268,268)
  c.restore()
}

function stub(c,ja,show,random,dye){
  const x=tear+54,w=W-tear-108
  const ivory='#fffbef',p=pen(c,ivory)
  const label='700 60px '+sans
  c.save()
  c.fillStyle=dye
  c.globalAlpha=.97
  c.fillRect(tear,0,W-tear,H)
  c.restore()
  p.text(ja?'スクリーン':'影厅',label,x,84,w,44,'center',8)
  const screen=show.screen||'—'
  const floor=/^(.+?)(（[^）]+）)$/.exec(screen)
  if(floor){
    p.text(floor[1],details,x,186,w,72,'center',2)
    p.text(floor[2],details,x,282,w,44,'center')
  }else p.text(screen,details,x,179,w,158,'center',2)
  p.line(x,394,x+w,394,3,.61)
  const seats=show.seats.length?show.seats:['—']
  p.text(ja?'座席':'座位',label,x,451,w,44,'center',8)
  const cols=seats.length<3?1:Math.ceil(Math.sqrt(seats.length))
  const rows=Math.ceil(seats.length/cols)
  const gap=Math.min(20,68/rows),cellW=(w+gap)/cols,cellH=(188+gap)/rows
  seats.forEach((seat,i)=>{
    const row=Math.floor(i/cols),num=Math.min(cols,seats.length-row*cols)
    const left=x+(i%cols+(cols-num)/2)*cellW
    p.text(seat,details,left,539+row*cellH,cellW-gap,cellH-gap,'center',2)
  })
  p.line(x,770,x+w,770,3,.62)
  c.save()
  c.fillStyle=ivory
  c.globalAlpha=.95
  for(let bar=x;bar<x+w-9;){
    const n=2+Math.floor(random()*9)
    c.fillRect(bar,833,n,111)
    bar+=n+3+Math.floor(random()*6)
  }
  c.restore()
}

export async function renderMemento({film,show,serial,watch,ja=false,paper='#ffe1ab',ink='#312117',dye='#8d3a20'}){
  const picture=artwork(film.poster,film.poster===show.ticketPoster)
  if(document.fonts)await Promise.allSettled([
    document.fonts.load(print,'0123456789'),document.fonts.load(slant,'No.'),
    document.fonts.load(jp,film.ja),...(!ja&&film.zh?[document.fonts.load(cn,film.zh)]:[])
  ])
  let photo=await picture
  const missingEdition=!photo&&!!film.basePoster
  if(missingEdition)photo=await artwork(film.basePoster)
  const canvas=document.createElement('canvas')
  canvas.width=W;canvas.height=H
  if(!photo && canvas.dataset)canvas.dataset.posterFallback='true'
  else if(missingEdition && canvas.dataset)canvas.dataset.posterFallback='main'
  const c=canvas.getContext('2d')
  if(!c)throw Error('Canvas unavailable')
  c.imageSmoothingEnabled=true
  c.imageSmoothingQuality='high'
  let seed=2026
  for(const ch of film.id+serial)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0
  const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const p=pen(c,ink)
  const posterW=photo?Math.min(840,Math.round(H*photo.naturalWidth/photo.naturalHeight)):724
  const x=posterW+86,w=tear-x-86
  c.save()
  c.beginPath()
  if(c.roundRect)c.roundRect(0,0,W,H,44)
  else c.rect(0,0,W,H)
  c.clip()
  paperStock(c,paper,random)
  if(photo&&H*photo.naturalWidth/photo.naturalHeight>840){
    const srcW=posterW*photo.naturalHeight/H
    c.drawImage(photo,(photo.naturalWidth-srcW)/2,0,srcW,photo.naturalHeight,0,0,posterW,H)
  }else if(photo)c.drawImage(photo,0,0,posterW,H)
  else{
    c.fillStyle=ink
    c.fillRect(0,0,posterW,H)
    reel(c,posterW*.49,H*.38,124,paper)
    pen(c,paper).text(serial,slant,80,598,posterW-160,124,'center')
  }
  dateAndTime(c,p,show,ja,x,w,dye)
  titles(c,p,film,ja,x,w,ink)
  p.line(x,682,x+w-268,682,3,.72)
  p.text(show.venue,'700 104px '+sans,x,746,w-251,68)
  badges(c,ja,show,film,watch,x,w-251,ink,dye)
  impression(c,serial,dye,random)
  stub(c,ja,show,random,dye)
  p.line(tear-11,68,tear-11,H-68,4,.55,[14,14])
  c.restore()
  // Real transparency lets the cuts show any background behind the PNG.
  c.globalCompositeOperation='destination-out'
  c.fillStyle='#000'
  for(const [cx,cy,r] of [[tear,0,47],[tear,H,47],[0,H/2,30],[W,H/2,30]]){
    c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.fill()
  }
  c.globalCompositeOperation='source-over'
  return canvas
}
