import test from 'node:test';
import assert from 'node:assert/strict';
import {safeMonitoringRoute,safeErrorKind,safeScriptFile,installBrowserMonitoring,reportBrowserError} from '../lib/monitoring/browser-monitor.ts';
test('diagnostics never include query parameters, fragments or customer-specific paths',()=>{assert.equal(safeMonitoringRoute('/shop/orders/customer-id?token=secret#password'),'/shop/orders');assert.equal(safeMonitoringRoute('/admin/private-email'),'/admin');});
test('error categories exclude raw exception messages and arbitrary names',()=>{const e=new TypeError('password and customer address');assert.equal(safeErrorKind(e),'TypeError');assert.equal(safeErrorKind({name:'secret-value'}),'Unknown');});
test('script references retain only first-party static JavaScript filenames',()=>{assert.equal(safeScriptFile('https://mysuregas.com/_next/static/chunks/page-abc.js?token=private','https://mysuregas.com'),'page-abc.js');assert.equal(safeScriptFile('https://outside.example/private.js','https://mysuregas.com'),'');assert.equal(safeScriptFile('https://mysuregas.com/customer/email.js','https://mysuregas.com'),'');});
test('installs both uncaught-error and rejected-promise listeners',()=>{const previous=globalThis.window;const events=[];globalThis.window={addEventListener:(event)=>events.push(event)};try{installBrowserMonitoring();assert.deepEqual(events,['error','unhandledrejection']);}finally{globalThis.window=previous;}});

test('the transmitted report excludes exception messages, credentials and URL parameters',async()=>{
 const oldWindow=globalThis.window,oldFetch=globalThis.fetch,oldEnv=process.env.NODE_ENV,oldApi=process.env.NEXT_PUBLIC_API_URL;
 let payload;
 globalThis.window={location:{pathname:'/shop/checkout/customer-private-id',origin:'https://mysuregas.com'}};
 globalThis.fetch=async(url,options)=>{payload={url,options};return {ok:true}};
 process.env.NODE_ENV='production';process.env.NEXT_PUBLIC_API_URL='https://api.example.invalid/api/v1';
 try{reportBrowserError('JS_ERROR',new TypeError('password=private-token address=private-home'),{file:'https://mysuregas.com/_next/static/chunks/main.js?token=private-token',line:7,column:2});await Promise.resolve();assert.equal(payload.options.credentials,'omit');const body=JSON.parse(payload.options.body);assert.equal(body.kind,'TypeError');assert.equal(body.route,'/shop/checkout');assert.equal(body.file,'main.js');assert(!JSON.stringify(payload).includes('private-token'));assert(!JSON.stringify(payload).includes('private-home'));assert(!JSON.stringify(payload).includes('customer-private-id'));}
 finally{globalThis.window=oldWindow;globalThis.fetch=oldFetch;if(oldEnv===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=oldEnv;if(oldApi===undefined)delete process.env.NEXT_PUBLIC_API_URL;else process.env.NEXT_PUBLIC_API_URL=oldApi;}
});
