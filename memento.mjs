// Each print represents one screening. The stub holds every seat in that show.
// The stripes are decorative, not a scannable cinema ticket.
const W=2680, H=1024, tear=2240
const sans='"Hiragino Sans","Yu Gothic UI","Microsoft YaHei","PingFang SC",system-ui,sans-serif'
const print='500 134px TicketMono,"Courier New",monospace'
const kaku='700 150px TicketKaku,"Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
const mincho='600 150px TicketJP,"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif'
const cn='600 150px TicketSC,"Songti SC","Noto Serif CJK SC","SimSun",serif'
const formatNames={
  '特别场':'特別上映','其他制式':'その他','普通场':'通常上映',
  'IMAX 激光 GT':'IMAX レーザー GT','IMAX 激光':'IMAX レーザー',
  '中英字幕':'中国語・英語字幕','4K 修复':'4K リマスター'
}
const details='500 116px TicketMono,'+sans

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

// One reusable, seamless sheet of uncoated stock. Vary the origin on each
// print. Thin strands and grain cross the ink as well as the unprinted paper.
let paperTile
function stockTile(){
  if(paperTile)return paperTile
  let seed=53071
  function rand(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/4294967296
  }
  const side=768
  const tile=document.createElement('canvas')
  tile.width=tile.height=side
  const c=tile.getContext('2d')
  const pixels=c.createImageData(side,side)
  function field(nx,ny){
    const a=Float32Array.from({length:nx*ny},()=>rand()-.5)
    return (x,y)=>{
      const px=x*nx/side,py=y*ny/side
      const i=Math.floor(px),j=Math.floor(py),f=px-i,t=py-j
      const row=j*nx,next=(j+1)%ny*nx,k=(i+1)%nx
      return (a[row+i]*(1-f)+a[row+k]*f)*(1-t)+(a[next+i]*(1-f)+a[next+k]*f)*t
    }
  }
  const cloud=field(7,6),pulp=field(43,62),grain=field(147,284)
  for(let y=0,i=0;y<side;y++){
    for(let x=0;x<side;x++,i+=4){
      const v=cloud(x,y)*17+pulp(x,y)*19+grain(x,y)*34+(rand()+rand()-1)*28
      const light=v>0
      pixels.data[i]=light?255:71
      pixels.data[i+1]=light?255:48
      pixels.data[i+2]=light?248:23
      pixels.data[i+3]=Math.min(62,Math.round(Math.abs(v)*2.25))
    }
  }
  c.putImageData(pixels,0,0)
  c.lineCap='round'
  for(let i=0;i<5800;i++){
    const x=rand()*side,y=rand()*side
    const theta=(rand()-.5)*(rand()<.65?1.05:Math.PI)
    const len=3+Math.pow(rand(),3)*40
    const dx=len*Math.cos(theta),dy=len*Math.sin(theta)
    c.strokeStyle=rand()>.53?'#ffffff':'#71523a'
    c.globalAlpha=.038+rand()*.125
    c.lineWidth=.45+rand()*1.7
    c.beginPath();c.moveTo(x,y)
    c.quadraticCurveTo(x+dx/2,y+dy/2+rand()*7-3.5,x+dx,y+dy)
    c.stroke()
  }
  paperTile=tile
  return tile
}

