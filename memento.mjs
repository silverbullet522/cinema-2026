import {year,shortYear,posterFile,ticketArt} from './edition.mjs?v=18'
// Each print represents one screening. The stub holds every seat in that show.
// The stripes are decorative, not a scannable cinema ticket.
const W=2680, H=1024, tear=2240
const sans='"Hiragino Sans","Yu Gothic UI","Microsoft YaHei","PingFang SC",system-ui,sans-serif'
const print='800 128px Barlow, Impact, sans-serif'
const slant='italic 400 180px Reel, Georgia, serif'
const jp='700 150px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","MS PMincho",serif'
const cn='700 150px "Songti SC","Noto Serif CJK SC","SimSun","Microsoft YaHei",serif'
export const ticketFonts={print,slant,sans,cn,jp}
export function japaneseFont(typeface){
  return typeface==='kaku'?'700 150px TicketKaku,"Yu Gothic",sans-serif':
    typeface==='mincho'?'600 150px TicketJP,"Yu Mincho",serif':jp
}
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
  if(!posterFile(path)&&!ticketArt(path))return null
  const src=new URL(path,location.href)
  if(src.origin!==location.origin)return null
  const photo=await loadPhoto(src.href,18000) || await loadPhoto(src.href,30000)
  if(!photo)console.warn('Using CINELOG artwork after two failed poster loads:',path)
  return photo
}

// Tiny repeated paper fibres are laid below the ink. The photograph is drawn
// separately at the poster's original proportion, without a texture overlay.
export function paperStock(c,{paper,ink},random,texture,offset,stub=[tear,0,W-tear,H]){
  const {width,height}=c.canvas
  c.fillStyle=paper
  c.fillRect(0,0,width,height)
  const light=c.createLinearGradient(width*.2,0,width,height)
  light.addColorStop(0,'#fffdf22b')
  light.addColorStop(.5,'#ffffff06')
  light.addColorStop(1,'#673c1615')
  c.fillStyle=light
  c.fillRect(0,0,width,height)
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
  if(pattern){c.fillStyle=pattern;c.fillRect(0,0,width,height)}
  c.save()
  c.fillStyle=ink
  c.globalAlpha=.048
  c.fillRect(...stub)
  c.restore()
  if(['washi','linen','kraft'].includes(texture))textureLayer(c,texture,offset)
}

// Use the poster that actually printed for this visit, including alternate
// editions. Weight colour accents above broad areas of near-neutral tones.
export function posterHue(rgba){
  const scores=new Float64Array(36)
  for(let i=0;i<rgba.length;i+=4){
    const r=rgba[i],g=rgba[i+1],b=rgba[i+2]
    const high=Math.max(r,g,b),span=high-Math.min(r,g,b)
    if(rgba[i+3]<128||high<38||span<17)continue
    const hue=((high===r?(g-b)/span:high===g?2+(b-r)/span:4+(r-g)/span)*60+360)%360
    const saturation=span/high
    // Reduce the bias towards peach on portrait posters, while keeping
    // saturated reds, yellows and oranges in the running.
    const weight=hue>6&&hue<39&&saturation<.83 ? .18 : 1
    const amount=weight*span*saturation
    const bin=Math.round(hue/10)%36
    scores[bin]+=amount
    scores[(bin+1)%36]+=.48*amount
    scores[(bin+35)%36]+=.48*amount
  }
  const peak=Math.max(...scores)
  if(!peak)return null
  const k=scores.indexOf(peak)
  const before=scores[(k+35)%36],after=scores[(k+1)%36]
  return (360+10*(k+(after-before)/(peak+before+after)))%360
}

// Each hue range has a warm, translucent fibre wash, a deeper, cooler
// woven stock and a matched dark ink. Neutral posters keep the film colour.
const tints=[
  // hue limit, washi, linen, ink
  [  8,'#f8d8cf','#e4b6b1','#451d23'],
  [ 23,'#f9dec7','#edbea3','#452216'],
  [ 37,'#f9e2bf','#eac293','#432911'],
  [ 52,'#fbebbb','#e9d192','#3d3013'],
  [ 82,'#f1edc6','#d9d39e','#343419'],
  [139,'#e1edd1','#bad4ad','#243820'],
  [166,'#d2eddb','#a9d2be','#14372c'],
  [193,'#d0eae5','#a5cecd','#123137'],
  [205,'#d5e9f3','#aacbdf','#142f44'],
  [222,'#dbe5f7','#b2c6e5','#182947'],
  [250,'#e2e1f6','#bcbfe2','#232744'],
  [288,'#ece0f7','#ceb9e2','#352049'],
  [323,'#f4deef','#dfb8d5','#3c203b'],
  [352,'#f9dce4','#e8b6c6','#441d32'],
  [360,'#f8d8cf','#e4b6b1','#451d23']
]
// A single stub samples its own poster. On annual prints each film
// contributes the same number of pixels, independent of image resolution.
export function ticketColors(kind,photos,base){
  if(kind==='kraft')return {paper:'#d8af78',ink:'#382314'}
  if(kind!=='washi'&&kind!=='linen')return base
  const images=photos.filter(Boolean)
  if(!images.length)return base
  const collection=images.length>1
  const w=collection?24:64,h=collection?34:90
  const cols=Math.ceil(Math.sqrt(images.length))
  const sample=document.createElement('canvas')
  sample.width=w*cols;sample.height=h*Math.ceil(images.length/cols)
  const ctx=sample.getContext('2d',{willReadFrequently:true})
  if(!ctx)return base
  try{
    images.forEach((im,i)=>ctx.drawImage(im,i%cols*w,Math.floor(i/cols)*h,w,h))
    const hue=posterHue(ctx.getImageData(0,0,sample.width,sample.height).data)
    if(hue==null)return base
    const [,washi,linen,ink]=tints.find(([limit])=>hue<limit)
    return {paper:kind==='washi'?washi:linen,ink}
  }catch{
    // A restricted canvas can still use the existing stock for this film.
    return base
  }finally{
    sample.width=sample.height=0
  }
}

