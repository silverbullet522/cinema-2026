import {ticketFonts,japaneseFont,pen,paperStock,ticketColors,reel,seal,barcode} from './memento.mjs?v=15'

const {print,slant,sans,cn,jp}=ticketFonts
const annualPaper={paper:'#f6e9ce',ink:'#382a1a'}

export function validSize(w,h){
  return [w,h].every(n=>Number.isInteger(n)&&n>=600&&n<=8192)&&w*h<=16000000
}

// Fit the original posters without cropping. A ticket distributes any extra
// films across rows, avoiding a single isolated poster above the perforation.
// A pure wall retains the original grid and centered last row.
export function posterLayout(width,height,ratios,pure=false){
  if(!validSize(width,height)||!ratios.length||ratios.some(r=>!Number.isFinite(r)||r<=0))throw RangeError('Invalid poster layout')
  const u=Math.min(width,height)
  const maxW=width-u*(pure ? .044 : .092)
  const header=pure ? .022 : .14,footer=pure ? .022 : .146
  const maxH=height-u*(header+footer)
  const gap=Math.min(u*(pure ? .0065 : .0052),Math.sqrt(maxW*maxH/ratios.length)*.055)
  const total=ratios.length
  let best
  for(let i=1;i<=total;i++){
    const rows=pure?Math.ceil(total/i):i
    const cols=pure?i:Math.ceil(total/rows)
    const space=maxH-gap*(rows-1)
    if(maxW<=gap*(cols-1)||space<=0)continue
    const lines=[]
    for(let start=0,row=0;row<rows;row++){
      const n=pure?Math.min(cols,total-start):Math.ceil((total-start)/(rows-row))
      const sum=ratios.slice(start,start+n).reduce((a,b)=>a+b,0)
      let h=(maxW-gap*(n-1))/sum
      if(pure&&n<cols)h=Math.min(h,lines[0].h)
      lines.push({start,n,sum,h})
      start+=n
    }
    const fullH=lines.reduce((a,r)=>a+r.h,0)
    const scale=Math.min(1,space/fullH)
    const area=lines.reduce((a,r)=>a+r.sum*(r.h*scale)**2,0)
    const uneven=pure?total%cols:total%rows
    const score=area*(uneven ? (pure ? .955 : .99) : 1)
    if(best&&best.score>=score)continue
    const top=u*header+Math.max(0,space-fullH*scale)*(pure ? .54 : .48)
    let y=top,span=0
    const items=[]
    for(const line of lines){
      const h=line.h*scale
      const rowW=line.sum*h+gap*(line.n-1)
      let x=(width-rowW)/2
      span=Math.max(span,rowW)
      for(let j=0;j<line.n;j++){
        const w=h*ratios[line.start+j]
        items.push({x,y,w,h})
        x+=w+gap
      }
      y+=h+gap
    }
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

// Draw the complete die-cut outline once. The contact shadow follows the
// four cutouts, including the two ends of the horizontal tear line.
function ticketPath(c,w,h,inset,tear){
  const x=inset,y=inset,r=inset*.79,bite=inset*.55,hole=inset*.88
  const right=w-inset,bottom=h-inset
  c.beginPath()
  c.moveTo(x+r,y)
  c.arc(w/2,y,bite,Math.PI,0,true)
  c.arcTo(right,y,right,bottom,r)
  c.arc(right,tear,hole,-Math.PI/2,-Math.PI*1.5,true)
  c.arcTo(right,bottom,x,bottom,r)
  c.arc(w/2,bottom,bite,0,-Math.PI,true)
  c.arcTo(x,bottom,x,y,r)
  c.arc(x,tear,hole,Math.PI/2,-Math.PI/2,true)
  c.arcTo(x,y,right,y,r)
  c.closePath()
}

function heading(c,p,title,font,ink,x,span,top,bottom,u){
  const right=x+span
  const center=(top+bottom)/2
  const h=Math.min((bottom-top)*.42,span*.066)
  const logo=Math.min(h,span*.051)
  const r=logo*.42
  reel(c,x+r,center,r,ink)
  p.text('CINELOG',print,x+r*2.75,center-logo*.34,span*.24-r*2.75,logo*.68,'left',13)
  p.text(title,font,x+span*.27,center-h*.45,span*.46,h*.9,'center',24)
  p.text('2026',slant,right-span*.24,center-h*.5,span*.24,h,'right')
  p.line(x,bottom,right,bottom,u*.00185,.85)
  p.line(x,bottom+u*.005,right,bottom+u*.005,u*.00076,.78)
}

function months(c,p,values,x,y,w,h,ink){
  const peak=Math.max(1,...values)
  const step=w/12
  c.save()
  values.forEach((n,i)=>{
    const center=x+(i+.5)*step
    const color=n===peak?'#a43328':ink
    const size=h*.58*n/peak
    c.fillStyle=color
    c.globalAlpha=n===peak?1:.82
    if(n)c.fillRect(center-step*.26,y+h*.58-size,step*.52,size)
    p.text(String(i+1).padStart(2,'0'),print,center-step*.368,y+h*.78,step*.736,h*.22,'center',3)
  })
  c.restore()
}

function counterfoil(c,p,ja,{catalog,summary},ink,random,x,span,tear,bottom,u){
  const center=(tear+bottom)/2
  const h=Math.min((bottom-tear)*.67,span*.11)
  const labels=ja?['作品数','鑑賞回数','映画館数']:['电影作品','观影场次','到访影院']
  const totals=[catalog.length,summary.count,summary.venues]
  const cell=span*.139
  const rule=at=>p.line(at,center-h*.45,at,center+h*.45,u*.0009,.43)
  for(let i=0;i<3;i++){
    const left=x+i*cell
    p.text(totals[i],print,left,center-h*.485,cell,h*.625,'center',3)
    p.text(labels[i],'700 64px '+sans,left,center+h*.28,cell,h*.19,'center',7,.84)
    rule(left+cell)
  }
  months(c,p,summary.months,x+span*.443,center-h*.443,span*.255,h*.894,ink)
  seal(c,ja,random,x+span*.765,center,Math.min(h*1.5,span*.128))
  rule(x+span*.83)
  const left=x+span*.854,w=span*.146
  p.text('SOUVENIR',print,left,center-h*.49,w,h*.26,'center',12)
  c.save()
  c.translate(left,center-h*.105)
  c.scale(w/326,1)
  c.fillStyle=ink
  barcode(c,random,0,0,326,h*.36)
  c.restore()
  const number='C26 – '+String(summary.count).padStart(3,'0')
  p.text(number,'bold 50px monospace',left,center+h*.34,w,h*.163,'center',9)
}

function ticket(c,layout,width,height,ja,view,texture,stock,title,font,dark){
  const u=Math.min(width,height),border=u*.02
  const {ink,paper}=stock
  const span=Math.max(layout.span,width-u*.21)
  const x=(width-span)/2
  const head=layout.top-.023*u-(layout.top-.14*u)*.2
  const tear=layout.bottom+.021*u+(height-layout.bottom-.146*u)*.2
  const p=pen(c,ink)
  let seed=2026
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  ticketPath(c,width,height,border,tear)
  c.save()
  c.fillStyle=paper
  c.shadowOffsetY=.005*u
  c.shadowBlur=.012*u
  c.shadowColor=dark?'rgba(0,0,0,.78)':'rgba(48,40,30,.21)'
  c.fill()
  c.restore()
  c.save()
  c.clip()
  paperStock(c,stock,random,texture,seed,[0,tear,width,height-tear])
  heading(c,p,title,font,ink,x,span,border,head,u)
  p.line(border*2.33,tear,width-border*2.33,tear,u*.0013,.62,[u*.006,u*.0054])
  counterfoil(c,p,ja,view,ink,random,x,span,tear,height-border,u)
  c.restore()
}

function titleOnly(c,p,f,ja,font,{x,y,w,h},ink){
  c.save()
  c.fillStyle=ink
  c.globalAlpha=.085
  c.fillRect(x,y,w,h)
  c.restore()
  const chars=Array.from((ja?f.ja:f.zh||f.ja)||'')
  const lines=Math.min(5,Math.ceil(chars.length/8))
  for(let i=0;i<lines;i++){
    const label=chars.slice(i*8,(i+1)*8).join('')+(i===4&&chars.length>40?'…':'')
    p.text(label,font,x+w*.07,y+h*(.5+(i-lines/2)*.085),w*.86,h*.065,'center')
  }
}

export async function renderSouvenir({view,ja,width=2904,height=3468,pure=false,dark=false,texture='original',typeface='classic',cache=new Map()}){
  if(!validSize(width,height))throw RangeError('Invalid print size')
  const title=ja?'映画鑑賞記録':'观影手记'
  const font=ja?japaneseFont(typeface):cn
  const fonts=document.fonts&&!pure?Promise.allSettled([
    document.fonts.load(print,'CINELOG SOUVENIR 0123456789'),
    document.fonts.load(slant,'2026'),
    document.fonts.load(font,title),
    document.fonts.load(ja?jp:cn,ja?'鑑賞済':'已观影')
  ]):null
  const images=await Promise.all(view.catalog.map(({poster})=>{
    if(!cache.has(poster))cache.set(poster,loadPoster(poster))
    return cache.get(poster)
  }))
  await fonts
  const ratios=images.map(im=>im?im.naturalWidth/im.naturalHeight:1/Math.SQRT2)
  const layout=posterLayout(width,height,ratios,pure)
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  const c=canvas.getContext('2d',{alpha:false})
  if(!c)throw Error('Canvas unavailable')
  c.imageSmoothingEnabled=true
  c.imageSmoothingQuality='high'
  const stock=pure?{ink:dark?'#f8f3e9':'#1b1a19'}:ticketColors(texture,images,annualPaper)
  c.fillStyle=pure?(dark?'#121315':'#f6f3eb'):(dark?'#101113':'#efeee9')
  c.fillRect(0,0,width,height)
  if(!pure)ticket(c,layout,width,height,ja,view,texture,stock,title,font,dark)
  const p=pen(c,stock.ink)
  layout.items.forEach((item,i)=>{
    const {x,y,w,h}=item
    if(images[i])c.drawImage(images[i],x,y,w,h)
    else titleOnly(c,p,view.catalog[i],ja,font,item,stock.ink)
  })
  return canvas
}
