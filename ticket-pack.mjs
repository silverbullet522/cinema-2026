import {renderMemento} from './memento.mjs?v=12'

const utf8 = new TextEncoder()
const table = Uint32Array.from({length:256}, (_,i) => {
  for (let bit=0; bit<8; bit++) i = (i>>>1) ^ ((i&1) ? 0xedb88320 : 0)
  return i
})

function crc32(bytes) {
  let crc = 0xffffffff
  for (let i=0; i<bytes.length; i++) crc = (crc>>>8) ^ table[(crc^bytes[i])&255]
  return (~crc)>>>0
}

export function ticketFilename({film,show,serial}, ja=false) {
  const number = String(serial).padStart(3,'0')
  const date = show.date
  const time = String(show.start).replace(':','').padStart(4,'0')
  if (!/^\d{3,5}$/.test(number) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{4}$/.test(time))
    throw new TypeError('Invalid ticket number, date or time')
  const title = String((ja ? film.ja : film.zh || film.ja) || '').normalize('NFC')
    .replace(/[<>:"/\\|?*\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/\s+/g,' ').trim()
  // Even 48 four-byte characters fit comfortably in a ZIP path component.
  const stem = Array.from(title).slice(0,48).join('').replace(/[ .]+$/,'') || 'Film'
  return [number,date,time,stem].join(' ') + '.png'
}

function check(signal) {
  if (signal?.aborted) throw new DOMException('Ticket export cancelled','AbortError')
}

async function renderPNG(entry, ja, signal) {
  const canvas = await renderMemento({...entry,ja})
  try {
    check(signal)
    const png = await new Promise(resolve => canvas.toBlob(resolve,'image/png'))
    check(signal)
    if (!png) throw new Error('PNG export failed')
    return png
  } finally {
    canvas.width = canvas.height = 0
  }
}

export function timeStamp(at=new Date()) {
  if (!(at instanceof Date) || !Number.isFinite(at.getTime()) || at.getFullYear()<0 || at.getFullYear()>9999)
    throw new RangeError('Invalid save date')
  const two = n => String(n).padStart(2,'0')
  return String(at.getFullYear()).padStart(4,'0') + two(at.getMonth()+1) + two(at.getDate())
    + '-' + two(at.getHours()) + two(at.getMinutes()) + two(at.getSeconds())
}

// Render sequentially and read just one PNG at a time for its checksum.
// Retain the blobs, not canvases or uncompressed pixel buffers.
async function prepare(total, render, signal, progress) {
  check(signal)
  if (!Number.isSafeInteger(total) || total<1 || total>=0xffff)
    throw new RangeError('Invalid ZIP32 image count')
  if (typeof render !== 'function') throw new TypeError('Missing PNG renderer')
  const files = []
  let size = 22 + total*(30+46)
  progress?.(0,total)
  for (let i=0; i<total; i++) {
    check(signal)
    const png = await render(i)
    check(signal)
    if (!(png instanceof Blob) || !png.size || (png.type && png.type !== 'image/png'))
      throw new TypeError('Expected a nonempty PNG blob')
    size += png.size
    if (size >= 0xffffffff) throw new RangeError('Image archive exceeds ZIP32 limits')
    const bytes = new Uint8Array(await png.arrayBuffer())
    check(signal)
    files.push({png, crc:crc32(bytes)})
    progress?.(i+1,total)
  }
  check(signal)
  return files
}

// PNG is already compressed. Assemble ZIP headers synchronously so the
// download click determines the timestamp without rendering anything again.
function archive(files, filename, at) {
  const year = at.getFullYear()
  if (year<1980 || year>2107) throw new RangeError('Save date outside the ZIP date range')
  const date = ((year-1980)<<9) | ((at.getMonth()+1)<<5) | at.getDate()
  const time = (at.getHours()<<11) | (at.getMinutes()<<5) | (at.getSeconds()>>1)
  const parts = [], directory = []
  const total = files.length
  let offset = 0, directorySize = 0
  for (let i=0; i<total; i++) {
    const {png,crc} = files[i]
    const name = utf8.encode(filename(i))
    const entrySize = 30 + name.length + png.size
    directorySize += 46 + name.length
    if (offset + entrySize + directorySize + 22 >= 0xffffffff)
      throw new RangeError('Image archive exceeds ZIP32 limits')

    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0,0x04034b50,true)
    local.setUint16(4,20,true)
    local.setUint16(6,0x0800,true) // UTF-8 filenames
    local.setUint16(10,time,true)
    local.setUint16(12,date,true)
    local.setUint32(14,crc,true)
    local.setUint32(18,png.size,true)
    local.setUint32(22,png.size,true)
    local.setUint16(26,name.length,true)
    parts.push(local,name,png)

    const central = new DataView(new ArrayBuffer(46))
    central.setUint32(0,0x02014b50,true)
    central.setUint16(4,20,true)
    new Uint8Array(central.buffer).set(new Uint8Array(local.buffer,4),6)
    central.setUint32(42,offset,true)
    directory.push(central,name)
    offset += entrySize
  }

  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0,0x06054b50,true)
  end.setUint16(8,total,true)
  end.setUint16(10,total,true)
  end.setUint32(12,directorySize,true)
  end.setUint32(16,offset,true)
  return new Blob(parts.concat(directory,end),{type:'application/zip'})
}

export async function packTickets({entries, ja=false, progress, signal}) {
  const names = []
  const files = await prepare(entries.length, i => {
    const entry = entries[i]
    names.push(ticketFilename(entry,ja))
    return renderPNG(entry,ja,signal)
  }, signal, progress)
  check(signal)
  return archive(files, i=>names[i], new Date())
}

export async function packSheets({count, render, signal, months}) {
  if (months !== undefined) {
    check(signal)
    if (!Array.isArray(months) || months.length !== count || new Set(months).size !== count
        || !Array.from(months).every(m=>typeof m==='string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m)))
      throw new RangeError('Expected a distinct YYYY-MM for each sheet')
    months = months.slice()
  }
  const files = await prepare(count,render,signal)
  const digits = Math.max(2,String(count).length)
  return (at=new Date()) => {
    check(signal)
    const prefix = timeStamp(at)
    return archive(files, i=>prefix+'-'+(months ? months[i] : String(i+1).padStart(digits,'0'))+'.png', at)
  }
}
