// Preserve immutable purchase facts before removing completed items from the active list.
export function archivePurchase(items,history,now=Date.now()){
 const nextItems={...items},nextHistory={...history},updates={};
 for(const [id,item] of Object.entries(items)){
  if(!item.done)continue;
  const at=item.purchasedAt||now,eventId=`bought_${id}_${at}`;
  const event={...history[eventId],name:item.name,category:item.category,quantity:item.quantity||'',brand:item.brand||'',size:item.size||'',duration:item.duration||'',kind:'bought',at,itemId:id};
  for(const field of ['actualPaid','purchaseMarket','purchaseOther'])if(item[field]!=null)event[field]=item[field];
  nextHistory[eventId]=event;updates[`history/${eventId}`]=event;
  delete nextItems[id];updates[`items/${id}`]=null;
 }
 return {items:nextItems,history:nextHistory,updates};
}
export function purchaseGroups(history,period='30',now=Date.now()){
 const from=period==='all'?0:now-Number(period)*86400000,groups=new Map();
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});
 const date=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short'});
 for(const event of Object.values(history).sort((a,b)=>b.at-a.at)){
  if(event.kind!=='bought'||!Number.isFinite(event.at)||event.at<from||event.at>now)continue;
  const key=[day.format(event.at),event.purchaseMarket||'',event.purchaseOther||''].join('|');
  if(!groups.has(key))groups.set(key,{date:date.format(event.at),market:event.purchaseMarket,other:event.purchaseOther,events:[],total:0,priced:0});
  const group=groups.get(key);group.events.push(event);
  if(Number.isFinite(event.actualPaid)&&event.actualPaid>0){group.total+=event.actualPaid;group.priced++;}
 }
 return [...groups.values()];
}
