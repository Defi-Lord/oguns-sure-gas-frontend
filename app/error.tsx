'use client';
import { useEffect } from 'react';
import { reportBrowserError } from '@/lib/monitoring/browser-monitor';
export default function AppError({error,reset}:{error:Error&{digest?:string};reset:()=>void}){
  useEffect(()=>reportBrowserError('REACT_ERROR',error),[error]);
  return <section role="alert" style={{maxWidth:520,margin:'64px auto',padding:28,borderRadius:24,background:'#fffef9',border:'1px solid #dce5d3',color:'#123f2e'}}><h1 style={{fontSize:28,fontWeight:700}}>Let’s get you back.</h1><p style={{margin:'16px 0'}}>This page ran into a problem. You can try loading it again. If you were paying, check your order status before making another payment.</p><button onClick={reset} style={{padding:'12px 22px',background:'#075332',color:'white',borderRadius:16}}>Try again</button></section>;
}
