// Node 18+ and an authenticated GitHub CLI. Only write the private review inbox.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
function api(path,input){
 const args=['api','--hostname','github.com',path];
 if(input)args.push('--method','PUT','--input','-');
 try{return JSON.parse(execFileSync('gh',args,{input:JSON.stringify(input),encoding:'utf8',maxBuffer:64e6,stdio:'pipe'}))}
 catch{throw Error('GitHub 请求失败。检查 gh 登录、私有库权限、分支或并发更新后重试。')}
}
function main([op,repo,file,dir='huapu',branch='main']){
 if(!['check','submit','status'].includes(op)||!file||!/^[-\w.]+\/[-\w.]+$/.test(repo)||!dir.split('/').every(x=>/^[\p{L}\p{N}_ .-]+$/u.test(x)&&!/^\.+$/.test(x)))throw Error('用法 node tools/collect.mjs check|submit|status owner/repo file.json [dir] [branch]，status 文件名用 -');
 const base='repos/'+repo;
 if(api(base).private!==true)throw Error('只允许私有仓库');
 const folder=base+'/contents/'+dir.split('/').map(encodeURIComponent).join('/');
 const listing=api(folder+'?ref='+encodeURIComponent(branch));
 function read(name){
  const f=listing.find(x=>x.name===name);
  if(!f)return;
  return JSON.parse(Buffer.from(api(base+'/git/blobs/'+f.sha).content,'base64').toString('utf8'));
 }
 const lib=read('library.json');
 if(!Array.isArray(lib?.entries))throw Error('未识别到画谱库，请先在画谱同步一次并检查目录');
 const inbox=listing.some(x=>x.name==='ai-inbox.json')?read('ai-inbox.json'):{items:[]};
 if(!Array.isArray(inbox?.items))throw Error('原收集文件格式错误');
 const reviewed=lib.meta?.aiInbox||[];
 if(op==='status'){
  console.log(JSON.stringify(reviewed.map(({batch,name,state,source,version})=>({batch,name,state,source,version})),null,2));
  return;
 }
 const data=JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''));
 const items=Array.isArray(data)?data:data.items;
 if(!Array.isArray(items)||!items.length)throw Error('需要非空 items');
 let added=0;
 for(const [i,x] of items.entries()){
  if(typeof x?.prompt!=='string'||!x.prompt.trim())throw Error('缺少配方 '+(i+1));
  if(Object.keys(x).some(k=>!'name batch prompt negative author source version sharing license dependencies uncertain engine images links params'.split(' ').includes(k)))throw Error('未知候选字段 '+(i+1));
  const c={...x,batch:x.batch??data.batch??''};
  for(const k of ['name','batch','negative','author','source','version','sharing','license','dependencies','uncertain']){
   if(c[k]!=null&&typeof c[k]!=='string')throw Error('候选字段应为文本 '+k);
  }
  if(c.engine!=null&&!['nai','gpt'].includes(c.engine))throw Error('engine 应为 nai 或 gpt');
  for(const k of ['images','links']){
   if(c[k]!=null&&(!Array.isArray(c[k])||c[k].some(v=>{
    try{const u=new URL(v);return typeof v!=='string'||u.protocol!=='https:'||u.username||u.password}catch{return true}
   })))throw Error('需要 HTTPS 链接数组 '+k);
  }
  for(const [k,v] of Object.entries(c.params||{})){
   const type=['modelRaw','sampler','noiseSchedule'].includes(k)?'string':k==='qualityToggle'?'boolean':['steps','scale','cfgRescale','seed','width','height','ucPreset'].includes(k)?'number':null;
   if(!type||typeof v!==type)throw Error('存在不支持的模型参数或类型');
  }
  const eq=e=>e.prompt===x.prompt&&(e.negative||'')===(x.negative||'')&&(e.engine||'nai')===(x.engine||'nai')&&isDeepStrictEqual(e.params||{},x.params||{});
  const same=e=>eq(e)&&['source','version','dependencies','author'].every(k=>(e[k]||'')===(x[k]||''));
  const state=reviewed.find(same)?.state||(inbox.items.some(same)?'已提交':lib.entries.some(eq)?'已在库':'候选');
  console.log(i+1,state);
  if(state==='候选'){inbox.items.push(c);added++}
 }
 const bytes=Buffer.from(JSON.stringify(inbox));
 if(bytes.length>5000000||inbox.items.length>2000)throw Error('收集文件已达上限，请先归档');
 if(op==='submit'&&added){
  const sha=listing.find(x=>x.name==='ai-inbox.json')?.sha;
  api(folder+'/ai-inbox.json',{branch,sha,message:'提交画谱待审候选',content:bytes.toString('base64')});
 }
 console.log(op==='submit'?'已提交':'预计新增',added);
}
try{main(process.argv.slice(2))}catch(e){console.error(e instanceof SyntaxError?'JSON 解析失败':e.message);process.exitCode=1}
