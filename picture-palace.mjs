// A two-ink corner cinema. The lettering is drawn with the architecture so
// that its spacing and the curve of the marquee are independent of fonts.
export function drawPalace(c,foil,cloth){
  c.save()
  c.lineCap='round'
  c.lineJoin='round'
  const alpha=c.globalAlpha
  function paint(fill,width=0,opacity=1,color=foil){
    c.globalAlpha=alpha*opacity
    if(fill){c.fillStyle=fill;c.fill()}
    if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
    c.globalAlpha=alpha
  }
  function path(points,fill,width,opacity,color){
    c.beginPath()
    for(let i=0;i<points.length;i+=2)c[i?'lineTo':'moveTo'](points[i],points[i+1])
    if(fill)c.closePath()
    paint(fill,width,opacity,color)
  }
  const line=(pts,w=2,a=1,color=foil)=>path(pts,null,w,a,color)
  const gold=(pts,a=1)=>path(pts,foil,0,a)
  const wall=(pts,w=4)=>path(pts,cloth,w)
  const box=(x,y,w,h,fill=foil,edge=0,a=1)=>path([x,y,x+w,y,x+w,y+h,x,y+h],fill,edge,a)
  function dot(x,y,r,fill=foil,a=1){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);paint(fill,0,a)
  }
  function gleam(x,y,r){
    gold([x,y-r,x+r*.21,y-r*.18,x+r*.77,y,x+r*.21,y+r*.18,
      x,y+r,x-r*.21,y+r*.18,x-r*.77,y,x-r*.21,y-r*.18])
  }
  function halo(x,y,r,power){
    const light=c.createRadialGradient(x,y,0,x,y,r)
    light.addColorStop(0,foil)
    light.addColorStop(1,'transparent')
    dot(x,y,r,light,power)
  }

  // Hand-lettered capitals on a 40 x 60 grid.
  function letter(key,x,y,scaleX,scaleY,angle,color){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scaleX,scaleY)
    c.lineCap='butt'
    const stroke=pts=>line(pts,10,1,color)
    if(key==='N')stroke([-17,30,-17,-30,17,30,17,-30])
    if(key==='M')stroke([-18,30,-18,-29,0,5,18,-29,18,30])
    if(key==='I')stroke([0,-30,0,30])
    if(key==='L')stroke([-15,-30,-15,25,19,25])
    if(key==='E'){stroke([18,-25,-15,-25,-15,25,18,25]);stroke([-15,0,12,0])}
    if(key==='A'){stroke([-19,30,-2,-25,2,-25,19,30]);stroke([-12,10,12,10])}
    if('COG'.includes(key)){
      c.beginPath()
      c.moveTo(17,-7);c.lineTo(17,-10)
      c.bezierCurveTo(17,-31,-17,-31,-17,-10)
      c.lineTo(-17,10);c.bezierCurveTo(-17,31,17,31,17,10)
      if(key==='O')c.lineTo(17,-9)
      if(key==='G'){c.lineTo(17,3);c.lineTo(0,3)}
      paint(null,10,1,color)
    }
    c.restore()
  }

  // Night sky and crossing searchlights.
  for(const [x,y,u,v,d] of [[385,206,40,66,86],[417,190,171,23,42],
    [610,209,937,77,-78],[614,213,831,42,52]]){
    const beam=c.createLinearGradient(x,y,u,v)
    beam.addColorStop(0,foil);beam.addColorStop(1,'transparent')
    path([x,y,u,v,u+d,v-8],beam,0,.48)
    line([x,y,u,v],1.6,.43)
    line([x,y,u+d*.7,v-6],1.1,.3)
  }
  for(const [x,y,r] of [[102,163,19],[156,92,9],[192,206,7],[458,72,11],
    [680,92,14],[858,152,21],[914,220,9],[59,281,8],[808,61,6]])gleam(x,y,r)
  for(const [x,y] of [[72,222],[243,79],[209,162],[143,185],[350,27],[442,95],
    [655,53],[897,120],[819,201],[732,168],[949,179],[938,278],[104,262]])dot(x,y,2.6)
  halo(747,74,65,.13)
  c.beginPath()
  c.moveTo(744,40);c.bezierCurveTo(690,64,733,136,783,89)
  c.bezierCurveTo(743,105,721,63,744,40)
  paint(foil)
  gleam(761,67,10)

  // The side elevations converge toward the ends of the street.
  function wing(left){
    c.save()
    if(!left){c.translate(1000,0);c.scale(-1,1)}
    const roof=x=>287-(x-126)*(left ? .414 : .461)
    const end=left?506:433
    const foot=x=>429+(x-126)*.142
    const band=(a,b,top,h,fill=foil,edge=0,opacity=1)=>{
      path([a,top(a),b,top(b),b,top(b)+h,a,top(a)+h],fill,edge,opacity)
    }
    wall([125,foot(125),125,roof(125),end,roof(end),end,foot(end)])
    wall([144,roof(144),144,roof(144)-21,206,roof(206)-21,206,roof(206)-30,
      367,roof(367)-30,367,roof(367)-43,end,roof(end)-43,end,roof(end)])
    for(const n of [0,13,20])band(118,end,x=>roof(x)+n,n?2:7)
    band(213,359,x=>roof(x)-21,3,foil,0,.75)
    for(let i=0;i<7;i++){
      const x=139+i*44
      const y=roof(x)+31
      const h=44+i*7
      band(x,x+29,t=>roof(t)+29,h+6,foil,0,.24)
      for(const k of [0,10,20])band(x+k,x+k+7,t=>roof(t)+30,h,foil,0,.92)
      line([x-7,y-4,x-7,y+h+12],2,.8)
      line([x,y+14,x+28,y+2],3,1,cloth)
    }
    for(const n of [0,11,17])band(121,393,x=>370-(x-124)*.24+n,n?2:6)
    for(let x=135;x<340;x+=44){
      const t=395-(x-123)*.22
      wall([x,t,x+32,t-6,x+32,foot(x+32)-7,x,foot(x)-7],2)
      line([x+15,t,x+15,foot(x)-10],2,.74)
      gold([x+2,t+3,x+29,t-2,x+2,foot(x)-10],.35)
    }
    band(114,314,foot,6)
    c.restore()
  }
  wing(true);wing(false)

  // Stepped, fluted crown over the rounded corner entrance.
  c.save()
  c.translate(108,0)
  c.scale(.88,1)
  wall([364,288,364,162,412,146,412,121,453,105,453,83,482,76,482,60,
    543,60,543,76,571,83,571,105,616,121,616,146,652,162,652,285])
  line([512,26,512,64],4)
  dot(512,26,5)
  for(let i=0;i<3;i++)box(486-i*7,45+i*9,52+i*14,4)
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const x=512+side*(41+i*17), y=90+i*12
      box(x-4,y,8,242-y,foil,0,i%2 ? .5 : .96)
      line([x+side*7,y+13,x+side*7,239],1.6)
    }
    line([512+side*119,158,512+side*132,164,512+side*132,239],5)
  }
  box(484,76,56,169,cloth,3)
  for(let i=-2;i<=2;i++)box(509+i*10,84+Math.abs(i)*8,6,91,foil,0,.92)
  wall([411,238,411,212,450,190,477,165,512,154,547,165,574,190,613,212,613,238])
  for(let i=-6;i<=6;i++){
    const a=i*.224
    const r=i%2?74:66
    line([512,231,512+Math.sin(a)*r,231-Math.cos(a)*r],i%2?3:6)
  }
  dot(512,221,24,foil)
  dot(512,221,18,cloth)
  gleam(512,213,13)

  // Projecting blade sign, with a bright bevel and individual letters.
  wall([267,65,280,48,339,48,357,60,357,252,324,273,267,274],4)
  gold([340,51,354,62,354,242,340,249],.68)
  wall([267,65,279,49,329,49,339,62,339,249,267,275],5)
  line([276,254,276,68,285,58,323,58,331,68,331,242],2)
  line([286,41,320,41],5)
  line([293,34,313,34],3)
  for(const [i,ch] of [...'CINEMA'].entries())letter(ch,303,78+i*27.7,.54,.378,0,foil)

  // Recessed glass doors, low wings and the central ticket booth.
  wall([201,332,826,312,826,443,671,482,368,482,201,443])
  for(const side of [-1,1]){
    c.save()
    c.translate(515,0);c.scale(side,1)
    gold([158,355,309,328,309,440,158,478],.18)
    for(let i=0;i<4;i++){
      const x=53+i*43,y=392-i*5
      wall([x,y,x+39,y-5,x+39,466-i*4,x,470-i*4],3)
      gold([x+5,y+5,x+34,y+2,x+34,y+43,x+5,y+48],.85)
      line([x+9,y+42,x+29,y+8],2,.82,cloth)
      line([x+10,y+53,x+30,y+51],3)
    }
    wall([225,358,282,340,282,448,225,463],4)
    wall([233,378,275,365,275,426,233,436],2)
    gleam(254,400,17)
    line([234,443,274,432],3)
    for(const x of [211,217,289,296])line([x,345,x,451-(x-217)*.2],3)
    c.restore()
  }

  // Curved canopy, inset race of lamps and a band of reversed lettering.
  wall([186,316,849,306,743,370,611,393,407,393,285,366],5)
  for(let i=-8;i<=8;i++)line([515+i*11,391-Math.abs(i)*1.9,514+i*40,326],2,.6)
  for(let i=-6;i<=6;i++)dot(515+i*34,381-i*i*.69,3.5)
  function curve(x){
    const a=Math.abs((x-514)/320)
    return 221+28*a*a+38*a*a*a*a+(x-514)*.014
  }
  function ribbon(offset,h,fill,edge=0,a=1){
    const points=[]
    for(let x=186;x<=842;x+=4)points.push(x,curve(x)+offset)
    for(let x=842;x>=186;x-=4)points.push(x,curve(x)+offset+h)
    path(points,fill,edge,a)
  }
  ribbon(0,106,cloth,6)
  ribbon(16,74,foil)
  ribbon(19,68,cloth)
  ribbon(22,62,foil)
  for(let x=199;x<837;x+=14){
    dot(x,curve(x)+8,4)
    dot(x,curve(x)+98,4)
  }
  for(const [i,ch] of [...'CINELOG'].entries()){
    const x=514+[-159,-117,-72,-12,45,102,159][i]
    letter(ch,x,curve(x)+53,1.03,.825,(curve(x+1)-curve(x-1))*.5,cloth)
  }
  for(const side of [-1,1]){
    const x=514+side*214,y=curve(x)+53
    c.save()
    c.translate(x,y);c.rotate((curve(x+1)-curve(x-1))*.5);c.scale(side,1)
    for(const n of [-1,0,1])line([17,n*9,75-12*Math.abs(n),n*9+6],4,1,cloth)
    path([-11,0,0,-16,11,0,0,16],cloth)
    c.restore()
  }
  for(const x of [245,357,514,669,783])halo(x,curve(x)+13,57,.19)
  wall([456,387,570,387,570,472,557,480,469,480,456,472],4)
  box(448,383,130,10)
  box(463,400,100,43)
  dot(513,436,16,cloth)
  for(let x=472;x<565;x+=10)line([x,400,x,441],2,1,cloth)
  box(454,444,118,6)
  for(let x=468;x<565;x+=9)box(x,455,4,18)
  box(461,477,105,5)
  c.restore()

  // Shallow stairs and a pair of globe lamps anchor the silhouette.
  line([52,446,271,446,419,483,701,483,843,446,935,446],5)
  line([116,466,268,460,401,494,718,494,850,460,901,464],3)
  line([271,488,380,505,738,505,837,488],6)
  line([355,517,767,517],2,.72)
  for(const [x,y] of [[87,346],[912,325]]){
    line([x,443,x,y],5)
    box(x-5,412,10,32)
    box(x-10,438,20,6)
    line([x-10,y+13,x+10,y+13],4)
    halo(x,y,43,.34);dot(x,y,12)
    line([x-10,y-12,x+10,y-12],3)
    dot(x,y-17,3)
  }
  c.restore()
}
