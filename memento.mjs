// The collectible is made solely from one public catalog entry.
// The stripes are decorative, not a scannable cinema ticket.
const W=2680, H=1024, tear=2240
const sans='"Hiragino Sans","Yu Gothic UI","Microsoft YaHei","PingFang SC",system-ui,sans-serif'
const print='800 128px Barlow, Impact, sans-serif'
const slant='italic 400 180px Reel, Georgia, serif'
const jp='700 150px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","MS PMincho",serif'
const cn='700 150px "Songti SC","Noto Serif CJK SC","SimSun","Microsoft YaHei",serif'
const formatNames={'特别场':'特別上映','其他制式':'その他','普通场':'通常上映'}

async function artwork(path){
  // No remote posters, even those that would allow CORS.
  if(!/^img\/m[0-9]+\.webp$/.test(path))return null
  const src=new URL(path,location.href)
  if(src.origin!==location.origin)return null
  const image=new Image()
  image.crossOrigin='anonymous'
  let timer
  try{
    image.src=src.href
    await Promise.race([image.decode(),new Promise(resolve=>{timer=setTimeout(resolve,7000)})])
    return image.complete && image.naturalWidth ? image : null
  }catch{return null}
  finally{clearTimeout(timer)}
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

function titles(c,p,film,ja,x,width){
  const main=ja?film.ja:(film.zh||film.ja)
  const subtitle=!ja&&film.zh&&film.zh!==film.ja?film.ja:''
  const font=ja||!film.zh?jp:cn
  const lines=titleLines(c,main,font)
  const block=subtitle?302:376
  const maxH=Math.min(230,block/(lines.length*1.18-.18))
  c.save()
  c.font=font
  let h=maxH
  for(const line of lines){
    const m=c.measureText(line)
    h=Math.min(h,width*(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent||140)/(m.width||1))
  }
  c.restore()
  const start=464-(h*(lines.length*1.18-.18)+(subtitle?94:0))/2
  lines.forEach((line,i)=>p.text(line,font,x,start+i*h*1.18,width,h))
  if(subtitle)p.text(subtitle,'500 58px '+sans,x,start+h*(lines.length*1.18-.18)+47,width,47,'left',2,.78)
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
  p.text('2026',print,-56,61,112,29,'center',16)
  // Broken edges give the impression of dry ink on uncoated stock.
  s.globalCompositeOperation='destination-out'
  for(let i=0;i<3000;i++){
    s.globalAlpha=random()*.92
    s.fillRect(random()*360-180,random()*360-180,random()*4+.5,random()*3+.5)
  }
  c.save()
  c.translate(tear-256,822)
  c.rotate(-Math.PI/11)
  c.globalAlpha=.85
  c.drawImage(stamp,-168,-168,336,336)
  c.restore()
}

function stub(c,p,ja,film,random){
  const x=tear+73,w=W-tear-146
  p.text('SOUVENIR',print,x,82,w,58,'center',11)
  p.text(ja?'鑑賞記念券':'观影纪念票','700 60px '+sans,x,174,w,34,'center',12)
  p.line(x,248,x+w,248,2,.68)
  // The ornamental bar widths are seeded by the public catalog id only.
  c.save()
  c.globalAlpha=.93
  for(let y=293;y<820;){
    const n=2+Math.floor(random()*10)
    c.fillRect(x+10,y,w-20,n)
    y+=n+3+Math.floor(random()*7)
  }
  c.restore()
  p.line(x,869,x+w,869,2,.68)
  const m=/^m(\d+)$/.exec(film.id)
  const serial=m?'C26 – '+m[1].padStart(3,'0'):'CINELOG'
  p.text(serial,'bold 50px monospace',x,908,w,37,'center',5)
}

export async function renderMemento({film,ja=false,paper='#ffe1ab',ink='#312117'}){
  const picture=artwork(film.poster)
  if(document.fonts)await Promise.allSettled([
    document.fonts.load(print,'CINELOG 01'),document.fonts.load(slant,'2026'),
    document.fonts.load(ja?jp:cn,ja?'鑑賞済':'已观影')
  ])
  const photo=await picture
  const canvas=document.createElement('canvas')
  canvas.width=W;canvas.height=H
  const c=canvas.getContext('2d')
  if(!c)throw Error('Canvas unavailable')
  c.imageSmoothingEnabled=true
  c.imageSmoothingQuality='high'
  let seed=2026
  for(const ch of String(film.id))seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0
  const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const p=pen(c,ink)
  const posterW=photo?Math.round(H*photo.naturalWidth/photo.naturalHeight):724
  const x=posterW+100,w=tear-x-92
  c.save()
  c.beginPath()
  if(c.roundRect)c.roundRect(0,0,W,H,44)
  else c.rect(0,0,W,H)
  c.clip()
  paperStock(c,paper,ink,random)
  if(photo)c.drawImage(photo,0,0,posterW,H)
  else{
    c.fillStyle=ink
    c.fillRect(0,0,posterW,H)
    reel(c,posterW*.49,H*.38,124,paper)
    pen(c,paper).text('CINELOG',print,80,602,posterW-160,103,'center',15)
    pen(c,paper).text('2026',slant,80,743,posterW-160,68,'center')
  }
  p.line(posterW,0,posterW,H,4,.9)
  p.line(tear,66,tear,H-66,3,.6,[14,13])
  c.fillStyle=ink
  reel(c,x+44,127,44,ink)
  p.text('CINELOG',print,x+120,92,392,71,'left',13)
  p.text('2026',slant,x+w-366,74,366,101,'right')
  p.line(x,222,x+w,222,4,.85)
  p.line(x,234,x+w,234,1.5,.8)
  titles(c,p,film,ja,x,w)
  p.line(x,708,tear-441,708,3,.65)
  p.line(x+234,760,x+234,932,2,.44)
  const label='700 54px '+sans
  p.text(ja?'鑑賞回数':'观影次数',label,x,764,196,35,'left',4,.78)
  p.text(String(film.count).padStart(2,'0'),print,x,835,188,100)
  const tagX=x+295,tagW=tear-445-tagX
  p.text(ja?'上映形式':'放映制式',label,tagX,764,tagW,35,'left',4,.78)
  const names=(film.formats||[]).map(t=>ja&&Object.hasOwn(formatNames,t)?formatNames[t]:t)
  const formatFont='800 116px Barlow,'+sans
  const text=names.length?names.join('  ·  '):(ja?'通常上映':'普通场')
  if(names.length>3){
    const i=Math.ceil(names.length/2)
    p.text(names.slice(0,i).join('  ·  '),formatFont,tagX,822,tagW,51)
    p.text(names.slice(i).join('  ·  '),formatFont,tagX,891,tagW,51)
  }else p.text(text,formatFont,tagX,843,tagW,84)
  seal(c,ja,random)
  c.fillStyle=ink
  stub(c,p,ja,film,random)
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
