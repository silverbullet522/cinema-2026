import {year,shortYear,posterFile,posterPart} from './edition.mjs?v=18'
import {reviewNumbers,weekNames} from './recap.mjs?v=18'
import {annualPapers} from './tickets.mjs?v=18'
import {ticketFonts,japaneseFont,pen,paperStock,reel,seal,barcode} from './memento.mjs?v=18'

const {print,slant,sans,cn,jp}=ticketFonts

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
  if (!posterFile(path)) return null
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
  p.text(year,slant,right-span*.24,center-h*.5,span*.24,h,'right')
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
  const number='C'+shortYear+' – '+String(summary.count).padStart(3,'0')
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
  let seed=Number(year)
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

function printPicture(c,im,film,x,y,w,h,pure=false){
  c.drawImage(im,x,y,w,h)
  const part=posterPart(film.poster)
  if(pure||!part)return
  const top=y+h*.844
  c.save()
  c.fillStyle='#a43328'
  c.fillRect(x,top,w*.39,w*.139)
  pen(c,'#fff8e9').text('PART '+part,print,x+w*.03,top+w*.028,w*.33,w*.083,'center',10)
  c.restore()
}

// The recap fits inside the same printed frame as the poster wall. Each
// section uses local coordinates so text and pictures keep their proportions.
function drawReview(c,layout,view,images,stock,font,ja){
  const {summary:s,catalog,review:r}=view
  const t=(zh,jp)=>ja?jp:zh
  const ink=stock.ink,red='#a43328',p=pen(c,ink),accent=pen(c,red)
  const label='700 82px '+sans
  const unit=t('场','回')
  const index=new Map(catalog.map((film,i)=>[film.id,i]))
  const filmName=id=>{
    const f=catalog[index.get(id)]
    return ja?f.ja:f.zh||f.ja
  }
  const dateText=show=>show.date.slice(5).replace('-','.')
  const scaleUnit=layout.span/1000
  const height=(layout.bottom-layout.top)/scaleUnit
  c.save()
  c.translate((c.canvas.width-layout.span)/2,layout.top)
  c.scale(scaleUnit,scaleUnit)
  const line=(x,y,w)=>p.line(x,y,x+w,y,1.1,.56)
  const middle=(value,face,x,y,w,h,tracking=0,opacity=1)=>p.text(value,face,x,y,w,h,'center',tracking,opacity)
  function picture(show,x,y,w,h){
    const i=index.get(show.film)
    const im=images[i]
    if(!im){titleOnly(c,p,catalog[i],ja,font,{x,y,w,h},ink);return}
    const scale=Math.min(w/im.naturalWidth,h/im.naturalHeight)
    const dw=im.naturalWidth*scale,dh=im.naturalHeight*scale
    printPicture(c,im,catalog[i],x+(w-dw)/2,y+(h-dh)/2,dw,dh)
  }
  function highlights(y,h){
    const a=Math.min(h,339)
    for(const [show,left,tag] of [[r.first,0,t('首场','最初')],[r.last,800,t('末场','最後')]]){
      picture(show,left,y,200,h-a*.199)
      middle(tag+'   '+dateText(show),label,left,y+h-a*.157,200,a*.084,3)
    }
    const center=y+h/2
    middle(t('累计放映时长','合計上映時間'),font,220,center-a*.432,560,a*.115,22)
    const main=center-a*.234
    const big=a*.355
    if(s.unknown<s.count){
      p.text(Math.floor(s.duration/60),print,215,main,164,big,'right',4)
      p.text(t('小时','時間'),label,392,main+big*.60,91,big*.37)
      p.text(s.duration%60,print,495,main,166,big,'right',4)
      p.text('分',label,677,main+big*.60,90,big*.37)
    }else middle('—',font,220,main,560,big)
    const note=s.unknown?t('仅统计有散场时间的场次','終了時刻の記録がある回のみ'):t('含映前时间','予告編等を含む')
    middle(note,label,212,center+a*.17,576,a*.061,4,.65)
    const details=t(s.tickets+' 张票   ·   '+s.together+' 场同行   ·   周末 '+r.weekend+' 场',
      'チケット '+s.tickets+'枚   ·   同行 '+s.together+'回   ·   土日 '+r.weekend+'回')
    middle(details,label,212,center+a*.318,576,a*.084,2)
  }
  function metrics(y,h){
    line(0,y,1000)
    const v=Math.min(h,157)
    const center=y+h/2
    reviewNumbers(r,ja).forEach(([n,caption],i)=>{
      const x=200*i
      if(i)p.line(x,center-v*.31,x,center+v*.31,1,.4)
      middle(n,print,x+8,center-v*.346,184,v*.415,3)
      middle(caption,label,x+6,center+v*.164,188,v*.178,3,.85)
    })
    line(0,y+h,1000)
  }
  function lists(y,h,expanded){
    const top=y+h*.118,body=y+h*.365,step=h*.198
    const column=expanded?467:345
    const head=(name,x,w)=>p.text(name,font,x,top,w,h*.13,'left',9)
    const row=(name,n,i,x)=>{
      const at=body+step*i
      p.text(name,label,x,at,column-61,h*.096,'left')
      p.text(n+unit,label,x+column-56,at,56,h*.096,'right')
      if(i<2)p.line(x,at+h*.145,x+column,at+h*.145,.8,.24)
    }
    head(t('常去影院','よく行った映画館'),0,column)
    r.venues.slice(0,3).forEach(([name,n],i)=>row(name,n,i,0))
    const right=1000-column
    head(t('一看再看','再鑑賞した作品'),right,column)
    r.repeats.slice(0,3).forEach(([id,n],i)=>row(filmName(id),n,i,right))
    if(!r.repeats.length)p.text(t('每部电影只看了一次','全作品を1回ずつ鑑賞'),label,right,body,column,h*.1,'left',3,.7)
    if(!expanded)week(column+32,y+h*.136,1000-2*column-64,h*.731)
    for(const x of expanded?[500]:[column+16,right-16])p.line(x,top,x,y+h*.867,1,.29)
  }
  function week(x,y,w,h){
    const step=w/7,peak=Math.max(...r.week,1)
    const days=weekNames(ja)
    for(const [i,n] of r.week.entries()){
      const left=x+step*i,bar=n/peak*h*.58,base=y+h*.76
      const color=n===peak?accent:p
      c.fillStyle=n===peak?red:ink
      c.fillRect(left+.258*step,base-bar,step*.484,bar)
      color.text(n,print,left,base-bar-h*.169,step,h*.13,'center')
      color.text(days[i],label,left,y+h*.856,step,h*.126,'center')
    }
  }
  function expandedCharts(y,h){
    line(0,y,1000)
    p.text(t('一周观影分布','曜日別の鑑賞回数'),font,0,y+h*.097,445,Math.min(37,h*.128),'left',9)
    week(0,y+h*.29,462,h*.61)
    p.line(500,y+h*.1,500,y+h*.9,1,.31)
    p.text(t('放映制式','上映形式'),font,533,y+h*.097,451,Math.min(37,h*.128),'left',9)
    const most=Object.entries(s.byFormat).filter(([k])=>!['特别场','其他制式'].includes(k)).sort((a,b)=>b[1]-a[1]).slice(0,5)
    if(!most.length)p.text(t('普通场','通常上映'),label,533,y+h*.35,450,h*.1)
    for(const [i,[key,n]] of most.entries()){
      const at=y+h*(.296+i*.13)
      p.text(key,print,533,at,119,Math.min(h*.084,29),'left',2)
      c.fillStyle=i?ink:red
      c.fillRect(670,at+h*.026,237*n/most[0][1],h*.031)
      p.text(n+unit,label,920,at,80,Math.min(27,h*.084),'right')
    }
  }
  function dayMark(shows,mid,band,x,right){
    const n=shows.length
    const stampWidth=band*(1.32+.39*(String(n).length-1)),leftEdge=right-stampWidth
    p.text(dateText(shows[0]),print,x,mid-band*.282,leftEdge-x-band*.22,band*.564,'right',5)
    c.save()
    c.fillStyle=red
    c.globalAlpha=.96
    c.fillRect(leftEdge,mid-band*.367,stampWidth,band*.734)
    c.restore()
    const reverse=pen(c,'#fff8e9')
    reverse.text(n,print,leftEdge+band*.20,mid-band*.245,stampWidth-band*.8,band*.49,'center')
    reverse.text(unit,label,right-band*.56,mid-band*.081,band*.327,band*.312,'center')
  }
  function marathon(y,h){
    line(0,y,1000)
    const shows=r.busiest,n=shows.length
    // Allow at most six pictures in a single row of tied dates.
    const tied=r.peakDays.slice(0,Math.floor(6/n))
    if(tied.length>1){
      const titleH=Math.min(h*.136,59),band=Math.min(h*.198,88)
      const step=1000/tied.length,top=y+titleH+band
      const strip=h-titleH-band
      middle(t('连看最多的日子','最多鑑賞日'),font,0,y+titleH*.25,1000,titleH*.62,9)
      tied.forEach((day,i)=>{
        const cx=(i+.5)*step
        const cell=Math.min((step-20)/n,strip*.62)
        if(i)p.line(i*step,y+titleH,i*step,y+h-5,1,.37)
        dayMark(day,y+titleH+band*.43,band,cx-step*.46,cx+band*1.54)
        day.forEach((show,j)=>{
          const left=cx+(j-n/2)*cell
          picture(show,left+4,top,cell-8,strip*.85)
          middle(show.start,print,left,top+strip*.891,cell,Math.min(strip*.092,30),6)
        })
      })
      return
    }
    const head=n>1?t('连看最多的一天','最多鑑賞日'):t('年度首场','最初の1本')
    const band=Math.min(h*.25,114),mid=y+band*.5
    const cap=Math.min(band*.36,37)
    p.text(head,font,0,mid-cap/2,485,cap,'left',10)
    dayMark(shows,mid,band,500,1000)
    const cols=Math.ceil(n/Math.ceil(n/8))
    const rows=Math.ceil(n/cols),cellH=(h-band)/rows,cellW=Math.min(1008/cols,cellH*.76)
    for(const [i,show] of shows.entries()){
      const row=Math.floor(i/cols)
      const left=(1000-cellW*Math.min(cols,n-row*cols))/2+i%cols*cellW
      const top=y+band+row*cellH
      picture(show,left+4,top,cellW-8,cellH*.85)
      middle(show.start,print,left,top+cellH*.888,cellW,Math.min(cellH*.084,29),6)
    }
  }
  // Portrait prints have room for a second comparison row. A very wide
  // custom print places the film strip next to the totals.
  if(height<690){
    const scale=.57
    c.save();c.scale(scale,scale)
    const h=height/scale
    highlights(0,h*.435)
    metrics(h*.435,h*.195)
    lists(h*.63,h*.37,false)
    c.restore()
    c.save();c.translate(605,0);c.scale(.395,.395)
    marathon(0,height/.395)
    c.restore()
  }else{
    const tall=height>=1280
    const h=tall?Math.min(height*.82,1320):height
    const first=h*.293,second=h*.417,third=h*.649
    highlights(0,first)
    metrics(first,second-first)
    lists(second,third-second,tall)
    if(tall)expandedCharts(third,height-h)
    marathon(height-h+third,h-third)
  }
  c.restore()
}

