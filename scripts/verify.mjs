// Independent AN-V1.1 structural baseline. NOT academic, source, render, or release acceptance.
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(path.join(root,p),'utf8');
const parse=p=>JSON.parse(read(p));
function checkInventory(content){
  const expectedHeader="book_id\tcollection\tnumber\tgroup_pdf_range\texact_pdf_start\texact_pdf_end\tvagga\twithin_vagga_number\tpts_locator\tcanonical_ids\tgroup_id\tinventory_state\tresearch_state\ttranslation_state\treview_state\tpublication_scope\twork_owner\texpected_base_sha\tdossier\tblocker";
  const rows=content.replace(/\r?\n$/,"").split(/\r?\n/);if(rows.shift()!==expectedHeader)throw Error("INVENTORY_HEADER");
  const expected={1:[627,35,87],2:[479,88,138],3:[352,139,298]}, keys=new Set(), counts={1:0,2:0,3:0}, states={mapped:0,accepted:0,core:0};
  for(const line of rows){
    const r=line.split("\t");if(r.length!==20)throw Error("INVENTORY_COLUMNS");
    const [id,nstr,numstr,range,start,end,vagga,within,pts,canonical,group,mapped,research,translation,review,scope,owner,base,dossier,blocker]=r;
    const n=Number(nstr),num=Number(numstr),e=expected[n];
    if(!e||String(n)!==nstr||!Number.isInteger(num)||String(num)!==numstr||num<1||num>e[0]||id!==`PDF-AN${n}.${num}`||range!==`${e[1]}-${e[2]}`)throw Error("INVENTORY_ID_RANGE");
    if(keys.has(id))throw Error("INVENTORY_DUPLICATE");keys.add(id);counts[n]++;
    if(!["NOT_MAPPED","MAPPED","MAPPING_BLOCKED"].includes(mapped)||!["NOT_STARTED","SEARCHING","ALIGNING","DISPOSITIONED","ACCESS_BLOCKED"].includes(research)||!["NOT_STARTED","DRAFT","READY_FOR_REVIEW","REWORK","ACCEPTED","NOT_APPLICABLE"].includes(translation)||!["NOT_RUN","NEEDS_INDEPENDENT_REVIEW","FAIL","PASS","BLOCKED"].includes(review)||!["CORE","PENDING","EXTERNAL","EXCLUDED","MIXED"].includes(scope))throw Error("INVENTORY_STATE");
    if(mapped==="MAPPED"){states.mapped++;if(!/^\d+$/.test(start)||!/^\d+$/.test(end)||+start<e[1]||+end>e[2]||+start>+end||!group||(!canonical&&!blocker))throw Error("INVENTORY_MAPPING");}
    if(research==="DISPOSITIONED"&&!dossier)throw Error("INVENTORY_MISSING_DOSSIER");
    if(scope==="CORE"||scope==="MIXED"){states.core++;if(mapped!=="MAPPED"||research!=="DISPOSITIONED"||!dossier)throw Error("INVENTORY_UNSUPPORTED_SCOPE");}
    if(translation==="ACCEPTED"){states.accepted++;if(review!=="PASS"||!dossier||!["CORE","MIXED"].includes(scope))throw Error("INVENTORY_UNREVIEWED_ACCEPTANCE");}
    if(base&&!/^[0-9a-f]{40}$/.test(base))throw Error("INVENTORY_BAD_LEASE");
  }
  if(rows.length!==1458||counts[1]!==627||counts[2]!==479||counts[3]!==352)throw Error("INVENTORY_COVERAGE");
  return {positions:rows.length,counts,...states};
}
function checkBootstrap(inventory,manifest,original,local,provenance,seedCases,repository){
  const r=checkInventory(inventory);
  if(repository!=="t14210184/Nikaya-Early-Buddhism"||manifest.project_id!=="AN_V1_ZH_TW"||manifest.contract!=="AN-V1.1"||manifest.mode!=="RESEARCH_ONLY_NO_RELEASE"||manifest.migration.repository!==repository||manifest.branch.release!==false||manifest.source.label_count!==1458||manifest.source.pages!==310||!/^[0-9a-f]{64}$/.test(manifest.source.sha256))throw Error("BOOTSTRAP_MANIFEST");
  const a=original.indexOf("## 第一條"),b=original.indexOf("## 第七條");if(a<0||b<a||!local.includes(original.slice(a,b))||!local.includes(repository+"/issues/1")||provenance.repository!==repository||provenance.constitution.original_blob!=="f6f685a5d8e24ff799fa60863927943cd3063d1c")throw Error("BOOTSTRAP_CONSTITUTION");
  const seeds=seedCases.trimEnd().split(/\r?\n/).slice(1).map(l=>l.split("\t"));if(seeds.some(x=>x.length!==8)||new Set(seeds.map(x=>x[1])).size!==seeds.length||seeds.filter(x=>/^ANV1-P0[1-6]$/.test(x[1])).length!==6)throw Error("BOOTSTRAP_SEEDS");
  return {...r,seed_cases:seeds.length};
}
function selfTest(inventory){
 // Reset mutable fields to the original valid structural skeleton; later real research does not invalidate fixtures.
 const lines=inventory.replace(/\r?\n$/,"").split(/\r?\n/).map((line,i)=>{if(i===0)return line;const r=line.split("\t");return [...r.slice(0,4),"","","","","","","","NOT_MAPPED","NOT_STARTED","NOT_STARTED","NOT_RUN","PENDING","","","",""].join("\t")});const mutate=(column,value)=>{const c=lines.slice(),r=c[1].split("\t");r[column]=value;c[1]=r.join("\t");return c.join("\n")+"\n"};
 let n=0; const reject=(input,code)=>{let error;try{checkInventory(input)}catch(e){error=e.message}if(error!==code)throw Error(`NEGATIVE_TEST ${code} got ${error}`);n++};
 reject([...lines.slice(0,2),lines[1],...lines.slice(3)].join("\n")+"\n","INVENTORY_DUPLICATE");
 reject(lines.slice(0,-1).join("\n")+"\n","INVENTORY_COVERAGE");
 reject(mutate(0,"PDF-AN1.999"),"INVENTORY_ID_RANGE");
 reject(mutate(11,"FAKE_PASS"),"INVENTORY_STATE");
 reject(mutate(11,"MAPPED"),"INVENTORY_MAPPING");
 reject(mutate(15,"CORE"),"INVENTORY_UNSUPPORTED_SCOPE");
 reject(mutate(13,"ACCEPTED"),"INVENTORY_UNREVIEWED_ACCEPTANCE");
 reject(mutate(12,"DISPOSITIONED"),"INVENTORY_MISSING_DOSSIER");
 reject(mutate(17,"fake"),"INVENTORY_BAD_LEASE");
 reject(lines.map((l,i)=>i===1?l+"\textra":l).join("\n")+"\n","INVENTORY_COLUMNS");
 return n;
}
const mode=process.argv[2]??'--bootstrap';
try{
 const inventory=read('inventory.tsv');
 if(mode==='--inventory')console.log('INVENTORY_STRUCTURE_PASS',JSON.stringify(checkInventory(inventory)));
 else if(mode==='--self-test')console.log('INVENTORY_NEGATIVE_TESTS_PASS',selfTest(inventory));
 else if(mode==='--bootstrap'){
   const original=read('inheritance/CONSTITUTION_R9_original.md'), bytes=Buffer.from(original,'utf8');
   const blob=createHash('sha1').update(Buffer.concat([Buffer.from('blob '+bytes.length,'utf8'),Buffer.from([0]),bytes])).digest('hex');
   if(blob!=='f6f685a5d8e24ff799fa60863927943cd3063d1c')throw Error('BOOTSTRAP_ARCHIVE_BLOB');
   if(!read('AGENTS.md').includes('REPOSITORY=t14210184/Nikaya-Early-Buddhism'))throw Error('BOOTSTRAP_AGENT_ENTRY');
   if(existsSync(path.join(root,'merit.html'))||existsSync(path.join(root,'history-research.html'))||existsSync(path.join(root,'r9-history.js'))||existsSync(path.join(root,'.github/workflows/pages.yml'))||existsSync(path.join(root,'.github/workflows/merit-qa.yml')))throw Error('BOOTSTRAP_LEGACY_SITE_IMPORT');
   console.log('BOOTSTRAP_STRUCTURE_PASS',JSON.stringify(checkBootstrap(inventory,parse('input-manifest.json'),original,read('CONSTITUTION.md'),parse('inheritance/PROVENANCE.json'),read('seed-cases.tsv'),'t14210184/Nikaya-Early-Buddhism')));
 }else if(['--sources','--admission','--render','--release'].includes(mode))throw Error('NOT_IMPLEMENTED_OR_RELEASE_LOCKED '+mode+' — implement and validate using actual pilot dossiers; do not claim PASS');
 else throw Error('UNKNOWN_MODE '+mode);
 console.log('Scope: structural only. Source recheck, academic acceptance, reader/device validation and release NOT_RUN/LOCKED.');
}catch(e){console.error(e.message);process.exitCode=1;}
