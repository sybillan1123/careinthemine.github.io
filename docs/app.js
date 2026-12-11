const mine=document.getElementById('mine');
const ctx=mine.getContext('2d');
const source=new Image();

// All positions use the original image's 1677 × 938 coordinate space.
const width=1677, height=938, step=9;
const columns=Math.ceil(width/step), rows=Math.ceil(height/step);
const floor=[
  [402,286],[435,125],[513,101],[627,119],[742,157],[827,163],
  [850,247],[927,294],[1055,320],[1164,313],[1254,284],[1291,228],
  [1292,45],[1331,9],[1677,0],[1677,784],[1611,802],[1549,860],
  [1493,938],[1169,938],[1091,859],[1024,786],[993,697],[974,609],
  [949,575],[840,579],[735,577],[692,613],[665,696],[621,721],
  [551,673],[490,684],[434,735],[414,804],[439,938],[154,938],
  [160,876],[183,828],[198,764],[207,691],[238,615],[261,582],
  [263,525],[287,493],[349,506],[413,470],[416,400],[397,354]
];
const rocks=[
  [510,177],[450,236],[633,240],[693,300],[874,300],[1234,300],[1299,301],
  [1355,234],[1419,299],[1540,299],[1594,58],[1655,116],[1652,239],
  [1647,597],[569,363],[693,362],[515,419],[1116,360],[1175,360],
  [1118,414],[1298,360],[1298,415],[1540,422],[453,476],[331,543],
  [452,541],[571,538],[266,600],[392,657],[392,718],[391,781],[512,600],
  [1181,593],[1054,664],[1121,661],[1175,655],[1360,541],[1418,539],
  [1477,541],[1481,656],[1417,910]
];
const props=[
  {x:1232,y:745,rx:37,ry:54},
  {x:1298,y:679,rx:33,ry:38},
  {x:1299,y:745,rx:34,ry:43},
  {x:1421,y:686,rx:35,ry:50},
  {x:930,y:427,rx:32,ry:28,blocks:false},
  {x:1596,y:367,rx:37,ry:26,blocks:false},
  {x:1359,y:707,rx:28,ry:24,blocks:false},
  {x:1312,y:825,rx:27,ry:23,blocks:false}
];
const ore=rocks.map(([x,y])=>({x,y,rx:29,ry:25}));
const objects=[...ore,...props];
const questionRocks=[
  [510,177],[693,300],[874,300],[1234,300],[1419,299],
  [331,543],[512,600],[1054,664],[1360,541],[1540,422]
];
const actor={
  x:735,y:512,facing:1,
  outline:[[720,429],[743,424],[754,438],[752,448],[747,459],[752,470],
    [759,476],[757,492],[752,497],[762,508],[759,518],[744,518],[737,510],
    [729,519],[709,519],[709,508],[717,496],[707,490],[707,477],[716,469],
    [724,461],[722,450],[716,444]]
};
function inside(x,y,points){
  let hit=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [a,b]=points[i], [c,d]=points[j];
    if((b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
  }
  return hit;
}
function walkable(x,y){
  const clearance=12;
  return [[0,0],[-clearance,0],[clearance,0],[0,-clearance],[0,clearance]]
    .every(([dx,dy])=>inside(x+dx,y+dy,floor)) &&
    !objects.some(o=>o.blocks!==false && ((x-o.x)/(o.rx+clearance))**2+((y-o.y)/(o.ry+clearance))**2<=1);
}
const grid=Uint8Array.from({length:columns*rows},(_,i)=>
  walkable((i%columns+.5)*step,(Math.floor(i/columns)+.5)*step));
const cell=(x,y)=>Math.floor(x/step)+Math.floor(y/step)*columns;
const point=i=>({x:(i%columns+.5)*step,y:(Math.floor(i/columns)+.5)*step});
function clearSegment(a,b){
  const distance=Math.hypot(b.x-a.x,b.y-a.y);
  const samples=Math.max(1,Math.ceil(distance/2));
  for(let i=0;i<=samples;i++){
    if(!walkable(a.x+(b.x-a.x)*i/samples,a.y+(b.y-a.y)*i/samples))return false;
  }
  return true;
}
function routeTo(x,y){
  if(x<0 || y<0 || x>=width || y>=height || !walkable(x,y)) return [];
  const start=cell(actor.x,actor.y), end=cell(x,y);
  if(start===end)return clearSegment(actor,{x,y})?[{x,y}]:[];
  if(!grid[end] || !clearSegment(point(end),{x,y}))return [];
  return pathFrom(search(start,end),start,end,{x,y});
}
function search(start,end=-1){
  const previous=new Int32Array(grid.length).fill(-1);
  const queue=[start];
  previous[start]=start;
  for(let i=0;i<queue.length && (end===-1 || previous[end]===-1);i++){
    const current=queue[i], col=current%columns, row=Math.floor(current/columns);
    for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const c=col+dc, r=row+dr;
      if(c<0 || c>=columns || r<0 || r>=rows)continue;
      const next=r*columns+c;
      if(grid[next] && previous[next]===-1 && clearSegment(current===start?actor:point(current),point(next))){
        previous[next]=current;
        queue.push(next);
      }
    }
  }
  return {previous,queue};
}
function pathFrom(result,start,end,target){
  if(result.previous[end]===-1)return [];
  const path=[target];
  for(let i=end;i!==start;i=result.previous[i])path.push(point(i));
  return path.reverse();
}
function routeBeside(rock){
  const start=cell(actor.x,actor.y);
  const result=search(start);
  let best=start, distance=Math.hypot(actor.x-rock.x,actor.y-rock.y);
  for(const index of result.queue){
    if(index===start)continue;
    const p=point(index);
    const candidate=Math.hypot(p.x-rock.x,p.y-rock.y);
    if(candidate<distance){best=index;distance=candidate;}
  }
  if(best===start)return [];
  const path=pathFrom(result,start,best,point(best));
  path.pop(); // The last grid point is already the destination.
  return path;
}

