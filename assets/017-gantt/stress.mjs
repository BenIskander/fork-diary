import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {createTheme,loadTheme} from '@mermaid-js/core/theme';
import {tableMeasurer} from '@mermaid-js/core/text';
import {layoutGantt,parseGantt,ganttLayoutViolations} from '@mermaid-js/diagram-gantt/testing';
const [output,basePath]=process.argv.slice(2);
const theme=createTheme(await loadTheme('classic'));
const now=Date.UTC(2026,0,5,12);
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
let seed=46837603;
const random=(n)=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)%n);
const day=d=>new Date(Date.UTC(2027,0,d+1)).toISOString().slice(0,10);
const descriptions=['a','L','Survey','Inspect rough-in and conduit','تصريح الحفر','現場検査','δοκιμή','לוח זמנים','Équipe béton','Temporary fencing','Drain inspection'];
const previous=basePath?JSON.parse(fs.readFileSync(basePath,'utf8')):null;
const result={seed,normal:[],schedule:[],compact:[],counts:[],stress:[]};
function geometry(layout) {
 const rows=new Map();let collisions=0;
 for(const b of layout.bars){
  if(b.kind==='vert')continue;
  const w=b.label.text.width;
  const x=b.label.x-({start:0,middle:w/2,end:w})[b.label.anchor];
  const r=b.milestone?b.width*b.scale/Math.sqrt(2):b.width/2;
  const center=b.x+b.width/2;
  const objects=rows.get(b.y)||[];
  for(const [l1,r1,l2,r2] of objects) {
    const overlaps=(l,r,a,b)=>Math.min(r,b)-Math.max(l,a)>1e-7;
    if(overlaps(x,x+w,l1,r1)||overlaps(x,x+w,l2,r2)||overlaps(center-r,center+r,l1,r1)||overlaps(center-r,center+r,l2,r2))collisions++;
  }
  objects.push([x,x+w,center-r,center+r]);rows.set(b.y,objects);
 }
 return collisions;
}
for(let i=0;i<500;i++){
 const n=i===0?0:1+random(44),source=['gantt','dateFormat YYYY-MM-DD'];
 if(i%4===0)source.push('excludes weekends');
 for(let k=0;k<n;k++){
  if(k%15===0)source.push('section '+['West','East','10'][Math.floor(k/15)]);
  const start=random(60),dur=random(9);
  source.push(descriptions[random(descriptions.length)]+' :'+(random(7)===1?'milestone, ':'')+'t'+k+', '+day(start)+', '+dur+'d');
 }
 if(n&&i%3===0)source.push('Gate :vert, v, 2027-01-18, 0d');
 if(n&&i%7===0)source.push('click t0 href "https://example.org"');
 const {model,diagnostics}=parseGantt(source.join('\n')+'\n');
 assert.equal(diagnostics.filter(d=>d.severity==='error').length,0);
 const width=[640,1024,1440,1920,2560][i%5];
 const cfg={fontSize:[9,11,14,18][i%4],topAxis:!!(i%2),barHeight:22+random(8),barGap:4+random(5),...(i%6?{}:{useWidth:width})};
 const lay=compact=>layoutGantt(model,{now,theme,availableWidth:i%6?width:1011,config:{gantt:{...cfg,...(compact?{displayMode:'compact'}:{})}},measurer:tableMeasurer,warn:w=>{throw Error(JSON.stringify(w))}});
 const plain=lay(false),compact=lay(true);
 assert.equal(plain.rows,n);assert.equal(compact.width,width);
 assert.deepEqual(ganttLayoutViolations(compact),[]);assert.equal(digest(compact),digest(lay(true)));
 const scheduled=l=>l.bars.map(b=>[b.id,b.start,b.end,b.renderEnd,b.x,b.width,b.slot,b.pivot?.x,b.label.text]);
 assert.equal(digest(scheduled(plain)),digest(scheduled(compact)));
 result.normal.push(digest(plain));result.schedule.push(digest(scheduled(compact)));
 result.compact.push(digest(compact));result.counts.push(geometry(compact));
 if(previous){
 if(!previous.counts[i]&&previous.compact[i]!==digest(compact)){
 console.log('CHANGED',i,width,source.join('\n'));
 console.log(compact.bars.map((b,k)=>[b.id,b.x,b.width,b.y,b.label.x,b.label.side,plain.bars[k].label.x,plain.bars[k].label.side,b.label.text.width]));
 }
 assert.equal(previous.normal[i],result.normal[i],'normal '+i);
 assert.equal(previous.schedule[i],result.schedule[i],'schedule '+i);
 if(result.counts[i])console.log('collision',i,result.counts[i]);
 }
}
for(const n of [100,1000,5000]){
 const {model}=parseGantt('gantt\ndateFormat YYYY-MM-DD\n'+Array.from({length:n},(_,i)=>'Test :t'+i+', 2027-01-01, 1d').join('\n'));
 const lay=()=>layoutGantt(model,{now,theme,config:{gantt:{displayMode:'compact'}},measurer:tableMeasurer,warn:()=>{}});
 const ms=[];for(let i=0;i<14;i++){const start=performance.now();const l=lay();const end=performance.now();assert.equal(l.rows,n);if(i>2)ms.push(end-start)}
 result.stress.push({n,median:ms.sort((a,b)=>a-b)[5]});
}
fs.writeFileSync(output,JSON.stringify(result));
console.log('Conflicting diagrams, pairs, stress',result.counts.filter(Boolean).length,result.counts.reduce((a,b)=>a+b),result.stress);
if(previous){
 const different=result.compact.flatMap((h,i)=>!previous.counts[i]&&h!==previous.compact[i]?[i]:[]);
 console.log('changed among previously clear',different.length,different.slice(0,15));
 assert.equal(Math.max(...result.counts),0);
}