export async function renderSouvenir({view,ja,width=2904,height=3468,pure=false,dark=false,texture='original',typeface='classic',cache=new Map()}){
  if(!validSize(width,height))throw RangeError('Invalid print size')
  const review=!!view.review&&!pure
  const title=review?(ja?'年間まとめ':'年度回顾'):(ja?'映画鑑賞記録':'观影手记')
  const font=ja?japaneseFont(typeface):cn
  const fonts=document.fonts&&!pure?Promise.allSettled([
    document.fonts.load(print,'CINELOG SOUVENIR 0123456789'),
    document.fonts.load(slant,year),
    document.fonts.load(font,title),
    document.fonts.load(ja?jp:cn,ja?'鑑賞済':'已观影')
  ]):null
  const images=await Promise.all(view.catalog.map(({poster})=>{
    if(!cache.has(poster))cache.set(poster,loadPoster(poster))
    return cache.get(poster)
  }))
  await fonts
  const ratios=images.map(im=>im?im.naturalWidth/im.naturalHeight:1/Math.SQRT2)
  const u=Math.min(width,height)
  const layout=review?{span:width-.092*u,top:.14*u,bottom:height-.146*u}:posterLayout(width,height,ratios,pure)
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  const c=canvas.getContext('2d',{alpha:false})
  if(!c)throw Error('Canvas unavailable')
  c.imageSmoothingEnabled=true
  c.imageSmoothingQuality='high'
  const stock=pure?{ink:dark?'#f8f3e9':'#1b1a19'}:(annualPapers[texture]||annualPapers.original)
  c.fillStyle=pure?(dark?'#121315':'#f6f3eb'):(dark?'#101113':'#efeee9')
  c.fillRect(0,0,width,height)
  if(!pure)ticket(c,layout,width,height,ja,view,texture,stock,title,font,dark)
  if(review){
    drawReview(c,layout,view,images,stock,font,ja)
    return canvas
  }
  const p=pen(c,stock.ink)
  layout.items.forEach((item,i)=>{
    const {x,y,w,h}=item
    if(images[i])printPicture(c,images[i],view.catalog[i],x,y,w,h,pure)
    else titleOnly(c,p,view.catalog[i],ja,font,item,stock.ink)
  })
  return canvas
}
