import {capacity,checklist,inspection} from './core.mjs';
const $=id=>document.getElementById(id);const fields=[['parts','Components per board',250],['panel','Boards per panel',1],['placement','Placement station CPH',45000],['placement2','Second sequential station CPH (0 = absent)',0],['printer','Printer seconds per panel',15],['oven','Reflow panels/hour',240],['spi','SPI panels/hour (0 = absent)',0],['aoi','AOI panels/hour (0 = absent)',0],['efficiency','Operating efficiency %',75],['yieldRate','First-pass yield %',99],['hours','Scheduled hours',8],['changeover','Planned changeover minutes',30]];
for(const [id,label,v] of fields){const l=document.createElement('label');l.textContent=label;const i=document.createElement('input');i.type='number';i.step='any';i.min='0';i.required=true;i.id=id;i.value=v;l.append(i);$('inputs').append(l)}
const num=id=>$(id).valueAsNumber;let report='';
function calc(){try{
const v=Object.fromEntries(fields.map(([id])=>[id,num(id)]));
for(const k of ['placement2','spi','aoi'])if(!Number.isFinite(v[k])||v[k]<0)throw Error('Optional station rates must be nonnegative.');
v.stations=[{name:'Placement 1',kind:'placement',rate:v.placement},{name:'Printer',kind:'cycle',rate:v.printer},{name:'Reflow',kind:'panel',rate:v.oven}];
for(const [k,name,kind] of [['placement2','Placement 2','placement'],['spi','SPI','panel'],['aoi','AOI','panel']])if(v[k]>0)v.stations.push({name,kind,rate:v[k]});
const r=capacity(v);
report='SOLISN Capacity Estimate v1.0\n'+fields.map(([id,l])=>l+': '+v[id]).join('\n')+'\n'+r.rates.map(s=>s.name+': '+s.rate.toFixed(1)+' boards/h').join('\n')+'\nBottleneck: '+r.bottlenecks.join(', ')+'\nGood boards/hour: '+r.hourly.toFixed(1)+'\nGood boards/day: '+r.daily;
$('capresult').textContent=report;
}catch(e){report='';$('capresult').textContent=e.message}}
$('capacity').addEventListener('submit',e=>{e.preventDefault();calc()});
$('capacity').addEventListener('input',calc);calc();
function download(name,body){const a=document.createElement('a');const url=URL.createObjectURL(new Blob([body],{type:'text/plain'}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('capdownload').onclick=()=>{if(report)download('solisn-capacity.txt',report)};
const rows=checklist.map(([group,label,critical])=>{
 const d=document.createElement('div');d.className='item';
 const l=document.createElement('label');l.textContent=group+' — '+label+(critical?' (critical)':'');
 const s=document.createElement('select');
 for(const v of ['pending','pass','fail',...(critical?[]:['na'])])s.add(new Option(v,v));
 l.append(s);
 const t=document.createElement('textarea');t.placeholder='Evidence / notes';t.setAttribute('aria-label',label+' evidence');
 d.append(l,t);$('checks').append(d);s.onchange=refresh;
 return {group,label,critical,s,t};
});
function refresh(){
 const r=inspection(rows.map(x=>({critical:x.critical,status:x.s.value})));
 $('summary').textContent='Pass: '+r.pass+' | Fail: '+r.fail+' | Pending: '+r.pending+' | N/A: '+r.na+'\n'+(r.ready?'Checklist complete; final acceptance requires buyer approval.':r.blocked?'HOLD — critical checks unresolved.':'HOLD — unresolved or failed checks.');
}
refresh();
$('inspectdownload').onclick=()=>download('solisn-inspection.txt','SOLISN Inspection Checklist v1.0\nMachine: '+$('machine').value+'\nInspector/date: '+$('inspector').value+'\n'+$('summary').textContent+'\n'+rows.map(r=>r.group+': '+r.label+' — '+r.s.value+'\nEvidence: '+r.t.value).join('\n')+'\nNot a safety certification.');
