'use client';
import { useEffect } from 'react';
import { reportBrowserError } from '@/lib/monitoring/browser-monitor';
export default function GlobalError({error,reset}:{error:Error&{digest?:string};reset:()=>void}){
  useEffect(()=>reportBrowserError('REACT_ERROR',error),[error]);
  return <html lang="en"><body style={{fontFamily:'sans-serif',background:'#f6f8ef',color:'#123f2e',padding:32}}><main style={{maxWidth:520,margin:'60px auto'}}><h1>Let’s reconnect with MySureGas.</h1><p>The app ran into a problem. Your account and saved orders remain on the server.</p><button onClick={reset} style={{padding:14,borderRadius:12,background:'#075332',color:'white'}}>Try again</button></main></body></html>;
}
