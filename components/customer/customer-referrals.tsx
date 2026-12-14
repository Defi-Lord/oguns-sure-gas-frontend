'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Gift,Copy,Check } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { api,getApiErrorMessage } from '@/lib/api/client';
import { formatMoney } from './customer-cart';
import s from './customer.module.css';
export interface RewardsSummary{code:string;balance:number;limit:number|null;used:number;config:{enabled:boolean;rewardAmount:number;welcomeAmount:number;freeFirstDelivery:boolean};referrals:{id:string;name:string;status:string;amount:number;createdAt:string}[];grants:{source:string;amount:number;kind:string;status:string;createdAt:string}[];}
export function CustomerReferrals(){
 const auth=useAuthStore(),[copied,setCopied]=useState(false),[copyError,setCopyError]=useState('');
 const active=auth.hasHydrated&&auth.user?.role==='CUSTOMER'&&auth.user.status==='ACTIVE';
 const query=useQuery({queryKey:['customer-rewards',auth.user?.id,auth.sessionVersion],enabled:active,retry:false,refetchInterval:15000,queryFn:async()=> (await api.get<{data:RewardsSummary}>('/customer-rewards/me')).data.data});
 if(!auth.hasHydrated)return <p role="status">Preparing your rewards…</p>;
 if(!active)return <section className={s.empty}><Gift/><h1>Shopping rewards</h1><p>Sign in to see your referral code and shopping credit.</p><Link href="/shop/login?next=rewards" className={s.primary}>Sign in</Link></section>;
 if(query.isPending)return <p role="status">Loading rewards…</p>;
 if(query.isError)return <section className={s.error}><p>{getApiErrorMessage(query.error)}</p><button onClick={()=>void query.refetch()}>Retry rewards</button></section>;
 const data=query.data;
 async function copy(){try{await navigator.clipboard.writeText(`${window.location.origin}/shop/register?ref=${data.code}`);setCopied(true);setCopyError('');}catch{setCopyError('Copy your referral code below and share it with your friend.');}}
 return <section className="mx-auto max-w-3xl space-y-6 py-6"><div className="rounded-3xl border border-emerald-200 bg-white p-6"><Gift className="mb-4 text-emerald-700"/><h1 className="text-3xl font-bold">Good energy, shared.</h1><p className="mt-3 text-slate-600">Earn {formatMoney(data.config.rewardAmount)} when a friend joins with your code and completes their first paid order. New customers also earn {formatMoney(data.config.welcomeAmount)} after their first paid, delivered order.</p><p className="my-5 text-sm text-slate-500">Shopping credit pays for products. It cannot be withdrawn as cash. Cancelled and refunded purchases do not qualify.</p><p className="text-sm font-semibold">Usable credit</p><strong className="mt-2 block text-4xl text-emerald-800">{formatMoney(data.balance)}</strong><Link href="/shop" className={`${s.primary} mt-5`}>Shop with your rewards</Link></div>
 <div className="rounded-3xl border bg-white p-6"><h2 className="text-xl font-bold">Invite your people</h2><p className="my-3">{data.used} referrals used · {data.limit===null?'Unlimited referrals':`${data.limit} maximum`}</p><p className="my-4 break-all rounded-xl bg-emerald-50 p-4 font-mono text-xl font-bold">{data.code}</p><button className={s.button} onClick={()=>void copy()}>{copied?<Check size={18}/>:<Copy size={18}/>} {copied?'Referral link copied':'Copy referral link'}</button>{copyError&&<p role="alert">{copyError}</p>}{!data.config.enabled&&<p className={s.error}>The referral programme is currently paused.</p>}{data.config.freeFirstDelivery&&<p className="mt-4 text-sm text-slate-600">Eligible first orders include free delivery. Repeat claims from the same network and home address are excluded. Eligibility is checked at checkout.</p>}</div>
 <div className="rounded-3xl border bg-white p-6"><h2 className="text-xl font-bold">Your referrals</h2>{!data.referrals.length?<p className="mt-3 text-slate-500">Share your code to get started.</p>:<ul>{data.referrals.map(r=><li key={r.id} className="flex justify-between gap-4 border-b py-4"><span>{r.name}<small className="block text-slate-500">{r.status==='QUALIFIED'?'First order completed':'Awaiting first completed order'}</small></span><strong>{formatMoney(r.amount)}</strong></li>)}</ul>}</div>
 <div className="rounded-3xl border bg-white p-6"><h2 className="text-xl font-bold">Reward history</h2>{!data.grants.length?<p className="mt-3 text-slate-500">Your rewards appear here after qualifying orders are delivered.</p>:data.grants.map(g=><p key={g.source} className="flex justify-between gap-4 border-b py-3"><span>{g.kind==='WELCOME'?'First-order reward':'Referral reward'} · {g.status.toLowerCase()}</span><strong>{formatMoney(g.amount)}</strong></p>)}</div></section>;
}
