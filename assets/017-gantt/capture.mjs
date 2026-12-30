import { createMermaid } from 'mermaid';
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const [sourceDir,out] = process.argv.slice(2);
fs.mkdirSync(out,{recursive:true});
const browser = await chromium.launch({executablePath:process.env.GANTT_CHROME});
const page=await browser.newPage({viewport:{width:2800,height:1800},deviceScaleFactor:2,locale:'en-US',timezoneId:'UTC'});
await page.route('**/*', r=>r.abort());
const results={};
try{
for(const file of fs.readdirSync(sourceDir).filter(f=>f.endsWith('.mmd'))){
 const input=fs.readFileSync(path.join(sourceDir,file),'utf8'),school=file==='school.mmd';
 for(const width of [640,1024,1200,1440,1920,2560]){
 const key=file.slice(0,-4)+'-'+width;
 const api=createMermaid();
 api.initialize({deterministic:true,theme:'default'});
 const render=()=>api.render('g',input,{now:Date.UTC(2026,0,5,12),availableWidth:width});
 const first=await render();
 const samples=[];
 for(let n=0;n<7;n++){const start=performance.now();const again=await render();samples.push(performance.now()-start);if(first.svg!==again.svg)throw Error('unstable '+key)}
 const svg=first.svg;
 fs.writeFileSync(path.join(out,key+'.svg'),svg);
 await page.setContent('<!DOCTYPE html><meta charset="UTF-8"><style>body{margin:0;background:white}svg{display:block}</style>'+svg);
 const metrics=await page.evaluate(async()=>{
 await document.fonts.ready;
 const svg=document.querySelector('svg'),view=svg.viewBox.baseVal;
 svg.style.width=view.width+'px';svg.style.height=view.height+'px';
 const box=e=>{const {left,top,right,bottom}=e.getBoundingClientRect();return {id:e.getAttribute('data-id'),left,top,right,bottom,cls:e.getAttribute('class')}};
 const bars=Array.from(svg.querySelectorAll('rect.task:not(.vert)'),box);
 const labels=Array.from(svg.querySelectorAll('text[data-id]:not(.vertText):not(.sectionTitle)'),e=>({...box(e),text:e.textContent, font:getComputedStyle(e).fontFamily, size:getComputedStyle(e).fontSize}));
 const bands=Array.from(svg.querySelectorAll('rect.section'),box);
 const overlap=(a,b)=>Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top);
 const pairs=(a,bs)=>bs.filter(b=>b.id!==a.id&&overlap(a,b)).map(b=>[a.id,b.id]);
 const labelPairs=labels.flatMap((a,i)=>pairs(a,labels.slice(i+1)));
 const barPairs=labels.flatMap(a=>pairs(a,bars));
 return {width:view.width,height:view.height,rows:bands.length,ll:labelPairs.length,lb:barPairs.length,labelPairs,barPairs,bars,labels,bands};
 });
 if(!metrics.bars.length||metrics.labels.length!==metrics.bars.length)throw Error('incomplete '+key+' '+JSON.stringify(metrics).slice(0,1200));
 results[key]={...metrics,renderMs:samples.sort((a,b)=>a-b)[3],samples,warnings:first.warnings,sha256:createHash('sha256').update(svg).digest('hex'),browser:browser.version()};
 console.log(key,metrics.rows,metrics.ll,metrics.lb,metrics.width,metrics.height,first.warnings.map(x=>x.code));
 const shot=(suffix,width,height)=>page.screenshot({path:path.join(out,key+suffix+'.png'),clip:{x:0,y:suffix?50:0,width:Math.ceil(width),height:Math.ceil(height)-(suffix?50:0)}});
 await shot('',metrics.width,metrics.height);
 if(school&&width===1440){
 const end=metrics.bars.find(b=>b.id==='storm').top;
 await shot('-detail',620,end-3);
 }
 fs.writeFileSync(path.join(out,'metrics.json'),JSON.stringify(results,null,2));
 }
}
}finally{await browser.close()}