function canvas(w,h){
  const layer=document.createElement('canvas');
  layer.width=w;layer.height=h;
  return layer;
}
function trace(context,points){
  context.beginPath();
  points.forEach(([x,y],i)=>i?context.lineTo(x,y):context.moveTo(x,y));
  context.closePath();
}
function extract(x,y,w,h,mask){
  const layer=canvas(w,h), context=layer.getContext('2d');
  mask(context);
  context.clip();
  context.drawImage(source,-x,-y);
  return {layer,x,y};
}
let ground, character, floorRepair, sprites=[], path=[], previousTime=0, stride=0, pendingRock=null, sparkleUntil=0;
const caveExtension=document.getElementById('cave-extension');
function paintCaveExtension(){
  if(!source.naturalWidth || !caveExtension.clientWidth)return;
  const displayWidth=caveExtension.clientWidth;
  const displayHeight=caveExtension.clientHeight;
  const density=Math.min(window.devicePixelRatio || 1,3);
  const w=caveExtension.width=Math.round(displayWidth*density);
  const h=caveExtension.height=Math.round(displayHeight*density);
  const c=caveExtension.getContext('2d');
  const scale=Math.min(w/width,h/height);
  const mapHeight=Math.round(height*scale);
  const mapTop=Math.floor((h-mapHeight)/2);
  if(mapTop<1)return;
  c.imageSmoothingEnabled=false;

  // Tile an empty floor sample at the same scale as the playable map.
  const tileW=Math.max(1,Math.round(80*scale));
  const tileH=Math.max(1,Math.round(68*scale));
  for(let y=0,row=0;y<h;y+=tileH,row++){
    for(let x=0,col=0;x<w;x+=tileW,col++){
      c.save();
      c.translate(x+(col%2?tileW:0),y+(row%2?tileH:0));
      c.scale(col%2?-1:1,row%2?-1:1);
      c.drawImage(source,765,463,80,68,0,0,tileW,tileH);
      c.restore();
    }
  }

  // Frame the extension with stepped rock outcrops and warm shadow.
  let seed=438;
  const random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const unit=Math.max(2,Math.round(scale*8));
  const emit=(color,points)=>{
    c.fillStyle=color;
    trace(c,points);
    c.fill();
  };
  for(const [start,end] of [[0,mapTop],[mapTop+mapHeight,h]]){
    const border=[];
    for(let y=start;y<=end+4*unit;y+=4*unit){
      const edge=(8+Math.round(4*Math.sin(y/(13*unit))+random()*5))*unit;
      border.push([edge,y]);
    }
    for(const side of [1,-1]){
      const xAt=x=>side===1?x:w-x;
      emit('#110c0b',[[xAt(0),start],...border.map(([x,y])=>[xAt(x),y]),[xAt(0),end+4*unit]]);
      for(const [x,y] of border){
        const k=unit*(2+Math.floor(random()*3));
        const left=xAt(x)-k;
        emit('#21150d',[[left,y],[left+k,y-unit],[left+2*k,y],[left+2*k,y+2*unit],[left+k,y+4*unit],[left,y+3*unit]]);
        emit('#594020',[[left+unit,y],[left+k,y],[left+2*k-unit,y+unit],[left+k,y+2*unit],[left+unit,y+unit]]);
      }
    }
    c.fillStyle='#120c0c55';
    c.fillRect(0,start,w,end-start);
  }
}

