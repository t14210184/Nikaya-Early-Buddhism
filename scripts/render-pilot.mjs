// Generate only explicitly marked research drafts; no accepted/public release output.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
function render(d){return `# ${d.title_editorial_zh}\n\n> 研究用白話候選｜尚未獨立學術審查；不是正式出版或已接受讀本。原典分歧及待查段未納入此候選。\n\n`+d.units.filter(u=>u.scope_status==="CORE").map(u=>`${u.reader_zh}\n\n〔${u.unit_id}｜${u.witness_links.map(l=>`${l.witness_id} ${l.locator}`).join("；")}〕`).join("\n\n")+"\n\n[正規對讀案卷](../../dossiers/"+d.group_id+".json)\n"}
for(const id of ['ANV1-P01','ANV1-P02','ANV1-P03','ANV1-P04','ANV1-P05','ANV1-P06']){const d=JSON.parse(readFileSync(path.join(root,'dossiers',id+'.json'),'utf8'));const out=render(d), target=path.join(root,'reader','candidates',id+'.md');if(process.argv.includes('--check')){if(readFileSync(target,'utf8')!==out)throw Error('CANDIDATE_DRIFT '+id)}else{mkdirSync(path.dirname(target),{recursive:true});writeFileSync(target,out)}}
console.log('PILOT_DRAFT_RENDER_OK; NOT academic or release acceptance');
