// Narrow pilot draft gates, not academic, exhaustive source-search, acceptance or release gates.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(path.join(root,p),'utf8');
const hash=s=>createHash('sha256').update(s,'utf8').digest('hex');
function render(d){return `# ${d.title_editorial_zh}\n\n> 研究用白話候選｜尚未獨立學術審查；不是正式出版或已接受讀本。原典分歧及待查段未納入此候選。\n\n`+d.units.filter(u=>u.scope_status==="CORE").map(u=>`${u.reader_zh}\n\n〔${u.unit_id}｜${u.witness_links.map(l=>`${l.witness_id} ${l.locator}`).join("；")}〕`).join("\n\n")+"\n\n[正規對讀案卷](../../dossiers/"+d.group_id+".json)\n"}
function fail(code,detail){throw Error(code+" "+detail)}
function xmlSlice(raw,a,b){const i=raw.indexOf(`<lb n="${a}" ed="T"/>`),j=raw.indexOf(`<lb n="${b}" ed="T"/>`,i+1);if(i<0||j<=i)fail("SOURCE_ANCHOR",a+" "+b);return raw.slice(i,j).replace(/<note\b[^>]*>[\s\S]*?<\/note>/g,"").replace(/<cb:mulu\b[^>]*>[\s\S]*?<\/cb:mulu>/g,"").replace(/<head\b[^>]*>[\s\S]*?<\/head>/g,"").replace(/<[^>]+>/g,"").replace(/\r?\n/g,"")}
function verify(d,reader,inv,sourceMap,hash){
const id=d.group_id;let count=0,core=0,links=0,checked=0;const rows=inv.trimEnd().split(/\r?\n/).slice(1).map(l=>l.split("\t")),book=rows.filter(x=>x[10]===id);
if(book.length!==d.book_ids.length||book.some(x=>!d.book_ids.includes(x[0])||x[11]!=="MAPPED"||x[13]!=="DRAFT"||x[14]!=="NEEDS_INDEPENDENT_REVIEW"||x[15]!=="PENDING"||x[18]!==`dossiers/${id}.json`))fail("INVENTORY_DRAFT_LINK",id);
for(const m of d.canonical_mappings){const r=book.find(x=>x[0]===m.book_id);if(!r||+r[4]!==m.pdf_start||+r[5]!==m.pdf_end||r[8]!==m.pts_locator||r[9]!==m.root_ids.join(","))fail("MAPPING_DRIFT",id)}
if(d.work_status.research!=="ALIGNING"||d.work_status.translation!=="DRAFT"||d.work_status.review!=="NEEDS_INDEPENDENT_REVIEW"||d.work_status.publication!=="RESEARCH_ONLY_NO_RELEASE"||d.reviews.length!==0)fail("REVIEW_LOCK",id);
const wm=new Map(d.witnesses.map(w=>[w.witness_id,w]));if(wm.size!==d.witnesses.length)fail("WITNESS_DUPLICATE",id);
for(const w of d.witnesses){if(!["SUTTA","VINAYA"].includes(w.source_kind)||w.quote_mode!=="REFERENCE_ONLY"||!w.rights||!w.transmission_basis||!w.normalization)fail("WITNESS_SCOPE",w.witness_id);
if(!/^[0-9a-f]{40}$/.test(w.version_commit_or_edition)||!w.url.includes("/blob/"+w.version_commit_or_edition+"/")||!/^[0-9a-f]{40}$/.test(w.blob_or_hash))fail("WITNESS_PIN",w.witness_id);
if(!/^https:\/\/github\.com\/(?:suttacentral\/bilara-data|cbeta-git\/xml-p5)\/blob\/[0-9a-f]{40}\/[^?#]+$/.test(w.url))fail("WITNESS_URL",w.witness_id)}
const seen=new Set(),covered=new Set();
for(const u of d.units){count++;if(u.order!==count||seen.has(u.unit_id)||u.unit_id!==`${id}-U${String(count).padStart(2,"0")}`)fail("UNIT_ORDER",u.unit_id);seen.add(u.unit_id);
if(!["CORE","PENDING","EXCLUDED","EXTERNAL"].includes(u.scope_status))fail("UNIT_SCOPE",u.unit_id);
if(u.scope_status!=="CORE"&&u.reader_zh!==null)fail("PENDING_LEAK",u.unit_id);
if(u.review_result!=="NEEDS_INDEPENDENT_REVIEW")fail("REVIEW_LOCK",u.unit_id);
const qualified=new Set();
for(const l of u.witness_links){links++;const w=wm.get(l.witness_id);if(!w)fail("UNKNOWN_WITNESS",u.unit_id);if(!l.translation_zh||!l.support||!l.negative_or_missing||l.quote_mode!=="REFERENCE_ONLY"||!/^[0-9a-f]{64}$/.test(l.comparison_hash_sha256))fail("LINK_SHAPE",u.unit_id);
let raw=null;
if(w.language==="pli"){const a=l.source_segment_ids;if(!Array.isArray(a)||!a.length||a.some(k=>!k.startsWith(w.canonical_id+":")||!w.source_segment_ids.includes(k))||l.locator!==a.join(","))fail("SOURCE_LOCATOR",u.unit_id);
if(a.some(k=>w.source_segment_ids.indexOf(k)<w.source_segment_ids.indexOf(w.locator_start)||w.source_segment_ids.indexOf(k)>w.source_segment_ids.indexOf(w.locator_end)))fail("SOURCE_BODY_RANGE",u.unit_id);
if(a.some((k,i)=>i&&w.source_segment_ids.indexOf(k)!==w.source_segment_ids.indexOf(a[i-1])+1))fail("SOURCE_NONCONTIGUOUS",u.unit_id);
a.forEach(k=>covered.add(k));if(sourceMap){const sf=sourceMap.get(w.url);if(!sf||sf.sha!==w.blob_or_hash)fail("SOURCE_BLOB",w.witness_id);const j=JSON.parse(sf.raw);if(a.some(k=>!Object.hasOwn(j,k)))fail("SOURCE_ANCHOR",u.unit_id);raw=a.map(k=>j[k]).join("")}}
else if(w.language==="lzh"){const [a,b]=l.source_segment_ids;const vol=w.locator_start.split(".")[0];if(!a||!b||l.source_segment_ids.length!==2||l.locator!==`${vol}.${a}–${b}(exclusive)`||a<w.source_segment_ids[0]||b>w.source_segment_ids[1]||a>=b)fail("SOURCE_LOCATOR",u.unit_id);
if(sourceMap){const sf=sourceMap.get(w.url);if(!sf||sf.sha!==w.blob_or_hash)fail("SOURCE_BLOB",w.witness_id);raw=xmlSlice(sf.raw,a,b)}}
else fail("SOURCE_LANGUAGE",w.witness_id);
if(sourceMap){if(hash(raw)!==l.comparison_hash_sha256)fail("SOURCE_HASH_MISMATCH",u.unit_id+" "+w.witness_id);checked++}
const sourceLink=u.source_links.find(s=>s.witness_id===l.witness_id&&s.locator===l.locator&&s.url===w.url);if(!sourceLink)fail("LINK_BACKREF",u.unit_id);
if(w.independence_status==="CONFIRMED"&&["FULLTEXT_CHECKED","PRIMARY_CHECKED"].includes(w.access)&&l.relation==="SUBSTANTIAL")qualified.add(w.transmission_key);
}
if(u.scope_status==="CORE"){core++;if(typeof u.reader_zh!=="string"||!u.reader_zh.trim())fail("CORE_NO_TEXT",u.unit_id);if(qualified.size<2)fail("CORE_INDEPENDENCE",u.unit_id)}
}
for(const w of d.witnesses.filter(w=>w.language==="pli")){const expected=w.source_segment_ids.slice(w.source_segment_ids.indexOf(w.locator_start),w.source_segment_ids.indexOf(w.locator_end)+1);if(!expected.length||expected.some(k=>!covered.has(k)))fail("BODY_COVERAGE",id)}
if(render(d)!==reader)fail("RENDER_DRIFT",id);
return {id,units:count,core,pending:count-core,links,checked,pali_covered:covered.size};
}
function testNegatives(d,reader,inv,sourceMap,hash){const out=[];const clone=x=>JSON.parse(JSON.stringify(x));const first=d.units.findIndex(u=>u.scope_status==="CORE"),pend=d.units.findIndex(u=>u.scope_status==="PENDING");function rej(code,mut,txt=reader,src=sourceMap){let x=clone(d);mut(x);let got="NONE";try{verify(x,txt,inv,src,hash)}catch(e){got=e.message.split(" ")[0]}if(got!==code)fail("NEGATIVE_TEST",code+" got "+got);out.push(code)}
rej("SOURCE_LOCATOR",x=>x.units[first].witness_links[0].locator="an3.999:1.1");
rej("CORE_INDEPENDENCE",x=>x.witnesses[1].transmission_key=x.witnesses[0].transmission_key);
rej("CORE_INDEPENDENCE",x=>x.witnesses[1].access="CATALOG_ONLY");
rej("WITNESS_SCOPE",x=>x.witnesses[1].source_kind="COMMENTARY");
rej("PENDING_LEAK",x=>x.units[pend].reader_zh="不應公開的待查正文");
rej("REVIEW_LOCK",x=>x.work_status.translation="ACCEPTED");
rej("REVIEW_LOCK",x=>x.units[first].review_result="PASS");
rej("MAPPING_DRIFT",x=>x.canonical_mappings[0].pdf_start+=1);
rej("RENDER_DRIFT",x=>{},reader+"\n人工追加未審查正文\n");
if(sourceMap){rej("SOURCE_HASH_MISMATCH",x=>x.units[first].witness_links[0].comparison_hash_sha256="0".repeat(64));
const sf=sourceMap.get(d.witnesses[0].url),modified=new Map(sourceMap),j=JSON.parse(sf.raw),key=d.units[first].witness_links[0].source_segment_ids[0];j[key]+="x";modified.set(d.witnesses[0].url,{sha:sf.sha,raw:JSON.stringify(j)});rej("SOURCE_HASH_MISMATCH",x=>{},reader,modified)}
return out}
const ids=Array.from({length:6},(_,i)=>'ANV1-P0'+(i+1));
const inv=read('inventory.tsv'),data=ids.map(id=>JSON.parse(read('dossiers/'+id+'.json'))),readers=ids.map(id=>read('reader/candidates/'+id+'.md'));
const mode=process.argv[2]??'--candidate';
if(!['--candidate','--refresh'].includes(mode))throw Error('UNKNOWN_MODE '+mode);
// Offline candidate checks do not claim retrieval. Online refresh verifies actual pinned Git blob bytes and passage hash; fail closed on unavailable network.
let sourceMap=null;
const offline=data.map((d,i)=>verify(d,readers[i],inv,null,null));
if(mode==='--refresh'){
 sourceMap=new Map();
 for(const w of new Map(data.flatMap(d=>d.witnesses).map(w=>[w.url,w])).values()){
  const m=w.url.match(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/([0-9a-f]{40})\/(.+)$/);if(!m)fail('WITNESS_URL',w.witness_id);
  const url='https://raw.githubusercontent.com/'+m[1]+'/'+m[2]+'/'+m[3],res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(60000)});if(!res.ok)fail('SOURCE_FETCH',w.witness_id+' '+res.status);
  const bytes=Buffer.from(await res.arrayBuffer()),sha=createHash('sha1').update(Buffer.concat([Buffer.from('blob '+bytes.length,'utf8'),Buffer.from([0]),bytes])).digest('hex');
  if(sha!==w.blob_or_hash)fail('SOURCE_BLOB',w.witness_id);sourceMap.set(w.url,{sha,raw:bytes.toString('utf8')});
 }
}
const result=sourceMap?data.map((d,i)=>verify(d,readers[i],inv,sourceMap,hash)):offline;
console.log('PILOT_DRAFT_GATE_PASS',JSON.stringify({mode,result,negative:testNegatives(data[0],readers[0],inv,sourceMap,hash)}));
console.log('NOT academic acceptance or exhaustive research; full --sources/--admission/--render/release gates remain locked.');