function prepare(){
  ground=canvas(width,height);
  const base=ground.getContext('2d');
  base.drawImage(source,0,0);
  base.save();
  trace(base,[[944,499],[967,505],[971,519],[972,532],[950,531],[945,520]]);
  base.clip();
  base.drawImage(source,975,499,28,34,944,499,28,34);
  base.restore();
  sprites=objects.map(({x,y,rx,ry})=>{
    const sprite=extract(x-rx,y-ry,rx*2,ry*2,context=>{
      context.beginPath();
      context.ellipse(rx,ry,rx,ry,0,0,Math.PI*2);
    });
    base.save();
    base.beginPath();
    base.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    base.clip();
    base.drawImage(source,765,463,48,42,x-rx,y-ry,rx*2,ry*2);
    base.restore();
    return sprite;
  });
  character=extract(706,423,58,98,context=>trace(context,actor.outline.map(([x,y])=>[x-706,y-423])));
  const repairX=697, repairY=384, repairWidth=88, repairHeight=151;
  floorRepair=canvas(repairWidth,repairHeight);
  const repair=floorRepair.getContext('2d');
  const boundary=[[724,392],[738,384],[765,384],[781,398],[784,420],[773,440],[766,464],
    [772,503],[767,529],[750,534],[715,534],[700,524],[697,498],[702,465],[706,441]];
  trace(repair,boundary.map(([x,y])=>[x-repairX,y-repairY]));
  repair.clip();
  repair.drawImage(source,771,418,repairWidth,repairHeight,0,0,repairWidth,repairHeight);
  requestAnimationFrame(frame);
}
function frame(time){
  const distance=previousTime?Math.min(40,time-previousTime)*.19:0;
  previousTime=time;
  let remaining=distance;
  while(path.length && remaining>0){
    const target=path[0], dx=target.x-actor.x, dy=target.y-actor.y;
    const length=Math.hypot(dx,dy);
    if(dx)actor.facing=Math.sign(dx);
    if(length<=remaining){
      actor.x=target.x;actor.y=target.y;
      remaining-=length;
      path.shift();
    }else{
      actor.x+=dx/length*remaining;actor.y+=dy/length*remaining;
      remaining=0;
    }
  }
  stride+=distance-remaining;
  if(pendingRock && !path.length){
    if(Math.hypot(actor.x-pendingRock.x,actor.y-pendingRock.y)<=60) sparkleUntil=time+650;
    pendingRock=null;
  }
  if(sparkleUntil && time>=sparkleUntil){
    sparkleUntil=0;
    openNote();
  }
  ctx.drawImage(ground,0,0);
  for(const sprite of sprites)ctx.drawImage(sprite.layer,sprite.x,sprite.y);
  ctx.drawImage(floorRepair,697,384);
  const questionPixels=[[0,0,7,2],[6,1,2,3],[3,4,4,2],[3,8,2,1]];
  for(const [x,y] of questionRocks){
    for(const [color,offset] of [['#352216',3],['#fff078',0]]){
      ctx.fillStyle=color;
      for(const [px,py,w,h] of questionPixels){
        ctx.fillRect(x-12+px*3+offset,y-13+py*3+offset,w*3,h*3);
      }
    }
  }
  ctx.save();
  const walking=path.length>0;
  const poses=[[0,0,0],[2,-2,-1],[1,-1,-1],[0,0,0],[-2,2,-1],[-1,1,-1]];
  const [leftStep,rightStep,bob]=walking ? poses[Math.floor(stride/14)%poses.length] : poses[0];
  const snap=value=>Math.round(value/2)*2;
  ctx.translate(walking?snap(actor.x):Math.round(actor.x),walking?snap(actor.y):Math.round(actor.y));
  ctx.scale(actor.facing,1);
  // Draw the head separately so it stays larger relative to the smaller body.
  ctx.drawImage(character.layer,0,0,58,39,-28,-78+bob,56,38);
  ctx.scale(.8,.8);
  ctx.drawImage(character.layer,0,39,58,37,-29,-50+bob,58,37);
  ctx.drawImage(character.layer,0,76,29,22,-29+leftStep,-13+bob+Math.min(0,leftStep),29,22);
  ctx.drawImage(character.layer,29,76,29,22,rightStep,-13+bob+Math.min(0,rightStep),29,22);
  ctx.restore();
  if(sparkleUntil){
    const rise=Math.round((650-sparkleUntil+time)/45);
    const x=Math.round(actor.x), y=Math.round(actor.y)-57-rise;
    for(const [color,points] of [
      ['#263244',[[-18,-8],[-9,-17],[9,-17],[18,-8],[0,14]]],
      ['#b8c9dc',[[-14,-8],[-7,-14],[7,-14],[14,-8],[0,10]]],
      ['#f6fbff',[[-14,-8],[-7,-14],[7,-14],[4,-8]]],
      ['#768ca8',[[4,-8],[14,-8],[0,10]]],
      ['#ddeafa',[[-14,-8],[4,-8],[0,10]]]
    ]){
      trace(ctx,points.map(([dx,dy])=>[x+dx,y+dy]));
      ctx.fillStyle=color;
      ctx.fill();
    }
  }
  requestAnimationFrame(frame);
}

