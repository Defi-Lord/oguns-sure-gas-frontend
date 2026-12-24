import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gasFirst} from '../lib/catalogue/product-priority.ts';
const products=[{name:'A cylinder',type:'CYLINDER',pricePerUnit:25000},{name:'Oil',type:'ENGINE_OIL',pricePerUnit:500},{name:'Cooking gas',type:'GAS',pricePerUnit:1200}];
for(const sort of ['name','low','high'])test(`cooking gas stays first when sorting ${sort}`,()=>{const result=gasFirst(products,sort);assert.equal(result[0].type,'GAS');assert.equal(products[0].type,'CYLINDER');});
test('sorting respects already filtered non-gas categories',()=>assert.deepEqual(gasFirst(products.filter(p=>p.type==='ENGINE_OIL')).map(p=>p.name),['Oil']));
