import {renderMemento} from './memento.mjs?v=7'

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
  const stem = Array.from(title).slice(0,48).join('').replace(/[ .]+$/,'') || 'CINELOG'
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

// PNG is already compressed. Store each blob directly, retaining only the
// small directory entries and one temporary PNG byte buffer for the CRC.
export async function packTickets({entries, ja=false, progress, signal}) {
  check(signal)
  const total = entries.length
  if (total >= 0xffff) throw new RangeError('Too many tickets for ZIP32')
  const parts = [], directory = []
  let offset = 0, directorySize = 0
  progress?.(0,total)

  for (let i=0; i<total; i++) {
    check(signal)
    const entry = entries[i]
    const name = utf8.encode(ticketFilename(entry,ja))
    const png = await renderPNG(entry,ja,signal)
    const entrySize = 30 + name.length + png.size
    directorySize += 46 + name.length
    if (offset + entrySize + directorySize + 22 >= 0xffffffff)
      throw new RangeError('Ticket archive exceeds ZIP32 limits')
    const bytes = new Uint8Array(await png.arrayBuffer())
    check(signal)

    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0,0x04034b50,true)
    local.setUint16(4,20,true)
    local.setUint16(6,0x0800,true) // UTF-8 filenames
    local.setUint16(12,0x5c21,true) // DOS date 2026-01-01
    local.setUint32(14,crc32(bytes),true)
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
    progress?.(i+1,total)
  }

  check(signal)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0,0x06054b50,true)
  end.setUint16(8,total,true)
  end.setUint16(10,total,true)
  end.setUint32(12,directorySize,true)
  end.setUint32(16,offset,true)
  return new Blob(parts.concat(directory,end),{type:'application/zip'})
}
