import { createHash, randomUUID, randomBytes } from 'node:crypto';
const json=(s,o)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json'}});
const slugify=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function csvParse(text){const rows=[];let row=[],cell='',q=false;for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];if(q){if(c=='"'&&n=='"'){cell+='"';i++}else if(c=='"')q=false;else cell+=c}else if(c=='"')q=true;else if(c==','){row.push(cell);cell=''}else if(c=='\n'){row.push(cell);rows.push(row);row=[];cell=''}else if(c!='\r')cell+=c}row.push(cell);rows.push(row);return rows.filter(r=>r.some(x=>x!==''))}
export default async(req)=>{
 const url=new URL(req.url),p=url.pathname;
 try{
  if(p==='/health')return json(200,{status:'ok',service:'dev-utilities-api',version:'1.0.0'});
  if(p==='/uuid')return json(200,{uuid:randomUUID()});
  if(p==='/timestamp'){const now=new Date();return json(200,{iso:now.toISOString(),unix_seconds:Math.floor(now/1000),unix_milliseconds:+now})}
  if(req.method!=='POST')return json(404,{error:'not found'});
  const b=await req.json();
  if(p==='/hash'){if(typeof b.text!=='string')throw Error('text required');const a=(b.algorithm||'sha256').toLowerCase();if(!['md5','sha1','sha256','sha512'].includes(a))throw Error('unsupported algorithm');return json(200,{algorithm:a,hash:createHash(a).update(b.text).digest('hex')})}
  if(p==='/slug'){if(typeof b.text!=='string')throw Error('text required');return json(200,{slug:slugify(b.text)})}
  if(p==='/word-count'){if(typeof b.text!=='string')throw Error('text required');const words=b.text.trim()?b.text.trim().split(/\s+/).length:0;return json(200,{words,characters:b.text.length,sentences:(b.text.match(/[.!?]+/g)||[]).length,reading_time_minutes:Math.ceil(words/200)})}
  if(p==='/password'){const len=Math.min(128,Math.max(8,Number(b.length||20)));const chars='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';let out='';const bytes=randomBytes(len);for(const x of bytes)out+=chars[x%chars.length];return json(200,{password:out,length:len})}
  if(p==='/csv-to-json'){if(typeof b.csv!=='string')throw Error('csv required');const rows=csvParse(b.csv);if(!rows.length)return json(200,{rows:[]});const h=rows[0];return json(200,{rows:rows.slice(1).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]??''])))})}
  if(p==='/json-to-csv'){if(!Array.isArray(b.rows)||!b.rows.length)throw Error('rows array required');const h=[...new Set(b.rows.flatMap(r=>Object.keys(r)))];const esc=v=>`"${String(v??'').replaceAll('"','""')}"`;return json(200,{csv:[h.map(esc).join(','),...b.rows.map(r=>h.map(k=>esc(r[k])).join(','))].join('\n')})}
  if(p==='/unit-convert'){const v=Number(b.value);if(!Number.isFinite(v))throw Error('value required');const key=`${b.from}->${b.to}`;const f={'km->mi':0.621371,'mi->km':1.609344,'kg->lb':2.204623,'lb->kg':0.453592,'c->f':null,'f->c':null};if(!(key in f))throw Error('unsupported conversion');const result=key==='c->f'?v*9/5+32:key==='f->c'?(v-32)*5/9:v*f[key];return json(200,{value:v,from:b.from,to:b.to,result})}
  return json(404,{error:'not found'});
 }catch(e){return json(400,{error:e.message||'invalid request'})}
};
export const config={path:['/health','/uuid','/timestamp','/hash','/slug','/word-count','/password','/csv-to-json','/json-to-csv','/unit-convert']};
