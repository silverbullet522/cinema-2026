// Each print represents one screening. The stub holds every seat in that show.
// The stripes are decorative, not a scannable cinema ticket.
const W=2680, H=1024, tear=2240
const sans='"Hiragino Sans","Yu Gothic UI","Microsoft YaHei","PingFang SC",system-ui,sans-serif'
const print='800 128px Barlow, Impact, sans-serif'
const slant='italic 400 180px Reel, Georgia, serif'
const jp='700 150px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","MS PMincho",serif'
const cn='700 150px "Songti SC","Noto Serif CJK SC","SimSun","Microsoft YaHei",serif'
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
  if(!photo)console.warn('Using the screening number after two failed poster loads:',path)
  return photo
}

// Tiny repeated paper fibres are laid below the ink. The photograph is drawn
// separately at the poster's original proportion, without a texture overlay.
function paperStock(c,paper,ink,random){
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
  c.fillStyle=ink
  c.globalAlpha=.048
  c.fillRect(tear,0,W-tear,H)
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

// Balance long titles while avoiding stranded punctuation and broken words.
function titleLines(c,str,font){
  c.save()
  c.font=font
  const glyphs=Array.from(str.trim())
  const total=c.measureText(str).width/150
  const rows=total<11?1:total<28?2:total<50?3:4
  const lines=[]
  while(lines.length+1<rows && glyphs.length>1){
    const ideal=c.measureText(glyphs.join('')).width/(rows-lines.length)
    let best=Infinity,at=1
    for(let i=1;i<glyphs.length;i++){
      const a=glyphs[i-1],b=glyphs[i]
      const current=c.measureText(glyphs.slice(0,i).join('')).width
      let penalty=Math.abs(current/ideal-1)
      if(/[A-Za-z0-9]/.test(a)&&/[A-Za-z0-9]/.test(b))penalty+=.7
      if(/[（「『〈【(]/.test(a)||/[ッャュョァィゥェォー：！？、。・／」』）\])]/.test(b))penalty+=1
      if(/[：／\s]/.test(a)||/[（「『]/.test(b))penalty-=.23
      if(penalty<best){best=penalty;at=i}
      if(current>ideal*1.7)break
    }
    lines.push(glyphs.splice(0,at).join('').trim())
  }
  lines.push(glyphs.join('').trim())
  c.restore()
  return lines.filter(Boolean)
}

function titles(c,p,film,ja,x,width,japanese){
  const main=ja?film.ja:(film.zh||film.ja)
  const subtitle=!ja&&film.zh&&film.zh!==film.ja?film.ja:''
  const font=ja||!film.zh?japanese:cn
  const lines=titleLines(c,main,font)
  const block=subtitle?228:301
  const maxH=Math.min(186,block/(lines.length*1.18-.18))
  c.save()
  c.font=font
  let h=maxH
  for(const line of lines){
    const m=c.measureText(line)
    h=Math.min(h,width*(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent||140)/(m.width||1))
  }
  c.restore()
  const start=383-(h*(lines.length*1.18-.18)+(subtitle?79:0))/2
  lines.forEach((line,i)=>p.text(line,font,x,start+i*h*1.18,width,h))
  if(subtitle)p.text(subtitle,japanese===jp?'500 58px '+sans:japanese,x,start+h*(lines.length*1.18-.18)+34,width,45,'left',2,.78)
}

function seal(c,ja,random){
  const stamp=document.createElement('canvas')
  stamp.width=stamp.height=400
  const s=stamp.getContext('2d')
  const vermilion='#a43328'
  const p=pen(s,vermilion)
  s.translate(200,200)
  s.strokeStyle=s.fillStyle=vermilion
  for(const [r,weight] of [[175,6],[164,2],[119,3]]){
    s.beginPath();s.lineWidth=weight;s.arc(0,0,r,0,Math.PI*2);s.stroke()
  }
  function arcLabel(label,angle){
    Array.from(label).forEach((letter,i)=>{
      const a=(i/(label.length-1)-.5)*angle
      s.save();s.rotate(a)
      p.text(letter,'bold 34px Arial',-15,-152,30,22,'center')
      s.restore()
    })
  }
  arcLabel('CINEMA JOURNAL',2.38)
  for(const side of [-1,1]){
    s.beginPath()
    s.lineWidth=2
    s.arc(0,0,141,side>0 ? .24 : 1.87,side>0 ? 1.27 : Math.PI-.24)
    s.stroke()
  }
  star(s,0,141,10)
  star(s,-142,5,14);star(s,142,5,14)
  star(s,0,-64,22);star(s,-46,-61,11);star(s,46,-61,11)
  p.text(ja?'鑑賞済':'已观影',ja?jp:cn,-102,-29,204,61,'center',7)
  p.line(-77,47,77,47,3)
  p.text('2026',print,-56,61,112,29,'center',16)
  // Broken edges give the impression of dry ink on uncoated stock.
  s.globalCompositeOperation='destination-out'
  for(let i=0;i<3000;i++){
    s.globalAlpha=random()*.92
    s.fillRect(random()*360-180,random()*360-180,random()*4+.5,random()*3+.5)
  }
  c.save()
  c.translate(tear-215,858)
  c.rotate(-Math.PI/11)
  c.globalAlpha=.85
  c.drawImage(stamp,-146,-146,292,292)
  c.restore()
}

