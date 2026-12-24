'use client';
import {gasFirst} from '@/lib/catalogue/product-priority';
import {CallToOrderButton} from '@/components/call-orders/call-orders';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ShoppingBag, ArrowUpRight, Droplets, Flame, MapPin, Package, Search, Sparkles, Store } from 'lucide-react';
import { useCustomerCart } from '@/stores/customer-cart-store';
import { api, getApiErrorMessage } from '@/lib/api/client';
import type { PublicBranch } from '@/types/branch';
import type { Product, ProductListResponse } from '@/types/product';
import s from './customer.module.css';
import media from './customer-product-media.module.css';
import { CustomerProductShowcase } from './customer-motion';
import { CustomerBranchSettings, useShoppingBranch } from './customer-branch';
import { CustomerProductSheet } from './customer-product-sheet';
import { CustomerShopHero } from './customer-shop-hero';
import h from './customer-home.module.css';
import m from './customer-app.module.css';
import { CustomerCampaignAnnouncement } from './customer-campaign-announcement';
const money=(value:number)=>new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN',maximumFractionDigits:2}).format(value);
export function CustomerShop(){
 const {branch, loading, error} = useShoppingBranch();
 const [category,setCategory]=useState('ALL');
 const bag=useCustomerCart();
 return <div className={h.home}>{bag.hydrated&&bag.items.length>0&&<Link href="/shop/cart" className={s.seeBagShortcut}><ShoppingBag size={20}/><span>See my bag <small>{bag.items.length} product{bag.items.length===1?'':'s'}</small></span><strong>{money(bag.items.reduce((sum,item)=>sum+item.price*item.quantity,0))} →</strong></Link>}<CustomerShopHero branch={branch} loading={loading} onCategory={setCategory}/>
 <CallToOrderButton/>
 <CustomerCampaignAnnouncement/>
 <div id="guide" className={h.guide} aria-label="How ordering works"><span><Flame size={16}/> Choose your refill</span><i>→</i><span><Package size={16}/> Add your cylinder photo</span><i>→</i><span><MapPin size={16}/> Follow your delivery</span></div>
 {!branch&&!loading&&<CustomerBranchSettings initial/>}
 <section id="catalogue" className={s.catalogue}><header><div><span className={s.eyebrow}>THE EVERYDAY COLLECTION</span><h2>What do you need today?</h2></div>{branch&&<Link href="/shop/profile#my-branch" className={s.changeBranch}>My branch settings ↗</Link>}</header>{branch?<BranchCatalogue key={branch.id} branch={branch} type={category} onTypeChange={setCategory}/>:<div className={s.empty}><MapPin size={32}/><h3>{loading?'Getting your branch ready…':error?'Your branch couldn’t load.':'A little closer to home.'}</h3><p>{loading?'Your saved branch will appear here.':error?'Use Retry in the branch card above.':'Select a branch once to see its products and local prices.'}</p></div>}</section></div>;
}
function ProductVisual({product}:{product:Product}){const image=product.images?.find(i=>i.isPrimary)??product.images?.[0];const [failed,setFailed]=useState(false);const Icon=product.type==='GAS'?Flame:product.type==='ENGINE_OIL'||product.type==='BRAKE_OIL'?Droplets:Package;return <div className={`${s.productVisual} ${m.visual}`}>{image&&!failed?<Image src={image.url} alt={image.altText??product.name} width={480} height={480} unoptimized data-cutout={image.backgroundRemoved?'true':undefined} className={media.image} onError={()=>setFailed(true)}/>:['GAS','CYLINDER','ENGINE_OIL','BRAKE_OIL'].includes(product.type)?<div className={m.illustration} data-type={product.type} aria-hidden="true"/>:<Icon size={83} strokeWidth={1.1} aria-hidden="true"/>}<span>{product.type==='GAS'?'COOKING GAS':product.type==='CYLINDER'?'CYLINDERS':'EVERYDAY ESSENTIALS'}</span></div>;}
function BranchCatalogue({branch,type,onTypeChange:setType}:{branch:PublicBranch;type:string;onTypeChange:(type:string)=>void}){
 const [search,setSearch]=useState(''),[sort,setSort]=useState('name'),[selected,setSelected]=useState<Product|null>(null);
 const query=useQuery({queryKey:['customer','public-products',branch.id],queryFn:async({signal})=>(await api.get<ProductListResponse>('/products',{params:{branchId:branch.id},signal})).data.data.products.filter(p=>p.isActive&&p.branchId===branch.id),retry:false,refetchInterval:30000});
 const products=gasFirst((query.data??[]).filter(p=>(type==='ALL'||p.type===type)&&`${p.name} ${p.description??''} ${p.category?.name??''}`.toLowerCase().includes(search.trim().toLowerCase())),sort);
 const gas=products.find(p=>p.type==='GAS');

 function open(product:Product){setSelected(product);}
 return <>{!query.isError&&gas&&<button type="button" onClick={()=>open(gas)} className="mb-5 grid w-full gap-3 overflow-hidden rounded-3xl border-2 border-emerald-800 bg-emerald-50 p-5 text-left sm:grid-cols-2" aria-label="Order cooking gas"><div className="self-center"><span className="text-sm font-bold tracking-wide text-emerald-800">COOKING GAS · QUICK REFILL</span><h3 className="my-2 text-3xl font-bold text-emerald-950">Your everyday refill.</h3><p className="text-emerald-950">{gas.name} · Minimum 3 kg</p><strong className="mt-3 block text-xl text-emerald-950">{money(gas.pricePerUnit)} per {gas.unit}</strong><span className="mt-3 inline-block rounded-full bg-emerald-800 px-5 py-3 font-bold text-white">{gas.availability==='IN_STOCK'?'Order cooking gas →':'View cooking gas availability →'}</span></div><ProductVisual product={gas}/></button>}{!query.isError&&query.isSuccess&&<div className={m.featured}><CustomerProductShowcase products={(query.data??[]).filter(p=>p.type!=='GAS')} onView={open}/></div>}<div className={`${s.filters} ${m.filters}`}><label className={s.search}><Search size={19}/><input aria-label="Search products" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search for gas, cylinders or oils…"/></label><select aria-label="Sort products" value={sort} onChange={e=>setSort(e.target.value)}><option value="name">Name: A–Z</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></div><div className={`${s.chips} ${m.categories}`} aria-label="Product categories">{[{id:'ALL',name:'All products',icon:Sparkles},{id:'GAS',name:'Cooking gas',icon:Flame},{id:'CYLINDER',name:'Cylinders',icon:Package},{id:'ENGINE_OIL',name:'Engine oil',icon:Droplets},{id:'BRAKE_OIL',name:'Brake oil',icon:Droplets},{id:'OTHER',name:'Other products',icon:Store}].map(({id,name,icon:Icon})=><button key={id} aria-pressed={type===id} onClick={()=>setType(id)}><Icon size={16}/>{name}</button>)}</div>
 {query.isPending?<div className={s.skeletonGrid} aria-label="Loading products" role="status">{[1,2,3].map(i=><div key={i}/>)}<span className="sr-only">Loading products…</span></div>:query.isError?<div className={s.empty} role="alert"><h3>Products couldn’t load.</h3><p>{getApiErrorMessage(query.error)}</p><button className={s.button} onClick={()=>void query.refetch()}>Retry products</button></div>:products.length===0?<div className={s.empty}><Package size={38}/><h3>{query.data?.length?'No matching products.':'No products at this branch yet.'}</h3><p>{query.data?.length?'Try a different search or choose “All products”.':'This branch has no active products to display.'}</p>{query.data?.length!==0&&<button className={s.button} onClick={()=>{setType('ALL');setSearch('');}}>Show all products</button>}</div>:<><p className={s.resultCount}>{products.length} product{products.length===1?'':'s'} · {branch.name}</p><div className={`${s.products} ${m.grid}`}>{products.filter(p=>p.id!==gas?.id).map((product,index)=><button key={product.id} className={`${s.product} ${m.card}`} style={{animationDelay:`${Math.min(index,8)*70}ms`}} onClick={()=>open(product)} aria-label={`View ${product.name}`}><ProductVisual product={product}/><div className={`${s.productCopy} ${m.cardCopy}`}><small>{product.availability==='IN_STOCK'?(product.category?.name??'MySureGas products'):'Currently unavailable'}</small><h3>{product.name}</h3><div><span><strong>{money(product.pricePerUnit)}</strong><small>per {product.unit}</small></span><span className={`${s.productArrow} ${m.view}`}>View product <ArrowUpRight size={16}/></span></div></div></button>)}</div></>}
 {selected&&<CustomerProductSheet key={selected.id} product={query.data?.find(p=>p.id===selected.id)??selected} branch={branch} visual={<ProductVisual key={selected.id} product={selected}/>} onClose={()=>setSelected(null)}/>}</>;
}