function finishPaper(c,random,posterW){
  c.save()
  const tile=stockTile()
  const dx=-Math.floor(random()*tile.width),dy=-Math.floor(random()*tile.height)
  const pattern=c.createPattern(tile,'repeat')
  if(pattern){
    c.translate(dx,dy)
    c.fillStyle=pattern
    c.globalAlpha=.36
    c.fillRect(-dx,-dy,posterW,H)
    c.globalAlpha=.82
    c.fillRect(posterW-dx,-dy,W-posterW,H)
    c.translate(-dx,-dy)
  }
  c.globalAlpha=1
  const fold=c.createLinearGradient(tear-24,0,tear+24,0)
  fold.addColorStop(0,'#79583f00')
  fold.addColorStop(.41,'#63442a18')
  fold.addColorStop(.6,'#ffffff55')
  fold.addColorStop(1,'#ffffff00')
  c.fillStyle=fold
  c.fillRect(tear-24,0,48,H)
  c.fillStyle='#59463217'
  c.fillRect(posterW,0,W-posterW,3)
  c.fillRect(posterW,H-3,W-posterW,3)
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

function titles(c,p,film,ja,x,w,ink,jp){
  const primary=ja||!film.zh?film.ja:film.zh
  const subtitle=!ja&&film.zh&&film.ja!==film.zh?film.ja:''
  const font=ja||!film.zh?jp:cn
  const lines=titleLines(c,primary,font)
  const extra=subtitle?94:0
  const maxH=370-extra
  c.save()
  c.fillStyle=ink
  c.font=font
  const length=Array.from(primary).length
  c.letterSpacing=(length<=4?20:length<=8?9:3)+'px'
  c.textBaseline='alphabetic'
  const metrics=lines.map(line=>c.measureText(line))
  const ascent=Math.max(...metrics.map(m=>m.actualBoundingBoxAscent||120))
  const descent=Math.max(...metrics.map(m=>m.actualBoundingBoxDescent||0))
  const lefts=metrics.map(m=>m.actualBoundingBoxLeft||0)
  const widths=metrics.map((m,i)=>lefts[i]+m.actualBoundingBoxRight||m.width)
  const lineH=ascent+descent+37
  const block=lineH*lines.length-37
  const scale=Math.min((w-22)/Math.max(...widths),maxH/block,1.33)
  const top=421-(block*scale+extra)/2
  c.translate(x+w/2,top)
  c.scale(scale,scale)
  lines.forEach((line,i)=>c.fillText(line,lefts[i]-widths[i]/2,ascent+i*lineH))
  c.restore()
  if(subtitle)p.text(subtitle,jp,x,top+block*scale+45,w,49,'center',7,.76)
}

function venueLine(p,accent,show,serial,x,w){
  p.text(show.venue,'700 110px TicketKaku,'+sans,x,82,w*.77,55,'left',5)
  accent.text('No. '+serial,print,x+w*.79,86,w*.21,45,'right',2)
  p.line(x,190,x+w,190,4,.8)
  p.line(x,203,x+w,203,1.5,.63)
}

function schedule(p,accent,show,film,watch,ja,x,w){
  const tags=show.tags.length?show.tags.map(t=>ja&&Object.hasOwn(formatNames,t)?formatNames[t]:t):[ja?'通常上映':'普通场']
  if(film.count>1)tags.push(ja?watch+'回目 / 全'+film.count+'回':'第 '+watch+' / '+film.count+' 次')
  const label=tags.join('  ·  ')
  const used=accent.text(label,details,x+w*.06,661,w*.88,45,'center',3)
  const gap=Math.min(88,(w-used)*.15)
  const rule=(w-used)/2-gap
  if(rule>95){
    const len=Math.min(105,rule)
    accent.line(x+rule-len,684,x+rule,684,2.3,.7)
    accent.line(x+w-rule,684,x+w-rule+len,684,2.3,.7)
  }
  p.line(x,785,x+w,785,3,.78)
  const {date,start,end}=show
  const day=new Date(date+'T00:00:00Z').getUTCDay()
  const weekday=ja?'日月火水木金土'[day]:'周'+'日一二三四五六'[day]
  const hours=end?start+'–'+(end<=start?(ja?'翌日 ':'次日 '):'')+end:start+(ja?'  開映':'  开场')
  const printed=p.text(date.replaceAll('-','.'),print,x,871,w*.352,55,'left',3)
  p.text('('+weekday+')',details,x+printed+18,878,w*.106,41,'left',1,.88)
  p.line(x+w*.525,860,x+w*.525,934,2,.45)
  p.text(hours,details,x+w*.589,871,w*.411,55,'right',3)
}

function stub(c,p,accent,ja,show,random,ink){
  const x=tear+61,w=W-tear-122
  const label='700 72px TicketKaku,'+sans
  p.text(ja?'スクリーン':'影厅',label,x,104,w,39,'center',8,.82)
  const screen=show.screen||'—'
  const floor=/^(.+?)(（[^）]+）)$/.exec(screen)
  if(floor){
    p.text(floor[1],details,x,211,w,61,'center',2)
    p.text(floor[2],details,x,288,w,38,'center')
  }else p.text(screen,details,x,200,w,128,'center',2)
  p.line(x+40,410,x+w-40,410,2,.48)
  const seats=show.seats.length?show.seats:['—']
  p.text(ja?'座席':'座位',label,x,484,w,39,'center',8,.82)
  const cols=seats.length<3?1:Math.ceil(Math.sqrt(seats.length))
  const rows=Math.ceil(seats.length/cols)
  const gap=Math.min(18,68/rows),cellW=(w+gap)/cols,cellH=(170+gap)/rows
  seats.forEach((seat,i)=>{
    const row=Math.floor(i/cols),num=Math.min(cols,seats.length-row*cols)
    const left=x+(i%cols+(cols-num)/2)*cellW
    const height=Math.min(131,cellH-gap)
    accent.text(seat,details,left,563+row*cellH+(cellH-gap-height)/2,cellW-gap,height,'center',2)
  })
  p.line(x,785,x+w,785,3,.78)
  c.save()
  c.fillStyle=ink
  c.globalAlpha=.87
  for(let bar=x;bar<x+w-7;){
    const n=2+Math.floor(random()*8)
    c.fillRect(bar,853,n,85)
    bar+=n+2+Math.floor(random()*6)
  }
  c.restore()
}

function perforate(c,p){
  // Real cut-outs and a fine crease along the detachable edge.
  p.line(tear,54,tear,H-54,2.5,.44,[13,11])
  c.save()
  c.globalCompositeOperation='destination-out'
  c.fillStyle='#000'
  for(const cy of [0,H]){
    c.beginPath();c.arc(tear,cy,34,0,Math.PI*2);c.fill()
  }
  for(let y=51;y<H-40;y+=24)c.fillRect(tear-2.4,y,4.8,10)
  for(let y=14;y<H-9;y+=14){
    c.beginPath();c.arc(W,y,4.7,0,Math.PI*2);c.fill()
  }
  c.restore()
}

export async function renderMemento({film,show,serial,watch,ja=false,typeface='kaku',paper='#f4eddd',ink='#282621',dye='#84392b'}){
  const jp=typeface==='mincho'?mincho:kaku
  const picture=artwork(film.poster,film.poster===show.ticketPoster)
  if(document.fonts)await Promise.allSettled([
    document.fonts.load(print,'No. 0123456789'),
    document.fonts.load(kaku,show.venue),document.fonts.load(jp,film.ja),...(!ja&&film.zh?[document.fonts.load(cn,film.zh)]:[])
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
  if(c.roundRect)c.roundRect(0,0,W,H,9)
  else c.rect(0,0,W,H)
  c.clip()
  c.fillStyle=paper
  c.fillRect(0,0,W,H)
  c.fillStyle='#7862440a'
  c.fillRect(tear,0,W-tear,H)
  const light=c.createLinearGradient(0,0,W,H)
  light.addColorStop(0,'#fffdf52b')
  light.addColorStop(.62,'#fff9ec08')
  light.addColorStop(1,'#794b200e')
  c.fillStyle=light
  c.fillRect(0,0,W,H)
  if(photo&&H*photo.naturalWidth/photo.naturalHeight>840){
    const srcW=posterW*photo.naturalHeight/H
    c.drawImage(photo,(photo.naturalWidth-srcW)/2,0,srcW,photo.naturalHeight,0,0,posterW,H)
  }else if(photo)c.drawImage(photo,0,0,posterW,H)
  else{
    c.fillStyle=ink
    c.fillRect(0,0,posterW,H)
    pen(c,paper).text(serial,print,80,431,posterW-160,162,'center')
  }
  const accent=pen(c,dye)
  venueLine(p,accent,show,serial,x,w)
  titles(c,p,film,ja,x,w,ink,jp)
  schedule(p,accent,show,film,watch,ja,x,w)
  stub(c,p,accent,ja,show,random,ink)
  finishPaper(c,random,posterW)
  c.restore()
  perforate(c,p)
  return canvas
}
