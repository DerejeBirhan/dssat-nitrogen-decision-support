// Canvas figures; high-resolution PNG exports. Units only where known.
import {normalQuantile,descriptions} from './statistics.js';
const colors=['#24684c','#c36e4f','#337eaa','#8761ad','#b79b30','#678078','#a44f75','#365c9c'];
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const quant=(a,p)=>{let z=(a.length-1)*p,i=Math.floor(z);return a[i]+(z-i)*(a[Math.min(i+1,a.length-1)]-a[i])};
function extrema(a){let lo=Infinity,hi=-Infinity;for(let x of a){lo=Math.min(lo,x);hi=Math.max(hi,x)}return[lo,hi]}
function scaleRange(lo,hi){let gap=Math.max((hi-lo)*.13,Math.abs(hi)*.02,1e-9);return[lo-gap,hi+gap]}
function labelNum(x){return Math.abs(x)>=10000?x.toLocaleString('en',{maximumFractionDigits:0}):Number(x.toPrecision(4)).toString()}
function axes(c,w,h,xlo,xhi,ylo,yhi,xlabel,ylabel,{categorical=[],ticks=true}={}){
 let l=80,r=24,t=20,b=66,ww=w-l-r,hh=h-t-b;const X=x=>l+(x-xlo)/(xhi-xlo)*ww,Y=y=>t+(yhi-y)/(yhi-ylo)*hh;
 c.font='14px "Times New Roman", serif';c.lineWidth=1;c.strokeStyle='#e1e6e1';c.fillStyle='#24372f';c.textAlign='right';c.textBaseline='middle';
 for(let i=0;i<=5;i++){let y=ylo+(yhi-ylo)*i/5;c.beginPath();c.moveTo(l,Y(y));c.lineTo(w-r,Y(y));c.stroke();c.fillText(labelNum(y),l-7,Y(y))}
 c.strokeStyle='#45574d';c.beginPath();c.moveTo(l,t);c.lineTo(l,h-b);c.lineTo(w-r,h-b);c.stroke();c.textAlign='center';c.textBaseline='top';
 if(categorical.length){let skip=Math.max(1,Math.ceil(categorical.length/(ww/34)));categorical.forEach((v,i)=>{if(i%skip===0)c.fillText(v,X(i),h-b+7)})}else if(ticks){for(let i=0;i<=5;i++){let v=xlo+(xhi-xlo)*i/5;c.fillText(labelNum(v),X(v),h-b+7)}}
 c.fillText(xlabel,l+ww/2,h-23);c.save();c.translate(17,t+hh/2);c.rotate(-Math.PI/2);c.textBaseline='middle';c.fillText(ylabel,0,0,hh);c.restore();
 return{X,Y,l,r,t,b,ww,hh};
}
function dot(c,x,y,color,r=3){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()}
function line(c,x1,y1,x2,y2,color,width=1.4){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
function groupLetters(c,X,Y,desc,heights,range,show){if(!show)return;c.fillStyle='#24372f';c.font='bold 14px "Times New Roman", serif';c.textAlign='center';c.textBaseline='bottom';desc.forEach((r,i)=>{if(r.Group)c.fillText(r.Group,X(i),Y(heights[i]+range*.025))})}
export function renderPlot(canvas,fit,code,type,options={}){
 let w=Math.max(options.width||600,fit.k*32+104),h=options.height||400; if(type==='line'||type==='qq'||type==='residual'||type==='residualblock')w=Math.max(options.width||600,420);
 canvas.width=w*3;canvas.height=h*3;canvas.style.width=w+'px';canvas.style.height=h+'px';let c=canvas.getContext('2d');c.scale(3,3);c.fillStyle='#fff';c.fillRect(0,0,w,h);
 let a=fit.matrix,desc=fit.descriptive,ids=fit.ids.map(x=>'T'+x),k=ids.length,columns=ids.map((_,j)=>a.map(r=>r[j]).sort((a,b)=>a-b)),[lo,hi]=extrema(a.flat()),ylabel=descriptions[code]?.includes('verify units')?code:descriptions[code]||code;
 if(type==='residual'||type==='qq'||type==='residualblock'){
   let residual=fit.residual.flat(),fitted=fit.fitted.flat(),xx,yy;
   if(type==='qq'){yy=[...residual].sort((a,b)=>a-b);xx=yy.map((_,i)=>normalQuantile((i+.5)/yy.length))}
   else{xx=fitted;yy=residual}
   if(type==='residualblock'){
     let [yl,yh]=scaleRange(...extrema(residual)),{X,Y}=axes(c,w,h,1,Math.max(2,a.length),yl,yh,'Ordered matched block','Residual');if(yl<0&&yh>0)line(c,X(1),Y(0),X(a.length),Y(0),'#999');fit.ids.forEach((_,j)=>{let col=colors[j%colors.length];for(let i=0;i<a.length;i++){if(i)line(c,X(i),Y(fit.residual[i-1][j]),X(i+1),Y(fit.residual[i][j]),col);dot(c,X(i+1),Y(fit.residual[i][j]),col,2)}});return;
   }
   let [xl,xh]=scaleRange(...extrema(xx)),[yl,yh]=scaleRange(...extrema(yy)),{X,Y}=axes(c,w,h,xl,xh,yl,yh,type==='qq'?'Theoretical normal quantile':'Fitted value','Residual');
   if(type==='qq'){let ym=mean(yy),xm=mean(xx),m=xx.reduce((s,v,i)=>s+(v-xm)*(yy[i]-ym),0)/xx.reduce((s,v)=>s+(v-xm)**2,0);line(c,X(xl),Y(ym+m*(xl-xm)),X(xh),Y(ym+m*(xh-xm)),'#b87548')}
   else if(yl<=0&&yh>=0)line(c,X(xl),Y(0),X(xh),Y(0),'#999');
   xx.forEach((v,i)=>dot(c,X(v),Y(yy[i]),'#4c8a72',2.5));return;
 }
 if(type==='line'){
   let isYear=fit.keys.length===1&&fit.keys[0]==='Year',xx=fit.blocks.map((b,i)=>isYear?b[0]:i+1),[xl,xh]=extrema(xx),[yl,yh]=scaleRange(lo,hi),{X,Y}=axes(c,w,h,xl,xh,yl,yh,isYear?'Year':'Ordered matched environment-season',ylabel);
   ids.forEach((_,j)=>{let col=colors[j%colors.length];for(let i=0;i<a.length;i++){if(i)line(c,X(xx[i-1]),Y(a[i-1][j]),X(xx[i]),Y(a[i][j]),col);dot(c,X(xx[i]),Y(a[i][j]),col,2)}});return;
 }
 let heights=columns.map(v=>v[v.length-1]);if(type==='bar'){heights=desc.map(r=>r.Mean+r.SD);lo=Math.min(0,...desc.map(r=>r.Mean-r.SD));hi=Math.max(0,...heights)}let [yl,yh]=scaleRange(lo,hi),range=yh-yl;let {X,Y,ww}=axes(c,w,h,-.6,k-.4,yl,yh,'Treatment',ylabel,{categorical:ids}),step=ww/(k+.2),band=Math.min(38,step*.35);
 columns.forEach((v,j)=>{let col=colors[j%colors.length],x=X(j),m=desc[j].Mean;if(type==='bar'){c.fillStyle=col;c.globalAlpha=.78;let y0=Y(0),ym=Y(m);c.fillRect(x-band,Math.min(y0,ym),band*2,Math.abs(y0-ym));c.globalAlpha=1;let top=Y(m+desc[j].SD),bot=Y(m-desc[j].SD);line(c,x,top,x,bot,'#24372f');line(c,x-7,top,x+7,top,'#24372f');line(c,x-7,bot,x+7,bot,'#24372f')}
 else if(type==='box'){let q1=quant(v,.25),q2=quant(v,.5),q3=quant(v,.75),iqr=q3-q1,low=v.find(x=>x>=q1-1.5*iqr),high=[...v].reverse().find(x=>x<=q3+1.5*iqr);line(c,x,Y(low),x,Y(high),col);line(c,x-band*.5,Y(low),x+band*.5,Y(low),col);line(c,x-band*.5,Y(high),x+band*.5,Y(high),col);c.fillStyle=col;c.globalAlpha=.45;c.fillRect(x-band,Y(q3),band*2,Y(q1)-Y(q3));c.globalAlpha=1;c.strokeStyle=col;c.strokeRect(x-band,Y(q3),band*2,Y(q1)-Y(q3));line(c,x-band,Y(q2),x+band,Y(q2),'#26382e',2);v.filter(x=>x<low||x>high).forEach(z=>dot(c,x,Y(z),col,3))}
 else if(type==='violin'){let min=v[0],max=v.at(-1);if(min===max){line(c,x-band,Y(min),x+band,Y(min),col,2)}else{let sd=desc[j].SD,hbw=Math.max(1e-12,1.06*sd*v.length**(-.2)),grid=Array.from({length:65},(_,i)=>min+(max-min)*i/64),ds=grid.map(y=>mean(v.map(z=>Math.exp(-.5*((z-y)/hbw)**2)))),peak=Math.max(...ds);c.beginPath();grid.forEach((y,i)=>{let xx=x-band*ds[i]/peak;i?c.lineTo(xx,Y(y)):c.moveTo(xx,Y(y))});[...grid].reverse().forEach((y,i)=>c.lineTo(x+band*ds[grid.length-1-i]/peak,Y(y)));c.closePath();c.fillStyle=col;c.globalAlpha=.43;c.fill();c.globalAlpha=1;line(c,x-band*.5,Y(m),x+band*.5,Y(m),col,2);line(c,x,Y(min),x,Y(max),col)}}
 else if(type==='dot'){v.forEach((y,i)=>dot(c,x+((Math.sin((i+1)*79.7+j*13.3)*43758.5453)%1)*band*.6,Y(y),col,2.7));line(c,x-band*.65,Y(m),x+band*.65,Y(m),'#24372f',3)}
 });groupLetters(c,X,Y,desc,heights,range,options.letters)
}
export function seriesLegend(container,ids){ids.forEach((id,j)=>{let s=document.createElement('span');s.style.color=colors[j%colors.length];s.textContent='● T'+id;container.append(s)})}
