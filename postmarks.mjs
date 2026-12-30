import {year} from './edition.mjs?v=18'
// Letterforms are strokes, so these marks also print without any installed fonts.
// Coordinates in each glyph are centered on the baseline band of the seal.
const type = {
  A:'M-3.3 4.1 -1 -4.1H1L3.3 4.1M-2.4 1.3H2.4',
  C:'M2.7-2.4Q2-4.1 0-4.1-2.9-4.1-2.9 0T0 4.1Q2 4.1 2.7 2.4',
  D:'M-2.6-4V4H-.5Q2.9 4 2.9 0T-.5-4Z',
  E:'M2.6-4H-2.5V4H2.6M-2.5 0H1.8',
  F:'M2.5-4H-2.5V4M-2.5 0H1.6',
  G:'M2.5-2.6Q1.7-4.1 0-4.1-3.1-4.1-3.1 0T0 4.1Q1.9 4.1 2.6 3V.4H.5',
  H:'M-2.8-4V4M2.8-4V4M-2.8 0H2.8',
  I:'M0-4V4',
  L:'M-2-4V4H2.6',
  M:'M-3.5 4V-4L0 1.6 3.5-4V4',
  N:'M-2.8 4V-4L2.8 4V-4',
  O:'M0-4.1C-4.1-4.1-4.1 4.1 0 4.1S4.1-4.1 0-4.1Z',
  P:'M-2.5 4V-4H.4C3.6-4 3.6.6.4.6H-2.5',
  R:'M-2.6 4V-4H.2C3.4-4 3.4.4.2.4H-2.6M.2.4 2.9 4',
  S:'M2.4-3C.5-5.1-2.6-4.1-2.6-2.1-2.6.4 2.6-.6 2.6 2 2.6 4.3-.8 5-2.6 3',
  T:'M-2.9-4H2.9M0-4V4',
  U:'M-2.8-4V1.3C-2.8 5.1 2.8 5.1 2.8 1.3V-4',
  0:'M0-4.1C-3.8-4.1-3.8 4.1 0 4.1S3.8-4.1 0-4.1Z',
  2:'M-2.6-2.4C-2-5.1 2.6-4.6 2.6-2 2.6.2-.8.9-2.6 4H2.8',
  6:'M2.2-3.4C-.8-5.4-3-2.9-2.8 1.2-2.6 5.3 2.6 5.1 2.6 1.6 2.6-1.6-1.6-1.9-2.7.6'
}

const ink = d => `<path d="${d}" fill="currentColor" stroke="none" fill-rule="evenodd"/>`
const line = (d,w=2.35) => `<path d="${d}" stroke-width="${w}"/>`
const ring = (x,y,r,w=2) => `<circle cx="${x}" cy="${y}" r="${r}" stroke-width="${w}"/>`
const spot = (x,y,r) => `<circle cx="${x}" cy="${y}" r="${r}" stroke="none" fill="currentColor"/>`
const place = (x,y,drawing) => `<g transform="translate(${x} ${y})">${drawing}</g>`
const sparkle = (x,y,scale=1) => place(x,y,`<g transform="scale(${scale})">`+
  ink('M0-8C1.3-2.2 2-1.2 7 0 2 1.2 1.3 2.2 0 8-1.3 2.2-2 1.2-7 0-2-1.2-1.3-2.2 0-8Z')+'</g>')
const radial = (count,shape) => Array.from({length:count},(_,i) =>
  `<g transform="rotate(${i*360/count})">${shape}</g>`).join('')

function legend(text,lower=false) {
  const step=lower ? -10.9 : 14.25
  return `<g stroke-linecap="square" stroke-width="${lower?1.9:2.1}">`+
    [...text].map((letter,i)=>{
      const angle=((i-(text.length-1)/2)*step).toFixed(2)
      return `<g transform="rotate(${angle}) translate(0 ${lower?45:-45})">`+
        (letter==='·'?spot(0,0,1.75):`<path d="${type[letter]}"/>`)+'</g>'
    }).join('')+'</g>'
}

function projector() {
  const spool=ring(0,0,8,2.6)+radial(4,spot(0,-4.4,1.85))+spot(0,0,1.2)
  return place(-14,-11,spool)+place(4,-11,spool)+
    line('M-20-1H10Q12-1 12 1V12Q12 14 10 14H-20Q-22 14-22 12V1Q-22-1-20-1ZM12 3H16L24-.7V13.7L16 10H12M16 3V10')+
    ink('M-16 14H-11L-13 19H-18ZM1 14H6L8 19H3Z')+
    line('M-16 4V9M-12 4V9M-8 4V9M28 3 31 2M28 7H31M28 11 30 12',1.8)+
    spot(6,6.5,1.9)+sparkle(19,-12,.8)
}

