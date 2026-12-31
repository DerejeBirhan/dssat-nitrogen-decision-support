import assert from 'node:assert/strict';import fs from 'node:fs';
import {parse,score,summarize} from './engine.js';
import {detectVariables,matchedMatrix,fitAnalysis,posthoc,compactLetters,rangeSF,tP,fSF} from './statistics.js';
const rows=parse(fs.readFileSync(new URL('./synthetic.OSU',import.meta.url),'latin1')),ids=[...new Set(rows.map(r=>r.TRNO))];
assert.equal(score(summarize(rows,ids).summary)[0].BNMP_Score.toFixed(3),'0.764');
const expected={HWAH:{block:1795.396591,oneway:240.3383},NLCM:{block:885.768444,oneway:454.8359}};
let out=[];
for(const response of ['HWAH','NLCM']){
 for(const method of ['block','oneway']){
  let fit=fitAnalysis(matchedMatrix(rows,ids,['Year'],response),method);
  assert.ok(Math.abs(fit.anova[0].F-expected[response][method])<.0001);
  const comparisons={};
  for(const post of ['tukey','dunnett','holm','bonferroni','lsd']){
   let pp=posthoc(fit,post,.05,ids[0]);comparisons[post]=pp;
   if(post!=='dunnett')assert.equal(Object.keys(compactLetters(fit,pp)).length,6);
   assert.ok(pp.every(p=>p.p_adjusted>=p.p_raw-1e-12));
  }
  out.push({response,method,anova:fit.anova,comparisons})
 }
}
assert.ok(detectVariables(rows).some(v=>v.code==='NICM'));
let mod=rows.map((r,i)=>({...r,CUSTOM:r.HWAH,NLCM:i===0?null:r.NLCM}));assert.ok(detectVariables(mod).some(v=>v.code==='CUSTOM'));
assert.equal(matchedMatrix(mod,ids,['Year'],'CUSTOM').audit.common,20);
assert.equal(matchedMatrix(mod,ids,['Year'],'CUSTOM',['CUSTOM','NLCM']).audit.common,19);
assert.equal(fitAnalysis(matchedMatrix(rows,ids,['Year'],'NICM')).anova.length,0);
assert.throws(()=>matchedMatrix([...rows,rows[0]],ids,['Year'],'HWAH'));
assert.ok(Math.abs(rangeSF(2.251866,6,145)-.2209581)<1e-5); // actual user report CWAM T3/T5
assert.ok(Math.abs(fSF(254.918745,5,145)/5.971798e-70-1)<1e-5);
let grid=[];for(let k of [2,3,6,12])for(let df of [2,4,15,145,1000])for(let t of [1,2.5,4.2])grid.push({k,df,t,tukey:rangeSF(t,k,df),dunnett:rangeSF(t,k-1,df,'dunnett'),raw:tP(t,df)});
assert.ok(grid.every(g=>Number.isFinite(g.tukey)&&Number.isFinite(g.dunnett)));
console.log('Statistical engine and existing MCDA regression tests passed.');