function screening(p,show,ja,x,w){
  const {date,start,end,venue,tags}=show
  const clock=end ? start+' – '+(end<=start?(ja?'翌日 ':'次日 '):'')+end
    : start+(ja?'  開映':'  开场')
  const split=x+w*.47
  p.line(x,576,x+w,576,3,.7)
  p.text(date.replaceAll('-','.'),print,x,620,split-x-58,89,'left',3)
  p.line(split,622,split,707,2,.48)
  p.text(clock,details,split+58,624,x+w-split-58,81,'right',1)
  // Leave the lower right clear for the hand-stamped seal.
  p.text(venue,'700 92px '+sans,x,765,w-302,68)
  const names=tags.length ? tags.map(t=>ja&&Object.hasOwn(formatNames,t)?formatNames[t]:t)
    : [ja?'通常上映':'普通场']
  p.text(names.join('  ·  '),details,x,884,w-302,58,'left',1,.8)
}

function stub(c,p,ja,show,serial,random){
  const x=tear+57,w=W-tear-114
  const label='700 60px '+sans
  p.text(ja?'スクリーン':'影厅',label,x,93,w,40,'center',5,.76)
  const screen=show.screen||'—'
  const floor=/^(.+?)(（[^）]+）)$/.exec(screen)
  if(floor){
    p.text(floor[1],details,x,194,w,64,'center',2)
    p.text(floor[2],details,x,281,w,39,'center')
  }else p.text(screen,details,x,191,w,128,'center',2)
  p.line(x,390,x+w,390,2,.48)
  p.text(ja?'座席':'座位',label,x,459,w,40,'center',5,.76)
  const seats=show.seats.length?show.seats:['—']
  const cols=seats.length<3?1:Math.ceil(Math.sqrt(seats.length))
  const rows=Math.ceil(seats.length/cols)
  const gap=Math.min(14,68/rows),cellW=(w+gap)/cols,cellH=(164+gap)/rows
  seats.forEach((seat,i)=>{
    const row=Math.floor(i/cols),num=Math.min(cols,seats.length-row*cols)
    const left=x+(i%cols+(cols-num)/2)*cellW
    p.text(seat,details,left,546+row*cellH,cellW-gap,cellH-gap,'center',3)
  })
  c.save()
  c.globalAlpha=.93
  for(let bar=x;bar<x+w-12;){
    const n=2+Math.floor(random()*9)
    c.fillRect(bar,768,n,96)
    bar+=n+3+Math.floor(random()*6)
  }
  c.restore()
  p.text('C26 – '+serial,'bold 50px monospace',x,907,w,37,'center',5)
}

export async function renderMemento({film,show,serial,watch,ja=false,typeface='classic',paper='#ffe1ab',ink='#312117'}){
  const japanese=typeface==='kaku'?'700 150px TicketKaku,"Yu Gothic",sans-serif':
    typeface==='mincho'?'600 150px TicketJP,"Yu Mincho",serif':jp
  const picture=artwork(film.poster,film.poster===show.ticketPoster)
  if(document.fonts)await Promise.allSettled([
    document.fonts.load(print,'0123456789'),document.fonts.load(slant,'2026'),
    document.fonts.load(japanese,film.ja),document.fonts.load(ja?jp:cn,ja?'鑑賞済':'已观影')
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
  paperStock(c,paper,ink,random)
  if(photo&&H*photo.naturalWidth/photo.naturalHeight>840){
    const srcW=posterW*photo.naturalHeight/H
    c.drawImage(photo,(photo.naturalWidth-srcW)/2,0,srcW,photo.naturalHeight,0,0,posterW,H)
  }else if(photo)c.drawImage(photo,0,0,posterW,H)
  else{
    c.fillStyle=ink
    c.fillRect(0,0,posterW,H)
    reel(c,posterW*.49,H*.38,124,paper)
    pen(c,paper).text(serial,print,80,602,posterW-160,103,'center',15)
    pen(c,paper).text('2026',slant,80,743,posterW-160,68,'center')
  }
  p.line(posterW,0,posterW,H,4,.9)
  p.line(tear,66,tear,H-66,3,.6,[14,13])
  c.fillStyle=ink
  reel(c,x+39,98,39,ink)
  if(film.count>1){
    const repeat=(ja?'鑑賞  ':'观影  ')+watch+' / '+film.count
    p.text(repeat,details,x+150,77,w-475,43,'center',3,.8)
  }
  p.text('2026',slant,x+w-313,53,313,89,'right')
  p.line(x,178,x+w,178,4,.85)
  p.line(x,190,x+w,190,1.5,.8)
  titles(c,p,film,ja,x,w,japanese)
  screening(p,show,ja,x,w)
  seal(c,ja,random)
  c.fillStyle=ink
  stub(c,p,ja,show,serial,random)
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
