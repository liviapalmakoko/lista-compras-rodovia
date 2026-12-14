import test from 'node:test';
import assert from 'node:assert/strict';
import {archivePurchase,purchaseGroups} from '../site/purchases.js';
test('ending a purchase preserves pending items and all paid facts, without duplicate history',()=>{
 const at=1795700000000,items={pending:{name:'arroz',done:false},bought:{name:'leite',category:'frios',done:true,purchasedAt:at,quantity:'2',brand:'X',actualPaid:12,purchaseMarket:'prezunic'}};
 const history={[`bought_bought_${at}`]:{kind:'bought',at,itemId:'bought',name:'leite',category:'frios',quantity:'2',actualPaid:12}};
 const result=archivePurchase(items,history);
 assert.deepEqual(result.items,{pending:items.pending});assert.equal(Object.keys(result.history).length,1);
 assert.equal(result.history[`bought_bought_${at}`].actualPaid,12);assert.equal(result.history[`bought_bought_${at}`].brand,'X');
 assert.equal(result.updates['items/bought'],null);assert.equal(items.bought.done,true);
 assert.deepEqual(archivePurchase(result.items,result.history).updates,{});
});
test('history groups dates in Sao Paulo, markets separately and respects period',()=>{
 const at=Date.parse('2026-12-14T01:00:00Z'),event={kind:'bought',name:'leite',at,actualPaid:10,purchaseMarket:'prezunic'};
 const groups=purchaseGroups({a:event,b:{...event,actualPaid:null},c:{...event,purchaseMarket:'assai'},old:{...event,at:at-100*86400000}},'30',at+1);
 assert.equal(groups.length,2);assert.equal(groups[0].date,'13/12/2026');assert.equal(groups[0].events.length,2);assert.equal(groups[0].total,10);assert.equal(groups[0].priced,1);
});