mine.addEventListener('click',event=>{
  if(!ground || sparkleUntil || note.open)return;
  const rect=mine.getBoundingClientRect();
  const fit=getComputedStyle(mine).objectFit;
  const scale=(fit==='contain'?Math.min:Math.max)(rect.width/width,rect.height/height);
  const x=(event.clientX-rect.left+(width*scale-rect.width)/2)/scale;
  const y=(event.clientY-rect.top+(height*scale-rect.height)/2)/scale;
  if(x<0 || y<0 || x>=width || y>=height)return;
  let rock=ore.find(o=>((x-o.x)/o.rx)**2+((y-o.y)/o.ry)**2<=1);
  if(!rock && event.pointerType==='touch' && inside(x,y,floor)){
    let closest=12/scale;
    for(const candidate of ore){
      const distance=Math.hypot(x-candidate.x,y-candidate.y);
      if(distance<closest){rock=candidate;closest=distance;}
    }
  }
  path=rock?routeBeside(rock):routeTo(x,y);
  pendingRock=rock && questionRocks.some(([a,b])=>a===rock.x && b===rock.y)?rock:null;
});
source.onload=()=>{prepare();paintCaveExtension();};
window.addEventListener('resize',paintCaveExtension);
source.src='mine-background.png';
const note=document.getElementById('note');
const skyNote=document.querySelector('.sky-note');
const invitation=skyNote.textContent;

let usedLocally=[];
const drawKey='care-in-the-mine-draws-v1';

function drawLocal(){
  try {
    const saved=JSON.parse(localStorage.getItem(drawKey) || '[]');
    if(Array.isArray(saved)) usedLocally=[...new Set([...usedLocally,...saved])];
  } catch { /* Maintain this page's draw history when browser storage is unavailable. */ }
  const remaining=prompts.filter(question=>!usedLocally.includes(question));
  if(!remaining.length) return null;
  const question=remaining[Math.floor(Math.random()*remaining.length)];
  usedLocally.push(question);
  try { localStorage.setItem(drawKey,JSON.stringify(usedLocally)); } catch { /* In-memory history remains available. */ }
  return question;
}

function openNote(){
  if(note.open) return;
  const question=drawLocal();
  if(!question){
    skyNote.textContent=prompts.length+' 张纸条都抽完啦！';
    return;
  }
  skyNote.textContent=invitation;
  document.getElementById('prompt').textContent=question;
  note.showModal();
}

document.getElementById('again').onclick=()=>note.close();
