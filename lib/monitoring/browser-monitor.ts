type ReportCode='JS_ERROR'|'UNHANDLED_REJECTION'|'REACT_ERROR'|'API_5XX'|'API_NETWORK'|'RESOURCE_ERROR';
const errorNames=new Set(['Error','TypeError','ReferenceError','SyntaxError','RangeError','ChunkLoadError']);
export function safeMonitoringRoute(value:string){const path=value.split(/[?#]/)[0]??'';const m=/^\/(shop|admin|staff|rider)(?:\/([a-z-]+))?(?:\/|$)/.exec(path);if(!m)return '/other';const pages=new Set(['checkout','cart','orders','products','profile','login','register','reset-password','accept-invite','dashboard','deliveries','inventory','monitoring','notifications','call-orders','call-to-order','rewards','finance','branches','staff','riders']);return '/'+m[1]+(m[2]&&pages.has(m[2])?'/'+m[2]:'');}
export function safeErrorKind(error:unknown){if(error&&typeof error==='object'&&'name'in error&&typeof error.name==='string'&&errorNames.has(error.name))return error.name;return 'Unknown';}
export function safeScriptFile(value:string,origin:string){try{const u=new URL(value,origin);if(u.origin!==origin||!u.pathname.startsWith('/_next/static/'))return '';const file=u.pathname.split('/').pop()??'';return /^[a-zA-Z0-9_-]{1,90}\.js$/.test(file)?file:'';}catch{return '';}}
let sent=0,windowStart=0;const fingerprints=new Map<string,number>();
export function reportBrowserError(code:ReportCode,error?:unknown,location?:{file?:string;line?:number;column?:number}){
  if(typeof window==='undefined'||process.env.NODE_ENV!=='production')return;
  const base=process.env.NEXT_PUBLIC_API_URL;if(!base)return;
  const now=Date.now();if(now-windowStart>60000){sent=0;windowStart=now;fingerprints.clear();}if(sent>=6)return;
  const route=safeMonitoringRoute(window.location.pathname),kind=safeErrorKind(error);
  const file=safeScriptFile(location?.file??'',window.location.origin);
  const n=(v:number|undefined)=>Number.isInteger(v)&&v!>=0&&v!<=1000000?v!:0;
  const release=process.env.NEXT_PUBLIC_MONITORING_RELEASE??'unknown';
  const payload={code,route,kind,file,line:n(location?.line),column:n(location?.column),release:/^[a-f0-9]{7,40}$/.test(release)?release:'unknown'};
  const fingerprint=JSON.stringify(payload);if(fingerprints.has(fingerprint))return;fingerprints.set(fingerprint,now);sent++;
  // Dedicated fetch avoids intercepting its own failures. No credentials or raw error text.
  try{void fetch(base.replace(/\/$/,'')+'/monitoring/browser',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'omit',keepalive:true,signal:AbortSignal.timeout(5000)}).catch(()=>{});}catch{}
}
export function installBrowserMonitoring(){
  if(typeof window==='undefined')return;
  window.addEventListener('error',event=>{if(event instanceof ErrorEvent)reportBrowserError('JS_ERROR',event.error,{file:event.filename,line:event.lineno,column:event.colno});});
  window.addEventListener('unhandledrejection',event=>reportBrowserError('UNHANDLED_REJECTION',event.reason));
}
