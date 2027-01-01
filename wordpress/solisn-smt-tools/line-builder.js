(()=>{
'use strict';
const catalog=window.solisnLineCatalog||[];
function needsLongBoard(m,length,width){
 return (m.id===1574||m.id===1524)&&length>m.maxL&&length<=950&&width>=m.minW&&width<=m.maxW;
}
function boardFit(m,length,width){
 if(needsLongBoard(m,length,width))return 'unknown';
 if((m.minL&&length<m.minL)||(m.minW&&width<m.minW)||(m.maxL&&length>m.maxL)||(m.maxW&&width>m.maxW))return 'outside';
 return [m.minL,m.minW,m.maxL,m.maxW].every(x=>Number.isFinite(x)&&x>0)?'within':'unknown';
}
function evaluate(items,v,r){
 let length=0,width=0,knownUnits=0,units=0,cph=0,placementUnits=0,unknownSpeed=false,unknownFit=0,outside=0,missing=0;
 for(const s of items){
  if(!s.qty)continue;
  units+=s.qty;
  if(!s.model)missing+=s.qty;
  else{const fit=boardFit(s.model,v.length,v.width);if(fit==='outside')outside+=s.qty;else if(fit==='unknown')unknownFit+=s.qty;}
  if(s.length>0&&s.width>0){length+=s.length*s.qty;width=Math.max(width,s.width);knownUnits+=s.qty;}
  if(s.stage==='Pick & place'){placementUnits+=s.qty;if(s.model?.cph)cph+=s.qty*s.model.cph;else unknownSpeed=true;}
 }
 return {length,width,knownUnits,units,complete:knownUnits===units&&units>0,cph,placementUnits,unknownSpeed,missing,unknownFit,outside,coverage:placementUnits&&!unknownSpeed?cph/r.cph:null};
}
function mount(root,v,r,onChange,track){
 const host=root.querySelector('[data-line-builder]'),controls=host.querySelector('[data-line-selectors]'),layout=host.querySelector('[data-line-layout]'),summary=host.querySelector('[data-line-summary]'),list=host.querySelector('[data-line-list]');
 controls.replaceChildren();const rows=[];const nav=document.createElement('div');nav.className='smt-station-nav';nav.setAttribute('role','group');nav.setAttribute('aria-label','Choose a process station');controls.append(nav);const panels=document.createElement('div');controls.append(panels);
 const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};
 const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
 const stages=r.stations.map(s=>({stage:s[0],qty:s[0]==='Pick & place'?Math.min(50,s[1]):1}));
 const pi=stages.findIndex(s=>s.stage==='Pick & place');stages.splice(pi+1,0,{stage:'Pick & place',qty:0,optional:true,label:'Additional placement model'});stages.splice(pi+2,0,{stage:'Inline conveyor',qty:0,optional:true,label:'Inline conveyor after placement'});
 const option=m=>needsLongBoard(m,v.length,v.width);
 const range=m=>[m.minL,m.minW,m.maxL,m.maxW].every(n=>Number.isFinite(n)&&n>0)?(m.id===1574||m.id===1524?"Standard PCB range (L × W) ":"PCB (L × W) ")+m.minL+' × '+m.minW+' – '+m.maxL+' × '+m.maxW+" mm":'';
 const fitLabel=m=>option(m)?"Check the long-board option":({within:'Within listed PCB dimensions',unknown:'Board range incomplete / unconfirmed',outside:'Outside listed PCB dimensions'}[boardFit(m,v.length,v.width)]);
 const check=m=>[fitLabel(m),range(m)].filter(Boolean).join(' · ');
 const bodySize=(l,w)=>l&&w?"Machine (L × W) "+fmt(l)+' × '+fmt(w)+" mm":"Machine dimensions unconfirmed";
 function read(){
  return rows.map(s=>{
   const model=catalog.find(m=>String(m.id)===s.select.value)||null,qty=Number(s.qty.value),manualL=Number(s.len.value),manualW=Number(s.wid.value);
   if(s.qty.value===''||!Number.isSafeInteger(qty)||qty<(s.optional?0:1)||qty>50||!Number.isFinite(manualL)||!Number.isFinite(manualW)||manualL<0||manualW<0||manualL>30000||manualW>30000)throw Error('Check quantities (maximum 50 per selection) and confirmed dimensions (0–30,000 mm).');
   const manual=!!(model&&!(model.length&&model.width)&&manualL&&manualW);
   return {stage:s.stage,qty,model,length:model?.length||(manual?manualL:0),width:model?.width||(manual?manualW:0),manual};
  });
 }
 function update(){
  let items,res;try{items=read();res=evaluate(items,v,r);}catch(e){summary.textContent=e.message;layout.replaceChildren();list.replaceChildren();host.querySelector('[data-line-metrics]').replaceChildren();host.querySelector('[data-line-progress]').textContent='Check quantity or dimensions';onChange([['Equipment layout','Invalid selection; correct fields']], '\nEquipment layout: invalid selection; correct fields before quote.');return;}
  layout.replaceChildren();list.replaceChildren();const active=items.filter(s=>s.qty>0);const required=rows.filter(s=>!s.optional).length;const selectedRequired=items.filter((s,i)=>!rows[i].optional&&s.model).length;host.querySelector('[data-line-progress]').textContent=selectedRequired+' / '+required+' core stations selected';const metrics=host.querySelector('[data-line-metrics]');metrics.replaceChildren();for(const [label,val] of [['Selected units',fmt(active.filter(s=>s.model).reduce((sum,s)=>sum+s.qty,0))],['Nominal placement',res.coverage===null?'Pending':fmt(res.cph)+' CPH'],['Known body length',res.knownUnits?fmt(res.length/1000)+' m':'Pending']]){const m=el('div');m.append(el('small',label),el('strong',val));metrics.append(m);}for(let i=0;i<rows.length;i++){const row=rows[i],item=items[i];row.tab.dataset.selected=item.qty>0&&item.model?'yes':'no';row.tab.setAttribute('aria-label',(row.label||row.stage)+(item.qty&&item.model?', selected':', not selected'));}
  const lineText=res.knownUnits?(res.complete?'Known inline machine-body span':'Partial known machine-body length')+': '+fmt(res.length/1000)+' m; maximum known depth '+fmt(res.width/1000)+' m ('+res.knownUnits+'/'+res.units+' units dimensioned).':'Machine dimensions not yet available.';
  const placement=res.coverage===null?'Selected placement CPH incomplete.':'Selected placement: '+fmt(res.cph)+' nominal CPH ('+fmt(res.coverage*100)+'% of base requirement). '+(res.coverage<1?'Below nominal target.':'Nominal target met; verify component allocation and actual cycle times.');
  const statusText=res.outside?'WARNING: '+res.outside+' selected unit(s) outside listed PCB dimensions. ':'';const fitText=res.unknownFit||res.missing?' Unselected or board range unconfirmed: '+(res.unknownFit+res.missing)+' unit(s).':'';
  const facility=res.complete&&v.floorLength&&v.floorWidth?(res.length>v.floorLength*1000||res.width>v.floorWidth*1000?' Machine bodies exceed entered straight-line space.':' Machine bodies fit the entered rectangle only; service/transfer clearances not checked.'):'';
  summary.textContent=statusText+lineText+' '+placement+fitText+facility+(res.complete?' Excludes transfer gaps, service aisles, feeder carts and board-flipping equipment.':' Total length remains unknown.');
  host.querySelector('[data-line-scale-note]').textContent=res.complete?'Plan view: machine-body rectangles proportional to known length and depth; excludes clearances.':'Schematic plan: unknown dimensions shown as equal-size placeholders; not to scale.';
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),draw=(tag,attrs,text)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,val] of Object.entries(attrs))e.setAttribute(k,String(val));if(text!==undefined)e.textContent=text;svg.append(e);return e};
  const total=res.complete?res.length:active.length*150,depth=res.complete?res.width:100,pad=Math.max(total/90,15),font=Math.max(total/100,12);
  svg.setAttribute('viewBox',[0,0,total+pad*2,depth+pad*3+font*2].join(' '));svg.setAttribute('role','img');svg.setAttribute('aria-label','Inline equipment layout; numbered stations correspond to the selected equipment list');svg.style.minWidth=Math.max(660,active.length*120)+'px';
  let x=pad;
  active.forEach((s,i)=>{
   const w=res.complete?s.length*s.qty:150,d=res.complete?s.width:100,y=pad+(depth-d)/2,fit=s.model?boardFit(s.model,v.length,v.width):'unknown';
   draw('rect',{x,y,width:w,height:d,fill:fit==='outside'?'#fce9e9':'#dfe7ed',stroke:fit==='outside'?'#A52C32':'#657787','stroke-width':Math.max(total/550,1),'stroke-dasharray':fit==='unknown'?Math.max(total/180,4):'none'});
   if(res.complete&&s.qty>1)for(let k=1;k<s.qty;k++)draw('line',{x1:x+k*s.length,x2:x+k*s.length,y1:y,y2:y+d,stroke:'#657787','stroke-width':Math.max(total/800,1)});
   draw('text',{x:x+w/2,y:pad+depth+font*1.3,'text-anchor':'middle','font-size':font,fill:'#152332'},String(i+1));x+=w;
   const card=el('article');card.className='smt-builder-selected';
   if(s.model?.image){const img=el('img');img.src=s.model.image;img.alt=s.model.name;img.loading='lazy';card.append(img);}
   const details=el('div');details.append(el('strong',(i+1)+'. '+s.stage+' × '+s.qty));
   if(s.model){const a=el('a',s.model.name);a.href=s.model.url;a.onclick=()=>track('smt_equipment_click');details.append(a,el('small',check(s.model)),el('small',s.model.note));const inspect=el('button','Inspect this model →');inspect.type='button';inspect.className='smt-plan-secondary smt-inspect-model';inspect.dataset.inspectModel=String(s.model.id);details.append(inspect);}else details.append(el('span','Model not selected'));
   details.append(el('small',bodySize(s.length,s.width)+(s.manual?" (user-entered)":s.length&&s.width?" (per machine)":'')));card.append(details);list.append(card);
  });
  if(active.length)layout.append(svg);
  const report=[['Selected line equipment','Quantity','Machine length (mm/unit)','Machine width (mm/unit)','Dimension source','PCB range check','Nominal CPH/unit'],...active.map(s=>[s.model?.name||s.stage+' (unselected)',s.qty,s.length||'Unknown',s.width||'Unknown',s.manual?'User-entered':s.length&&s.width?'Published product page':'Unknown',s.model?check(s.model):'Unselected',s.model?.cph||'Unknown']),['Layout assessment',summary.textContent]];
  const brief='\nSelected equipment:\n'+active.map(s=>s.stage+': '+(s.model?.name||'to be selected')+' × '+s.qty+(s.model?' · '+(s.length&&s.width?"machine "+s.length+' × '+s.width+" mm"+(s.manual?" (user-entered)":''):"machine size pending")+' · '+(option(s.model)?"check long-board option":{within:"PCB in range",outside:"PCB out of range",unknown:"check PCB range"}[boardFit(s.model,v.length,v.width)]):'')).join('\n')+'\n'+summary.textContent;
  onChange(report,brief,res);
 }
 function activate(i,focus=false){rows.forEach((s,index)=>{s.row.hidden=index!==i;s.tab.setAttribute('aria-pressed',String(index===i));});if(focus)rows[i].tab.focus();}for(const stage of stages){
  const row=el('div');row.className='smt-builder-selector';const index=rows.length,tab=el('button',(stage.label||stage.stage));tab.type='button';tab.className='smt-station-tab';tab.onclick=()=>activate(index);nav.append(tab);const heading=el('h3',stage.label||stage.stage);heading.className='smt-station-heading';const label=el('label','Selected model'),select=el('select');select.append(new Option('Select a model',''));label.hidden=true;
  const options=catalog.filter(m=>m.stage===stage.stage).sort((a,b)=>Number(boardFit(a,v.length,v.width)==='outside')-Number(boardFit(b,v.length,v.width)==='outside'));
  for(const m of options)select.append(new Option(m.name+(boardFit(m,v.length,v.width)==='outside'?' — outside PCB range':''),String(m.id)));
  label.append(select);const qtyLabel=el('label','Quantity'),qty=el('input');qty.type='number';qty.min=stage.optional?'0':'1';qty.max='50';qty.step='1';qty.value=stage.qty;qtyLabel.append(qty);
  const dims=el('div');dims.className='smt-builder-manual';dims.hidden=true;
  const dimField=name=>{const l=el('label',name),input=el('input');input.type='number';input.min='0';input.max='30000';input.step='any';input.value='0';l.append(input);dims.append(l);return input};
  const len=dimField('Confirmed length (mm)'),wid=dimField('Confirmed width (mm)');dims.append(el('small','Enter only confirmed dimensions for the selected machine; leave 0 if unknown.'));
  const note=el('small','Select a model to view its published details.');note.className='smt-builder-note';
  const cards=el('div');cards.className='smt-equipment-gallery';const choices=[];const defer=el('button',stage.optional?'Skip this station':'Decide later');defer.type='button';defer.className='smt-plan-secondary';defer.onclick=()=>{select.value='';if(stage.optional)qty.value='0';select.onchange();};
  for(const m of options){const card=el('button');card.type='button';card.className='smt-equipment-card';card.setAttribute('aria-pressed','false');const fit=boardFit(m,v.length,v.width);card.dataset.fit=fit;if(m.image){const img=el('img');img.src=m.image;img.alt='';img.loading='lazy';card.append(img);}else{const ph=el('span','Image unavailable');ph.className='smt-card-placeholder';card.append(ph);}const body=el('span');body.className='smt-equipment-card-body';const flag=el('small',option(m)?"Check the long-board option":fit==='within'?'PCB size match':fit==='outside'?'Outside PCB range':'PCB range to confirm');flag.className='smt-equipment-fit';body.append(el('strong',m.name),flag);if(range(m))body.append(el('small',range(m)));body.append(el('small',m.cph?fmt(m.cph)+" nominal CPH":bodySize(m.length,m.width)));card.append(body);card.onclick=()=>{if(select.value!==String(m.id)){select.value=String(m.id);select.onchange();}};choices.push({card,m});cards.append(card);}
  if(!options.length)cards.append(el('p','No catalog model is currently available for this station. Leave it open for an engineering review.'));
  const navActions=el('div');navActions.className='smt-station-actions';const prev=el('button','← Previous station');prev.type='button';prev.className='smt-plan-secondary';prev.disabled=index===0;prev.onclick=()=>activate(Math.max(0,index-1),true);const next=el('button','Next station →');next.type='button';next.disabled=index===stages.length-1;next.onclick=()=>activate(Math.min(rows.length-1,index+1),true);navActions.append(prev,next);
  const quantity=el('div');quantity.className='smt-station-quantity';const minus=el('button','−');minus.type='button';minus.setAttribute('aria-label','Decrease quantity');const plus=el('button','+');plus.type='button';plus.setAttribute('aria-label','Increase quantity');minus.onclick=()=>{qty.value=String(Math.max(Number(qty.min),Number(qty.value||0)-1));update()};plus.onclick=()=>{qty.value=String(Math.min(50,Number(qty.value||0)+1));update()};quantity.append(minus,qtyLabel,plus,defer);
  row.append(heading,label,cards,quantity,note,dims,navActions);panels.append(row);
  function refresh(){const m=catalog.find(x=>String(x.id)===select.value);dims.hidden=!(m&&!(m.length&&m.width));note.textContent=m?check(m)+' · '+bodySize(m.length,m.width)+(m.cph?' · '+fmt(m.cph)+' nominal CPH':''):'Select a model to view its published details.';for(const {card,m} of choices)card.setAttribute('aria-pressed',String(String(m.id)===select.value));}
  select.onchange=()=>{len.value=wid.value='0';if(stage.optional&&select.value&&Number(qty.value)===0)qty.value='1';if(stage.optional&&!select.value)qty.value='0';refresh();update();track('smt_equipment_select')};
  qty.oninput=len.oninput=wid.oninput=update;
  rows.push({...stage,select,qty,len,wid,options,refresh,row,tab});
 }
 function suggest(trackEvent){
  for(const s of rows){
   if(s.optional){s.qty.value='0';s.select.value=''}else{
    const options=s.options.filter(m=>!option(m)&&boardFit(m,v.length,v.width)!=='outside'&&(m.stage!=="PCB loader"||boardFit(m,v.length,v.width)==='within')),preferred=s.stage==='Pick & place'&&v.brand!=='all'?options.filter(m=>m.name.startsWith(v.brand)):options;
    const fit=preferred.find(m=>boardFit(m,v.length,v.width)==='within'&&m.length&&m.width)||preferred.find(m=>m.length&&m.width)||preferred[0];
    s.select.value=fit?String(fit.id):'';s.qty.value=s.stage==='Pick & place'&&fit?.cph?String(Math.min(50,Math.ceil(r.cph/fit.cph))):'1';
   }
   s.len.value=s.wid.value='0';s.refresh();
  }
  update();if(trackEvent)track('smt_line_layout_example');
 }
 host.querySelector('[data-line-example]').onclick=()=>{suggest(true);activate(0);};suggest(false);activate(0);
}
window.solisnLineBuilder={mount};
})();