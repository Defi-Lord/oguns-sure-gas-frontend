'use client';
import {homepageProducts} from '@/lib/catalogue/homepage-products';
import {availableProductQuantity} from '@/lib/catalogue/availability';
import gasStyle from './customer-gas-feature.module.css';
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
 function chooseCategory(value:string){
  setCategory(value==='GAS'?'ALL':value);
  if(value==='GAS'){
   const feature=document.getElementById('cooking-gas-refill');
   if(feature){feature.focus({preventScroll:true});feature.scrollIntoView({block:'center',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
  }
 }
 return <div className={h.home}>{bag.hydrated&&bag.items.length>0&&<Link href="/shop/cart" className={s.seeBagShortcut}><ShoppingBag size={20}/><span>See my bag <small>{bag.items.length} product{bag.items.length===1?'':'s'}</small></span><strong>{money(bag.items.reduce((sum,item)=>sum+item.price*item.quantity,0))} →</strong></Link>}<CustomerShopHero branch={branch} loading={loading} onCategory={chooseCategory}/>
 {branch&&<FeaturedCookingGas key={branch.id} branch={branch}/>}
 <CallToOrderButton floating/>
 <CustomerCampaignAnnouncement/>
 <div id="guide" className={h.guide} aria-label="How ordering works"><span><Flame size={16}/> Choose your refill</span><i>→</i><span><Package size={16}/> Add your cylinder photo</span><i>→</i><span><MapPin size={16}/> Follow your delivery</span></div>
 {!branch&&!loading&&<CustomerBranchSettings initial/>}
 <section id="catalogue" className={s.catalogue}><header><div><span className={s.eyebrow}>THE EVERYDAY COLLECTION</span><h2>What do you need today?</h2></div>{branch&&<Link href="/shop/profile#my-branch" className={s.changeBranch}>My branch settings ↗</Link>}</header>{branch?<BranchCatalogue key={branch.id} branch={branch} type={category} onTypeChange={chooseCategory}/>:<div className={s.empty}><MapPin size={32}/><h3>{loading?'Getting your branch ready…':error?'Your branch couldn’t load.':'A little closer to home.'}</h3><p>{loading?'Your saved branch will appear here.':error?'Use Retry in the branch card above.':'Select a branch once to see its products and local prices.'}</p></div>}</section></div>;
}
function useBranchProducts(branch:PublicBranch){
 return useQuery({queryKey:['customer','public-products',branch.id],queryFn:async({signal})=>(await api.get<ProductListResponse>('/products',{params:{branchId:branch.id},signal})).data.data.products.filter(p=>p.isActive&&p.branchId===branch.id),retry:false,refetchInterval:30000});
}
function FeaturedCookingGas({branch}:{branch:PublicBranch}){
 const query=useBranchProducts(branch);
 const [selected,setSelected]=useState(false);
 const product=homepageProducts(query.data??[]).cookingGas;
 if(query.isPending)return <section id="cooking-gas-refill" tabIndex={-1} className={gasStyle.card} aria-label="Cooking gas" aria-busy="true"><p className={gasStyle.status} role="status">Loading cooking gas at your branch…</p></section>;
 if(query.isError)return <section id="cooking-gas-refill" tabIndex={-1} className={gasStyle.card} aria-label="Cooking gas"><p className={gasStyle.status} role="alert">Cooking gas could not load. <button type="button" onClick={()=>void query.refetch()}>Try again</button></p></section>;
 if(!product)return null;
 const available=availableProductQuantity(product)>=3;
 return <><section id="cooking-gas-refill" tabIndex={-1} className={gasStyle.card} aria-label="Featured cooking gas">
  <div className={gasStyle.visual}><ProductVisual key={product.id} product={product}/></div>
  <div className={gasStyle.copy}><span className={gasStyle.eyebrow}>YOUR EVERYDAY REFILL</span><h2>{product.name}</h2><p className={gasStyle.price}><strong>{money(product.pricePerUnit)}</strong><span>/ kg</span></p><small className={gasStyle.minimum}>{available?'Minimum 3 kg':'Currently unavailable at this branch'}</small></div>
  <button type="button" className={gasStyle.action} onClick={()=>setSelected(true)} aria-label={available?'Order cooking gas':'View cooking gas availability'}>{available?'Order gas':'View gas'}<ArrowUpRight size={16} aria-hidden="true"/></button>
 </section>{selected&&<CustomerProductSheet key={product.id} product={product} branch={branch} visual={<ProductVisual key={product.id} product={product}/>} onClose={()=>setSelected(false)}/>}</>;
}
function ProductVisual({product}:{product:Product}){const image=product.images?.find(i=>i.isPrimary)??product.images?.[0];const [failed,setFailed]=useState(false);const Icon=product.type==='GAS'?Flame:product.type==='ENGINE_OIL'||product.type==='BRAKE_OIL'?Droplets:Package;return <div className={`${s.productVisual} ${m.visual}`}>{image&&!failed?<Image src={image.url} alt={image.altText??product.name} width={480} height={480} unoptimized data-cutout={image.backgroundRemoved?'true':undefined} className={media.image} onError={()=>setFailed(true)}/>:['GAS','CYLINDER','ENGINE_OIL','BRAKE_OIL'].includes(product.type)?<div className={m.illustration} data-type={product.type} aria-hidden="true"/>:<Icon size={83} strokeWidth={1.1} aria-hidden="true"/>}<span>{product.type==='GAS'?'COOKING GAS':product.type==='CYLINDER'?'CYLINDERS':'EVERYDAY ESSENTIALS'}</span></div>;}
function BranchCatalogue({branch,type,onTypeChange:setType}:{branch:PublicBranch;type:string;onTypeChange:(type:string)=>void}){
 const [search,setSearch]=useState(''),[sort,setSort]=useState('name'),[selected,setSelected]=useState<Product|null>(null);
 const query=useBranchProducts(branch);
 const otherProducts=homepageProducts(query.data??[]).otherProducts;
 const products=gasFirst(otherProducts.filter(p=>(type==='ALL'||p.type===type)&&`${p.name} ${p.description??''} ${p.category?.name??''}`.toLowerCase().includes(search.trim().toLowerCase())),sort);

 function open(product:Product){setSelected(product);}
 return <>{!query.isError&&query.isSuccess&&<div className={m.featured}><CustomerProductShowcase products={gasFirst(otherProducts)} onView={open}/></div>}<div className={`${s.filters} ${m.filters}`}><label className={s.search}><Search size={19}/><input aria-label="Search products" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search for gas, cylinders or oils…"/></label><select aria-label="Sort products" value={sort} onChange={e=>setSort(e.target.value)}><option value="name">Name: A–Z</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></div><div className={`${s.chips} ${m.categories}`} aria-label="Product categories">{[{id:'ALL',name:'All products',icon:Sparkles},{id:'GAS',name:'Cooking gas',icon:Flame},{id:'CYLINDER',name:'Cylinders',icon:Package},{id:'ENGINE_OIL',name:'Engine oil',icon:Droplets},{id:'BRAKE_OIL',name:'Brake oil',icon:Droplets},{id:'OTHER',name:'Other products',icon:Store}].map(({id,name,icon:Icon})=><button key={id} aria-pressed={type===id} onClick={()=>setType(id)}><Icon size={16}/>{name}</button>)}</div>
 {query.isPending?<div className={s.skeletonGrid} aria-label="Loading products" role="status">{[1,2,3].map(i=><div key={i}/>)}<span className="sr-only">Loading products…</span></div>:query.isError?<div className={s.empty} role="alert"><h3>Products couldn’t load.</h3><p>{getApiErrorMessage(query.error)}</p><button className={s.button} onClick={()=>void query.refetch()}>Retry products</button></div>:products.length===0?<div className={s.empty}><Package size={38}/><h3>{otherProducts.length?'No matching products.':'No other products at this branch yet.'}</h3><p>{otherProducts.length?'Try a different search or choose “All products”.':'Other products will appear here when your branch lists them.'}</p>{otherProducts.length>0&&<button className={s.button} onClick={()=>{setType('ALL');setSearch('');}}>Show all products</button>}</div>:<><p className={s.resultCount}>{products.length} product{products.length===1?'':'s'} · {branch.name}</p><div className={`${s.products} ${m.grid}`}>{products.map((product,index)=><button key={product.id} className={`${s.product} ${m.card}`} style={{animationDelay:`${Math.min(index,8)*70}ms`}} onClick={()=>open(product)} aria-label={`View ${product.name}`}><ProductVisual product={product}/><div className={`${s.productCopy} ${m.cardCopy}`}><small>{product.availability==='IN_STOCK'?(product.category?.name??'MySureGas products'):'Currently unavailable'}</small><h3>{product.name}</h3><div><span><strong>{money(product.pricePerUnit)}</strong><small>per {product.unit}</small></span><span className={`${s.productArrow} ${m.view}`}>View product <ArrowUpRight size={16}/></span></div></div></button>)}</div></>}
 {selected&&<CustomerProductSheet key={selected.id} product={query.data?.find(p=>p.id===selected.id)??selected} branch={branch} visual={<ProductVisual key={selected.id} product={selected}/>} onClose={()=>setSelected(null)}/>}</>;
}
