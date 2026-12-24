export const PRODUCT_COLOURS = ['Black','White','Silver','Grey','Red','Blue','Green','Yellow','Orange','Purple','Pink','Brown','Gold','Navy','Sky blue','Royal blue','Turquoise','Teal','Mint','Olive','Lime','Cream','Beige','Ivory','Maroon','Burgundy','Violet','Lavender','Magenta','Rose gold','Copper','Bronze','Chrome','Transparent','Multicolour'] as const;
export function catalogueSuggestion(name:string,type:string,existing:{name:string;sku:string}[]=[]) {
 const clean=name.toLowerCase().replace(/[^a-z0-9. ]/g,' ').replace(/\s+/g,' ').trim();
 type=/cylinder/.test(clean)?'CYLINDER':/brake.*oil/.test(clean)?'BRAKE_OIL':/engine.*oil/.test(clean)?'ENGINE_OIL':type;
 const size=clean.match(/(\d+(?:\.\d+)?)\s*(kg|g|ml|l|litres?|liters?)/);
 const family=(value:string)=>value.toLowerCase().replace(/\d+(?:\.\d+)?\s*(kg|g|ml|l|litres?|liters?)/g,' ').replace(/[^a-z ]/g,' ').replace(/\s+/g,' ').trim();
 const sibling=existing.find(p=>family(p.name)===family(name)&&p.name!==name&&p.sku);
 const familyCode=family(name).split(' ').filter(Boolean).map(w=>w[0]).join('').toUpperCase()||type.replaceAll('_','-');
 let sku=type==='GAS'?'GAS-KG':familyCode+(size?size[1].replace('.',''):'');
 if(sibling&&size){const prior=sibling.name.match(/(\d+(?:\.\d+)?)\s*(kg|g|ml|l)/i);if(prior&&sibling.sku.includes(prior[1].replace('.','')))sku=sibling.sku.replace(prior[1].replace('.',''),size[1].replace('.',''));}
 const base=sku;let i=2;while(existing.some(p=>p.sku===sku&&p.name.toLowerCase()!==name.toLowerCase()))sku=`${base}-${i++}`;
 const category=type==='GAS'?'Cooking gas':type==='CYLINDER'||/cylinder/.test(clean)?'Gas cylinders':type==='ENGINE_OIL'?'Engine oils':type==='BRAKE_OIL'?'Brake oils':/hose|regulator|clip/.test(clean)?'Gas accessories':'Everyday essentials';
 return {sku:sku.slice(0,50),category,unit:type==='GAS'?'kg':'piece'};
}
