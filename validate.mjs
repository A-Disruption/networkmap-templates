// No package installation or execution of template content.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,readdirSync,lstatSync} from 'node:fs';
import assert from 'node:assert/strict';
const json = path => JSON.parse(readFileSync(path,'utf8'));
const commands=json('commands.json');
const verified=json('verified.json');
const neighbor=['local_interface remote_device_id','remote_interface remote_management_ip capabilities platform chassis_mac'];
const fields={lldp:neighbor,cdp:neighbor,mac:['mac interface','vlan entry_type'],status:['interface state','speed duplex'],vlan:['interface vlan','tagged']};
const keys=(obj,list)=>assert(Object.keys(obj).every(k=>list.split(' ').includes(k)),'Unexpected field');
const uint=(v,n)=>Number.isInteger(v)&&v>=0&&v<=n;
const label=s=>typeof s==='string'&&s.trim()&&s.length<=80&&/^[a-z0-9 ._()+/-]+$/i.test(s);
const list=(v,test)=>Array.isArray(v)&&v.length>0&&v.length<=64&&v.every(test);
const newer=(a,b)=>{const x=a.split('.').map(BigInt),y=b.split('.').map(BigInt);return (x[0]-y[0]||x[1]-y[1]||x[2]-y[2])>0n};
const packages=[];
for(const id of readdirSync('packages').sort()){
 assert(/^[a-z][a-z0-9-]{2,63}$/.test(id)&&lstatSync('packages/'+id).isDirectory());
 let best;
 for(const name of readdirSync('packages/'+id)){
  const file='packages/'+id+'/'+name;
  assert(lstatSync(file).isFile()&&lstatSync(file).size<=131072);
  const bytes=readFileSync(file);
  const data=JSON.parse(bytes.toString('utf8'));
  const {schema,meta,rules}=data;
  keys(data,'schema meta rules'); keys(meta,'id version vendor os models firmware author');
  assert(schema===1&&meta.id===id&&name===meta.version+'.json');
  assert(typeof meta.version==='string'&&meta.version.length<=32&&/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(meta.version));
  assert([meta.vendor,meta.os,meta.author].every(label));
  assert(list(meta.models,s=>label(s)&&s.trim()===s&&!/^(-|unknown)$/i.test(s)));
  assert(list(meta.firmware,s=>typeof s==='string'&&label(s.replace(/\.\*$/,''))&&/\d/.test(s)&&!s.includes(' ')));
  assert(Array.isArray(rules)&&rules.length>=1&&rules.length<=7&&new Set(rules.map(r=>r.kind)).size===rules.length);
  for(const rule of rules){
   keys(rule,'command kind parser');
   const {kind,command,parser:p}=rule;
   assert(Object.hasOwn(commands,kind)&&commands[kind].includes(command),'Unsupported command');
   if(p===undefined||p===null)continue;
   keys(p,'delimiter fields header_row data_start confidence stop_pattern boundaries');
   assert(Object.hasOwn(fields,kind)&&['Whitespace','Pipe','FixedWidth'].includes(p.delimiter));
   assert(typeof p.confidence==='number'&&Number.isFinite(p.confidence));
   for(const n of [p.header_row,p.data_start])assert(n==null||uint(n,100));
   assert(p.stop_pattern==null||p.stop_pattern==='^\\S+[#>]\\s*$');
   const b=p.boundaries??[];
   assert(Array.isArray(b)&&b.length<=64&&b.every((n,i)=>uint(n,4096)&&(!i||n>b[i-1])));
   const [required,optional]=fields[kind].map(s=>s.split(' '));
   assert(Array.isArray(p.fields)&&required.every(n=>p.fields.some(f=>f.name===n)));
   assert(new Set(p.fields.map(f=>f.name)).size===p.fields.length);
   for(const f of p.fields){
    keys(f,'name column');
    assert([...required,...optional].includes(f.name)&&uint(f.column,63)&&(p.delimiter!=='FixedWidth'||f.column<b.length));
   }
  }
  const sha256=createHash('sha256').update(bytes).digest('hex');
  if(!best||newer(meta.version,best.meta.version))best={meta,sha256,verified:verified[id+'@'+meta.version]===sha256};
 }
 assert(best);packages.push(best);
}
const catalog=JSON.stringify({schema:1,packages},null,2)+'\n';
assert(packages.length<=10000&&Buffer.byteLength(catalog)<=4194304);
writeFileSync('catalog.json',catalog);
console.log('Validated',packages.length,'template families.');
