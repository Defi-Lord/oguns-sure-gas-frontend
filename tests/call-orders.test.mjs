import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {callOrderNotificationHref} from '../components/call-orders/call-order-links.ts';
const id='5da39c0b-efaa-404c-a173-353ccc362a1f';
test('telephone notifications target the same request in each portal',()=>{for(const [portal,path]of [['customer','/shop/call-to-order'],['staff','/staff/call-orders'],['admin','/admin/call-orders']])assert.equal(callOrderNotificationHref({event:'CALL_ORDER_READY',callOrderId:id},portal),`${path}?request=${id}`);});
test('notification content cannot inject arbitrary routes or malformed IDs',()=>{for(const data of [null,[],{event:'OTHER',callOrderId:id},{event:'CALL_ORDER_READY',callOrderId:'../../admin'},{event:'CALL_ORDER_READY',callOrderId:`${id}&redirect=https://evil.example`}])assert.equal(callOrderNotificationHref(data,'customer'),null);});
test('service worker accepts exact call links and rejects external or injected destinations',()=>{const script=fs.readFileSync(new URL('../public/sw.js',import.meta.url),'utf8');const context=vm.createContext({self:{addEventListener(){}},URL});vm.runInContext(script,context);for(const path of ['/shop/call-to-order','/staff/call-orders','/admin/call-orders'])assert.equal(vm.runInContext(`validPushPath(${JSON.stringify(path+'?request='+id)})`,context),true);for(const path of ['https://evil.example','//evil.example','/admin/settings',`/shop/call-to-order?request=${id}&extra=1`])assert.equal(vm.runInContext(`validPushPath(${JSON.stringify(path)})`,context),false);});
