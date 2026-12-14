'use client';
import Image from 'next/image';
import { useEffect,useState,type ReactNode } from 'react';
import { ChevronLeft,ChevronRight,Pause,Play } from 'lucide-react';
import type { Product } from '@/types/product';
import s from './customer-product-gallery.module.css';
export function CustomerProductGallery({product,fallback}:{product:Product;fallback:ReactNode}) {
 const images=[...(product.images??[])].sort((a,b)=>Number(b.isPrimary)-Number(a.isPrimary)||a.sortOrder-b.sortOrder);
 const [index,setIndex]=useState(0),[paused,setPaused]=useState(false),[broken,setBroken]=useState<string[]>([]);
 useEffect(()=>{if(images.length<2||paused||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;const timer=setInterval(()=>{if(!document.hidden)setIndex(v=>(v+1)%images.length);},4000);return()=>clearInterval(timer);},[images.length,paused]);
 if(!images.length)return fallback;
 const current=images[index%images.length];
 const move=(by:number)=>{setPaused(true);setIndex(v=>(v+by+images.length)%images.length);};
 return <section className={s.gallery} aria-label={`${product.name} photos`} aria-roledescription="carousel" onPointerEnter={()=>setPaused(true)} onFocusCapture={()=>setPaused(true)}>
 <div className={s.stage} onTouchStart={()=>setPaused(true)}>{broken.includes(current.url)?fallback:<Image key={current.id} src={current.url} alt={current.altText||product.name} fill sizes="(max-width: 560px) 100vw, 520px" unoptimized className={s.photo} onError={()=>setBroken(v=>[...v,current.url])}/>}</div>
 {images.length>1&&<><div className={s.controls}><button type="button" aria-label="Previous product photo" onClick={()=>move(-1)}><ChevronLeft size={20}/></button><span>{index%images.length+1} / {images.length}</span><button type="button" aria-label={paused?'Start photo slideshow':'Pause photo slideshow'} onClick={()=>setPaused(v=>!v)}>{paused?<Play size={17}/>:<Pause size={17}/>}</button><button type="button" aria-label="Next product photo" onClick={()=>move(1)}><ChevronRight size={20}/></button></div><div className={s.thumbs}>{images.map((image,i)=><button key={image.id} type="button" aria-label={`Show product photo ${i+1}`} aria-pressed={index%images.length===i} onClick={()=>{setPaused(true);setIndex(i);}}><Image src={image.url} alt="" width={54} height={54} unoptimized/></button>)}</div></>}
 </section>;
}
