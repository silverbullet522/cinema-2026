import {year} from './edition.mjs?v=18'
import {drawPalace} from './picture-palace.mjs?v=13'

// All bookbinding details use the same 2680-unit ticket as the printer.
// Keep the spine outside the optical centre of the page.
const cloths={
  night:{cloth:'#152941',light:'#304e70',dark:'#081424',tab:'#10243b',foil:'#ffda94',shadow:'#9d6831'},
  wine:{cloth:'#581e2b',light:'#853849',dark:'#2b0d1b',tab:'#3c1420',foil:'#ffe0ab',shadow:'#ad6b39'},
  pine:{cloth:'#153e37',light:'#336455',dark:'#08241f',tab:'#0a2c29',foil:'#f9db98',shadow:'#a27337'}
}
const palette=k=>Object.hasOwn(cloths,k)?cloths[k]:cloths.night
const tau=2*Math.PI
const condensed='800 120px Barlow, Impact, sans-serif'
const serif=ja=>ja?'700 180px AlbumJP, "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif':
  '700 180px AlbumSC,"Songti SC","Noto Serif CJK SC",SimSun,serif'

export async function loadType(ja){
  if(document.fonts)await Promise.allSettled([
    document.fonts.load(condensed,'CINELOG 0123'),
    document.fonts.load('italic 400 150px Reel',year),
    document.fonts.load(serif(ja),ja?'映画半券帖':'电影票收藏册')
  ])
}

export function imprint(entries,ja,title=''){
  const dates=entries.map(e=>e.show.date).sort()
  const day=value=>value.replaceAll('-','.')
  const start=day(dates[0]),end=day(dates.at(-1))
  const films=new Set(entries.map(e=>e.show.film)).size
  const venues=new Set(entries.map(e=>e.show.venue)).size
  return {
    title:title.trim()||(ja?'映画半券帖':'电影票收藏册'),
    dates:start===end?[start]:[start,end],
    counts:[[films,ja?'作品':'部电影'],[entries.length,ja?'回':'场'],[venues,ja?'館':'家影院']]
  }
}

