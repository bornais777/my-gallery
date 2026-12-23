const gallery='https://bornais777.github.io/my-gallery/';
chrome.runtime.onInstalled.addListener(()=>chrome.contextMenus.create({
 id:'save',title:'画谱 · 解析收藏原图',contexts:['image','link'],
 documentUrlPatterns:['https://discord.com/*','https://*.discord.com/*']
}));
const attachment=src=>/^https:\/\/(media\.discordapp\.net|cdn\.discordapp\.com)\/attachments\//.test(src);
const isGallery=url=>{
 try{const u=new URL(url);return [gallery,gallery+'index.html'].includes(u.origin+u.pathname)}catch{return false}
};
async function galleryTab(active=false){
 const tab=(await chrome.tabs.query({url:gallery+'*'})).find(t=>isGallery(t.url));
 if(!tab)return chrome.tabs.create({url:gallery,active});
 if(active){await chrome.tabs.update(tab.id,{active:true});await chrome.windows.update(tab.windowId,{focused:true})}
 return tab;
}
let queue=Promise.resolve();
async function status(id,text,title,ready=false){
 try{await chrome.tabs.sendMessage(id,{type:'huapu-status',text:title,ready})}catch{}
 try{await chrome.action?.setBadgeText({text});await chrome.action?.setTitle({title})}catch{}
}
function enqueue(src,id){
 queue=queue.then(()=>collect(src,id)).catch(e=>status(id,'!',e.message||'读取失败，请刷新两个页面再试',true));
 return queue;
}
chrome.contextMenus.onClicked.addListener((info,tab)=>{
 if(info.menuItemId==='save')enqueue(attachment(info.linkUrl)?info.linkUrl:info.srcUrl,tab?.id);
});
chrome.runtime.onMessage.addListener((msg,sender)=>{
 if(!sender.tab)return;
 if(msg.openGallery)galleryTab(true).then(tab=>chrome.scripting.executeScript({
  target:{tabId:tab.id},world:'MAIN',args:[gallery],func:async base=>{
   if(![base,base+'index.html'].includes(location.origin+location.pathname))return;
   await window.galleryReady;
   if(typeof showOriginalReview==='function')showOriginalReview();
  }
 })).catch(()=>status(sender.tab.id,'!','请手动打开画谱'));
 else if(msg.src)enqueue(msg.src,sender.tab.id);
});
async function collect(src,id){
 if(!attachment(src))throw Error('未找到 Discord 原图链接，请打开附件后重试');
 const url=new URL(src);
 if(url.protocol!=='https:'||!['media.discordapp.net','cdn.discordapp.com'].includes(url.host)||!url.pathname.startsWith('/attachments/'))throw Error('不是受支持的附件');
 url.hostname='cdn.discordapp.com';
 for(const k of ['width','height','quality','format'])url.searchParams.delete(k);
 await status(id,'…','正在读取原图…');
 const response=await fetch(url,{credentials:'omit',redirect:'error',signal:AbortSignal.timeout(25000)}).catch(()=>{throw Error('原图下载失败，请刷新 Discord 后再试')});
 if(!response.ok)throw Error('原图读取失败（'+response.status+'），请刷新帖子更新链接');
 const blob=await response.blob();
 if(blob.size>30*1024*1024)throw Error('原图超过 30 MB，请下载后导入');
 const bytes=new Uint8Array(await blob.arrayBuffer());
 let data='';
 for(let i=0;i<bytes.length;i+=24576)data+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)));
 const choice=await chrome.tabs.sendMessage(id,{type:'huapu-preview',data,mime:blob.type}).catch(()=>null);
 if(choice?.save!==true){
  if(!choice)return status(id,'!','请刷新 Discord 后重试，未送入画谱');
  return status(id,'','已跳过');
 }
 await status(id,'…','正在送入画谱待审…');
 const tab=await galleryTab();
 for(let n=0;n<100;n++){
  const t=await chrome.tabs.get(tab.id);
  if(t.status==='complete'&&isGallery(t.url))break;
  if(n===99)throw Error('画谱加载超时，请先打开画谱再重试');
  await new Promise(r=>setTimeout(r,150));
 }
 const [out]=await chrome.scripting.executeScript({target:{tabId:tab.id},world:'MAIN',args:[gallery,data,blob.type],func:async(base,encoded,type)=>{
  if(![base,base+'index.html'].includes(location.origin+location.pathname)||!window.galleryReady||typeof quickCollect!=='function'||!quickCollect.reviewOnly)return null;
  try{
   const ready=await Promise.race([window.galleryReady.then(()=>true),new Promise(r=>setTimeout(()=>r(false),30000))]);
   if(!ready)return {waiting:true};
   const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
   return await quickCollect([new File([bytes],'original.'+(type==='image/jpeg'?'jpg':'png'),{type:type||'image/png'})]);
  }catch{return {error:true}}
 }});
 if(!out?.result)throw Error('未连接到画谱，请刷新画谱页面后再试');
 const {ok,dup,waiting,error,plain}=out.result;
 if(waiting)throw Error('画谱还在同步，请等待完成后重试');
 if(error)throw Error('画谱处理失败，请检查存储空间和同步状态');
 await status(id,ok?'✓':dup?'=':'!',ok?'已送到图库 → 原图收藏待审核'+(plain?'，无参数，请补填配方':''):dup?'待审区或库内已有相同原图':'未能保存到待审区，请检查图片格式和本机空间',true);
}
