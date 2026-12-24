import {test} from 'node:test';
import assert from 'node:assert/strict';
import {availableProductQuantity} from '../lib/catalogue/availability.ts';
const p={availability:'IN_STOCK',availableQuantity:5,colours:['Blue','Red'],colourQuantities:[{colour:'Blue',quantity:1},{colour:'Red',quantity:4}]};
test('a colour cannot borrow stock from another colour',()=>{assert.equal(availableProductQuantity(p,'Blue'),1);assert.equal(availableProductQuantity(p,'Red'),4);});
test('unknown, unconfigured and zero-stock products cannot be added',()=>{assert.equal(availableProductQuantity({}),0);for(const availability of ['UNAVAILABLE','OUT_OF_STOCK','COLOUR_STOCK_REQUIRED'])assert.equal(availableProductQuantity({...p,availability},'Blue'),0);});
test('a colour choice is required before adding a coloured product',()=>{assert.equal(availableProductQuantity(p),0);assert.equal(availableProductQuantity(p,'Green'),0);});
test('availability never exceeds the aggregate stock count',()=>assert.equal(availableProductQuantity({...p,availableQuantity:2},'Red'),2));
test('ordinary non-coloured stock retains quantity support',()=>assert.equal(availableProductQuantity({...p,colours:[]}),5));
