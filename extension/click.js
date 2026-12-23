let dismiss;
const paths={star:'M12 2l2.7 6.5 7.3.8-5.5 4.9 1.6 7.3-6.1-3.7-6.1 3.7 1.6-7.3L2 9.3l7.3-.8Z',close:'M6 6l12 12M18 6L6 18',add:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',open:'M5 5h6M5 5v14h14v-6M11 13l9-9m-6 0h6v6'};
const icon=k=>'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
function panel(text,ms,finish=()=>{}){
 dismiss?.();
 const host=document.createElement('div'),root=host.attachShadow({mode:'closed'});
 host.style.cssText='all:initial;position:fixed;z-index:2147483647;right:16px;bottom:48px;pointer-events:auto';
 root.innerHTML=`<style>
 section{width:min(336px,82vw);max-height:75vh;overflow:auto;background:#faf9f6f7;backdrop-filter:blur(18px);color:#25242c;font:14px/1.55 system-ui;padding:16px;border-radius:22px;box-shadow:0 10px 50px #0003;border:1px solid #fff}
 header,footer,button{display:flex;gap:7px;align-items:center}header{font-weight:600;margin-bottom:8px}footer{justify-content:flex-end;margin-top:12px}
 button{cursor:pointer;color:inherit;font:inherit;border:none;background:#ebeaf0;border-radius:24px;padding:7px 14px}header button{margin-left:auto;padding:6px}button:last-child:not(header button){background:#24232c;color:white}button:hover{opacity:.78}
 img{width:100%;height:clamp(96px,24vh,240px);object-fit:contain;border-radius:12px;background:#ebeaf0;margin-bottom:8px}
 p{white-space:pre-wrap;overflow-wrap:anywhere;max-height:17vh;overflow:auto;color:#625f6c;font-size:13px;margin:6px 0}
 </style><section role="status"><header>${icon('star')}画谱 · 原图收藏<button title="关闭并跳过" aria-label="关闭">${icon('close')}</button></header><div></div></section>`;
 const box=root.querySelector('section'),label=root.querySelector('div');
 label.textContent=text;document.documentElement.append(host);
 let ended=false;
 const done=(save=false)=>{if(ended)return;ended=true;clearTimeout(timer);host.remove();finish(save)};
 const timer=setTimeout(()=>done(),ms);dismiss=done;
 root.querySelector('button').onclick=()=>done();
 return {box,label,done,host};
}
function notice(text,ready=false){
 const {box,done}=panel(text,ready?12000:2400);
 if(ready){
  const b=document.createElement('button');b.innerHTML=icon('open')+'查看待审';
  b.onclick=()=>{done();chrome.runtime.sendMessage({openGallery:true}).catch(()=>notice('请刷新 Discord 后再试'))};
  box.append(b);
 }
}
async function preview(msg,reply){
 const bytes=Uint8Array.from(atob(msg.data),c=>c.charCodeAt(0)),blob=new Blob([bytes],{type:msg.mime});
 const url=URL.createObjectURL(blob);
 const {box,label,done,host}=panel('正在检查配方…',25000,save=>{URL.revokeObjectURL(url);reply({save})});
 const img=new Image();img.src=url;label.before(img);
 const meta=await readMeta(bytes.buffer,blob).catch(()=>null);
 if(!host.isConnected)return;
 label.textContent=meta?.prompt?'已读到正面提示词':'未读到配方 · 可收图后手填';
 const p=document.createElement('p');p.textContent=[meta?.prompt,meta?.negative&&'负面 · '+meta.negative].filter(Boolean).join('\n');
 const f=document.createElement('footer');f.innerHTML='<small>25 秒后跳过</small><button>跳过</button><button>'+icon('add')+'收进图库</button>';
 f.children[1].onclick=()=>done();f.lastChild.onclick=e=>{if(e.isTrusted)done(true)};
 box.append(p,f);
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
 if(msg.type==='huapu-status')notice(msg.text,msg.ready);
 if(msg.type==='huapu-preview'){preview(msg,reply).catch(()=>{dismiss?.();reply({save:false})});return true}
});

document.addEventListener('click',event=>{
 if(!event.isTrusted||!event.altKey||event.button!==0)return;
 const src=event.target.closest('a[href*="/attachments/"]')?.href||event.target.closest('img')?.src;
 if(!src||!/^https:\/\/(media\.discordapp\.net|cdn\.discordapp\.com)\/attachments\//.test(src))return;
 event.preventDefault();event.stopImmediatePropagation();
 try{chrome.runtime.sendMessage({src}).catch(()=>notice('扩展未连接，请刷新 Discord'))}
 catch{notice('扩展已更新，请刷新 Discord')}
},true);