function linear(c,x,y,x2,y2,stops){
  const g=c.createLinearGradient(x,y,x2,y2)
  for(const [n,ink] of stops)g.addColorStop(n,ink)
  return g
}
function gold(c,p,x,y,w,h){
  return linear(c,x,y,x+w,y+h,[
    [0,p.shadow],[.16,p.foil],[.29,'#fff1bf'],[.47,'#dab06a'],
    [.67,p.foil],[.84,'#fff0ba'],[1,'#d9a95c']
  ])
}
function path(c,coords,ink,thick=3,dash=[]){
  c.save();c.beginPath()
  c.moveTo(coords[0],coords[1])
  for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
  c.lineWidth=thick;c.strokeStyle=ink;c.setLineDash(dash);c.stroke()
  c.restore()
}
function polygon(c,coords,ink){
  c.fillStyle=ink;c.beginPath()
  for(let i=0;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
  c.closePath();c.fill()
}
function circle(c,x,y,r,ink){
  c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
function star(c,x,y,r,ink,ratio=.74){
  c.save();c.translate(x,y);c.scale(r*ratio,r);c.fillStyle=ink
  c.beginPath();c.moveTo(0,-1)
  for(let i=0;i<4;i++){
    c.quadraticCurveTo(.1,-.1,1,0);c.rotate(Math.PI/2)
  }
  c.fill();c.restore()
}
function inset(c,blur,dy,alpha=.42){
  c.shadowColor='rgba(0,0,0,'+alpha+')'
  const scale=c.getTransform().a
  c.shadowOffsetY=dy*Math.abs(scale);c.shadowBlur=blur*Math.abs(scale)
}
function fabric(c,w,h,p){
  c.fillStyle=linear(c,0,0,w,w*.85,[[0,p.light],[.57,p.cloth],[1,p.dark]])
  c.fillRect(0,0,w,h)
  const patina=c.createRadialGradient(w*.53,h*.52,w*.08,w*.53,h*.52,Math.max(w*.85,h*.63))
  patina.addColorStop(0,'#fed79110');patina.addColorStop(.79,'#03101d12');patina.addColorStop(1,'#01000c4a')
  c.fillStyle=patina;c.fillRect(0,0,w,h)
  // A small, deterministic linen weave. Vary thread thickness independently
  // in warp and weft so the cloth still reads when downsampled.
  const tile=document.createElement('canvas')
  const n=384
  tile.width=tile.height=n
  const t=tile.getContext('2d')
  if(!t)throw Error('Canvas unavailable')
  let seed=295
  const noise=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const a=Array.from({length:n},noise),b=Array.from({length:n},noise)
  const pixels=t.createImageData(n,n),data=pixels.data
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=(y*n+x)*4
    const warp=((x>>2)+(y>>2))%2
    const thread=warp?x:y
    const delta=[-18,-6,10,5][thread%4]+(noise()-.5)*21+(a[x]+b[y]-1)*12
    data[k]=data[k+1]=data[k+2]=delta>0?245:0
    data[k+3]=Math.abs(delta)*(delta>0?.95:2.5)
  }
  t.putImageData(pixels,0,0)
  const texture=c.createPattern(tile,'repeat')
  if(texture){c.fillStyle=texture;c.fillRect(0,0,w,h)}
  tile.width=tile.height=0
}

function stud(c,x,y,p,angle){
  c.save()
  inset(c,12,9,.7)
  circle(c,x,y,43,'#150e0b')
  c.restore()
  circle(c,x,y,41,gold(c,p,x-33,y-33,64,68))
  circle(c,x,y,34,'#583719')
  const g=c.createRadialGradient(x-11,y-15,4,x,y,33)
  g.addColorStop(0,'#fff0ba');g.addColorStop(.38,'#ebc675');g.addColorStop(.85,'#bc823d');g.addColorStop(1,'#7b5329')
  circle(c,x,y,31,g)
  c.save();c.translate(x,y);c.rotate(angle);c.lineCap='round'
  path(c,[-22,2,22,2],'#ffe8ae',7)
  path(c,[-22,-1,22,-1],'#5c381b',6)
  c.restore()
}

function spine(c,w,h,p){
  c.fillStyle=linear(c,0,0,209,0,[
    [0,'#0009'],[.05,'#0004'],[.18,'#fff1'],[.35,'#0001'],[.66,'#01020877'],
    [.73,'#030508b0'],[.79,'#020307d1'],[.84,'#0d0c1666'],[.9,'#ffeed320'],[1,'#0000']
  ])
  c.fillRect(0,0,209,h)
  for(const x of [24,132]){
    path(c,[x+3,0,x+3,h],'#0005',5)
    path(c,[x,0,x,h],p.foil+'84',4,[16,12])
  }
  const sets=Math.max(2,Math.ceil(h/3072)+1)
  for(let i=0;i<sets;i++){
    const y=235+(h-470)*i/(sets-1)
    stud(c,78,y,p,(i%2?-.69:.57)+i*.1)
  }
  for(const end of [false,true]){
    c.save()
    if(end){c.translate(0,h);c.scale(1,-1)}
    c.fillStyle=linear(c,0,0,0,35,[[0,'#000a'],[.28,'#fdfaff19'],[1,'#fff0']])
    c.fillRect(0,0,w,35);c.restore()
  }
  c.fillStyle=linear(c,w-42,0,w,0,[[0,'#0000'],[.68,'#09030b1f'],[.94,'#02010480'],[1,'#fff3']])
  c.fillRect(w-42,0,42,h)
}

// The outer ruling steps around a stamped Art Deco fan on each corner.
function tooling(c,w,h,p){
  const x=225,y=70,r=w-76,bot=h-y
  c.save()
  inset(c,3,4,.65)
  for(const [from,to] of [[x,r],[r,x]])for(const [top,end] of [[y,bot],[bot,y]]){
    c.save();c.translate(from,top);c.scale(Math.sign(to-from),Math.sign(end-top))
    const a=(r-x)/2,d=(bot-y)/2
    path(c,[0,d+1,0,0,a+1,0],p.foil+'be',4)
    path(c,[22,d+1,22,116,51,116,51,85,85,85,85,51,116,51,116,22,a+1,22],p.foil+'99',2.8)
    polygon(c,[19,18,65,31,31,65],p.foil)
    star(c,122,122,31,p.foil,1)
    circle(c,84,36,5,p.foil);circle(c,36,84,5,p.foil)
    c.restore()
  }
  c.restore()
}

function lettering(c,text,font,x,y,width,height,ink,tracking=0,align=0){
  c.save()
  c.font=font
  c.textBaseline='alphabetic';c.textAlign='left';c.letterSpacing=tracking+'px'
  const m=c.measureText(text)
  const left=m.actualBoundingBoxLeft||0,asc=m.actualBoundingBoxAscent||0
  const w=left+m.actualBoundingBoxRight||m.width||1, h=asc+m.actualBoundingBoxDescent||height
  const s=Math.min(width/w,height/h)
  c.fillStyle=ink
  c.translate(x+(width-w*s)*align,y+(height-h*s)/2)
  c.scale(s,s);c.fillText(text,left,asc)
  c.restore()
  return w*s
}

function logo(c,x,y,r,ink){
  c.save();c.translate(x,y)
  c.fillStyle=c.strokeStyle=ink;c.beginPath()
  const loop=(a,b,d)=>{c.moveTo(a+d,b);c.arc(a,b,d,0,tau)}
  loop(0,0,r);loop(0,0,r*.1)
  for(let i=0;i<5;i++)loop(r*.53*Math.cos(i*tau/5-.33),r*.53*Math.sin(i*tau/5-.33),r*.23)
  c.fill('evenodd')
  c.lineWidth=6;c.beginPath();c.moveTo(0,r-3);c.bezierCurveTo(r*.43,r,r,r*.74,r*1.35,r);c.stroke()
  c.restore()
}

function laurel(c,x,y,direction,ink,scale=1){
  c.save();c.translate(x,y);c.scale(direction*scale,scale)
  c.strokeStyle=c.fillStyle=ink;c.lineWidth=4
  c.beginPath();c.arc(0,0,300,-.62,1.64);c.stroke()
  for(let i=0;i<14;i++){
    c.save();c.rotate(1.44-i*.153);c.translate(300,0)
    const length=68-i*1.3
    for(const side of [-1,1]){
      c.save();c.rotate(side*.59)
      c.beginPath();c.moveTo(0,0)
      c.quadraticCurveTo(-25,-24,0,-length)
      c.quadraticCurveTo(21,-26,0,0)
      c.fill();c.restore()
    }
    c.restore()
  }
  c.restore()
}

function bookTitle(c,str,ja,width,ink){
  const font=serif(ja)
  c.font=font
  const lines=[str]
  const glyphs=Array.from(str)
  if(c.measureText(str).width>width*1.52 && glyphs.length>1){
    let split=1,best=Infinity
    for(let i=1;i<glyphs.length;i++){
      const left=glyphs.slice(0,i).join(''),right=glyphs.slice(i).join('')
      const penalty=/[a-z0-9]/i.test(glyphs[i-1])&&/[a-z0-9]/i.test(glyphs[i])?240:0
      const distance=Math.abs(c.measureText(left).width-c.measureText(right).width)+penalty
      if(distance<best){best=distance;split=i}
    }
    lines.splice(0,1,glyphs.slice(0,split).join('').trim(),glyphs.slice(split).join('').trim())
  }
  lines.forEach((text,i)=>lettering(c,text,font,58,291+i*115,width,lines.length>1?91:193,ink,16))
}

function header(c,size,p,data,ja){
  const {width,left,right,head,cols}=size
  const k=cols===1?1:1.55
  // Work in local design units even when the printed PNG is downscaled.
  const w=(width-left-right)/k,h=head/k
  const artWidth=(h-170)*1000/540
  const titleWidth=Math.min(1510,w-artWidth-70)
  c.save()
  c.translate(left,0);c.scale(k,k)
  c.save()
  c.translate(w-artWidth+32,128)
  c.scale(artWidth/1000,artWidth/1000)
  drawPalace(c,p.foil,p.cloth)
  c.restore()
  c.save()
  inset(c,6,6,.55)
  const x=58
  logo(c,x+35,219,38,p.foil)
  const end=x+116+lettering(c,'CINELOG',condensed,x+116,191,451,58,p.foil,16)
  star(c,end+76,219,19,p.foil,1)
  lettering(c,'TICKET  ALBUM',condensed,end+149,196,titleWidth-end-149,47,p.foil,26)
  const titleInk=linear(c,0,-112,1200,60,[[0,'#ffd995'],[.3,'#fff4c9'],[.56,'#e1b26b'],[.83,'#ffebbd'],[1,'#ffd491']])
  bookTitle(c,data.title,ja,titleWidth-x,titleInk)
  c.restore()
  const ink=p.foil
  const lineEnd=Math.min(titleWidth,1430)
  path(c,[x,536,lineEnd,536],ink+'bd',3)
  polygon(c,[lineEnd+12,536,lineEnd+34,524,lineEnd+56,536,lineEnd+34,548],ink)
  inset(c,3,3)
  const dateInk='#ffebc6'
  const printed=lettering(c,data.dates[0],condensed,x,588,602,65,dateInk,11)
  if(data.dates.length>1){
    const ax=x+printed+58
    path(c,[ax,620,ax+109,620],ink,4)
    lettering(c,data.dates[1],condensed,ax+169,588,602,65,dateInk,11)
  }
  if(cols===2){
    const middle=(titleWidth+w-artWidth)/2
    for(const dir of [1,-1])laurel(c,middle,381,dir,ink,.85)
    star(c,middle,200,39,ink)
    for(const dir of [1,-1])star(c,middle+dir*82,219,17,ink)
    lettering(c,year,'italic 400 150px Reel,Georgia,serif',middle-191,303,382,155,ink,0,.5)
    star(c,middle,520,22,ink)
  }
  c.restore()
}

function footer(c,size,p,data,ja){
  const {height,width,foot,left,right,cols}=size
  const k=cols===1?1:1.5,w=(width-left-right)/k
  c.save()
  c.translate(left,height-foot);c.scale(k,k)
  inset(c,5,4)
  const y=145
  let x=36
  for(const [index,[count,unit]] of data.counts.entries()){
    const s=String(count).padStart(2,'0')
    x+=lettering(c,s,condensed,x,y-47,255,94,p.foil,7)+26
    x+=lettering(c,unit,serif(ja),x,y-30,260,66,p.foil,6)
    if(index<2){star(c,x+82,y,16,p.foil,1);x+=164}
  }
  const a=w-540
  path(c,[x+73,y,a-124,y],p.foil+'99',3)
  star(c,a-63,y,29,p.foil)
  star(c,a-20,y-18,12,p.foil)
  const fin=lettering(c,'Fin','italic 700 164px Georgia, "Times New Roman", serif',a+45,y-72,355,131,p.foil,3,.5)
  star(c,a+246+fin*.5+63,y,29,p.foil)
  star(c,a+246+fin*.5+106,y-18,12,p.foil)
  c.restore()
}

function flourish(c,x,y,p){
  star(c,x,y,26,p.foil)
  for(const dir of [1,-1]){
    c.save();c.translate(x,y);c.scale(dir,1)
    circle(c,48,0,4,p.foil)
    polygon(c,[70,0,118,-3,349,0,118,3],p.foil+'9c')
    c.restore()
  }
}

export function bindAlbum(c,size,{entries,ja,title,theme}){
  const p=palette(theme),s=size.w/2680
  const units={}
  for(const key of ['width','height','head','foot','left','right'])units[key]=size[key]/s
  units.cols=size.cols
  const {width:w,height:h}=units
  const data=imprint(entries,ja,title)
  c.save()
  c.scale(s,s)
  fabric(c,w,h,p)
  spine(c,w,h,p)
  tooling(c,w,h,p)
  header(c,units,p,data,ja)
  footer(c,units,p,data,ja)
  if(size.cols===2&&entries.length%2){
    const pos=size.positions.at(-1),cy=(pos.y+size.h/2)/s
    const axis=(w+units.left-units.right)/2
    for(const dir of [1,-1]){
      c.save()
      c.translate(axis+dir*1805,cy-40)
      c.rotate(-dir*.41)
      laurel(c,0,0,dir,p.foil+'b0',1.21)
      star(c,dir*94,0,61,p.foil)
      star(c,dir*194,-97,31,p.foil)
      star(c,dir*187,97,21,p.foil)
      c.restore()
    }
  }
  for(let i=size.cols;i<entries.length;i+=size.cols){
    const rowY=(size.positions[i].y-size.gap/2)/s
    flourish(c,(w+units.left-units.right)/2,rowY,p)
  }
  c.restore()
}

// Four folded, gold-edged photo corners grip the paper. Keep the diagonal
// close to the edge so the venue, serial number and seat block stay clear.
function corner(c,x,y,dx,dy,p,scale){
  c.save()
  c.translate(x,y);c.scale(dx,dy)
  const a=-21,b=145
  c.shadowBlur=11*scale;c.shadowOffsetY=7*scale;c.shadowColor='#0009'
  polygon(c,[a,b,a,a+16,a+16,a,b,a],p.dark)
  c.shadowColor='transparent'
  polygon(c,[a,b,-5,b+9,7,b-32,7,0,0,-6],p.dark)
  polygon(c,[b,a,b+9,-5,b-32,7,0,7,-6,0],p.dark)
  const sheen=linear(c,a,0,b,0,[[0,p.tab],[.35,p.light],[.97,p.tab]])
  c.shadowBlur=10*scale;c.shadowColor='#000b'
  polygon(c,[a,b,a,a+15,a+15,a,b,a],sheen)
  c.shadowColor='transparent'
  const trim=gold(c,p,0,0,133,33)
  path(c,[a,b,a,a+15,a+15,a,b,a],p.foil+'a0',3)
  path(c,[a,b,b,a],trim,7)
  path(c,[a+2,b-20,b-20,a+2],trim,2.5)
  path(c,[a+14,b-58,a+14,a+14,b-58,a+14],p.foil+'8f',2.5)
  star(c,28,28,19,p.foil,1)
  c.restore()
}

export function mountTicket(c,size,pos,ticket,theme){
  const p=palette(theme),{w,h}=size,{x,y}=pos
  c.save()
  c.translate(x,y)
  const s=w/2680
  c.scale(s,h/1024)
  c.save()
  inset(c,41,26,.63)
  c.fillStyle=p.dark
  c.beginPath()
  if(c.roundRect)c.roundRect(6,6,2668,1012,47)
  else c.rect(6,6,2668,1012)
  c.fill()
  c.restore()
  c.restore()
  c.drawImage(ticket,x,y,w,h)
  c.save();c.translate(x,y);c.scale(s,h/1024)
  for(const dx of [-1,1])for(const dy of [-1,1]){
    corner(c,dx===1?0:2680,dy===1?0:1024,dx,dy,p,s)
  }
  c.restore()
}
