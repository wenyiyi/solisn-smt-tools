(()=>{
'use strict';
function plan(v){
 const pos=x=>Number.isFinite(x)&&x>0,whole=x=>Number.isSafeInteger(x)&&x>0;
 if(!whole(v.target)||v.target>1e9||!whole(v.days)||v.days>366||!whole(v.panel)||v.panel>1000||!whole(v.front)||v.front>100000||![1,2].includes(v.sides)||(v.sides===2&&(!whole(v.back)||v.back>100000))||!pos(v.length)||v.length>3000||!pos(v.width)||v.width>3000||!pos(v.hours)||v.hours>24||!Number.isFinite(v.change)||v.change<0||v.change>=v.hours*60||!pos(v.eff)||v.eff>100||!pos(v.yield)||v.yield>100||!pos(v.cph)||v.cph>1e6)throw Error('Check production, PCB and equipment parameters.');
 const available=v.hours-v.change/60,daily=Math.ceil(v.target/v.days),gross=daily/(available*v.eff/100*Math.pow(v.yield/100,v.sides)),panels=gross*v.sides/v.panel,cph=Math.ceil(gross*(v.front+(v.sides===2?v.back:0))),machines=Math.ceil(cph/v.cph);
 if(!Number.isSafeInteger(cph)||!Number.isSafeInteger(machines)||!Number.isFinite(panels)||panels<=0)throw Error('Target exceeds supported range.');
 const stations=[['PCB loader',1,'Verify panel dimensions, magazine compatibility and handling rate'],['Stencil printer',1,'Maximum nominal cycle: '+(3600/panels).toFixed(2)+' seconds/panel']];
 if(v.spi==='yes')stations.push(['SPI',1,'Verify inspection rate and measurement capability']);
 stations.push(['Pick & place',machines,'Theoretical minimum from nominal CPH; validate actual placement mix'],['Reflow oven',1,'Verify thermal profile, conveyor spacing and panel rate']);
 if(v.aoi==='yes')stations.push(['AOI',1,'Verify inspection rate, defect coverage and false calls']);
 stations.push(['PCB unloader',1,'Verify panel handling rate and magazine compatibility']);
 return {daily,gross,panels,cph,machines,stations,available};
}
function matches(models,cph,brand){
 const filtered=models.filter(m=>brand==='all'||m[0].startsWith(brand));
 return filtered.map(m=>({name:m[0],speed:m[1],url:m[2],source:m[3],qty:Math.ceil(cph/m[1])})).sort((a,b)=>a.qty-b.qty||a.qty*a.speed-b.qty*b.speed||a.name.localeCompare(b.name)).slice(0,5);
}
function scenarioPlans(v,r){
 return [0,15,30].map(reserve=>{
  const required=Math.ceil(r.cph*(100+reserve)/100),units=Math.ceil(required/v.cph),nominal=units*v.cph;
  return {reserve,required,units,nominal,headroom:(nominal/r.cph-1)*100,panels:r.panels*(100+reserve)/100};
 });
}
function stationBalance(v,r){
 const specs=[['PCB loader','loaderRate'],['Stencil printer','printerRate'],['SPI','spiRate'],['Pick & place','placementRate'],['Reflow oven','ovenRate'],['AOI','aoiRate'],['PCB unloader','unloaderRate']];
 const rows=specs.filter(([name])=>r.stations.some(s=>s[0]===name)).map(([name,key])=>{
  const rate=key==='placementRate'?r.machines*v.cph*v.sides/(v.panel*(v.front+(v.sides===2?v.back:0))):v[key];
  if(!Number.isFinite(rate)||rate<0)throw Error('Check station throughput values.');
  return {name,rate,ratio:rate?rate/r.panels:null};
 });
 const known=rows.filter(x=>x.rate>0),min=Math.min(...known.map(x=>x.rate));
 return {rows,complete:known.length===rows.length,limit:known.filter(x=>Math.abs(x.rate-min)<1e-8).map(x=>x.name),rate:min};
}
function facility(v){
 const fields=['floorLength','floorWidth','connectedPower','airDemand'];
 for(const key of fields)if(!Number.isFinite(v[key])||v[key]<0)throw Error('Check facility parameters.');
 return {area:v.floorLength&&v.floorWidth?v.floorLength*v.floorWidth:0};
}
function installHelp(root){
 const tip=document.createElement('div');tip.id='solisn-planner-help';tip.className='smt-planner-tooltip';tip.setAttribute('role','tooltip');tip.hidden=true;document.body.append(tip);
 let active=null,pinned=false;
 function close(){if(active){active.setAttribute('aria-expanded','false');active.removeAttribute('aria-describedby');}active=null;pinned=false;tip.hidden=true;}
 function open(btn,pin=false){if(active!==btn)close();active=btn;pinned=pin;tip.textContent=btn.dataset.planHelp;tip.hidden=false;btn.setAttribute('aria-expanded','true');btn.setAttribute('aria-describedby',tip.id);const rect=btn.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;tip.style.left=Math.max(8,Math.min(rect.left,window.innerWidth-w-8))+'px';tip.style.top=Math.max(8,Math.min(rect.bottom+8+h<=window.innerHeight-8?rect.bottom+8:rect.top-h-8,window.innerHeight-h-8))+'px';}
 for(const btn of root.querySelectorAll('[data-plan-help]')){
  btn.setAttribute('aria-controls',tip.id);
  btn.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!(active===btn&&pinned))open(btn);});
  btn.addEventListener('pointerleave',()=>{if(active===btn&&!pinned)close();});
  btn.addEventListener('focus',()=>{if(active!==btn)open(btn);});
  btn.addEventListener('blur',()=>{if(active===btn&&!pinned)close();});
  btn.addEventListener('click',()=>{if(active===btn&&pinned)close();else open(btn,true);});
 }
 document.addEventListener('pointerdown',e=>{if(active&&!active.contains(e.target)&&!tip.contains(e.target))close();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active)close();});
 document.addEventListener('scroll',close,true);window.addEventListener('resize',close);
 return close;
}
function init(){
 const form=document.querySelector('[data-smt-planner]');if(!form||form.dataset.ready)return;form.dataset.ready='1';const root=form.closest('.solisn-tool'),q=s=>root.querySelector(s),field=n=>form.elements.namedItem(n),tool='line_planner',track=(name)=>window.solisnTrack?.(name,{tool_name:tool});window.solisnTrackView?.('smt_tool_view',{tool_name:tool});
 const closeHelp=installHelp(root);const result=q('[data-plan-results]'),summary=q('[data-plan-summary]'),status=q('[data-plan-status]'),download=q('[data-plan-download]'),print=q('[data-plan-print]');let rows=[];let currentSelection=null,selectedCph=null;const handoff=window.solisnToolHandoff;const steps=[...root.querySelectorAll('[data-plan-step]')];
 const showStep=(step,move=true)=>{if(step!==1&&!rows.length)return;closeHelp();q('[data-plan-inputs]').hidden=step!==1;result.hidden=step===1;q('[data-plan-equipment]').hidden=step!==2;q('[data-plan-review-panel]').hidden=step!==3;for(const btn of steps){const n=Number(btn.dataset.planStep);btn.disabled=n!==1&&!rows.length;if(n===step)btn.setAttribute('aria-current','step');else btn.removeAttribute('aria-current');}if(move){const target=steps[step-1];target.focus({preventScroll:true});target.scrollIntoView({block:'nearest',behavior:'auto'});}};
 for(const btn of steps)btn.addEventListener('click',()=>showStep(Number(btn.dataset.planStep)));q('[data-plan-edit]').onclick=()=>showStep(1);q('[data-plan-review]').onclick=()=>showStep(3);q('[data-plan-back-equipment]').onclick=()=>showStep(2);
 const num=['target','days','panel','length','width','front','back','sides','hours','change','eff','yield','cph','loaderRate','printerRate','spiRate','ovenRate','aoiRate','unloaderRate','floorLength','floorWidth','connectedPower','airDemand'],read=()=>Object.fromEntries([...num.map(n=>[n,field(n).valueAsNumber===undefined?Number(field(n).value):field(n).valueAsNumber]),...['condition','spi','aoi','dip','brand'].map(n=>[n,field(n).value])]);
 const sync=()=>{const double=field('sides').value==='2';q('[data-plan-back]').hidden=!double;field('back').disabled=!double;field('spiRate').disabled=field('spi').value==='no';field('aoiRate').disabled=field('aoi').value==='no';};
 const invalidate=()=>{rows=[];currentSelection=null;selectedCph=null;download.disabled=print.disabled=true;summary.textContent='';q('[data-plan-detail]').textContent='';status.textContent='';showStep(1,false);};
 const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
 const node=(tag,value)=>{const e=document.createElement(tag);e.textContent=value;return e;};
 function calculate(){
  invalidate();try{const v=read(),r=plan(v),scenarios=scenarioPlans(v,r),balance=stationBalance(v,r),space=facility(v);summary.textContent=fmt(r.cph)+' CPH minimum';q('[data-plan-detail]').textContent=fmt(r.daily)+' good boards/day · '+fmt(r.panels)+' panel passes/hour · '+r.machines+' placement machine(s), theoretical minimum';
  const flow=q('[data-plan-flow]');flow.replaceChildren();r.stations.forEach(([name,qty],i)=>{if(i){const arrow=node('span','→');arrow.className='smt-flow-arrow';arrow.setAttribute('aria-hidden','true');flow.append(arrow);}const block=node('span',name+' × '+qty);block.className='smt-flow-block';flow.append(block);});if(v.sides===2)flow.append(node('span','Repeat on shared line for second side'));
  const scenarioList=q('[data-plan-scenarios]');scenarioList.replaceChildren();
  for(const s of scenarios){const card=node('article','');card.className='item';card.append(node('strong',s.reserve===0?'Base requirement':s.reserve+'% planning reserve'),node('p',fmt(s.units)+' placement units · '+fmt(s.nominal)+' nominal CPH'),node('p','Required aggregate CPH: '+fmt(s.required)+'; actual nominal headroom: '+fmt(s.headroom)+'%'),node('p','Target station rate: '+fmt(s.panels)+' panel passes/hour'));scenarioList.append(card);}
  const balanceList=q('[data-plan-balance]');balanceList.replaceChildren();
  for(const s of balance.rows){const row=node('div','');row.className='smt-balance-row';row.append(node('strong',s.name),node('span',s.ratio===null?'Not provided':fmt(s.rate)+' panel passes/h · '+fmt(s.ratio*100)+'% of requirement'));if(s.ratio!==null){const meter=node('progress','');meter.max=Math.max(1,s.ratio);meter.value=s.ratio>=1?1:s.ratio;meter.setAttribute('aria-label',s.name+' requirement coverage');row.append(meter);row.dataset.state=s.ratio<1?'short':'ok';}balanceList.append(row);}
  q('[data-plan-balance-summary]').textContent=(balance.complete?'Limiting station (nominal): ':'Lowest known station rate (incomplete model): ')+balance.limit.join(', ')+' · '+fmt(balance.rate)+' panel passes/h. '+(balance.rate<r.panels?'Known rate is below target.':balance.complete?'All entered nominal rates meet the base target.':'Unknown rates must be confirmed before line capacity can be validated.');
  q('[data-plan-facility]').textContent=(space.area?'Entered space: '+fmt(space.area)+' m² ('+v.floorLength+' × '+v.floorWidth+' m). ':'Floor space not specified. ')+(v.connectedPower?'Connected electrical load entered: '+fmt(v.connectedPower)+' kW. ':'Connected electrical load not specified. ')+(v.airDemand?'Compressed air demand entered: '+fmt(v.airDemand)+' L/min. ':'Compressed air demand not specified. ')+'These are user-entered planning values, not equipment specifications or installation clearance confirmation.';
  const list=q('[data-plan-stations]');list.replaceChildren();
  for(const [name,qty,note] of r.stations){const card=node('article','');card.className='item';card.append(node('strong',name+' × '+qty),node('p',note));list.append(card);}
  const categories={'PCB loader':'peripheral-machine','Stencil printer':'solder-paste-printer','SPI':'spi','Pick & place':'smt-pick-and-place-machine','Reflow oven':'smt-reflow-oven','AOI':'aoi','PCB unloader':'peripheral-machine'};
  function link(parent,label,url,event){const a=node('a',label);a.href=url;if(event)a.addEventListener('click',()=>track(event));parent.append(a);return a;}
  [...list.children].forEach((card,i)=>link(card,'View equipment →','/product-category/'+categories[r.stations[i][0]]+'/','smt_equipment_click'));
  const options=matches(window.solisnPlacementModels||[],r.cph,v.brand),body=q('[data-plan-models]');body.replaceChildren();
  for(const m of options){const item=node('article','');item.className='item';link(item,m.name,m.url,'smt_equipment_click');item.append(node('p',fmt(m.speed)+' nominal CPH per machine/module · '+fmt(m.qty)+' theoretical units · '+fmt(m.qty*m.speed)+' combined nominal CPH'));link(item,'Manufacturer reference',m.source);body.append(item);}
  if(!options.length)body.append(node('p','No model in this shortlist matches the selected brand. Request an engineering review.'));
  const notes='All non-placement quantities are initial placeholders, not validated capacity. Required station throughput: '+fmt(r.panels)+' panel passes/hour. Panel: '+v.length+' × '+v.width+' mm. Equipment: '+({mixed:'new/used mix',new:'new',used:'used'}[v.condition])+'.'+(v.dip==='yes'?' Separate DIP insertion, soldering and inspection require process review.':'')+((v.spi==='no'||v.aoi==='no')?' Omitted inspection stages require a quality-plan review.':'');
  q('[data-plan-notes]').textContent=notes+' Conveyor transfers, buffers, feeders, nozzles and any second-side handling must be sized after a layout and BOM review.';
  q('[data-plan-dip]').hidden=v.dip!=='yes';
  const brief=['SMT line configuration request','Target good boards: '+fmt(v.target)+' / '+v.days+' days','Panel: '+v.length+' × '+v.width+' mm; '+v.panel+' boards/panel','Sides: '+v.sides+'; front '+v.front+' components/board'+(v.sides===2?', back '+v.back:''),'Scheduled hours/day: '+v.hours+'; changeover min/day: '+v.change,'Efficiency: '+v.eff+'%; yield/pass: '+v.yield+'%','Required nominal CPH: '+r.cph+'; station panel passes/hour: '+fmt(r.panels),'Condition: '+v.condition+'; brand preference: '+v.brand,'SPI: '+v.spi+'; AOI: '+v.aoi+'; DIP review: '+v.dip,'Preliminary equipment: '+r.stations.map(s=>s[0]+' × '+s[1]).join(', '),'Facility: '+(space.area?fmt(space.area)+' m² entered':'space not specified')+'; electrical load '+(v.connectedPower||'not specified')+' kW; air '+(v.airDemand||'not specified')+' L/min','Please confirm compatible models, BOM requirements, pricing and availability.'].join('\n');
  q('[data-plan-brief]').value=brief;
  q('[data-plan-email]').href='mailto:sales@smtmachinepro.com?subject='+encodeURIComponent('SMT line configuration request')+'&body='+encodeURIComponent(brief);
  rows=[['SMT line configuration','Preliminary engineering estimate'],...Object.entries(v).filter(([k])=>k!=='back'||v.sides===2),['Good boards/day',r.daily],['Minimum nominal CPH',r.cph],['Panel passes/hour',r.panels],['Equipment','Initial quantity','Verification'],...r.stations,['Placement examples','Nominal CPH','Theoretical units'],...options.map(m=>[m.name,m.speed,m.qty]),['Planning reserve','Placement units','Nominal CPH','Target panel passes/hour'],...scenarios.map(s=>[s.reserve+'%',s.units,s.nominal,s.panels]),['Station','Entered or theoretical nominal panel passes/hour','Requirement coverage'],...balance.rows.map(s=>[s.name,s.rate||'Not provided',s.ratio===null?'Unknown':fmt(s.ratio*100)+'%']),['Entered floor area (m²)',space.area||'Not provided'],['Notes',notes]];
  const baseRows=rows.slice();currentSelection=v;
  if(!window.solisnLineBuilder)throw Error('Equipment configurator could not load. Refresh and try again.');window.solisnLineBuilder.mount(root,v,r,(selected,extra,metrics)=>{selectedCph=metrics?.coverage!==null?metrics?.cph??null:null;rows=[...baseRows,...selected];q('[data-plan-brief]').value=brief+extra;q('[data-plan-email]').href='mailto:sales@smtmachinepro.com?subject='+encodeURIComponent('SMT line configuration request')+'&body='+encodeURIComponent(brief+extra);q('[data-plan-review-summary]').textContent=q('[data-line-summary]').textContent;const review=q('[data-plan-review-list]');review.replaceChildren(...[...q('[data-line-list]').children].map(card=>card.cloneNode(true)));for(const a of review.querySelectorAll('a'))a.onclick=()=>track('smt_equipment_click');const invalid=selected[0]?.[1]?.startsWith('Invalid selection');download.disabled=print.disabled=q('[data-plan-copy]').disabled=!!invalid;const email=q('[data-plan-email]');if(invalid){email.removeAttribute('href');email.setAttribute('aria-disabled','true');}else email.removeAttribute('aria-disabled');},track);
  download.disabled=print.disabled=false;status.textContent='Configuration generated. Confirm equipment specifications before purchase.';showStep(2);return true;
  }catch(e){invalidate();status.textContent=e.message;return false;}
 }
 form.addEventListener('input',()=>{sync();invalidate()});form.addEventListener('change',()=>{sync();invalidate()});form.addEventListener('invalid',e=>{const details=e.target.closest('details');if(details)details.open=true;},true);form.addEventListener('submit',e=>{e.preventDefault();if(rows.length){showStep(2);return;}if(calculate())track('smt_line_plan_generate')});
 q('[data-plan-reset]').onclick=()=>{form.reset();sync();invalidate()};q('[data-plan-example]').onclick=()=>{form.reset();sync();if(calculate())track('smt_line_plan_generate')};
 download.onclick=()=>{if(!rows.length)return;const csv=rows.map(r=>r.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=node('a','');a.href=url;a.download='solisn-line-plan.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);track('smt_report_download')};
 print.onclick=()=>{if(!rows.length||print.disabled)return;const equipment=[...q('[data-line-list]').children].map(card=>{const image=card.querySelector('img'),a=card.querySelector('a'),details=card.querySelector('div');return {heading:details?.querySelector('strong')?.textContent||'Equipment',name:a?.textContent||'Model not selected',url:a?.href,image:image?.src,notes:[...card.querySelectorAll('small')].map(x=>x.textContent)};});if(window.solisnProfessionalReport?.open('line',rows,{headline:summary.textContent,detail:q('[data-line-summary]').textContent,layout:q('[data-line-layout]').querySelector('svg'),layoutNote:q('[data-line-scale-note]').textContent,equipment}))track('smt_report_print');};
 q('[data-plan-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(q('[data-plan-brief]').value);q('[data-plan-copy-status]').textContent='Copied. Paste into your inquiry.';}catch{q('[data-plan-brief]').closest('details').open=true;q('[data-plan-brief]').focus();q('[data-plan-brief]').select();q('[data-plan-copy-status]').textContent='Select and copy the highlighted summary.';}};
 q('[data-plan-email]').addEventListener('click',e=>{if(q('[data-plan-email]').getAttribute('aria-disabled')==='true'){e.preventDefault();return;}track('smt_inquiry_start')});q('[data-plan-inquiry]').addEventListener('click',()=>track('smt_inquiry_start'));sync();showStep(1,false);handoff?.offer(root,'planner',v=>'Import '+v.target.toLocaleString()+' good boards over '+v.days+' production days from the capacity calculator. Confirm panel dimensions before continuing; the calculator does not collect them.',v=>{invalidate();form.reset();for(const id of ['target','days','panel','sides','hours','change','eff','yield'])field(id).value=v[id];field('front').value=v.parts;field('back').value=v.parts;field('length').value='';field('width').value='';sync();status.textContent='Requirements imported. Enter your actual panel length and width, then continue to equipment.';field('length').focus();track('smt_tool_import');return true;});q('[data-plan-to-capacity]').onclick=()=>{const v=currentSelection,note=q('[data-plan-transfer-note]');if(!v)return;if(v.sides===2&&v.front!==v.back){note.textContent='The capacity calculator assumes identical passes. For unequal front and back workloads, use it separately for each side or keep this line plan.';return;}const data={...v,parts:v.front,selectedCph:selectedCph??0};if(!handoff?.send('capacity',data))note.textContent='Unable to transfer this plan. Open the capacity calculator and enter the requirements manually.';else track('smt_tool_handoff');};root.addEventListener('click',e=>{const btn=e.target.closest?.('[data-inspect-model]');if(!btn)return;const model=(window.solisnLineCatalog||[]).find(m=>String(m.id)===btn.dataset.inspectModel);const map={'Pick & place':'Pick & Place','Stencil printer':'Stencil Printer','Reflow oven':'Reflow Oven','SPI':'SPI','AOI':'AOI','PCB loader':'PCB Handling','PCB unloader':'PCB Handling','Inline conveyor':'PCB Handling'};if(!model||!map[model.stage]||!handoff?.send('inspection',{type:map[model.stage],model:model.name})){btn.textContent='Open inspection checklist manually';return;}track('smt_tool_handoff');});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();