import {renderMemento} from './memento.mjs?v=18'
import {bindAlbum, mountTicket, loadType} from './album.mjs?v=18'

const W = 2680, H = 1024
// Keep the full-resolution artwork for short lists. Both the long edge and
// the pixel budget matter on mobile, especially for a single tall column.
const limits = [
  {edge:16384, pixels:15360000, ticket:W},
  {edge:8192, pixels:8000000, ticket:2010},
  {edge:4096, pixels:4000000, ticket:1340}
]

export function albumLayout(count, columns=1, limit=limits[0], theme='classic', portrait=false) {
  if (!Number.isSafeInteger(count) || count < 1 || ![1,2].includes(columns) ||
      (portrait && (columns!==1 || count>4)))
    throw new RangeError('Invalid sheet layout')
  const cols = Math.min(count,columns), rows = Math.ceil(count/cols)
  const classic = theme==='classic', plain = classic || theme==='simple'
  const compact = portrait && theme==='simple'
  // A portrait page stays 3:4 even on the last, partially filled page and
  // when a device needs a smaller canvas. Fit the ticket stack inside it.
  const unit = Math.floor(Math.min(1000*limit.ticket/W,limit.edge/4,Math.sqrt(limit.pixels/12)))
  const maxWidth=portrait ? 3*unit : limit.edge
  const maxHeight=portrait ? 4*unit : limit.edge
  // Round each tile and gutter once, then use integer coordinates everywhere.
  // Searching the rounded dimensions keeps even the final row inside the cap.
  let lo = 1, hi = limit.ticket, best
  while (lo <= hi) {
    const w = (lo+hi) >> 1
    const h = Math.max(1,Math.round(w*H/W))
    const units = n => Math.round(w*n/W)
    const gap = Math.max(1,units(classic?56:compact?59:plain?86:164))
    const margin = classic?gap:Math.max(1,units(compact?77:112))
    const left=plain?margin:units(336), right=plain?margin:units(204)
    const gutter=plain?gap:units(176)
    const head=plain?margin:units(cols===1?782:1164)
    const foot=plain?margin:units(cols===1?388:540)
    const width = left+cols*w+(cols-1)*gutter+right
    const height = head+rows*h+(rows-1)*gap+foot
    // Size simple portrait tickets for a full page, then vertically centre
    // only the printed rows. Short pages keep both the stagger and shadow room.
    const fitHeight = compact ? height+(4-count)*(h+gap) : height
    if (width*fitHeight <= limit.pixels && width <= maxWidth && fitHeight <= maxHeight) {
      best = {width,height,w,h,gap,cols,left,right,gutter,head,foot}
      lo = w+1
    } else hi = w-1
  }
  if (!best) throw new RangeError('Too many tickets for one image')
  if (portrait) {
    const dx=Math.floor((maxWidth-best.width)/2),dy=Math.floor((maxHeight-best.height)/2)
    const left=best.left+dx
    // Keep the album lettering at its design scale. Centre short batches
    // between the cover and footer without leaving empty ticket slots.
    const offset=compact ? Math.round(maxWidth*.044) : 0
    const positions=Array.from({length:count},(_,i)=>({
      x:left+(i%2?offset:-offset),
      y:best.head+dy+i*(best.h+best.gap)
    }))
    return {...best,width:maxWidth,height:maxHeight,left:left-offset,
      right:maxWidth-best.w-Math.max(...positions.map(p=>p.x)),positions}
  }
  const {left,right,head,width,w,h,gap,gutter}=best
  const positions=Array.from({length:count},(_,i)=>({
    x:cols===2&&i===count-1&&i%2===0
      ? Math.round((left+width-right-w)/2)
      : left + (i%cols)*(w+gutter),
    y:head + Math.floor(i/cols)*(h+gap)
  }))
  return {...best, positions}
}

export function sheetSize(count, columns=1, theme='classic', portrait=false) {
  if (count === 0) return {width:0,height:0}
  const {width,height} = albumLayout(count,columns,limits[0],theme,portrait)
  return {width,height}
}

// Classic and simple layouts share the same shadow on either background.
function plainTicket(ctx,{w,h},{x,y},ticket,dark){
  ctx.save()
  ctx.shadowOffsetY=h*.012
  ctx.shadowBlur=h*.024
  ctx.shadowColor=dark?'rgba(0,0,0,0.78)':'rgba(48,40,30,0.17)'
  ctx.drawImage(ticket,x,y,w,h)
  ctx.restore()
}

function check(signal) {
  if (signal?.aborted) throw new DOMException('Ticket export cancelled','AbortError')
}
function dispose(canvas) {
  canvas.width = canvas.height = 0
}

class CanvasError extends Error {}
function checkCanvas(ctx) {
  if (!ctx || ctx.isContextLost?.()) throw new CanvasError('Canvas unavailable')
}

async function compose({entries,ja,progress,signal,theme,title,background,texture}, size) {
  const {width,height,positions} = size
  const canvas = document.createElement('canvas')
  try {
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d',{alpha:false})
    checkCanvas(ctx)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'

    const total = entries.length
    progress?.(0,total)
    const classic=theme==='classic', simple=theme==='simple'
    const dark=(background??(classic?'black':'warm'))==='black'
    if(classic||simple){
      ctx.fillStyle=dark?'#101113':'#efeee9'
      ctx.fillRect(0,0,width,height)
    }else{
      await loadType(ja)
      check(signal)
      bindAlbum(ctx,size,{entries,ja,theme,title})
    }
    for (let i=0; i<total; i++) {
      check(signal)
      const entry = entries[i]
      const ticket = await renderMemento({...entry,ja,texture:texture??entry.texture})
      try {
        check(signal)
        checkCanvas(ctx)
        if(classic||simple)plainTicket(ctx,size,positions[i],ticket,dark)
        else mountTicket(ctx,size,positions[i],ticket,theme)
      } finally {
        dispose(ticket)
      }
      progress?.(i+1,total)
      // Give the browser a chance to paint progress and handle cancellation.
      if (i+1 < total) await new Promise(resolve=>setTimeout(resolve,0))
    }
    check(signal)
    checkCanvas(ctx)
    const blob = await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
    check(signal)
    checkCanvas(ctx)
    if (!blob?.size) throw new CanvasError('PNG export failed')
    return {blob,width,height}
  } finally {
    dispose(canvas)
  }
}

export async function renderSheet({entries,ja=false,progress,signal,columns=1,theme='classic',title='',background,texture,portrait=false}) {
  check(signal)
  const options = {entries:entries.slice(),ja,progress,signal,theme,title,background,texture}
  for (const limit of limits) {
    const size = albumLayout(options.entries.length,columns,limit,theme,portrait)
    try {
      return await compose(options,size)
    } catch (error) {
      check(signal)
      // A smaller sheet can recover from allocation, context or encoder limits.
      const retry = error instanceof CanvasError || error.message==='Canvas unavailable' ||
        ['InvalidStateError','IndexSizeError','QuotaExceededError'].includes(error.name)
      if (!retry || limit===limits.at(-1)) throw error
    }
  }
}
