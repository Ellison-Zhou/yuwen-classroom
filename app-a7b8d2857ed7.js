
const db=window.__library, $=id=>document.getElementById(id);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const clean=s=>String(s).toLowerCase().replace(/[《》·、，。\s]/g,'').replaceAll('ⅰ','i').replaceAll('ⅱ','ii').replaceAll('ⅲ','iii');
const levels=Object.keys(db.book), names=['逐题检索','默写分项','写作分题','课堂串题','我的选题','卷源与说明','课文目录','试卷目录','题型目录','作文素材目录'], max=10;
let view=6,page=0,picked=new Set(),filtered=[],pr=false;
try {picked=new Set(JSON.parse(localStorage.getItem('gaokao-chinese-2017-26-v1')||'[]'))}catch{}
function opt(a,z){return '<option value="'+esc(a)+'">'+esc(z)+'</option>'}
function sel(id,title,items){$(id).innerHTML=opt('',title)+[...new Set(items)].map(s=>opt(s,s)).join('')}
// The directory, paper list and general search all use one primary classification.
const kn=db.kindIndex, kNames=kn.boards, kAreas=kn.areas;
const kShort=['信息类阅读','文学类阅读','文言阅读','诗歌阅读','默写','语言文字运用','作文'];
const kindOf=r=>kn.types[r.c+'-'+r.base[2]];
const kBoard=r=>kNames[kindOf(r)[0]],kLabel=r=>kShort[kindOf(r)[0]], kTopic=r=>kindOf(r)[2];
const kArea=r=>{let [a,b]=kindOf(r);return kAreas[a][b]};
const kDefault=()=>({a:-2,b:-1,word:'',year:'',paper:'',sc:false,point:'',mode:'',rel:'',part:'',order:'new',p:0});
let kb=kDefault(),kFrom=null,kPrinting=null,kAllOpen=false;
const kSize=12, kNum=n=>Number(n).toLocaleString('en-US');
let rev=null,revOrigin=null,revPrint=null,revScope='one',revMore=0;
const lectures=[],revByTopic=new Map();
function revSetup(){
 const byId=new Map(db.rows.map(r=>[r.id,r]));
 db.review.forEach(([key,how,method,loss,example,ask],n)=>{
  const r=byId.get(key),[a,b,title]=kindOf(r);
  const other=db.rows.filter(x=>x!==r&&kTopic(x)===title).sort((x,y)=>Number(!!x.risk)-Number(!!y.risk)||Number(!x.e)-Number(!y.e)||y.base[0]-x.base[0]||x.i-y.i);
  const g={n,a,b,r,title,how,method,loss,example,ask,other};
  g.focus=kNormal([kArea(r),title].join(' '));
  g.search=kNormal([kBoard(r),kArea(r),title,examTopic(r),label(r),r.base.join(''),how,method,loss,example].join(' '));
  lectures.push(g);revByTopic.set(title,g)
 })
}
function revAt(){
 return revByTopic.get(kb.point)||lectures.find(g=>g.a===kb.a&&(g.b===kb.b||kb.b<0))||lectures[0]
}
function revLaunch(){
 return '<div class="flex rvTools"><button class="stLaunch" data-stopen>十年考情统计 →</button><button class="prim" data-revstart>'+(kb.a<0?'专题复习 · 118 讲':'专题复习 · '+esc(kb.b<0?kShort[kb.a]:kAreas[kb.a][kb.b]))+' →</button>'+(kb.a===-2?'':'<button class="back" data-khome>‹ 题型目录</button>')+'</div>'
}
function revStrip(){
 if(!kb.point&&kb.b<0)return '';
 const gs=kb.point?[revAt()]:lectures.filter(g=>g.a===kb.a&&g.b===kb.b);
 return '<div class="rvStrip screen"><strong>专题复习</strong><div class="flex">'+gs.map(g=>'<button data-rev="'+g.n+'">'+esc(g.title)+'　→</button>').join('')+'</div><small>解题思路 · 答题方法 · 失分点 · 真题精讲</small></div>'
}
const revGroup=g=>lectures.filter(x=>x.a===g.a&&x.b===g.b);
const rvNum=g=>String(g.n+1).padStart(2,'0');
function revPanel(g){
 const r=g.r,group=revGroup(g),nums=group.length,bd=lectures.filter(x=>x.a===g.a);
 return '<header class="rvHead screen"><div class="line"><div class="flex"><button data-revback>‹ 返回'+(stOpen?'考情统计':kb.a===-2?'题型目录':'选题列表')+'</button><h2>专题复习</h2><small>50 个专题 · 118 讲</small></div>'+
 '<input id="rvSearch" type="search" autocomplete="off" placeholder="搜全部讲义，如 炼字、石门阵、借喻" aria-label="搜索专题讲义"></div><div id="rvHits" aria-live="polite"></div>'+
 '<div class="kbTabs">'+kNames.map((t,a)=>'<button data-rev="'+lectures.find(x=>x.a===a).n+'" aria-pressed="'+(a===g.a)+'">'+t+'</button>').join('')+'</div></header>'+
 '<div class="rvFrame"><aside class="rvSide screen"><div class="line"><b>'+kShort[g.a]+'</b><small>'+bd.length+' 讲</small></div>'+
 kAreas[g.a].map((t,b)=>'<details '+(b===g.b?'open':'')+'><summary>'+t+' <small>'+bd.filter(x=>x.b===b).length+'</small></summary>'+bd.filter(x=>x.b===b).map(x=>'<button data-rev="'+x.n+'" aria-pressed="'+(g===x)+'">'+esc(x.title)+'</button>').join('')+'</details>').join('')+
 '</aside><div class="rvCenter"><select class="rvSmall screen" id="rvSmall" aria-label="切换专题讲义">'+kAreas[g.a].map((t,b)=>'<optgroup label="'+esc(t)+'">'+bd.filter(x=>x.b===b).map(x=>'<option value="'+x.n+'" '+(x===g?'selected':'')+'>'+esc(x.title)+'</option>').join('')+'</optgroup>').join('')+'</select>'+
 '<article class="rvNotes"><div class="line rvTop"><div><div class="rvPath">第 '+rvNum(g)+' 讲　/　'+esc(kArea(r))+'</div><h2>'+esc(g.title)+'</h2></div>'+
 '<div class="flex screen">'+desk.compareBtn(r)+desk.planBtn('r'+g.n,'专题组课')+desk.addBtn('r'+g.n,true)+'<button data-rvcopy>复制讲解</button><button class="prim" data-rvstage>课堂投屏</button></div></div>'+
 revSteps(g)+'<div class="line rvSource"><div><b>真题例析</b>　'+esc(label(r))+'</div><div class="flex screen">'+mark(r)+'<button data-kpaper="'+r.i+'">查看同卷</button></div></div>'+
 material(r)+stem(r)+notice(r)+revAsk(g)+revAnalysis(g)+solution(r)+
 '<details class="fold kbLessons"><summary>教材关联与对练建议　·　'+examRefs[r.i].length+' 个教材条目</summary>'+examLinks(r)+'</details>'+
 '<div class="line rvFoot screen"><div>'+showLink(r)+'</div><button data-copy="'+r.i+'">复制原题'+(r.mid?'和材料':'')+'</button></div></article>'+
 '<section id="rvPractice" class="screen">'+revPractice(g)+'</section>'+
 '<div class="rvPrintBar screen"><div><b>打印复习讲义</b><p>学生版保留方法、原题和作答区。教师版另附失分提醒、例析和参考作答。</p></div>'+
 '<div class="flex"><select id="rvScope" aria-label="讲义打印范围"><option value="one">仅本讲</option>'+(g.other.length?'<option value="duo" '+(revScope==='duo'?'selected':'')+'>本讲＋当前再练题</option>':'')+(nums>1?'<option value="area" '+(revScope==='area'?'selected':'')+'>整个专题 · '+nums+' 讲</option>':'')+'</select><button data-rvprint="student">学生版</button><button class="prim" data-rvprint="teacher">教师版</button></div></div>'+
 '<div class="line rvPager screen"><button data-rev="'+(g.n-1)+'" '+(!g.n?'disabled':'')+'>‹ 上一讲</button><button data-revback>返回'+(stOpen?'考情统计':kb.a===-2?'题型目录':'选题列表')+'</button><button data-rev="'+(g.n+1)+'" '+(g.n===lectures.length-1?'disabled':'')+'>下一讲 ›</button></div>'+
 '<p class="rvNote">讲解和失分提醒由题干与参考作答归纳，供课堂讨论。开放题可有多种解法。例题按考点固定选取，不受选题列表的年份或卷别筛选影响。</p></div></div>'
}
function revSteps(g){
 return '<div class="rvSteps"><div><b>01　解题思路</b><p>'+esc(g.how)+'</p></div><div><b>02　答题方法</b><p>'+esc(g.method)+'</p></div></div><div class="rvLoss"><b>常见失分点</b><span>'+esc(g.loss)+'</span></div>'
}
function revAsk(g){
 return '<div class="rvAsk"><b>课堂追问　<small>补充练习</small></b><p>'+esc(g.ask)+'</p></div>'
}
function revAnalysis(g){
 return '<div class="rvAnalysis"><b>'+(g.a===6?'审题与构思示例':'例题拆解')+'　<small>备课整理</small></b><p>'+esc(g.example)+'</p></div>'
}
function revPractice(g){
 if(!g.other.length)return '<p class="rvNote">库中该考点仅收录这道题。可让学生先尝试作答，再依据讲解修改自己的答案。</p>';
 const r=g.other[revMore];
 return '<section class="rvDrill"><div class="line"><b>同考点再练　<small>'+(revMore+1)+' / '+g.other.length+'</small></b><div class="flex">'+(g.other.length>1?'<button data-rvnext>换一题</button>':'')+'<button data-kexact="'+g.r.i+'">查看全部 '+(1+g.other.length)+' 题 →</button></div></div>'+
 '<details class="rvTry"><summary>'+esc(label(r))+'　'+esc(examTopic(r))+'</summary>'+original(r)+'<div class="flex">'+mark(r)+'<button data-kpaper="'+r.i+'">查看同卷</button></div></details></section>'
}
function revSearch(w){
 const chunks=w.trim().split(/\s+/).filter(Boolean).map(kNormal);
 const score=g=>chunks.reduce((sum,t)=>sum+(g.focus.includes(t)?2:0)+(kNormal(examTopic(g.r)).includes(t)?1:0),0);
 return chunks.length?lectures.filter(g=>chunks.every(s=>g.search.includes(s))).sort((x,y)=>score(y)-score(x)||x.n-y.n):[]
}
function revShow(){
 const g=lectures[rev];
 if(revPrint){$('out').innerHTML=revSheet(g,revPrint.teacher,revScope);return}
 $('out').innerHTML=revPanel(g);
 $('rvScope').addEventListener('change',e=>revScope=e.target.value);
 $('rvSmall').addEventListener('change',e=>revGo(+e.target.value));
 $('rvSearch').addEventListener('input',e=>{
  const v=e.target.value.trim(),arr=revSearch(v);
  $('rvHits').innerHTML=!v?'':'<p>'+(arr.length?'找到 '+arr.length+' 讲':'没有匹配讲义，请换个关键词。')+'</p>'+arr.map(x=>'<button data-rev="'+x.n+'"><small>'+kShort[x.a]+' · '+rvNum(x)+'</small> '+esc(x.title)+'</button>').join('')
 });
 $('rvSearch').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){const match=revSearch(e.target.value)[0];if(match)revGo(match.n)}})
}
function revGo(n){
 if(!lectures[n])return;
 if(rev===null)revOrigin=kSnapshot();
 rev=n;revMore=0;revScope='one';render();kJump()
}
function revExit(){const s=revOrigin;rev=revOrigin=null;render();if(s)kRestore(s);else kJump()}
function revStage(g){
 const r=g.r,d=$('stage');
 d.innerHTML='<div class="line stagehead"><b>'+esc(label(r))+'</b><div class="flex"><button data-zoom="-1">缩小</button><button data-zoom="1">放大</button><button class="prim" data-close="1">退出投屏</button></div></div>'+
 '<section class="stagebody rvStage">'+material(r,true)+stem(r)+notice(r)+
 '<details class="fold"><summary>第一步　审题与作答方法</summary><p>'+esc(g.how)+'</p><p>'+esc(g.method)+'</p></details>'+
 '<details class="fold"><summary>第二步　课堂追问</summary>'+revAsk(g)+'</details><details class="fold"><summary>第三步　真题例析与失分提醒</summary>'+revAnalysis(g)+'<p>容易失分的地方　'+esc(g.loss)+'</p></details>'+solution(r)+'</section>';
 d.showModal();d.scrollTop=0
}
async function revCopy(bt,g){
 const s=[kBoard(g.r)+' · '+kArea(g.r)+' · '+g.title,'解题思路　'+g.how,'答题方法　'+g.method,'常见失分点　'+g.loss,'例题　'+label(g.r)+'　'+examTopic(g.r),'课堂追问（补充练习）　'+g.ask,'例题拆解　'+g.example].join('\n\n');
 let ok=false;
 try{await navigator.clipboard.writeText(s);ok=true}catch{
 const ta=document.createElement('textarea');ta.value=s;document.body.appendChild(ta);ta.select();try{ok=document.execCommand('copy')}catch{}ta.remove()}
 bt.textContent=ok?'已复制讲解':'请选中文字复制';setTimeout(()=>bt.textContent='复制讲解',1900)
}
function revSheet(g,teacher,scope){
 const items=scope==='area'?revGroup(g):[g],extra=scope==='duo'?g.other[revMore]:null,used=new Map();
 let keys='',body='';
 const task=(r,i)=>{
  let passage='';
  if(r.mid){if(!used.has(r.mid)){used.set(r.mid,i);passage=material(r,true)}else passage='<p>阅读材料见本讲义第 '+used.get(r.mid)+' 题。</p>'}
  return '<div class="paperq"><h3>'+i+'．'+esc(label(r))+'</h3>'+passage+stem(r)+notice(r)+
   '<div class="rvWrite '+(r.g==='写作'?'rvLong':'')+'">'+(r.g==='写作'?'立意与提纲':'作答与依据')+'</div></div>'
 };
 items.forEach((x,j)=>{
  let h='<h3>'+esc(x.title)+'</h3>';
  body+='<section class="rvPage"><div class="rvTeach">'+h+'<p><b>解题思路　</b>'+esc(x.how)+'</p><p><b>答题方法　</b>'+esc(x.method)+'</p></div>'+task(x.r,j+1)+revAsk(x)+'</section>';
  if(teacher)keys+='<section class="rvPage"><div class="rvTeach"><h3>'+(j+1)+'．'+esc(x.title)+'　·　'+esc(label(x.r))+'</h3><p><b>常见失分点　</b>'+esc(x.loss)+'</p><p><b>真题例析　</b>'+esc(x.example)+'</p></div>'+solution(x.r,true)+'</section>'
 });
 if(extra){body+='<h3>同考点再练</h3>'+task(extra,2);if(teacher)keys+='<h3>2．同考点再练　·　'+esc(label(extra))+'</h3>'+solution(extra,true)}
 return '<div class="printset rvSheet"><h2>'+esc(kBoard(g.r))+' · '+esc(kArea(g.r))+'</h2><p>'+(teacher?'专题复习　教师版 · 讲解为备课整理':'专题复习　姓名 ______________　日期 __________')+'</p>'+body+(teacher?'<section class="answerpage"><h2>例题讲评与参考作答</h2>'+keys+'</section>':'')+'</div>'
}
function revClick(v,bt){
 if('revstart'in v)revGo(revAt().n);
 else if('rev'in v)revGo(+v.rev);
 else if(rev===null)return false;
 else if('revback'in v)revExit();
 else if('rvstage'in v)revStage(lectures[rev]);
 else if('rvcopy'in v)revCopy(bt,lectures[rev]);
 else if('rvnext'in v){
  const g=lectures[rev],old=document.querySelector?.('.rvTry')?.open;
  revMore=(revMore+1)%g.other.length;$('rvPractice').innerHTML=revPractice(g);
  if(old)document.querySelector('.rvTry').open=true;
 }
 else if('rvprint'in v){revPrint={teacher:v.rvprint==='teacher',...kSnapshot()};render();window.print()}
 else return false;
 return true
}

// Count indexed prompts and score units separately. Each unit belongs to one paper.
const sm=db.marks, stYears=Array.from({length:10},(_,i)=>2017+i);
const stSets=new Map(), stKeys=new Map(), stGroups=[],stMap=new Map();
for(const [type,value,ids] of sm.groups)for(const id of ids)stSets.set(id,{type,value,ids,key:ids[0]});
const stScopes={all:'全库 · 各卷合计',national:'全国统一命题卷',new:'新高考Ⅰ、Ⅱ及全国一、二卷',X:'新高考Ⅰ → 全国一卷',Y:'新高考Ⅱ → 全国二卷',old:'全国Ⅰ、Ⅱ、Ⅲ及甲乙卷',sc:'四川用卷',B:'北京卷',T:'天津卷',S:'上海卷',Z:'浙江卷',J:'江苏卷',D:'山东卷（2017）'};
const stMatches=(c,s)=>s==='all'||(s==='sc'?db.route.includes(c):s==='national'?'123AEXY'.includes(c[2]):s==='new'?'XY'.includes(c[2]):s==='old'?'123AE'.includes(c[2]):c[2]===s);
const stYear=c=>db.src[c][0],stEx=r=>r.n==='江苏附加题';
const stDefaults=()=>({scope:'all',extra:true,level:0,board:-1,area:'',search:'',order:'index',metric:'freq',only:'all',focus:'',prior:'mid'});
let st=stDefaults(),stOpen=false,stOrigin=null,stScroll=null,stData=null,stVisible=[];
function stInit(){
 const add=(id,a,b,level,name,n=-1)=>{
  const g={id,a,b,level,name,n,ix:stGroups.length};
  stGroups.push(g);stMap.set(id,g)
 };
 kNames.forEach((name,a)=>{
  add('b'+a,a,-1,0,name);
  kAreas[a].forEach((t,b)=>add('s'+a+'-'+b,a,b,1,t))
 });
 lectures.forEach(g=>add('t'+g.n,g.a,g.b,2,g.title,g.n));
 for(const r of db.rows){
  const [a,b,t]=kindOf(r);stKeys.set(r.id,['b'+a,'s'+a+'-'+b,'t'+revByTopic.get(t).n])
 }
}
const stDec=(n,k=1)=>Number(n.toFixed(k)).toString(), stPct=x=>x==null?'—':stDec(x*100)+'%',stDelta=n=>n==null?'—':(n>0?'+':'')+stDec(n);
const stPeriod=p=>p[0]+'–'+p[2];
function stScore(rows){
 let value=0,plus=0,left=0,extra=0,shared=0,units=0,partial=0;
 const hist={},buckets=new Map();
 function inc(n){value+=n;units++;hist[n]=(hist[n]||0)+1}
 for(const r of rows){
  const gr=stSets.get(r.id);
  if(!gr){inc(sm.pts[r.id]);if(stEx(r))extra+=sm.pts[r.id];continue}
  if(!buckets.has(gr.key))buckets.set(gr.key,[gr,0]);
  buckets.get(gr.key)[1]++
 }
 for(const [gr,n] of buckets.values()){
  if(n===gr.ids.length){
   if(gr.type==='option')inc(gr.value);
   else{shared+=gr.value;value+=gr.value}
  }else if(gr.type==='option'){plus+=gr.value;partial++}
  else left+=n
 }
 return {value,plus,left,extra,shared,units,hist,partial}
}
function stItem(r){
 const g=stSets.get(r.id);if(!g)return sm.pts[r.id]+' 分'+(stEx(r)?' · 附加':'');
 return g.type==='option'?g.value+' 分 · '+g.ids.length+' 选 1':'待拆分 · 组计 '+g.value+' 分'
}
function stPoints(x,den=1){
 if(!den)return '—';
 const fmt=n=>stDec(n/den,den===1?0:2);
 return (x.value===0&&x.left&&!x.plus?'待拆':fmt(x.value)+(x.plus?'–'+fmt(x.value+x.plus):'')+(x.left?'*':''))
}
function stPart(rows,codes){
 const n=codes.length,h=rows.length,cov=new Set(rows.map(r=>r.c)).size;
 return {...stScore(rows),n,h,cov,rate:n?cov/n:null,freq:n?h/n:null}
}
function stCalc(){
 const codes=Object.keys(db.src).filter(c=>stMatches(c,st.scope));
 const rows=db.rows.filter(r=>codes.includes(r.c)&&(st.extra||!stEx(r)));
 const byYear=stYears.map(y=>codes.filter(c=>stYear(c)===y));
 const recent=[2024,2025,2026],before=st.prior==='mid'?[2021,2022,2023]:[2017,2018,2019];
 const pool=new Map(stGroups.map(g=>[g.id,[]]));
 for(const r of rows)for(const id of stKeys.get(r.id))pool.get(id).push(r);
 function summary(list){
  const all=stPart(list,codes),yrs=stYears.map((y,i)=>stPart(list.filter(r=>r.base[0]===y),byYear[i]));
  const period=ys=>stPart(list.filter(r=>ys.includes(r.base[0])),codes.filter(c=>ys.includes(stYear(c))));
  const now=period(recent),pre=period(before);
  const ok=now.n>=3&&pre.n>=3&&[...before,...recent].every(y=>byYear[y-2017].length>0);
  const delta=ok?(now.rate-pre.rate)*100:null;
  const growth=ok?now.freq-pre.freq:null;
  const shift=ok&&!(pre.left||now.left||pre.plus||now.plus)?now.value/now.n-pre.value/pre.n:null;
  const high=all.n>=5&&all.rate>=.30,focus=now.n>=3&&now.rate>=1/3&&recent.every(y=>byYear[y-2017].length>0);
  const rising=ok&&delta>=10-1e-7;
  return {rows:list,all,yrs,now,pre,ok,delta,growth,shift,high,focus,rising}
 }
 const items=stGroups.map(g=>({...g,...summary(pool.get(g.id))}));
 const map=new Map(items.map(x=>[x.id,x]));
 return {codes,rows,byYear,recent,before,items,map,total:summary(rows)}
}
const stRank=(x,y)=>Number(y.focus)-Number(x.focus)||Number(y.high)-Number(x.high)||y.now.cov-x.now.cov||y.all.cov-x.all.cov||y.all.value-x.all.value||x.ix-y.ix;
const stSort={index:(x,y)=>x.ix-y.ix,priority:stRank,coverage:(x,y)=>y.all.cov-x.all.cov||y.all.h-x.all.h,hits:(x,y)=>y.all.h-x.all.h,marks:(x,y)=>y.all.value-x.all.value,trend:(x,y)=>(y.delta??-102)-(x.delta??-102)||stRank(x,y)};
const stLevels=['板块','专题','考点'];
const stPath=x=>[kShort[x.a],x.level>=2?kAreas[x.a][x.b]:''].filter(Boolean).join(' / ');
const stFlags=x=>(x.high?'<em>高频</em>':'')+(x.focus?'<em class="stFocus">复习重点</em>':'')+(x.rising?'<em class="stRise">升温</em>':'');
const stOptions=(data,val)=>Object.entries(data).map(([v,t])=>'<option value="'+esc(v)+'" '+(String(val)===v?'selected':'')+'>'+esc(t)+'</option>').join('');
const stSelect=(id,title,data,val)=>'<label>'+title+'<select id="st'+id+'">'+stOptions(data,val)+'</select></label>';
const stTitles={rate:'试卷覆盖率',freq:'卷均题数',score:'卷均分值'};
const stLink=(x,msg=x.name)=>'<button class="stLink" data-stid="'+x.id+'">'+esc(msg)+'</button>';
function stHist(a){
 return Object.entries(a.hist).map(([k,v])=>k+' 分 × '+v).join('、')+(a.shared?'　整组 '+a.shared+' 分':'')+(a.left?'　'+a.left+' 条待拆':'')+(a.plus?'　选做另计 0–'+a.plus+' 分':'')||'—'
}
const stCount=x=>x.n?x.cov+'/'+x.n:'—';
const stRate=x=>x.n?stCount(x)+' · '+stPct(x.rate):'无样本';
function stHeat(x){
 const val=y=>!y.n?null:st.metric==='score'?y.value/y.n:y[st.metric];
 const max=st.metric==='rate'?1:Math.max(.001,...x.yrs.map(val));
 return '<div class="stHeat">'+x.yrs.map((p,i)=>{
  const v=val(p),lbl=stYears[i]+' 年　'+(p.n?stRate(p)+'，'+p.h+' 题，卷均 '+stPoints(p,p.n)+' 分':'无样本');
  return '<span title="'+lbl+'" aria-label="'+lbl+'" class="'+(v===null?'stNA':'')+'"><i style="height:'+(v?Math.max(6,v/max*100):0)+'%"></i>'+(p.left||p.plus?'•':'')+'</span>'
 }).join('')+'</div>'
}
function stTrend(x){
 const d=st.metric==='rate'?x.delta:st.metric==='score'?x.shift:x.growth;
 return d==null?'<small>—</small>':'<b class="'+(d>1e-7?'stUp':d<-.0000001?'stDown':'')+'">'+(Math.abs(d)<1e-7?'持平':(d>0?'↑ ':'↓ ')+stDec(Math.abs(d),st.metric==='rate'?1:2))+'</b>'
}
function stStatsRow(x){
 const p=x.all;
 return `<tr><td>${x.level?'<small>'+esc(stPath(x))+'</small>':''}${stLink(x)}${x.level?'<div class="stFlags">'+stFlags(x)+'</div>':''}</td><td><b>${p.h}</b><small>${stDec(p.freq,2)} / 卷</small></td><td><b>${stPct(p.rate)}</b><small>${stCount(p)} 套</small></td><td title="${esc(stHist(p))}"><b>${stPoints(p,p.n)}</b><small>共 ${stPoints(p)} 分</small></td><td>${stHeat(x)}</td><td>${stPeriodCell(x.pre)}</td><td>${stPeriodCell(x.now)}</td><td>${stTrend(x)}</td></tr>`
}
function stTable(list){
 const d=stData;
 return `<div class="stScroll"><table class="stTable"><thead><tr><th>${stLevels[list[0]?.level??st.level]} · 点名称看明细</th><th>题次</th><th>覆盖率</th><th>卷均分值</th><th><div class="stHeat stYear">${stYears.map(y=>'<span>'+String(y).slice(2)+'</span>').join('')}</div></th><th>${stPeriod(d.before)}<small>${stTitles[st.metric]}</small></th><th>2024–2026<small>${stTitles[st.metric]}</small></th><th>${st.metric==='rate'?'变动 / 百分点':st.metric==='freq'?'变动 / 题':'变动 / 分'}</th></tr></thead><tbody>${list.map(stStatsRow).join('')}</tbody></table></div>`
}
function stFilter(){
 const w=kNormal(st.search);
 return stData.items.filter(x=>x.level===st.level&&(st.level===0||st.board<0||x.a===st.board)&&(!st.area||st.level!==2||st.area==='s'+x.a+'-'+x.b)&&(!w||kNormal(stPath(x)+x.name).includes(w))&&(st.only==='all'||x[st.only])).sort(stSort[st.order])
}
function stList(){
 stVisible=stFilter();
 return '<div class="line stCaption"><span>共 '+stVisible.length+' 个'+stLevels[st.level]+'　·　年柱显示'+stTitles[st.metric]+(st.metric==='rate'?'，满格为 100%':'，各行按本行峰值缩放')+'。斜纹表示无卷，圆点表示有待拆或跨类选做。</span><span>变动为近三年减对比期</span></div>'+
 (stVisible.length?stTable(stVisible):'<div class="stEmpty">当前条件没有匹配项。<button data-stclear>重置列表筛选</button></div>')
}
const stTeach=[
 '做一组跨材料辨析，让学生在原文圈出对象、范围和条件，再改写错误选项。',
 '用同一篇小说做两问，先找叙述或描写的细节，再解释它怎样改变读者对人物的理解。',
 '先据上下文断句，再译两句。二次订正时分别标出漏译的实词、句式和省略成分。',
 '先逐联说清景与事，再用诗句说明情感怎样转折。用同一意象的另一首诗作比较。',
 '将课内名句按情境交叉抽测。把定位失误和字形错误分开登记，隔两天重默。',
 '让学生在完整语段中修改一句话，并比较改前改后的语义、衔接或语气。',
 '限时写出立意、反方可能提出的问题和两个分论点，下一次训练把其中一段写完整。'
];
function stPlan(){
 const d=stData,points=d.items.filter(x=>x.level===2&&x.all.h);
 const byScore=(x,y)=>y.now.value-x.now.value||stRank(x,y);
 const choices=kNames.map((_,a)=>{
  const arr=points.filter(x=>x.a===a).sort(stRank);
  if(!arr.length)return '';
  const x=arr[0],y=arr.slice(1).filter(z=>z.now.h).sort((p,q)=>Number(q.rising)-Number(p.rising)||byScore(p,q))[0];
  return `<div class="stPlanRow"><b>${kShort[a]}</b><div>${stLink(x)}<small>${stRate(x.all)}${x.now.n?'　近三年 '+stCount(x.now)+' 套':''}</small></div><div>${y?stLink(y):'—'}${y?'<small>'+(y.rising?'覆盖率上升 '+stDec(y.delta)+' 个百分点':'近三年 '+stPoints(y.now)+' 分')+'</small>':''}</div><p>${stTeach[a]}</p></div>`
 });
 return `<details class="stCard stPlan"><summary>高三复习安排建议 <span>每个板块的首练、再练和课堂任务</span></summary>
 <p>一轮先练各板块近三年覆盖面较广的考点，二轮优先加入升温题或分值较高的变式。三轮回到整卷限时练习，按班级错因调整课时。点击考点可选真题和查看讲义。</p>
 <div class="stPlanRow stPlanHead"><b>板块</b><b>首练</b><b>再练</b><b>课堂任务</b></div>${choices.join('')}
 <small>首练依次优先考虑复习重点、高频、近期及全期覆盖卷数。再练优先选近三年升温的其他考点，再按近三年已归入的分值选取。样本不足时仅供选题。</small></details>`
}
function stInsights(){
 const d=stData,pts=d.items.filter(x=>x.level===2&&x.all.h);
 const top=pts.slice().sort(stSort.coverage)[0],up=pts.filter(x=>x.rising).sort(stSort.trend)[0];
 const y=pts.filter(x=>x.delta!=null&&x.delta<=-10+1e-7).sort((p,q)=>p.delta-q.delta)[0];
 const shift=d.items.filter(x=>x.level===0&&x.shift!=null&&Math.abs(x.shift)>.01).sort((x,y)=>Math.abs(y.shift)-Math.abs(x.shift))[0];
 const card=(name,x,body)=>x?'<div><small>'+name+'</small>'+stLink(x)+'<p>'+body(x)+'</p></div>':'';
 const trend=x=>stPct(x.pre.rate)+' → '+stPct(x.now.rate)+'（'+stDelta(x.delta)+' 个百分点）';
 return '<div class="stInsights">'+card('覆盖卷数最多',top,x=>stCount(x.all)+' 套 · 卷均 '+stPoints(x.all,x.all.n)+' 分')+card('覆盖率升幅较大',up,trend)+card('覆盖率降幅较大',y,trend)+card('板块分值变化',shift,x=>'卷均 '+stPoints(x.pre,x.pre.n)+' → '+stPoints(x.now,x.now.n)+' 分')+'</div>'
}
function stScopeHeader(){
 const d=stData,a=d.total.all,topics=d.items.filter(x=>x.level===2),old=d.total.pre;
 return `<div class="stHead stCard"><div class="line"><div class="flex"><button class="screen" data-stback>‹ 返回题型目录</button><h2>十年考情统计</h2><small>2017–2026　·　${esc(stScopes[st.scope])}</small></div>
 <div class="flex screen"><button data-stcsv>导出全层级 CSV</button><button data-stprint>打印当前页</button></div></div>
 <div class="stControls screen">${stSelect('Scope','试卷范围',stScopes,st.scope)}${stSelect('Prior','近三年对比', {mid:'2024–26 对比 2021–23',early:'2024–26 对比 2017–19'},st.prior)}
 ${d.codes.some(c=>c.endsWith('J'))?stSelect('Extra','卷面口径',{yes:'主卷及江苏附加题',no:'只看主卷'},st.extra?'yes':'no'):''}</div>
 <div class="stNumbers"><span><b>${a.n}</b> 套试卷</span><span><b>${kNum(a.h)}</b> 题次</span><span><b>${kNum(a.value-a.extra)}</b> 主卷总分${a.extra?' + '+a.extra+' 附加分':''}</span><span><b>${topics.filter(x=>x.high).length}</b> 高频考点</span><span><b>${topics.filter(x=>x.focus).length}</b> 复习重点</span></div>
 <p>比较 ${stPeriod(d.before)} 的 ${old.n} 套卷与 2024–2026 的 ${d.total.now.n} 套卷。${d.total.ok?'各卷等权，跨地区比较会受卷种变化影响。':'所选范围缺少完整对比年份，变动栏留空。'}${a.left||a.shared?'带 * 的分值仅计可归入部分，天津卷 '+d.rows.filter(r=>sm.pts[r.id]===null).length+' 条仅有组分。':''}${d.codes.includes('23T')?'区间表示跨类别选做。':''}</p></div>`
}
function stRules(){
 return `<details class="stRules stCard"><summary>统计口径、选做题与分值来源 <span>查看逐卷核对表</span></summary>
 <p><b>题次与覆盖率</b>　沿用题型目录的主考点，一条索引只归一个板块、专题和考点。同卷可有多题命中，覆盖率只计算命中卷数占样本卷数的比例。默写各空、同题内并列任务和异本不另加次数。独立列出的备选题各记一次出现，题次与必答题数量可能不同。</p>
 <p><b>试卷范围</b>　统计仅限库内收录。全国统一命题卷含原全国Ⅰ、Ⅱ、Ⅲ、甲乙卷和新高考Ⅰ、Ⅱ及后续全国一、二卷。四川按库内用卷路径逐年选一套。地区卷只计该地单独命名的卷。年份未收录用斜纹标示，已收录但未考记 0。统计页有独立的卷种及年段选择，不沿用选题页的关键词限制。</p>
 <p><b>卷均分值</b>　该项可归入的卷面总分除以样本卷数，含未考的卷，保留至多两位小数。卷面满分不代表学生实得分。江苏主卷每套 160 分，附加题另 40 分，其余主卷 150 分。北京微写作三选一计 10 分，作文二选一计 50 分。天津 2023、2026 年拆列的二选一分别计 4、6 分。跨类选做显示最低到最高可能值，各行上限不可相加。</p>
 <p><b>分值依据</b>　按卷面、参考答案与可核实的题组小计整理，个别网络版题号或分值有出入。分值跟随本库索引，按整题计，未将大题分平摊。天津 2022、2023 年第 12–14 条合计 19 分、第 16–20 条合计 22 分。天津 2024 年第 12–14、16–22 条合计 51 分。仅在完整命中该组时加组分，部分命中记 * 或待拆，已计分值为下限。不能比较的分值变化显示横线。</p>
 <p><b>标记依据</b>　“高频”为所选范围至少 5 套且全期覆盖率 ≥ 30%。“复习重点”为近三年每年有样本，且三年合计覆盖率 ≥ 1/3。“升温”为近三年覆盖率比对比期至少提高 10 个百分点。比较要求两段各三年都有卷。均按未四舍五入的数据判断。这些是排课参考阈值，不能据此预测下一年。分值或频次排序平手时沿用目录顺序。</p>
 <div class="stLedger">${stData.codes.slice().reverse().map(c=>stPaper(c)).join('')}</div></details>`
}
function stPaper(c){
 const rows=stData.rows.filter(r=>r.c===c),a=stScore(rows),src=db.src[c],more=sm.more[c];
 const notes={'19B':'第 12 题部分转录本标 5 分。按答案第二大题 26 分扣除第 7–11 题 19 分，取 7 分，与《论语》专题题面一致。','20S':'第 2 题库内转录作 3 分，按校对版楹联题 2 分计。','22Y':'语用题分值按题面，部分转载的答案标分不同。','23A':'文言四题按 19 分计，部分版本的栏目总分有误。','25T':'按各题分值相加。诗歌两条合计 9 分，个别版本第四组小计与各题合计不一致。','26S':'网络收集版，分值按对应题序整理。'};
 const sources=[...new Set([src[4],src[5],db.aux[c],...more].filter(u=>typeof u==='string'&&/^https?:/.test(u)))];
 return '<details><summary>'+esc(examName(c))+'　·　'+rows.length+' 题次　·　'+(a.value-a.extra)+' 分'+(a.extra?' + '+a.extra+' 附加分':'')+(a.shared?'　含题组分':'')+'</summary><p>'+sources.map((url,i)=>link(url,i?'对照 '+i:'试卷来源')).join('　')+'　'+esc(notes[c]||src[6]||'')+'</p><div class="stEvidence">'+rows.map(r=>'<button title="'+esc(kTopic(r))+'" data-stq="'+r.i+'">第 '+r.base[2]+' 条 · '+stItem(r)+'</button>').join('')+'</div></details>'
}
function stBoard(){
 const boards={'-1':'全部板块'};kNames.forEach((s,i)=>boards[i]=s);
 const areas={'':'全部专题'};stData.items.filter(x=>x.level===1&&x.a===st.board).forEach(x=>areas[x.id]=x.name);
 return stInsights()+stPlan()+stCompare()+`<section class="stCard"><div class="line"><div class="kbTabs">${['七大板块','50 个专题','118 个考点'].map((s,i)=>'<button data-stlevel="'+i+'" aria-pressed="'+(st.level===i)+'">'+s+'</button>').join('')}</div>
 <div class="stControls screen">${stSelect('Metric','年柱与变动',stTitles,st.metric)}${stSelect('Order','排序',{index:'目录顺序',priority:'复习优先',coverage:'覆盖率从高到低',hits:'题次从多到少',marks:'已计分值从高到低',trend:'覆盖率升幅'},st.order)}</div></div>
 ${st.level?'<div class="stControls screen">'+stSelect('Board','筛选',boards,st.board)+(st.level===2&&st.board>=0?stSelect('Area','专题',areas,st.area):'')+stSelect('Only','标记',{all:'所有条目',high:'高频',focus:'复习重点',rising:'升温'},st.only)+'<input type="search" id="stSearch" placeholder="查考点或专题，如 断句" aria-label="查考点或专题" value="'+esc(st.search)+'"><button data-stclear>清空筛选</button></div>':''}
 <div class="stLegend"><em>高频</em>全期覆盖 ≥ 30%（至少 5 套） <em class="stFocus">复习重点</em>近三年覆盖 ≥ 1/3 <em class="stRise">升温</em>覆盖提升 ≥ 10 个百分点</div>
 <div id="stList">${stList()}</div></section>`
}
function stProfile(x){
 const p=x.all,d=stData;
 const comp=stDiff(x);
 const hist=Object.entries(p.hist).map(([n,count])=>'<div class="stBin"><span>'+n+' 分</span><div><i style="width:'+count/p.units*100+'%"></i></div><b>'+count+' 次</b><small>'+stPct(count/p.units)+'</small></div>').join('');
 const sub=d.items.filter(z=>z.level===x.level+1&&z.a===x.a&&(x.level===0||z.b===x.b)).sort(stRank);
 const order=x.rows.slice().sort((r,s)=>s.base[0]-r.base[0]||r.i-s.i);
 const active=order[0],g=lectures[x.n];
 const follow=x.level===2?'<div class="stTask"><p><b>课堂切入</b>　'+esc(g.how)+'</p><p><b>防失分</b>　'+esc(g.loss)+'</p></div>':'<p class="stTask"><b>训练建议</b>　'+stTeach[x.a]+'</p>';
 const missing=p.left?'另有 '+p.left+' 条分值待拆。':'';
 const pick=p.plus?'另有跨类选做 0–'+p.plus+' 分。':'';
 const shared=p.shared?'另含 '+p.shared+' 分按整组计。':'';
 const dist=hist||'<p>本项没有可单独统计的分值记录。</p>';
 const classify=`<div class="stCard"><div class="line"><div class="flex screen"><button data-streturn>‹ 返回统计列表</button>${x.level?stLink(d.map.get('b'+x.a)):''}${x.level===2?stLink(d.map.get('s'+x.a+'-'+x.b)):''}</div>
 <div class="flex screen">${active?'<button data-stq="'+active.i+'">看最近真题</button>':''}${g?'<button class="prim" data-rev="'+g.n+'">方法与例题精讲 →</button>':''}</div></div>
 <div class="stTitle"><h2>${esc(x.name)}</h2>${stFlags(x)}</div>
 <p><b>${p.h} 题次 · ${stCount(p)} 套 · 覆盖 ${stPct(p.rate)} · 共 ${stPoints(p)} 分 · 卷均 ${stPoints(p,p.n)} 分</b></p>
 <p>${comp}</p>${follow}</div>`;
 const parts=x.yrs.map((v,i)=>`<tr><td>${stYears[i]}</td><td>${stCount(v)}</td><td>${stPct(v.rate)}</td><td>${v.n?v.h:'—'}</td><td>${v.n?stDec(v.freq,2):'—'}</td><td>${v.n?stPoints(v):'—'}</td><td>${stPoints(v,v.n)}</td><td>${stHist(v)}</td></tr>`);
 const lines=[...new Set(order.map(r=>r.c))].map(c=>{
  const rr=order.filter(r=>r.c===c),s=stScore(rr);
  return '<details><summary>'+esc(examName(c))+'　·　'+rr.length+' 题次　·　'+stPoints(s)+(stPoints(s)==='待拆'?'':' 分')+'</summary>'+rr.map(r=>'<div class="line stQ"><div><b>第 '+r.base[2]+' 条　'+esc(kTopic(r))+'</b>　'+stItem(r)+'<small>'+esc(examTopic(r))+'</small></div><div class="flex"><button data-stq="'+r.i+'">原题与答案</button><button data-kpaper="'+r.i+'">查看同卷</button>'+mark(r)+'</div></div>').join('')+'</details>'
 }).join('');
 return classify+`<div class="stProfile"><section class="stCard"><h3>单题分值分布</h3>${dist}<small>以 ${p.units} 个独立计分项为分母，完整的选做组只计一次。${shared}${missing}${pick}</small></section>
 <section class="stCard"><h3>逐年考查情况</h3><div class="stScroll"><table class="stTable stAnnual"><thead><tr><th>年份</th><th>命中 / 卷</th><th>覆盖率</th><th>题次</th><th>卷均题次</th><th>总分值</th><th>卷均分值</th><th>分值 × 次数</th></tr></thead><tbody>${parts.reverse().join('')}</tbody></table></div></section></div>
 ${sub.length?'<section class="stCard"><div class="line"><h3>'+stLevels[x.level+1]+'明细 · 按复习优先顺序</h3><small>年柱与变化均显示'+stTitles[st.metric]+'</small></div>'+stTable(sub)+'</section>':''}
 <section class="stCard stLedger screen"><h3>对应真题 · ${p.cov} 套卷</h3><p>点击卷名选题。分值跟随本库索引，可在同卷中核对底本题号。</p>${lines||'所选范围没有对应题目。'}</section>`
}
function stCSV(){
 const d=stData,head=['卷种','包含江苏附加题','层级','板块','专题','具体考点','年份或比较期','样本卷数','覆盖卷数','覆盖率','题次','卷均题次','已计分值下限','其中附加分','其中组分','另有选做上限','待拆条数','卷均已计分值下限','分值分布','全期高频','近三年复习重点','升温','覆盖变化百分点','卷均题次变化','卷均分值变化'];
 const out=[head],num=(v,n=2)=>v==null?'':stDec(v,n);
 for(const x of d.items){
  const a=[stScopes[st.scope],st.extra&&d.codes.some(c=>c.endsWith('J'))?'是':'否',stLevels[x.level],kNames[x.a],x.b<0?'':kAreas[x.a][x.b],x.level===2?x.name:''];
  const entries=[['2017–2026',x.all],[stPeriod(d.before),x.pre],['2024–2026',x.now],...x.yrs.map((s,i)=>[stYears[i],s])];
  for(const [period,s] of entries){
   const all=s===x.all;
   out.push([...a,period,s.n,s.n?s.cov:'',s.n?stPct(s.rate):'',s.n?s.h:'',num(s.freq),...[s.value,s.extra,s.shared,s.plus,s.left].map(v=>s.n?v:''),s.n?num(s.value/s.n):'',stHist(s),...(all?[x.high?'是':'',x.focus?'是':'',x.rising?'是':'',num(x.delta),num(x.growth),num(x.shift)]:Array(6).fill(''))])
  }
 }
 return '\uFEFF'+out.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
}
function stDownload(){
 const el=document.createElement('a'),url=URL.createObjectURL(new Blob([stCSV()],{type:'text/csv;charset=utf-8'}));
 el.href=url;el.download='语文考情_2017-2026_'+stScopes[st.scope]+(st.extra?'':'_主卷')+'.csv';document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function stShow(){
 stData=stCalc();
 $('out').innerHTML='<div id="stRoot">'+stScopeHeader()+(st.focus?stProfile(stData.map.get(st.focus)):stBoard())+stRules()+'</div>';
 for(const [name,parse] of [['Scope',String],['Prior',String],['Extra',v=>v==='yes'],['Metric',String],['Order',String],['Board',Number],['Area',String],['Only',String]]){
  $('st'+name)?.addEventListener('change',e=>{
   st[name.toLowerCase()]=parse(e.target.value);
   if(name==='Board')st.area='';
   stShow()
  })
 }
 $('stSearch')?.addEventListener('input',e=>{st.search=e.target.value;$('stList').innerHTML=stList()})
}
function stClear(){
 Object.assign(st,{board:-1,area:'',only:'all',search:''})
}
function stClick(v){
 if('stopen'in v){
  stOrigin=kSnapshot();stOpen=true;st=stDefaults();
  if(kb.sc)st.scope='sc';
  if(kb.a>=0){
   st.level=kb.point?2:kb.b>=0?1:0;st.board=kb.a;st.metric=st.level?'rate':'freq';
   st.focus=kb.point?'t'+revAt().n:kb.b>=0?'s'+kb.a+'-'+kb.b:'b'+kb.a
  }
  stScroll=null;render();kJump()
 }else if('stback'in v){stOpen=false;render();if(stOrigin)kRestore(stOrigin);else kJump()}
 else if(!stOpen)return false;
 else if('stlevel'in v){st.level=+v.stlevel;st.metric=st.level?'rate':'freq';stClear();st.order=st.level?'priority':'index';stShow()}
 else if('stclear'in v){stClear();stShow()}
 else if('stid'in v){if(!st.focus){stScroll=kSnapshot();const box=document.querySelector?.('#stList .stScroll');if(box)stScroll.box=[box.scrollTop,box.scrollLeft]}st.focus=v.stid;stShow();kJump()}
 else if('streturn'in v){st.focus='';stShow();if(stScroll){kRestore(stScroll);const box=document.querySelector?.('#stList .stScroll');if(box&&stScroll.box){box.scrollTop=stScroll.box[0];box.scrollLeft=stScroll.box[1]}}else kJump()}
 else if('stq'in v)stage(db.rows[+v.stq]);
 else if('stcsv'in v)stDownload();
 else if('stprint'in v)window.print();
 else return false;
 return true
}

// Compare changes in the prompts themselves. Only display sequences represented in the chosen sample.
const stPairs={
 X:[
 [4,5,'从根据上下文还原一个问题，到围绕科考计划设计两个新问题。让学生给每个追问标出材料依据，检查是否与首问重复。'],
 [9,9,'从用作者观点解释作品，到补写列文的举动和心理。先找原文动作与心理的对应关系，再写 60–100 字，检查能否自然接上后文。'],
 [14,14,'从概括崔述的观点并作评价，到筛选贾思勰没有收录的内容。先辨清“概括并谈认识”和“列出”分别要求几步。'],
 [16,16,'从赏析尾联的情感，到比较歌词和古诗怎样写风。保留逐句找依据的训练，再加一问，哪些景物能让读者感受到无形的风？'],
 [17,17,'末组由看图配句转为举出古代散文中写风的名句。积累时给名句同时标注文体和意象，抽查时加入文体限制。'],
 [21,21,'从说明剪纸的构图、谐音和寓意，到为“出片”整理两个义项并造句。都要求给出解释和证据，可先让同桌检查例句能否区分两个义项。'],
 [23,22,'从联系多段文学材料立意，到写成长中对一个词的理解变化。先列出“原先怎样理解、经历了什么、如今怎样理解”，再检查经历与词义变化的联系。']
 ],
 Y:[
 [3,3,'从选择最恰当的标题，到按字数限制补全关于廊桥的问答。把选项遮住，让学生先自己概括，再压缩成适合填入的短句。'],
 [9,9,'从给观棋者和王太的笑写评点，到辨认与选文思想倾向、艺术风格相近的片段。要求判断后补写一句理由，让风格判断落到具体词句。'],
 [14,14,'从分别概括两类“孝”的内涵，到列出《齐民要术》没有收录的内容。用两栏表整理对象和条件，重点复查否定范围。'],
 [16,16,'两年都考双诗比较。前一年分别分析思想境界，后一年兼顾时代气象的相同与情感的差异。训练时先根据题干确定比较维度。'],
 [17,17,'末组由图画联想改为写出马与军事相关的诗词。除意象外，再核验句子的主题和使用情境。'],
 [21,18,'从找出两处有错别字的词语，到改正三个成语。让学生把错字放回语境，用成语本义解释正确的写法。'],
 [23,23,'从围绕“梦”联想，到用日月、江河的比喻思考困境与根本。先用一句话说清喻体与现实问题的对应关系，再选事例。']
 ]
};
function stCompare(){
 const streams=['X','Y'].filter(s=>['25','26'].every(y=>stData.codes.includes(y+s)));
 if(!streams.length)return '';
 const byid=new Map(stData.rows.map(r=>[r.id,r]));
 const q=r=>'<button data-stq="'+r.i+'">'+r.base[0]+' 第 '+r.base[2]+' 题 · '+sm.pts[r.id]+' 分</button>';
 return '<details class="stCard stPairs"><summary>命题变化对读 <span>2025 与 2026 年全国卷 · 同一板块怎样换问法</span></summary><p>以下只比较所选样本内相邻两年的具体题目。点击题号核对原文，结合十年数据判断是否值得增加课时。</p>'+
 streams.map(s=>'<h3>全国'+(s==='X'?'一':'二')+'卷</h3>'+stPairs[s].map(([i,j,t],a)=>{
   const x=byid.get('25'+s+'-'+i),y=byid.get('26'+s+'-'+j),v=['25','26'].map(z=>stData.map.get('b'+a).rows.filter(r=>r.c===z+s));
   return '<div class="stPair"><div><b>'+kShort[a]+'</b><small>板块 '+v.map(rs=>rs.length+' 题 '+stScore(rs).value+' 分').join(' → ')+'</small></div><p>'+t+'</p><div>'+q(x)+q(y)+'</div></div>'
 }).join('')).join('')+'</details>'
}
function stPeriodCell(p){
 const count=st.metric==='rate'?stCount(p):p.h+' 题 / '+p.n+' 卷';
 const main=!p.n?'—':st.metric==='rate'?stPct(p.rate):st.metric==='freq'?stDec(p.freq,2):stPoints(p,p.n);
 return main+'<small>'+(p.n?count:'无样本')+'</small>'
}
function stDiff(x){
 if(!x.ok)return '当前卷种缺少完整的三年对比期，请结合各年样本量阅读。';
 const describe=(a,b,unit)=>a===b?'均为 '+a+unit:'由 '+a+unit+' 变为 '+b+unit;
 const score=x.shift==null?'两期卷均分值分别为 '+stPoints(x.pre,x.pre.n)+' 和 '+stPoints(x.now,x.now.n)+' 分，涉及选做或待拆分值':'卷均分值'+describe(stPoints(x.pre,x.pre.n),stPoints(x.now,x.now.n),' 分');
 return stPeriod(stData.before)+' 与 2024–2026 相比，覆盖率'+describe(stPct(x.pre.rate),stPct(x.now.rate),'')+'，卷均题数'+describe(stDec(x.pre.freq,2),stDec(x.now.freq,2),' 题')+'，'+score+'。'
}

function kInfo(){
 return '<details class="kbInfo"><summary>分类与计数说明</summary><div><p>按每道题的主要作答任务归入一个板块和一个专题。综合题保留完整题面，选做、附加题及地区异卷沿用原卷索引。不同板块可能共用一则材料。</p>'+
 '<p>整本书阅读按作品性质归类。《乡土中国》的阅读价值题归信息类文本阅读，小说、戏剧等名著题归文学类文本阅读。独立的文学文化常识题归语言文字运用，结合文言篇章考查的文化常识归文言阅读。</p>'+
 '<p>默写按整题归类，含看图配句的单列，含其他开放情境的归入“含开放情境”。作文含微写作，材料作文按主要立意角度细分。默写的 290 个分项及作文的 121 个任务随原题查看，不重复计入题数。</p>'+
 '<p>题型目录内有 118 讲专题复习。每讲选一题演示，可逐步投屏审题方法与解析，也可按单讲或专题打印。失分提醒依据题干和参考作答整理，不代表阅卷统计。2020 年新高考Ⅰ卷第 21 至 23 题的参考内容已按题意校订。2023 年北京卷第 11 题引文中的“已”按《论语》校为“己”。课堂追问由备课者补充。</p><p>命题形式、专题及考点用于备课检索。教材关联中，“教学迁移”表示可借课文对练。卷中引文或选项需要结合题面辨析。</p></div></details>'
}
function kNormal(w){return clean(String(w).normalize('NFKC')).replace(/[“”"（）()]/g,'').replace(/(全国|新高考|新课标)(iii|ii|i|一|二|三)/g,(_,a,b)=>a+({i:1,ii:2,iii:3,一:1,二:2,三:3}[b]))}
function kSetup(){
 for(const r of db.rows){
  const [a,b,t]=kindOf(r);
  const kw=[kNames[a],kAreas[a][b],t,r.mode,...(r.mode==='选项辨析'?['选择题','客观题']:['表达与分析','翻译','名著简答','释义'].includes(r.mode)?['主观题','简答题']:[]),...examRefs[r.i].map(z=>z.point)];
  if(a===4&&r.detail.some(d=>d[2]==='开放情境'))kw.push('开放式默写','开放性默写');
  if(a===4&&hasExtra(r))kw.push('异卷','多版本');
  if(a===2)kw.push('文言文阅读');
  if(a===3)kw.push('诗歌鉴赏','古诗词');
  if(a===5)kw.push('语用');
  r.match+='|'+clean(kw.join('|'));
  r.kSearch=kNormal([r.match,examName(r.c),r.base[0]+r.base[1],...kw].join('|'));
 }
}
function kMatch(){
 const words=kb.word.trim().split(/\s+/).filter(Boolean).map(kNormal);
 return db.rows.filter(r=>(!kb.year||r.base[0]==kb.year)&&(!kb.paper||r.base[1]===kb.paper)&&(!kb.sc||db.route.includes(r.c))&&words.every(w=>{
  const n=/^第(\d+)题$/.exec(w);return n?+n[1]===r.base[2]:r.kSearch.includes(w)
 }))
}
function kNarrow(r){
 if(kb.mode&&r.mode!==kb.mode)return false;
 if(kb.rel==='direct'&&!r.r.length||kb.rel==='train'&&!examRefs[r.i].some(z=>!z.dir))return false;
 if(kb.rel==='explain'&&!r.e||kb.rel==='note'&&r.e)return false;
 if(kb.part==='variant'&&!hasExtra(r))return false;
 if(kb.part&&kb.part!=='variant'&&!r.detail.some(d=>d[2]===kb.part))return false;
 return true
}
function kList(base=kMatch()){
 return base.filter(r=>(kb.a<0||kindOf(r)[0]===kb.a)&&(kb.b<0||kindOf(r)[1]===kb.b)&&(!kb.point||kTopic(r)===kb.point)&&kNarrow(r))
  .sort((u,v)=>(kb.order==='old'?1:-1)*(u.base[0]-v.base[0])||u.i-v.i)
}
function kTally(list){
 const counts=kAreas.map(arr=>arr.map(()=>0));
 list.forEach(r=>{const [i,j]=kindOf(r);counts[i][j]++});return counts
}
function kCount(list){return kNum(list.length)+' 道题　·　'+new Set(list.map(r=>r.c)).size+' 套卷'}
function kAreaBtns(a,counts){
 return kAreas[a].map((t,b)=>'<button data-karea="'+a+','+b+'" '+(counts[b]?'':'disabled')+' aria-pressed="'+(kb.a===a&&kb.b===b)+'"><span>'+t+'</span> <b>'+counts[b]+'</b></button>').join('')
}
function kStart(base,counts){
 return '<div class="line kbTotal"><b>'+kCount(base)+'</b><button data-kboard="-1" class="prim" '+(base.length?'':'disabled')+'>查看全部匹配题目 →</button></div>'+
 (!base.length?kEmpty():'<div class="kbTitles"><b>板块</b><span>点击专题直接选题　·　数字为匹配题数</span></div><div class="kbDirectory">'+kNames.map((n,a)=>{
  const num=counts[a].reduce((x,y)=>x+y,0);
  return '<section class="kbRow"><button class="kbEntry" data-kboard="'+a+'" '+(num?'':'disabled')+'><span class="kbOrd">0'+(a+1)+'</span><span><strong>'+n+'</strong><small>'+num+' 道题　<span>查看全部 →</span></small></span></button><div class="kbAreas">'+kAreaBtns(a,counts[a])+'</div></section>'
 }).join('')+'</div>')+kInfo()
}
function kEmpty(){return '<div class="empty">没有符合这些条件的题目。 <button data-kclear>清除筛选</button></div>'}
function kMenu(){
 const ph='搜考点、课文、题干或材料，可用空格组合';
 const y=examYears.map(v=>[v,v+' 年']), paper=[...new Set(examList.map(x=>x.title))].map(v=>[v,v]);
 return '<section class="home kbMenu"><div class="line"><div><h2>'+(kb.a===-2?'按题型备课':(kb.a===-1?'全部题目':kNames[kb.a]))+'</h2><p class="muted">'+(kb.a===-2?'按板块选题和查讲义。进入十年考情统计，比较频次、分值和复习重点。':'点题目展开原题和讲解。可以跨卷选题，在“我的选题”中合并打印。')+'</p></div>'+
 revLaunch()+'</div>'+
 '<div class="kbBase"><input type="search" aria-label="题型库搜索" id="kWord" value="'+esc(kb.word)+'" placeholder="'+ph+'">'+choice('kYear','全部年份',kb.year,y)+choice('kPaper','全部卷别',kb.paper,paper)+
 '<label><input type="checkbox" id="kSC" '+(kb.sc?'checked':'')+'> 只看四川所用卷型</label><button data-kclear>清除筛选</button></div></section>'
}
function kOpts(rows,key){
 const map=new Map();
 for(const r of rows){const tag=key(r);map.set(tag,(map.get(tag)||0)+1)}
 return [...map].sort((x,y)=>y[1]-x[1]).map(([t,n])=>[t,t+' · '+n])
}
function kSub(base,counts){
 const a=kb.a, list=base.filter(r=>a<0||kindOf(r)[0]===a);
 const subs=list.filter(r=>kb.b<0||kindOf(r)[1]===kb.b);
 const tabs=['全部',...kNames].map((t,i)=>'<button data-kboard="'+(i-1)+'" aria-pressed="'+(i-1===a)+'">'+t+' <b>'+(i===0?kNum(base.length):counts[i-1].reduce((x,y)=>x+y,0))+'</b></button>').join('');
 const modes=kOpts(subs,r=>r.mode), points=kOpts(subs,kTopic);
 const keep=(array,s)=>{if(s&&!array.some(x=>x[0]===s))array.push([s,s+' · 0']);return array};
 return '<section class="kbSub"><div class="kbTabs">'+tabs+'</div>'+
 (a>=0?'<div class="kbAreas"><button data-karea="'+a+',-1" aria-pressed="'+(kb.b===-1)+'">全部专题 <b>'+list.length+'</b></button>'+kAreaBtns(a,counts[a])+'</div>':'')+
 '<div class="kbRefine">'+choice('kFocus','全部具体考点',kb.point,keep(points,kb.point))+choice('kMode','全部作答形式',kb.mode,keep(modes,kb.mode))+
 choice('kRelation','全部关联与讲解',kb.rel,[['direct','卷中涉及教材'],['train','有迁移练习'],['explain','有解析或补析'],['note','有讲解提示']])+
 (a===4?choice('kPart','全部默写分项',kb.part,[['五册收录','含五册收录篇目'],['五册篇目外','含五册外篇目'],['开放情境','含开放题（含看图）'],['variant','含地区异卷']]):'')+
 choice('kOrder','从近到远',kb.order,[['old','从早到晚']])+'</div></section>'
}
function kPageRows(){return filtered.slice(kSize*kb.p,kSize*(kb.p+1))}
function kPager(n){
 if(n<=kSize)return '';
 const pages=Math.ceil(n/kSize);
 return '<div class="pager kbPager"><button data-kpg="0" '+(!kb.p?'disabled':'')+'>首页</button><button data-kpg="'+(kb.p-1)+'" '+(!kb.p?'disabled':'')+'>上一页</button>'+
 '<select aria-label="按页跳转" id="kPage">'+Array.from({length:pages},(_,j)=>'<option value="'+j+'" '+(kb.p===j?'selected':'')+'>'+(j+1)+' / '+pages+'</option>').join('')+'</select>'+
 '<button data-kpg="'+(kb.p+1)+'" '+(kb.p===pages-1?'disabled':'')+'>下一页</button><button data-kpg="'+(pages-1)+'" '+(kb.p===pages-1?'disabled':'')+'>末页</button></div>'
}
function kDetails(r){
 return '<div class="kbDetail">'+original(r)+'<details class="fold kbLessons"><summary>教材关联与对练建议　·　'+examRefs[r.i].length+' 个教材条目</summary>'+examLinks(r)+'</details>'+
 '<footer><div>'+showLink(r)+(db.aux[r.c]&&db.aux[r.c]!==db.src[r.c][5]?'　'+link(db.aux[r.c],'校对卷面'):'')+'</div><button data-kexact="'+r.i+'">练同考点</button></footer></div>'
}
function kCard(r){
 const i=r.i, src=examLabel(r), tags=examRefs[i], info=examTopic(r),title=kTopic(r);
 const desc=tags.map(z=>'<span class="kbLinkGroup">'+examRelTag(z.kind)+examLesson(z,r.i)+'</span>').join('');
 const extra=r.g==='写作'||r.g==='名篇默写'?'<span class="kbExtra">'+r.detail.length+' 个'+(r.g==='写作'?'任务':'分项')+'</span>':'';
 return '<article class="card kbCard" id="kR'+i+'"><div class="line"><span class="qid">'+esc(label(r))+(src?'　'+esc(src):'')+'</span><div class="flex"><button data-rev="'+revByTopic.get(title).n+'">解题方法</button><button data-kpaper="'+i+'">查看同卷</button>'+mark(r)+'</div></div>'+
 '<div class="kbTags">'+(kb.a<0?badge(kBoard(r)):'')+badge(kArea(r),'cool')+badge(stItem(r),'warm')+(kArea(r)===r.mode?'':badge(r.mode))+extra+(r.rel==='五册篇目外'?badge('指定篇目在五册外','warm'):'')+'</div>'+
 '<details class="kbQuestion" '+(kAllOpen?'open':'')+'><summary><span><strong>'+esc(title)+'</strong><span>'+esc(info)+'</span></span><span class="kbArrow"></span></summary>'+kDetails(r)+'</details>'+
 '<div class="kbLinks"><small>关联教材</small>'+desc+'</div></article>'
}
function kResults(base=kMatch()){
 filtered=kList(base);
 kb.p=Math.min(kb.p,Math.max(0,Math.ceil(filtered.length/kSize)-1));
 if(!filtered.length)return kEmpty();
 const extra=[4,6].includes(kb.a)?'　·　'+filtered.reduce((s,r)=>s+r.detail.length,0)+(kb.a===4?' 个分项':' 个写作任务'):'';
 return '<div class="line kbResults"><b>'+kCount(filtered)+extra+'</b><div class="flex"><button data-kexpand>'+(kAllOpen?'收起本页':'展开本页原题')+'</button><button data-kadd>选中本页</button><button data-kprint="student">打印学生版</button><button data-kprint="teacher" class="prim">打印教师版</button></div></div>'+
 '<div class="line kbPrintNote"><small>当前第 '+(kb.p*kSize+1)+'–'+Math.min((kb.p+1)*kSize,filtered.length)+' 题。打印包含全部筛选结果，每题保留原卷题号和共用材料。</small><button data-kup>回到筛选 ↑</button></div>'+
 kPageRows().map(kCard).join('')+kPager(filtered.length)+'<div class="pager"><button data-kup>回到筛选 ↑</button><button data-khome>返回题型目录</button></div>'
}
function kBind(id,field,event,update){
 const el=$(id);if(!el)return;
 el.addEventListener(event,ev=>{kb[field]=field==='sc'?ev.target.checked:ev.target.value;kb.p=0;update()})
}
function kRefresh(updateHead=true){
 const base=kMatch(),counts=kTally(base);
 if(kb.a===-2){filtered=base;$('kList').innerHTML=kStart(base,counts);return}
 if(updateHead){
  $('kSub').innerHTML=kSub(base,counts);
  for(const [id,f] of [['kFocus','point'],['kMode','mode'],['kRelation','rel'],['kOrder','order'],['kPart','part']])kBind(id,f,'change',()=>kRefresh(false))
 }
 $('kList').innerHTML=revStrip()+kResults(base);
 $('kPage')?.addEventListener('change',ev=>kSwitchPage(+ev.target.value))
}
function kShow(){
 if(rev!==null){revShow();return}
 if(stOpen){stShow();return}
 if(kPrinting){
  const topic=kb.point||(kb.b>=0?kAreas[kb.a][kb.b]:'');
  const heading='高考语文 · '+(kNames[kb.a]||'分类练习')+(topic?' · '+topic:'');
  $('out').innerHTML=printSet(filtered,kPrinting.teacher).replace('高考语文 · 专题练习',esc(heading));return
 }
 $('out').innerHTML=kMenu()+'<div id="kSub"></div><div id="kList"></div>';
 for(const [id,f] of [['kWord','word'],['kYear','year'],['kPaper','paper'],['kSC','sc']])kBind(id,f,f==='word'?'input':'change',()=>kRefresh());
 kRefresh()
}
function kJump(){ $('tabs').scrollIntoView({block:'start'}) }
function kSwitchPage(p){kb.p=p;kRefresh(false);$('kList').scrollIntoView({block:'start'})}
function kSelect(a,b=-1){
 const {word,year,paper,sc,order}=kb;
 kb={...kDefault(),a,b,word,year,paper,sc,order};kAllOpen=false;
 render();kJump()
}
function kSnapshot(){
 return {top:window.scrollY,rv:rev!==null||stOpen,details:Array.from(document.querySelectorAll(rev===null&&!stOpen?'#kList details':'#out details'),e=>e.open)}
}
function kRestore(saved){
 Array.from(document.querySelectorAll(saved.rv?'#out details':'#kList details')).forEach((el,i)=>el.open=!!saved.details[i]);
 window.scrollTo(0,saved.top)
}
function kReturn(){
 return kFrom?'<div class="line exReturn"><button data-kback>← 返回题型目录 · '+esc(rev!==null?'专题复习 · '+lectures[rev].title:stOpen?'考情统计':kb.b>=0?kAreas[kb.a][kb.b]:kNames[kb.a]||'全部题目')+'</button><small>'+(setid?'同一材料的试题 · 按原卷顺序':'保留上次的筛选和阅读位置')+'</small></div>':''
}
function kExact(i){stOpen=false;rev=revOrigin=null;
 const [a,b,point]=kindOf(db.rows[i]);
 kFrom=fromExam=null;clearFilters();view=8;kb={...kDefault(),a,b,point};kAllOpen=false;
 render();kJump()
}
function kClick(v,button){
 if('kback'in v&&kFrom){const prev=kFrom;kFrom=fromExam=null;clearFilters();view=8;render();kRestore(prev);return true}
 if('kexact'in v){kExact(+v.kexact);return true}
 if(view!==8)return false;
 if(revClick(v,button))return true;
 if(stClick(v))return true;
 if('pick'in v){const add=document.querySelector?.('[data-kadd]');if(add)add.textContent='选中本页'}
 if('kboard'in v)kSelect(+v.kboard);
 else if('karea'in v)kSelect(...v.karea.split(',').map(Number));
 else if('khome'in v)kSelect(-2);
 else if('kclear'in v){kb={...kDefault(),a:kb.a};kAllOpen=false;render();kJump()}
 else if('kup'in v)kJump();
 else if('kpg'in v)kSwitchPage(+v.kpg);
 else if('kexpand'in v){kAllOpen=!kAllOpen;document.querySelectorAll('#kList .kbQuestion').forEach(el=>el.open=kAllOpen);button.textContent=kAllOpen?'收起本页':'展开本页原题'}
 else if('kpaper'in v){kFrom=kSnapshot();let r=db.rows[+v.kpaper];examOpen(r.c,r.i)}
 else if('exbook'in v){kFrom=kSnapshot();bookGo(+v.exbook)}
 else if('set'in v){kFrom=kSnapshot();kFrom.material=true;view=0;setid=db.rows[+v.set].mid;page=0;render();kJump()}
 else if('kadd'in v){let rows=kPageRows();rows.forEach(r=>{picked.add(r.id);let b=$('kR'+r.i).querySelector?.('[data-pick]');if(b)b.outerHTML=mark(r)});save();tabs();button.textContent='已选本页 '+rows.length+' 题'}
 else if('kprint'in v){
  if(filtered.length>60&&!confirm('将打印全部 '+filtered.length+' 道题，含共用材料。继续打开预览吗？'))return true;
  kPrinting={teacher:v.kprint==='teacher',...kSnapshot()};render();window.print()
 }
 else return false;
 return true
}

sel('year','全部年份',db.rows.map(a=>a.base[0]).reverse());sel('group','所有板块',kNames);sel('paper','全部卷别',db.rows.map(a=>a.base[1]));sel('relation','全部关联',['卷中涉及','默写定位','直接设问','引文或选项','教学迁移','五册篇目外']);
$('book').innerHTML=opt('','全部 144 个条目')+[...new Set(Object.values(db.book).map(s=>s[0]))].map(b=>'<optgroup label="'+b+'">'+levels.filter(t=>db.book[t][0]==b).map(t=>opt(t,t)).join('')+'</optgroup>').join('');
const link=(url,txt)=>url?'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+txt+' ↗</a>':'';
function pos(t){let a=db.book[t];return a?a[0]+' · '+a[1]+' · 纸页 '+a[2]+' / PDF '+a[3]:''}
function read(r){return [...new Set([...r.r,...r.b])]}
function goBook(t){return '<button class="textlink" data-book="'+levels.indexOf(t)+'">'+esc(t)+'</button>'}
function buttons(a){return a.map(goBook).join(' ')}
function badge(t,c=''){return '<span class="badge '+c+'">'+esc(t)+'</span>'}
const shelfBooks=Array.from(new Set(levels.map(t=>db.book[t][0]))), stats=levels.map(t=>{
 const a=db.rows.filter(r=>r.r.includes(t)),b=db.rows.filter(r=>!r.r.includes(t)&&r.b.includes(t));
 return {a:a.length,b:b.length}
});
let groupState=[],shelf='',needle='',setid='',answersPrint=false;
const hasExtra=r=>r.ver&&db.alternates[r.c];
const label=r=>r.base[0]+' 年 · '+r.base[1]+' · 第 '+r.base[2]+' 题';
const S=db.std, SL=S.list;
let taskFilter='',dimFilter='',kindFilter='',guidePrint=null;
function stdLink(n,title){return link(S.url+'#page='+(n+3),title||('课标第 '+n+' 页'))}
function cnLabel(c){return S.groups[c.group]}
function courseKind(c){return c.num<=70?'必修':'选择性必修'}
function isSpecial(c){return [24,78,80,81,105,119].includes(c.num)}
function kname(c){return c.rec?(isSpecial(c)?'核对选段':'背诵推荐'):''}
function stdIntro(){
 return '<details class="stdIntro"><summary>课标版本与使用说明</summary><div class="guideInfo"><p>对应《普通高中课程方案》和《普通高中语文课程标准》日常修订版（2017 年版 2025 年修订）。按项目五册的实际编排组织必修和选择性必修，保留专题活动与整本书阅读。课标页码指书内印刷页，链接已换算为 PDF 页。打开外部资料需要联网。</p>'+
 '<p>主任务群、两项素养侧重、三个考点及课堂设问均为备课整理。同一课文可以服务多个任务群。课程方案给出课程类别和实施框架，逐篇目标定位到语文课标第五部分，能力说明参照第六部分。课标规定学习目标与质量要求，逐篇分析供教学选择。题卡另列卷面直接关联和教学迁移，统计只反映本库收录情况。</p>'+
 '<p>2025 年修订版以学业质量水平二作为高考命题依据。下列四个方面均为教学转述，点击课文可看与当篇关联的具体条目。</p><div class="dimGrid">'+Object.values(S.dims).map(x=>'<div><b>'+x[0]+'</b>　'+x[1]+'</div>').join('')+'</div>'+
 '<p>附录 1 的文言文分类与教材分册分别标明。推荐范围与教材有交集的共 '+SL.filter(c=>c.rec).length+' 个条目，含部分重合和异名选段，不能据此推断某一地区的当年默写范围。</p><p class="refs">'+stdLink(5,'核心素养')+stdLink(12,'课程结构')+stdLink(13,'学习任务群')+stdLink(35,'分课程学习要求')+stdLink(39,'学业质量')+stdLink(42,'水平应用')+stdLink(57,'背诵附录')+'</p>'+
 '<p class="refs">'+link('https://www.aijiaocai.com/textbook/details?textbook_id=14490624','高中课程方案修订组解读目录')+link('https://jcjk.cbpt.cnki.net/portal/journal/portal/client/paper/dc49ff19f28547f21684ed9117391180','高中语文课标修订组解读')+link('https://www.moe.gov.cn/srcsite/A26/s8001/202006/t20200603_462199.html','教育部 2020 年修订版课程方案与课标')+'</p><p>旧版对照使用项目所存 2020 年修订版，只给出对应任务群的起始纸页。高考能力说明和目标条号按 2025 年修订版列示。若外部阅读器未跳转，请按所标纸页查找。</p></div></details>'
}
const phCards=db.philosophy;
let phMode=false,phPrint=null,phBack=0;
let duoMode=false,duoTopic='',duoFocus=0,duoReturn=null;
const phNo=p=>String(p.num).padStart(3,'0');
const phTag=p=>p.num?'课件 '+phNo(p)+' · 第 '+p.page+' 页':'活动单元 · 补充设计';
const phWhere=p=>p.num?'蒋俊秋《语文课与哲学思考分享》 · '+phTag(p):'活动单元 · 补充设计，情境为自拟';
const phStoryTitle=p=>p.story.slice(1,p.story.indexOf('】'));
const phTopics=p=>[p.revised?'六篇修订 哲学故事与解析':p.renewed?'新编详讲 哲学故事与解析':'',dpTerms(p),p.topic,p.question,p.ask,p.story,p.why,p.answer,p.reading,p.storyReply,p.title,...p.extra.flat(),p.notice,p.num?'哲思'+phNo(p):'补充设计'].join('|');
const phNumber=n=>phCards.findIndex(p=>p.num===n);
function phMethod(){
 const open=(n,t)=>'<button data-phjump="'+phNumber(n)+'">'+esc(t)+'</button>';
 return '<details class="phMethod"><summary>怎样用好快讲与深入讨论 <span>课件导读与示范</span></summary>'+
 '<div class="phTips"><div><h3>先讲故事，再请学生改一次答案</h3><p>快讲约 3 分钟，可用简版故事和第一问。深入讨论可留 10–15 分钟。讲到故事转折时先停下，请两位同学各写一个判断。再给出追问，让他们说明原判断需增加什么条件，回读课文找一句能支持或限制自己的话。最后把对读题留给同桌交换作答。</p><h3>如果学生已经答出“旷达”，还要追问什么？</h3><p>一个结论会略过作者走到这一步的过程。读《赤壁赋》，让学生分别替客与苏子选择一个比较尺度，再问为什么月亮还在，人的感受却变了。读《劝学》，请学生用“假”的例子检验“坚持”能否概括全篇。读《我与地坛》，沿着母亲寻找儿子的脚步，解释“坚强”漏掉了谁的付出。</p>'+
 '<h3>文本 → 问题 → 哲学 → 回文本 → 表达</h3><p>先用 1 分钟圈出有张力的字句，再用 1 分钟提出两种可能的解释。读完小故事，请学生用 1–2 分钟在文中找支持或限制自己看法的证据，最后用一句话说明观点发生了什么变化。回到课堂时只选一个切口，始终追问“你的依据是哪一句？”</p>'+
 '<p>试以《沁园春·长沙》为例。先比较“击”与“飞”、“翔”与“游”，再看意象怎样构成意境。由“竞自由”追问青春的选择，回到“中流击水”说明选择怎样变成行动。'+open(1,'看完整示范 →')+'</p></div>'+
 '<div><h3>群文讨论 · 青春怎样成为自己的选择？</h3><p>每组从一篇课文找一句证据，说明人物有哪些选择、受什么限制、愿意付出什么代价。互换证据后，尝试修正原有结论。</p><div class="phGroup">'+open(3,'红烛 · 奉献与自我实现')+open(40,'庖丁解牛 · 规律与自由')+open(58,'变形记 · 用处与人的价值')+open(105,'玩偶之家 · 爱与平等')+'</div>'+
 '<p>按课件第 2–9、156–157 页整理。讨论时练习分析质疑、比较解释与有据表达。故事中有寓言、思想实验、观点和传说，只用来打开问题。原问和回归追问据课件整理。必修上册前六篇据《哲学故事与解析》修订。新编详讲共 138 篇。其中 38 篇初稿由 DeepSeek 网页版开启深度思考重写，100 篇初稿由豆包网页版使用「工作 · 深度」模式重写。各篇均经核对、改写和补充。欢迎提出有文本依据的不同理解。</p></div></div></details>'
}
function phSwitch(){
 return '<div class="phSwitch"><div class="flex"><button data-phmode="0" aria-pressed="'+(!phMode&&!mqMode&&!rdMode)+'">课文与考点</button><button data-phmode="1" aria-pressed="'+(phMode&&!duoMode)+'">哲学思辨</button>'+(duoList.length?'<button type="button" data-phmode="3" aria-pressed="'+duoMode+'">双篇对读 · '+duoList.length+' 组</button>':'')+'<button data-phmode="2" aria-pressed="'+mqMode+'">名家点睛</button><button type="button" data-phmode="4" aria-pressed="'+rdMode+'">课文与真题对读 · 144 份</button></div><small>140 篇课文与整本书　·　4 个活动单元</small></div>'+(rdMode?rdIntro():mqMode?'<p class="mqHint">按篇名、作者、出处或引语查找。点“投屏赏读”先读引语，再展开收束语。标为“对读”的引语用来比较阅读，收束语为备课补写。部分来源为转引，联网可核对。</p>':phMethod())
}
function phIndex(found){
 return '<div class="dpIndexLead"><div><b>'+(needle==='新编详讲'?'新编详讲 · '+found.length+' 篇':'故事详讲与课文对读')+'</b><p>每篇都可从故事、深入分析、课文细读和对读四处进入。课堂快讲可选故事下方的简版。</p></div><div class="dpPicks"><button type="button" data-copy-lesson="new" aria-live="polite" title="打开时显示已重写的篇目，也可浏览全库">复制新编目录链接</button><button data-phnew aria-pressed="'+(needle==='新编详讲')+'">'+(needle==='新编详讲'?'查看全部篇目':'新编详讲 · 138 篇')+'</button><button data-phsix aria-pressed="'+(needle==='六篇修订')+'">'+(needle==='六篇修订'?'查看全部篇目':'必修上册 · 六篇修订')+'</button>'+(needle==='新编详讲'?[...new Set([found[0],...found.slice(-2)])].filter(Boolean).map(c=>'<button data-phjump="'+(c.num-1)+'">《'+esc(dpInner(phCards[c.num-1].book))+'》</button>').join(''):needle==='六篇修订'?phCards.slice(0,6).map((t,i)=>'<button data-phjump="'+i+'">《'+esc(t.book)+'》</button>').join(''):'<button data-phjump="6">《哦，香雪》</button><button data-phjump="31">《我与地坛》</button><button data-phjump="32">《赤壁赋》</button>')+'</div></div><div class="line dirHead"><b>'+found.length+' 个教材条目 · '+found.length+' 则详讲 · 逐篇附对读题</b><div class="flex"><button data-phprint="student">打印筛选结果 · 学生版</button><button data-phprint="teacher">打印教师版</button></div></div>'+
 shelfBooks.map(v=>{
  const ls=found.filter(c=>db.book[levels[c.num-1]][0]===v);if(!ls.length)return '';
  return '<section class="phShelf"><h2>'+v+' <small>'+ls.length+' 个条目</small></h2>'+ls.map(c=>{
   const i=c.num-1,p=phCards[i];
   return '<article class="phRow"><div><small>'+phTag(p)+(p.revised?' · 修订':p.renewed?' · 新编':'')+'</small><h3>'+esc(p.book)+'</h3><span>'+esc(p.topic)+'</span></div><div><button data-phjump="'+i+'">'+esc(p.question)+'</button><span class="dpHook">追问　'+esc(dpFor(p).question)+'</span><p>'+esc(p.ask)+'</p><small>'+(p.num?'故事':'情境')+' · '+esc(phStoryTitle(p))+'　·　对读《'+esc(dpInner(phCards[dpFor(p).partner].book))+'》</small>'+dpMatch(p,i)+'</div><div><button class="prim" data-phjump="'+i+'">看分析与回答</button><button data-phstage="'+i+'">投屏提问</button><button data-rdgo="'+(i+1)+'">真题对读</button></div></article>'
  }).join('')+'</section>'
 }).join('')
}
const phTitle=(p,txt)=>p.num?txt:'补充'+txt;
function phStory(p){
 return '<div class="phStory"><b>'+esc(phStoryTitle(p))+'</b><p>'+esc(p.story.slice(p.story.indexOf('】')+1))+'</p>'+(p.num===60?'<small>'+esc(p.notice)+'</small>':'')+'</div>'
}
const dpInner=name=>name.replaceAll('《','〈').replaceAll('》','〉');
const dpHeadings = new Set(db.deep.flatMap(d=>d.heads));
const dpFor=p=>db.deep[phCards.indexOf(p)];
const dpTerms=p=>{const d=dpFor(p);return [d.source,...d.story,d.question,...d.argument,...noteText(d.notes),...d.text,d.pairQ,d.pairA].join('|')};
function dpParagraphs(block){
 return block.map(x=>dpHeadings.has(x)||/^(第[一二三]变|第[一二三四五六]道判断)　/.test(x)?'<h4>'+esc(x)+'</h4>':'<p>'+esc(x)+'</p>').join('')
}
function noteText(x) {
 if(!x)return [];
 return [x.title,x.lead,x.cols.join('　'),...x.rows.map(row=>row.join('　')),x.end]
}
function noteTable(x){
 if(!x)return '';
 const heading='<h4>'+esc(x.title)+'</h4>';
 const head='<thead><tr>'+x.cols.map(z=>'<th scope="col">'+esc(z)+'</th>').join('')+'</tr></thead>';
 const body='<tbody>'+x.rows.map(row=>'<tr>'+row.map((t,n)=>n?'<td><span class="dpColName" aria-hidden="true">'+esc(x.cols[n])+'</span><span>'+esc(t)+'</span></td>':'<th scope="row">'+esc(t)+'</th>').join('')+'</tr>').join('')+'</tbody>';
 return '<section class="dpNotes"><small>备课表</small>'+heading+'<p>'+esc(x.lead)+'</p><table aria-label="'+esc(x.title)+'">'+head+body+'</table><p>'+esc(x.end)+'</p></section>'
}
function phPrintPage(p){
 const row=db.book[p.book];
 if(!row||!Number.isInteger(row[2]))return '';
 const label=p.book==='红楼梦'||p.book==='乡土中国'?'阅读指导':'教材';
 return ' · '+label+' '+row[0]+'第'+row[2]+'页起'
}
function phBody(p,show=false,student=false,stage=false){
 const d=dpFor(p), ask=p.num?'回到课文':'回到活动', mate=dpInner(phCards[d.partner].book);
 const q=(num,tag,txt)=>'<div class="phQ"><span>'+num+'　'+esc(tag)+'</span><p>'+esc(txt)+'</p></div>';
 const line=(topic,txt)=>'<div class="phPart"><b>'+topic+'</b><p>'+esc(txt)+'</p></div>';
 const disclose=(tag,body,primary=false,ex='')=>show?body:'<details class="phFold'+(primary?' phPrimary':'')+(ex?' '+ex:'')+'"><summary>'+tag+'</summary>'+body+'</details>';
 const response=(tag,body,primary=true)=>student?'<div class="phLines"></div>':disclose(tag,body,primary,'dpAnswer');
 const title=esc(phStoryTitle(p));
 const block=(label,list)=>'<div class="dpRead"><b>'+esc(label)+'</b>'+dpParagraphs(list)+'</div>';
 const full='<div class="dpTale">'+(show?'<b>'+title+'</b>':'')+'<div class="dpOrigin">'+esc(d.source)+'</div>'+dpParagraphs(d.story)+'</div>';
 const short=phStory(p);
 let a=show||stage?'':'<nav class="dpNav screen" aria-label="哲学详讲段落">'+['故事','深入分析',p.num?'课文细读':'活动分析','对读'].map((s,n)=>'<button type="button" data-dpsection="'+n+'"><small>0'+(n+1)+'</small>'+s+'</button>').join('')+'</nav>';
 a+=q('01',p.num?'哲学问题':'思辨问题',p.question);
 a+=disclose((p.num?'故事详讲':'情境详讲')+' · '+title,full,true,'dpStory');
 if(!student){
  a+=disclose(p.renewed?(p.num?'故事简版 · 快讲用':'情境简版 · 快讲用'):p.revised?'故事简版 · 快讲用':p.num?'课件简版 · 快讲用':'情境简版 · 快讲用',(show?'<small class="dpPrintShort">简版备用</small>':'')+short,false,'dpShort');
 }
 if(p.notice&&p.num!==60)a+='<div class="phNotice">'+esc(p.notice)+'</div>';
 a+=response('先作判断 · 问题分析与参考回答',line('从哪里想起',p.why)+line('初步回答',p.answer)+(p.storyReply?line('故事里的问题',p.storyReply):''));
 a+=q('02','再追问',d.question);
 a+=response('深入分析 · 检验刚才的判断',block('换个角度想',d.argument)+(student?'':noteTable(d.notes)));
 a+=q('03',ask+(p.renewed?phPrintPage(p):''),p.ask);
 a+=response('回读与辨析 · 用原文回答',line(p.num?'文本依据与回答':'活动分析与回答',p.reading)+block(p.num?'再读一遍':'换一种做法',d.text));
 if(p.extra.length){
  const tag=p.num===1?'课堂示范 · 炼字与青春的选择':p.renewed?'课堂追问与参考回答':'教材内追问';
  a+=disclose(tag,'<div class="phExtra">'+p.extra.map(([v,r])=>'<b>'+esc(v)+'</b>'+(student?'<div class="phLines"></div>':show?'<p>'+esc(r)+'</p>':disclose('看参考回答','<p>'+esc(r)+'</p>'))).join('')+'</div>')
 }
 a+='<div class="dpCompare">'+q('04','对读《'+mate+'》'+(p.renewed?phPrintPage(phCards[d.partner]):''),d.pairQ)+(!show&&!stage?duoHint(phCards.indexOf(p)):'')+response('对读分析 · 两篇各用一处证据',line('参考思路',d.pairA),false)+(!stage&&!show?duoLessonButton(phCards.indexOf(p))+'<button class="dpJump" data-dpnext="'+d.partner+'">读《'+esc(mate)+'》的哲学故事 →</button>':'')+'</div>';
 return a
}
function referenceLinks(p){
 const d=dpFor(p), i=phCards.indexOf(p)+1;
 const extra=db.sourceSupplements[i]||[];
 const original=p.refs.filter(pair=>!([5,140].includes(i)&&['penelope.uchicago.edu','www.cabinet.ox.ac.uk'].includes(pair[1].split('/')[2])));
 const direct=(d.url&&i!==143&&i!==6)?d.url:'';
 const readings=[...extra,...original];
 return {direct,readings,all:[...(direct?[['故事延伸阅读',direct]]:[]),...readings]}
}
function pwEdition(i){
 const {direct,readings}=referenceLinks(phCards[i]);
 return direct||readings[0]?.[1]||''
}
function phFoot(p){
 const d=dpFor(p),{direct,readings}=referenceLinks(p);
 return '<div class="phFoot">'+esc(phWhere(p))+(p.renewed?(p.num?'。原问沿用课件。':'。')+(p.writer==='豆包'?'豆包网页版在「工作 · 深度」模式下重写初稿。':'DeepSeek 网页版开启深度思考重写初稿。')+'经核对、改写和补充，答案供课堂讨论。':p.revised?'。提问沿用课件，故事与解析据《哲学故事与解析》修订。课堂设例供讨论。':p.num?'。提问和简版故事据课件整理，课文引句按教材校订。详讲含原典转述与课堂设想，补写情节和分析供讨论。':'。情境及解读供教学使用。')+(direct?' '+link(d.url,(p.revised?'查阅原典 · ':'故事延伸阅读 · ')+esc(d.url.split('/')[2].replace(/^www\./,''))):'')+(readings.length?'<div>'+readings.map(([t,u])=>link(u,esc(t))).join('　')+'</div>':'')+'</div>'
}
function phLesson(i){
 const p=phCards[i];
 return '<section class="phBox" id="phLesson"><div class="line"><h3>哲学思辨 <span>《'+esc(dpInner(p.book))+'》 · '+esc(p.topic)+'</span></h3><div class="flex screen">'+desk.addBtn('f'+i,true)+'<button type="button" data-copy-lesson="'+(i+1)+'" aria-live="polite" title="链接直达本篇，收件人也能浏览整座检索库">复制本篇链接</button><button data-phprint="student" data-phi="'+i+'">打印学生题单</button><button data-phprint="teacher" data-phi="'+i+'">打印教师讲义</button><button data-pwlesson="'+i+'">写进高考作文 ↓</button><button data-rdshow>课文与真题对读 ↑</button><button data-phalt="'+i+'">展开全部讲解</button><button class="prim" data-phstage="'+i+'">投屏提问</button></div></div><div id="phInner">'+phBody(p)+'</div>'+phFoot(p)+'</section>'
}
function phText(i){
 const p=phCards[i],d=dpFor(p);
 return ['哲学思辨　'+p.topic,phWhere(p),'1．'+p.question,'故事详讲　'+phStoryTitle(p),d.source,...d.story,'简版备用　'+p.story,p.notice,'问题分析　'+p.why,'参考回答　'+p.answer,p.storyReply?'故事里的问题　'+p.storyReply:'','2．'+d.question,...d.argument,...noteText(d.notes),'3．'+(p.renewed?('回读'+phPrintPage(p)+'　'):'')+p.ask,'文本分析与参考回答　'+p.reading,...d.text,...p.extra.flat(),'4．对读《'+dpInner(phCards[d.partner].book)+'》'+(p.renewed?phPrintPage(phCards[d.partner]):'')+'　'+d.pairQ,d.pairA,...referenceLinks(p).all.map(x=>x.join('　'))].filter(Boolean).join('\n')
}

function dpMatch(p,i){
 if(!needle.trim())return '';
 const d=dpFor(p), shown=clean([p.book,p.topic,p.question,d.question,p.ask,phStoryTitle(p)].join('|'));
 const words=needle.trim().split(/\s+/).map(clean).filter(w=>w&&!shown.includes(w)).sort((a,b)=>b.length-a.length);
 if(!words.length)return '';
 for(const term of words){
  for(const [k,ls] of [d.story,d.argument,d.text,noteText(d.notes)].entries()){
   let head='';
   for(const [j,x] of ls.entries()){
    if(dpHeadings.has(x)||/^(第[一二三]变|第[一二三四五六]道判断)　/.test(x))head=x;
    if(!clean(x).includes(term))continue;
    const label=['故事详讲','深入分析',p.num?'课文细读':'活动分析','备课表'][k];
    const full=label+(head?' · '+head:'');
    const pos=x.toLowerCase().indexOf(term),a=Math.max(pos-14,0),b=a+Math.max(55,term.length+24);
    const excerpt=head===x?'':(a?'…':'')+x.slice(a,b)+(x.length>b?'…':'');
    return '<button class="dpResult" data-phjump="'+i+'" data-dpmatch="'+k+'-'+j+'"><span>'+esc(full)+' ↗</span>'+esc(excerpt)+'</button>'
   }
  }
 }
 return ''
}
function dpLocate(area,id){
 const [k,n]=id.split('-').map(Number);
 const box=area?.querySelectorAll?.('#phInner .dpTale,#phInner .dpRead')[k];
 const el=k===3?area?.querySelector?.('#phInner .dpNotes'):box?.querySelectorAll('h4,p')[n];
 if(!el)return false;
 const fold=el.closest('details');
 if(fold)fold.open=true;
 el.classList.add('dpFocus');
 el.setAttribute('tabindex','-1');
 el.focus({preventScroll:true});el.scrollIntoView({block:'center'});
 return true
}
function phPaper(p,student,solo=false){
 return '<section class="phPaper '+(student?'phStudent':'')+'">'+(solo?'<h2>'+esc(p.book)+'</h2>':'')+'<div class="line"><h3>哲学思辨 · '+esc(p.topic)+'</h3><small>'+esc(phTag(p))+'</small></div>'+phBody(p,true,student)+'<small>'+esc(phWhere(p))+(student?'　请先写判断，再列出原文依据。':'　解读供课堂讨论。')+'</small>'+(student?'':mqPaper(phCards.indexOf(p)))+'</section>'
}
function phSheet(ids,student){
 return '<div class="phSheets"><h2>高中语文 · 哲学思辨'+(student?'讨论题单':'备课讲义')+'</h2>'+ids.map(i=>phPaper(phCards[i],student,true)).join('')+'</div>'
}
function phPrintNow(id,student){
 const ids=id===undefined?stdFind().map(c=>c.num-1):[+id];
 if(!ids.length||ids.length>15&&!confirm('将打印 '+ids.length+' 个条目。可以先按册次或关键词筛选。继续预览吗？'))return;
 phPrint={top:window.scrollY,open:[...document.querySelectorAll('#out details')].map(el=>el.open)};
 $('out').innerHTML=phSheet(ids,student);window.print()
}
function phStage(i){
 const dlg=$('stage'),p=phCards[i];
 dlg.innerHTML='<div class="line stagehead"><b>'+esc(p.book)+'　·　'+esc(p.topic)+'</b><div class="flex"><button data-zoom="-1">缩小</button><button data-zoom="1">放大</button><button class="prim" data-close>退出投屏</button></div></div><section class="stagebody phBoard">'+phBody(p,false,false,true)+phFoot(p)+'<details class="phFold"><summary>名家点睛 · 课末赏读</summary>'+mqBoard(i)+'</details></section>';
 dlg.showModal();dlg.scrollTop=0
}
// All entries use the published pair question and its two separately edited readings.
const duoList=phCards.filter(p=>p.duo).map(p=>p.duo).sort((a,b)=>a.n-b.n);
const duoByID=new Map(duoList.map(x=>[x.n,x]));
const duoByLesson=new Map(duoList.flatMap(x=>[[x.i,x],[x.j,x]]));
const duoSearch=new Map(duoList.map(x=>[x.n,clean([x.title,x.topic,x.focus,...x.terms,db.deep[x.i].pairQ,...[x.i,x.j].flatMap(i=>[levels[i],phCards[i].topic,phStoryTitle(phCards[i]),phCards[i].question,phCards[i].ask,db.deep[i].pairA,db.deep[i].question])].join('|'))]));
const duoNames=x=>[x.i,x.j].map(i=>'《'+dpInner(levels[i])+'》');
const duoNo=x=>String(x.n).padStart(2,'0');
const duoLoc=i=>{
 const b=levels[i],r=db.book[b];
 if(i===22)return '《乡土中国》· 差序格局';
 if(i===61)return '《红楼梦》· 第二十三回';
 if(i===34)return '《劝学》例句 · '+db.book['劝学'][0]+'第'+db.book['劝学'][2]+'页起';
 return r[0]+'第'+r[2]+'页起'
};
function duoLessonButton(i){
 const x=duoByLesson.get(i); if(!x)return '';
 return '<button class="dpJump duFrom" type="button" data-duoopen="'+x.n+'">并排看两篇的依据和回答</button>'
}
function duoHint(i){
 const x=duoByLesson.get(i);if(!x)return '';
 return '<p class="duHint"><b>读题提示</b>'+esc(x.focus)+'</p>'
}
const duoSource=(x,k)=>'<span>'+esc(duoLoc(k?x.j:x.i))+'</span><q>'+esc(x.terms[k])+'</q>';
function duoOne(x,k,mode){
 const i=k?x.j:x.i,p=phCards[i],n=duoNames(x)[k];
 return '<section class="duOne"><h4>'+esc(n)+'</h4>'+duoSource(x,k)+'<p>'+esc(p.ask)+'</p>'+
 (mode==='list'?'<button type="button" data-phjump="'+i+'" aria-label="详读'+esc(n)+'的课堂故事与解析">读这篇的哲学详讲 →</button>':'')+'</section>'
}
function duoAnswers(x){
 const names=duoNames(x);
 return '<div class="duAnswer">'+[x.i,x.j].map((i,k)=>'<section><h4>从'+esc(names[k])+'读起</h4><p>'+esc(db.deep[i].pairA)+'</p></section>').join('')+'</div>'
}
function duoBody(x,mode){
 const lect=mode==='teacher',student=mode==='student',project=mode==='stage';
 const evidence='<div class="duGrid">'+duoOne(x,0,mode)+duoOne(x,1,mode)+'</div><p class="duHint"><b>读题提示</b>'+esc(x.focus)+'</p>';
 const feedback=student?'':duoAnswers(x);
 let s=project?'<details class="duReveal"><summary>看两处原文与读题提示</summary>'+evidence+'</details>':evidence;
 if(student){
  for(const [title,n] of [['各补一处原文，写出两篇的不同之处',4],['听完同伴的意见，写下你的判断和适用条件',4]])s+='<section class="duPen"><b>'+title+'</b>'+'<div></div>'.repeat(n)+'</section>'
 }else if(lect){
  s+=feedback;
 }else{
  s+='<details class="duReveal duThink"><summary>展开两种参考思路</summary>'+feedback+'</details>'
 }
 return s
}
function duoRow(x){
 const names=duoNames(x),id='duSet'+x.n;
 return '<details class="duCard" id="'+id+'"'+(x.n===duoFocus?' open':'')+'><summary><span class="duTag">'+duoNo(x)+'　'+esc(x.topic)+'</span><strong>'+esc(x.title)+'</strong><span class="duBooks">'+esc(names[0])+' × '+esc(names[1])+'</span><span class="duPrompt">'+esc(db.deep[x.i].pairQ)+'</span></summary>'+
 '<div class="duInner"><div class="duTools screen">'+
 '<button type="button" class="prim" data-duoboard="'+x.n+'">投屏对读</button>'+
 '<button type="button" data-duoprint="student" data-duoid="'+x.n+'">打印学生题单</button>'+
 '<button type="button" data-duoprint="teacher" data-duoid="'+x.n+'">打印教师讲义</button>'+
 duoShareButton('pair'+x.n,'复制本组链接')+'</div>'+duoBody(x,'list')+'<div class="duFooter screen"><button type="button" data-duotop>回到对读目录 ↑</button></div></div></details>'
}
function duoShareButton(key,name){
 return '<button type="button" data-copy-lesson="'+key+'" aria-live="polite" title="可直达对读页，收件人也能浏览整座检索库">'+name+'</button>'
}
function duoFiltered(ignoreTopic=false){
 const terms=needle.trim().split(/\s+/).map(clean).filter(Boolean),candidates=new Set(stdFind(true).map(c=>c.num-1));
 return duoList.filter(x=>(ignoreTopic||!duoTopic||x.topic===duoTopic)&&(candidates.has(x.i)||candidates.has(x.j))&&terms.every(k=>duoSearch.get(x.n).includes(k)))
}
function duoIndex(){
 const all=duoFiltered(true),found=all.filter(x=>!duoTopic||x.topic===duoTopic);
 const topics=['',...new Set(duoList.map(x=>x.topic))];
 const pick=topics.map(t=>'<button type="button" data-duotopic="'+esc(t)+'" aria-pressed="'+(t===duoTopic)+'">'+esc(t||'全部主题')+' <span>'+(t?all.filter(x=>x.topic===t).length:all.length)+'</span></button>').join('');
 const buttons='<button type="button" data-duoseek>按篇名查找</button>'+(found.length>1?'<button data-duoprint="student">学生题单 · '+found.length+' 组</button><button data-duoprint="teacher">教师讲义 · '+found.length+' 组</button>':'');
 const note='两篇各找一处依据，再展开参考思路。搜索时可用空格隔开两个篇名。筛选册次和课标时，只要其中一篇符合条件就会显示。'+(duoList.length<72?'目前只收录两篇都已修订的组合。':'');
 return '<section class="duDirectory"><div class="duIntro"><div class="line"><h2>双篇对读 <small aria-live="polite">'+found.length+' 组</small></h2><div class="duTools screen">'+duoShareButton('pairs','复制对读目录链接')+buttons+'</div></div><p>'+note+'</p><div class="duChips screen" role="group" aria-label="按对读主题筛选">'+pick+'</div></div>'+
 (found.length?found.map(duoRow).join(''):'<div class="empty">没有符合条件的对读组。<button type="button" data-stdreset="1">清除筛选</button></div>')+'</section>'
}
function duoRemember(){
 return [...document.querySelectorAll('#shelfArea .duCard[open]')].map(c=>[c.id,!!c.querySelector('.duThink[open]')])
}
function duoRecall(){
 for(const [id,answer]of duoReturn||[]){
  const box=$(id);if(!box)continue;box.open=true;box.querySelector('.duThink').open=answer
 }
 duoReturn=null
}
function duoOpen(id){
 if(id&&!duoByID.has(id))return;
 taskFilter=dimFilter=kindFilter=shelf=needle=duoTopic='';
 rdMode=false;duoMode=phMode=true;mqMode=false;duoFocus=id;duoReturn=null;phBack=0;
 nav(6);
 const row=id?$('duSet'+id):document.querySelector('.duDirectory');
 if(row){
  const head=id?row.querySelector('summary'):row.querySelector('h2');
  if(head){head.setAttribute('tabindex',id?'0':'-1');head.focus({preventScroll:true})}
  row.scrollIntoView({block:'start'})
 }
}
function duoBoard(x){
 const dlg=$('stage');
 dlg.innerHTML='<div class="line stagehead"><b>双篇对读 · '+duoNo(x)+'</b><div class="flex"><button data-zoom="-1">缩小</button><button data-zoom="1">放大</button><button class="prim" data-close>退出投屏</button></div></div>'+
 '<section class="stagebody phBoard duBoard"><p class="duBooks">'+esc(duoNames(x).join(' × '))+'</p><h3>'+esc(db.deep[x.i].pairQ)+'</h3>'+duoBody(x,'stage')+'</section>';
 dlg.showModal();dlg.scrollTop=0
}
function duoPaper(x,mode){
 const t=mode==='teacher';
 return '<section class="duSheet"><header><b>高中语文 · 双篇对读 '+duoNo(x)+'　/　'+esc(x.topic)+'</b><span>'+(t?'教师讲义':'班级 __________　姓名 __________')+'</span></header>'+
 '<h2>'+esc(x.title)+'</h2><p class="duPrompt">'+esc(db.deep[x.i].pairQ)+'</p>'+duoBody(x,mode)+'</section>'
}
function duoPrint(mode,id){
 const list=id?[duoByID.get(id)].filter(Boolean):duoFiltered();
 if(!list.length||!['teacher','student'].includes(mode)||list.length>12&&!confirm('准备打印 '+list.length+' 组对读材料，是否继续？'))return;
 phPrint={top:window.scrollY,open:[...document.querySelectorAll('#out details')].map(el=>el.open)};
 $('out').innerHTML='<div class="duSheets">'+list.map(x=>duoPaper(x,mode)).join('')+'</div>';window.print()
}
function duoClick(v){
 if('duoseek'in v){const field=$("seek");field.scrollIntoView({block:"center"});field.focus({preventScroll:true})}
 else if('duotop'in v){const head=document.querySelector('.duDirectory');head.querySelector('[data-duoseek]').focus({preventScroll:true});head.scrollIntoView({block:'start'})}
 else if('duotopic'in v){
  duoTopic=v.duotopic;duoFocus=0;duoReturn=null;$('shelfArea').innerHTML=shelfResult();
  const active=document.querySelector('.duChips button[aria-pressed=true]');if(active)active.focus({preventScroll:true})
 }
 else if('duoopen'in v)duoOpen(+v.duoopen);
 else if('duoboard'in v){const x=duoByID.get(+v.duoboard);if(x)duoBoard(x)}
 else if('duoprint'in v)duoPrint(v.duoprint,Number(v.duoid)||0);
 else return false;
 return true
}

function phClick(v,bt){
 if(duoClick(v))return true;
 if('phjump'in v&&duoMode&&view===6)duoReturn=duoRemember();
 if('phnew'in v||'phsix'in v){rdMode=false;duoMode=false;duoReturn=null;duoFocus=0;duoTopic=''}
 
 if('phnew'in v){taskFilter=dimFilter=kindFilter=shelf='';needle=needle==='新编详讲'?'':'新编详讲';render()}
 else if('phsix'in v){taskFilter=dimFilter=kindFilter=shelf='';needle=needle==='六篇修订'?'':'六篇修订';render()}
 else if('phmode'in v){
  if(v.phmode==='3'||v.phmode!=='1'&&phMode){if(['新编详讲','六篇修订'].includes(needle))needle=''}
  duoReturn=null;duoFocus=0;duoTopic='';duoMode=v.phmode==='3';phMode=duoMode||v.phmode==='1';mqMode=v.phmode==='2';if(rdMode&&v.phmode!=='4'){rdKind='';needle=''}rdMode=v.phmode==='4';render()
 }
 else if('phjump'in v||'dpnext'in v){if('phjump'in v)phBack=window.scrollY;bookGo(+('phjump'in v?v.phjump:v.dpnext));const area=$('phLesson');area?.querySelectorAll?.('.phPrimary').forEach(el=>el.open=true);if(!('dpmatch'in v&&dpLocate(area,v.dpmatch)))area?.scrollIntoView({block:'start'})}
 else if('dpsection'in v){
   const host=bt.closest('#phInner');
   const q=host?.querySelectorAll('.phQ')[+v.dpsection];
   if(q){
    let sect=q.nextElementSibling;if(sect?.classList?.contains('duHint'))sect=sect.nextElementSibling;
    if(sect?.tagName==='DETAILS')sect.open=true;
    q.setAttribute('tabindex','-1');
    q.focus({preventScroll:true});q.scrollIntoView({block:'start'})
   }
 }
 else if('phstage'in v)phStage(+v.phstage);
 else if('phprint'in v)phPrintNow(v.phi,v.phprint==='student');
 else if('phalt'in v){const show=bt.textContent==='展开全部讲解';document.querySelectorAll('#phInner details').forEach(el=>el.open=show);bt.textContent=show?'收起讲解':'展开全部讲解'}
 else if('phhome'in v){nav(6);if(duoMode)duoRecall();window.scrollTo(0,phBack)}
 else return false;
 return true
}

const mqCards=db.quotes;
let mqMode=false;
const mqLabel=q=>q.author+' · '+q.work+(q.en?'（据英文自译）':'');
const mqRead=p=>p.num?'课文中哪一处细节最能回应这句话？请说说你的理由。':'用一则具体的例子说明，这句话给今天的活动什么启发？';
const mqClean=t=>clean(t).replace(/[“”‘’?!！？：；·、,。.…「」（）《》]/g,'');
const mqTerms=mqCards.map((q,i)=>mqClean([levels[i],q.author,q.work,q.rel,q.quote,q.comment,q.en,phCards[i].topic].join('|')));
function mqName(i){
 const q=mqCards[i];
 return '<div class="mqBy"><span>—— '+esc(mqLabel(q))+'</span> <span class="screen">'+link(q.url,'核对来源')+'</span></div>'
}
function mqQuote(i){
 const q=mqCards[i];
 return '<blockquote class="mqWords">'+esc(q.quote)+'</blockquote>'+mqName(i)+(q.en?'<details class="mqEn screen"><summary>英文原文</summary><p lang="en">'+esc(q.en)+'</p></details>':'')
}
function mqClosure(i){
 return '<div class="mqEnd"><b>'+(phCards[i].num?'课堂收束':'活动收束')+' <small>· 教师参考</small></b><p>'+esc(mqCards[i].comment)+'</p></div>'
}
function mqLesson(i){
 const q=mqCards[i];
 return '<section class="mqCard" id="mqCard"><div class="line"><h3>名家点睛 <span>'+esc(q.rel)+'</span></h3><div class="flex screen">'+desk.addBtn('m'+i,true)+'<button data-mqcopy="'+i+'">复制引语与收束</button><button class="prim" data-mqstage="'+i+'">投屏赏读</button></div></div>'+mqQuote(i)+mqClosure(i)+'</section>'
}
function mqText(i){
 const q=mqCards[i];
 return [levels[i]+'　·　名家点睛　·　'+q.rel,q.quote,'—— '+mqLabel(q),q.en,(phCards[i].num?'课堂':'活动')+'收束（教师参考）　'+q.comment,'来源　'+q.url].filter(Boolean).join('\n')
}
function mqIndex(found){
 return '<div class="line dirHead"><b>'+found.length+' 条引语　·　'+new Set(found.map(c=>mqCards[c.num-1].author)).size+' 位名家</b><div class="flex"><button data-mqprint="student">打印赏读题单</button><button data-mqprint="teacher">打印引语与收束</button></div></div>'+
 shelfBooks.map(v=>{
  const ls=found.filter(c=>db.book[levels[c.num-1]][0]===v);if(!ls.length)return '';
  return '<section class="phShelf mqShelf"><h2>'+v+' <small>'+ls.length+' 条</small></h2>'+ls.map(c=>{
   const i=c.num-1,q=mqCards[i];
   return '<article class="phRow mqRow"><div><small>'+esc(q.rel)+'</small><h3><button data-mqjump="'+i+'">'+esc(levels[i])+'</button></h3><span>'+esc(phCards[i].topic)+'</span></div><div>'+mqQuote(i)+'<details class="mqPeek"><summary>查看收束语</summary>'+mqClosure(i)+'</details></div><div><button class="prim" data-mqjump="'+i+'">进入课文</button><button data-mqstage="'+i+'">投屏赏读</button></div></article>'
  }).join('')+'</section>'
 }).join('')
}
function mqPaper(i,student=false,solo=false){
 const q=mqCards[i];
 return '<section class="mqPaper"><h3>'+(solo?esc(levels[i])+'　':'')+'名家点睛 · '+esc(q.rel)+'</h3>'+mqQuote(i)+(student?'<p class="mqAsk">'+mqRead(phCards[i])+'</p><div class="phLines"></div>':mqClosure(i))+'</section>'
}
function mqPrint(student){
 const ids=stdFind().map(c=>c.num-1);
 if(!ids.length||ids.length>15&&!confirm('将打印 '+ids.length+' 条引语。可先按册次或关键词筛选。继续预览吗？'))return;
 phPrint={top:window.scrollY,open:[...document.querySelectorAll('#out details')].map(el=>el.open)};
 $('out').innerHTML='<div class="phSheets mqSheets"><h2>高中语文 · 名家点睛　'+(student?'赏读题单':'引语与课堂收束')+'</h2>'+ids.map(i=>mqPaper(i,student,true)).join('')+'</div>';
 window.print()
}
function mqBoard(i){
 return '<div class="mqBoard"><span>名家点睛　/　'+esc(mqCards[i].rel)+'</span>'+mqQuote(i)+'<p class="mqAsk">'+mqRead(phCards[i])+'</p><details class="phFold"><summary>展开收束语</summary>'+mqClosure(i)+'</details></div>'
}
function mqStage(i){
 const dlg=$('stage');
 dlg.innerHTML='<div class="line stagehead"><b>'+esc(levels[i])+'　·　名家点睛</b><div class="flex"><button data-zoom="-1">缩小</button><button data-zoom="1">放大</button><button class="prim" data-close>退出投屏</button></div></div><section class="stagebody phBoard">'+mqBoard(i)+'</section>';
 dlg.showModal();dlg.scrollTop=0
}
function mqClick(v,bt){
 if('mqjump'in v){phBack=window.scrollY;bookGo(+v.mqjump);$('mqCard')?.scrollIntoView({block:'start'})}
 else if('mqsee'in v)$('mqCard')?.scrollIntoView({block:'start'});
 else if('mqstage'in v)mqStage(+v.mqstage);
 else if('mqcopy'in v)copyGuide(bt,+v.mqcopy,true);
 else if('mqprint'in v)mqPrint(v.mqprint==='student');
 else return false;
 return true
}

const indexTerms=SL.map((c,i)=>clean([levels[i],phTopics(phCards[i]),...c.f,c.q,...c.a,cnLabel(c),...Array.from(c.z,k=>S.dims[k][0]),c.typ,c.rec?'推荐背诵'+c.rec[0]:''].join('|')));
function stdFind(filtersOnly=false){
 const q=filtersOnly===true?[]:needle.trim().split(/\s+/).filter(Boolean).map(clean);
 return SL.filter((c,i)=>(!shelf||db.book[levels[i]][0]===shelf)&&(!taskFilter||c.group===Number(taskFilter))&&(!dimFilter||c.z.includes(dimFilter))&&(!kindFilter||(kindFilter==='rec'?!!c.rec:kindFilter==='parts'?isSpecial(c):kindFilter==='real'?stats[i].a>0:kindFilter==='practice'?stats[i].a===0:c.typ===kindFilter))&&q.every(w=>mqMode?mqTerms[i].includes(mqClean(w)):indexTerms[i].includes(w)))
}
function choice(id,label,state,pairs){
 return '<select id="'+id+'" aria-label="'+label+'"><option value="">'+label+'</option>'+pairs.map(([k,v])=>'<option value="'+esc(k)+'"'+(String(k)===state?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select>'
}
function home(){
 return '<section class="home"><div class="line"><div><h2>按课文备课</h2><p class="muted">点篇名看考点、哲学思辨、名家点睛、作文素材与历年真题。可按册次和学习任务群筛选。</p></div><div class="webSearch"><input id="seek" aria-label="搜索篇名、考点、哲学思辨、名家引语或课文与真题对读" type="search" value="'+esc(needle)+'" placeholder="'+(rdMode?'搜课文、考点、年份、卷名或原句':duoMode?'搜两篇篇名、对读问题或原文短语':mqMode?'搜作者、引语、篇名或出处':'搜篇名、考点、故事或追问')+'"><button type="button" id="webFilter" aria-controls="filterOptions" aria-expanded="'+!!(taskFilter||dimFilter||kindFilter)+'" class="'+(taskFilter||dimFilter||kindFilter?'on':'')+'">'+(taskFilter||dimFilter||kindFilter?'收起':'筛选')+'</button></div></div><div class="flex shelfselect">'+['',...shelfBooks].map((b,i)=>'<button class="'+(shelf===b?'chosen':'')+'" data-shelf="'+i+'">'+(b||'全部五册')+'</button>').join('')+'</div>'+
 '<div id="filterOptions" class="stdFilters'+(taskFilter||dimFilter||kindFilter?' expanded':'')+'">'+choice('taskPick','全部学习任务群',taskFilter,S.groups.slice(1).map((v,i)=>[i+1,'群 '+(i+1)+' · '+v]))+choice('dimPick','全部核心素养',dimFilter,Object.entries(S.dims).map(([k,v])=>[k,v[0]]))+choice('kindPick','全部篇目与范围',kindFilter,[['rec','附录推荐背诵（含选段）'],['parts','选段与异名须核对'],['real','卷中直接涉及'],['practice','仅教学迁移'],['篇目','单篇课文与诵读'],['整本书','整本书阅读'],['专题活动','专题活动']])+'<button data-stdreset="1">清除筛选</button></div>'+phSwitch()+stdIntro()+'</section><div id="shelfArea">'+shelfResult()+'</div>'
}
function shelfResult(){
 if(rdMode)return rdIndex();if(duoMode)return duoIndex();
 const found=stdFind();if(mqMode&&found.length)return mqIndex(found);if(phMode&&found.length)return phIndex(found);
 if(!found.length)return '<div class="empty">没有同时符合的课文。<button data-stdreset="1">清除筛选</button></div>';
 return '<div class="line dirHead"><b>'+found.length+' 个教材条目　·　'+found.length*3+' 个重点考点</b><button data-prguides="all">打印当前考点清单</button></div>'+shelfBooks.map(b=>{
 let m=found.filter(c=>db.book[levels[c.num-1]][0]===b);if(!m.length)return '';
 let last='';return '<section class="shelf"><div class="line"><h2>'+b+'</h2><small>'+m.length+' 个条目</small></div>'+m.map(c=>{
 let i=c.num-1,t=levels[i],[v,u,p]=db.book[t],x=stats[i],hdr=last===u?'':'<h3 class="unit">'+(u.length===1?'第'+u+'单元':esc(u))+'</h3>';last=u;
 return hdr+'<button class="spine" data-book="'+i+'"><span class="line"><small>教材 '+p+' 页</small><small class="stamp">'+(c.rec?kname(c):c.typ==='篇目'?'↗':c.typ)+'</small></span><b>'+esc(t)+'</b><span class="focusline">'+esc(c.f.join(' · '))+'</span><span class="phTheme">思辨 · '+esc(phCards[i].topic)+'</span><span class="counts">'+(x.a?'<strong>卷中涉及 '+x.a+'</strong>':'')+(x.b?'<span>迁移 '+x.b+'</span>':'')+'</span></button>'
 }).join('')+'</section>'
 }).join('')
}
function hookShelf(){
 const redraw=()=>{duoFocus=0;$('shelfArea').innerHTML=shelfResult()};
 $('seek').addEventListener('input',ev=>{needle=ev.target.value;redraw()});
 $('taskPick').addEventListener('change',ev=>{taskFilter=ev.target.value;redraw()});
 $('dimPick').addEventListener('change',ev=>{dimFilter=ev.target.value;redraw()});
 $('kindPick').addEventListener('change',ev=>{kindFilter=ev.target.value;redraw()});
}
function refsFor(c){
 let [p,goal]=S.items[c.cl],[type,n,page,what]=S.requests[c.go];
 let desc='<div class="stdBasis"><div><b>'+courseKind(c)+'学习要求</b><p>'+what+'</p><small>五（二）'+type+'（'+n+'）　'+stdLink(page)+'</small></div>'+
 '<div><b>任务群 '+c.group+' · '+cnLabel(c)+'</b><p>'+goal+'</p><small>学习目标与内容（'+c.cl.split('.')[1]+'）　'+stdLink(p)+'</small></div></div>';
 return desc+'<h4>学业质量水平二 · 本课侧重</h4>'+Array.from(c.z,k=>{let x=S.dims[k];return '<p class="quality"><b>'+x[0]+'</b>　'+x[1]+' '+stdLink(x[2],'第 '+x[2]+' 页')+'</p>'}).join('')+
 '<p class="oldRef">以上为高中语文课标 2025 年修订版的教学转述。对照项目内 2020 年修订版，可查第四部分任务群 '+c.group+'，从纸页第 '+S.old[c.group]+' 页起。</p>'
}
function tagsFor(c){return '<div class="stdTags"><span>群 '+c.group+' · '+cnLabel(c)+'</span>'+Array.from(c.z,k=>'<span>'+S.dims[k][0]+'</span>').join('')+'</div>'}
function explanation(c){return '<div class="stdKey">'+c.f.map((s,i)=>'<div><strong>0'+(i+1)+'　'+esc(s)+'</strong><p>'+esc(c.a[i])+'</p></div>').join('')+'</div>'}
function memoryFor(c){
 return c.rec?'<div class="stdRec"><b>附录 1 · 推荐背诵</b>　'+c.rec[0]+'　'+stdLink(c.rec[1],'第 '+c.rec[1]+' 页')+'<p>'+esc(c.rec[2])+'</p></div>':''
}
function stdCard(b){
 const i=levels.indexOf(b),c=SL[i],x=stats[i],g=S.items[c.cl];
 let buckets=['直接设问','引文或选项','默写定位'].map(n=>[n,db.rows.filter(r=>r.r.includes(b)&&r.rel===n).length]).filter(e=>e[1]>0);
 return '<section class="stdLesson"><div class="line"><div><small>'+esc(pos(b))+'</small><h2>'+esc(b)+'</h2></div><div class="flex stdBtns">'+(rdMode?'<button data-rdhome>‹ 真题对读目录</button>':duoMode?'<button data-phhome>‹ 双篇对读</button>':mqMode?'<button data-phhome>‹ 名家点睛目录</button>':phMode?'<button data-phhome>‹ 哲思目录</button>':'<button data-view="6">‹ 课文目录</button>')+'<button data-rdshow>真题对读 ↓</button><button data-phsee>哲学思辨 ↓</button><button data-mqsee>名家点睛 ↓</button><button data-zwsee>作文素材 ↓</button><button data-stdcopy="'+i+'">复制备课卡</button><button data-prguides="'+i+'">打印本篇</button></div></div>'+
 tagsFor(c)+'<p class="stdObjective">'+esc(g[1])+'</p><details class="basis"><summary>查看课标条目与学业质量依据 <small>2025 年修订版 · 第 '+g[0]+' 页</small></summary>'+refsFor(c)+'</details>'+
 '<div class="focusHead"><h3>重点考点</h3><small>依课标与教材整理</small></div>'+explanation(c)+
 '<div class="stdPrompt"><b>课堂设问 · 自拟</b><p>'+esc(c.q)+'</p></div><div class="cdInline screen">'+desk.addBtn('b'+i)+desk.planBtn('b'+i,'课文＋真题组课')+desk.planBtn('b'+i,'哲思对读组课','pair')+'<button data-hop="1">直达真题 ↓</button></div>'+memoryFor(c)+rdPanel(i)+phLesson(i)+mqLesson(i)+zwLesson(i)+
 '<div class="line edge"><small>'+(x.a?'卷中涉及 '+x.a+' 条':'暂未收录直接涉及本篇的题')+'　·　教学迁移 '+x.b+' 条</small><button class="prim" data-hop="1">查看下方真题 ↓</button></div></section>'+
 '<div class="smrow screen" id="fromPapers">'+[['','全部关联'],['卷中涉及','只看卷中涉及'],...buckets.map(([n,f])=>[n,n+' '+f]),['教学迁移','只看迁移']].map(([a,t])=>'<button data-rel="'+a+'" '+(cur('relation')===a?'class="chosen"':'')+(a==='卷中涉及'&&!x.a||a==='教学迁移'&&!x.b?' disabled':'')+'>'+t+'</button>').join('')+'</div>'
}
function asText(i){
 const t=levels[i],c=SL[i],g=S.items[c.cl],[type,n,page,what]=S.requests[c.go];
 return [t+'　'+pos(t),'学习任务群 '+c.group+'　'+cnLabel(c)+'　学习目标与内容（'+c.cl.split('.')[1]+'）　课标第 '+g[0]+' 页',g[1],courseKind(c)+'要求　'+what+'（第 '+page+' 页）','素养侧重　'+Array.from(c.z,k=>S.dims[k][0]).join('、'),'课堂设问（自拟）　'+c.q,...c.f.map((v,j)=>(j+1)+'．'+v+'　'+c.a[j]),c.rec?'推荐背诵　附录 1 第 '+c.rec[1]+' 页　'+c.rec[2]:'','依据《普通高中语文课程标准》2025 年修订版整理。',phText(i),mqText(i),zwText(i),pwText(i)].filter(Boolean).join('\n')
}
async function copyGuide(bt,i,mq=false){
 const s=mq==='rd'?rdText(i):mq==='pw'?pwText(i):mq==='zw'?zwText(i):mq?mqText(i):asText(i);let ok=false;
 try{await navigator.clipboard.writeText(s);ok=true}catch{
 const ta=document.createElement('textarea');ta.value=s;document.body.appendChild(ta);ta.select();try{ok=document.execCommand('copy')}catch{}ta.remove()}
 bt.textContent=ok?'已复制':'请选中卡片文字复制';setTimeout(()=>bt.textContent=mq==='rd'?'复制学生题单':mq==='pw'?'复制哲思卡':mq==='zw'?'复制素材卡':mq?'复制引语与收束':'复制备课卡',2100)
}
function printGuides(arr,one){
 return '<section class="stdPaper"><h2>'+(one?'高中语文 · 单篇备课卡':'高中语文 · 课标考点清单')+'</h2><p>按 2025 年修订版课标与人教版教材整理　·　'+arr.length+' 个条目　·　'+arr.length*3+' 个考点</p>'+arr.map(c=>{
 let i=c.num-1,t=levels[i],x=stats[i];
 return '<article><h2>'+esc(t)+'</h2><small>'+esc(pos(t))+'　·　卷中涉及 '+x.a+' 条　·　迁移 '+x.b+' 条</small>'+tagsFor(c)+(one?refsFor(c):'<p>'+esc(S.items[c.cl][1])+'（第 '+S.items[c.cl][0]+' 页）</p>')+'<div class="stdPrompt"><b>课堂设问 · 自拟</b><p>'+esc(c.q)+'</p></div>'+explanation(c)+memoryFor(c)+(one?phPaper(phCards[i],false,true)+zwSheets([zu[i]],false)+pwSheets([zu[i]],false):'')+'</article>'
 }).join('')+'</section>'
}
function printStandards(which){
 let one=which!=='all',arr=one?[SL[+which]]:stdFind();
 if(!arr.length)return;
 if(arr.length>20&&!confirm('将为 '+arr.length+' 个条目生成含讲评的备课清单。继续预览吗？'))return;
 guidePrint=window.scrollY; $('out').innerHTML=printGuides(arr,one);window.print()
}

function formatted(t,m=[]){
 let p=0,s='';
 for(const [i,j,tag] of m){s+=esc(t.slice(p,i))+'<span class="mk-'+tag+'">'+esc(t.slice(i,j))+'</span>';p=j}
 return s+esc(t.slice(p))
}
function pics(id){
 let a=db.pictures[id]||[],opt=['22A_4','22E_4','22Y_1'].includes(id);
 if(!a.length)return '';
 return '<div class="figs '+(opt?'choices':'')+'">'+a.map((x,i)=>'<figure>'+(opt?'<b>'+'ABCD'[i]+'．</b>':'')+'<img alt="'+(opt?'选项 '+'ABCD'[i]:'试题配图 '+(i+1))+'" src="data:image/webp;base64,'+db.fig[x]+'"></figure>').join('')+'</div>'
}
function variants(r){
 return hasExtra(r)?[{q:r.q,a:r.a,e:r.e||r.tips,title:r.ver,link:r.alink},...db.alternates[r.c]]:[{q:r.q,a:r.a,e:r.e||r.tips,title:'',link:r.alink}]
}
function material(r,plain=false){
 if(!r.mid)return '';
 let v=db.mats[r.mid],n=db.rows.filter(s=>s.mid===r.mid).map(s=>s.base[2]),title='阅读材料'+(n.length>1?'　·　第 '+n[0]+' 至 '+n[n.length-1]+' 题共用':'');
 let txt='<div class="text material">'+formatted(v.text,v.marks)+'</div>'+pics(r.mid);
 if(plain)return '<section class="passage"><h4>'+title+'</h4>'+txt+'</section>';
 return '<details class="fold passage"><summary>'+title+'<small>'+esc(v.text.replace(/^.{0,28}?完成.{0,9}?。/,'').trim().slice(0,19))+'…</small></summary>'+txt+'</details>'
}
function stem(r,all=true){
 const vv=variants(r);
 return vv.map((v,i)=>'<div class="prompt">'+(v.title?'<b class="ver">'+esc(v.title)+'</b>':'')+'<div class="text question">'+(r.g==='名篇默写'?formatted(v.q,i?[]:r.qmk).replace(/＿+/g,'<span class="fillpoem">＿＿＿＿＿＿</span>'):formatted(v.q,i?[]:r.qmk))+'</div>'+(i?'':pics(r.c+'_'+r.base[2]))+'</div>').join('')
}
function solution(r,plain=false){
 let vv=variants(r),writing=r.g==='写作';
 let z=vv.map((v,i)=>{
 let note=i?'异卷参考 · 整理':r.asrc,expKind=i?'分项讲解':r.e?(r.own||r.asrc==='备课拟答'||r.asrc==='备课校订'?'解题分析 · 整理':'参考解析'):'讲解提示 · 整理';
 return '<div class="response"><div class="line"><b>'+(v.title?esc(v.title)+'　':'')+(writing&&v.a.length>510?'参考例文':writing&&r.asrc.includes('构思')?'构思示例':'参考作答')+'</b><small>'+esc(note)+'</small></div><div class="text answer">'+esc(v.a)+'</div><b class="whytit">'+expKind+'</b><div class="text why">'+esc(v.e)+'</div>'+(v.link?'<div class="source screen">'+(r.proof&&!i?'<div class="examProof">'+link(r.proof[0],esc(r.proof[1]))+(r.moreProof||[]).map(x=>link(x[0],esc(x[1]))).join('')+link(v.link,esc(r.proof[2]))+'</div>':link(v.link,r.asrc==='备课校订'?'对照参考资料':'核对答案出处'))+'</div>':'')+'</div>'
 }).join('');
 return plain?z:'<details class="fold key"><summary>'+(writing?'查看参考作答与审题思路':r.e?'查看参考答案与解析':'查看参考答案与讲解提示')+'</summary>'+z+'<button data-copy="'+r.i+'" data-teacher="1">复制题目与讲解</button></details>'
}
function notice(r){if(r.verified)return '<small class="source cdProof screen">'+esc(r.verified[0])+'　'+link(r.verified[1],'核对底本')+'</small>';return r.risk?'<div class="warn">此题的'+r.risk+'格式可能不全，使用前请核对卷源。'+(r.where?esc(r.where):'')+'</div>':r.rec?'<small class="source">强调位置据题面与语境整理，可对照卷源确认。</small>':''}
function original(r){
 let alt=hasExtra(r),count=r.mid?db.rows.filter(x=>x.mid===r.mid).length:0;
 return rdLinks(r)+material(r)+stem(r)+notice(r)+'<div class="act screen">'+desk.compareBtn(r)+desk.addBtn('q'+r.id,true)+desk.planBtn('q'+r.id,'按考点组课')+desk.retryBtn(r)+'<button data-copy="'+r.i+'">复制题目'+(r.mid?'和材料':'')+'</button>'+(count>1?'<button data-set="'+r.i+'">同材料 '+count+' 题</button>':'')+'<button data-alone="'+r.i+'">单题投屏</button><button type="button" data-copy-exam="'+esc(r.id)+'" title="直达本题，收件人也能查看答案和整座检索库" aria-live="polite">复制本题链接</button></div>'+zwRelated(r)+solution(r)
}
function printSet(rows,teacher){
 let done=new Set();
 let text='<div class="printset"><h2>高考语文 · '+esc(cur('book')||'专题练习')+'</h2><p>'+rows.length+' 道题　'+(teacher?'教师版':'姓名 __________________　日期 __________')+'</p>';
 let bundles=new Map();
 for(let r of rows){let k=r.mid||'q'+r.id;if(!bundles.has(k))bundles.set(k,[]);bundles.get(k).push(r)}
 const sorted=Array.from(bundles.values()).flat();
 sorted.forEach((r,i)=>{
 text+='<section class="paperq"><h3>'+(i+1)+'.　'+label(r)+'</h3>';
 if(r.mid&&!done.has(r.mid)){text+=material(r,true);done.add(r.mid)}
 text+=stem(r)+(r.risk?'<small>请对照原卷确认'+r.risk+'处。</small>':'')+(!['选项辨析','默写','断句'].includes(r.mode)?'<div class="answerSpace"></div>':'')+'</section>'
 });
 if(teacher)text+='<section class="answerpage"><h2>参考答案与讲评</h2>'+sorted.map((r,i)=>'<div class="paperq"><h3>'+(i+1)+'.　'+label(r)+'　·　'+esc(r.t)+'</h3>'+solution(r,true)+'<p class="extraHint">'+esc(r.u)+'</p></div>').join('')+'</section>';
 return text+'</div>'
}
function stage(r){
 const dlg=$('stage');dlg.innerHTML='<div class="line stagehead"><b>'+label(r)+'</b><div class="flex"><button data-zoom="-1">缩小</button><button data-zoom="1">放大</button><button class="prim" data-close="1">退出投屏</button></div></div><section class="stagebody">'+material(r,true)+stem(r)+(r.risk?'<small>请对照原卷确认'+r.risk+'位置。</small>':'')+solution(r)+'</section>';
 dlg.showModal();dlg.scrollTop=0
}
async function copyWork(bt,r,teacher){
 let box=document.createElement('div');
 box.innerHTML='<h3>'+label(r)+'</h3>'+material(r,true)+stem(r)+(teacher?solution(r,true):'');
 box.querySelectorAll('.screen').forEach(a=>a.remove());
 box.querySelectorAll('.text').forEach(a=>a.innerHTML=a.innerHTML.replaceAll('\n','<br>'));
 box.querySelectorAll('img').forEach(a=>a.style='max-width:96%;height:auto');
 box.querySelectorAll('.mk-u,.mk-wave,.mk-dot').forEach(a=>{a.style='text-decoration:underline'});
 let plain=label(r)+'\n'+(r.mid?db.mats[r.mid].text+'\n\n':'')+variants(r).map(v=>(v.title?v.title+'\n':'')+v.q+(teacher?'\n\n参考作答\n'+v.a+'\n\n讲解\n'+v.e:'')).join('\n\n');
 let hasPic=box.querySelector('img'), prev=bt.textContent;
 let ok=false;
 try{
 await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([plain],{type:'text/plain'}),'text/html':new Blob([box.innerHTML],{type:'text/html'})})]);ok=true;bt.textContent=hasPic?'已复制，请核对粘贴的图片':'已复制'
 }catch{
 try{await navigator.clipboard.writeText(plain);ok=true}catch{let ta=document.createElement('textarea');ta.value=plain;(document.querySelector('dialog[open]')||document.body).appendChild(ta);ta.select();try{ok=document.execCommand('copy')}catch{}ta.remove()}
 bt.textContent=ok?(hasPic?'已复制文字，图片请用打印版':'已复制文字'):'请选中文本复制'
 }
 setTimeout(()=>bt.textContent=prev,2600)
}
function explain(){
 return '<div class="note cdGuide"><h2>备课夹使用方法</h2><p>在全库搜索中用空格组合关键词，或直接输入卷名和题号。点结果可进入原目录，点“加入备课夹”可留在当前页面继续选材。</p><p>课文、专题和范文页的组课按钮会另建课时。备课夹可以重排条目、补齐同材料题、添加同考点训练，或合并原来的“我的选题”。教学迁移仅表示能力相近。卷面分只汇总独立加入的真题，共用分值与选做题按原卷规则提示。</p><p>阅读题旁点“原文对读”，可在同一组题内切换。原文与题目各自滚动，点题面或讲解中的原词回到原文。标色只表示文字相同，请结合上下文判断。</p><p>课后将需要重做的原题加入复练本，自选错因。推荐题优先同考点，并显示是否属于同专题迁移。复练本的次数统计来自你的记录，和十年高考考频分开计算。</p><p>投屏时先出示任务，再展开讲评。练习单保留所选范文和阅读材料，省去解析、私人备注和仿写示例。学生版、教师版下载为不同的离线文件。课时名称对两版可见。</p><p>文件保存在浏览器允许的本地存储中。建议在使用后下载全部备份。合并备份会跳过相同课时。离线练习单和讲义只含选定的内容，不能用作数据备份。</p></div><div class="note"><h2>题面勘校</h2><p>修复部分 Word 公式占位、域代码、错位题号与串入的答案标签。题面中断开语句的站点标记已移出，卷源保留在各题和下方清单中。选项与强调位置的重点勘校可由以下底本复核。</p>'+db.rows.filter(x=>x.verified).map(x=>'<div class="lst"><button data-cd="go" data-it="q'+x.id+'">'+esc(label(x))+'</button><div>'+esc(x.verified[0])+'　'+link(x.verified[1],'核对底本')+'</div></div>').join('')+'</div>'+
 '<div class="note"><h2>备课版的使用范围</h2><p>数字按索引记录计算。74 套常规试卷共 1,750 条记录，含选做与附加题。题干和材料为卷面转录，版式经过整理，部分强调格式按题干及语境补标，少量字形、加点、画线与表格可能有偏差。</p><p>题中直接设问、引文、选项和默写均计入“卷中涉及”。“教学迁移”用于同能力训练。点开课文时先显示前者。选项中的引文也可能是命题者设置的错误项。</p><p>“参考解析”来自卷源资料或其整理。“解题分析 · 整理”为补写内容，校订题与参考资料可能存在差异。只给答案或评分要点的题另配“讲解提示”，用于引导学生定位依据和组织回答。作文可见参考例文或审题构思，开放题可有多种答法。备课拟答与校订不是官方评分标准。</p><p>在“我的选题”中可按共用材料合并打印。学生版不显示答案和考点，教师版在末尾另附讲评。使用页面中的打印按钮可避免浏览器直接打印时带上已展开的答案。</p><p>本文件供个人备课。来源包括学科网、考试卷网、良师宝、高考直通车、启蓝教育、教育在线和新试卷网。'+link("https://rwrx.org/e-2026-tj-language-writing/","2026 天津仿写图题")+'亦参照人文日新。原资料权利归原权利人，请勿公开分发。</p></div>'
}


db.rows.forEach((r,i)=>{r.i=i;r.id=r.c+'-'+r.base[2];r.match=clean([r.base.join(''),r.g,r.f,r.t,r.u,r.rel,r.n,...read(r),...r.detail.flat(),r.q,db.mats[r.mid]?.text||'',r.a,r.e,r.tips,...(hasExtra(r)?variants(r).flatMap(v=>[v.q,v.a]):[])].join('|'))});
const cur=k=>$(k).value;
// The paper and textbook views share the same question IDs and selections.
const exam={year:'',kind:'',sc:false,key:'',code:'',q:'',group:'',rel:'',mid:'',open:null,print:false,top:0};
let fromExam=null;
const examNum=r=>r.base[2], examName=k=>db.src[k][0]+' 年 · '+db.src[k][1];
const examClean=s=>clean(String(s).normalize('NFKC')).replace(/iii|三/g,'3').replace(/ii|二/g,'2').replace(/i|一/g,'1').replace(/[年（）()，。·《》“”]/g,'');
const examLabel=r=>[r.n==='常规'?'':r.n,String(examNum(r))===r.sub?'':'底本 '+r.sub].filter(Boolean).join(' · ');
const examTopic=r=>r.f.replace(/ · (另见默写分项|见写作分题)$/,'');
const examRefs=db.rows.map(r=>read(r).map((t,j)=>{
 const idx=levels.indexOf(t),c=SL[idx],focus=db.pFocus[r.id][j],direct=r.r.includes(t);
 const [point,explain]=typeof focus==='number'?[c.f[focus-1],c.a[focus-1]]:focus.split('/');
 const tasks=r.g==='写作'?r.detail.filter(d=>d[2]===t).map(d=>d[0]+' · '+d[1]+'　'+d[4]):[];
 return {t,idx,point,explain,dir:direct,kind:direct?r.rel:'教学迁移',tasks}
}));
const examList=Object.entries(db.src).map(([code,[year,title]])=>{
 const rows=db.rows.filter(r=>r.c===code).sort((a,b)=>examNum(a)-examNum(b)),sc=db.route.includes(code);
 const kind=/全国|新高考/.test(title)?'全国卷':title;
 const essays=rows.filter(r=>r.g==='写作'&&!r.n.includes('微写作')).flatMap(r=>r.detail.map(d=>d[1]));
 const names=Array.from(new Set(rows.flatMap(r=>r.r)));
 const titleKey=examClean(title).replace('卷',''),n=titleKey.slice(-1);
 const alias=kind==='全国卷'&&/[123]/.test(n)?[...(year===2020&&/新高考/.test(title)?[]:['全国'+n,'全国卷'+n]),...(code.endsWith('X')||code.endsWith('Y')?['新高考'+n,'新高考全国'+n,'新课标'+n,'新课标全国'+n,'全国新高考'+n,'全国新课标'+n]:[])]:[];
 const tags=[title,titleKey,kind,title.replace('卷','')+'高考',...alias,sc?'四川':''].flatMap(v=>[v,v+'卷']).filter(v=>v&&v!=='卷');
 return {code,year,title,kind,rows,sc,essays,names,count:rows.filter(r=>r.r.length).length,match:examClean([...tags.map(s=>year+''+s),...essays,...names].join('|'))}
}).sort((a,b)=>b.year-a.year);
const examActive=()=>examList.find(p=>p.code===exam.code);
const examFilter=()=>examList.filter(p=>(!exam.year||+exam.year===p.year)&&(!exam.kind||p.kind===exam.kind)&&(!exam.sc||p.sc)&&exam.key.trim().split(/\s+/).every(w=>{const k=examClean(w);if(p.year===2020&&p.title.startsWith('新高考')&&/^(?:2020)?全国卷?[123]卷?$/.test(k))return false;return p.match.includes(k)}));
const examYears=[...new Set(examList.map(p=>String(p.year)))];
const examKinds=[...new Set(examList.map(p=>p.kind))];
const examShort=p=>p.essays.join(' / ');
function examTile(p){
 const names=p.names.slice(0,2).join('、')+(p.names.length>2?'等':'');
 return '<button class="exTile" data-exam="'+p.code+'" aria-label="'+esc(examName(p.code))+'，'+p.rows.length+' 题"><span class="line"><strong>'+esc(p.title)+'</strong><span>'+p.rows.length+' 题　<span class="exArrow">→</span></span></span>'+
 '<span class="exEssay" title="'+esc(examShort(p))+'">写作　'+esc(examShort(p))+'</span><span class="exTileBase"><b>卷中涉及 '+p.count+' 题</b><span>'+esc(names||'可查迁移练习')+'</span></span></button>'
}
function examResults(){
 const a=examFilter();
 if(!a.length)return '<div class="empty">没有匹配的试卷。<button data-exreset>清除筛选</button></div>';
 return '<div class="line exCount"><b>'+a.length+' 套试卷　·　'+a.reduce((v,p)=>v+p.rows.length,0).toLocaleString('en-US')+' 条题目记录</b><small>按年份从近到远排列，含选做和附加题</small></div>'+examYears.map(y=>{
 const rows=a.filter(p=>p.year==y);
 return !rows.length?'':'<section class="exYear"><h3>'+y+' <small>年　'+rows.length+' 套</small></h3><div class="exGrid">'+rows.map(examTile).join('')+'</div></section>'
 }).join('')
}
function examHome(){
 return '<section class="home exHome"><div class="line"><div><h2>按试卷备课</h2><p class="muted">选一套卷，按题号查看考点与相关课文。点开题目可读原题、答案和讲解。</p></div><input id="exKey" type="search" placeholder="搜年份、卷名、写作主题或卷中篇名" aria-label="搜索试卷" value="'+esc(exam.key)+'"></div>'+
 '<div class="flex shelfselect exYears">'+['',...examYears].map(y=>'<button data-exyear="'+y+'" aria-pressed="'+(exam.year===y)+'" class="'+(exam.year===y?'chosen':'')+'">'+(y||'全部年份')+'</button>').join('')+'</div>'+
 '<div class="flex exPick">'+choice('exKind','全国及各地试卷',exam.kind,examKinds.map(k=>[k,k==='全国卷'?'全国卷（含新高考）':k]))+'<label><input id="exSC" type="checkbox" '+(exam.sc?'checked':'')+'> 只看四川所用卷型</label><button data-exreset>清除筛选</button></div></section><div id="exResult" aria-live="polite">'+examResults()+'</div>'
}
function examHook(id,field,event,rerender){
 $(id).addEventListener(event,ev=>{
 exam[field]=field==='sc'?ev.target.checked:ev.target.value;
 if(rerender)rerender();else $('exResult').innerHTML=examResults()
 })
}
function examIndex(r){
 return clean([kBoard(r),kTopic(r),kArea(r),r.g,r.t,r.f,r.mode,r.sub,r.n,r.q,...r.detail.flat(),...examRefs[r.i].flatMap(a=>[a.t,a.kind,a.point,a.explain||''])].join('|'))
}
kSetup();revSetup();stInit();
const examTerms=db.rows.map(examIndex);
function examRows(){
 const words=exam.q.trim().split(/\s+/).filter(Boolean);
 return examActive().rows.filter(r=>(!exam.group||exam.group===kBoard(r))&&(!exam.mid||r.mid===exam.mid)&&
 (!exam.rel||(exam.rel==='卷中涉及'?r.r.length>0:exam.rel==='教学迁移'?examRefs[r.i].some(x=>!x.dir):r.rel===exam.rel))&&
 words.every(w=>{let m=w.match(/^第?(\d+)题?$/);return m?Number(m[1])===examNum(r):examTerms[r.i].includes(clean(w))}))
}
function examReset(){exam.group=exam.rel=exam.q=exam.mid='';exam.open=null}
// The same short lesson can be reached from 教材目录, a philosophy reading and each source question.
let rdMode=false,rdKind='',rdTop=0;
const rdCards=db.practice;
const rdQuestions=new Map(db.rows.map(r=>[r.id,r]));
const rdReverse=new Map();
const rdNormalize=s=>String(s).normalize('NFKC').toLowerCase().replace(/(20\d\d)年?/g,'$1').replace(/新课标/g,'新高考').replace(/(高考|全国)(?:第)?(iii|ii|i|三|二|一|1|2|3)卷/g,(_,z,j)=>z+({i:1,ii:2,iii:3,一:1,二:2,三:3}[j]||j)+'卷').replace(/[《》·、，。,\.。 \s“”()（）]/g,'');
const rdSearchLabels=['课文与真题对读','对读练习','真题练习','学生题单'];
function rdWords(s){
 // Keep the exact question number and the optional subquestion separate.
 return s.normalize('NFKC').replace(/(20\d{2})年?/g,' $1 ').replace(/第\s*(\d{1,2})\s*题/g,' 第$1题 ').split(/\s+/).filter(Boolean).map(rdNormalize)
}
const rdFindTerms=rdCards.map((d,i)=>{
 const words=[levels[i],d.kind,d.label,...d.tags,...d.ids,d.ex,phCards[i].question,phCards[i].ask,...d.evi,d.ask,...SL[i].f,...rdSearchLabels,...rdTags(d)];
 for(const id of d.ids){
  if(!rdReverse.has(id))rdReverse.set(id,[]);
  rdReverse.get(id).push(d);
  const r=rdQuestions.get(id);
  words.push(r.g,r.f,r.t,r.base.join(' '),'第'+r.base[2]+'题',d.tags[d.ids.indexOf(id)].split(' · ')[0]+'第'+r.base[2]+'题')
 }
 return rdNormalize(words.join('|'))
});
function rdShare(key,title){
 return '<button type="button" data-copy-lesson="'+key+'" title="链接会打开整座检索库，收件人可查看讲评与答案。发给学生可用复制学生题单。" aria-live="polite">'+title+'</button>'
}
function rdShareTip(){
 return '<p class="rdShareNote">学生链接可以查看全部 144 份练习，仅含问题和提示。教师链接可打开整库与讲评。</p>'
}
function learnerButton(n){
 return '<button type="button" class="lcCopy" data-learner="'+n+'" aria-live="polite" title="学生网页含全部 144 份练习，只有题目与提示">'+(n?'复制本课学生链接':'复制学生目录链接')+'</button><button type="button" data-studentqr="'+n+'" class="lcQRBtn" aria-haspopup="dialog" title="'+(n?'投屏本课学生练习二维码':'投屏全部学生练习二维码')+'">学生扫码</button>'
}
function learnerAddress(id){
 const n=Number(id);
 if(!Number.isInteger(n)||n<0||n>rdCards.length||String(n)!==String(id)||!/^[a-f0-9]{32}$/.test(db.studentEntry))return '';
 const host=typeof location!=='undefined'&&location.origin==='https://yuwen-2017-2026.kongcartier.chatgpt.site'?'https://yuwen-2017-2026.kongcartier.chatgpt.site/':'https://ellison-zhou.github.io/yuwen-classroom/';
 return host+'learn.html'+(n?'?lesson='+n:'')+'#'+db.studentEntry
}
async function copyLearner(id,bt){
 const url=learnerAddress(id);if(!url)return;
 const label=id==='0'?'复制学生目录链接':'复制本课学生链接';
 const parent=bt.parentNode;
 let box=parent.querySelector('.lcManual');
 try{
  await navigator.clipboard.writeText(url);
  if(box)box.hidden=true;
  bt.textContent='已复制学生链接';
  setTimeout(()=>{if(bt.isConnected)bt.textContent=label},2200)
 }catch{
  if(!box){
   box=document.createElement('div');box.className='lcManual';
   box.innerHTML='<label>请长按或选中下方的学生链接，复制整行。<input readonly type="text" aria-label="学生练习链接"></label><button type="button" data-lcclose>收起</button>';
   parent.appendChild(box)
  }
  box.hidden=false;
  const input=box.querySelector('input');input.value=url;input.onclick=()=>input.select();
  box.scrollIntoView({block:'center'});input.focus();input.select();input.setSelectionRange?.(0,url.length)
 }
}

function qrGrid(packed){
 const str=atob(packed),side=str.charCodeAt(0),outer=side+10;
 if(side<21||side>57||str.length!==1+Math.ceil(side*side/8))throw Error('二维码数据不完整');
 let path='';
 const ink=(x,y)=>{const k=y*side+x;return str.charCodeAt(1+(k>>3))&(128>>(k%8))};
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  if(!ink(x,y))continue;
  let a=x;while(x+1<side&&ink(x+1,y))x++;
  path+='M'+(a+5)+' '+(y+5)+'h'+(x-a+1)+'v1H'+(a+5)+'Z'
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+outer+' '+outer+'" role="img" aria-label="学生练习二维码" shape-rendering="crispEdges"><rect width="'+outer+'" height="'+outer+'" fill="white"/><path fill="#112f2b" d="'+path+'"/></svg>'
}
function showStudentQR(id,trigger){
 const url=learnerAddress(id);
 if(!url)return;
 const n=Number(id), site=url.startsWith('https://ellison-zhou.github.io/')?0:1;
 const caption=n?levels[n-1]:'课文与真题对读';
 const dlg=document.createElement('dialog');
 dlg.id='lcQrPanel';dlg.setAttribute('aria-labelledby','lcQrBook');
 dlg.setAttribute('aria-modal','true');
 dlg.innerHTML='<div class="lcQrTop"><span>学生练习　'+(n?String(n).padStart(3,'0')+' / 144':'全部 144 篇')+'</span><button type="button" autofocus aria-label="关闭学生二维码">关闭</button></div><h2 id="lcQrBook">'+esc(caption)+'</h2><div class="lcQrBox">'+qrGrid(db.studentQrs[site][n])+'</div><p>用微信扫一扫，打开'+(n?'本课练习':'练习目录')+'。</p><a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">直接打开学生页 ↗</a>';
 const release=()=>{dlg.remove();if(trigger.isConnected)trigger.focus()};
 const close=()=>{if(typeof dlg.close==='function')dlg.close();else release()};
 dlg.addEventListener('close',release,{once:true});
 dlg.querySelector('button').addEventListener('click',close);
 dlg.addEventListener('click',e=>{if(e.target!==dlg)return;const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()});
 document.body.appendChild(dlg);
 if(typeof dlg.showModal==='function')dlg.showModal();else{dlg.setAttribute('open','');dlg.classList.add('lcFallback');dlg.querySelector('button').focus()}
}

function rdIntro(){
 return '<div class="rdIntro"><p>先做真题，再找两处课文依据，最后回答一个追问。学生题单和投屏只显示问题与提示。</p><p>“卷中涉及”包括题干、选项、默写与整本书阅读。“教学迁移”选用方法相通的题目，卷面未必出现这篇课文。</p></div>'
}
function rdTags(d){
 return d.tags.map((s,j)=>s+(d.n===107?' · 山东版':d.n===141&&!j?' · 江苏、山东版':''))
}
function rdIndex(){
 const words=rdWords(needle);
 const found=stdFind(true).map(c=>rdCards[c.num-1]).filter(d=>words.every(w=>rdFindTerms[d.n-1].includes(w)));
 const choose=k=>found.filter(d=>!k||((d.kind==='教学迁移')===(k==='transfer')));
 const ls=choose(rdKind);
 const opts=[['','全部'],['cited','卷中涉及'],['transfer','教学迁移']];
 const top='<div class="rdHeader"><div class="rdKinds">'+opts.map(([k,t])=>'<button type="button" data-rdkind="'+k+'" aria-pressed="'+(k===rdKind)+'">'+t+' '+choose(k).length+'</button>').join('')+'</div><div class="rdCount"><b>'+ls.length+' 份练习</b><span>'+new Set(ls.flatMap(d=>d.ids)).size+' 道真题</span><button type="button" data-rdseek>搜篇名或题号 ↑</button>'+learnerButton(0)+rdShare('read','复制教师目录链接')+'</div></div>';
 if(!ls.length)return top+'<div class="empty">没有符合筛选条件的对读练习。<button data-stdreset>清除筛选</button></div>';
 return top+shelfBooks.map(b=>{
  const part=ls.filter(d=>db.book[levels[d.n-1]][0]===b);if(!part.length)return '';
  return '<section class="rdShelf"><h2>'+esc(b)+' <small>'+part.length+' 份</small></h2><div class="rdGrid">'+part.map(d=>{
   const i=d.n-1;
   return '<button class="rdEntry" type="button" data-rdgo="'+d.n+'"><span class="rdTag"><span>'+String(d.n).padStart(3,'0')+'　'+esc(d.kind)+'</span><span>'+esc(rdQuestions.get(d.ids[0]).g)+'</span></span><b>'+esc(levels[i])+'</b><span class="rdLabel">'+esc(d.label)+'</span><span class="rdSrc">'+esc(rdTags(d).join('　/　'))+'</span></button>'
  }).join('')+'</div></section>'
 }).join('')
}
function rdLinks(r){
 const ls=rdReverse.get(r.id);
 if(!ls)return '';
 return '<div class="rdMatches screen"><b>课文与真题对读</b>'+ls.map(d=>'<button type="button" data-rdgo="'+d.n+'" data-rdrow="'+r.i+'"><span>'+esc(levels[d.n-1])+'</span> · '+esc(d.kind)+'<small>'+esc(d.label)+'</small></button>').join('')+'</div>'
}
function rdCaption(i){
 const p=phCards[i],b=db.book[levels[i]];
 return b[0]+' · '+([22,61].includes(i)?'阅读指导':'教材')+'第 '+b[2]+' 页起'+(p.num?' · 课件第 '+p.page+' 页':' · 学习活动')
}
function rdText(i){
 const d=rdCards[i],p=phCards[i];
 return ['课文与真题对读　'+levels[i]+'　'+d.label,rdCaption(i),'',p.num?'课件原问':'活动问题',p.question,'','一、真题任务（改述）　'+d.kind,...rdTags(d),d.ex,d.task,'','二、'+(p.num?'回到课文':'回到活动'),'甲　'+d.evi[0],'乙　'+d.evi[1],p.ask,'','三、再追问',d.ask,'用一句话回应，再补一处依据。'].join('\n')
}
function rdBody(i,mode){
 const d=rdCards[i],p=phCards[i],full=mode==='live',pub=mode==='student';
 const block=(k,name,body,label,answer)=>{
  const tail=full?'<details class="rdGuide"><summary>'+label+'</summary><p>'+esc(answer)+'</p></details>':mode==='teacher'?'<p class="rdTeach"><b>'+label+'</b>　'+esc(answer)+'</p>':pub?'<div class="rdBlanks" aria-hidden="true"><i></i><i></i><i></i></div>':'';
  return '<section class="rdStep"><h4><span>0'+k+'</span>'+name+'</h4>'+body+tail+'</section>'
 };
 const titles=rdTags(d).map((t,k)=>full?'<button type="button" data-rdq="'+d.ids[k]+'" data-rdfrom="'+d.n+'">'+esc(t)+'　看原题 →</button>':'<span>'+esc(t)+'</span>').join('');
 let a='<div class="rdQuestion"><b>'+(p.num?'课件原问':'活动问题')+'</b><p>'+esc(p.question)+'</p></div>';
 a+=block(1,'真题任务 · 改述','<div class="rdSources"><strong>'+esc(d.kind)+'</strong>'+titles+'</div><p>'+esc(d.ex)+'</p>'+(mode==='teacher'?'':'<p class="rdHint">'+esc(d.task)+'</p>'),rdQuestions.get(d.ids[0]).g==='写作'?'对照范文':'讲评要点',d.jud);
 a+=block(2,p.num?'回到课文':'回到活动','<div class="rdEvidence">'+d.evi.map((s,j)=>'<div><b>'+(j?'乙':'甲')+'</b><span>'+esc(s)+'</span></div>').join('')+'</div><p>'+esc(p.ask)+'</p>','回读与分析',d.read);
 a+=block(3,'再追问','<p>'+esc(d.ask)+'</p>'+(mode==='teacher'?'':'<p class="rdHint">用一句话回应，再补一处依据。</p>'),'听答提示',d.check);
 return a
}
function rdPanel(i){
 const d=rdCards[i];
 const back=fromExam&&d.ids.includes(db.rows[fromExam.i]?.id)?'<button type="button" data-exbackq>‹ 返回原题</button>':'';
 return '<details class="rdPanel screen" id="rdPanel"><summary><span class="rdTitle"><b>课文与真题对读</b><span>'+esc(d.label)+'</span></span><small>'+esc(rdTags(d).join('　/　'))+'　·　'+esc(d.kind)+'</small></summary>'+
 '<div class="rdInside"><h3>'+esc(levels[i])+'</h3><div class="rdInfo">'+esc(rdCaption(i))+'</div>'+
 '<div class="rdTools">'+back+'<button type="button" data-rdstage="'+d.n+'" class="prim">投屏提问</button><button type="button" data-rdcopy="'+d.n+'">复制学生题单</button><button type="button" data-rdprint="'+d.n+'">打印学生题单</button><button type="button" data-rdprint="'+d.n+'" data-rdkey>打印教师讲评</button>'+learnerButton(d.n)+rdShare('read'+d.n,'复制教师练习链接')+'</div>'+rdShareTip()+
 rdBody(i,'live')+'<div class="rdTools rdFoot"><button type="button" data-rdhome>‹ 真题对读目录</button><button type="button" data-phsee>看哲学故事与解析 ↓</button><button type="button" data-rdhide>收起练习</button></div></div></details>'
}
function rdShow(){
 const section=$('rdPanel');
 if(!section)return;
 section.open=true;
 section.querySelector('summary').focus({preventScroll:true});
 section.scrollIntoView({block:'start'})
}
function rdPresent(i){
 const dlg=$('stage');
 dlg.innerHTML='<div class="line stagehead"><b>课文与真题对读　'+esc(levels[i])+'</b><div class="flex"><button data-zoom="-1">缩小</button><button data-zoom="1">放大</button><button class="prim" data-close>退出投屏</button></div></div><section class="stagebody rdBoard"><h3>'+esc(rdCards[i].label)+'</h3>'+rdBody(i,'board')+'</section>';
 dlg.showModal();dlg.scrollTop=0
}
function rdPrint(i,key){
 phPrint={top:window.scrollY,open:[...document.querySelectorAll('#out details')].map(el=>el.open)};
 $('out').innerHTML='<section class="rdPaper"><div class="rdMast"><b>课文与真题对读　·　'+(key?'教师讲评':'学生练习')+'</b><span>'+(key?esc(rdCaption(i)):'班级　　　　　　 姓名　　　　　　　　')+'</span></div><h2>'+esc(levels[i])+'　<small>'+esc(rdCards[i].label)+'</small></h2>'+rdBody(i,key?'teacher':'student')+'</section>';
 window.print()
}
function rdOpen(n){
 if(!Number.isInteger(n)||n<0||n>rdCards.length)return;
 rdMode=true;duoMode=phMode=mqMode=false;
 rdKind=shelf=taskFilter=dimFilter=kindFilter=needle=duoTopic='';rdTop=duoFocus=0;duoReturn=null;fromExam=null;
 if(n){bookGo(n-1);rdShow()}
 else{nav(6);document.querySelector('.phSwitch')?.scrollIntoView({block:'start'})}
}
function rdClick(v,bt){
 if('studentqr'in v){showStudentQR(v.studentqr,bt);return true}
 if('learner'in v){copyLearner(v.learner,bt);return true}
 if('lcclose'in v){const box=bt.closest('.lcManual');box.hidden=true;box.parentNode.querySelector('[data-learner]')?.focus();return true}
 if('rdgo'in v){
  const i=Number(v.rdgo)-1;if(!rdCards[i])return true;
  if(view===6){if(rdMode)rdTop=window.scrollY;else phBack=window.scrollY}
  const from=Number(v.rdrow);
  if(view===7&&exam.open===from&&rdCards[i].ids.includes(db.rows[from]?.id))fromExam=examSnapshot(from);
  else if('rdrow'in v)fromExam=null;
  bookGo(i);rdShow()
 }else if('rdhome'in v){
  if(rdMode){nav(6);window.scrollTo(0,rdTop)}
  else rdOpen(0)
 }else if('rdseek'in v){
  const input=$('seek');input?.focus({preventScroll:true});input?.scrollIntoView({block:'center'})
 }else if('rdkind'in v){
  rdKind=v.rdkind;$('shelfArea').innerHTML=shelfResult();
  document.querySelector('.rdKinds button[aria-pressed=true]')?.focus({preventScroll:true})
 }else if('rdshow'in v)rdShow();
 else if('rdhide'in v){const el=$('rdPanel');if(el){el.open=false;el.querySelector('summary').focus({preventScroll:true});el.scrollIntoView({block:'start'})}}
 else if('rdstage'in v&&rdCards[v.rdstage-1])rdPresent(v.rdstage-1);
 else if('rdcopy'in v&&rdCards[v.rdcopy-1])copyGuide(bt,v.rdcopy-1,'rd');
 else if('rdprint'in v&&rdCards[v.rdprint-1])rdPrint(v.rdprint-1,'rdkey'in v);
 else if('rdq'in v){
  const r=rdQuestions.get(v.rdq);
  if(r&&rdCards[v.rdfrom-1]?.ids.includes(v.rdq)){
   if(fromExam&&fromExam.i===r.i)examClick({exbackq:''},bt);
   else examOpen(r.c,r.i)
  }
 }else return false;
 return true
}

function examOpen(k,i){
 if(view===7&&!exam.code)exam.top=window.scrollY||0;
 clearFilters();fromExam=null;view=7;exam.code=k;examReset();
 if(Number.isInteger(i)&&db.rows[i]?.c===k)exam.open=i;
 render();if(exam.open!==null)examScroll(exam.open);else $('tabs').scrollIntoView({block:'start'})
}
function examBack(){
 exam.code='';fromExam=null;clearFilters();view=7;render();window.scrollTo(0,exam.top||0)
}
function examReturn(){
 const r=db.rows[fromExam.i];
 return '<div class="exReturn line"><button data-exbackq>← 返回 '+esc(label(r))+'</button><span>本题考点　'+esc(r.t)+'</span></div>'
}
function examRelTag(kind){
 return badge(kind,kind==='教学迁移'?'':kind==='引文或选项'||kind==='五册篇目外'?'warm':'cool')
}
function examLesson(a,i){
 return '<button class="exBook" data-exbook="'+a.idx+'" data-row="'+i+'" title="'+esc(pos(a.t))+'">'+esc(a.t)+' <span>↗</span></button>'
}
function examLine(r){
 const refs=examRefs[r.i],flag=examLabel(r),isOpen=r.i===exam.open;
 const s='<span class="exNum"><b>'+String(examNum(r)).padStart(2,'0')+'</b><span>'+kLabel(r)+'</span></span><span class="exTitle"><strong>'+esc(r.t)+'</strong><span>'+esc(examTopic(r))+'</span>'+(flag?'<small>'+esc(flag)+'</small>':'')+'</span>';
 return '<article class="exRow'+(isOpen?' expanded':'')+'" id="exRow'+r.i+'"><div class="exRowTop"><button class="exIdentify" data-exrow="'+r.i+'" aria-expanded="'+isOpen+'" aria-controls="exBody'+r.i+'">'+s+'</button>'+
 '<div class="exRefs">'+refs.map(a=>'<div>'+examRelTag(a.kind)+'<div>'+examLesson(a,r.i)+'<span class="exPoint">'+esc(a.point)+'</span></div></div>').join('')+(r.rel==='五册篇目外'?'<small class="tip">指定默写篇目在五册外</small>':'')+'</div>'+
 '<button class="exFold" data-exrow="'+r.i+'" aria-expanded="'+isOpen+'" aria-controls="exBody'+r.i+'" aria-label="'+(isOpen?'收起':'展开')+'第'+examNum(r)+'题">'+(isOpen?'收起 −':'看题 ＋')+'</button></div>'+
 '<div id="exBody'+r.i+'"'+(isOpen?'':' hidden')+'>'+(isOpen?examDetail(r):'')+'</div></article>'
}
function examLinks(r){
 const a=examRefs[r.i],outside=r.g==='名篇默写'?r.detail.filter(d=>!db.book[d[3]]):[];
 let s='<section class="exTeach"><div class="line"><h4>教材考点与备课建议</h4><small>点篇名查看课标和同课真题</small></div>';
 s+=a.map(z=>{
 const b=db.book[z.t],c=SL[z.idx];
 return '<div class="exBridge"><div>'+examRelTag(z.kind)+examLesson(z,r.i)+'<small>'+b[0]+' · 第 '+b[2]+' 页</small></div><div><b>'+esc(z.point)+'</b>'+(z.explain?'<p>'+esc(z.explain)+'</p>':'')+
 z.tasks.map(v=>'<p>'+esc(v)+'</p>').join('')+'<small>本课还可复习　'+esc(c.f.filter(x=>x!==z.point).join(' · '))+'</small></div></div>'
 }).join('');
 if(outside.length)s+='<div class="exMore"><b>其他默写分项</b>'+outside.map(d=>'<p>'+esc(d[0]+' '+d[1]+'　'+d[2]+' · '+d[3]+'　'+d[4])+'</p>').join('')+'</div>';
 if(r.g!=='写作')s+='<div class="exTip"><strong>'+(a.some(z=>!z.dir)?'对练提示':'讲评思路')+'</strong>　'+esc(db.pTeach[r.id]||r.u)+'</div>';
 return s+'</section>'
}
function examDetail(r){
 const n=filtered.indexOf(r),next=filtered[n+1],prev=filtered[n-1];
 return '<div class="exDetail card"><div class="line"><span class="qid">'+esc(label(r))+'　'+badge(r.mode)+'</span><div class="flex"><button data-kexact="'+r.i+'">练同考点</button>'+mark(r)+'</div>'+'</div>'+examLinks(r)+
 '<h4>试题原文</h4>'+original(r)+'<footer><div>'+showLink(r)+(r.c==='26T'&&examNum(r)===23?'　'+link('https://rwrx.org/e-2026-tj-language-writing/','题图'):'')+(db.aux[r.c]&&db.aux[r.c]!==db.src[r.c][5]?'　'+link(db.aux[r.c],'校对卷面'):'')+'</div><div class="flex">'+(prev?'<button data-exjump="'+prev.i+'">‹ 上一题</button>':'')+'<button data-exrow="'+r.i+'">收起本题</button>'+(next?'<button data-exjump="'+next.i+'">下一题 ›</button>':'')+'</div></footer></div>'
}
function examTable(){
 const list=examRows();filtered=list;
 if(!list.some(r=>r.i===exam.open))exam.open=null;
 const total=examActive().rows.length;
 return '<div class="line exTools"><b>逐题对照　'+list.length+' / '+total+' 题</b><div class="flex">'+(exam.mid?'<span class="badge cool">同一阅读材料</span>':'')+(list.length?'<button data-exp="map">打印考点对照表</button><button data-exp="student">打印学生版</button><button data-exp="teacher">打印教师版</button>':'')+'</div></div>'+
 (list.length?'<div class="exJumps"><span>跳到题号</span>'+list.map(r=>'<button data-exjump="'+r.i+'" class="'+(r.i===exam.open?'chosen':r.r.length?'exDirect':'')+'" aria-label="跳到第'+examNum(r)+'题">'+examNum(r)+'</button>').join('')+'</div><p class="caption exLegend">绿色题号表示卷中涉及课文。教学迁移是同类练习建议。选项中的说法须结合原题辨别。打印范围为当前筛选结果。</p><div class="exHeading"><span>题号 / 板块</span><span>试题考点与材料</span><span>相关课文与考点　·　点篇名进入课文</span><span>原题</span></div>'+list.map(examLine).join('')+'<div class="pager"><button data-exup>回到题号 ↑</button><button data-exitexam>返回试卷目录</button></div>':'<div class="empty">本卷没有符合条件的题目。<button data-exclear>清除卷内筛选</button></div>')
}
function examPaper(){
 const p=examActive(),k=p.code,rr=p.rows,groups=kNames.filter(title=>rr.some(r=>kBoard(r)===title));
 const opt=examList.map(x=>'<option value="'+x.code+'"'+(k===x.code?' selected':'')+'>'+examName(x.code)+'</option>').join('');
 return '<section class="home exTop"><div class="line"><div class="flex"><button data-exitexam>‹ 试卷目录</button><h2>'+examName(k)+'</h2><button type="button" data-copy-exam="'+esc(k)+'" aria-live="polite" title="打开完整试卷，也可浏览全库">复制整卷链接</button></div><select aria-label="切换试卷" id="exSwitch">'+opt+'</select></div>'+
 '<p class="muted">'+rr.length+' 条题目　·　卷中涉及 '+p.count+' 题　·　关联 '+new Set(rr.flatMap(read)).size+' 个教材条目（含迁移）'+(p.sc?'　·　四川所用卷型':'')+'</p>'+
 '<div class="exIn"><input type="search" id="exIn" placeholder="搜题号、篇名、考点或题干" aria-label="卷内搜索" value="'+esc(exam.q)+'">'+
 choice('exGroup','全部板块',exam.group,groups.map(g=>[g,g]))+
 choice('exRelation','全部关联',exam.rel,['卷中涉及','直接设问','引文或选项','默写定位','教学迁移','五册篇目外'].filter(g=>g==='卷中涉及'?p.count:g==='教学迁移'?rr.some(r=>examRefs[r.i].some(a=>!a.dir)):rr.some(r=>r.rel===g)).map(g=>[g,g]))+
 '<button data-exclear>重置卷内筛选</button></div></section><div id="exTable">'+examTable()+'</div>'
}
function examMap(){
 return '<section class="exPrint"><h2>'+examName(exam.code)+' · 教材考点对照表</h2><p>'+filtered.length+' 条记录　|　教学迁移供对练，选项内容以题干为准。教材页码指纸页。</p><table><thead><tr><th>题号</th><th>考点与材料</th><th>相关课文与考点</th></tr></thead><tbody>'+filtered.map(r=>
 '<tr><td>'+examNum(r)+'<br>'+kBoard(r)+'<br>'+esc(examLabel(r))+'</td><td><b>'+esc(r.t)+'</b><br>'+esc(examTopic(r))+'</td><td>'+examRefs[r.i].map(a=>'<div>【'+a.kind+'】<b>'+esc(a.t)+'</b>（'+db.book[a.t][0]+' P'+db.book[a.t][2]+'） · '+esc(a.point)+'</div>').join('')+(r.rel==='五册篇目外'?'指定默写篇目在五册外':'')+'</td></tr>'
 ).join('')+'</tbody></table></section>'
}
function examRender(){
 const out=$('out');
 if(!exam.code){
 out.innerHTML=kReturn()+examHome();examHook('exKey','key','input');examHook('exKind','kind','change');examHook('exSC','sc','change');return
 }
 if(exam.print){out.innerHTML=exam.print==='map'?examMap():printSet(filtered,exam.print==='teacher').replace('高考语文 · 专题练习',examName(exam.code));return}
 out.innerHTML=kReturn()+examPaper();
 $('exSwitch').addEventListener('change',ev=>examOpen(ev.target.value));
 const refresh=()=>{$('exTable').innerHTML=examTable()};
 examHook('exIn','q','input',refresh);examHook('exGroup','group','change',refresh);examHook('exRelation','rel','change',refresh)
}
function examScroll(i){$('exRow'+i).scrollIntoView({block:'start'})}
function examToggle(i,force){
 const old=exam.open;
 exam.open=old===i&&!force?null:i;
 $('exTable').innerHTML=examTable();examScroll(i);
 const row=$('exRow'+i);row.querySelector?.('button')?.focus({preventScroll:true})
}
function examSnapshot(i){
 const open=Array.from(document.querySelectorAll('#exTable details')).map(el=>el.open);
 return {i,top:window.scrollY,open}
}
function examRestore(m){
 Array.from(document.querySelectorAll('#exTable details')).forEach((el,i)=>el.open=!!m.open[i]);
 window.scrollTo(0,m.top)
}
function examClick(v,bt){
 if('exbackq'in v&&fromExam){
 const memory=fromExam;fromExam=null;clearFilters();view=7;render();examRestore(memory);return true
 }
 if(view!==7)return false;
 if('exyear'in v){exam.year=v.exyear;render()}
 else if('exreset'in v){exam.year=exam.kind=exam.key='';exam.sc=false;render()}
 else if('exam'in v)examOpen(v.exam);
 else if('exitexam'in v)examBack();
 else if('exclear'in v){examReset();render();$('tabs').scrollIntoView({block:'start'})}
 else if('exup'in v)$('exTable').scrollIntoView({block:'start'});
 else if('exrow'in v)examToggle(+v.exrow,false);
 else if('exjump'in v)examToggle(+v.exjump,true);
 else if('exbook'in v){fromExam=examSnapshot(+v.row);bookGo(+v.exbook)}
 else if('set'in v){examReset();exam.mid=db.rows[+v.set].mid;exam.open=+v.set;render();$('tabs').scrollIntoView({block:'start'})}
 else if('exp'in v){exam.print=v.exp;exam.saved=examSnapshot(exam.open);render();window.print()}
 else return false;
 return true
}


function clearFilters(){setid='';for(const id of ['year','paper','search','group','book','relation','level'])$(id).value='';$('sc').checked=false;page=0}
function bookGo(i){clearFilters();view=0;$('book').value=levels[i];render();window.scrollTo(0,0)}
function nav(i){if(i!==9)zwFrom=null;stOpen=false;rev=revOrigin=null;kFrom=null;if(i===8){kb=kDefault();kAllOpen=false}fromExam=null;if(i===7)exam.code='';if(i!==view||setid){view=i;clearFilters()}render();if(i===9&&zwFrom){const s=zwFrom;zwFrom=null;document.querySelectorAll('#out details').forEach((el,j)=>el.open=!!s.open[j]);window.scrollTo(0,s.top)}else window.scrollTo(0,0)}
function b0(){return setid?'':cur('book')}function find(){
 let y=cur('year'),p=cur('paper'),g=cur('group'),b=cur('book'),rel=cur('relation'),words=cur('search').trim().split(/\s+/).map(clean),sc=$('sc').checked;
 return db.rows.filter(r=>{
  if(setid)return r.mid===setid;if(view===4)return picked.has(r.id);
  if(cur('level')&&!!r.e!==(cur('level')==='full'))return false; if(view===1&&r.g!=='名篇默写'||view===2&&r.g!=='写作')return false;
  if(y&&r.base[0]!=y||p&&r.base[1]!==p||g&&kBoard(r)!==g||sc&&!db.route.includes(r.c))return false;
  if(!words.every(w=>r.match.includes(w)))return false;
  if(b&&!read(r).includes(b))return false;
  let direct=b?r.r.includes(b):!!r.r.length;
  if(rel==='卷中涉及')return direct;
  if(rel==='教学迁移')return b?!direct&&r.b.includes(b):r.rel===rel;
  if(rel==='五册篇目外')return r.rel===rel;
  return !rel||(r.rel===rel&&direct)
 }).sort((a,b)=>(b0()?Number(b.r.includes(b0()))-Number(a.r.includes(b0())):0)||(cur('order')==='down'?-1:1)*(a.base[0]-b.base[0])||a.i-b.i)
}
const showLink=r=>{let a=db.src[r.c];return link(a[4],'学科网主站')+'　'+link(a[5],a[3])};
function mark(r){return '<button class="'+(picked.has(r.id)?'chosen':'')+'" data-pick="'+r.i+'">'+(picked.has(r.id)?'✓ 已选　移除':'+ 加入选题')+'</button>'}
function card(r){
 let [year,paper,no]=r.base,b=cur('book'),isM=r.g==='名篇默写',isW=r.g==='写作';
 let ty=b&&!setid&&!r.r.includes(b)?'教学迁移':r.rel;
 let body='';
 if(isM||isW){
  body='';
  r.detail.forEach(d=>{
    if(isM){let [ver,n,tag,t,h,l]=d;let src=ver==='江苏'?'21j':ver==='山东'?'21d':ver==='重庆'?r.c.slice(0,2)+'y':ver==='江苏、山东'?'22j':'';
    body+='<div class="item"><div>'+badge(ver+' · '+n,b===t?'cool':'')+'<small>'+tag+'</small></div><div>'+(db.book[t]?goBook(t):'<b>'+esc(t)+'</b>')+' '+esc(h)+'<small>'+(l==='—'?'':l)+' '+link(db.variants[src],'版本出处')+'</small></div></div>'}
    else{body+='<div class="item"><div>'+badge(d[0])+'</div><div><b>'+esc(d[1])+'</b><p>'+esc(d[4])+'</p><small>可回看 '+goBook(d[2])+'　'+d[3]+'</small></div></div>'}
  })
  if(isM&&r.b.length)body+='<div class="exercise">可对练 '+buttons(r.b)+'<br>'+esc(r.u)+'</div>';if(isW&&r.r.length)body+='<div class="real">题面涉及 '+buttons(r.r)+'</div>'
 }else{
  if(r.r.length)body+='<div class="real"><b>题面涉及</b> '+buttons(r.r)+'</div>';
  body+='<div class="real">对照练习 '+r.b.map(t=>goBook(t)+' <span class="caption">'+pos(t)+'</span>').join(' ')+'</div><div class="exercise">'+esc(r.u)+'</div>';
 }
 return '<article id="r'+r.i+'" class="card"><div class="line"><span class="qid">'+year+'　'+paper+'　·　第 '+no+' 题</span>'+mark(r)+'</div><h3>'+esc(r.t)+'</h3><div class="flex" style="margin:6px 0 10px;gap:6px">'+badge(kBoard(r))+badge(ty,ty==='教学迁移'?'':ty==='引文或选项'?'warm':'cool')+badge(r.mode)+(r.n==='常规'?'':badge(r.n,'warm'))+(String(no)===r.sub?'':badge('底本 '+r.sub))+'</div><div class="topicline">'+esc(r.f)+'</div>'+original(r)+'<details class="fold metaextra"><summary>教材关联与对练建议'+(r.r.length?'　·　'+esc(r.r.slice(0,3).join('、')):'')+'</summary>'+body+'</details><footer><div>'+showLink(r)+(r.c==='26T'&&no===23?'　'+link('https://rwrx.org/e-2026-tj-language-writing/','题图'):'')+(db.aux[r.c]&&db.aux[r.c]!==db.src[r.c][5]?'　'+link(db.aux[r.c],'校对卷面'):'')+'</div><div class="flex"><button data-kexact="'+r.i+'">练同考点</button><button data-paper="'+r.c+'" data-origin="'+r.i+'">查看同卷</button></div></footer></article>'
}
const ZW=db.writing,zu=ZW.units,zq=ZW.exams,zt=ZW.themes;
const zwRow=id=>db.rows[zq[id].row];
const zwTitle=id=>{const r=zwRow(id);return r.base[0]+' '+r.base[1]+' · '+zq[id].title};
const zwSource=id=>label(zwRow(id))+'　'+zq[id].title;
const zwModes=[...new Set(zu.map(u=>u.mode))];
const zwOrder=Object.keys(zq).sort((x,y)=>zwRow(y).base[0]-zwRow(x).base[0]);
const zwBase=()=>({wf:false,cat:'',wid:'',pickedOnly:false,ds:false,region:"",style:"",phi:false,way:'',topic:'',year:'',exam:'',word:'',book:'',mode:'',page:0});
let zs=zwBase(),zwFrom=null;
const zwSize=12;
const zwListText=u=>u.text.split('@').map((s,j)=>j%2?'“'+s+'”':s).join('');
const zwExample=u=>u.text.split('@').map((s,j)=>j%2?'<mark>“'+esc(s)+'”</mark>':esc(s)).join('');
const zwTags=u=>u.themes.map(t=>zt[t][0]).join(' · ');
const zwNorm=s=>mqClean(s).replace(/[·•()（）/【】「」：]/g,'').replace(/ⅲ/g,'iii').replace(/ⅳ/g,'iv');
const zwIndex=zu.map(u=>{let q=mqCards[u.i],r=zwRow(u.id);return zwNorm([u.book,zwTags(u),db.book[u.book][0],u.fact,u.point,zwListText(u),q.author,q.quote,q.work,zwSource(u.id),r.f,r.q,u.mode,phCards[u.i].topic].join('|'))});
const pw=db.phWriting.cards,pwWays=db.phWriting.ways;
const pwTitle=i=>phCards[i].writingLink?.[0]||phStoryTitle(phCards[i]);
const pwAttribution=i=>phCards[i].writingLink?.[1]||db.deep[i].source;
const pwClassText=p=>p.story.slice(p.story.indexOf('】')+1);
const pwRelatedTerms=i=>phCards[i].writingLink?[pwAttribution(i),phCards[i].story,db.deep[i].question]:[];
function pwClass(i,mode){
 const p=phCards[i],d=db.deep[i];if(!p.writingLink)return '';
 const heading='课堂对照 · '+esc(phStoryTitle(p));
 const refs=(mode==='paper')?'':[d.url?link(d.url,'故事延伸阅读'):'',...p.refs.map(([label,url])=>link(url,esc(label)))].filter(Boolean).join('　');
 const body='<p>'+esc(pwClassText(p))+'</p><small>'+esc(d.source)+'</small>'+(refs?'<div class="pwClassRefs screen">'+refs+'</div>':'')+'<p class="pwReread"><strong>再追问</strong>　'+esc(d.question)+'</p>';
 if(mode==='paper')return '<div class="pwClass"><b>'+heading+'</b>'+body+'</div>';
 return '<details class="pwClass"><summary>'+heading+'</summary>'+body+'</details>'
}
const pwClassCopy=i=>phCards[i].writingLink?['课堂对照　'+phStoryTitle(phCards[i]),pwClassText(phCards[i]),db.deep[i].source,'再追问　'+db.deep[i].question]:[];
const pwTags=i=>pw[i].themes.map(t=>zt[t][0]).join(' · ');
const pwIndex=zu.map((u,i)=>zwNorm([u.book,db.book[u.book][0],pwTags(i),pwTitle(i),...pwRelatedTerms(i),db.deep[i].source,phCards[i].topic,phCards[i].question,db.deep[i].question,...Object.values(pw[i]).slice(2),u.mode,u.fact,zwSource(u.id),zq[u.id].tip,zwRow(u.id).q].join('|')));
const pnDB=db.essayNotes||{};
const pnSeq=a=>pnDB[a.code]||[];
const pnTipPattern=/(?:【|〔|\[)?(?:学生)?可借鉴(?:的)?(?:写法|之处|方法|技巧|做法)?(?:】|〕|\])?[：:]\s*/;
function pnRefs(t,a,mode){
 if(mode==='sheet')return esc(t);
 return esc(t).replace(/(?<![\d.])(?:0[1-9](?![\d年月日分秒时岁％%])|1[0-4](?=段|、|至))/g,m=>+m>a.pars.length?m:'<button class="pnRef" data-pnjump="'+Number(m)+'" aria-label="前往第 '+Number(m)+' 段原文">'+m+'</button>')
}
function pnBody(t,a,mode){
 const m=pnTipPattern.exec(t),main=m?t.slice(0,m.index).trim():t,tip=m?t.slice(m.index+m[0].length).trim():'';
 return '<div class="pnExplain">'+pnRefs(main,a,mode)+'</div>'+(tip?'<div class="pnTip"><b>可借鉴</b><span>'+esc(tip)+'</span></div>':'')
}
function pnReview(a,j,mode){
 const t=pnSeq(a)[j];
 if(!t||mode==='student'||mode==='simple')return '';
 const title=j===0?'全篇总评 · 谋篇与立意':a.micro&&a.pars.length===1?'微写作讲评':'第 '+j+' 段点评';
 if(mode==='sheet')return '<section class="pnNote pnPrint'+(j?'':' pnOverview')+'"><h4>'+title+'</h4>'+pnBody(t,a,mode)+'</section>';
 return '<details class="pnNote'+(j?'':' pnOverview')+'" data-pnindex="'+j+'"'+(mode==='read'&&j===0?' open':'')+'><summary>'+title+'</summary>'+pnBody(t,a,mode)+'</details>'
}
function pnTools(a){
 if(!pnSeq(a).length)return '';
 return '<div class="pnTools screen"><span>逐段讲评　·　'+a.pars.length+' 段</span><div><button data-pnall="1">展开全部点评</button><button data-pnall="0">收起全部点评</button></div></div>'
}
function pnCombined(a){
 return [a.label+'　'+a.title,'题目解析',a.analysis,dsTitle(a),'全篇总评',pnSeq(a)[0],...a.pars.flatMap((s,i)=>['第 '+(i+1)+' 段\n'+s,'段评\n'+pnSeq(a)[i+1]])].filter(Boolean).join('\n\n')
}


const dsa=db.essays||[],dsMap=Object.fromEntries(dsa.map(a=>[a.code,a]));
const dsType=a=>a.micro?'微写作':a.form;
const dsTitle=a=>a.name.replace(/——/,'\n——');
const dsText=a=>[dsTitle(a),...a.pars].filter(Boolean).join('\n\n');
const dsPair=a=>{let pack=db.rows[a.r].detail;return pack[pack.length===1?0:a.sel-1]};
const dsNorm=s=>zwNorm(s).replace(/(\d{4})年/g,'$1').replace(/(三|iii)卷/g,'3卷').replace(/(二|ii)卷/g,'2卷').replace(/(一|i)卷/g,'1卷');
const dsBind=a=>zu.findIndex(u=>u.book===dsPair(a)[2]);
const dsHit=dsa.map(a=>dsNorm([a.label,a.title,a.q,a.form,a.name,a.analysis,...dsPair(a).slice(1,3),...a.pars,...pnSeq(a)].join('|')));
const dsCount=a=>a.filter(x=>!x.micro).length+' 篇大作文 · '+a.filter(x=>x.micro).length+' 篇微写作';
function dsLink(k){
 const n=dsa.filter(x=>x.key===k).length;
 return n?'<button data-dsexam="'+esc(k)+'">读'+(n>1?' '+n+' 篇':'')+'范文与题目解析 →</button>':''
}
function dsMenu(){
 return '<button data-dsall aria-pressed="'+(!!zs.ds)+'">真题解析与范文 <span>'+dsa.length+'</span></button>'
}
function dsPick(){
 const words=zs.word.trim().split(/\s+/).map(dsNorm);
 return dsa.filter((a,i)=>(!zs.year||a.y===+zs.year)&&(!zs.region||a.p===zs.region)&&(!zs.style||dsType(a)===zs.style)&&(!zs.exam||zs.exam===a.key)&&words.every(x=>dsHit[i].includes(x)))
}
function dsLessons(a){
 const d=dsPair(a),i=dsBind(a),others=dsa.filter(b=>b.key===a.key);
 let example=others.find(b=>b.sel===(a.key==='192-22'?2:1))||a;
 const jumps=!zq[a.key]?'':'<span class="dsAlt">'+(others.length>1?'原素材示范选取「'+esc(example.title)+'」':'同题素材')+'</span><button data-zwexam="'+a.key+'">课文与名言</button><button data-pwexam="'+a.key+'">哲学故事与论证</button>';
 return '<div class="dsSources screen"><div><b>关联课文</b>　<button data-zwbook="'+i+'">'+esc(d[2])+' →</button></div><div>'+esc(d[4])+'</div><div class="zwActions">'+jumps+'</div></div>'
}
function dsAnalysis(a,open){
 return '<details class="dsOutline" '+(open?'open':'')+'><summary>题目解析</summary><div>'+a.analysis.split(/\n+/).map(s=>'<p>'+esc(s)+'</p>').join('')+'</div></details>'
}
function dsRead(a,teacher=true,mode=teacher?'read':'student'){
 const cls=/书信|演讲|发言|主持词|家书|慰问信|小诗|微写作/.test(a.form)?' dsFree':'';
 const para=(x,j)=>'<section class="dsPara"><div class="dsLine"><span class="dsNo">'+String(j+1).padStart(2,'0')+'</span><div class="dsCopy">'+esc(x)+'</div></div>'+pnReview(a,j+1,mode)+'</section>';
 return '<div class="dsRead'+cls+'">'+(teacher?dsAnalysis(a,true):'')+'<div class="dsCaption">示范作文</div>'+(a.name?'<div class="dsName">'+esc(dsTitle(a))+'</div>':'')+'<div class="dsDetail">'+esc(a.form)+'　·　正文约 '+a.size+' 字　·　豆包「工作」模式</div>'+(['read','board'].includes(mode)?pnTools(a):'')+pnReview(a,0,mode)+a.pars.map(para).join('')+'</div>'
}
function dsQuestion(a){
 const q=a.q.replace(/^【漫画画面转述】.*\n/m,'');
 return '<div class="dsQ"><b>'+esc(a.label)+'　·　'+esc(a.title)+'</b><p>'+esc(q)+'</p>'+pics(a.key.replace("-","_"))+'</div>'
}
function dsUnit(a,open){
 const k=a.code;
 return '<details class="zwUnit dsUnit" id="essay'+k+'" '+(open?'open':'')+'><summary><div class="zwMain"><span class="zwSmall">'+esc(a.label)+'</span><h3>'+esc(a.title)+'</h3></div><div class="zwEntry"><strong>'+esc(a.name||a.form)+'</strong><span>'+(a.name?esc(a.form)+'　·　':'')+'关联 '+esc(dsPair(a)[2])+'　·　约 '+a.size+' 字　·　<b class="pnCount">'+(pnSeq(a).length?'总评 ＋ '+a.pars.length+' 段点评':'')+'</b></span></div><span class="zwArrow"></span></summary><div class="dsInside">'+
 '<details class="zwTask"><summary>作文题面与写作要求</summary>'+dsQuestion(a)+'<button data-zwpaper="'+a.r+'">看原卷该题</button></details>'+
 '<div class="zwActions screen">'+desk.addBtn('e'+k,true)+desk.planBtn('e'+k,'范文＋仿写组课')+'<button data-dstoggle="'+k+'">只读正文</button><button data-dscopy="'+k+'">复制正文</button><button data-pncopy="'+k+'">复制讲评稿</button><button data-dsprint="'+k+'">打印范文</button><button data-dsteach="'+k+'">打印解析和范文</button><button data-pnprint="'+k+'">打印含点评讲义</button><button data-wffrom="'+k+'">写作技法</button><button class="prim" data-dsstage="'+k+'">投屏讲读</button></div>'+
 dsRead(a)+wfBook(a)+dsLessons(a)+'</div></details>'
}
function dsResult(){
 const a=dsPick(),n=a.length,nn=Math.ceil(n/10);
 if(!n)return '<div class="empty">没有符合这些条件的范文。<button data-dsall>查看所有范文</button></div>';
 const p=zs.page=Math.min(zs.page,nn-1);
 const page=nn<2?'':'<div class="zwPager"><button data-dspg="'+(p-1)+'" '+(!p?'disabled':'')+'>上一页</button><span>'+(p+1)+' / '+nn+'</span><button data-dspg="'+(p+1)+'" '+(p+1===nn?'disabled':'')+'>下一页</button></div>';
 return '<div class="line zwBar"><b>'+dsCount(a)+'</b>'+page+'</div>'+a.slice(p*10,p*10+10).map(t=>dsUnit(t,n===1)).join('')+page
}

function dsHome(){
 const opts=xs=>[...new Set(xs)].map(k=>[k,k]);
 let values=[...new Set(dsa.map(a=>a.key))].filter(k=>dsa.some(a=>a.key===k&&(!zs.year||a.y===+zs.year)&&(!zs.region||a.p===zs.region)&&(!zs.style||dsType(a)===zs.style))).map(k=>{
 let items=dsa.filter(a=>a.key===k),t=items[0];return [k,t.y+' '+t.p+' · '+items.map(x=>x.title).join(' / ')]});
 return '<section class="home zwHome dsHome"><div class="line"><div><h2>作文素材目录</h2><p>2017—2026　·　'+dsCount(dsa)+'</p></div><input type="search" id="dsSeek" aria-label="搜索范文" value="'+esc(zs.word)+'" placeholder="搜题面、课文、正文或点评"></div>'+pwSwitch()+
 '<div class="zwFilters dsFilters">'+choice('dsYear','全部年份',zs.year,opts(dsa.map(a=>a.y).sort((a,b)=>b-a)))+choice('dsRegion','全部卷别',zs.region,opts(dsa.map(a=>a.p)))+choice('dsExam','全部真题',zs.exam,values)+choice('dsMode','全部文体',zs.style,opts(dsa.map(dsType)))+'<button data-dsall>重置筛选</button></div>'+
 '<div class="dsNote">库内 74 套卷，选做题按写作任务分列。解析、范文和逐段点评均由豆包网页版「工作」模式生成，供教学研读，未经高考阅卷。字数按正文统计，含标点。点评中有些短语概括了原意，引用时请核对原文。</div></section><div id="dsArea">'+dsResult()+'</div>'
}
function dsRender(){
 $('out').innerHTML=dsHome();
 $('dsSeek').addEventListener('input',e=>{zs.word=e.target.value;zs.page=0;$('dsArea').innerHTML=dsResult()});
 for(const [id,k] of [['dsYear','year'],['dsRegion','region'],['dsExam','exam'],['dsMode','style']]){
  $(id).addEventListener('change',e=>{zs[k]=e.target.value;zs.page=0;if(k==='year'||k==='region'||k==='style')zs.exam='';if(k==='exam'&&zs.exam)Object.assign(zs,{word:''});dsRender()})
 }
}
function dsShow(a){
 const dlg=$('stage');
 dlg.innerHTML='<div class="line stagehead"><b>'+esc(a.label)+'　·　真题讲读</b><div class="flex"><button data-zoom="-1">缩小</button><button data-zoom="1">放大</button><button data-close>退出投屏</button></div></div><section class="stagebody dsBoard">'+dsQuestion(a)+dsAnalysis(a,false)+'<details><summary>展开范文与逐段点评</summary>'+dsRead(a,false,'board')+'</details></section>';
 dlg.showModal();dlg.scrollTop=0
}
function dsClick(v,bt){
 if('pnjump'in v){
  const box=bt.closest('.dsRead'),dst=box.querySelectorAll('.dsPara')[+v.pnjump-1];
  if(dst){box.querySelector('.pnBack')?.remove();box.pnOrigin=bt;let back=document.createElement('button');back.type='button';back.className='pnBack screen';back.dataset.pnback='1';back.textContent='返回刚才的点评';dst.insertBefore(back,dst.firstChild);dst.scrollIntoView({block:'center'});back.focus({preventScroll:true})}
 }
 else if('pnback'in v){const box=bt.closest('.dsRead'),src=box.pnOrigin;bt.remove();if(src){src.closest('details').open=true;src.scrollIntoView({block:'center'});src.focus({preventScroll:true});box.pnOrigin=null}}
 else if('pnall'in v){const box=bt.closest('.dsRead');box.querySelectorAll('details.pnNote').forEach(el=>el.open=v.pnall==='1')}
 else if('pnprint'in v){const a=dsMap[v.pnprint];phPrint=zwSave();$('out').innerHTML='<section class="dsPaper">'+dsQuestion(a)+dsRead(a,true,'sheet')+'</section>';window.print()}
 else if('dsall'in v)zwJump({ds:true});
 else if('dsexam'in v)zwJump({ds:true,exam:v.dsexam});
 else if('dspg'in v){zs.page=+v.dspg;$('dsArea').innerHTML=dsResult();$('dsArea').scrollIntoView({block:'start'})}
 else if('dstoggle'in v){let el=$('essay'+v.dstoggle),on=el.classList.toggle('dsPlain');bt.textContent=on?'显示解析和点评':'只读正文';el.querySelector('.dsManual')?.remove();el.querySelector('.pnBack')?.remove();if(!on)el.querySelectorAll('.dsOutline').forEach(e=>e.open=true)}
 else if('dscopy'in v||'pncopy'in v){const text='pncopy'in v?pnCombined(dsMap[v.pncopy]):dsText(dsMap[v.dscopy]);const manual=()=>{let el=document.createElement('textarea');el.value=text;el.className='dsManual';el.readOnly=true;el.setAttribute('aria-label','pncopy'in v?'范文和点评':'范文正文');bt.closest('.dsInside').querySelector('.dsManual')?.remove();bt.closest('.zwActions').after(el);el.focus();el.select();bt.textContent='按 ⌘C 或 Ctrl+C 复制'};if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>bt.textContent='已复制').catch(manual);else manual()}
 else if('dsstage'in v)dsShow(dsMap[v.dsstage]);
 else if('dsprint'in v||'dsteach'in v){let a=dsMap[v.dsprint||v.dsteach];phPrint=zwSave();$('out').innerHTML='<section class="dsPaper">'+dsQuestion(a)+dsRead(a,'dsteach'in v,'simple')+'</section>';window.print()}
 else return false;
 return true
}


const wfData=db.techniques,wf=wfData.items,wfCats=wfData.categories,wfBy=Object.fromEntries(wf.map(o=>[o.code,o]));
const wfA=o=>dsMap[o.code],wfName=o=>wfA(o).name||wfA(o).title;
const wfSource=o=>wfA(o).label+' · '+wfA(o).form;
const wfNum=o=>'第 '+o.paras.join('、')+' 段';
const wfPool=new Set(),wfDraft=new Map();
const wfStorage='cn-gaokao-1726-workshop-1';
try{const list=JSON.parse(localStorage.getItem(wfStorage)||'[]');if(Array.isArray(list))for(const k of list)if(Object.hasOwn(wfBy,k))wfPool.add(k)}catch{}
function wfSavePool(){try{localStorage.setItem(wfStorage,JSON.stringify([...wfPool]))}catch{}}
const wfMenu=()=>'<button data-wfhome aria-pressed="'+!!zs.wf+'">写作技法目录 <span>'+wf.length+'</span></button>';
const wfSearch=Object.fromEntries(wf.map(o=>{let a=wfA(o);return [o.code,dsNorm([wfCats[o.c],o.title,o.point,o.read,o.ask,o.sample,o.steps,o.look,wfSource(o),a.name,a.title,dsPair(a)[2],...o.paras.map(i=>a.pars[i-1])].join('|'))]}));
function wfList(){
 let q=zs.word.trim().split(/\s+/).map(dsNorm);
 return wf.filter(o=>(zs.cat===''||o.c===+zs.cat)&&(!zs.year||wfA(o).y===+zs.year)&&(!zs.style||dsType(wfA(o))===zs.style)&&(!zs.pickedOnly||wfPool.has(o.code))&&q.every(w=>wfSearch[o.code].includes(w)))
}
function wfBook(a){
 const o=wfBy[a.code];return o?'<div class="wfBridge screen"><span>'+esc(wfCats[o.c])+'　·　'+wfNum(o)+'</span><button data-wffrom="'+o.code+'">仿写训练　'+esc(o.title)+' →</button></div>':''
}
function wfMark(s,o){
 const ranges=[];
 for(const m of o.read.matchAll(/“([^”]{2,50})”/g)){
  let hit=m[1].replaceAll('‘','“').replaceAll('’','”'),i=s.indexOf(hit);
  if(i>=0)ranges.push([i,i+hit.length])
 }
 ranges.sort((x,y)=>x[0]-y[0]||y[1]-x[1]);
 let out='',pos=0;
 for(const [l,r] of ranges){if(l<pos)continue;out+=esc(s.slice(pos,l))+'<mark>'+esc(s.slice(l,r))+'</mark>';pos=r}
 return out+esc(s.slice(pos))
}
function wfText(o,show=true){
 return '<div class="wfExcerpt"><div class="wfByline">'+esc(wfSource(o))+'</div><h4>'+esc(wfName(o))+'</h4>'+o.paras.map(n=>'<div class="wfParagraph"><b>'+String(n).padStart(2,'0')+'</b><p>'+(show?wfMark(wfA(o).pars[n-1],o):esc(wfA(o).pars[n-1]))+'</p></div>').join('')+'</div>'
}
function wfSteps(o){
 return '<ol class="wfSteps">'+o.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>'
}
function wfCheck(o){
 return '<div class="wfCriteria"><h4>写完对照</h4>'+o.look.map(s=>'<p><span aria-hidden="true">□</span>'+esc(s)+'</p>').join('')+'</div>'
}
function wfAnswer(o,fold=true){
 let sample='<div class="wfSample">'+o.sample.split(/\n+/).map(s=>'<p>'+esc(s)+'</p>').join('')+'</div>';
 return fold?'<details class="wfAnswer"><summary>参考示例</summary>'+sample+'</details>':'<h4>参考示例</h4>'+sample
}
function wfTask(o){return '<div class="wfPrompt"><h4>仿写训练</h4><p>'+esc(o.ask)+'</p></div>'}
function wfRead(o){return '<div class="wfAnalysis"><h4>原段例析</h4><p>'+esc(o.read)+'</p></div>'}
function wfHeading(o){
 return '<span class="wfSeries">'+esc(wfCats[o.c])+'　/　'+wfNum(o)+'</span><h2>'+esc(o.title)+'</h2><p class="wfPoint">'+esc(o.point)+'</p>'
}
function wfTools(o){
 const k=o.code;
 return '<div class="wfControls screen">'+desk.addBtn('t'+k,true)+desk.planBtn('t'+k,'范文＋仿写组课')+'<button class="prim" data-wfshow="'+k+'">投屏训练</button><button data-wftoggle="'+k+'" aria-pressed="'+wfPool.has(k)+'">'+(wfPool.has(k)?'已选入讲义 ✓':'＋ 选入讲义')+'</button><button data-wfprint="student" data-wfkey="'+k+'">打印学生页</button><button data-wfprint="teacher" data-wfkey="'+k+'">打印教师页</button></div>'
}
function wfCard(o){
 const draft=wfDraft.get(o.code)||'';
 return '<article class="wfCard" id="wfActive">'+wfHeading(o)+wfTools(o)+wfSteps(o)+wfText(o)+
 '<div class="wfLinks screen"><button data-wfessay="'+o.code+'">查看完整范文与逐段点评 →</button><button data-zwpaper="'+wfA(o).r+'">回看原卷</button></div>'+
 wfRead(o)+wfTask(o)+'<details class="wfPad screen"'+(draft?' open':'')+'><summary>试写区 <span>仅在本次页面打开期间保留</span></summary><textarea id="wfDraft" aria-label="片段仿写" placeholder="写一段自己的文字，再对照下方示例。">'+esc(draft)+'</textarea><div id="wfLen">'+draft.replace(/\s/g,'').length+' 字（含标点）</div><div class="cdMini cdDraftBtns"><button data-cd="draft" data-it="'+o.code+'">下载本篇试写</button><button data-cd="draft">下载本次全部试写</button><span class="cdTips">仅导出任务、试写和自检项</span></div></details>'+wfCheck(o)+wfAnswer(o)+'</article>'
}
function wfResults(){
 const list=wfList(),idx=Math.max(0,list.findIndex(o=>o.code===zs.wid)),o=list[idx];
 if(!o)return '<div class="empty">没有符合条件的技法。<button data-wfhome>查看全部技法</button></div>';
 zs.wid=o.code;
 const row=(x,n)=>'<button data-wfpick="'+x.code+'" id="wfNav'+x.code+'" aria-pressed="'+(n===idx)+'"><span>'+String(n+1).padStart(2,'0')+'　'+esc(wfCats[x.c])+(wfPool.has(x.code)?'　✓':'')+'</span><strong>'+esc(x.title)+'</strong><small>'+wfA(x).y+' '+esc(wfA(x).p)+' · '+esc(wfA(x).title)+'</small></button>';
 return '<div class="wfGrid"><aside class="wfAside"><div class="line"><b>训练目录</b><span>'+list.length+' 项</span></div><nav id="wfIndex" aria-label="选择技法">'+list.map(row).join('')+'</nav></aside><div class="wfMain"><div class="wfPager screen"><button data-wfpick="'+(list[idx-1]?.code||'')+'" '+(!idx?'disabled':'')+'>← 上一项</button><span>'+(idx+1)+' / '+list.length+'</span><button data-wfpick="'+(list[idx+1]?.code||'')+'" '+(idx===list.length-1?'disabled':'')+'>下一项 →</button></div>'+wfCard(o)+'</div></div>'
}
function wfBar(){
 const b=(i,n,count)=>'<button data-wfcat="'+i+'" aria-pressed="'+(String(i)===zs.cat)+'">'+esc(n)+' <small>'+count+'</small></button>';
 return '<div class="wfCats" role="group" aria-label="技法分类">'+b('','全部',wf.length)+wfCats.map((c,i)=>b(i,c,wf.filter(o=>o.c===i).length)).join('')+'</div>'
}
function wfTray(){
 return '<div class="wfTray screen"><button data-wfonly aria-pressed="'+!!zs.pickedOnly+'" '+(!wfPool.size?'disabled':'')+'>'+(zs.pickedOnly?'查看全部':'只看已选')+' · '+wfPool.size+'</button>'+(wfPool.size?'<button data-wfprint="student">打印已选学生讲义</button><button data-wfprint="teacher">打印已选教师讲义</button><button data-wfclear>清空已选</button>':'<span>选入多项训练，可合并打印。</span>')+'</div>'
}
function wfHome(){
 const opts=xs=>[...new Set(xs)].map(k=>[k,k]);
 return '<section class="home zwHome wfHome"><div class="line"><div><h2>作文素材目录</h2><p>写作技法　·　'+wfCats.length+' 个专题　·　'+wf.length+' 组仿写训练</p></div><input id="wfSeek" type="search" aria-label="搜索写作技法" placeholder="搜技法、范文、课文或练习" value="'+esc(zs.word)+'"></div>'+pwSwitch()+wfBar()+'<div class="line wfFilter"><div class="flex">'+choice('wfYear','全部年份',zs.year,opts(dsa.map(a=>a.y).sort((a,b)=>b-a)))+choice('wfGenre','全部文体',zs.style,opts(dsa.map(dsType)))+'<button data-wfhome>重置筛选</button><button class="prim" data-cd="course">写作九课 · 18 练</button></div><div id="wfTray">'+wfTray()+'</div></div><p class="wfNote">原段选自库内范文，标色处与例析原词相同。技法提炼、例析、仿写题和参考示例由豆包「工作」模式生成，练习为教学设计，示例仅供参考。</p></section><div id="wfResults">'+wfResults()+'</div>'
}
function wfHook(){
 const entry=$('wfDraft');
 if(entry){let k=zs.wid;entry.addEventListener('input',e=>{wfDraft.set(k,e.target.value);$('wfLen').textContent=e.target.value.replace(/\s/g,'').length+' 字（含标点）'})}
 const nav=$('wfIndex'),t=$('wfNav'+zs.wid);
 if(nav&&t&&t.offsetHeight&&nav.clientHeight)nav.scrollTop=Math.max(0,t.offsetTop-nav.clientHeight*.32)
}
function wfRender(){
 $('out').innerHTML=wfHome();wfHook();
 $('wfSeek').addEventListener('input',e=>{zs.word=e.target.value;zs.wid='';$('wfResults').innerHTML=wfResults();wfHook()});
 for(const [el,key]of [['wfYear','year'],['wfGenre','style']])$(el).addEventListener('change',e=>{zs[key]=e.target.value;zs.wid='';wfRender()})
}

function wfPrint(list,teach){
 if(!list.length)return;
 phPrint=zwSave();
 $('out').innerHTML=list.map((o,i)=>'<article class="wfSheet"><div class="wfByline">高中语文　/　'+(teach?'教师讲义':'学生练习　　姓名 ______________')+'　　'+(i+1)+' / '+list.length+'</div>'+wfHeading(o)+wfSteps(o)+wfText(o,teach)+(teach?wfRead(o):'')+wfTask(o)+(teach?wfAnswer(o,false):'<div class="wfLines">'+('<div></div>').repeat(8)+'</div>')+wfCheck(o)+'</article>').join('');
 window.print()
}
function wfStage(o){
 const el=$('stage');
 el.innerHTML='<div class="line stagehead"><b>专题训练　·　'+esc(wfCats[o.c])+'</b><div class="flex"><button data-zoom="-1">缩小</button><button data-zoom="1">放大</button><button data-close>退出投屏</button></div></div><section class="stagebody wfBoard"><h2>'+esc(o.title)+'</h2>'+wfText(o,false)+'<details><summary>看例析与写法</summary><p>'+esc(o.point)+'</p>'+wfSteps(o)+wfRead(o)+'</details>'+wfTask(o)+'<details><summary>自检标准</summary>'+wfCheck(o)+'</details>'+wfAnswer(o)+'</section>';
 el.showModal();el.scrollTop=0
}
function wfUpdate(){
 $('wfResults').innerHTML=wfResults();wfHook()
}
function wfClick(v,bt){
 if('wfhome'in v)zwJump({wf:true});
 else if('wffrom'in v){const k=v.wffrom;zwJump({wf:true,cat:String(wfBy[k].c),wid:k});$('wfActive')?.scrollIntoView({block:'start'})}
 else if('wfessay'in v){
   const k=v.wfessay,a=dsMap[k];zwJump({ds:true,exam:a.key});
   const el=$('essay'+k);if(el){el.open=true;const ps=el.querySelectorAll?.('.dsPara');for(const idx of wfBy[k].paras){const p=ps?.[idx-1];if(p)p.classList.add('wfFlag')}el.scrollIntoView({block:'start'})}
 }
 else if('wfcat'in v){zs.cat=v.wfcat;zs.wid='';zs.pickedOnly=false;wfRender()}
 else if('wfpick'in v){
   if(!v.wfpick)return true;
   zs.wid=v.wfpick;wfUpdate();$('wfActive')?.scrollIntoView({block:'nearest'});
   const el=$('wfActive');if(el?.getBoundingClientRect&&el.getBoundingClientRect().top<0)el.scrollIntoView({block:'start'});
 }
 else if('wfonly'in v){zs.pickedOnly=!zs.pickedOnly;zs.cat=zs.word=zs.year=zs.style=zs.wid='';wfRender()}
 else if('wfclear'in v){wfPool.clear();wfSavePool();zs.pickedOnly=false;wfRender()}
 else if('wftoggle'in v){
   const k=v.wftoggle;
   if(wfPool.has(k))wfPool.delete(k);else wfPool.add(k);
   wfSavePool();if(zs.pickedOnly){if(!wfPool.size)zs.pickedOnly=false;wfRender()}
   else{
    $('wfTray').innerHTML=wfTray();bt.textContent=wfPool.has(k)?'已选入讲义 ✓':'＋ 选入讲义';bt.setAttribute('aria-pressed',String(wfPool.has(k)));
    const tag=$('wfNav'+k)?.querySelector?.('span');if(tag)tag.textContent=tag.textContent.replace(/　✓$/,'')+(wfPool.has(k)?'　✓':'')
   }
 }
 else if('wfshow'in v)wfStage(wfBy[v.wfshow]);
 else if('wfprint'in v)wfPrint(v.wfkey?[wfBy[v.wfkey]]:[...wfPool].map(k=>wfBy[k]),v.wfprint==='teacher');
 else return false;
 return true
}


function pwSwitch(){
 const one=(v,t)=>'<button data-pwview="'+(+v)+'" aria-pressed="'+(!zs.wf&&!zs.ds&&!!zs.phi===v)+'">'+t+' <span>'+zu.length+'</span></button>';
 return '<div class="pwSwitch"><div class="pwTabs" role="group" aria-label="作文素材类型">'+one(false,'课文与名言')+one(true,'哲学故事与论证')+dsMenu()+wfMenu()+'</div><span>'+(zs.wf?'选专题，读原段，再换一个情境试写。参考示例默认收起。':zs.ds?'先读原文，点开段后点评看写法。投屏时可逐段揭示，也可打印含点评的讲义。':zs.phi?'从初步想法到进阶立意，读完示范段再看写法讲评。':'切换到哲学故事与论证，可对照同一道真题的另一种写法。')+'</span></div>'
}
function pwGuide(){
 return '<p>每则选两个主题，合计按教材条目去重。写作取材和哲学详讲围绕同一个问题，有时采用不同的情境。展开「课堂对照」可回看课上讲过的故事、出处和追问，试着换一个细节检验立意。哲学辨析及示范均为教学自拟，不能当作哲学家原话、考生原作或评分标准。叙事与应用文可将道理化为选择、动作和语气，写个人经历时请换用自己的材料。题名为内容简写，完整题面及文体要求见各卡。大作文按库内题目记录计数，本栏合并的选做题取一项示范。「真题解析与范文」逐项收录选做题与微写作。对应关系只供写作迁移，不计入考频。</p><div class="pwGuide">'+Object.entries(pwWays).map(([k,x])=>'<div><b>'+k+'</b> '+esc(x)+'</div>').join('')+'</div>'
}
function pwLead(found){
 let a='';
 if(zs.topic)a+='<div><b>'+zt[zs.topic][0]+'</b>'+esc(zt[zs.topic][1])+'</div>';
 if(zs.way)a+='<div><b>'+zs.way+'</b>'+esc(pwWays[zs.way])+'</div>';
 a=a?'<div class="zwLead pwLead">'+a+'</div>':'';
 if(zs.exam&&found.length){
  const id=zs.exam,e=zq[id];
  a+='<div class="zwFocus"><div class="line"><h3>'+esc(zwTitle(id))+'</h3>'+(e.ids.length>found.length?'<button data-pwexam="'+id+'">查看同题全部 '+e.ids.length+' 篇</button>':'')+'</div>'+zwTask(id)+
   '<div class="pwPrompt">'+esc(e.tip)+'</div>'+pwCompare(found)+'</div>'
 }
 return a
}
function pwCompare(items){
 if(items.length<2)return '';
 return '<div class="pwCompare"><b>同题异构 · '+items.length+' 条思路</b>'+items.map(u=>'<div><strong>'+esc(u.book)+' · '+pw[u.i].method+'</strong><span>'+esc(pw[u.i].point)+'</span></div>').join('')+'</div>'
}
function pwSeed(u,online,mode="read"){
 const i=u.i,d=pw[i],o=db.deep[i];
 return '<div class="pwSeed"><b>'+(phCards[i].writingLink?'<span>写作取材</span>':'')+esc(pwTitle(i))+'</b><p>'+esc(d.story)+'</p><small>'+esc(pwAttribution(i))+(online&&!phCards[i].writingLink&&pwEdition(i)?'　'+link(pwEdition(i),'延伸阅读'):'')+'</small></div>'+pwClass(i,mode)+
 '<div class="zwFact"><b>'+(phCards[i].num?'课文细节':'活动细节')+'</b><p>'+esc(u.fact)+'</p></div>'
}
function pwAnswer(u){
 const d=pw[u.i];
 return '<div class="zwHint pwIdea"><b>哲学辨析</b><p>'+esc(d.idea)+'</p></div>'+
 '<div class="pwSteps"><div><b>初步立意</b><p>'+esc(d.first)+'</p></div><div><b>进阶立意</b><p>'+esc(d.point)+'</p></div></div>'+
 '<div class="zwModel pwModel"><b>真题示范段　·　'+d.method+'　/　'+u.mode+'</b><p>'+esc(d.model)+'</p></div>'+
 '<div class="zwHint"><b>写法讲评</b><p>'+esc(d.note)+'</p></div>'
}
const pwAsk=(i,after=false)=>'<div class="pwAsk"><b>'+(after?'讲评后再练':'再练一笔')+'</b> '+esc(pw[i].ask)+'</div>';
function pwLearn(u,dir,nested=false){
 const i=u.i,d=pw[i],e=zq[u.id],group=dir&&zs.exam===u.id;
 return '<div class="zwInside pwLearn">'+(!group?'<div class="zwMatch"><b>'+esc(zwTitle(u.id))+'</b>'+zwTask(u.id)+'<div class="pwPrompt">'+esc(e.tip)+'</div></div>':'')+
 pwSeed(u,true)+pwAnswer(u)+pwAsk(i)+
 (nested?'':'<details class="zwMore"><summary>对照同一道题的课文与名言写法</summary>'+zwQuote(i)+
 '<div class="zwHint"><b>可证观点</b><p>'+esc(u.point)+'</p></div><div class="zwModel"><b>原示范段　·　标色处为引语</b><p>'+zwExample(u)+'</p></div></details>')+
 '<div class="zwNote">哲理与示范为教学转述及自拟，文中设想不作史实或引语。可回到哲学详讲核对原典与课堂设想的区别。</div>'+
 '<div class="zwActions screen">'+(dir?'<button data-pwfull="'+i+'">读哲学详讲</button>':'<button data-phsee>回看哲学详讲</button>')+
 (!dir?'<button data-pwtopic="'+d.themes[0]+'">同主题 · '+zt[d.themes[0]][0]+'</button>':'')+
 (e.ids.length>1&&(!group||zwFind().length!==e.ids.length)?'<button data-pwexam="'+u.id+'">同题互读 '+e.ids.length+' 篇</button>':'')+
 dsLink(u.id)+'<button data-pwcopy="'+i+'">复制哲思卡</button><button data-pwprint="one" data-zwi="'+i+'">打印本卡</button><button class="prim" data-pwstage="'+i+'">投屏练写</button></div></div>'
}
function pwMini(u,dir){
 return '<details class="zwLearn pwMini"><summary>哲学故事与论证　·　'+esc(pwTitle(u.i))+'　/　'+pw[u.i].method+'</summary>'+pwLearn(u,dir,true)+'</details>'
}
function pwRow(u,opened){
 const i=u.i,d=pw[i];
 return '<details class="zwUnit pwUnit" id="zwU'+i+'"'+(opened?' open':'')+'><summary><div class="zwMain"><span class="zwSmall">'+esc(db.book[u.book][0])+'　/　'+esc(pwTags(i))+'</span><h3>'+esc(u.book)+'</h3></div><div class="zwEntry"><strong>'+esc(d.point)+'</strong><span>'+esc(zwTitle(u.id))+'　·　'+esc(pwTitle(i))+'</span></div><span class="pwMethod">'+d.method+'</span><span class="zwArrow" aria-hidden="true"></span></summary>'+pwLearn(u,true)+'</details>'
}
function pwText(i){
 const u=zu[i],d=pw[i],e=zq[u.id],o=db.deep[i];
 return [u.book+'　·　哲学故事与论证　'+pwTags(i),'作文真题　'+zwSource(u.id),e.tip,'写作取材　'+pwTitle(i),d.story,pwAttribution(i),...pwClassCopy(i),'课内材料　'+u.fact,'哲学辨析　'+d.idea,'初步立意　'+d.first,'进阶立意　'+d.point,'教学自拟　'+d.method+'　'+u.mode,d.model,'写法讲评　'+d.note,'再练一笔　'+d.ask,...(phCards[i].writingLink&&(o.url||phCards[i].refs.length)?['课堂延伸阅读',o.url,...phCards[i].refs.map(x=>x.join('　'))]:[pwEdition(i)]),db.src[zwRow(u.id).c][4]].filter(Boolean).join('\n')
}
function pwTest(u,lines){
 const d=pw[u.i];
 return '<div class="zwPractice"><b>试改这句话　</b>'+esc(d.first)+'</div><p>从故事中选一个动作或矛盾，联系题意，改写上面的判断。再试着写一段'+u.mode.replace('片段','文字')+'。</p><p class="pwCoach"><b>'+d.method+'　</b>'+esc(pwWays[d.method])+'</p>'+ (lines?'<div class="zwLines"></div>':'')
}
function pwPage(u,student){
 const i=u.i;
 return '<section class="zwSheet pwPage"><h3>'+esc(u.book)+'　·　'+pwTags(i)+'</h3>'+pwSeed(u,false,'paper')+(student?pwTest(u,true):pwAnswer(u))+pwAsk(i,student)+(student?'<div class="pwLine"></div>':'')+'</section>'
}
function pwSheets(arr,student){
 return '<div class="zwSheets pwSheets"><h2>哲学故事与论证 · '+(student?'学生练写单':'教师讲义')+'</h2><p>'+(student?'读清题面和文体要求，把哲学故事改写成能回答问题的理由。':'以下均为教学自拟，故事含转述与课堂设想。')+'</p>'+
 [...new Set(arr.map(u=>u.id))].map(id=>{
  const us=arr.filter(u=>u.id===id);
  return '<div class="zwGroup"><h3>'+esc(zwSource(id))+'</h3>'+zwQuestion(id)+(student?'':'<p>'+esc(zq[id].tip)+'</p>'+pwCompare(us))+us.map(u=>pwPage(u,student)).join('')+'</div>'
 }).join('')+'</div>'
}
function pwPrint(v){
 const a=v.zwi===undefined?zwFind():[zu[+v.zwi]];
 if(!a.length||a.length>12&&!confirm('将打印当前条件下的 '+a.length+' 张哲思素材卡。继续预览吗？'))return;
 phPrint=zwSave();$('out').innerHTML=pwSheets(a,v.pwprint==='student');window.print()
}
function pwStage(i){
 const dlg=$('stage'),u=zu[i];
 dlg.innerHTML='<div class="line stagehead"><b>'+esc(u.book)+'　·　哲思练写</b><div class="flex"><button data-zoom="-1">缩小</button><button data-zoom="1">放大</button><button class="prim" data-close>退出投屏</button></div></div><section class="stagebody zwBoard pwBoard"><h3>'+esc(zwSource(u.id))+'</h3>'+zwQuestion(u.id)+pwSeed(u,false)+pwTest(u,false)+'<details class="zwMore"><summary>揭示立意、示范与讲评</summary><p>'+esc(zq[u.id].tip)+'</p>'+pwAnswer(u)+pwAsk(i,true)+'</details></section>';
 dlg.showModal();dlg.scrollTop=0
}
function pwClick(v,bt){
 if('pwview'in v){
   const phi=v.pwview==='1';
   if(zs.ds||zs.wf){zwJump({phi});return true}
   if(phi===!!zs.phi)return true;
   Object.assign(zs,{phi,way:'',page:0});
   zwRender()
 }
 else if('pwexam'in v)zwJump({phi:true,exam:v.pwexam});
 else if('pwtopic'in v)zwJump({phi:true,topic:v.pwtopic});
 else if('pwstage'in v)pwStage(+v.pwstage);
 else if('pwcopy'in v)copyGuide(bt,+v.pwcopy,'pw');
 else if('pwprint'in v)pwPrint(v);
 else if('pwfull'in v){zwFrom=zwSave();bookGo(+v.pwfull);let a=$('phLesson');a?.querySelectorAll?.('.phPrimary').forEach(el=>el.open=true);a?.scrollIntoView({block:'start'})}
 else if('pwlesson'in v){
   const a=$('zwLesson'),d=a?.querySelector?.('.pwMini');if(d){d.open=true;const c=d.querySelector('.pwClass');if(c)c.open=true}(d||a)?.scrollIntoView({block:'start'})
 }
 else return false;
 return true
}


function zwFind(skipTopic=false){
 const terms=zs.word.trim().split(/\s+/).map(zwNorm).filter(Boolean);
 return zu.filter(u=>(skipTopic||!zs.topic||(zs.phi?pw[u.i]:u).themes.includes(zs.topic))&&(!zs.exam||u.id===zs.exam)&&(!zs.mode||u.mode===zs.mode)&&(!zs.year||String(zwRow(u.id).base[0])===zs.year)&&(!zs.book||db.book[u.book][0]===zs.book)&&(!zs.phi||!zs.way||pw[u.i].method===zs.way)&&terms.every(t=>(zs.phi?pwIndex:zwIndex)[u.i].includes(t)))
}
function zwChips(u){
 return u.themes.map(t=>'<button class="zwChip" data-zwtopic="'+t+'" title="单独查看这个主题">'+zt[t][0]+'</button>').join('')
}
function zwQuote(i,links=true){
 const q=mqCards[i];
 return '<div class="zwQuote"><blockquote>'+esc(q.quote)+'</blockquote><small>'+esc(mqLabel(q))+'　·　'+q.rel+(links?'　'+link(q.url,'核对引文'):'')+'</small></div>'
}
function zwQuestion(id){
 const r=zwRow(id);
 let html=stem(r).replace(/学……科网/g,'');
 if(id==='18T-22')html=html.replace(/作文评分表[\s\S]*?<\/div><\/div>$/,'</div></div>');
 if(id==='192-22')html=html.replace('⑥2049年','⑤2049年');
 return html+notice(r)
}
function zwTask(id){
 const e=zq[id],r=zwRow(id);
 return '<details class="zwTask"><summary>展开作文真题　·　'+esc(label(r))+'</summary><div class="zwQtext">'+zwQuestion(id)+'<div class="line screen"><span>'+showLink(r)+'</span><button data-zwpaper="'+r.i+'">到试卷看解析</button></div></div></details>'
}
function zwPair(id){
 const e=zq[id];
 if(!e.pair)return '';
 return '<aside class="zwPair"><b>同题比较　·　'+e.ids.length+' 种用法</b><p>'+esc(e.pair)+'</p></aside>'
}
function zwAnswer(u){
 const e=zq[u.id];
 return '<div class="zwHint"><b>审题落点</b><p>'+esc(e.tip)+'</p></div><div class="zwModel"><b>示范段　·　'+u.mode+'</b><p>'+zwExample(u)+'</p></div>'
}
function zwButtons(u,dir){
 const e=zq[u.id],i=u.i;
 return '<div class="zwActions screen">'+(dir?'<button data-zwbook="'+i+'">课文备课卡</button>':'<button data-zwtopic="'+u.themes[0]+'">看同主题</button>')+(e.pair&&(!dir||!zs.exam)?'<button data-zwexam="'+u.id+'">同题互读 '+e.ids.length+' 篇</button>':'')+dsLink(u.id)+'<button data-zwcopy="'+i+'">复制素材卡</button><button data-zwprint="one" data-zwi="'+i+'">打印本卡</button><button class="prim" data-zwstage="'+i+'">投屏练写</button></div>'
}
function zwTake(u){
 return '<div class="zwFact"><b>'+(phCards[u.i].num?'课文素材':'活动素材')+'</b><p>'+esc(u.fact)+'</p></div>'
}
function zwDetail(u,dir=true){
 const e=zq[u.id],r=zwRow(u.id),cmp=dir&&zs.exam===u.id;
 return '<div class="zwInside">'+zwTake(u)+(dir?zwQuote(u.i):'')+
 (!cmp?'<div class="zwMatch"><b>'+esc(zwTitle(u.id))+'</b>'+zwTask(u.id)+'</div>':'')+
 zwAnswer(u)+'<div class="zwNote">标色处摘引'+esc(mqCards[u.i].author)+'的话。示范段为教学自拟，写作时请换用自己的经历。</div>'+
 (cmp||!e.pair?'':'<details class="zwMore"><summary>同题还可以怎样选材？</summary>'+zwPair(u.id)+'</details>')+
 pwMini(u,dir)+zwButtons(u,dir)+'</div>'
}
function zwLesson(i){
 const u=zu[i];
 return '<section class="zwLesson" id="zwLesson"><div class="line"><div class="zwMeta"><h3>作文素材</h3>'+zwChips(u)+'</div><button class="screen" data-zwlist>作文素材目录 →</button></div><h4>'+esc(u.point)+'</h4>'+zwTake(u)+'<details class="zwLearn"><summary>看真题用法　·　'+esc(zwTitle(u.id))+'</summary><div class="zwInside">'+zwTask(u.id)+zwAnswer(u)+'<div class="zwNote">标色处引用上方名言。示范段为教学自拟。</div>'+zwPair(u.id)+zwButtons(u,false)+'</div></details>'+pwMini(u,false)+'<div class="cdInline screen">'+desk.addBtn('z'+i,true)+desk.addBtn('w'+i,true)+''+desk.planBtn('z'+i,'读写迁移组课')+'</div></section>'
}
function zwRowView(u,opened){
 return '<details class="zwUnit" id="zwU'+u.i+'"'+(opened?' open':'')+'><summary><div class="zwMain"><span class="zwSmall">'+esc(db.book[u.book][0])+'　/　'+esc(zwTags(u))+'</span><h3>'+esc(u.book)+'</h3></div><div class="zwEntry"><strong>'+esc(u.point)+'</strong><span>'+esc(zwTitle(u.id))+'　·　'+u.mode+'</span></div><span class="zwArrow" aria-hidden="true"></span></summary>'+zwDetail(u)+'</details>'
}
function zwTips(found){
 if(zs.phi)return pwLead(found);
 if(zs.exam&&found.length){
  const e=zq[zs.exam];
  return '<div class="zwFocus"><div class="line"><h3>'+esc(zwTitle(zs.exam))+'</h3>'+(e.ids.length>found.length?'<button data-zwexam="'+zs.exam+'">查看同题全部 '+e.ids.length+' 篇</button>':'')+'</div>'+zwTask(zs.exam)+zwPair(zs.exam)+'</div>'
 }
 if(!zs.topic)return '';
 return '<div class="zwLead"><b>'+zt[zs.topic][0]+'</b>'+zt[zs.topic][1]+'</div>'
}
function zwTopics(){
 const a=zwFind(true);
 const one=(t,name,n)=>'<button data-zwfilter="'+t+'" aria-pressed="'+(zs.topic===t)+'"'+(!n&&t&&zs.topic!==t?' disabled':'')+'>'+name+' <span>'+n+'</span></button>';
 return one('','全部主题',a.length)+Object.entries(zt).map(([t,z])=>one(t,z[0],a.filter(u=>(zs.phi?pw[u.i]:u).themes.includes(t)).length)).join('')
}
function zwResult(){
 const found=zwFind(),n=found.length,num=new Set(found.map(u=>u.id)).size;
 if(!n)return '<div class="empty">没有符合全部条件的素材。<button data-zwclear>重置筛选</button></div>';
 const pages=Math.ceil(n/zwSize);zs.page=Math.max(0,Math.min(zs.page,pages-1));const p=zs.page;
 const pager=pages<2?'':'<div class="zwPager"><button data-zwpg="'+(p-1)+'"'+(p?'':' disabled')+'>上一页</button><span>'+(p+1)+' / '+pages+'</span><button data-zwpg="'+(p+1)+'"'+(p+1===pages?' disabled':'')+'>下一页</button></div>';
 const tools='<div class="zwActions"><button data-zwexpand>'+((zs.exam||n===1)?'收起本页':'展开本页')+'</button><button data-zwprint="student">打印学生练习</button><button data-zwprint="teacher">打印教师讲义</button></div>';
 return '<div class="line zwBar"><b>'+n+' 则素材　·　'+num+' 道作文题</b>'+pager+(zs.phi?tools.replaceAll('data-zwprint','data-pwprint'):tools)+'</div>'+zwTips(found)+
 found.slice(p*zwSize,(p+1)*zwSize).map((u,j)=>(zs.phi?pwRow:zwRowView)(u,!!zs.exam||n===1)).join('')+pager
}
function zwHome(){
 const ys=Array.from({length:10},(_,j)=>[2026-j,(2026-j)+' 年']);
 const items=zwOrder.filter(k=>!zs.year||String(zwRow(k).base[0])===zs.year).map(k=>[k,zwTitle(k)]);
 return '<section class="home zwHome"><div class="line"><div><h2>作文素材目录</h2><p>140 篇课文与整本书 · 4 个活动单元 · 15 个主题</p></div><input id="zwSeek" value="'+esc(zs.word)+'" type="search" autocomplete="off" aria-label="搜索作文素材" placeholder="'+(zs.phi?'搜哲学家、故事、课文、观点或真题':'搜课文、名言、观点或真题词句')+'"></div>'+pwSwitch()+
 '<div class="zwThemes" id="zwTopics">'+zwTopics()+'</div><div class="zwFilters'+(zs.phi?' pwFilters':'')+'">'+choice('zwBook','全部册次',zs.book,shelfBooks.map(v=>[v,v]))+choice('zwYear','全部年份',zs.year,ys)+choice('zwExam','全部作文真题',zs.exam,items)+choice('zwMode','全部文体',zs.mode,zwModes.map(m=>[m,m]))+(zs.phi?choice('pwWay','全部论证写法',zs.way,Object.keys(pwWays).map(m=>[m,m])):'')+'<button data-zwclear>重置筛选</button></div>'+
 '<details class="zwInfo"><summary>怎样选材与练写　·　2017—2026 年，74 套卷，80 道大作文题</summary>'+(zs.phi?pwGuide():'<p>每则素材可从两个主题找到，总数按教材条目去重。按真题筛选可比较同题写法。题名多为内容简写，完整任务、备选题与文体要求以展开的题面为准。合并设问选一项示范，北京卷分列的大作文按库内记录计数，微写作和各个选写角度可在「真题解析与范文」中逐一查阅。</p><p>先找题眼，用课文细节支撑判断，引用名言后解释它与题意的联系。投屏先展示题面、素材和引语，讲评时再展开示范。所举生活情境可为虚构，所有示范均为自拟片段，非考生原作或评分标准。素材关联用于教学迁移，不计入真题考频。</p>')+'</details></section><div id="zwArea">'+zwResult()+'</div>'
}
function zwRefresh(){
 $('zwTopics').innerHTML=zwTopics();$('zwArea').innerHTML=zwResult()
}
function zwRender(){
 if(zs.wf)return wfRender();
 if(zs.ds)return dsRender();
 $('out').innerHTML=zwHome();
 $('zwSeek').addEventListener('input',ev=>{zs.word=ev.target.value;zs.page=0;zwRefresh()});
 for(const [id,k] of [['zwBook','book'],['zwYear','year'],['zwMode','mode'],['zwExam','exam'],...(zs.phi?[['pwWay','way']]:[])]){
  $(id).addEventListener('change',ev=>{zs[k]=ev.target.value;zs.page=0;if(k==='year'){zs.exam='';zwRender()}else zwRefresh()})
 }
}
function zwRelated(r){
 const id=r.c+'-'+r.base[2],e=zq[id];
 return !e?(dsLink(id)?'<div class="zwRelated screen">'+dsLink(id)+'</div>':''):'<div class="zwRelated screen"><button data-zwexam="'+id+'">作文素材 · 看 '+e.ids.length+' 个课文示范段 →</button><button data-pwexam="'+id+'">哲学立意与论证 →</button>'+dsLink(id)+'<span>'+e.ids.map(i=>esc(zu[i].book)).join('　/　')+'</span></div>'
}
function zwText(i){
 const u=zu[i],q=mqCards[i],e=zq[u.id];
 return [u.book+'　·　作文素材　'+zwTags(u),'可证观点　'+u.point,'素材　'+u.fact,q.quote,'—— '+mqLabel(q),q.en,'高考真题　'+zwSource(u.id),'审题落点　'+e.tip,'教学自拟 · '+u.mode,zwListText(u),e.pair?'同题比较　'+e.pair:'','引语来源　'+q.url,db.src[zwRow(u.id).c][4]].filter(Boolean).join('\n')
}
function zwPaper(u,student=false){
 return '<section class="zwSheet"><h3>'+esc(u.book)+'　·　'+zwTags(u)+'</h3>'+zwTake(u)+zwQuote(u.i,false)+(student?'<div class="zwPractice">练写（'+u.mode+'）。选用上面一处细节和一句引语，说清它们与题意的关系。</div><div class="zwLines"></div>':'<h4>可证观点　'+esc(u.point)+'</h4>'+zwAnswer(u))+'</section>'
}
function zwSheets(items,student){
 const ids=[...new Set(items.map(u=>u.id))];
 return '<div class="zwSheets"><h2>高中语文 · 作文素材'+(student?'练写单':'备课讲义')+'</h2><p>'+(student?'先圈出关键任务，再用自己的经历和语言完成一段写作。':'示范段为教学自拟，下划线处为所选名言。')+'</p>'+
 ids.map(id=>'<div class="zwGroup"><h3>'+esc(zwSource(id))+'</h3>'+zwQuestion(id)+items.filter(u=>u.id===id).map(u=>zwPaper(u,student)).join('')+(student?'':zwPair(id))+'</div>').join('')+'</div>'
}
function zwSave(){return {top:window.scrollY,open:[...document.querySelectorAll('#out details')].map(el=>el.open)}}
function zwPrint(v){
 const a=v.zwi===undefined?zwFind():[zu[+v.zwi]];
 if(!a.length||a.length>12&&!confirm('将打印全部筛选结果，共 '+a.length+' 则素材。继续预览吗？'))return;
 phPrint=zwSave();$('out').innerHTML=zwSheets(a,v.zwprint==='student');window.print()
}
function zwStage(i){
 const u=zu[i],dlg=$('stage');
 dlg.innerHTML='<div class="line stagehead"><b>'+esc(u.book)+'　·　练写</b><div class="flex"><button data-zoom="-1">缩小</button><button data-zoom="1">放大</button><button class="prim" data-close>退出投屏</button></div></div><section class="stagebody zwBoard"><h3>'+esc(zwSource(u.id))+'</h3>'+zwQuestion(u.id)+zwTake(u)+zwQuote(i,false)+'<p class="zwPractice">选一处细节，用上引语，写一段回应题意的文字。</p><details class="zwMore"><summary>看立意和示范段</summary><h3>'+esc(u.point)+'</h3>'+zwAnswer(u)+'</details></section>';
 dlg.showModal();dlg.scrollTop=0
}
function zwJump(opts){zs=Object.assign(zwBase(),opts);zwFrom=null;nav(9)}
function zwClick(v,bt){
 if(wfClick(v,bt)||dsClick(v,bt)||pwClick(v,bt))return true;
 if('zwfilter'in v){zs.topic=v.zwfilter;zs.page=0;zwRefresh()}
 else if('zwtopic'in v)zwJump({topic:v.zwtopic});
 else if('zwexam'in v)zwJump({exam:v.zwexam});
 else if('zwpg'in v){zs.page=+v.zwpg;zwRefresh();$('zwArea').scrollIntoView({block:'start'})}
 else if('zwclear'in v){zs=Object.assign(zwBase(),{phi:zs.phi});zwRender()}
 else if('zwstage'in v)zwStage(+v.zwstage);
 else if('zwprint'in v)zwPrint(v);
 else if('zwexpand'in v){let on=bt.textContent==='展开本页';document.querySelectorAll('#zwArea details.zwUnit').forEach(x=>x.open=on);bt.textContent=on?'收起本页':'展开本页'}
 else if('zwcopy'in v)copyGuide(bt,+v.zwcopy,'zw');
 else if('zwbook'in v){zwFrom=zwSave();bookGo(+v.zwbook);$('zwLesson')?.scrollIntoView({block:'start'})}
 else if('zwpaper'in v){zwFrom=view===9?zwSave():null;let r=db.rows[+v.zwpaper];examOpen(r.c,r.i)}
 else if('zwsee'in v){let el=$('zwLesson');const d=el?.querySelector?.('.zwLearn');if(d)d.open=true;el?.scrollIntoView({block:'start'})}
 else if('zwlist'in v)nav(9);
 else return false;
 return true
}


function tabs(){$('tabs').classList.remove('expanded');$('tabs').innerHTML=[6,7,8,9,0,1,2,3,4,5].map(i=>'<button data-view="'+i+'" class="'+(view===i?'active':'')+'">'+names[i]+(i===4?' ('+picked.size+')':'')+'</button>').join('')+'<button type="button" aria-expanded="false" id="webMore" class="'+(view<6?'selected':'')+'">更多</button>'}
function help(){
 return '<div class="note"><h2>使用说明</h2>'+db.notes.slice(1).map(v=>'<div class="lst"><b>'+v[0]+'</b><div>'+v[2]+'</div></div>').join('')+'</div><div class="note"><h2>整卷及补充材料</h2>'+[...Object.values(db.src),...db.links].sort((a,b)=>b[0]-a[0]).map(a=>'<div class="lst"><b>'+a[0]+' '+a[1]+' · '+a[2]+(typeof a[2]==='number'?'题':'')+'</b><div>'+link(a[4],'学科网主站')+'　'+(link(a[5],a[3])||a[3])+'<div class="caption">'+esc(a[6])+'</div></div></div>').join('')+'</div>'
}
function course(){return '<div class="tools"><b>12 组对照练习</b><button data-print="1">打印课堂任务</button></div><div class="grid">'+db.courses.map(v=>{let [n,t]=v[1].split('\n');return '<article class="story"><div class="tag">'+v[0]+' / '+n+'</div><h2>'+v[2]+'</h2><div class="caption">'+t+'</div><div class="track">'+v[3]+'</div><p>'+v[4]+'</p><p class="check">'+v[5]+'</p><button data-book="'+levels.indexOf(n)+'">检索同课题目 →</button></article>'}).join('')+'</div>'}
function render(){
 tabs();let noPanel=[3,4,5,6,7,8,9].includes(view)||!!setid;$('panel').classList.toggle('no',noPanel);$('layout').classList.toggle('layout',!noPanel);$('group').parentElement.classList.toggle('no',view===1||view===2);
 if(view===9){zwRender();return}
 if(view===8){kShow();return}
 if(view===7){examRender();return}
 if(view===6){$('out').innerHTML=home();hookShelf();return}
 if(view===3||view===5){$('out').innerHTML=view===3?course():stdIntro()+kInfo()+explain()+help();return}
 filtered=find();let n=filtered.length,pages=Math.max(1,Math.ceil(n/max));page=Math.min(pages-1,Math.max(page,0));let b=cur('book'),html='';
 if(pr){$('out').innerHTML=printSet(filtered,answersPrint);return}
 if(setid&&!kFrom?.material)html+='<div class="note line"><h2>同一材料的试题</h2><button data-exitset="1">返回原筛选</button></div>';
 if(kFrom)html+=kReturn();if(fromExam&&!setid&&view===0)html+=examReturn();if(b&&!setid)html+=stdCard(b);
 if(view===4)html+='<div class="note">点击“已选”可移除题目。选题保存在当前浏览器允许的本地存储中。打印时会合并重复的阅读材料。学生版隐藏答案，教师版在题目之后另附讲解。<div class="cdInline screen"><button data-cd="qs">把已选题目加入备课夹</button><button data-cd="loadRetry">把已选题目加入复练本</button></div></div>';
 if(!b&&view===0&&!setid)html+='<div class="filterchips"><span class="caption">常用课文</span>'+['五代史伶官传序','祝福','赤壁赋','劝学','红楼梦','乡土中国'].map(t=>'<button data-book="'+levels.indexOf(t)+'">'+t+'</button>').join('')+'</div>';
 html+='<div class="tools"><b>'+n+' 条题目记录　·　'+new Set(filtered.map(r=>r.c)).size+' 套卷'+([1,2].includes(view)?'　·　含 '+filtered.reduce((n,r)=>n+r.detail.length,0)+' 个子项':'')+'</b><div class="flex">'+(view!==4&&n?'<button data-add="1">选中本页</button>':'')+(n?'<button data-print="student">打印学生版</button><button class="prim" data-print="teacher">打印教师版</button>':'')+'</div></div>';
 if(n&&view!==4&&!setid)html+='<p class="caption screen" style="margin:0 0 12px">打印包含本次筛选的全部题目。只需其中几道时，先加入选题，再到“我的选题”打印。</p>';
 if(n===0)html+='<div class="empty">'+(view===4?'尚未选题。到逐题检索中点击“加入选题”。':'没有匹配结果。可以取消一项筛选，或重置后再试。')+'</div>';
 html+=(pr?filtered:filtered.slice(page*max,(page+1)*max)).map(card).join('');
 if(n>max)html+='<div class="pager"><button data-pg="-1" '+(page===0?'disabled':'')+'>上一页</button><span> '+(page+1)+' / '+pages+' </span><button data-pg="1" '+(page===pages-1?'disabled':'')+'>下一页</button></div>';
 $('out').innerHTML=html;
}
function save(){try{localStorage.setItem('gaokao-chinese-2017-26-v1',JSON.stringify([...picked]))}catch{}}
$('reset').onclick=()=>{clearFilters();render()};
for(let id of ['book','paper','year','group','relation','level','sc','order','search'])$(id).addEventListener(id==='search'?'input':'change',()=>{page=0;render()});
document.addEventListener('click',ev=>{
 let bt=ev.target.closest('button');if(!bt)return;let v=bt.dataset;
 if(desk.click(v,bt)||rdClick(v,bt))return;
 if('phsee'in v){$('phLesson').scrollIntoView({block:'start'});return}
 if(zwClick(v,bt)||mqClick(v,bt)||phClick(v,bt))return;
 if(kClick(v,bt))return;
 if(examClick(v,bt))return;
 if('view'in v)nav(+v.view);
 if('stdreset'in v){rdKind='';taskFilter=dimFilter=kindFilter=needle=shelf='';duoTopic='';duoReturn=null;duoFocus=0;render()}
 if('hop'in v)$('fromPapers').scrollIntoView({block:'start'});
 if('prguides'in v)printStandards(v.prguides);
 if('stdcopy'in v)copyGuide(bt,+v.stdcopy);
 if('shelf'in v){shelf=shelfBooks[+v.shelf-1]||'';duoFocus=0;render()}
 if('rel'in v){if(view===1||view===2){view=0;$('group').value=''}$('relation').value=v.rel;page=0;render();$('fromPapers').scrollIntoView({block:'start'})}
 if('alone'in v)stage(db.rows[+v.alone]);
 if('close'in v)$('stage').close();
 if('zoom'in v){let b=$('stage');b.dataset.size=Math.max(17,Math.min(52,+(b.dataset.size||23)+(+v.zoom)*3));b.style.setProperty('--size',b.dataset.size+'px')}
 if('copy'in v)copyWork(bt,db.rows[+v.copy],!!v.teacher);
 if('set'in v){groupState=[view,page,window.scrollY];view=0;setid=db.rows[+v.set].mid;page=0;render();window.scrollTo(0,0)}
 if('exitset'in v){setid='';view=groupState[0];page=groupState[1];render();window.scrollTo(0,groupState[2])}
 if('book'in v)bookGo(+v.book);
 if('paper'in v)examOpen(v.paper,+v.origin);
 if('pick'in v){let r=db.rows[+v.pick];if(picked.has(r.id))picked.delete(r.id);else picked.add(r.id);save();if(view===4)render();else{bt.outerHTML=mark(r);tabs()}}
 if('add'in v){filtered.slice(page*max,(page+1)*max).forEach(r=>picked.add(r.id));save();render()}
 if('pg'in v){page+=+v.pg;render();($(cur('book')&&!setid?'fromPapers':'content')).scrollIntoView({block:'start'})}
 if('print'in v){if(view!==3&&filtered.length>60&&!confirm('当前有 '+filtered.length+' 条，会生成较多打印页。继续打开打印预览吗？'))return;answersPrint=v.print==='teacher';pr=true;render();window.print()}
});
window.addEventListener('afterprint',()=>{if(desk.after())return;if(phPrint){const s=phPrint;phPrint=null;render();document.querySelectorAll('#out details').forEach((el,i)=>el.open=!!s.open[i]);window.scrollTo(0,s.top);return}if(revPrint){const saved=revPrint;revPrint=null;render();kRestore(saved);return}if(kPrinting){let snap=kPrinting;kPrinting=null;render();kRestore(snap);return}exam.print=false;pr=false;render();if(exam.saved){examRestore(exam.saved);exam.saved=null}if(guidePrint!==null){window.scrollTo(0,guidePrint);guidePrint=null}});

const desk=(()=>{
const types={b:'课文',q:'真题',p:'试卷',r:'专题复习',f:'哲学思辨',m:'名家点睛',z:'课文素材',w:'哲思素材',e:'范文',t:'写作技法'};
const repo=new Map(), searchable=[],questionById=new Map(db.rows.map(r=>[r.id,r]));
const para=t=>'<p>'+esc(t)+'</p>',head=t=>'<h3>'+esc(t)+'</h3>';
const act=(op,label,key='',cls='',attrs='')=>'<button type="button" data-cd="'+op+'" data-it="'+esc(key)+'" class="'+cls+'" '+attrs+'>'+esc(label)+'</button>';
const keyQ=r=>'q'+r.id;
const normal=t=>String(t??'').normalize('NFKC').toLowerCase().replace(/[《》\s，。、:：·,._\-"'“”‘’（()）？!?！／/；;〈〉]+/g,'').replace(/新课标/g,'新高考').replace(/([卷国考]|全国)(?:第)?(iii|三|ii|二|i|一)(?=卷|$|\||第|\d)/g,(_,s,z)=>s+({i:1,一:1,ii:2,二:2,iii:3,三:3}[z]));
const flat=x=>Array.isArray(x)?x.map(flat).join('｜'):x&&typeof x==='object'?Object.values(x).map(flat).join('｜'):String(x??'');
const paperWords=new Map(examList.map(p=>{
 const title=normal(p.title),suffix=title.match(/(\d)卷$/)?.[1],aliases=[p.code,p.title,p.kind,p.sc?'四川用卷|四川卷':''];
 if(suffix){
  if(p.year!==2020||!/^新高考/.test(title))aliases.push('全国'+suffix+'卷','全国卷'+suffix);
  if(/[XY]$/.test(p.code))aliases.push('新高考'+suffix+'卷','新高考全国'+suffix+'卷','全国新高考'+suffix+'卷')
 }
 return [p.code,aliases]
}));
function register(type,id,title,sub,text,detail,extra=''){
 const code=type==='p'?id:type==='q'?questionById.get(id).c:type==='r'?lectures[id].r.c:'et'.includes(type)?db.rows[dsMap[id].r].c:'zw'.includes(type)?zwRow(zu[id].id).c:'';
 if(code)extra=[extra,paperWords.get(code)];
 if('et'.includes(type))extra=[extra,'作文',dsType(dsMap[id])];
 const key=type+id,item={key,type,id,title,sub,text:flat(text),detail,extra};repo.set(key,item);searchable.push(item)
}
const essayCards=a=>[dsType(a),a.label,dsPair(a)[2],a.title].filter(Boolean).join(' · ');
for(let i=0;i<levels.length;i++){
 const n=levels[i],c=SL[i],ph=phCards[i],mq=mqCards[i],u=zu[i],d=db.deep[i],v=pw[i],place=pos(n);
 register('b',i,n,place,c.f.join(' · '),[cnLabel(c),c.q,c.a,S.items[c.cl],ph.topic,c.rec,rdFindTerms[i],rdTags(rdCards[i]),rdCards[i].ids.map(id=>['第'+rdQuestions.get(id).base[2]+'题',paperWords.get(id.slice(0,3))])],db.book[n].slice(0,2));
 register('f',i,n+' · '+ph.topic,phStoryTitle(ph)+' · '+place,ph.question,[ph.ask,ph.why,ph.answer,ph.reading,ph.story,ph.storyReply,ph.extra,d.source,d.story,d.question,d.argument,noteText(d.notes),d.text,d.pairQ,d.pairA,levels[d.partner]]);
 register('m',i,n+' · '+mq.author,mqLabel(mq),mq.quote,[mq.comment,mq.rel]);
 register('z',i,n+' · '+u.point,zwSource(u.id),u.fact,[u.text,mq.quote,u.mode],u.themes.map(t=>zt[t][0]));
 register('w',i,n+' · '+v.method,zwSource(u.id),v.idea,[pwTitle(i),...pwRelatedTerms(i),v.story,v.first,v.point,v.model,v.note,v.ask],v.themes.map(t=>zt[t][0]));
}
for(const x of examList)register('p',x.code,examName(x.code),db.src[x.code][2]+' 条题目记录',examShort(x),[x.kind,db.src[x.code][6]],x.code);
for(const g of lectures)register('r',g.n,g.title,kBoard(g.r)+' · 第 '+rvNum(g)+' 讲 · '+kArea(g.r),g.method,[g.how,g.loss,g.ask,g.example,label(g.r),g.r.q]);
for(const a of dsa){
 const t=wfBy[a.code],name=a.name||a.title;
 register('e',a.code,name,essayCards(a),a.pars[0],[a.q,a.pars,a.analysis,db.essayNotes[a.code]],a.code);
 register('t',a.code,t.title,wfCats[t.c]+' · '+name+' · '+a.label,t.point,[t.read,t.steps,t.ask,t.look,t.sample,t.paras.map(n=>a.pars[n-1])],[a.code,a.form,a.title,dsPair(a)[2]]);
}
for(const r of db.rows)register('q',r.id,label(r),kLabel(r)+' · '+kTopic(r)+' · '+stItem(r),r.q,[r.t,r.f,r.mode,r.a,r.u,r.e,r.tips,r.detail,db.pTeach[r.id],db.pFocus[r.id],db.mats[r.mid]?.text,(hasExtra(r)?variants(r):[]).map(x=>x.q)],[[r.base[0],r.base[1],r.base[2]].join(''),kBoard(r),kArea(r),r.r,r.b,r.id,r.mode,r.g,r.g==='语言运用'?'语用':'']);
const rankOrder='bprqtefmzw';
const tray=$('cdBox');
let state={word:'',type:'',limit:24,source:'',recents:[],mode:'',cursor:0},timer=0;
function toast(msg){
 const el=$('cdMessage');if(!el)return;el.textContent=msg;
 if(typeof setTimeout==='function'){clearTimeout(timer);timer=setTimeout(()=>el.textContent='',3100)}
}
const take=(text,n=88)=>{let s=String(text).replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n)+'…':s};
function mount(title,body,tools='',kind=''){
 tray.className='cdDialog '+kind;
 tray.innerHTML='<div class="cdTop"><h2 id="cdTitle">'+esc(title)+'</h2><div>'+tools+act('close','关闭','','cdCross','aria-label="关闭窗口"')+'</div></div>'+body;
 if(!tray.open)tray.showModal();tray.scrollTop=0
}
function close(){if(tray.open)tray.close()}
function jump(key){
 const o=repo.get(key);if(!o)return;
 const {type,id}=o;
 const wantsExercise=state.mode==='search'&&rdQuery(o,state.word);
 if(state.mode==='search'){
   state.back={word:state.word,limit:state.limit,type:state.type,y:$('cdHits')?.scrollTop||0};
   if($('cdRecent'))$('cdRecent').textContent=state.word.trim()?'继续检索「'+take(state.word,26)+'」':'篇名、真题、考点、名言、范文和技法'
 }
 close();state.recents=[key,...state.recents.filter(k=>k!==key)].slice(0,10);
 if('bfmzw'.includes(type)){
  bookGo(id);if(wantsExercise){rdShow();return}const node=$(({b:'content',f:'phLesson',m:'mqCard',z:'zwLesson',w:'zwLesson'})[type]);
  if(type==='z'||type==='w')for(const d of node.querySelectorAll?.('details')||[])if(!!d.closest('.pwMini')===(type==='w'))d.open=true;
  if(type==='f')for(const d of node.querySelectorAll?.('.dpStory')||[])d.open=true;
  const anchor=type==='w'?node.querySelector?.('.pwMini')||node:node;
  anchor?.scrollIntoView({block:'start'})
 }else if(type==='p')examOpen(id);
 else if(type==='q'){let r=questionById.get(id);examOpen(r.c,r.i)}
 else if(type==='r'){nav(8);revGo(id)}
 else if(type==='e')wfClick({wfessay:id});
 else if(type==='t')wfClick({wffrom:id});
}


const suggestions=['赤壁赋','2024 新高考Ⅰ卷 第23题','炼字','礼俗社会','电子词典','以小见大','孔乙己','庄子'];
const recentKeys=()=>state.recents.map(k=>repo.get(k)).filter(Boolean);
function index(o){
 if(!o.search){
  o.search=[normal(o.title),normal([types[o.type],o.sub,flat(o.extra)].join('|')),normal(o.text),normal(flat(o.detail))];
  o.detail=null
 }
 return o.search
}
function tokenize(txt){
 return txt.trim().normalize('NFKC').replace(/(20[1-2]\d)年?/g,' $1 ').replace(/((?:新高考|新课标|全国|北京|天津|上海|浙江|江苏|山东|四川)[甲乙丙一二三Ii123]*卷)/g,' $1 ').replace(/第\s*(\d{1,2})\s*题/g,' 第$1题 ').split(/[\s+]+/).map(normal).filter(Boolean)
}
function search(word){
 const terms=tokenize(word);if(!terms.length)return [];
 const list=[];
 for(const o of searchable){
  const fields=index(o);let score=0;
  for(const t of terms){
   const j=fields.findIndex(v=>v.includes(t));
   if(j===-1){score=-1;break}
   score+=j===0?(fields[0]===t?500:fields[0].startsWith(t)?150:110):[0,62,35,9][j]
  }
  if(score<0)continue;
  if(o.type==='p'&&terms.some(t=>/^20\d{2}$|卷|四川/.test(t)))score+=22;
  if(o.type==='q'){const r=questionById.get(o.id);if(terms.some(t=>r.r.some(n=>normal(n)===t)))score+=30}
  if(o.type==='r'&&terms.some(t=>normal(o.title).includes(t)))score+=25;
  list.push({o,score})
 }
 list.sort((x,y)=>y.score-x.score||rankOrder.indexOf(x.o.type)-rankOrder.indexOf(y.o.type)||(x.o.type==='q'?questionById.get(y.o.id).base[0]-questionById.get(x.o.id).base[0]:0));
 return list.map(x=>x.o)
}
function rdQuery(o,word){
 if(o.type!=='b'||!word?.trim())return false;
 const d=rdCards[o.id],terms=rdWords(word);
 return !!terms.length&&terms.every(v=>rdFindTerms[o.id].includes(v))&&(terms.some(w=>rdSearchLabels.some(x=>w.includes(x)||w==='真题对读')||w===rdNormalize(d.label))||terms.some(w=>/^第[0-9]{1,2}题$/.test(w)))
}
function snippet(o,word){
 if(rdQuery(o,word)){
  const d=rdCards[o.id];
  return '<mark>真题对读 · '+esc(d.kind)+'</mark>　'+esc(d.label)+'　'+esc(rdTags(d).join(' / '))
 }
 if(o.type==='q'){
  const x=questionById.get(o.id),terms=tokenize(word);
  const link=examRefs[x.i].find(a=>terms.includes(normal(a.t)));
  if(link)return '<mark>'+esc(link.dir?'卷中涉及 · '+link.kind:'教学迁移')+'</mark>　'+esc(link.t)+' · '+esc(link.point);
  const material=db.mats[x.mid]?.text||'';
  const piece=word.trim().split(/\s+/).find(t=>t.length>1&&material.includes(t)&&!o.text.includes(t));
  if(piece){const from=material.indexOf(piece);return '材料　'+(from>14?'…':'')+esc(material.slice(Math.max(0,from-14),from))+'<mark>'+esc(piece)+'</mark>'+esc(take(material.slice(from+piece.length),50))}
 }
 const plain=o.text.replace(/\s+/g,' ').trim(),parts=word.trim().split(/\s+/).filter(x=>x.length>0&&x.length<80);
 const first=parts.find(t=>plain.includes(t));const ix=first?Math.max(0,plain.indexOf(first)-18):0;
 let txt=(ix?'…':'')+take(plain.slice(ix),90);
 if(!first)return esc(txt);
 return txt.split(first).map(esc).join('<mark>'+esc(first)+'</mark>')
}
function result(o){
 const ref=o.key,isPaper=o.type==='p';
 return '<div class="cdFound"><button data-cd="go" data-it="'+ref+'" class="cdHit"><span class="cdChip">'+types[o.type]+'</span><span><b>'+esc(o.title)+'</b><small>'+esc(o.sub)+'</small><span class="cdSnippet">'+snippet(o,state.word)+'</span></span></button>'+(isPaper?act('go','查看整卷',ref):addBtn(ref))+'</div>'
}
let matches=[],lastQuery=null;
function hits(reset=true){
 if(reset)state.limit=24;
 if(state.word!==lastQuery){matches=search(state.word);lastQuery=state.word}
 const target=$('cdHits');if(!target)return;
 const countBy={};for(const o of matches)countBy[o.type]=(countBy[o.type]||0)+1;
 const all=state.type?matches.filter(o=>o.type===state.type):matches,active=!!state.word.trim();
 const tabs=['',...Object.keys(types)].filter(k=>k===''||countBy[k]||k===state.type).map(k=>act('facet',(types[k]||'全部')+' '+(k?(countBy[k]||0):matches.length),k,'','aria-pressed="'+(k===state.type)+'"')).join('');
 const prompt='<div class="cdTips">可以用空格组合年份、卷名、题号、篇名或关键词。按回车打开第一项。</div><div class="cdPills">'+suggestions.map(s=>act('example',s,s)).join('')+'</div>';
 let list=active?all:recentKeys();
 target.innerHTML=(active?'<div class="cdPills">'+tabs+'</div>':prompt)+
  (!active?head(list.length?'最近打开':'从常用入口开始'):'')+
  (list.length?list.slice(0,state.limit).map(result).join('')+(list.length>state.limit?act('more','继续显示 · 还剩 '+(list.length-state.limit)+' 项','','cdMore'):''):active?'<div class="cdBlank">没有同时符合的内容。请缩短关键词或切换范围。'+act('reset','清空重查')+'</div>':[repo.get('r0'),repo.get('b3'),repo.get('tA14')].map(result).join(''));
 if(reset)target.scrollTop=0
}
function searchPane(reset=false){
 if(reset){state.word='';state.type='';state.back=null;if($('cdRecent'))$('cdRecent').textContent='篇名、真题、考点、名言、范文和技法'}
 state.mode='search';
 mount('全库搜索','<div class="cdInput"><input id="cdQuery" type="search" maxlength="120" autocomplete="off" placeholder="例如 赤壁赋、2024 新高考Ⅰ卷、因果论证" aria-label="搜索全部目录" value="'+esc(state.word)+'">'+act('reset','清空')+'</div><div class="cdScroll" id="cdHits"></div>'+live,act('folder','去备课夹','','cdPrimary'),'cdSearch');
 const back=!reset&&state.back?.word===state.word&&state.back?.type===state.type?state.back:null;
 if(back)state.limit=back.limit;
 hits(!back);if(back)$('cdHits').scrollTop=back.y;
 const q=$('cdQuery');q.focus();q.select();
 q.addEventListener('input',e=>{state.word=e.target.value;state.type='';if(!e.isComposing)hits()});
 q.addEventListener('keydown',e=>{if(e.isComposing)return;if(e.key==='Enter'){const x=$('cdHits').querySelector('.cdHit');if(x){e.preventDefault();x.click()}}if(e.key==='ArrowDown'){e.preventDefault();$('cdHits').querySelector('.cdHit')?.focus()}})
}
function searchAction(op,k){
 if(op==='search')searchPane();
 else if(op==='close')close();
 else if(op==='reset')searchPane(true);
 else if(op==='facet'){state.type=k;hits()}
 else if(op==='more'){state.limit+=36;hits(false)}
 else if(op==='example'){state.word=k;state.type='';searchPane()}
 else if(op==='go')jump(k);
 else return false;
 return true
}
document.addEventListener('keydown',ev=>{
 if(ev.isComposing||ev.defaultPrevented||ev.repeat)return;
 if((ev.metaKey||ev.ctrlKey)&&ev.key.toLowerCase()==='k'&&!ev.altKey&&!$('stage').open){
  ev.preventDefault();searchPane()
 }
});


const issues=['未归类','审题偏差','依据不足','概念混淆','推理跳步','要点遗漏','表述不清','知识缺漏','时间分配'];
const repeatState={tab:'due',board:'',reason:'',text:'',scope:'',link:'',page:0};
let lastReview=null;
const pendingCount=()=>Object.values(file.review).filter(r=>!r.done).length;
const tagTitle=k=>file.review[k]?(file.review[k].done?'已巩固':'待复练 ✓'):'＋ 待复练';
const retryBtn=r=>act('tag',tagTitle(keyQ(r)),keyQ(r),'cdTag screen','title="把这道题记入复练本"');
function freshRecord(){return {done:false,issue:0,seen:[]}}
function readReview(data){
 if(data===undefined)return {};
 check(data&&typeof data==='object'&&!Array.isArray(data));
 const copy={};
 for(const [k,r] of Object.entries(data)){
  check(valid(k)&&k[0]==='q'&&r&&typeof r.done==='boolean'&&Number.isInteger(r.issue)&&r.issue>=0&&r.issue<issues.length&&Array.isArray(r.seen)&&r.seen.length<=60&&r.seen.every(id=>valid(id)&&id[0]==='q'));
  copy[k]={done:r.done,issue:r.issue,seen:[...new Set(r.seen)]}
 }
 return copy
}
function refreshReview(){
 const count=$('cdPending');if(count)count.textContent=String(pendingCount());
 for(const bt of document.querySelectorAll('[data-cd="tag"]'))bt.textContent=tagTitle(bt.dataset.it)
}
function matchVariants(r,scope='',used=new Set()){
 const k=keyQ(r),[board,area,topic]=kindOf(r),past=file.review[k]?.seen||[];
 const ok=x=>x!==r&&!used.has(keyQ(x))&&(scope==='sc'?db.route.includes(x.c):scope==='new'?x.base[0]>=2023:true);
 let candidates=lectures[revByTopic.get(topic).n].other;
 const rep=revByTopic.get(topic).r;
 candidates=[rep,...candidates].filter(ok);
 let same=true;
 if(!candidates.length){
  const peers=db.rows.filter(x=>{const a=kindOf(x);return ok(x)&&a[0]===board&&a[1]===area&&x.mode===r.mode});
  candidates=peers;same=false
 }
 const penalty=x=>(x.risk?900:0)+(past.includes(keyQ(x))?180:0)+(x.mid&&x.mid===r.mid?150:0)+(file.review[keyQ(x)]?120:0)+(x.c===r.c?50:0)+(x.mode!==r.mode?30:0)+(x.n==='江苏附加题'?35:0)+(x.e?0:4)-x.base[0];
 const selected=candidates.slice().sort((x,y)=>penalty(x)-penalty(y)||x.i-y.i)[0];
 return selected?{r:selected,same,repeat:past.includes(keyQ(selected))}:null
}
const rvList=()=>{
 const s=repeatState,ts=tokenize(s.text);
 return Object.keys(file.review).reverse().filter(k=>{
  const v=file.review[k],r=questionById.get(k.slice(1));
  return (s.tab==='all'||v.done===(s.tab==='done'))&&(!s.board||+s.board===kindOf(r)[0])&&(!s.reason||+s.reason===v.issue)&&ts.every(t=>index(repo.get(k)).some(x=>x.includes(t)))
 }).sort((a,b)=>(a===s.link?-1:0)-(b===s.link?-1:0))
};
function tag(r){
 const k=keyQ(r);
 if(file.review[k]){
  Object.assign(repeatState,{board:'',text:'',reason:'',link:k,tab:file.review[k].done?'done':'due',page:0});
  reviewPane();return
 }
 file.review[k]=freshRecord();saveDesk();refreshReview();
 showNotice('已记入复练本　·　'+kTopic(r)+(problem?'　仅当前页面保留':''))
}
function prepareRetry(keys,batch=false){
 const used=new Set(keys);
 const l=emptyLesson(sized((batch?'复练精选':kTopic(questionById.get(keys[0].slice(1))))+' · 对照训练'));
 l.goal='先找导致失分的具体一步，换一题检验同一方法能否独立使用。';
 let n=0;
 const fresh=[];
 for(const k of keys){
  const r=questionById.get(k.slice(1)),g=revByTopic.get(kTopic(r)),hit=matchVariants(r,repeatState.scope,used),info=file.review[k];
  const why=issues[info.issue];
  const base='原题　'+label(r)+'　·　'+kTopic(r)+'　·　'+why;
  if(!batch||!hit){
   l.items.push(k);l.notes[k]=sized((hit?'回看原题':'本次范围没有可替换的题目，遮住原作答后重做。')+'　'+base+'\n'+g.method,600)
  }
  if(hit){
   const id=keyQ(hit.r);used.add(id);l.items.push(id);
   l.notes[id]=sized(base+'\n'+(hit.same?'同考点再练':'同专题迁移，侧重点不同')+'　'+kTopic(hit.r)+'。'+(hit.repeat?'本题以前已编入再练。':'')+'\n'+revByTopic.get(kTopic(hit.r)).method,600);
   fresh.push([info,id]);n++
  }
 }
 l.memo=(batch?'按当前筛选，每个考点最多选一题，最多六题。':'先看原题，再按相同标准检查新题。')+'讲评后请在复练本里手动更新状态。';
 if(addNew(l)){
  for(const [info,id] of fresh)info.seen=[id,...info.seen.filter(k=>k!==id)].slice(0,60);
  saveDesk();folderPane();showNotice('已组课　·　匹配 '+n+' 道替换题'+(keys.length>n?'，未匹配处保留原题':''))
 }
}
function retryLine(k){
 const r=questionById.get(k.slice(1)),g=revByTopic.get(kTopic(r)),v=file.review[k],x=matchVariants(r,repeatState.scope);
 const options=issues.map((s,i)=>'<option value="'+i+'" '+(v.issue===i?'selected':'')+'>'+s+'</option>').join('');
 return '<article class="cdTryItem"><div class="cdLine"><div><span class="cdChip">'+esc(kLabel(r))+'</span>　<b>'+esc(g.title)+'</b></div><small>'+esc(stItem(r))+' · '+(v.done?'已巩固':'待复练')+'</small></div>'+
 '<button class="cdName" data-cd="go" data-it="'+k+'">'+esc(label(r))+' ↗</button>'+
 '<p class="cdTips">'+esc(take(examTopic(r),84))+'</p><p class="cdDiagnosis"><b>易错提醒　</b>'+esc(g.loss)+'</p>'+
 '<div class="cdFit">'+(x?(x.same?'同考点':'同专题迁移')+(x.repeat?' · 已组过':'')+'　'+act('go',label(x.r)+'　'+kTopic(x.r),keyQ(x.r),'cdTextButton'):'当前范围未匹配，建议重做原题或放宽找题范围。')+'</div>'+
 '<div class="cdMini"><label>错因 <select data-issue="'+k+'" aria-label="记录本题错因">'+options+'</select></label>'+act('retry',x?'原题＋再练组课':'重做组课',k,'cdPrimary')+act('go','看解题方法','r'+g.n)+act('toggleDone',v.done?'退回待练':'标为已巩固',k)+act('dropRetry','移除',k,'cdDrop')+'</div></article>'
}
function retrySummary(keys){
 const counts=new Map();for(const k of keys){const t=kTopic(questionById.get(k.slice(1)));counts.set(t,(counts.get(t)||0)+1)}
 return Array.from(counts).sort((a,b)=>b[1]-a[1])
}
function bestKeys(){
 const list=rvList();
 return retrySummary(list).slice(0,6).map(([name])=>list.find(k=>kTopic(questionById.get(k.slice(1)))===name))
}
function showRetry(){
 const s=repeatState,keys=rvList(),n=keys.length,tally=retrySummary(keys),end=Math.max(0,Math.ceil(n/10)-1);
 s.page=Math.min(end,Math.max(0,s.page));
 const dest=$('cdReviewArea');
 const bits='<div class="cdLine"><b>'+n+' 道 · '+tally.length+' 个考点</b><div class="cdMini">'+(lastReview?act('recover','撤销移除'):'')+(n?act('batchRetry','按考点组练习 · '+Math.min(tally.length,6)+' 题','','cdPrimary'):'')+'</div></div>';
 const detail=n?'<div class="cdPills">'+tally.slice(0,6).map(([title,m])=>act('topic',title+' '+m,title)).join('')+'</div>'+keys.slice(10*s.page,10*s.page+10).map(retryLine).join(''):'<div class="cdBlank"><h3>这里暂时没有题目</h3><p>在试题原文下方点“＋ 待复练”，或批量加入“我的选题”。这里按考点归拢，练过后可手动标记巩固。</p>'+act('clearRetryFilter','查看全部记录')+'</div>';
 const pager=end?'<div class="cdMini">'+act('rvPrev','上一页','','',s.page===0?'disabled':'')+(s.page+1)+' / '+(end+1)+act('rvNext','下一页','','',s.page===end?'disabled':'')+'</div>':'';
 dest.innerHTML=bits+detail+pager;
 for(const el of document.querySelectorAll('#cdBox [data-issue]'))el.addEventListener('change',e=>{
  file.review[el.dataset.issue].issue=+e.target.value;saveDesk();if(s.reason)showRetry()
 })
}
function reviewPane(keep=false){
 const top=keep?$('cdReview')?.scrollTop||0:0;state.mode='review';
 const s=repeatState,total=Object.keys(file.review).length,m=pendingCount();
 const tabs=[['due','待复练 '+m],['done','已巩固 '+(total-m)],['all','全部 '+total]].map(([id,title])=>act('rvTab',title,id,'','aria-pressed="'+(s.tab===id)+'"')).join('');
 const content='<div class="cdScroll" id="cdReview"><div class="cdLine"><div class="cdPills">'+tabs+'</div>'+(picked.size?act('loadRetry','从我的选题加入 '+picked.size):'')+'</div><div class="cdFilters">'+
 '<input id="cdReviewSearch" maxlength="90" type="search" value="'+esc(s.text)+'" aria-label="搜索复练记录" placeholder="搜年份、考点、题文">'+choice('cdReviewBoard','全部板块',s.board,kShort.map((t,i)=>[i,t]))+choice('cdReviewReason','全部错因',s.reason,issues.map((t,i)=>[i,t]))+act('clearRetryFilter','清空筛选')+
 '</div><div class="cdReviewScope"><label>再练选题范围 '+choice('cdReviewScope','全部试卷',s.scope,[['new','近四年 · 2023—2026'],['sc','四川所用卷型']])+'</label><p class="cdTips">优先换卷、换材料。无同考点时标明同专题迁移。批量按当前记录数排序，每个考点取一道，最多六道。</p></div>'+
 '<div id="cdReviewArea"></div><p class="cdTips">记录仅用于本人备课，状态由教师判断。下载备课夹备份时一并保存。</p><p id="cdStatus" class="'+(problem?'cdWarning':'cdTips')+'">'+esc(status())+'</p></div>';
 mount('复练本',content+live,act('folder','去备课夹'),'cdReviewDialog');showRetry();
 for(const [id,prop] of [['Search','text'],['Reason','reason'],['Scope','scope'],['Board','board']])$('cdReview'+id).addEventListener(id==='Search'?'input':'change',e=>{
  s[prop]=e.target.value;s.page=0;s.link='';if(!e.isComposing)showRetry()
 });
 $('cdReview').scrollTop=top
}
function reviewClick(op,k){
 const s=repeatState;const clear=()=>Object.assign(s,{board:'',reason:'',page:0,text:'',link:''});
 if(op==='tag')tag(questionById.get(k.slice(1)));
 else if(op==='review'){clear();s.tab='due';reviewPane()}
 else if(op==='rvTab'){s.tab=k;s.link='';s.page=0;reviewPane()}
 else if(op==='topic'){s.text=k;s.link='';s.page=0;reviewPane()}
 else if(op==='rvPrev'||op==='rvNext'){s.page+=op==='rvPrev'?-1:1;reviewPane()}
 else if(op==='clearRetryFilter'){clear();s.tab='all';reviewPane()}
 else if(op==='retry')prepareRetry([k]);
 else if(op==='batchRetry'){const keys=bestKeys();if(keys.length)prepareRetry(keys,true)}
 else if(op==='loadRetry'){
  const n=Object.keys(file.review).length;
  for(const id of picked)if(valid('q'+id)&&!file.review['q'+id])file.review['q'+id]=freshRecord();
  clear();s.tab='due';saveDesk();refreshReview();reviewPane();showNotice('新增 '+(Object.keys(file.review).length-n)+' 道，已有记录保留。')
 }
 else if(op==='toggleDone'||op==='dropRetry'||op==='recover'){
  if(op==='toggleDone')file.review[k].done=!file.review[k].done;
  if(op==='dropRetry'){lastReview=[k,file.review[k]];delete file.review[k]}
  if(op==='recover'&&lastReview){file.review[lastReview[0]]??=lastReview[1];lastReview=null}
  saveDesk();refreshReview();reviewPane(true)
 }else return false;
 return true
}


const storeId='cn-gaokao-1726-desk-1',formatId='高中语文备课夹-v1';
const sized=(s,n=60)=>String(s??'').slice(0,n);
const emptyLesson=(title='未命名课时')=>({title,items:[],goal:'',memo:'',notes:{}});
const fresh=()=>({format:formatId,at:0,lessons:[emptyLesson()],review:{}});
const valid=k=>typeof k==='string'&&repo.has(k)&&repo.get(k).type!=='p';
const check=(ok,msg='格式无法识别，请使用本检索库导出的备课夹文件。')=>{if(!ok)throw new Error(msg)};
function decode(raw){
 const d=JSON.parse(raw);
 check(d&&d.format===formatId&&Array.isArray(d.lessons)&&d.lessons.length>0&&d.lessons.length<=300);
 check(Number.isInteger(d.at)&&d.at>=0&&d.at<d.lessons.length);
 const lessons=d.lessons.map(x=>{
  check(x&&['title','goal','memo'].every(z=>typeof x[z]==='string')&&x.title.length<=60&&x.goal.length<=360&&x.memo.length<=2800);
  check(Array.isArray(x.items)&&x.items.length<=repo.size&&x.items.every(valid)&&new Set(x.items).size===x.items.length,'存在未知或重复的备课条目，请核对文件版本。');
  const l=emptyLesson(x.title);l.goal=x.goal;l.memo=x.memo;l.items=x.items.slice();
  for(const key of l.items)if(x.notes&&Object.hasOwn(x.notes,key)){const n=x.notes[key];check(typeof n==='string'&&n.length<=600);l.notes[key]=n}
  return l
 });
 return {format:formatId,at:d.at,lessons,review:readReview(d.review)}
}
let file=fresh(),stored=null,problem='',undo=null;
const now=()=>file.lessons[file.at];
try{stored=localStorage.getItem(storeId);if(stored!==null)file=decode(stored)}
catch(e){problem=stored!==null?'原备课夹格式异常，已停止覆盖。':'浏览器未开放本地保存。'}
function status(){
 return problem?problem+' 本次更改仅在当前页面保留，请下载备份。':'备课夹和复练本保存在本浏览器。换设备、移动文件或清理浏览器前请下载备份。'
}
function repaint(){
 const n=$('cdNum'),c=$('cdCurrent');if(n)n.textContent=String(now().items.length);
 if(c)c.textContent=(problem?'临时保存 · ':'')+take(now().title.trim()||'未命名课时',14);
 if($('cdStatus')){$('cdStatus').textContent=status();$('cdStatus').className=problem?'cdWarning':'cdTips'}
}
function saveDesk(){
 if(!problem)try{
  if(localStorage.getItem(storeId)!==stored){problem='另一窗口已更新备课夹，为防止覆盖，自动保存已暂停。'}
  else{const value=JSON.stringify(file);localStorage.setItem(storeId,value);stored=value}
 }catch{problem='当前浏览器无法保存。'}
 repaint()
}
const addLabel=(key,on,compact)=>{let tag=({z:'课文素材',w:'哲思素材'})[key[0]]||'';return on?tag+'已入夹 ✓':compact?'＋ '+tag+'入夹':'＋ 加入备课夹'};
const addBtn=(key,compact=false)=>{
 const on=now().items.includes(key);
 return act('add',addLabel(key,on,compact),key,'cdAdd screen'+(compact?'':' cdFull'),'aria-label="'+esc((on?'已在本课，打开备课夹 ':'加入本课 ')+repo.get(key).title)+'"'+(on?' data-on="1"':''))
};
function syncButtons(){
 for(const bt of document.querySelectorAll('[data-cd="add"]')){
  const o=repo.get(bt.dataset.it);if(!o)continue;const on=now().items.includes(o.key);
  bt.textContent=addLabel(o.key,on,!bt.classList.contains('cdFull'));bt.dataset.on=on?'1':'0';
  bt.setAttribute('aria-label',(on?'已在本课，打开备课夹 ':'加入本课 ')+o.title)
 }
}
function appendKeys(keys){
 const l=now(),prev=l.items.length;for(const k of keys)if(valid(k)&&!l.items.includes(k))l.items.push(k);
 saveDesk();syncButtons();return l.items.length-prev
}
function addNew(lesson){
 if(file.lessons.length>=300){showNotice('已达 300 个课时，请备份后整理。');return false}
 if(file.lessons.length===1&&!now().items.length&&!now().goal&&!now().memo&&now().title==='未命名课时')file.lessons[0]=lesson;
 else{file.lessons.push(lesson);file.at=file.lessons.length-1}
 undo=null;saveDesk();syncButtons();return true
}
function showNotice(text){
 let el=tray.open&&$('cdLive');
 if(!el){toast(text);return}
 el.textContent=text;el.classList.add('cdActive');
 if(typeof setTimeout==='function'){clearTimeout(timer);timer=setTimeout(()=>{el.textContent='';el.classList.remove('cdActive')},3600)}
}
function dl(text,name,type){
 const url=URL.createObjectURL(new Blob([text],{type})),link=document.createElement('a');
 link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),12000)
}
const stamp=()=>new Date().toLocaleDateString('sv-SE').replaceAll('/','-');
const lessonSignature=l=>JSON.stringify([l.title.replace(/（导入(?:\d+)?）$/,''),l.goal,l.memo,l.items,l.items.map(k=>l.notes[k]||'')]);
function validateList(a,checkKey){
 if(a===undefined)return [];
 check(Array.isArray(a)&&a.length<=repo.size&&a.every(k=>typeof k==='string'&&checkKey(k)),'备份内含有无法识别的选题。');
 return [...new Set(a)]
}
function pack(){
 return {...file,selected:[...picked].filter(k=>questionById.has(k)),practices:[...wfPool].filter(k=>Object.hasOwn(wfBy,k))}
}
const backup=()=>dl(JSON.stringify(pack(),null,2),'高中语文备课夹-'+stamp()+'.json','application/json;charset=utf-8');
async function restore(f){
 if(!f)return;
 try{
  check(f.size>0&&f.size<=30*1024*1024,'请选择 30 MB 以内的备课夹 JSON 文件。');
  const raw=await f.text(),source=JSON.parse(raw),d=decode(raw);
  const qs=validateList(source.selected,k=>questionById.has(k)),ws=validateList(source.practices,k=>Object.hasOwn(wfBy,k));
  const blank=file.lessons.length===1&&lessonSignature(now())===lessonSignature(emptyLesson());
  const sig=new Map(),titles=new Set(file.lessons.map(l=>l.title)),news=[];
  if(!blank)for(const l of file.lessons){
   const key=lessonSignature(l);sig.set(key,(sig.get(key)||0)+1)
  }
  for(const l of d.lessons){
   const code=lessonSignature(l);
   if(sig.get(code)){sig.set(code,sig.get(code)-1);continue}
   if(!blank&&titles.has(l.title)&&l.title.length<=51){
    const base=l.title;let n=1;
    do{l.title=base+'（导入'+(n===1?'':n)+'）';n++}while(titles.has(l.title))
   }
   titles.add(l.title);news.push(l)
  }
  check(news.length+file.lessons.length-(blank?1:0)<=300,'合并后将超过 300 个课时。');
  let marks=0;
  for(const [k,item] of Object.entries(d.review))if(!file.review[k]){file.review[k]=item;marks++}
  if(news.length){
   if(blank)file.lessons.length=0;
   file.lessons.push(...news);
   file.at=Math.max(0,file.lessons.indexOf(news.includes(d.lessons[d.at])?d.lessons[d.at]:news.at(-1)));
   undo=null
  }
  const before=picked.size+wfPool.size;
  qs.forEach(k=>picked.add(k));ws.forEach(k=>wfPool.add(k));
  const selections=picked.size+wfPool.size-before;
  if(selections){save();wfSavePool();render()}
  if(marks||news.length){saveDesk();refreshReview();syncButtons()}
  folderPane();
  showNotice(news.length||marks||selections?'合并 '+news.length+' 个课时、'+marks+' 道复练题、'+selections+' 项选题和训练。保留原记录。':'已有相同内容，没有重复导入。')
 }catch(e){showNotice(e instanceof SyntaxError?'文件不能解析，未修改现有课时。':e.message)}
}
function draftFile(code){
 const found=(code?[code]:[...wfDraft.keys()]).filter(k=>wfBy[k]&&wfDraft.get(k)?.trim());
 if(!found.length){toast('试写区还是空的。');return}
 const text=found.map(k=>{
  const o=wfBy[k];
  return [wfCats[o.c]+' · '+o.title,wfSource(o)+'　'+wfNum(o),'仿写任务',o.ask,'我的试写',wfDraft.get(k),'写后自检',...o.look.map(s=>'□　'+s)].join('\n\n')
 }).join('\n\n──────────────────────\n\n');
 dl('\ufeff'+text,'语文试写-'+(code||'本次全部')+'-'+stamp()+'.txt','text/plain;charset=utf-8')
}

const live='<div class="cdLive" id="cdLive" role="status" aria-live="polite"></div>';


function choose(rows,n=2){
 const selected=[],seen=new Set(),papers=new Set(),topics=new Set();
 while(rows.length&&selected.length<n){
  const score=r=>(r.risk?500:0)+(r.n==='江苏附加题'?80:0)+(r.g==='写作'?40:0)+(r.mid&&seen.has(r.mid)?30:0)+(topics.has(kTopic(r))?18:0)+(papers.has(r.c)?14:0)+(r.e?0:5)+(r.n!=='常规'?4:0)+(2026-r.base[0]);
  const next=rows.slice().sort((a,b)=>score(a)-score(b)||a.i-b.i)[0];
  selected.push(next);if(next.mid)seen.add(next.mid);papers.add(next.c);topics.add(kTopic(next));rows=rows.filter(x=>x!==next)
 }
 return selected
}
function preset(key,mode=''){
 const {type,id,title}=repo.get(key);
 if(type==='q')return preset('r'+revByTopic.get(kTopic(questionById.get(id))).n,key);
 if(type==='b'){
  const s=SL[id],ph=phCards[id],l=emptyLesson(sized(title+(mode==='pair'?' · 哲思对读':' · 课文与真题')));
  if(mode==='pair'){
   l.items=[key,'f'+id,'b'+db.deep[id].partner,'m'+id];l.goal=db.deep[id].pairQ;l.memo='先以两篇课文各一处细节支持判断，再读名家引语，检查原来的判断是否需要限定。';
   return l
  }
  l.goal=s.q;
  const direct=db.rows.filter(r=>r.r.includes(title)),transfer=db.rows.filter(r=>!r.r.includes(title)&&r.b.includes(title));
  const a=choose(direct.filter(r=>r.rel==='直接设问'),1)[0]||choose(direct,1)[0];
  const match=a?[a,...choose(transfer.length?transfer:direct.filter(x=>x!==a),1)]:choose(transfer,2);
  l.items=[key,...match.map(keyQ),'m'+id];
  l.memo='先让学生在课文中圈出证据，再独立完成真题，最后选用一句引语回应开场问题。'+(!a?'本课尚无直接关联试题，所列真题用于能力迁移。':'');
  for(const r of match)l.notes[keyQ(r)]=(r.r.includes(title)?'卷中涉及 · '+r.rel:'教学迁移 · 同能力训练')+'　'+(db.pTeach[r.id]||examRefs[r.i].find(x=>x.t===title)?.explain||('教材对练　'+r.u));
  return l
 }
 if(type==='r'){
  const g=lectures[id],r=mode.startsWith('q')?questionById.get(mode.slice(1)):g.r;
  const other=db.rows.filter(x=>x!==r&&kTopic(x)===g.title);
  const pick=r!==g.r?g.r:choose(other,1)[0];
  const l=emptyLesson(sized(g.title+' · 例题与迁移'));
  l.items=r!==g.r?[keyQ(g.r),key,keyQ(r)]:[keyQ(r),key,...(pick?[keyQ(pick)]:[])];
  l.goal=g.ask;l.memo='先独立作答并标明依据，讲评后用同一方法检查答案。'+(pick?'再做同考点变式，比较两道题的设问限制。':'本库仅此一题，第二轮回到原题修改。');
  l.notes[keyQ(g.r)]='首次作答，记录依据与犹豫点。';if(pick){const use=r!==g.r?r:pick;l.notes[keyQ(use)]='二次迁移。'+(db.pTeach[use.id]||('教材对练　'+use.u))}
  return l
 }
 if(type==='e'||type==='t'){
  const a=dsMap[id],o=wfBy[id],l=emptyLesson(sized(wfCats[o.c]+' · '+o.title));
  l.items=['e'+id,'t'+id];l.goal=o.ask;
  l.notes['e'+id]='先读题面和范文，重点标注'+wfNum(o)+'的关键词。';l.notes['t'+id]='先独立仿写，再按自检标准修改，对照示例说明自己保留或调整的理由。';
  return l
 }
 if(type==='z'||type==='w'||type==='f'||type==='m'){
  const u=zu[id],l=emptyLesson(sized(u.book+' · 读写迁移'));
  l.items=['b'+id,'m'+id,'z'+id,'w'+id];l.goal=pw[id].ask;l.memo='两则材料对照使用。先说出题目限制，再讨论课文细节与哲学故事分别支持哪一层判断。';
  return l
 }
}
function planBtn(key,label='按此组课',mode=''){
 return act('plan',label,key,'cdPlan screen','data-purpose="'+mode+'"')
}
function startPlan(key,mode){
 if(!repo.has(key))return;
 const lesson=preset(key,mode);
 if(lesson){
  lesson.goal=sized(lesson.goal,360);for(const k in lesson.notes)lesson.notes[k]=sized(lesson.notes[k],600);
  if(addNew(lesson)){folderPane();showNotice('已另组一课，条目和顺序可以调整。')}
 }
}
function loadSelected(which){
 const arr=which==='qs'?[...picked].map(id=>'q'+id):[...wfPool].map(id=>'t'+id);
 const n=appendKeys(arr);folderPane(true);showNotice(n?'已加入 '+n+' 项。':'没有可加入的新条目。')
}
const materialSet=r=>db.rows.filter(q=>r.mid&&q.mid===r.mid);
function selectionInfo(keys){
 const rows=keys.filter(k=>k[0]==='q').map(k=>questionById.get(k.slice(1)));
 const ids=rows.map(r=>r.mid).filter(Boolean),n=new Set(ids).size,v=stScore(rows);
 return keys.length+' 项'+(rows.length?'　·　真题 '+rows.length+' 道'+(n?'　·　'+n+' 组材料':'')+'　·　卷面 '+stPoints(v)+(v.value||v.plus?' 分':'')+(v.left||v.plus?'（选做或合计分未拆）':''):'')
}


function lessonEntry(k,j){
 const o=repo.get(k),q=o.type==='q'?questionById.get(o.id):null,keys=now().items;
 const move=(dir,t,off)=>act(dir,t,k,'cdIcon','aria-label="'+(dir==='up'?'上移':'下移')+'第 '+(j+1)+' 项"'+(off?' disabled':''));
 return '<li class="cdRow" id="cdRow'+j+'"><div class="cdSeq">'+String(j+1).padStart(2,'0')+'</div><div class="cdBody"><span class="cdType">'+types[o.type]+'</span><button class="cdName" data-cd="go" data-it="'+k+'">'+esc(o.title)+'</button><small>'+esc(o.sub)+'</small>'+
 (q?.risk?'<p class="cdWarning">请核对底本中的'+esc(q.risk)+'格式。</p>':'')+
 '<div class="cdMini">'+(q?compareBtn(q):'')+act('note','讲课备注'+(now().notes[k]?' •':''),k)+(q&&q.mid&&materialSet(q).some(r=>!keys.includes(keyQ(r)))?act('group','补齐同材料题',k):'')+(q&&revByTopic.has(kTopic(q))?act('pair','同考点再练',k):'')+(o.type==='e'&&!keys.includes('t'+o.id)?act('attach','配套仿写',k):'')+'</div>'+
 '<textarea data-note="'+k+'" maxlength="600" aria-label="第 '+(j+1)+' 项的教师备注" rows="2" placeholder="仅教师讲义显示，例如提醒自己先追问哪一个关键词。" '+(now().notes[k]?'':'hidden')+'>'+esc(now().notes[k]||'')+'</textarea></div>'+
 '<div class="cdEdit">'+move('up','↑',j===0)+move('down','↓',j===keys.length-1)+act('remove','移除',k,'cdDrop')+'</div></li>'
}
function folderPane(keep=false){
 const old=keep&&$('cdWorkspace')?.scrollTop||0;
 state.mode='folder';
 const l=now(),items=l.items,active=items.length>0;
 const sel='<select id="cdChoose" aria-label="切换课时">'+file.lessons.map((x,i)=>'<option value="'+i+'" '+(i===file.at?'selected':'')+'>'+(i+1)+'　'+esc(x.title||'未命名课时')+'（'+x.items.length+'）</option>').join('')+'</select>';
 const left='<aside id="cdSettings" class="cdSide"><div class="cdLine"><b>我的课时　'+file.lessons.length+'</b>'+act('new','＋ 新建')+'</div>'+sel+
 '<label>课时名称 <small>会出现在学生页</small><input id="cdLessonTitle" maxlength="60" value="'+esc(l.title)+'"></label>'+
 '<label>本课目标 <small>仅教师页</small><textarea id="cdGoal" maxlength="360" rows="3" placeholder="这节课希望学生学会什么？">'+esc(l.goal)+'</textarea></label>'+
 '<details '+(l.memo?'open':'')+'><summary>教师备忘</summary><textarea id="cdMemo" maxlength="2800" rows="4" aria-label="教师备忘" placeholder="教学安排、追问或课后反思">'+esc(l.memo)+'</textarea></details>'+
 '<div class="cdMini">'+act('copyLesson','复制本课')+act('delLesson','删除本课')+'</div>'+
 '<div class="cdBackup"><div class="cdMini">'+act('backup','下载全部备份')+act('import','合并备份')+'</div><input type="file" accept=".json,application/json" id="cdFile" hidden><p class="cdTips">备份含课时、复练、选题和已选仿写。试写正文另行下载。</p><p id="cdStatus" class="'+(problem?'cdWarning':'cdTips')+'">'+esc(status())+'</p></div><div class="cdMobileJump">'+act('goItems','回到本课内容')+'</div></aside>';
 const empty='<div class="cdStart"><h3>从一篇课文或一道题开始</h3><p>搜索后点“加入备课夹”，或到课文、专题复习和范文页面直接组课。可将真题、思辨问题、范文和仿写排在同一节课里。</p><div class="cdSamples">'+
 [levels.indexOf('赤壁赋')>=0?'b'+levels.indexOf('赤壁赋'):'b0','r0','tA14'].map((k,i)=>'<button data-cd="plan" data-it="'+k+'"><small>'+['课文与真题','专题与再练','范文与仿写'][i]+'</small><b>'+esc(repo.get(k).title)+'</b><span>生成一课 →</span></button>').join('')+'</div></div>';
 const right='<section class="cdList" id="cdPlanItems"><div class="cdMobileJump"><b>'+esc(l.title||'未命名课时')+'</b>'+act('editSettings','切换课时 / 设置')+'</div><div class="cdLine"><b>'+selectionInfo(items)+'</b>'+(undo?act('undo','撤销移除'):'')+'</div><div class="cdMini">'+act('search','＋ 搜索添加','','cdPrimary')+act('course','写作九课')+(picked.size?act('qs','从我的选题加入 '+picked.size):'')+(wfPool.size?act('ts','加入已选仿写 '+wfPool.size):'')+'</div>'+
 (active?'<ol class="cdRows">'+items.map(lessonEntry).join('')+'</ol>':empty)+'</section>';
 const bar=active?'<div class="cdBottom">'+act('board','按顺序投屏','','cdPrimary')+act('preview','学生练习单','s')+act('preview','教师讲义','t')+'<span>预览后可打印或另存离线页</span></div>':'';
 mount('备课夹','<div id="cdWorkspace" class="cdScroll cdGrid">'+left+right+'</div>'+bar+live,act('review','复练本')+act('search','全库搜索'),'cdFolder');
 $('cdWorkspace').scrollTop=old;
 const linkField=(id,prop)=>$(id).addEventListener('input',e=>{
  l[prop]=e.target.value;
  if(prop==='title')$('cdChoose').options[file.at].textContent=(file.at+1)+'　'+(l.title||'未命名课时')+'（'+l.items.length+'）';saveDesk()
 });
 linkField('cdLessonTitle','title');linkField('cdGoal','goal');linkField('cdMemo','memo');
 $('cdChoose').addEventListener('change',e=>{file.at=Number(e.target.value);undo=null;saveDesk();syncButtons();folderPane()});
 $('cdFile').addEventListener('change',e=>restore(e.target.files?.[0]));
 for(const el of document.querySelectorAll('#cdBox textarea[data-note]'))el.addEventListener('input',e=>{l.notes[el.dataset.note]=e.target.value;saveDesk()})
}
function arrange(op,k,bt){
 const l=now(),keys=l.items,index=keys.indexOf(k),r=questionById.get(k?.slice(1));
 if(op==='folder')folderPane();
 else if(op==='editSettings'||op==='goItems')$(op==='editSettings'?'cdSettings':'cdPlanItems').scrollIntoView({block:'start'});
 else if(op==='add'){
  if(keys.includes(k)){folderPane();return true}
  appendKeys([k]);if(tray.open)showNotice('已加入「'+(l.title||'本课')+'」 · '+keys.length+' 项');
  else toast('已加入「'+(l.title||'本课')+'」 · '+keys.length+' 项'+(problem?'　仅当前页面保留':''))
 }
 else if(op==='new'||op==='copyLesson'){
  let rec=op==='new'?emptyLesson('新课时 '+(file.lessons.length+1)):JSON.parse(JSON.stringify(l));
  if(op==='copyLesson')rec.title=sized(rec.title,54)+' · 副本';
  if(addNew(rec)){folderPane();$('cdLessonTitle').focus();$('cdLessonTitle').select()}
 }
 else if(op==='delLesson'){
  if(confirm('删除本课《'+l.title+'》和其中的备注？检索库中的原资料会保留。')){
   undo={lesson:l,i:file.at,only:file.lessons.length===1};file.lessons.splice(file.at,1);if(!file.lessons.length)file.lessons.push(emptyLesson());file.at=Math.min(file.at,file.lessons.length-1);saveDesk();syncButtons();folderPane()
  }
 }
 else if(op==='plan')startPlan(k,bt.dataset.purpose||'');
 else if(op==='backup')backup();
 else if(op==='import')$('cdFile').click();
 else if(op==='qs'||op==='ts')loadSelected(op);
 else if(op==='note'){const el=bt.closest('li').querySelector('textarea');el.hidden=!el.hidden;if(!el.hidden)el.focus()}
 else if(op==='undo'&&undo){
  const u=undo;undo=null;
  if(u.lesson){
   if(u.only&&JSON.stringify(l)===JSON.stringify(emptyLesson()))file.lessons.pop();
   file.lessons.splice(u.i,0,u.lesson);file.at=u.i
  }else if(!keys.includes(u.k)){keys.splice(u.i,0,u.k);if(u.note)l.notes[u.k]=u.note}
  saveDesk();syncButtons();folderPane(true)
 }
 else if(index>=0&&['up','down','remove','pair','group','attach'].includes(op)){
  let next=index;
  if(op==='remove'){undo={i:index,k,note:l.notes[k]};keys.splice(index,1);delete l.notes[k]}
  if(op==='up'||op==='down'){
   next=index+(op==='up'?-1:1);if(next>=0&&next<keys.length)[keys[index],keys[next]]=[keys[next],keys[index]]
  }
  if(op==='pair'){
   const hit=choose(db.rows.filter(x=>kTopic(r)===kTopic(x)&&!keys.includes(keyQ(x))),1)[0];
   if(!hit){showNotice('这个考点没有更多未选真题。');return true}
   keys.splice(index+1,0,keyQ(hit));l.notes[keyQ(hit)]='同考点再练 · '+kTopic(hit)
  }
  if(op==='group'){
   const add=materialSet(r).map(keyQ).filter(x=>!keys.includes(x));keys.splice(index+1,0,...add)
  }
  if(op==='attach'&&!keys.includes('t'+k.slice(1)))keys.splice(index+1,0,'t'+k.slice(1));
  saveDesk();syncButtons();folderPane(true);
  if(op!=='remove')$('cdRow'+next)?.scrollIntoView({block:'nearest'})
 }
 else return false;
 return true
}


let sheetMode='s',printing=false,slide=0,zoom=24;
const parts=(title,body,cls='')=>'<div class="cdPart '+cls+'"><h4>'+esc(title)+'</h4>'+body+'</div>';
const numbered=arr=>'<ol>'+arr.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>';
const blank=(n=4)=>'<div class="cdBlankArea" aria-label="作答空间">'+'<div></div>'.repeat(n)+'</div>';
const citation=q=>'<blockquote>'+esc(q.quote)+'<cite>—— '+esc(mqLabel(q))+'</cite></blockquote>';
const groups=(list,mode)=>list.map(k=>repo.get(k)).filter(Boolean);
function section(o,mode,ctx,ordinal){
 const teacher=mode==='t',board=mode==='board';
 const {type,id,key}=o;
 const l=now(),lines=n=>board||teacher?'':blank(n);
 let title=o.title,sub=o.sub,q='',a='';
 const caution=r=>r.verified?'':notice(r);
 const shared=(id,make)=>{
  if(!board&&ctx.has(id))return '<p class="cdRef">沿用第 '+ctx.get(id)+' 项材料。</p>';
  ctx.set(id,ordinal);return make()
 };
 if(type==='q'){
  const r=questionById.get(id);
  sub=stItem(r)+(r.n!=='常规'?' · '+r.n:'');
  q=(r.mid?shared('m'+r.mid,()=>material(r,true)):'')+(r.g==='写作'&&zq[r.id]?zwQuestion(r.id):stem(r)+caution(r));
  if(r.g==='写作')q+=para(r.n.includes('微写作')?'在下方完成微写作。':'请另用作文纸作答。');
  q+=lines(r.g==='写作'?(r.n.includes('微写作')?7:0):r.g==='名篇默写'||r.mode==='断句'?0:/选项|选择/.test(r.mode)?1:(sm.pts[id]||5)>=5?5:3);
  if(teacher||board){
   const info=kBoard(r)+' · '+kTopic(r);
 
   a=parts(info,solution(r,true).replace(/<div class="source screen">.*?<\/div>/g,'')+teaching(r))
  }
 }else if(type==='b'){
  const c=SL[id],std=S.items[c.cl];
  q=parts('回到课文',para(c.q)+lines(4));
  a=parts(cnLabel(c)+' · 课标第 '+std[0]+' 页',para(std[1])+numbered(c.f.map((f,j)=>f+'　'+c.a[j])))
 }else if(type==='m'){
  const m=mqCards[id];sub=m.rel;
  q=citation(m)+para(mqRead(phCards[id]))+lines(3);a=parts('回扣主旨',para(m.comment))
 }else if(type==='f'){
  const p=phCards[id],d=db.deep[id],mate=levels[d.partner];
  sub=phStoryTitle(p);q=parts('先作判断',para(p.question))+parts(sub,para(d.source)+dpParagraphs(d.story));
  if(p.notice&&p.num!==60)q+=para(p.notice);
  q+=parts('追问与对读',numbered([d.question,(p.renewed?'回读'+phPrintPage(p)+'　':'')+p.ask,'对读《'+dpInner(mate)+'》'+(p.renewed?phPrintPage(phCards[d.partner]):'')+'　'+d.pairQ])+lines(5));
  if(p.extra.length)q+=parts('课堂追问',numbered(p.extra.map(x=>x[0]))+lines(5));
  if(teacher||board)a=parts('思考路径',para(p.why)+para(p.answer)+para(p.reading))+parts('深入分析',dpParagraphs(d.argument))+parts('课文细读',dpParagraphs(d.text))+parts('对读参考',para(d.pairA))+(p.extra.length?parts('追问参考',numbered(p.extra.map(x=>x[1]))):'')+noteTable(d.notes)
 }else if(type==='r'){
  const g=lectures[id];sub=kArea(g.r);
  const idx=l.items.indexOf(keyQ(g.r));
  q=(idx<0?parts('例题 · '+label(g.r),(g.r.mid?shared('m'+g.r.mid,()=>material(g.r,true)):'')+stem(g.r)+caution(g.r)):board?material(g.r,true)+stem(g.r):para('例题见第 '+(idx+1)+' 项。'))+
   parts('课堂追问',para(g.ask)+lines(4));
  a=parts('解题思路',para(g.how))+parts('答题方法',para(g.method))+parts('失分提醒',para(g.loss))+parts('例题分析 · '+label(g.r),para(g.example)+(idx<0?solution(g.r,true).replace(/<div class="source screen">.*?<\/div>/g,''):''))
 }else if(type==='e'){
  const e=dsMap[id];sub=e.label+' · '+dsType(e);
  q=parts('作文题面',dsQuestion(e))+parts('范文精读 · 豆包「工作」模式',e.pars.map((p,j)=>'<p class="cdText"><span>'+String(j+1).padStart(2,'0')+'</span>'+esc(p)+'</p>').join(''))+lines(3);
  if(teacher||board)a=parts('题目解析',para(e.analysis))+parts('全篇总评',para(pnSeq(e)[0]))+pnSeq(e).slice(1).map((p,j)=>parts('第 '+(j+1)+' 段点评',para(p))).join('')
 }else if(type==='t'){
  const t=wfBy[id],e=dsMap[id];sub=wfCats[t.c]+' · '+(e.name||e.title)+' · '+wfNum(t)+' · '+e.label;
  q=parts('读原段',t.paras.map(p=>'<p class="cdText"><span>'+String(p).padStart(2,'0')+'</span>'+esc(e.pars[p-1])+'</p>').join(''))+
   parts('仿写训练',para(t.ask)+lines(e.micro?6:9))+parts('自检',t.look.map(x=>para('□　'+x)).join(''));
  a=parts('技法要领',para(t.point)+numbered(t.steps))+parts('原段例析',para(t.read))+parts('参考示例',para(t.sample))
 }else if(type==='z'||type==='w'){
  const u=zu[id],p=pw[id],m=mqCards[id];title=u.book+(type==='z'?' · 课文素材':' · '+p.method);
  q=shared('w'+u.id,()=>parts('真题',zwQuestion(u.id)));
  if(type==='z'){
   q+=parts('从课文取材',para(u.fact)+citation(m))+para('选取一处细节，结合引语，写一段回应题意的文字。')+lines(6);
   a=parts('立意与示范',para(u.point)+para(u.text))
  }else{
   const ph=phCards[id];
   q+=parts('写作取材 · '+pwTitle(id),para(p.story)+para(pwAttribution(id)));
   if(ph.writingLink)q+=parts('课堂对照 · '+phStoryTitle(ph),l.items.includes('f'+id)&&!board?para('参读本课第 '+(l.items.indexOf('f'+id)+1)+' 项的故事与追问。'):para(pwClassText(ph))+para(db.deep[id].source)+para(db.deep[id].question));
   q+=parts('试改这个判断',para(p.first)+para(p.ask)+lines(6));
   a=parts('辨析与立意',para(p.idea)+para(p.point))+parts('示范与说明',para(p.model)+para(p.note))
  }
 }
 const note=l.notes[key];if(teacher&&note)a=parts('教学备注',para(note),'cdAside')+a;
 const caption='<header><span>'+String(ordinal).padStart(2,'0')+'　'+types[type]+'</span><h2>'+esc(title)+'</h2><small>'+esc(sub)+'</small></header>';
 return '<article class="cdSection">'+caption+q+(teacher?'<div class="cdExplain">'+a+'</div>':board?'<details class="cdExplain"><summary>展开讲评与参考</summary>'+a+'</details>':'')+'</article>'
}
function sheet(mode){
 const l=now(),t=mode==='t',context=new Map();
 return '<main class="cdPaper"><div class="cdFront"><small>高中语文　/　'+(t?'教师讲义':'学生练习单')+'　·　'+l.items.length+' 项</small><h1>'+esc(l.title||'专题训练')+'</h1>'+
 (t?(l.goal?parts('本课目标',para(l.goal)):'')+(l.memo?parts('教师备忘',para(l.memo)):''):'<p>班级 ______________　姓名 ______________　日期 ____________</p>')+'</div>'+
 groups(l.items).map((o,i)=>section(o,mode,context,i+1)).join('')+
 '<footer>十年高考语文 · 个人教学使用　｜　题面按底本整理，疑义以原卷为准。'+(t?'讲解与示例仅供课堂讨论。':'')+'</footer></main>'
}
function preview(mode){
 state.mode='preview';sheetMode=mode;
 mount(mode==='t'?'教师讲义':'学生练习单','<div class="cdScroll cdPreview">'+sheet(mode)+'</div><div class="cdBottom">'+act('preview',mode==='s'?'切换教师版':'切换学生版',mode==='t'?'s':'t')+act('offline','下载离线页')+act('print','打印 / 存为 PDF','','cdPrimary')+'</div>'+live,act('folder','返回备课夹'),'cdPreviewBox')
}
function printSheet(){
 $('cdPrint').innerHTML=sheet(sheetMode);printing=true;
 document.body.classList.add('cdPrinting');
 close();window.print()
}
function after(){
 if(!printing)return false;
 printing=false;document.body.classList.remove('cdPrinting');$('cdPrint').innerHTML='';preview(sheetMode);return true
}
function standalone(mode){
 return '<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(now().title)+' · '+(mode==='s'?'学生练习单':'教师讲义')+'</title><style>body{margin:0;padding:4vw;color:#163743;background:#f1f4ef}*{box-sizing:border-box}.cdPaper{background:white;max-width:900px;margin:auto;padding:5vw}'+"\n.cdPaper{font:16px/1.8 \"PingFang SC\",\"Microsoft YaHei\",sans-serif;overflow-wrap:anywhere;color:#183845}\n.cdPaper h1,.cdPaper h2,.cdPaper h3,.cdPaper h4,.cdPaper p,.cdPaper ol,.cdPaper blockquote,.cdPaper figure{margin:0}\n.cdPaper p,.cdPaper .text,.cdPaper .dsQ p{white-space:pre-wrap;margin:.45em 0;font-size:1em;line-height:1.85;max-height:none;overflow:visible}\n.cdPaper .material,.cdPaper .question,.cdPaper .cdText,.cdPaper .dsQ p{font-family:\"Songti SC\",\"STSong\",\"SimSun\",serif;font-size:1.06em}\n.cdPaper ol{padding-left:1.55em}\n.cdPaper .cdText span{margin-right:.9em;color:#92613e;font:600 .77em Georgia,serif}\n.cdPaper .mk-u,.cdPaper .mk-wave{text-decoration:underline;text-decoration-skip-ink:none;text-underline-offset:4px}\n.cdPaper .mk-wave{text-decoration-style:wavy}\n.cdPaper .mk-dot{text-emphasis:dot;text-emphasis-position:under right;-webkit-text-emphasis:dot;-webkit-text-emphasis-position:under right}\n.cdPaper .figs{display:flex;flex-wrap:wrap;gap:.8em;justify-content:center}\n.cdPaper .figs figure{max-width:100%;break-inside:avoid}\n.cdPaper .figs.choices figure{flex:1 0 44%;min-width:132px}\n.cdPaper img{display:block;max-width:100%;max-height:420px;object-fit:contain;margin:.5em auto}\n.cdPaper .fillpoem{white-space:nowrap;letter-spacing:0}\n.cdPaper h1,.cdPaper h2{font-family:\"Songti SC\",\"SimSun\",serif;font-size:1.57em;line-height:1.48;margin:.13em 0;color:#123e46}\n.cdPaper h2{font-size:1.29em}\n.cdPaper h4{font-size:1em;line-height:1.7;margin-top:.8em;color:#15564d}\n.cdPaper small,.cdPaper footer,.cdPaper .source{display:block;font-size:.84em;color:#425c65}\n.cdPaper header>span{color:#974522;font-weight:600;font-size:.87em}\n.cdPaper .cdSection{border-top:1px solid #c0cec8;margin-top:1.6em;padding-top:1.15em}\n.cdPaper .cdFront{margin-bottom:1.3em}\n.cdPaper .cdExplain{margin-top:1em;padding:.5em 1.1em .9em;border-left:3px solid #4f887c;background:#f2f7f4}\n.cdPaper blockquote{margin:.75em 0;padding:.7em 1em;border-left:3px solid #b56e38}\n.cdPaper cite{display:block;font-size:.87em;font-style:normal;text-align:right}\n.cdPaper .cdAside,.cdPaper .warn{color:#85471c}\n.cdPaper .cdBlankArea>div{border-bottom:1px solid #aebdbb;height:2.1em}\n.cdPaper .cdBlankArea:empty{display:none}\n.cdPaper footer{border-top:1px solid #bac9c4;margin-top:2em;padding-top:1em}\n.cdPaper .response .line{display:flex;justify-content:space-between;gap:.4em;flex-wrap:wrap}\n.cdPaper .passage,.cdPaper .response{padding:.5em 0;border:0;background:transparent}\n.cdPaper .cdRef,.cdPaper .cdAside,.cdPaper .warn{font-size:.9em}\n.cdPaper .dsQ{padding:0;border:none;background:none}\n.cdPaper .cdExplain .response,.cdPaper .cdExplain .answer,.cdPaper .cdExplain .why{font-size:1em;line-height:1.8}\n@media print{\n@page{size:A4;margin:16mm 16mm 17mm}\nbody{padding:0;background:white}\n.cdPaper,#cdPrint .cdPaper{padding:0;margin:0;max-width:none;width:100%;color:#111;font-size:11.5pt}\n.cdPaper h1,.cdPaper h2,.cdPaper h4,.cdPaper .cdExplain,.cdPaper .cdSection header,.cdPaper .cdPart,.cdPaper .response{color:#111;background:white;box-shadow:none}\n.cdPaper .cdFront,.cdPaper .cdSection header,.cdPaper .response .line,.cdPaper h4,.cdPaper .cdPart>b,.cdPaper .whytit{break-after:avoid;break-inside:avoid}\n.cdPaper .cdSection{margin-top:9pt;padding-top:8pt;break-inside:auto}\n.cdPaper .cdExplain{padding:0 0 0 10pt;border-left:1pt solid #888;font-size:10.5pt}\n.cdPaper .cdBlankArea>div{height:9mm;border-color:#aaa;break-inside:avoid}\n.cdPaper .figs img{max-height:100mm}\n.cdPaper p,.cdPaper li,.cdPaper .text{orphans:2;widows:2}\n.cdPaper .screen{display:none!important}\n}\n\n"+'</style></head><body>'+sheet(mode)+'</body></html>'
}
function board(n=0){
 slide=Math.min(Math.max(n,0),now().items.length-1);
 const key=now().items[slide];if(!key)return;
 state.mode='board';
 const tools=act('smaller','缩小')+act('larger','放大')+act('folder','返回备课夹');
 const controls=act('prev','← 上一项','','',slide===0?'disabled':'')+act('reveal','展开讲评','','cdPrimary')+act('next','下一项 →','','',slide===now().items.length-1?'disabled':'');
 mount('课堂投屏　'+(slide+1)+' / '+now().items.length,'<div id="cdBoard" class="cdScroll cdPreview" style="--cdSize:'+zoom+'px"><div class="cdPaper">'+section(repo.get(key),'board',new Map(),slide+1)+'</div></div><div class="cdBottom">'+controls+'<span>方向键翻页 · Esc 退出</span></div>',tools,'cdBoardView')
}
function outAction(op,k,bt){
 if(op==='preview')preview(k);
 else if(op==='print')printSheet();
 else if(op==='offline'){
  const name=(now().title||'语文专题').replace(/[\\/:?"<>*|\x00-\x1f]/g,'-');
  dl(standalone(sheetMode),name+'-'+(sheetMode==='s'?'学生练习单':'教师讲义')+'.html','text/html;charset=utf-8')
 }else if(op==='board')board();
 else if(op==='prev'||op==='next')board(slide+(op==='prev'?-1:1));
 else if(op==='smaller'||op==='larger'){zoom=Math.min(46,Math.max(17,zoom+(op==='larger'?3:-3)));$('cdBoard').style.setProperty('--cdSize',zoom+'px')}
 else if(op==='reveal'){
  const e=$('cdBoard').querySelector('details');if(e){e.open=!e.open;bt.textContent=e.open?'收起讲评':'展开讲评';if(e.open)e.scrollIntoView({block:'start'});else $('cdBoard').scrollTop=0}
 }else return false;
 return true
}
document.addEventListener('keydown',ev=>{
 if(!tray.open||state.mode!=='board'||ev.altKey||ev.metaKey||ev.ctrlKey||ev.defaultPrevented)return;
 if(['ArrowLeft','ArrowRight'].includes(ev.key)){ev.preventDefault();const n=slide+(ev.key==='ArrowLeft'?-1:1);if(n>=0&&n<now().items.length)board(n)}
});


const splitState={key:'',input:'',pos:0,hits:[],answer:false,size:19};
const bundles=new Map();
for(const r of db.rows)if(r.mid){if(!bundles.has(r.mid))bundles.set(r.mid,[]);bundles.get(r.mid).push(r)}
const compareBtn=(r,title='原文对读')=>r.mid?act('read',title,keyQ(r),'cdPair screen'):'';
const currentRow=()=>questionById.get(splitState.key.slice(1));
function quotesFor(r,comment){
 const base=db.mats[r.mid].text;
 const sources=comment?[r.a,r.e,r.tips]:[r.q];
 const pieces=[];
 for(const s of sources)for(const hit of s.matchAll(/“([^”\n]{2,52})”|「([^」\n]{2,52})」/g)){
  const str=(hit[1]||hit[2]).trim();
  if(str.length>=2&&base.includes(str)&&!pieces.includes(str))pieces.push(str)
 }
 return pieces
}
function findLines(s,term){
 let i=0,out=[];
 if(!term.length)return out;
 for(;i<=s.length-term.length;){
  const n=s.indexOf(term,i);if(n<0)break;
  out.push([n,n+term.length]);i=n+term.length
 }
 return out
}
function painted(v,hits,pos){
 if(!hits.length)return formatted(v.text,v.marks);
 const cut=new Set([0,v.text.length]);
 for(const [a,b]of [...v.marks,...hits]){cut.add(a);cut.add(b)}
 const offsets=Array.from(cut).sort((a,b)=>a-b);
 let ix=0,n=0,buf='';
 for(let j=0;j<offsets.length-1;j++){
  const start=offsets[j],end=offsets[j+1];
  while(ix<hits.length&&hits[ix][1]<=start)ix++;
  while(n<v.marks.length&&v.marks[n][1]<=start)n++;
  let txt=esc(v.text.slice(start,end));
  if(n<v.marks.length&&v.marks[n][0]<=start)txt='<span class="mk-'+v.marks[n][2]+'">'+txt+'</span>';
  if(ix<hits.length&&hits[ix][0]<=start)txt='<mark data-hit="'+ix+'"'+(ix===pos?' class="cdSpot"':'')+(start===hits[ix][0]&&ix===pos?' id="cdMatch"':'')+'>'+txt+'</mark>';
  buf+=txt
 }
 return buf
}
function locate(next=0){
 const s=splitState,v=db.mats[currentRow().mid];
 s.hits=findLines(v.text,s.input.trim());
 const len=s.hits.length;
 s.pos=len?(s.pos+next+len)%len:0;
 $('cdWords').innerHTML=painted(v,s.hits,s.pos);
 $('cdFoundN').textContent=!s.input.trim()?'输入原词定位':len?s.pos+1+' / '+len:'无匹配';
 for(const b of document.querySelectorAll('#cdBox [data-cd="hitNext"],#cdBox [data-cd="hitPrev"]'))b.disabled=len<2;
 if(len)$('cdMatch')?.scrollIntoView({block:'center',inline:'nearest'})
}
function quoteList(r,comment){
 const items=quotesFor(r,comment);
 if(!items.length)return '';
 return '<div class="cdGloss"><b>'+(comment?'答案或讲解中的原词':'题面中的原词')+'</b><div class="cdMini">'+items.map(q=>act('locate',take(q,20),q,'','title="'+esc(q)+'"')).join('')+'</div></div>'
}
function teaching(r){
 const g=revByTopic.get(kTopic(r));
 const map=examRefs[r.i];
 const action=db.pTeach[r.id]||'';
 return (action?parts('做题抓手',para(action)):'')+(g?parts('同考点方法 · '+g.title,para(g.method)+para('易错提醒　'+g.loss)):'')+
 (map.length?parts('回到教材',map.map(x=>'<p><b>'+esc(x.t)+'</b>　'+esc(x.dir?'卷中涉及 · '+x.kind:'教学迁移')+'　'+esc(x.point)+(x.explain?'<br>'+esc(x.explain):'')+'</p>').join('')):'')
}
function solutionPane(r){
 return quoteList(r,true)+solution(r,true)+teaching(r)
}
function splitRight(r){
 const s=splitState;
 return '<section id="cdRight" class="cdCol"><div class="cdLine"><b>第 '+esc(r.base[2])+' 题　·　'+esc(stItem(r))+'</b><div class="cdMini">'+addBtn(keyQ(r),true)+retryBtn(r)+'</div></div>'+
 '<div class="cdScroll cdSideRead" id="cdQuestion">'+stem(r)+notice(r)+quoteList(r,false)+'<p class="cdTips">可检索原词，核对上下文。词句相同不代表选项成立。</p>'+
 '<button data-cd="explain" class="cdPrimary" aria-expanded="'+s.answer+'" aria-controls="cdAnswers">'+(s.answer?'收起参考与讲解':'展开参考与讲解')+'</button>'+
 '<div id="cdAnswers" '+(s.answer?'':'hidden')+'>'+(s.answer?solutionPane(r):'')+'</div></div></section>'
}
function splitOpen(k,preserve=false){
 const s=splitState,prev=currentRow(),r=questionById.get(k.slice(1));if(!r?.mid)return;
 const keep=preserve&&state.mode==='read'&&r.mid===prev?.mid;
 const top=keep?$('cdMaterial').scrollTop:0;
 s.key=k;s.input='';s.pos=0;s.answer=false;s.hits=[];state.mode='read';
 const v=db.mats[r.mid],group=bundles.get(r.mid);
 const route='<div class="cdQuestionNav"><span>共用材料</span>'+group.map(x=>act('readNext','第 '+x.base[2]+' 题',keyQ(x),'','aria-pressed="'+(r===x)+'"')).join('')+'</div>';
 const toolbar='<div class="cdLocator"><input type="search" id="cdWord" autocomplete="off" maxlength="160" placeholder="在原文中找词句" aria-label="在阅读材料中查找"><span id="cdFoundN" aria-live="polite">输入原词定位</span>'+act('hitPrev','↑','','','aria-label="上一处" disabled')+act('hitNext','↓','','','aria-label="下一处" disabled')+act('hitClear','清除')+'</div>';
 const left='<section class="cdCol" id="cdLeft">'+toolbar+'<div class="cdScroll cdSideRead" id="cdMaterial"><div class="text" id="cdWords">'+formatted(v.text,v.marks)+'</div>'+pics(r.mid)+'</div></section>';
 mount(examName(r.c)+' · 原文对读',route+'<div class="cdSplit" id="cdSplit" style="--cdReadSize:'+s.size+'px">'+left+splitRight(r)+'</div>'+live,act('reduce','缩小')+act('enlarge','放大')+act('folder','备课夹'),'cdBoardView cdReadView');
 const word=$('cdWord');
 $('cdMaterial').scrollTop=top;
 word.addEventListener('input',e=>{if(e.isComposing)return;s.pos=0;s.input=word.value;locate()});
 word.addEventListener('keydown',e=>{if(e.isComposing||e.key!=='Enter')return;e.preventDefault();locate(e.shiftKey?-1:1)})
}
function readAction(op,k,bt){
 const s=splitState;
 if(op==='read'||op==='readNext')splitOpen(k,op==='readNext');
 else if(op==='locate'||op==='hitClear'){
  s.input=op==='hitClear'?'':k;$('cdWord').value=s.input;s.pos=0;locate()
 }else if(op==='hitPrev'||op==='hitNext')locate(op==='hitPrev'?-1:1);
 else if(op==='enlarge'||op==='reduce'){s.size=Math.min(33,Math.max(16,s.size+(op==='enlarge'?2:-2)));$('cdSplit').style.setProperty('--cdReadSize',s.size+'px')}
 else if(op==='explain'){
  s.answer=!s.answer;bt.textContent=s.answer?'收起参考与讲解':'展开参考与讲解';bt.setAttribute('aria-expanded',String(s.answer));
  const box=$('cdAnswers');box.innerHTML=s.answer?solutionPane(currentRow()):'';box.hidden=!s.answer;if(s.answer)bt.scrollIntoView({block:'start'})
 }else return false;
 return true
}


const workshops=[
 ['A05','A12','辨清关系，再检验材料中的判断'],
 ['A07','A11','从个人经验写到群体与社会'],
 ['A13','A16','开头提出问题，结尾落到行动'],
 ['A14','A15','先让一步，再推进一层'],
 ['A29','A41','检查因果，辨清两个概念'],
 ['A36','A53','从事例中推出判断'],
 ['A10','A25','用动作和时间写出现场感'],
 ['M02','M12','让物象承载人物的情感'],
 ['A46','A47','回应听众，推动行动']
];
const courseName=i=>String(i+1).padStart(2,'0')+'　'+wfCats[i]+' · '+workshops[i][2];
function workshopLesson(i){
 const [a,b]=workshops[i],l=emptyLesson(courseName(i));
 l.items=['t'+a,'t'+b];l.goal=wfBy[a].point+'\n'+wfBy[b].point;
 l.memo='45 分钟安排建议　5 分钟比较题面与原段，10 分钟拆解 A 的写法，12 分钟完成 A，12 分钟独立完成 B，6 分钟互评和修改。需要完整范文时可点训练标题回查。';
 l.notes['t'+a]='A · 课内讲练　'+wfBy[a].steps.join(' → ');
 l.notes['t'+b]='B · 换题迁移　先独立试写，再请同伴指出文章中落实自检要求的原句。';
 return l
}
function useWorkshop(i){
 const l=workshopLesson(i);
 const j=file.lessons.findIndex(x=>x.title===l.title&&x.items.join('|')===l.items.join('|'));
 if(j>=0){file.at=j;undo=null;saveDesk();syncButtons();return true}
 return addNew(l)
}
function programPane(){
 state.mode='course';
 const html='<div id="cdCourse" class="cdScroll"><div class="cdLine cdPrintBook"><b>A4 讲义　·　各 18 页</b><div class="cdMini">'+act('courseFile','下载学生练习单 PDF','student','cdPrimary')+act('courseFile','下载教师讲义 PDF','teacher')+'</div></div><p class="cdTips">每课含 A 课内讲练、B 换题迁移，与纸质讲义同序。学生用页不附参考答案。可直接投屏，或选入备课夹后调整顺序、添加真题。</p>'+
 workshops.map(([a,b,title],i)=>'<article class="cdCourseRow"><header><span>'+String(i+1).padStart(2,'0')+'　'+wfCats[i]+'</span><h3>'+esc(title)+'</h3></header><div class="cdCases">'+[a,b].map((k,j)=>'<button data-cd="go" data-it="t'+k+'"><b>'+(j?'B':'A')+'　'+esc(wfBy[k].title)+'</b><small>'+esc(dsMap[k].label)+'</small></button>').join('')+'</div><div class="cdMini">'+act('courseUse','备这节课',i,'cdPrimary')+act('courseShow','投屏',i)+'</div></article>').join('')+'</div>';
 mount('写作九课',html+live,act('folder','去备课夹')+act('courseAll','加入全部九课','','cdPrimary'),'cdCourseDialog')
}
function courseAction(op,k){
 if(op==='course')programPane();
 else if(op==='courseFile'){
  if(!['student','teacher'].includes(k))return false;
  window.fetchHandout(k);
 }
 else if(op==='courseUse'||op==='courseShow'){
  if(useWorkshop(+k)){if(op==='courseShow')board();else folderPane()}
 }else if(op==='courseAll'){
  if(file.lessons.length>291){showNotice('课时较多，可单独选择需要的课程。');return true}
  for(let i=0;i<workshops.length;i++)useWorkshop(i);
  useWorkshop(0);folderPane();showNotice('已备妥九节课，已有同一课时不会重复添加。')
 }else return false;
 return true
}


repaint();if($('cdPending'))$('cdPending').textContent=String(pendingCount());
function click(v,bt){
 if(!('cd'in v))return false;
 const {cd:op,it:k=''}=v;
 if(op==='draft'){draftFile(k);return true}
 return courseAction(op,k)||readAction(op,k,bt)||searchAction(op,k)||reviewClick(op,k)||arrange(op,k,bt)||outAction(op,k,bt)
}
return {click,after,addBtn,planBtn,retryBtn,compareBtn};


})();
render();

function findExamTarget(target,mode) {
 if(typeof target!=='string'||!['paper','q'].includes(mode))return null;
 if(mode==='q'?!/^[0-9]{2}[0-9A-Z]-[1-9][0-9]?$/.test(target):!/^[0-9]{2}[0-9A-Z]$/.test(target))return null;
 const code=target.slice(0,3);
 const paper=examList.find(p=>p.code===code);
 if(!paper)return null;
 if(mode==='paper')return {code};
 const row=paper.rows.find(r=>r.id===target);
 return row?{code,i:row.i}:null
}
function openExamRoute(target,mode) {
 const entry=findExamTarget(target,mode);
 if(!entry)return false;
 examOpen(entry.code,entry.i);
 return true
}
// Only handle a validated catalogue filter or a stable 1-based lesson number.
function openPhilosophyRoute(route) {
  if(route==='read'){rdOpen(0);return}
  const cardID=typeof route==='string'&&/^read[1-9][0-9]{0,2}$/.test(route)?Number(route.slice(4)):0;
  if(cardID&&cardID<=rdCards.length){rdOpen(cardID);return}
  if(route==='pairs'&&duoList.length){duoOpen(0);return}
  const duoID=typeof route==='string'&&/^pair[1-9][0-9]?$/.test(route)?Number(route.slice(4)):0;
  if(duoID&&duoByID.has(duoID)){duoOpen(duoID);return}
  const n=Number(route);
  if(route!=='new'&&!(Number.isInteger(n)&&String(n)===route&&n>=1&&n<=phCards.length))return;
  rdMode=false;phMode=true;mqMode=false;duoMode=false;duoFocus=0;duoReturn=null;duoTopic='';phBack=0;
  if(route==='new'){
    needle='新编详讲';
    taskFilter=dimFilter=kindFilter=shelf='';
    render();
    document.querySelector('.dpIndexLead')?.scrollIntoView({block:'start'});
  }else {
    phClick({phjump:String(n-1)});
  }
}
