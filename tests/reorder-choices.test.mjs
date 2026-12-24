import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildReorderPlan} from '../components/customer/customer-reorder-plan.ts';
const product={id:'p',name:'Cylinder',branchId:'b',isActive:true,pricePerUnit:17000,type:'CYLINDER',unit:'item',colours:['Blue'],availability:'IN_STOCK',availableQuantity:10,colourQuantities:[{colour:'Blue',quantity:10}]};
const item={id:'i',productId:'p',quantity:1,unitPrice:17000,colour:'Blue',product:{name:'Cylinder',type:'CYLINDER',unit:'item'}};
test('reorder preserves an available colour',()=>assert.equal(buildReorderPlan([item],[product],'b')[0].line.colour,'Blue'));
test('reorder asks the customer to select a replacement for a removed colour',()=>assert.equal(buildReorderPlan([{...item,colour:'Red'}],[product],'b')[0].line,null));
test('old gas orders below the current three-kilogram minimum need a new quantity',()=>assert.equal(buildReorderPlan([{...item,colour:null,product:{name:'Gas',type:'GAS',unit:'kg'}}],[{...product,type:'GAS',unit:'kg',colours:[]}],'b')[0].line,null));
