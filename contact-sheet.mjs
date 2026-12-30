import {renderMemento} from './memento.mjs?v=5'

const W = 2680, H = 1024, GAP = 56
// Keep the full-resolution artwork for short lists. Both the long edge and
// the pixel budget matter on mobile, especially for a single tall column.
const limits = [
  {edge:16384, pixels:15360000, ticket:W},
  {edge:8192, pixels:8000000, ticket:2010},
  {edge:4096, pixels:4000000, ticket:1340}
]

function layout(count, columns, limit) {
  if (!Number.isSafeInteger(count) || count < 1 || ![1,2].includes(columns))
    throw new RangeError('Invalid sheet layout')
  const cols = Math.min(count,columns), rows = Math.ceil(count/cols)
  // Round each tile and gutter once, then use integer coordinates everywhere.
  // Searching the rounded dimensions keeps even the final row inside the cap.
  let lo = 1, hi = limit.ticket, best
  while (lo <= hi) {
    const w = (lo+hi) >> 1
    const h = Math.max(1,Math.round(w*H/W))
    const gap = Math.max(1,Math.round(w*GAP/W))
    const width = cols*w + (cols+1)*gap, height = rows*h + (rows+1)*gap
    if (width*height <= limit.pixels && Math.max(width,height) <= limit.edge) {
      best = {width,height,w,h,gap,cols}
      lo = w+1
    } else hi = w-1
  }
  if (!best) throw new RangeError('Too many tickets for one image')
  return best
}

export function sheetSize(count, columns=1) {
  if (count === 0) return {width:0,height:0}
  const {width,height} = layout(count,columns,limits[0])
  return {width,height}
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

async function compose({entries,ja,progress,signal}, {width,height,w,h,gap,cols}) {
  const canvas = document.createElement('canvas')
  try {
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d',{alpha:false})
    checkCanvas(ctx)
    ctx.fillStyle = '#101113'
    ctx.fillRect(0,0,width,height)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'

    const total = entries.length
    progress?.(0,total)
    for (let i=0; i<total; i++) {
      check(signal)
      const ticket = await renderMemento({...entries[i],ja})
      try {
        check(signal)
        checkCanvas(ctx)
        const lone = cols===2 && i===total-1 && i%2===0
        const x = lone ? Math.round((width-w)/2) : gap + (i%cols)*(w+gap)
        const y = gap + Math.floor(i/cols)*(h+gap)
        ctx.drawImage(ticket,x,y,w,h)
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

export async function renderSheet({entries,ja=false,progress,signal,columns=1}) {
  check(signal)
  const options = {entries:entries.slice(),ja,progress,signal}
  for (const limit of limits) {
    const size = layout(options.entries.length,columns,limit)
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
