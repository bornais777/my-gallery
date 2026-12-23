const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
 p.setDefaultTimeout(3500);
 const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e)});
 await p.route('**/*',r=>r.request().url()==='http://localhost/'?r.fulfill({path:'index.html',contentType:'text/html'}):r.abort());
 await p.route('https://example.com/**',r=>r.fulfill({path:'gallery192.png',contentType:'image/png'}));
 await p.goto('http://localhost/');
 const ev=x=>p.evaluate(x);
 await ev('window.galleryReady');
 await ev(`S.entries=['A','B','C'].map(id=>({id,engine:'nai',prompt:'artist:'+id,negative:'neg'+id,note:id,tokens:tokenize('artist:'+id),params:{},vibes:[],chars:[]}));S.view='robust';render()`);
 const pick=id=>p.click('[data-rid="'+id+'"] [data-act=rc-select]');
 await pick('A');await pick('B');assert.deepEqual(await ev('SET.robust.libraryEntryIds'),['B']);
 assert.equal(await p.inputValue('#robustNeg'),'negB');
 await p.fill('#robustBasePreview','edited');await ev('render()');assert.equal(await p.inputValue('#robustBasePreview'),'edited');
 await ev("S.view='wish';render()");
 await pick('A');await pick('B');assert.deepEqual(await ev('S.wishIds'),['B']);
 await p.click('[data-act=wish-multi]');await pick('A');await pick('C');
 await p.fill('#wishManual','watercolor');
 assert.equal(await p.inputValue('#wishBasePrompt'),'artist:B, artist:A, artist:C, watercolor');
 await ev(`SET.text.key='test';window.rounds=[];aiChat=async m=>{rounds.push(JSON.parse(m[1].content));return JSON.stringify({artists:'artist:A, artist:B',styles:'style'+rounds.length,negative:'blur'})}`);
 await p.click('[data-act=wish-mix]');await p.click('#mixRoll');await p.fill('#mixRequest','串 1 的光影');await p.click('#mixRoll');
 assert.deepEqual(await ev("rounds.map(x=>x.request)"),['','串 1 的光影']);
 assert.deepEqual(await ev("rounds[0].items.map(x=>x.name)"),['B','A','C','手动追加']);
 await p.click('#mixPrev');await p.click('#mixApply');assert.match(await p.inputValue('#wishFull'),/style1/);
 await p.click('[data-act=wish-compose]');await p.click('[data-act=wish-multi]');assert.deepEqual(await ev('S.wishIds'),['B']);
 await p.click('[data-act=pick-painter]');await p.check('#poolHits input[value=a]');await p.click('#insertArtists');assert.match(await p.inputValue('#wishManual'),/artist:A/);
 await ev(`S.wishIds=[];SET.wishManual='(artist:sample (alias):1.3), (artist:two:0.8)';render();aiChat=async()=>JSON.stringify({artists:'1.2::artist:sample (alias) ::, artist:two'})`);
 await p.click('[data-act=wish-mix]');await p.click('#mixRoll');
 assert.equal(await p.textContent('#mixNote'),'');assert(await p.isEnabled('#mixApply'));await p.click('#mixApply');
 await ev("S.meta.wordPresets=[{kind:'shared',id:'sun',name:'Sun',value:'sunset'}]");
 await p.click('[data-act=wish-editor]');
 await p.fill('#edTestTags','lake');
 await p.selectOption('[data-target=testTags] select','sun');
 assert.equal(await p.inputValue('#edTestTags'),'sunset');
 assert.match(await p.textContent('#edTestPreview'),/sunset/);
 await p.click('[data-target=testTags] [data-act=reuse-add]');
 assert.equal(await p.inputValue('#edTestTags'),'lake, sunset');
 await ev("closeModal()");
 await ev("S.entries=[];S.view='home';render()");
 const bridge=require('node:fs').readFileSync('extension/worker.js','utf8').split('func:async').at(-1).split('\n }});')[0];
 const results=await ev(`(async()=>{
 const raw=await new Promise(r=>document.createElement('canvas').toBlob(r));
 const tagged=await writePNGText(raw,{Description:'artist:ext'});
 const collect=async${bridge}
 };
 const res=[];for(const blob of [raw,tagged,tagged])res.push(await collect(location.href,await blobToB64(blob),blob.type));return res;
 })()`);
 assert.deepEqual(results.map(r=>[r.ok,r.dup,r.bad]),[[1,0,0],[1,0,0],[0,1,0]]);
 assert.equal(results[0].plain,1);assert.equal(await ev('localLib().entries.length'),0);
 await p.reload();await ev('window.galleryReady');await ev("S.view='local';render()");
 await p.click('[data-shelf=original]');await p.waitForSelector('[data-approve]');
 assert.equal(await p.textContent('[data-original-count]'),'2');
 await p.check('[data-pick-all]');assert.equal(await p.locator('[data-pick]:checked').count(),2);
 await p.uncheck('[data-pick-all]');
 const tagged=p.locator('.reviewCard').filter({hasText:'已解析'});
 await tagged.locator('[data-approve]').click();await p.waitForFunction("S.entries.length===1&&$('[data-original-count]')?.textContent==='1'");
 assert.equal(await ev('S.entries[0].prompt'),'artist:ext');
 await p.waitForSelector('[data-pos]');await p.fill('[data-pos]','artist:hand');await p.click('[data-approve]');
 await p.waitForFunction("S.entries.length===2&&$('[data-original-count]')?.textContent===''");
 assert.equal(await ev('S.entries[1].prompt'),'artist:hand');
 await ev(`(async()=>{
 const raw=await new Promise(r=>document.createElement('canvas').toBlob(r));
 await stageOriginal(await new Promise(r=>document.createElement('canvas').toBlob(r,'image/jpeg')));render()
 })()`);
 await p.waitForSelector('[data-pick]');await p.click('[data-clear]');await p.click('.mask:last-child [data-i="1"]');
 await p.waitForFunction("!document.querySelector('[data-pick]')");
 await ev("S.entries[0].negative='secret-negative';S.entries[0].note='Test & <name>';S.selected=new Set(S.entries.map(e=>e.id))");
 for(const i of [0,1,2,3]){
  await ev('exportChoices()');
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('.mask:last-child [data-format="'+i+'"]')]);
  if(i<2){
   const json=require('node:fs').readFileSync(await dl.path(),'utf8');
   const items=JSON.parse(json);assert.equal(items.length,2);assert.equal(!!items[0].referenceImage,i===0);
   await p.evaluate(txt=>importTavernFiles([new File([txt],'demo.json')]),json);
   assert.equal(await p.locator('.mask:last-child .tavern-review').count(),2);await ev('closeModal()');
  }else{
   const zip=await require('jszip').loadAsync(require('node:fs').readFileSync(await dl.path()),{checkCRC32:true});
   const doc=await zip.file('word/document.xml').async('string');
   assert.equal(doc.includes('secret-negative'),i===3);
   assert.equal(doc.includes('artist:ext'),i===3);
   assert.equal(zip.file(/^word\/media\//).length,2);
   if(process.env.WORD_CHECK)await dl.saveAs(process.env.WORD_CHECK+i+'.docx');
  }
 }
 await ev('S.selected.clear()');

 await ev("Promise.all(S.entries.map(e=>DB.del('entries',e.id)))");await ev("S.entries=[];SET.text.key='';S.createdOnly=false");

 await ev("S.view='library';render()");
 await p.click('[data-act=ai-inbox]');
 const batch={batch:'test',items:[{prompt:'artist:A, red hair',name:'X',state:'已收藏',wish:true,images:['https://example.com/x','https://example.com/y'],author:'<img onerror=x>'},{prompt:'artist:B'},{prompt:'artist:A, red hair',source:'test'}]};
 const fc=p.waitForEvent('filechooser');await p.click('#aiFile');await (await fc).setFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(batch))});
 await p.waitForSelector('[data-pick]');
 assert.equal(await ev('S.entries.length'),0);
 assert.equal(await p.locator('#aiRows img').count(),2);await p.uncheck('#aiPreview');assert.equal(await p.locator('#aiRows img').count(),0);
 assert(await ev("$('.modal').scrollWidth<=$('.modal').clientWidth"));
 await p.check('#aiPreview');assert.equal(await p.locator('#aiRows img').count(),2);
 await p.check('[data-pick="0"]');await p.click('[data-review=暂存]');
 await p.waitForFunction("S.meta.aiInbox[0].state==='暂存'");await p.reload();await ev('window.galleryReady');
 await ev("S.view='local';render()");await p.click('[data-shelf=ai]');await p.waitForSelector('[data-pick]');
 assert.equal(await p.textContent('[data-ai-count]'),'3');
 assert.equal(await p.locator('[data-pick]').count(),3);
 await p.selectOption('#aiState','暂存');assert.equal(await p.locator('[data-pick]').count(),1);
 await p.check('#aiAll');await p.click('[data-review=跳过]');await p.selectOption('#aiState','跳过');
 await p.check('#aiAll');await p.click('[data-review=待审核]');await p.selectOption('#aiState','待审核');
 assert.equal(await ev('S.entries.length'),0);
 await p.setViewportSize({width:1280,height:820});
 await p.check('#aiAll');await p.click('[data-review=收藏]');await p.waitForFunction('S.entries.length===2');await p.waitForFunction("$('[data-ai-count]').textContent===''");
 assert(await ev("S.entries.every(e=>!e.wish)"));
 await p.reload();await ev('window.galleryReady');
 console.log(await ev('S.meta.aiInbox.map(c=>c.state)'));
 assert.equal(await ev('S.entries.length'),2);
 await ev('aiImport('+JSON.stringify(batch)+')');assert.equal(await ev('S.meta.aiInbox.length'),3);
 await assert.rejects(ev("aiImport([{prompt:'x',links:['javascript:void(0)']}])"));
 assert.equal(await ev('S.meta.aiInbox.length'),3);
 assert.equal(await ev("mergeLib(localLib(),localLib()).meta.aiInbox.length"),3);
 await ev("S.entries.push(...['文字串','二改','许愿','分镜'].map(createdBy=>({...S.entries[0],createdBy,id:uid()})));S.createdOnly=true");
 assert.deepEqual(await ev('filteredEntries().map(e=>e.createdBy)'),['二改','许愿']);
 await ev("SET.text.key='mock';aiChat=async m=>JSON.stringify({items:JSON.parse(m[1].content).map(x=>'译文')});cleanPreview([cleanParts(S.entries[0])])");
 await p.click('#cleanZh');await p.waitForFunction("$('[data-word]').textContent.includes('译文')");
 await ev("closeModal();window.n=0;aiChat=async()=>JSON.stringify({reply:'test'+ ++window.n});S.cards=[{id:'x',data:{name:'X',extensions:{}}}];openCardDiscussion(S.cards[0])");
 await p.fill('#discussInput','问题');await p.press('#discussInput','Shift+Enter');assert.equal(await ev('window.n'),0);
 await p.press('#discussInput','Enter');await p.click('#discussRoll');assert.deepEqual(await ev("discussions.get('x').messages.map(x=>x.content)"),['问题','test2']);
 await ev("aiChat=async()=>{throw Error()}");await p.click('#discussRoll');assert.equal(await ev("discussions.get('x').messages.at(-1).content"),'test2');
 await ev("aiChat=async()=>JSON.stringify({reply:'test'+ ++window.n});startTune({prompt:'artist:A'})");
 await p.fill('#tuneMsg','测试');await p.press('#tuneMsg','Enter');await p.click('[data-tune=roll]');await p.waitForFunction('desk.chat.at(-1)?.text==="test4"');assert.equal(await ev('desk.chat.length'),2);
 await ev("hideTune();S.view='library';render();GH.ok=()=>true;GH.getJSON=async()=>({data:{items:[{prompt:'artist:PrivateMock'}]}});openAiInbox()");
 await p.click('#aiPull');await p.waitForFunction("S.meta.aiInbox.length===4");
 const panel=await browser.newPage();
 panel.setDefaultTimeout(3000);
 await panel.evaluate(()=>{
  window.chrome.runtime={onMessage:{addListener(fn){window.onPreview=fn}}};
  const attach=Element.prototype.attachShadow;
  Element.prototype.attachShadow=function(){return attach.call(this,{mode:'open'})};
 });
 for(const path of ['extension/meta.js','extension/click.js'])await panel.addScriptTag({path});
 const data=await ev("(async()=>blobToB64(await writePNGText(await new Promise(r=>document.createElement('canvas').toBlob(r)),{Description:'artist:sample'})))()");
 for(const save of [false,true]){
  await panel.evaluate(data=>{window.decision=new Promise(reply=>window.onPreview({type:'huapu-preview',mime:'image/png',data},{},reply))},data);
  await panel.getByText('artist:sample').waitFor();
  await panel.getByText(save?'收进图库':'跳过',{exact:true}).click();
  assert.equal(await panel.evaluate(async()=>(await window.decision).save),save);
 }
 assert.equal(errors.length,0);console.log('PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