// Cache the seamless relief under the ink and shift it for each impression.
const tiles=new Map()
function paperTile(kind){
  if(tiles.has(kind))return tiles.get(kind)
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
  // Bilinear interpolation wraps the low-frequency pulp at all four edges.
  function field(nx,ny){
    const a=Float32Array.from({length:nx*ny},()=>rand()-.5)
    return (x,y)=>{
      const px=x*nx/side,py=y*ny/side
      const i=Math.floor(px),j=Math.floor(py),f=px-i,t=py-j
      const row=j*nx,next=(j+1)%ny*nx,k=(i+1)%nx
      return (a[row+i]*(1-f)+a[row+k]*f)*(1-t)+(a[next+i]*(1-f)+a[next+k]*f)*t
    }
  }
  const woven=kind==='linen',kraft=kind==='kraft'
  const cloud=field(8,7),pulp=field(54,kraft?144:49),grain=field(176,278)
  const tau=Math.PI*2
  for(let y=0,i=0;y<side;y++){
    for(let x=0;x<side;x++,i+=4){
      const a=cloud(x,y),b=pulp(x,y)
      let v=17*a+19*b+grain(x,y)*25+(rand()+rand()-1)*15
      if(woven){
        const u=tau*(x+.65*a)/8,w=tau*(y+.7*b)/8
        const over=Math.cos(u/2)*Math.cos(w/2)
        v=v*.6+17*((1+over)*Math.sin(u)+(1-over)*Math.sin(w))
      }else if(kraft){
        v=v*1.35+Math.sin(y*tau/24)*4
        if(rand()<.012)v-=rand()*94
      }
      const light=v>0
      pixels.data[i]=light?255:woven?26:76
      pixels.data[i+1]=light?255:woven?49:50
      pixels.data[i+2]=light?250:woven?64:22
      pixels.data[i+3]=Math.min(120,Math.abs(v)*1.75)
    }
  }
  c.putImageData(pixels,0,0)
  c.lineCap='round'
  if(!woven)for(let i=0;i<(kraft?7500:4800);i++){
    const x=rand()*side,y=rand()*side
    const theta=(rand()-.5)*(kraft?1.25:Math.PI)
    const len=3+Math.pow(rand(),3)*(kraft?17:65)
    const dx=len*Math.cos(theta),dy=len*Math.sin(theta),bend=(rand()-.5)*len*.29
    c.strokeStyle=rand()>.54?'#fffef7':'#71482a'
    c.globalAlpha=.055+rand()*(kraft ? .22 : .125)
    c.lineWidth=.5+rand()*1.6
    // Continue a strand crossing a tile boundary on the opposite edge.
    const stroke=(x,y)=>{
      c.beginPath();c.moveTo(x,y)
      c.quadraticCurveTo(x+dx/2,y+dy/2+bend,x+dx,y+dy)
      c.stroke()
    }
    stroke(x,y)
    if(x+dx>side)stroke(x-side,y)
    if(y+dy>side)stroke(x,y-side)
    if(y+dy<0)stroke(x,y+side)
  }
  tiles.set(kind,tile)
  return tile
}
function textureLayer(c,kind,offset){
  const tile=paperTile(kind)
  const pattern=c.createPattern(tile,'repeat')
  if(!pattern)return
  c.save()
  c.translate(-(offset%tile.width),-((offset>>>12)%tile.height))
  c.fillStyle=pattern
  c.fillRect(0,0,c.canvas.width+tile.width,c.canvas.height+tile.height)
  c.restore()
}

