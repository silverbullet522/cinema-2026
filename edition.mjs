// Each year is a separate document navigation. Use a fixed list to keep the
// requested year, draft storage, image paths and GitHub file in agreement.
export function editionFor(search) {
  const year = new URLSearchParams(search).get('year') === '2025' ? '2025' : '2026'
  return {
    year,
    archiveFile: year === '2025' ? 'archive-2025.json' : 'archive.json',
    desktopRoute: year === '2025' ? './sync-2025' : './sync',
    draftKey: 'cinelog-' + year + '-public-draft-v2'
  }
}

export const {year, archiveFile, desktopRoute, draftKey} = editionFor(globalThis.location?.search)
export const shortYear = year.slice(-2)
export const posterFile = path => /^img\/m\d+\.(?:webp|jpg)$/.test(path)
export const ticketArt = path => /^img\/m\d+-(?:teaser|imax|screenx|classic)\.jpg$/.test(path)

// Two double bills share their theatrical artwork. Only label the original
// posters, so replacing one in the editor also removes its corner mark.
const parts = new Map([
  ['img/m2503.jpg',1], ['img/m2504.jpg',2],
  ['img/m2514.jpg',1], ['img/m2515.jpg',2]
])
export const posterPart = path => parts.get(path)

export function yearLink(value, page, ja) {
  const query = new URLSearchParams({year:value,lang:ja?'ja':'zh'})
  if (page === 'diary') query.set('tab','tickets')
  if (page === 'year') query.set('tab','year')
  return '?' + query
}
