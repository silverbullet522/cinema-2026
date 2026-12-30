// A public, language-specific print. Only the public catalog and totals
// enter the compositor. Never pass a private ticket, user URL or key to it.
const ink = '#101113'
const ivory = '#f6f1e6'
const gold = '#ffbd55'
const display = '800 400px Barlow, Impact, sans-serif'
const small = '700 38px Arial, sans-serif'
const face = '"Hiragino Sans","Yu Gothic UI","Microsoft YaHei","PingFang SC",system-ui,sans-serif'
const width = 2160
const margin = 96
const span = width - 2 * margin

async function loadPoster(path) {
  // Only draw local posters, so added URLs never taint the PNG.
  if (!/^img\/m\d+\.webp$/.test(path)) return null
  const image = new Image()
  image.decoding = 'async'
  let timer
  try {
    image.src = path
    await Promise.race([
      image.decode(),
      new Promise(resolve => {timer = setTimeout(resolve, 8000)})
    ])
    return image.complete && image.naturalWidth ? image : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

function printer(ctx) {
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  function punch(x, y, radius) {
    ctx.fillStyle = ink
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI*2)
    ctx.fill()
  }
  function paper(x,y,w,h,radius) {
    ctx.fillStyle=gold
    ctx.beginPath()
    if(ctx.roundRect)ctx.roundRect(x,y,w,h,radius)
    else ctx.rect(x,y,w,h)
    ctx.fill()
  }
  // Position visible glyph bounds even across different CJK font metrics.
  function type(content, font, x, y, w, h, color, align='left', tracking=0) {
    const str=String(content)
    ctx.save()
    ctx.font=font
    ctx.letterSpacing=tracking+'px'
    ctx.textBaseline='alphabetic'
    const m=ctx.measureText(str)
    const left=m.actualBoundingBoxLeft || 0
    const actualW=left+m.actualBoundingBoxRight || m.width || 1
    const actualH=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent || h
    const ratio=Math.min(h/actualH,w/actualW)
    const dx=(w-actualW*ratio)*(align==='center' ? .5 : align==='right' ? 1 : 0)
    const dy=(h-actualH*ratio)/2
    ctx.translate(x+dx,y+dy)
    ctx.scale(ratio,ratio)
    ctx.fillStyle=color
    ctx.fillText(str,left,m.actualBoundingBoxAscent || h)
    ctx.restore()
  }
  return {rect,punch,paper,type}
}

function header(ctx,draw,ja,months) {
  const {rect,type}=draw
  // Miniature ticket at the masthead and a histogram of the actual year.
  ctx.save()
  ctx.translate(margin+42,96)
  ctx.rotate(-.18)
  draw.paper(-42,-30,84,60,5)
  draw.punch(-42,0,8)
  draw.punch(42,0,8)
  for(let y=-24;y<30;y+=13)rect(-21,y,4,8,ink)
  ctx.fillStyle=ink
  ctx.beginPath()
  for(let i=0;i<10;i++) {
    const angle=i*Math.PI/5-Math.PI/2,r=i%2?8.5:18
    ctx.lineTo(10+r*Math.cos(angle),r*Math.sin(angle))
  }
  ctx.fill()
  ctx.restore()
  type('CINELOG',display,margin+116,69,310,54,ivory,'left',35)
  rect(540,96,929,2,'#56534e')
  type('JAN',small,1502,83,86,26,ivory,'left',5)
  const peak=Math.max(...months,1)
  months.forEach((n,i)=>{
    const h=Math.max(4,Math.round(n/peak*67))
    rect(1622+i*27,126-h,17,h,n===peak?gold:'#bdb7ac')
  })
  type('DEC',small,1974,83,90,26,ivory,'right',5)
  type('2026',display,margin,184,925,270,gold)
  const heading=ja?'映画鑑賞記録':'观影手记'
  const font=ja?'900 200px '+face:'900 200px Title,'+face
  type(heading,font,1060,194,span-964,164,ivory,'right',ja ? 12 : 35)
  type('MY YEAR IN CINEMA',small,1060,398,span-964,43,ivory,'right',12)
}

function stub(draw,ja,y,count,summary) {
  const {rect,punch,type}=draw
  const h=364,perforation=1628
  draw.paper(margin,y,span,h,24)
  for(const edge of [margin,width-margin])punch(edge,y+h/2,28)
  for(const edge of [y,y+h])punch(perforation,edge,23)
  for(let i=0;i<18;i++)rect(perforation-2,y+34+i*17,4,9,'#685022')
  type('2026',display,margin+74,y+44,100,37,ink,'left',20)
  rect(margin+201,y+62,980,3,'#8a6424')
  type('ADMIT ONE',small,margin+1206,y+50,247,26,ink,'right',6)
  const labels=ja?['作品数','鑑賞回数','映画館数','特別上映']:['电影作品','观影场次','到访影院','特殊场次']
  const totals=[count,summary.count,summary.venues,summary.special]
  totals.forEach((value,i)=>{
    const x=margin+56+i*355
    if(i)rect(x-1,y+133,2,160,'#be8b36')
    type(value,display,x,y+120,355,117,ink,'center')
    type(labels[i],'700 52px '+face,x,y+272,355,39,ink,'center',4)
  })
  // Decorative stripes and public film / screening totals only.
  const serial='2026 '+String(count).padStart(3,'0')+' '+String(summary.count).padStart(3,'0')
  const lines=[3,2,1,1,4,1,1,2,1,2,4,2,1,3,2,1,1,3,4,2,2,1,2,2,1,1,3,1,3,2,1,1,2,3,2,2,1,3,2,1,3]
  let x=perforation+68
  const unit=300/lines.reduce((a,b)=>a+b,0)
  lines.forEach((n,i)=>{
    if(i%2===0)rect(Math.round(x),y+83,Math.round(x+n*unit)-Math.round(x),144,ink)
    x+=n*unit
  })
  type(serial,'600 38px monospace',perforation+65,y+253,306,31,ink,'center',4)
}

function fallback(draw,f,ja,x,y,w,h){
  draw.rect(x,y,w,h,'#232428')
  draw.type('CINELOG',display,x+w*.1,y+h*.14,w*.8,h*.045,gold,'center',40)
  const chars=Array.from(ja?f.ja:f.zh||f.ja)
  const lines=Math.min(5,Math.ceil(chars.length/8))
  for(let k=0;k<lines;k++){
    const label=chars.slice(k*8,(k+1)*8).join('')+(k===4&&chars.length>40?'…':'')
    draw.type(label,'700 44px '+face,x+w*.07,y+h*(.5+(k-lines/2)*.085),w*.86,h*.065,ivory,'center')
  }
}

export async function renderSouvenir({view,ja}) {
  const {catalog,summary}=view
  const count=catalog.length
  const columns=count<10?3:count<25?4:count<=40?5:Math.ceil(Math.sqrt(count*5/7))
  const gap=Math.min(20,100/columns)
  const tileH=Math.round((span-(columns-1)*gap)/columns*Math.SQRT2)
  const images=await Promise.all(catalog.map(f=>loadPoster(f.poster)))
  if(document.fonts)await Promise.allSettled([
    document.fonts.load(display,'2026 CINELOG'),
    document.fonts.load('900 200px Title','观影手记')
  ])
  // Justify each row using its exact aspect ratios. No clipping of poster edges.
  const items=[]
  let y=521
  for(let start=0;start<count;start+=columns) {
    const row=images.slice(start,start+columns)
    const ratios=row.map(im=>im?im.naturalWidth/im.naturalHeight:1/Math.SQRT2)
    const total=ratios.reduce((a,b)=>a+b,0)
    const fit=(span-gap*(row.length-1))/total
    const h=row.length===columns?fit:Math.min(fit,tileH)
    let x=margin+(span-total*h-gap*(row.length-1))/2
    ratios.forEach(ratio=>{
      const w=h*ratio
      items.push({x,y,w,h})
      x+=w+gap
    })
    y+=h+gap
  }
  const bottom=count?Math.round(y-gap+62):y
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=bottom+364+margin
  const ctx=canvas.getContext('2d',{alpha:false})
  if (!ctx) throw Error('Canvas unavailable')
  const draw=printer(ctx)
  draw.rect(0,0,width,canvas.height,ink)
  ctx.imageSmoothingEnabled=true
  ctx.imageSmoothingQuality='high'
  header(ctx,draw,ja,summary.months)
  items.forEach(({x,y,w,h},i)=>{
    if(images[i])ctx.drawImage(images[i],x,y,w,h)
    else fallback(draw,catalog[i],ja,x,y,w,h)
  })
  stub(draw,ja,bottom,count,summary)
  return canvas
}