export function pen(c,color){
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

export function reel(c,x,y,r,color){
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

export function seal(c,ja,random,x=tear-215,y=858,size=292){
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
  function arcLabel(label,angle,lower){
    Array.from(label).forEach((letter,i)=>{
      const a=(i/(label.length-1)-.5)*angle*(lower?-1:1)
      s.save();s.rotate(a)
      p.text(letter,'bold 34px Arial',-15,(lower?141:-141)-11,30,22,'center')
      s.restore()
    })
  }
  arcLabel('CINEMA JOURNAL',2.38,false)
  arcLabel('CINELOG',1.56,true)
  star(s,-142,5,14);star(s,142,5,14)
  star(s,0,-64,22);star(s,-46,-61,11);star(s,46,-61,11)
  p.text(ja?'鑑賞済':'已观影',ja?jp:cn,-102,-29,204,61,'center',7)
  p.line(-77,47,77,47,3)
  p.text(year,print,-56,61,112,29,'center',16)
  // Broken edges give the impression of dry ink on uncoated stock.
  s.globalCompositeOperation='destination-out'
  for(let i=0;i<3000;i++){
    s.globalAlpha=random()*.92
    s.fillRect(random()*360-180,random()*360-180,random()*4+.5,random()*3+.5)
  }
  c.save()
  c.translate(x,y)
  c.rotate(-Math.PI/11)
  c.globalAlpha=.85
  c.drawImage(stamp,-size/2,-size/2,size,size)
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

export function barcode(c,random,x,y,w,h){
  c.save()
  c.globalAlpha=.93
  for(let bar=x;bar<x+w-12;){
    const n=2+Math.floor(random()*9)
    c.fillRect(bar,y,n,h)
    bar+=n+3+Math.floor(random()*6)
  }
  c.restore()
}

function stub(c,p,ja,show,serial,random){
  const x=tear+57,w=W-tear-114
  const label='700 60px '+sans
  p.text('SOUVENIR',print,x,67,w,55,'center',11)
  p.text(ja?'鑑賞記念券':'观影纪念票',label,x,151,w,32,'center',12)
  p.line(x,221,x+w,221,2,.68)
  p.text(ja?'スクリーン':'影厅',label,x,258,w,34,'center',5,.76)
  const screen=show.screen||'—'
  const floor=/^(.+?)(（[^）]+）)$/.exec(screen)
  if(floor){
    p.text(floor[1],details,x,321,w,54,'center',2)
    p.text(floor[2],details,x,393,w,34,'center')
  }else p.text(screen,details,x,327,w,99,'center',2)
  p.line(x,465,x+w,465,2,.48)
  p.text(ja?'座席':'座位',label,x,498,w,34,'center',5,.76)
  const seats=show.seats.length?show.seats:['—']
  const cols=seats.length<3?1:Math.ceil(Math.sqrt(seats.length))
  const rows=Math.ceil(seats.length/cols)
  const gap=Math.min(14,68/rows),cellW=(w+gap)/cols,cellH=(154+gap)/rows
  seats.forEach((seat,i)=>{
    const row=Math.floor(i/cols),num=Math.min(cols,seats.length-row*cols)
    const left=x+(i%cols+(cols-num)/2)*cellW
    p.text(seat,details,left,562+row*cellH,cellW-gap,cellH-gap,'center',3)
  })
  barcode(c,random,x,768,w,96)
  p.text('C'+shortYear+' – '+serial,'bold 50px monospace',x,907,w,37,'center',5)
}

export async function renderMemento({film,show,serial,watch,ja=false,typeface='classic',texture='original',paper:basePaper='#ffe1ab',ink:baseInk='#312117'}){
  const japanese=japaneseFont(typeface)
  const picture=artwork(film.poster,film.poster===show.ticketPoster)
  if(document.fonts)await Promise.allSettled([
    document.fonts.load(print,'CINELOG 01'),document.fonts.load(slant,year),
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
  let seed=Number(year)
  for(const ch of film.id+serial)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0
  const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const stock=ticketColors(texture,[photo],{paper:basePaper,ink:baseInk})
  const {paper,ink}=stock
  const offset=seed
  const p=pen(c,ink)
  const posterW=photo?Math.min(840,Math.round(H*photo.naturalWidth/photo.naturalHeight)):724
  const x=posterW+86,w=tear-x-86
  c.save()
  c.beginPath()
  if(c.roundRect)c.roundRect(0,0,W,H,44)
  else c.rect(0,0,W,H)
  c.clip()
  paperStock(c,stock,random,texture,offset)
  if(photo&&H*photo.naturalWidth/photo.naturalHeight>840){
    const srcW=posterW*photo.naturalHeight/H
    c.drawImage(photo,(photo.naturalWidth-srcW)/2,0,srcW,photo.naturalHeight,0,0,posterW,H)
  }else if(photo)c.drawImage(photo,0,0,posterW,H)
  else{
    c.fillStyle=ink
    c.fillRect(0,0,posterW,H)
    reel(c,posterW*.49,H*.38,124,paper)
    pen(c,paper).text('CINELOG',print,80,602,posterW-160,103,'center',15)
    pen(c,paper).text(year,slant,80,743,posterW-160,68,'center')
  }
  p.line(posterW,0,posterW,H,4,.9)
  p.line(tear,66,tear,H-66,3,.6,[14,13])
  c.fillStyle=ink
  reel(c,x+39,98,39,ink)
  p.text('CINELOG',print,x+107,67,354,63,'left',13)
  if(film.count>1){
    const repeat=(ja?'鑑賞  ':'观影  ')+watch+' / '+film.count
    p.text(repeat,details,x+505,77,w-853,43,'center',3,.8)
  }
  p.text(year,slant,x+w-313,53,313,89,'right')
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
