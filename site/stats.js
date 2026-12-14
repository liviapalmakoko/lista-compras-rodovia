import {productKey,DAY} from './history.js';
export function purchaseStats(history,period='30',now=Date.now()){
 const from=period==='all'?0:now-Number(period)*DAY,seen=new Set(),products=new Map(),categories=new Map(),days=new Set();
 const dayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});
 let total=0,spent=0,priced=0;
 for(const event of Object.values(history).sort((a,b)=>b.at-a.at)){
  if(event.kind!=='bought'||!Number.isFinite(event.at)||event.at<from||event.at>now)continue;
  const day=dayFormat.format(new Date(event.at)),dedupe=`${event.itemId||productKey(event.name,event.brand)}_${day}`;
  if(seen.has(dedupe))continue;seen.add(dedupe);total++;days.add(day);if(Number.isFinite(event.actualPaid)&&event.actualPaid>0){spent+=event.actualPaid;priced++;}
  const key=productKey(event.name,event.brand),existing=products.get(key)||{name:event.name+(event.brand?' · '+event.brand:''),count:0};existing.count++;products.set(key,existing);
  categories.set(event.category,(categories.get(event.category)||0)+1);
 }
 return {total,spent,priced,unique:products.size,days:days.size,products:[...products.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'pt-BR')).slice(0,5),categories:[...categories].map(([id,count])=>({id,count})).sort((a,b)=>b.count-a.count)};
}

export function monthlySpending(history,now=Date.now()){
 const monthFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit'});
 const dayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});
 const keyOf=at=>{const parts=monthFormat.formatToParts(at);return parts.find(p=>p.type==='year').value+'-'+parts.find(p=>p.type==='month').value;};
 const groups=new Map(),seen=new Set(),current=keyOf(now);
 for(const event of Object.values(history).sort((a,b)=>b.at-a.at)){
  if(event.kind!=='bought'||!Number.isFinite(event.at)||event.at<=0||event.at>now)continue;
  const dedupe=`${event.itemId||productKey(event.name,event.brand)}_${dayFormat.format(event.at)}`;
  if(seen.has(dedupe))continue;seen.add(dedupe);
  const key=keyOf(event.at),group=groups.get(key)||{key,total:0,count:0,priced:0};group.count++;
  if(Number.isFinite(event.actualPaid)&&event.actualPaid>0){group.total+=event.actualPaid;group.priced++;}
  groups.set(key,group);
 }
 if(!groups.size)return [];
 const first=[...groups.keys()].sort()[0],rows=[];
 let [year,month]=first.split('-').map(Number);
 while(`${year}-${String(month).padStart(2,'0')}`<=current){
  const key=`${year}-${String(month).padStart(2,'0')}`,row=groups.get(key)||{key,total:0,count:0,priced:0};
  const previous=rows.at(-1);row.current=key===current;
  row.delta=previous?.priced&&row.priced?row.total-previous.total:null;
  row.percent=row.delta!==null?row.delta/previous.total*100:null;
  row.partial=row.priced<row.count;row.comparisonPartial=!!(row.partial||previous?.partial||row.current);
  rows.push(row);month++;if(month>12){year++;month=1;}
 }
 return rows.reverse();
}
