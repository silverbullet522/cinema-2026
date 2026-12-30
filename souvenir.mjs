// Only original film posters and aggregate viewing statistics enter the print.
const display='800 280px Barlow, Impact, sans-serif'
const numerals='italic 400 340px Reel, Georgia, serif'
const face='"Hiragino Sans","Yu Gothic UI","Microsoft YaHei","PingFang SC",system-ui,sans-serif'

export function validSize(w,h){
  return [w,h].every(n=>Number.isInteger(n)&&n>=600&&n<=8192)&&w*h<=16000000
}

// Justify rows using the original image ratios. Score candidate column counts
// by their actual printed area. Keep the last row centered at the same scale.
export function posterLayout(width,height,ratios,pure=false){
  if(!validSize(width,height)||!ratios.length||ratios.some(r=>!Number.isFinite(r)||r<=0))throw RangeError('Invalid poster layout')
  const u=Math.min(width,height)
  const maxW=width-u*(pure ? .044 : .068)
  const header=pure ? .022 : .141, footer=pure ? .022 : .102
  const maxH=height-u*(header+footer)
  const gap=Math.min(u*.0065,Math.sqrt(maxW*maxH/ratios.length)*.055)
  let best
  for(let cols=1;cols<=ratios.length;cols++){
    const rows=Math.ceil(ratios.length/cols)
    const w=maxW-gap*(cols-1), h=maxH-gap*(rows-1)
    if(w<=0||h<=0)continue
    const sums=[]
    for(let i=0;i<ratios.length;i+=cols)sums.push(ratios.slice(i,i+cols).reduce((a,b)=>a+b,0))
    const target=w/sums[0]
    const heights=sums.map((sum,i)=>{
      const n=Math.min(cols,ratios.length-i*cols)
      const fit=(maxW-gap*(n-1))/sum
      return n===cols?fit:Math.min(fit,target)
    })
    const total=heights.reduce((a,b)=>a+b,0)
    const scale=Math.min(1,h/total)
    const area=sums.reduce((a,sum,i)=>a+sum*(heights[i]*scale)**2,0)
    // Prefer a complete rectangle when a ragged last row would only
    // increase poster area marginally.
    const score=area*(ratios.length%cols ? .955 : 1)
    if(best&&best.score>=score)continue
    const span=w*scale+gap*(cols-1)
    const top=u*header+(h-total*scale)*.54
    let y=top
    const items=[]
    sums.forEach((sum,row)=>{
      const n=Math.min(cols,ratios.length-row*cols)
      const rh=heights[row]*scale
      let x=(width-sum*rh-gap*(n-1))/2
      for(let j=0;j<n;j++){
        const rw=rh*ratios[items.length]
        items.push({x,y,w:rw,h:rh})
        x+=rw+gap
      }
      y+=rh+gap
    })
    best={items,cols,score,span,top,bottom:y-gap}
  }
  return best
}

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
  return {rect,type}
}

const tones={
  light:{paper:'#f6f3eb',ink:'#1b1a19',accent:'#c03928',muted:'#595650',blank:'#e5e2db'},
  dark:{paper:'#121315',ink:'#f8f3e9',accent:'#ff815f',muted:'#b9b7b1',blank:'#252527'}
}

function typography({rect,type},layout,width,height,ja,{catalog,summary},{ink,accent,muted}){
  const u=Math.min(width,height)
  const span=Math.max(width-u*.2,layout.span)
  const x=(width-span)/2, right=x+span
  const head=(layout.top-.087*u)*.55
  type('2026',numerals,x,head,u*.42,u*.081,accent)
  type(ja?'映画鑑賞記録':'观影手记','900 170px '+(ja?'Screen,':'Title,')+face,
       right-.48*u,head+.004*u,u*.48,u*.047,ink,'right',18)
  type('MY YEAR IN CINEMA','600 44px Arial, sans-serif',right-.48*u,head+.068*u,u*.48,u*.0125,ink,'right',12)

  const y=layout.bottom+(height-layout.bottom-u*.051)*.47
  const labels=ja?['作品数','鑑賞回数','映画館数','特別上映']:['电影作品','观影场次','到访影院','特殊场次']
  const step=(span-.277*u)/4
  const totals=[catalog.length,summary.count,summary.venues,summary.special]
  totals.forEach((n,i)=>{
    const left=x+i*step
    type(n,display,left,y,.12*u,.032*u,ink)
    type(labels[i],'600 58px '+face,left,y+.042*u,.136*u,.011*u,muted,'left',5)
  })
  // One bar per month, with the busiest month (including ties) in vermilion.
  const peak=Math.max(...summary.months,1)
  const dx=.024*u
  summary.months.forEach((n,i)=>{
    const left=right-(11-i)*dx-.014*u
    const h=.032*u*n/peak
    const color=n===peak?accent:muted
    if(n)rect(left,y+.032*u-h,.014*u,h,color)
    type(String(i+1).padStart(2,'0'),display,left,y+.042*u,.014*u,.011*u,color,'center')
  })
}

function titleOnly(draw,f,ja,{x,y,w,h},theme){
  draw.rect(x,y,w,h,theme.blank)
  const chars=Array.from((ja?f.ja:f.zh||f.ja)||'')
  const lines=Math.min(5,Math.ceil(chars.length/8))
  for(let i=0;i<lines;i++){
    const label=chars.slice(i*8,(i+1)*8).join('')+(i===4&&chars.length>40?'…':'')
    draw.type(label,'700 44px '+face,x+w*.07,y+h*(.5+(i-lines/2)*.085),w*.86,h*.065,theme.ink,'center')
  }
}

export async function renderSouvenir({view,ja,width=2904,height=3468,pure=false,dark=false,cache=new Map()}){
  if(!validSize(width,height))throw RangeError('Invalid print size')
  const theme=tones[dark?'dark':'light']
  const images=await Promise.all(view.catalog.map(({poster})=>{
    if(!cache.has(poster))cache.set(poster,loadPoster(poster))
    return cache.get(poster)
  }))
  if(document.fonts&&!pure)await Promise.allSettled([
    document.fonts.load(display,'0123456789'),
    document.fonts.load(numerals,'2026'),
    ja?document.fonts.load('700 170px Screen','映画鑑賞記録'):document.fonts.load('900 170px Title','观影手记')
  ])
  const ratios=images.map(im=>im?im.naturalWidth/im.naturalHeight:1/Math.SQRT2)
  const layout=posterLayout(width,height,ratios,pure)
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  const ctx=canvas.getContext('2d',{alpha:false})
  if(!ctx)throw Error('Canvas unavailable')
  const draw=printer(ctx)
  draw.rect(0,0,width,height,theme.paper)
  ctx.imageSmoothingEnabled=true
  ctx.imageSmoothingQuality='high'
  layout.items.forEach((item,i)=>{
    const {x,y,w,h}=item
    if(images[i])ctx.drawImage(images[i],x,y,w,h)
    else titleOnly(draw,view.catalog[i],ja,item,theme)
  })
  if(!pure)typography(draw,layout,width,height,ja,view,theme)
  return canvas
}
