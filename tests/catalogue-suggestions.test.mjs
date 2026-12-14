import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalogueSuggestion} from '../lib/catalogue/suggestions.ts';
test('cylinder sizes share the same SKU family',()=>{assert.equal(catalogueSuggestion('3kg New Cylinder','CYLINDER').sku,'NC3');assert.equal(catalogueSuggestion('5kg New Cylinder','CYLINDER').sku,'NC5');assert.equal(catalogueSuggestion('12.5kg New Cylinder','CYLINDER').sku,'NC125');});
test('existing sibling SKUs guide new sizes',()=>assert.equal(catalogueSuggestion('5KG Cylinder','CYLINDER',[{name:'3kg Cylinder',sku:'CYL-3'}]).sku,'CYL-5'));
test('size position does not change the product family',()=>assert.equal(catalogueSuggestion('Cylinder 5kg','CYLINDER').sku,catalogueSuggestion('5kg Cylinder','CYLINDER').sku));
test('cylinder names suggest a category before type selection',()=>assert.equal(catalogueSuggestion('3kg Cylinder','GAS').category,'Gas cylinders'));
test('unrelated existing SKUs get a distinct suggestion',()=>assert.equal(catalogueSuggestion('New Cylinder 3kg','CYLINDER',[{name:'Other product',sku:'NC3'}]).sku,'NC3-2'));
