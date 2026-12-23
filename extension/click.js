// The source page gets status even when the gallery is running in another tab.
let panel,timer;
function notice(text,ready=false){
 clearTimeout(timer);panel?.remove();
 panel=document.createElement('div');
 panel.style.cssText='position:fixed;z-index:2147483647;right:18px;bottom:64px;max-width:min(390px,85vw);padding:14px 16px;border-radius:14px;background:#262731;color:white;box-shadow:0 6px 30px #0005;font:14px/1.6 system-ui;white-space:pre-wrap;pointer-events:auto';
 panel.setAttribute('role','status');
 panel.textContent='画谱 · '+text;
 if(ready){
  const open=document.createElement('button');
  open.textContent='查看画谱';open.style.cssText='margin-left:12px;color:#cfc7ff;cursor:pointer';
  open.onclick=()=>chrome.runtime.sendMessage({openGallery:true}).catch(()=>notice('请刷新 Discord 后再试'));
  panel.append(open);
 }
 const close=document.createElement('button');
 close.textContent='×';close.style.cssText='margin-left:12px;color:white;cursor:pointer;font-size:18px';close.onclick=()=>panel.remove();
 panel.append(close);document.documentElement.append(panel);
 timer=setTimeout(()=>panel.remove(),ready?14000:30000);
}
chrome.runtime.onMessage.addListener(msg=>{
 if(msg.type==='huapu-status')notice(msg.text,msg.ready);
});
document.addEventListener('click',event=>{
 if(!event.isTrusted||!event.altKey||event.button!==0)return;
 const src=event.target.closest('a[href*="/attachments/"]')?.href||event.target.closest('img')?.src;
 if(!src||!/^https:\/\/(media\.discordapp\.net|cdn\.discordapp\.com)\/attachments\//.test(src))return;
 event.preventDefault();event.stopImmediatePropagation();
 try{chrome.runtime.sendMessage({src}).catch(()=>notice('扩展未连接，请刷新 Discord'))}
 catch{notice('扩展已更新，请刷新 Discord')}
},true);
