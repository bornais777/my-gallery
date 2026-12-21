document.addEventListener('click',event=>{
  if(!event.isTrusted||!event.altKey||event.button!==0)return;
  const src=event.target.closest('img')?.src;
  if(!src||!/^https:\/\/(media\.discordapp\.net|cdn\.discordapp\.com)\/attachments\//.test(src))return;
  event.preventDefault();event.stopImmediatePropagation();
  chrome.runtime.sendMessage({src});
},true);
