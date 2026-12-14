import test from 'node:test';
import assert from 'node:assert/strict';
import {purchaseStats} from '../site/stats.js';
import {DAY} from '../site/history.js';
const now=Date.UTC(2026,10,25,12);
const event=(name,days,itemId,kind='bought')=>({name,at:now-days*DAY,itemId,kind,category:'alimentos'});
test('filtra período e conta produtos, dias e repetições sem duplicar marcação',()=>{
 const h={a:event('arroz',1,'1'),b:event('arroz',1,'1'),c:event('arroz',3,'2'),d:event('feijão',2,'3'),e:event('macarrão',60,'4'),f:event('sal',1,'5','added')};
 const stats=purchaseStats(h,'30',now);assert.equal(stats.total,3);assert.equal(stats.unique,2);assert.equal(stats.days,3);assert.equal(stats.products[0].count,2);assert.equal(stats.categories[0].count,3);
 assert.equal(purchaseStats(h,'all',now).total,4);
});
test('histórico vazio retorna zero sem estimar gastos',()=>assert.equal(purchaseStats({},'30',now).total,0));
test('soma só preços efetivamente pagos e informa cobertura',()=>{
 const stats=purchaseStats({a:{...event('arroz',1,'1'),actualPaid:20},b:event('feijão',1,'2')},'30',now);
 assert.equal(stats.spent,20);assert.equal(stats.priced,1);assert.equal(stats.total,2);
});

test('resumo mensal respeita São Paulo, ignora duplicados/futuros e sinaliza meses sem registros',async()=>{
 const {monthlySpending}=await import('../site/stats.js');
 const bought=(at,id,actualPaid)=>({kind:'bought',at:Date.parse(at),itemId:id,name:'arroz',actualPaid});
 const history={a:bought('2026-11-01T01:00:00Z','a',100),dup:bought('2026-11-01T01:00:00Z','a',100),b:bought('2026-12-02T12:00:00Z','b',150),c:bought('2026-12-03T12:00:00Z','c',undefined),future:bought('2027-01-01T12:00:00Z','f',1000)};
 const rows=monthlySpending(history,Date.parse('2026-12-14T12:00:00Z'));
 assert.deepEqual(rows.map(r=>r.key),['2026-12','2026-11','2026-10']);
 assert.equal(rows[2].total,100);assert.equal(rows[2].count,1);assert.equal(rows[1].count,0);
 assert.equal(rows[0].total,150);assert.equal(rows[0].partial,true);assert.equal(rows[0].delta,null);
 assert.deepEqual(monthlySpending({}),[]);
});
test('compara meses consecutivos com valores registrados e informa mês atual parcial',async()=>{
 const {monthlySpending}=await import('../site/stats.js');
 const h={a:{kind:'bought',at:Date.parse('2026-11-20T12:00:00Z'),itemId:'a',name:'arroz',actualPaid:100},b:{kind:'bought',at:Date.parse('2026-12-02T12:00:00Z'),itemId:'b',name:'arroz',actualPaid:125}};
 const [dec]=monthlySpending(h,Date.parse('2026-12-14T12:00:00Z'));assert.equal(dec.delta,25);assert.equal(dec.percent,25);assert.equal(dec.current,true);assert.equal(dec.comparisonPartial,true);
});
