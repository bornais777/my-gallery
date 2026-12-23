// Run from the project root with node tools/regression.cjs. No network or credentials.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=path=>fs.readFileSync(path,'utf8');
async function extension(){
 assert(JSON.parse(read('extension/manifest.json')).action);
 const hook={addListener(){}},url='https://bornais777.github.io/my-gallery/';
 const bytes=Buffer.alloc(50003,170);
 const calls=[],messages=[];let onRightClick,save=false;
 const chrome={runtime:{onInstalled:hook,onMessage:hook},contextMenus:{onClicked:{addListener(fn){onRightClick=fn}}},
  tabs:{sendMessage:async(id,msg)=>msg.type==='huapu-preview'?{save}:messages.push({id,...msg}),query:async()=>[{id:1,url}],get:async()=>({url,status:'complete'})},
  scripting:{executeScript:async({args})=>{calls.push(args[1]);return [{result:{ok:1}}]}}};
 const ctx=vm.createContext({chrome,URL,btoa,AbortSignal,fetch:async u=>({ok:u.pathname.endsWith('ok'),blob:async()=>new Blob([bytes])})});
 vm.runInContext(read('extension/worker.js'),ctx);
 const run=id=>ctx.enqueue('https://media.discordapp.net/attachments/'+id);
 await run('ok');assert.equal(calls.length,0);save=true;await run('fail');await run('ok');
 chrome.action={setBadgeText:async()=>{throw Error('badge')}};
 await Promise.all([run('fail'),run('ok')]);
 onRightClick({menuItemId:'save',srcUrl:'https://media.discordapp.net/attachments/ok?width=400'},{id:3});
 await vm.runInContext('queue',ctx);
 assert.equal(messages.at(-1).id,3);
 assert.equal(messages.at(-1).text,'已送到图库 → 原图收藏待审核');
 assert(messages.some(m=>m.text.includes('读取失败')));
 calls.pop();
 assert.deepEqual(calls,[bytes.toString('base64'),bytes.toString('base64')]);
}
function submit(){
 const src=read('tools/collect.mjs').replace(/^import .*$/gm,'');
 let privateRepo=true,writes=0,inbox,log=[];
 const file={batch:'test',items:[{name:'a',prompt:'artist:example'}]};
 const ctx={Buffer,URL,isDeepStrictEqual:require('node:util').isDeepStrictEqual,
  process:{argv:['node','cli','submit','owner/repo','test.json']},
  console:{log:(...v)=>log.push(v),error:()=>{}},readFileSync:()=>JSON.stringify(file),
  execFileSync:(cmd,args,{input})=>{
   const path=args[3];
   assert.equal(cmd,'gh');
   if(input){
    assert.equal(path,'repos/owner/repo/contents/huapu/ai-inbox.json');
    writes++;inbox=JSON.parse(Buffer.from(JSON.parse(input).content,'base64'));return '{}';
   }
   if(path==='repos/owner/repo')return JSON.stringify({private:privateRepo});
   if(path.includes('?ref='))return JSON.stringify([{name:'library.json',sha:'lib'},...(inbox?[{name:'ai-inbox.json',sha:'ai'}]:[])]);
   const value=path.endsWith('/lib')?{entries:[]}:inbox;
   return JSON.stringify({content:Buffer.from(JSON.stringify(value)).toString('base64')});
  }};
 const run=()=>vm.runInNewContext(src,{...ctx});
 run();run();assert.equal(writes,1);assert.equal(inbox.items[0].batch,'test');
 privateRepo=false;run();assert.equal(writes,1);assert.equal(ctx.process.exitCode,1);
}
extension().then(()=>{submit();console.log('extension and private inbox OK')});
