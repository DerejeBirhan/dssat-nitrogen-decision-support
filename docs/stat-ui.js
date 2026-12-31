import {detectVariables,matchedMatrix,fitAnalysis,posthoc,compactLetters} from './statistics.js';
import {labels} from './engine.js';
import {renderPlot,seriesLegend} from './stat-plots.js';
const $=id=>document.getElementById(id);
const graphOptions=[['bar','Bar (mean ± sample SD)'],['box','Boxplot'],['violin','Violin (distribution)'],['dot','Dot plot (observed seasons)'],['line','Seasonal trends'],['diagnostics','Model diagnostics (visual)']];
const graphNames=Object.fromEntries([...graphOptions,['residual','Residual vs fitted'],['qq','Normal Q–Q plot'],['residualblock','Residual by block']]);
const checked=id=>[...$(id).querySelectorAll('input:checked')].map(x=>x.value);
const fmt=v=>v==null?'—':typeof v==='number'?(v!==0&&Math.abs(v)<.001?v.toExponential(3):v.toLocaleString('en-US',{maximumFractionDigits:4})):String(v);
function element(tag,text,cls){let e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e}
function check(parent,value,text,on=false,extra=''){let label=element('label'),input=document.createElement('input');input.type='checkbox';input.value=value;input.checked=on;let span=element('span',text);if(extra)span.append(element('span',extra,'treatment-description'));label.append(input,span);parent.append(label);return input}
function table(parent, title, data){if(!data.length)return;parent.append(element('h4',title));let wrap=element('div',null,'scroll'),t=document.createElement('table'),cols=Object.keys(data[0]),head=t.createTHead().insertRow();cols.forEach(k=>head.append(element('th',k.replaceAll('_',' '))));let body=t.createTBody();data.forEach(r=>{let row=body.insertRow();cols.forEach(k=>row.insertCell().textContent=fmt(r[k]))});wrap.append(t);parent.append(wrap)}
function save(url,name){let a=document.createElement('a');a.href=url;a.download=name;a.click()}
function csv(rows){if(!rows.length)return '';let keys=[...new Set(rows.flatMap(r=>Object.keys(r)))];let esc=v=>{let s=String(v??'');if(typeof v==='string'&&/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};return [keys.map(esc).join(','),...rows.map(r=>keys.map(k=>esc(r[k])).join(','))].join('\r\n')}
export function initStats(getContext){
 let results=[],catalog=[],lastContext='',exportRows=[],selected=new Set(),draft=new Set();
 for(let [key,name] of graphOptions)check($('statGraphs'),key,name,['bar','diagnostics'].includes(key));
 const message=(msg,warning=false)=>{$('statMessage').hidden=!msg;$('statMessage').className=warning?'warning':'notice';$('statMessage').textContent=msg};
 function invalidate(){results=[];exportRows=[];$('statResults').replaceChildren();$('statExport').disabled=true;message('')}
 const dialog=$('statVariableDialog'),limit=20;
 function updateSelection(){
   $('statVariableSummary').textContent=selected.size+' selected · '+catalog.length+' available';
   $('statSelectedVariables').replaceChildren();
   for(let code of selected)$('statSelectedVariables').append(element('span',code,'variable-chip'));
   $('statChooseVariables').disabled=!catalog.length;
   $('statRun').disabled=!selected.size||getContext().ids.length<2;
 }
 function visibleVariables(){
   let query=$('statVariableSearch').value.trim().toLowerCase();
   return catalog.filter(v=>!query||(v.code+' '+v.name).toLowerCase().includes(query));
 }
 function pickerStatus(){
   let visible=visibleVariables(),additional=visible.filter(v=>!draft.has(v.code)).length;
   $('statVariableCount').textContent=draft.size+' / '+limit+' selected · '+visible.length+' shown';
   $('statSelectVisible').disabled=!additional||draft.size+additional>limit;
   $('statClearVariables').disabled=!draft.size;
   $('statVariableApply').disabled=!draft.size;
   $('statVariableEmpty').hidden=visible.length>0;
   $('statVariableLimit').textContent=draft.size>=limit?'Selection limit reached (20). Deselect a variable to add another.':draft.size+additional>limit?'Too many visible fields to select together. Search or select individual fields (maximum 20).':'Select up to 20 responses per analysis.';
   for(let input of $('statVariables').querySelectorAll('input'))input.disabled=!input.checked&&draft.size>=limit;
 }
 function renderPicker(){
   $('statVariables').replaceChildren();
   for(let v of visibleVariables()){
     let input=check($('statVariables'),v.code,v.code,draft.has(v.code),v.name+' · '+v.valid+' records');
     input.addEventListener('change',()=>{
       if(input.checked&&draft.size<limit)draft.add(v.code);
       else if(!input.checked)draft.delete(v.code);
       input.checked=draft.has(v.code);
       pickerStatus();
     });
   }
   pickerStatus();
 }
 $('statChooseVariables').onclick=()=>{
   draft=new Set(selected);
   $('statVariableSearch').value='';
   renderPicker();
   dialog.showModal();
   $('statVariableSearch').focus();
 };
 $('statVariableSearch').addEventListener('input',renderPicker);
 $('statSelectVisible').onclick=()=>{
   let visible=visibleVariables();
   if(new Set([...draft,...visible.map(v=>v.code)]).size<=limit){
     visible.forEach(v=>draft.add(v.code));renderPicker();
   }
 };
 $('statClearVariables').onclick=()=>{draft.clear();renderPicker()};
 $('statVariableCancel').onclick=$('statVariableClose').onclick=()=>dialog.close();
 $('statVariableApply').onclick=()=>{
   if(!draft.size)return;
   selected=new Set(catalog.filter(v=>draft.has(v.code)).map(v=>v.code));
   invalidate();updateSelection();dialog.close();
 };
 function refresh(reset=false){
   let s=getContext(),has=s.rows.length>0;let previous=[...selected],prevControl=$('statControl').value;
   invalidate();$('statsEmpty').hidden=has;$('statsConfig').hidden=!has;if(dialog.open)dialog.close();if(!has){lastContext='';catalog=[];selected.clear();updateSelection();return}
   let scope=s.rows.filter(r=>s.ids.includes(r.TRNO)),key=s.fileName+'|'+s.experiment;
   catalog=detectVariables(scope);$('statVariables').replaceChildren();
   let available=catalog.map(v=>v.code),defaults=(!reset&&key===lastContext)?previous.filter(v=>available.includes(v)):['HWAH','NLCM'].filter(v=>available.includes(v));
   if(!defaults.length&&available.length)defaults=[available[0]];lastContext=key;
   selected=new Set(defaults);updateSelection();
   $('statControl').replaceChildren();labels(scope).forEach(t=>{let o=element('option',t.label);o.value=t.id;$('statControl').append(o)});if([...$('statControl').options].some(o=>o.value===prevControl))$('statControl').value=prevControl;
   $('statRun').disabled=!selected.size||s.ids.length<2;if(!catalog.length)message('No eligible numerical response fields in selected treatments.',true);else if(s.ids.length<2)message('Select at least two treatments for analysis.',true)
 }
 $('statMethod').onchange=()=>{$('independenceLabel').hidden=$('statMethod').value!=='oneway';invalidate()};
 $('statPost').onchange=()=>{$('statControlBox').hidden=$('statPost').value!=='dunnett';invalidate()};
 for(let id of ['statGraphs','statAlpha','statControl','statIndependent','statCommon','statLetters','statWidth','statHeight'])$(id).addEventListener('change',invalidate);
 function run(){
   invalidate();let s=getContext(),responses=[...selected],graphs=checked('statGraphs'),method=$('statMethod').value,post=$('statPost').value,alpha=+$('statAlpha').value,control=+$('statControl').value,common=$('statCommon').checked;
   let width=+$('statWidth').value,height=+$('statHeight').value,letters=$('statLetters').checked;
   if(!responses.length){message('Choose at least one response variable.',true);return}
   if(method==='oneway'&&!$('statIndependent').checked){message('Confirm independent observations before running one-way ANOVA.',true);return}
   if(!(width>=400&&width<=1800&&height>=240&&height<=1000)){message('Choose plot dimensions within the displayed limits.',true);return}
   if(responses.length>20){message('Select up to 20 responses per analysis to keep the browser responsive.',true);return}
   let count=graphs.reduce((n,g)=>n+(g==='diagnostics'?3:1),0);
   if(count*responses.length>48||count*responses.length*Math.max(width,s.ids.length*32+104)*height*9>50000000){message('Too many high-resolution figures for one browser run. Reduce variables, graph types or figure dimensions.',true);return}
   if(s.ids.length>100){message('Statistical visualization is limited to 100 selected treatments per run; use a subset.',true);return}
   let nameMap=Object.fromEntries(labels(s.rows).map(t=>[t.id,t.description]));
   let base={Input_file:s.fileName,Experiment:s.experiment,Synthetic:s.synthetic,ANOVA_method:method,Posthoc:post,Alpha:alpha,Control:post==='dunnett'?control:null,Matching_keys:s.keys.join(';'),Common_sample:common,Graphs:graphs.join(';')};
   for(let variable of responses){
     let card=element('section',null,'stat-response');card.append(element('h3',variable+' · '+(catalog.find(v=>v.code===variable)?.name||'Response')));$('statResults').append(card);
     try{
       let d=matchedMatrix(s.rows,s.ids,s.keys,variable,common?responses:[variable]),fit=fitAnalysis(d,method),pairs=[],status=fit.status;
       if(post!=='none'&&fit.anova.length){try{pairs=posthoc(fit,post,alpha,control);let groups=compactLetters(fit,pairs);fit.descriptive.forEach(r=>r.Group=groups[r.TRNO]||'')}catch(e){status='Post-hoc unavailable: '+e.message}}
       card.append(element('p',d.audit.common+' matched blocks · '+d.audit.matched+' / '+d.audit.selected+' records retained · '+d.audit.missing+' missing-response records','muted'));
       if(status!=='Completed')card.append(element('p',status,'warning'));
       let desc=fit.descriptive.map(r=>({Treatment:'T'+r.TRNO,Description:nameMap[r.TRNO]||'',...r}));table(card,'Descriptive statistics',desc);
       if(fit.anova.length)table(card,'ANOVA',fit.anova);
       if(pairs.length){
         let section=element('details'),summary=element('summary','Post-hoc comparisons ('+pairs.length+')');section.append(summary);let pp=pairs.map(r=>({...r,Description_A:nameMap[r.Treatment_A]||'',Description_B:nameMap[r.Treatment_B]||''}));table(section,'Pairwise results',pp);section.append(element('p','Shared grouping letters mean a pair was not rejected, not equivalence. Tukey intervals are simultaneous; other displayed intervals are unadjusted.','muted'));card.append(section);
       }
       const meta={...base,Response:variable,Status:status,Blocks:d.audit.common,Matched_records:d.audit.matched,Selected_records:d.audit.selected,Missing_responses:d.audit.missing};
       exportRows.push({...meta,Table:'Audit'},...desc.map(r=>({...meta,Table:'Descriptive',...r})),...fit.anova.map(r=>({...meta,Table:'ANOVA',...r})),...pairs.map(r=>({...meta,Table:'Posthoc',...r,Description_A:nameMap[r.Treatment_A]||'',Description_B:nameMap[r.Treatment_B]||''})));
       let toDraw=graphs.flatMap(g=>g==='diagnostics'?(fit.anova.length?['residual','qq','residualblock']:[]):[g]);
       if(graphs.includes('diagnostics')&&!fit.anova.length)card.append(element('p','Model diagnostics unavailable for a non-estimable model.','muted'));
       if(graphs.includes('diagnostics')&&fit.anova.length)card.append(element('p','Inspect visual normality, variance patterns and serial correlation. The browser module does not yet calculate Shapiro–Wilk; use the validation notebook for that test.','muted'));
       toDraw.forEach(type=>{
         let plot=element('div',null,'stat-plot'),row=element('div',null,'row'),button=element('button','Save PNG','link'),holder=element('div',null,'scroll'),canvas=document.createElement('canvas');
         row.append(element('strong',graphNames[type]),button);holder.append(canvas);plot.append(row,holder);card.append(plot);
         renderPlot(canvas,fit,variable,type,{width,height,letters});
         button.onclick=()=>save(canvas.toDataURL('image/png'),'DSSAT_'+variable.replace(/[^A-Za-z0-9_-]/g,'_')+'_'+type+'.png');
         if(['line','residualblock'].includes(type)){let legend=element('div');legend.style.display='flex';legend.style.flexWrap='wrap';legend.style.gap='10px';seriesLegend(legend,fit.ids);plot.append(legend)}
       });results.push(fit)
     }catch(e){card.append(element('p',e.message,'warning'));exportRows.push({...base,Response:variable,Table:'Audit',Status:e.message})}
   }
   $('statExport').disabled=!exportRows.length;message(results.length+' of '+responses.length+' responses processed. '+(s.synthetic?'Synthetic demonstration, not actual simulation output.':'All computation stays in this browser.'),results.length!==responses.length)
 }
 $('statRun').onclick=()=>{message('Calculating selected responses…');$('statRun').disabled=true;setTimeout(()=>{try{run()}finally{$('statRun').disabled=false}},30)};
 $('statExport').onclick=()=>{let u=URL.createObjectURL(new Blob(['\ufeff'+csv(exportRows)],{type:'text/csv;charset=utf-8'}));save(u,'DSSAT_statistical_results.csv');setTimeout(()=>URL.revokeObjectURL(u),1000)};
 return {refresh}
}
