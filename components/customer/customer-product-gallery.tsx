'use client';
import Image from 'next/image';
import { useEffect,useRef,useState,type ReactNode } from 'react';
import type { Product } from '@/types/product';
import media from './customer-product-media.module.css';
import s from './customer-product-gallery.module.css';
export function CustomerProductGallery({product,fallback}:{product:Product;fallback:ReactNode}) {
 const images=[...(product.images??[])].sort((a,b)=>Number(b.isPrimary)-Number(a.isPrimary)||a.sortOrder-b.sortOrder);
 const [index,setIndex]=useState(0),[browsing,setBrowsing]=useState(false),[broken,setBroken]=useState<string[]>([]);
 const gesture=useRef<{x:number;y:number}|null>(null);
 useEffect(()=>{
  if(images.length<2||browsing)return;
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer:ReturnType<typeof setInterval>|undefined;
  const sync=()=>{clearInterval(timer);if(!preference.matches)timer=setInterval(()=>{if(!document.hidden)setIndex(v=>(v+1)%images.length);},4500);};
  sync();preference.addEventListener('change',sync);
  return()=>{clearInterval(timer);preference.removeEventListener('change',sync);};
 },[images.length,browsing]);
 if(!images.length)return fallback;
 const selected=index%images.length;
 const move=(by:number)=>{setBrowsing(true);setIndex(v=>(v+by+images.length)%images.length);};
 return <section className={s.gallery} aria-label={`${product.name} photos`} aria-roledescription="carousel" onFocusCapture={()=>setBrowsing(true)}
  onKeyDown={event=>{if(images.length<2)return;if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move(event.key==='ArrowLeft'?-1:1);}}}>
  <div className={s.stage} onPointerDown={event=>{gesture.current={x:event.clientX,y:event.clientY};if(images.length>1)setBrowsing(true);event.currentTarget.setPointerCapture(event.pointerId);}}
   onPointerCancel={()=>{gesture.current=null;}}
   onPointerUp={event=>{const start=gesture.current;gesture.current=null;if(!start||images.length<2)return;const dx=event.clientX-start.x,dy=event.clientY-start.y;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.25)move(dx<0?1:-1);}}>
   <span className={s.glow} aria-hidden="true"/>
   {images.map((image,i)=><div key={image.id} className={s.slide} data-active={i===selected} aria-hidden={i!==selected}>
    {broken.includes(image.url)?fallback:<Image src={image.url} alt={image.altText||product.name} width={800} height={800} sizes="(max-width: 560px) 85vw, 460px" unoptimized loading="eager" draggable={false} data-cutout={image.backgroundRemoved?'true':undefined} className={media.image} onError={()=>setBroken(v=>v.includes(image.url)?v:[...v,image.url])}/>}
   </div>)}
  </div>
  {images.length>1&&<div className={s.dots} aria-label="Choose a product photo">{images.map((image,i)=><button key={image.id} type="button" aria-label={`Show product photo ${i+1} of ${images.length}`} aria-pressed={selected===i} onClick={()=>{setBrowsing(true);setIndex(i);}}><span/></button>)}</div>}
 </section>;
}
