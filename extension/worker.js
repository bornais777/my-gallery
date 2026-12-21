const gallery='https://bornais777.github.io/my-gallery/';
chrome.runtime.onInstalled.addListener(()=>chrome.contextMenus.create({
  id:'save',title:'画谱 · 解析收藏原图',contexts:['image'],
  targetUrlPatterns:['https://media.discordapp.net/attachments/*','https://cdn.discordapp.com/attachments/*']
}));
let queue=Promise.resolve();
async function badge(text,title){
  try{
    await chrome.action?.setBadgeText({text});
    await chrome.action?.setTitle({title});
  }catch{/* 状态提示不可用时继续收藏 */}
}
function enqueue(src){
  queue=queue.then(()=>collect(src)).catch(()=>badge('!','读取失败，请刷新画谱和 Discord，或下载原图后在画谱中解析'));
  return queue;
}
chrome.contextMenus.onClicked.addListener(info=>{if(info.menuItemId==='save')enqueue(info.srcUrl)});
chrome.runtime.onMessage.addListener((msg,sender)=>{if(sender.tab&&msg.src)enqueue(msg.src)});
async function collect(src){
  const url=new URL(src);
  if(url.protocol!=='https:'||!['media.discordapp.net','cdn.discordapp.com'].includes(url.host)||!url.pathname.startsWith('/attachments/'))return;
  url.hostname='cdn.discordapp.com';
  for(const k of ['width','height','quality','format'])url.searchParams.delete(k);
  await badge('…','正在读取原图');
  const response=await fetch(url,{credentials:'omit',redirect:'error'});
  if(!response.ok)throw Error();
  const blob=await response.blob();
  if(blob.size>30*1024*1024)throw Error();
  const bytes=new Uint8Array(await blob.arrayBuffer());
  let data='';
  // 每段长度为 3 的倍数，只有最后一段会出现 Base64 补位。
  for(let i=0;i<bytes.length;i+=24576)data+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)));
  let tab=(await chrome.tabs.query({url:gallery+'*'})).find(t=>[gallery,gallery+'index.html'].includes(t.url));
  if(!tab)tab=await chrome.tabs.create({url:gallery,active:false});
  for(let n=0;n<100;n++){
    const t=await chrome.tabs.get(tab.id);
    if(t.status==='complete'&&[gallery,gallery+'index.html'].includes(t.url))break;
    await new Promise(r=>setTimeout(r,150));
  }
  const [out]=await chrome.scripting.executeScript({target:{tabId:tab.id},world:'MAIN',args:[gallery,data],func:async(base,encoded)=>{
    if(![base,base+'index.html'].includes(location.href)||!window.galleryReady)return null;
    await window.galleryReady;
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    return quickCollect([new File([bytes],'original.png',{type:'image/png'})]);
  }});
  if(!out?.result)throw Error();
  const {ok,dup}=out.result;
  await badge(ok?'✓':dup?'=':'!',ok?'已收藏到画谱':dup?'已收藏过，跳过':'未读到图片参数，未收藏');
}