function duo() {
  const chair=line('M-10-.8V-6Q-10-11-4-11H4Q10-11 10-6V-.8M-8 3Q0 .8 8 3M-9 9H9',2.45)+
    line('M-4.5-6H4.5',1.65)+
    ink('M-7 13H7V17H4L6 20H-6L-4 17H-7Z')
  const arm=ink('M-2.3 1A2.3 2.3 0 0 1 2.3 1V11H-2.3Z')
  return place(-12.5,0,chair)+place(12.5,0,chair)+
    [-25,0,25].map(x=>place(x,0,arm)).join('')+
    line('M-25 11H25',2.6)+
    ink('M0-14C-1-15-7-18-7-22A3.8 3.8 0 0 1 0-24A3.8 3.8 0 0 1 7-22C7-18 1-15 0-14Z')+
    line('M-11-20-15-22M11-20 15-22',1.9)
}

function reel() {
  const core=ring(0,0,23.8,2.8)+ring(0,0,20.1,1.4)+ring(0,0,3,2.4)+
    radial(5,spot(0,-12.5,5.9)+spot(5.8,-8,1.1))
  return place(-3,-2,core)+line('M-3 22C9 22 12 11 27 14M4 26C12 25 16 17 24 19',2.25)+
    line('M9 22 7 19M14 19 12 16M19 17 18 14',1.5)+sparkle(24,-12,.77)
}

function special() {
  const seat=ink('M-4 3V-.3Q-4-3 0-3T4-.3V3Z')
  return line('M-25-18Q0-10 25-18V9Q0 3-25 9ZM-25-13Q0-5 25-13',2.25)+
    sparkle(-4,-2.5,.95)+sparkle(9,-.8,.54)+sparkle(17,-3,.4)+
    sparkle(6,-22,.72)+sparkle(-14,-21,.4)+
    [-15,-5,5,15].map(x=>place(x,14,seat)).join('')+
    [-10,0,10].map(x=>place(x,22,seat)).join('')
}

function night() {
  const tower=line('M0-27V-15M-1.5-15H1.5L3-7M-1.5-15-3-7M-3-4-5 6M3-4 5 6M-5 9Q-7 17-13 22H-7Q0 11 7 22H13Q7 17 5 9M-3-3 4 5M3-3-4 5',2)+
    ink('M-4.6-8H4.6V-4H-4.6ZM-7 5H7V9H-7Z')+
    line('M-5 10 3 18M5 10-3 18',1.7)
  return place(5,0,tower)+
    ink('M-10-23A13.6 13.6 0 1 0-2 1A13 13 0 0 1-10-23Z')+
    sparkle(19,-12,.77)+sparkle(-7,-10,.53)+spot(15,-21,1.4)+spot(25,1,1.55)+
    ink('M-26 17V11H-22V15H-20V8H-14V13H-11V18L-15 22H-21ZM-18.5 10H-16V12H-18.5ZM-18.5 14H-16V16H-18.5Z')+
    line('M-17 6V8M-18 25H14',1.65)
}

const motifs={standard:['FILM',projector],duo:['DUO',duo],repeat:['ENCORE',reel],
  special:['SPECIAL',special],night:['NIGHT',night]}
const star=ink('M0-6 1.8-1.9 6-1.6 2.8 1.2 3.8 5.5 0 3.2-3.8 5.5-2.8 1.2-6-1.6-1.8-1.9Z')
const rim=ring(0,0,57,3.2)+ring(0,0,53.3,1.2)+ring(0,0,36.5,1.9)+legend('CINELOG')+
  place(-45,0,star)+place(45,0,star)+
  line('M-43.6-11A45 45 0 0 1-36-27M43.6-11A45 45 0 0 0 36-27',1.8)

export function postmark(kind='standard') {
  const [label,illustrate]=Object.hasOwn(motifs,kind)?motifs[kind]:motifs.standard
  const dotAngle=label.length>5?70:61
  const dots=[-1,1].map(side=>`<g transform="rotate(${side*dotAngle})">${spot(0,45,1.65)}</g>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">`+
    place(60,60,rim+legend(year+'·'+label,true)+dots+illustrate())+'</svg>'
}
