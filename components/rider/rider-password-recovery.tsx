'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Bike, CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api/client';
import { useAuthStore } from '@/stores/auth-store';
import { RiderBrand } from './rider-brand';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import s from './rider.module.css';

export function RiderPasswordRecovery({mode}:{mode:'forgot'|'reset'}) {
  const [token,setToken]=useState(''),[loaded,setLoaded]=useState(mode==='forgot');
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
  const [complete,setComplete]=useState(false),[cooldown,setCooldown]=useState(false),[visible,setVisible]=useState(false);
  const lock=useRef(false);
  useEffect(()=>{
    if(mode!=='reset')return;
    const timer=window.setTimeout(()=>{
      const value=new URLSearchParams(window.location.hash.slice(1)).get('token')??'';
      if(value){
        setToken(value);
        window.history.replaceState(null,'',window.location.pathname);
        try { sessionStorage.removeItem('mysuregas-rider-reset-success'); } catch {}
      }else{
        let finished=0;
        try { finished=Number(sessionStorage.getItem('mysuregas-rider-reset-success')); } catch {}
        if(finished>0&&Date.now()-finished<300_000){
          setComplete(true);
          setMessage('Your rider password has changed. Sign in with your new password once your account is approved.');
        }
      }
      setLoaded(true);
    },0);
    return()=>window.clearTimeout(timer);
  },[mode]);
  useEffect(()=>{
    if(!cooldown)return;
    const timer=window.setTimeout(()=>setCooldown(false),120_000);
    return()=>window.clearTimeout(timer);
  },[cooldown]);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(lock.current||cooldown)return;
    const form=event.currentTarget, data=new FormData(form);
    const password=String(data.get('password')??''),confirmPassword=String(data.get('confirmPassword')??'');
    setError('');setMessage('');
    if(mode==='reset'&&(password.length<8||new TextEncoder().encode(password).length>72||password!==confirmPassword)){
      setError('Use matching passwords with at least 8 characters and no more than 72 UTF-8 bytes.');return;
    }
    if(mode==='reset'&&!/^[A-Za-z0-9_-]{43}$/.test(token)){
      setError('This reset link is invalid or expired. Request a new link below.');return;
    }
    lock.current=true;setBusy(true);
    try {
      const payload=mode==='forgot'?{email:String(data.get('email')??'').trim().toLowerCase()}:{token,password,confirmPassword};
      const result=await api.post<{message:string}>(`/auth/rider/${mode==='forgot'?'forgot-password':'reset-password'}`,payload);
      setMessage(result.data.message);
      if(mode==='forgot')setCooldown(true);
      else {
        form.reset();setToken('');setComplete(true);setVisible(false);
        try { sessionStorage.setItem('mysuregas-rider-reset-success',String(Date.now())); } catch {}
        if(useAuthStore.getState().user?.role==='RIDER')useAuthStore.getState().clearAuth();
      }
    }catch(cause){setError(getApiErrorMessage(cause));}
    finally{lock.current=false;setBusy(false);}
  }
  const validToken=/^[A-Za-z0-9_-]{43}$/.test(token);
  return <main className={s.login}>
    <section className={s.loginStory}><RiderBrand/><div><span className={s.eyebrow}>BACK TO GOOD ENERGY</span><h1>Your journeys.<br/><em>Your account.</em></h1><p>Recover access with a secure link sent to your rider email address.</p></div><div className={s.bikeArt} aria-hidden="true"><Bike size={160} strokeWidth={1.1}/><span/><span/></div><p>MySureGas · Rider portal</p></section>
    <section className={s.loginPanel}><div className={s.loginForm}>
      <span className={s.formIcon}>{complete?<CheckCircle2 size={27}/>:<ShieldCheck size={27}/>}</span>
      <h2>{complete?'Password updated.':mode==='forgot'?'Forgot your password?':'Choose a new password.'}</h2>
      <p>{mode==='forgot'?'Enter the email you used to accept your rider invitation. We’ll send a secure password reset link.':'Your reset link can be used once and expires after 30 minutes. Administrator approval is still required for pending accounts.'}</p>
      {error&&<p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {message&&<p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
      {complete?<Link href="/rider/login" className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white">Sign in with your new password</Link>:!loaded?<p role="status">Checking your secure link…</p>:mode==='reset'&&!validToken?<p role="alert">This link is missing its secure token or is invalid. Request a fresh reset link below.</p>:<form onSubmit={e=>void submit(e)} className="mt-6 space-y-5">
        {mode==='forgot'?<div className="space-y-2"><Label htmlFor="rider-reset-email">Rider email address</Label><Input id="rider-reset-email" name="email" required type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={254} disabled={busy} placeholder="you@example.com"/></div>:<>
          <div className="space-y-2"><Label htmlFor="rider-new-password">New password</Label><Input id="rider-new-password" name="password" required type={visible?'text':'password'} autoComplete="new-password" minLength={8} maxLength={72} disabled={busy}/></div>
          <div className="space-y-2"><Label htmlFor="rider-confirm-password">Confirm new password</Label><Input id="rider-confirm-password" name="confirmPassword" required type={visible?'text':'password'} autoComplete="new-password" minLength={8} maxLength={72} disabled={busy}/></div>
          <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={visible} onChange={e=>setVisible(e.target.checked)} disabled={busy}/>Show passwords</label>
        </>}
        <Button className="w-full bg-emerald-700 text-white hover:bg-emerald-800" disabled={busy||cooldown} type="submit">{busy&&<Loader2 size={17} className="animate-spin"/>}{busy?'Please wait…':cooldown?'Reset link requested':mode==='forgot'?'Send reset link':'Save new password'}</Button>
      </form>}
      {mode==='forgot'&&<p className="mt-4 text-xs text-slate-500">Check your inbox and Spam folder. Wait two minutes before requesting another link. Accept your invitation first if you haven’t set up the account yet.</p>}
      {mode==='reset'&&!complete&&<Link className="mt-5 block text-sm font-semibold text-emerald-800 underline" href="/rider/forgot-password">Request a new reset link</Link>}
      <Link className="mt-5 block text-sm font-semibold text-emerald-800 underline" href="/rider/login">Back to rider sign-in</Link>
    </div><p className={s.loginFooter}><ShieldCheck size={14}/> Keep your password and reset link private.</p></section>
  </main>;
}
