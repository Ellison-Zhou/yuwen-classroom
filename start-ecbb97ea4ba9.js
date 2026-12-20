(() => {
'use strict';
const by=id=>document.getElementById(id), card=by('loadCard'), app=by('webApp');
const title=by('loadTitle'),note=by('loadNote'), progress=by('loadProgress'),reload=by('reloadPage'),entry=by('linkEntry');
let key,identity,started=false;
function problem(h,p,canTry=true,canPaste=false){
 card.hidden=false;app.hidden=true;title.textContent=h;note.textContent=p;
 reload.hidden=!canTry;entry.hidden=!canPaste;progress.hidden=true;
}
reload.onclick=()=>location.reload();
const code=url=>url.match(/(?:#|%23|^)([a-f0-9]{32})(?![a-f0-9])/i)?.[1]?.toLowerCase()||'';
entry.onsubmit=e=>{
 e.preventDefault();const k=code(by('pasteUrl').value.trim());
 if(!k){note.textContent='请复制朋友发来的完整链接或最后 32 位访问码。';return}
 if(k===identity){location.reload();return} location.hash=k;
};
window.addEventListener('hashchange',()=>{if(code(location.href)!==identity)location.reload()});
function readScript(path){
 return new Promise((ok,fail)=>{
 const script=document.createElement('script');script.onload=ok;script.onerror=fail;script.src=path;document.head.appendChild(script)
 })
}
const resources=[["lesson-79dbe7c96684.bin", 589824], ["lesson-9dc23303d9ec.bin", 589824], ["lesson-cea076069cdd.bin", 589824], ["lesson-d4338f4361e4.bin", 589824], ["lesson-36ea116cc450.bin", 589824], ["lesson-1c17a76167c5.bin", 589824], ["lesson-f5530885d55d.bin", 589824], ["lesson-406531f883cc.bin", 589824], ["lesson-d2f1a00731f7.bin", 187421]];
function waitTime(ms){return new Promise(r=>setTimeout(r,ms))}
async function downloadAsset(path,expected,onRead) {
 for(let turn=0;turn<3;turn++){
  const cancel=new AbortController();let timer;
  function resetTimer(){clearTimeout(timer);timer=setTimeout(()=>cancel.abort(),22000)}
  try{
   resetTimer();
   const response=await fetch(path,{credentials:'omit',referrerPolicy:'no-referrer',signal:cancel.signal,cache:turn?'reload':'default'});
   if(!response.ok)throw Error('read');
   let piece;
   if(onRead&&response.body?.getReader){
    const rr=response.body.getReader();piece=new Uint8Array(expected);let pos=0;
    while(true){
     const step=await rr.read();if(step.done)break;
     resetTimer();piece.set(step.value,pos);pos+=step.value.length;onRead(pos);
    }
    if(pos!==expected)throw Error('partial');
   }else piece=new Uint8Array(await response.arrayBuffer());
   if(piece.length!==expected)throw Error('partial');
   if(onRead)onRead(expected);
   return piece
  }catch(err){
   if(turn===2)throw err;
   if(onRead)note.textContent='网络有些慢，正在重新加载未完成的部分。';
   await waitTime(650*(turn+1));
  }finally{clearTimeout(timer)}
 }
}
async function data(resource,bar){
 let bytes;
 if(bar){
  const counts=resources.map(()=>0),all=resources.reduce((n,r)=>n+r[1],0);
  bytes=new Uint8Array(all);let index=0,offset=0;
  const next=async()=>{
   while(index<resources.length){
    const i=index++, [file,size]=resources[i],from=offset;offset+=size;
    bytes.set(await downloadAsset(file,size,n=>{
     counts[i]=n;
     const v=Math.min(92,Math.round(92*counts.reduce((n,k)=>n+k,0)/all));
     if(v>bar.value){bar.value=v;title.textContent='正在加载检索库　'+v+'%'}
    }),from)
   }
  };
  await Promise.all([next(),next(),next()]);
 }else{
  const sizes={"student-3df12319015b.bin": 745598, "teacher-19774601d8ed.bin": 939071};
  bytes=await downloadAsset(resource,sizes[resource])
 }
 return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12)},key,bytes.subarray(12))
}

async function uncompress(buffer){
 if(typeof DecompressionStream==='function'){
  try{return await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}catch{}
 }
 await readScript('inflate.js');
 return new TextDecoder().decode(window.pako.ungzip(new Uint8Array(buffer)));
}
function copyFallback(phAddr){
 const box=by('linkManual');box.hidden=false;const text=by('linkText');text.value=phAddr||location.origin+location.pathname+'#'+identity;
 text.focus();text.select();text.setSelectionRange(0,text.value.length)
}
function wire(){
 if(/MicroMessenger/i.test(navigator.userAgent)){by('linkText').setAttribute('aria-label','请长按复制完整链接');}

 const share=by('copyWebLink');share.hidden=false;
 const addr=location.origin+location.pathname+'#'+identity;
 let timer;
 share.onclick=async()=>{
  try{if(/MicroMessenger/i.test(navigator.userAgent)&&!navigator.clipboard?.writeText){copyFallback();return}await navigator.clipboard.writeText(addr);by('linkManual').hidden=true;
   share.lastElementChild.textContent='已复制';clearTimeout(timer);
   timer=setTimeout(()=>share.lastElementChild.textContent='复制链接',2200)
  }catch{copyFallback()}
 };
 by('hideLink').onclick=()=>{by('linkManual').hidden=true;share.focus()};
 by('linkText').onclick=e=>e.target.select();
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-copy-lesson')||b.hasAttribute('data-copy-exam')){
   const isExam=b.hasAttribute('data-copy-exam');
   const target=b.getAttribute(isExam?'data-copy-exam':'data-copy-lesson');
   const mode=isExam?(target.includes('-')?'q':'paper'):'ph';
   const duo=target==='pairs'||(/^pair[1-9]\d?$/.test(target)&&Number(target.slice(4))<=72);
   const read=target==='read'||(/^read[1-9][0-9]{0,2}$/.test(target)&&Number(target.slice(4))<=144);
   if(isExam){
    if(typeof findExamTarget!=='function'||!findExamTarget(target,mode))return;
   }else if(!read&&!duo&&target!=='new'&&!(/^[1-9]\d{0,2}$/.test(target)&&Number(target)<=144))return;
   const url=location.origin+location.pathname+'?'+mode+'='+target+'#'+identity;
   const label=target==='read'?'复制教师目录链接':read?'复制教师练习链接':mode==='paper'?'复制整卷链接':mode==='q'?'复制本题链接':target==='pairs'?'复制对读目录链接':duo?'复制本组链接':target==='new'?'复制新编目录链接':'复制本篇链接';
   const fallback=()=>{
    copyFallback(url);
    by('linkManual').scrollIntoView({block:'center'});
    by('hideLink').onclick=()=>{by('linkManual').hidden=true;(b.isConnected?b:share).focus()};
   };
   if(!navigator.clipboard?.writeText){fallback();return}
   try{
    navigator.clipboard.writeText(url).then(()=>{
     by('linkManual').hidden=true;
     b.textContent='已复制整库直达链接';
     setTimeout(()=>{if(b.isConnected)b.textContent=label},2100);
    },fallback);
   }catch{fallback()}
   return;
  }
  if(b.id==='webMore'){
   const on=by('tabs').classList.toggle('expanded');
   b.setAttribute('aria-expanded',String(on));b.textContent=on?'收起':'更多'
  }
  if(b.id==='webFilter'){
   const on=by('filterOptions').classList.toggle('expanded');
   b.setAttribute('aria-expanded',String(on));b.textContent=on?'收起':'筛选'
  }
  if(b.hasAttribute('data-view'))by('tabs').classList.remove('expanded')
 },true);
}
window.fetchHandout=async(role)=>{
 if(!['teacher','student'].includes(role))return;
 const b=document.querySelector('#cdCourse [data-cd="courseFile"][data-it="'+role+'"]')||document.activeElement;
 const old=b?.tagName==='BUTTON'?b.innerHTML:null;
 if(old){b.disabled=true;b.textContent='准备 PDF…'}
 try{
  const buf=await data(role==='teacher'?'teacher-19774601d8ed.bin':'student-3df12319015b.bin');
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([buf],{type:'application/pdf'}));
  link.download='写作九课·'+(role==='student'?'学生练习单':'教师讲义')+'.pdf';
  link.target='_blank';link.rel='noopener noreferrer';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),90000)
 }catch{window.alert('讲义未能加载，请检查网络后重试。')}
 finally{if(old){b.disabled=false;b.innerHTML=old}}
};
async function boot(){
 if(started)return;started=true;identity=code(location.href);
 if(!identity){problem('请使用完整的分享链接','链接可能未显示完整。请在微信里长按原消息，选择复制，在这里粘贴整条消息。也可以长按朋友发的二维码，选择识别。',false,true);return}
 if(!window.crypto?.subtle || typeof HTMLDialogElement==='undefined'){
  problem('请用新版浏览器打开','请在微信右上角的菜单中选择在浏览器打开，或把完整链接粘贴到新版浏览器。',false);return
 }
 try{
  key=await crypto.subtle.importKey('raw',Uint8Array.from(identity.match(/../g),x=>parseInt(x,16)),{name:'AES-GCM'},false,['decrypt']);
  const plain=await data(null,progress);progress.value=94;
  title.textContent='正在整理检索目录';note.textContent='正在准备课文、真题和写作素材。';
  window.__library=JSON.parse(await uncompress(plain));progress.value=99;
  await readScript('app-a7b8d2857ed7.js');
  if(!by('out')?.firstElementChild)throw Error('init');
  delete window.__library;wire();card.hidden=true;app.hidden=false;
  // The catalogue is visible before the initial scroll, including in the inline build.
  const params=new URLSearchParams(location.search);
  const route=params.get('ph');
  const keys=['q','paper','ph'].flatMap(k=>params.getAll(k).map(()=>k));
  if(keys.length===1){
    if(keys[0]==='ph'&&route&&typeof openPhilosophyRoute==='function')openPhilosophyRoute(route);
    else if(keys[0]!=='ph'&&typeof openExamRoute==='function')openExamRoute(params.get(keys[0]),keys[0]);
  }
 }catch(e){
  if(e.name==='OperationError')problem('分享链接无法打开','请确认链接完整，或让分享人重新发送最新链接。',true,true);
  else problem('暂时没有加载完成','请检查网络后重试。若在聊天软件中打开，也可以复制完整链接到系统浏览器。')
 }
}
boot();
})();
