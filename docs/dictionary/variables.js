// Parse the native seasonal SUMMARY dictionary. Numeric data and calculations
// always use the original .OSU field codes; metadata changes presentation only.
import {referenceText} from './reference.js';

const codePattern=/^[A-Z0-9][A-Z0-9#%_+.-]{0,19}$/i;
const trim=s=>s.trim().replace(/\s+/g,' ');
const key=s=>String(s).trim().toUpperCase();

function normalizeUnit(raw) {
 const u=trim(raw).replace(/\s*\[/g,'[');
 const fixed={'dap':'d after planting','days':'d','d':'d','oC':'°C','°C':'°C','fr':'fraction','no':'no.','no/m2':'no. m⁻²','no/unit':'no. unit⁻¹','no/fruit':'no. fruit⁻¹','m2/m2':'m² m⁻²','MJ/m2/d':'MJ m⁻² d⁻¹','hr/d':'h d⁻¹','kg/ha':'kg ha⁻¹','g/unit':'g unit⁻¹','t/ha':'t ha⁻¹','ton/ha':'t ha⁻¹','Mg/ha':'Mg ha⁻¹','kg[dm]/ha':'kg DM ha⁻¹','g[dm]/unit':'g DM unit⁻¹','Mg[fm]/ha':'Mg FM ha⁻¹','kg[N]/ha':'kg N ha⁻¹','kg[P]/ha':'kg P ha⁻¹','kg[K]/ha':'kg K ha⁻¹','kg[C]/ha':'kg C ha⁻¹'};
 return Object.hasOwn(fixed,u)?fixed[u]:u;
}
function isUnit(raw) {
 const u=trim(raw).replace(/\s*\[/g,'[');
 return /^(?:%|ppm|ppb|m|mm|cm|g|kg|Mg|d|days|dap|hr|h|oC|°C|fr|no|degrees|YrDoy)$/i.test(u)
 || /^(?:kg|Mg|g|t|ton|no|#|MJ|hr|h|m2|mm|cm|m)(?:\[[\w %.-]+\])?(?:\/(?:ha|m2|m|mm|d|h|unit|fruit|kg)(?:\[[\w %.-]+\])?)+$/i.test(u);
}
function extractDisplay(code,description) {
 let candidates=[];
 for(let m of description.matchAll(/\(([^()]*)\)/g)){
  const fields=m[1].split(',').map(s=>s.trim());
  const unit=fields.at(-1);
  if(isUnit(unit)) candidates.push({start:m.index,end:m.index+m[0].length,raw:unit,context:fields.slice(0,-1).join(', ')});
 }
 if(candidates.length===1){
  const c=candidates[0];
  return {name:trim(description.slice(0,c.start)+(c.context?' ('+c.context+')':'')+description.slice(c.end)).replace(/\s+,/g,','),unit:normalizeUnit(c.raw),unitRaw:c.raw,unitOrigin:'Native description'};
 }
 // Some native descriptions supply a unit without parentheses.
 if(!candidates.length){
  const tail=description.match(/\s((?:kg|Mg|g|t|ton|MJ)(?:\s*\[[\w %.-]+\])?\/(?:ha|m2|unit|d)(?:\/[\w]+)?)$/i);
  if(tail&&isUnit(tail[1]))return {name:trim(description.slice(0,tail.index)),unit:normalizeUnit(tail[1]),unitRaw:tail[1],unitOrigin:'Native description'};
 }
 // Standard LAI dimensional convention, not printed in the supplied CDE.
 if(!candidates.length&&/^LAI[HX]$/.test(code)&&/leaf area index/i.test(description)){
  return {name:code==='LAIX'?'Maximum leaf area index':'Leaf area index at harvest',unit:'m² m⁻²',unitRaw:'',unitOrigin:'Standard LAI ratio convention (not specified in CDE)'};
 }
 return {name:description,unit:'',unitRaw:'',unitOrigin:candidates.length>1?'Ambiguous native units':'Unit not explicit in native description'};
}

export function parseSummary(text,source='DATA.CDE'){
 let inSummary=false,header=null,found=false,entries=new Map(),conflicts=new Set(),aliases=new Map(),bad=0;
 const version=text.match(/^!\s*(DSSAT(?:\s+v(?:ersion)?\.?\s*[^\r\n]+))/im)?.[1]?.trim()||'Version not specified';
 for(const raw of text.replace(/^\uFEFF/,'').split(/\r?\n/)){
  const t=raw.trim();
  if(!t||t.startsWith('!'))continue;
  if(t.startsWith('*')){
   if(inSummary)break;
   inSummary=/^\*\s*SUMMARY\s*$/i.test(t);found||=inSummary;continue;
  }
  if(!inSummary)continue;
  if(t.startsWith('@')){
   const label=raw.toUpperCase().indexOf('LABEL'),desc=raw.toUpperCase().indexOf('DESCRIPTION'),syn=raw.toUpperCase().indexOf('SYNONYMS');
   if(!/^@CDE\b/i.test(t)||label<4||desc<=label||syn<=desc)throw Error('Unrecognized SUMMARY dictionary header.');
   header={label,desc,syn};continue;
  }
  if(!header)continue;
  const code=key(raw.slice(0,header.label));
  if(!codePattern.test(code)){bad++;continue}
  const shortLabel=trim(raw.slice(header.label,header.desc));
  let description=raw.slice(header.desc).trimEnd(),synonyms=[];
  // The supplied CDE has variable-width trailing padding; some descriptions
  // extend one or two columns past the nominal boundary. Never cut units off.
  const suffix=description.match(/\s{2,}((?:[A-Z0-9#%_+.-]+(?:\s+[A-Z0-9#%_+.-]+)*)|\.)\s*$/i);
  if(suffix&&(suffix[1]==='.'||header.desc+suffix.index+suffix[0].indexOf(suffix[1])>=header.syn-6)){
   synonyms=suffix[1].split(/\s+/).map(key).filter(s=>s!=='.'&&codePattern.test(s)&&s!==code);
   description=description.slice(0,suffix.index);
  }else description=description.replace(/\)\.$/,')');
  description=trim(description.replace(/\s+\.$/,''));
  if(!description){bad++;continue}
  const info={...extractDisplay(code,description),code,shortLabel,description,source,version,known:true};
  if(entries.has(code)&&entries.get(code).description!==description){entries.delete(code);conflicts.add(code);continue}
  if(conflicts.has(code))continue;
  entries.set(code,info);
  for(const alias of synonyms){
   if(!aliases.has(alias))aliases.set(alias,new Set());
   aliases.get(alias).add(code);
  }
 }
 if(!found||!header||!entries.size)throw Error('No readable *SUMMARY definitions found. Select the original DSSAT DATA.CDE file.');
 return {entries,aliases,conflicts,bad,source,version};
}
const bundled=parseSummary(referenceText,'Bundled DATA.CDE SUMMARY reference');
let active=bundled;
export function installDictionary(text,filename){const candidate=parseSummary(text,filename);active=candidate;return dictionaryStatus()}
export function resetDictionary(){active=bundled;return dictionaryStatus()}
export function dictionaryStatus(){return {source:active.source,version:active.version,count:active.entries.size,conflicts:active.conflicts.size,skipped:active.bad,bundled:active===bundled}}
export function variableInfo(code){
 const k=key(code);
 let item=active.entries.get(k);
 if(!item&&!active.conflicts.has(k)){
  const candidates=active.aliases.get(k);
  if(candidates?.size===1)item=active.entries.get([...candidates][0]);
 }
 if(!item)return {code,name:code,unit:'',unitRaw:'',unitOrigin:'Unmapped or conflicting code',known:false,source:active.source,version:active.version,description:''};
 return {...item,code,canonicalCode:item.code};
}
export function variableLabel(code){
 const {name,unit}=variableInfo(code);return unit?name+' ('+unit+')':name;
}
