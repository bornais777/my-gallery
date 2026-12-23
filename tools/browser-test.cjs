const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
 p.setDefaultTimeout(3500);
 const errors=[];p.on('pageerror',e=>{console.error(e);errors.push(e)});
 await p.route('**/*',r=>r.request().url()==='http://localhost/'?r.fulfill({path:'index.html',contentType:'text/html'}):r.abort());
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
 await ev("S.entries=[];S.view='home';render()");
 const bridge=require('node:fs').readFileSync('extension/worker.js','utf8').split('func:async')[1].split('\n }});')[0];
 const results=await ev(`(async()=>{
 const raw=await new Promise(r=>document.createElement('canvas').toBlob(r));
 const tagged=await writePNGText(raw,{Description:'artist:ext'});
 const collect=async${bridge}
 };
 const res=[];for(const blob of [raw,tagged,tagged])res.push(await collect(location.href,await blobToB64(blob),blob.type));return res;
 })()`);
 assert.deepEqual(results.map(r=>[r.ok,r.dup,r.bad]),[[0,0,1],[1,0,0],[0,1,0]]);
 await ev("for(const e of S.entries)DB.del('entries',e.id);S.entries=[];SET.text.key='';S.createdOnly=false");

 await ev("S.view='library';render()");
 await p.click('[data-act=ai-inbox]');
 const batch={batch:'test',items:[{prompt:'artist:A, red hair',name:'X',state:'已收藏',wish:true,images:['https://example.com/x'],author:'<img onerror=x>'},{prompt:'artist:B'},{prompt:'artist:A, red hair',source:'test'}]};
 const fc=p.waitForEvent('filechooser');await p.click('#aiFile');await (await fc).setFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(batch))});
 await p.waitForSelector('[data-pick]');
 assert.equal(await ev('S.entries.length'),0);
 assert.equal(await ev("document.querySelector('#aiRows').querySelectorAll('img').length"),0);
 assert(await ev("$('.modal').scrollWidth<=$('.modal').clientWidth"));
 await p.check('#aiPreview');assert.equal(await p.locator('#aiRows img').count(),1);
 await p.check('[data-pick="0"]');await p.click('[data-review=暂存]');
 await p.selectOption('#aiState','暂存');assert.equal(await p.locator('[data-pick]').count(),1);
 await p.check('#aiAll');await p.click('[data-review=跳过]');await p.selectOption('#aiState','跳过');
 await p.check('#aiAll');await p.click('[data-review=待审核]');await p.selectOption('#aiState','待审核');
 assert.equal(await ev('S.entries.length'),0);
 await p.setViewportSize({width:1280,height:820});
 await p.check('#aiAll');await p.click('[data-review=收藏]');await p.waitForFunction('S.entries.length===2');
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
 assert.equal(errors.length,0);console.log('PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
