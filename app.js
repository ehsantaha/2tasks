'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const fa=n=>Number(n).toLocaleString('fa-IR',{useGrouping:false});
const PR=['خیلی بالا','بالا','متوسط','پایین'],ST={todo:'انجام نشده',doing:'در حال انجام',wait:'در انتظار پیگیری',done:'تکمیل‌شده'},RP={'':'بدون تکرار',d:'روزانه',w:'هفتگی',m:'ماهانه'};
/* IndexedDB: tasks(keyPath id, autoIncrement) و meta(key→value) */
let db,tasks=[],meta={cats:['پیشگامان','شخصی','دانشگاه'],cap:12},page='home',filter={q:'',c:'',s:''},month;
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const store=(n,w)=>db.transaction(n,w?'readwrite':'readonly').objectStore(n);
const setMeta=async(k,v)=>{meta[k]=v;await req(store('meta',1).put(v,k))};
const save=async t=>{t.id=await req(store('tasks',1).put(t))};
/* تاریخ: ذخیره میلادی YYYY-MM-DD، نمایش شمسی */
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const date=s=>new Date(s+'T12:00'),add=(s,n)=>{const d=date(s);d.setDate(d.getDate()+n);return iso(d)},today=()=>iso(new Date());
const jf=new Intl.DateTimeFormat('en-US-u-ca-persian',{year:'numeric',month:'numeric',day:'numeric'});
const jp=s=>{const p=Object.fromEntries(jf.formatToParts(date(s)).map(x=>[x.type,parseInt(x.value)]));return[p.year,p.month,p.day]};
function fromJ(y,m,d){const g=add(iso(new Date(y+621,2,21,12)),(m<=6?(m-1)*31:186+(m-7)*30)+d-1);
 return[0,-1,1,-2,2].map(n=>add(g,n)).find(x=>jp(x).join()===[y,m,d].join())||null}
const show=s=>s?date(s).toLocaleDateString('fa-IR-u-ca-persian',{weekday:'short',day:'numeric',month:'long'}):'';
const jtext=s=>s?jp(s).join('/'):'';
const latin=s=>s.replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).trim();
function parseJ(s){s=latin(s);if(!s)return'';const m=s.match(/^(\d{4})\D(\d{1,2})\D(\d{1,2})$/);return m&&fromJ(+m[1],+m[2],+m[3])}
function next(s,r){if(r!=='m')return add(s,r==='d'?1:7);let[y,m,d]=jp(s);if(++m>12){m=1;y++}
 for(;d>27;d--){const x=fromJ(y,m,d);if(x)return x}return fromJ(y,m,d)}

const sort=a=>a.sort((x,y)=>(x.status==='done')-(y.status==='done')||x.pri-y.pri||(x.due||'9').localeCompare(y.due||'9'));
const open=()=>tasks.filter(t=>t.status!=='done');
const COL=['#e0567a','#2f9e8f','#5b6ee1','#d98a1f','#9457c9','#3d8fd1'],col=c=>COL[Math.max(0,meta.cats.indexOf(c))%6],exp=new Set();
const card=(t,extra='')=>{const n=t.sub.length,k=t.sub.filter(x=>x.d).length,late=t.due&&t.due<today()&&t.status!=='done';
return`<div class="task ${t.status==='done'?'done':''}" style="--c:${col(t.cat)}"><input type="checkbox" class="ck" data-a="done" data-id="${+t.id}" aria-label="تکمیل" ${t.status==='done'?'checked':''}><div class="body">
<div data-a="edit" data-id="${+t.id}"><b>${esc(t.title)}</b><div class="tags"><span class="cat">${esc(t.cat)}</span>${t.pri<2?`<span class="hot">${PR[t.pri]}</span>`:''}${t.due?`<span class="${late?'hot':''}">${show(t.due)}</span>`:''}${t.status==='doing'||t.status==='wait'?`<span>${ST[t.status]}</span>`:''}</div></div>
${n?`<button class="steps" data-a="tog" data-id="${+t.id}" aria-expanded="${exp.has(t.id)}"><progress max="${n}" value="${k}"></progress>${fa(k)} از ${fa(n)} مرحله ${exp.has(t.id)?'▴':'▾'}</button>`:''}
${exp.has(t.id)?t.sub.map((x,i)=>`<label class="sl"><input type="checkbox" class="ck" data-a="sub" data-id="${+t.id}" data-i="${i}" ${x.d?'checked':''}><span>${esc(x.t)}</span></label>`).join(''):''}</div>${extra}</div>`};
const list=(a,e='اینجا فعلاً خالی است.')=>a.length?a.map(t=>card(t)).join(''):`<p class="empty">${e}</p>`;
const sec=(n,a)=>`<h2>${n} <i>${fa(a.length)}</i></h2>${list(sort(a))}`;
const chips=sel=>`<div class="chips">${['',...meta.cats].map(c=>`<button data-a="cat" data-id="${esc(c)}" class="${sel===c?'on':''}" style="--c:${c?col(c):'var(--main)'}">${esc(c||'همه')} <i>${fa(open().filter(t=>!c||t.cat===c).length)}</i></button>`).join('')}</div>`;
const planIds=()=>(meta['plan:'+today()]||[]).filter(id=>tasks.some(t=>t.id===id));
const hours=a=>fa(Math.round(a.reduce((s,t)=>s+(+t.est||0),0)/6)/10);
const options=(o,v)=>Object.entries(o).map(([k,n])=>`<option value="${esc(k)}" ${String(v)===k?'selected':''}>${esc(n)}</option>`).join('');
const cats=()=>Object.fromEntries(meta.cats.map(c=>[c,c]));

const pages={
home(){const d=today(),o=open(),mine=tasks.filter(t=>t.due===d||t.doneAt===d),k=mine.filter(t=>t.status==='done').length,p=mine.length?Math.round(k/mine.length*100):0;
const g=[['کارهای امروز',o.filter(t=>t.due===d)],['عقب‌افتاده',o.filter(t=>t.due&&t.due<d)],['اولویت بالا',o.filter(t=>t.pri<2)],['در انتظار پیگیری',o.filter(t=>t.status==='wait')],['تکمیل‌شده‌های اخیر',tasks.filter(t=>t.status==='done').slice(-5)]].filter(x=>x[1].length);
return`<header class="hero"><div><small>${show(d)}</small><h1>${mine.length&&k===mine.length?'آفرین، امروز تمام شد!':'امروز چه کاری را تمام می‌کنی؟'}</h1><small>${fa(k)} از ${fa(mine.length)} کار انجام شده</small></div><div class="ring" style="--p:${p}"><b>${fa(p)}٪</b></div></header>
<form id="quick"><input name="title" placeholder="یک کار برای امروز بنویس…" enterkeyhint="done" autocomplete="off"><button class="primary">ثبت</button></form>${routineHome()}${chips(null)}${g.map(x=>sec(...x)).join('')||'<p class="empty">هنوز کاری نداری. اولین کار را همین بالا بنویس.</p>'}`},
all(){return`<h1>همه کارها</h1><input id="q" type="search" placeholder="جست‌وجو" value="${esc(filter.q)}">${chips(filter.c)}<div class="row"><label>وضعیت<select id="fs">${options({'':'همه',...ST},filter.s)}</select></label></div><div id="res">${results()}</div>`},
plan(){const ids=planIds(),a=ids.map(id=>tasks.find(t=>t.id===id)),used=a.reduce((s,t)=>s+(+t.est||0),0),rest=sort(open().filter(t=>!ids.includes(t.id)));
 return`<h1>برنامه امروز</h1><progress max="${meta.cap*60}" value="${used}"></progress><p>${hours(a)} از ${fa(meta.cap)} ساعت${used>meta.cap*60?' <b>(بیش از ظرفیت)</b>':''}<br><small>انجام‌شده ${fa(a.filter(t=>t.status==='done').length)}، باقی‌مانده ${fa(a.filter(t=>t.status!=='done').length)}</small></p><button class="primary" data-a="suggest">پیشنهاد برنامه</button>
 ${a.map(t=>card(t,`<span><button data-a="up" data-id="${t.id}" aria-label="بالا">▲</button><button data-a="down" data-id="${t.id}" aria-label="پایین">▼</button><button data-a="unplan" data-id="${t.id}" aria-label="حذف از برنامه">✕</button></span>`)).join('')}
 <h2>افزودن به برنامه</h2>${rest.map(t=>card(t,`<button data-a="plan" data-id="${t.id}">＋</button>`)).join('')||'<small>کار دیگری نیست.</small>'}`},
cal(){month||=jp(today()).slice(0,2);const[y,m]=month,first=fromJ(y,m,1),days=[];for(let s=first;jp(s)[1]===m;s=add(s,1))days.push(s);
 const name=date(first).toLocaleDateString('fa-IR-u-ca-persian',{month:'long',year:'numeric'}),sel=meta.sel||today();
 return`<h1>${name}</h1><div class="row"><button data-a="prev">ماه قبل</button><button data-a="next">ماه بعد</button></div><div class="cal">${[...'شیدسچپج'].map(x=>`<b>${x}</b>`).join('')}${'<span></span>'.repeat((date(first).getDay()+1)%7)}${days.map((s,i)=>`<button data-a="day" data-id="${s}" class="${tasks.some(t=>t.due===s)?'has':''} ${s===sel?'primary':''}">${fa(i+1)}</button>`).join('')}</div>`+sec(show(sel),tasks.filter(t=>t.due===sel||t.follow===sel))},
rep(){const block=(n,k)=>{const from=add(today(),1-k),a=tasks.filter(t=>t.status==='done'&&t.doneAt>=from);return`<h2>${n}</h2><p>${fa(a.length)} کار تکمیل شد، حدود ${hours(a)} ساعت.<br><small>${meta.cats.map(c=>esc(c)+': '+fa(a.filter(t=>t.cat===c).length)).join('، ')}</small></p>`};
 return'<h1>گزارش‌ها</h1>'+block('۷ روز اخیر',7)+block('۳۰ روز اخیر',30)+sec('تاریخچه تکمیل‌شده‌ها',tasks.filter(t=>t.status==='done'))},
set(){return`<h1>تنظیمات و پشتیبان</h1><label>ظرفیت روزانه (ساعت)<input id="cap" type="number" min="1" max="24" value="${+meta.cap}"></label><h2>دسته‌بندی‌ها</h2>${meta.cats.map((c,i)=>`<p class="row">${esc(c)} <button data-a="ren" data-id="${i}">تغییر نام</button><button data-a="delc" data-id="${i}">حذف</button></p>`).join('')}<button data-a="addc">دسته جدید</button>
 <h2>پشتیبان</h2><div class="row"><button class="primary" data-a="backup">تهیه پشتیبان JSON</button><button data-a="csv">خروجی CSV</button></div><label>بازیابی از فایل<input id="file" type="file" accept=".json,application/json"></label>
 <h2>اعلان</h2><button data-a="notify">فعال‌سازی اعلان</button><p><small>اعلان فقط وقتی برنامه باز است کار می‌کند. برای یادآوری مطمئن، در صفحه هر کار «افزودن به تقویم آیفون» را بزنید.</small></p><h2>پاک‌سازی</h2><button data-a="wipe">پاک کردن همه اطلاعات</button>`}};
function results(){return list(sort(tasks.filter(t=>(t.title+' '+t.desc+' '+t.notes).includes(filter.q)&&(!filter.c||t.cat===filter.c)&&(!filter.s||t.status===filter.s))))}
const ICO={gym:'M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12',more:'M5 12h.01M12 12h.01M19 12h.01',rt:'M17 2l4 4-4 4M3 11v-1a4 4 0 014-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 01-4 4H3',home:'M3 11l9-8 9 8M5 10v10h14V10',all:'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',plan:'M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18',cal:'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',rep:'M5 20V11M12 20V4M19 20v-6',set:'M4 7h16M4 17h16M9 4v6M15 14v6'};
const NAV={home:'داشبورد',gym:'باشگاه',rt:'روتین‌ها',all:'همه کارها',more:'بیشتر'};
function render(){$('#view').innerHTML=pages[page]();$('#nav').innerHTML=Object.entries(NAV).map(([k,n])=>`<button data-a="go" data-id="${k}" class="${k===(NAV[page]?page:'more')?'on':''}"><svg viewBox="0 0 24 24"><path d="${ICO[k]}"/></svg>${n}</button>`).join('')}

const radios=(name,items,v)=>`<div class="chips wrap">${items.map(([k,n,c])=>`<label style="--c:${c}"><input type="radio" name="${name}" value="${esc(k)}" ${String(v)===String(k)?'checked':''}><span>${esc(n)}</span></label>`).join('')}</div>`;
const dfield=(name,label,v)=>`<div class="df"><small>${label}</small><input type="hidden" name="${name}" value="${esc(v)}"><button type="button" data-a="pick" data-id="${name}">${show(v)||'انتخاب تاریخ'}</button></div>`;
const step=(x={t:'',d:false})=>`<div class="st"><input type="checkbox" class="ck" aria-label="انجام شد" ${x.d?'checked':''}><input type="text" value="${esc(x.t)}" placeholder="عنوان مرحله"><button type="button" data-a="rm" aria-label="حذف مرحله">✕</button></div>`;
function edit(t){const n=!t.id;$('#dlg').innerHTML=`<form id="f" data-id="${t.id||''}"><div class="bar"><button type="button" data-a="close">انصراف</button><b>${n?'کار تازه':'ویرایش کار'}</b><button class="primary">ذخیره</button></div>
<input class="title" name="title" required placeholder="می‌خواهی چه کاری انجام دهی؟" value="${esc(t.title)}">
${radios('cat',meta.cats.map(c=>[c,c,col(c)]),t.cat)}<small>اولویت</small>${radios('pri',PR.map((p,i)=>[i,p,['#c2413b','#d98a1f','#5b6ee1','#7b849c'][i]]),t.pri)}
<div class="row">${dfield('created','تاریخ ایجاد',t.created||'')}${dfield('due','تاریخ انجام',t.due)}</div><div class="chips"><button type="button" data-a="q" data-id="0">امروز</button><button type="button" data-a="q" data-id="1">فردا</button><button type="button" data-a="q" data-id="7">هفته بعد</button></div>
<div class="row">${dfield('rdate','⏰ روز یادآوری',(t.remind||'').slice(0,10))}<label>ساعت آلارم<input type="time" name="rtime" value="${esc((t.remind||'').slice(11,16))}"></label></div><small>مراحل</small><div id="steps">${t.sub.map(step).join('')}</div><button type="button" data-a="addst">＋ مرحله</button> <button type="button" data-a="split">پیشنهاد مراحل</button>
<details><summary>جزئیات بیشتر</summary><label>زمان لازم (دقیقه)<input name="est" type="number" min="0" value="${+t.est||''}"></label><label>توضیحات<textarea name="desc">${esc(t.desc)}</textarea></label>
<div class="row"><label>وضعیت<select name="status">${options(ST,t.status)}</select></label><label>تکرار<select name="repeat">${options(RP,t.repeat)}</select></label></div>
<div class="row">${dfield('follow','پیگیری بعدی',t.follow)}</div><label>یادداشت‌ها<textarea name="notes">${esc(t.notes)}</textarea></label></details>
${n?'':'<p class="row"><button type="button" data-a="ics">افزودن به تقویم</button><button type="button" class="hot" data-a="del">حذف کار</button></p>'}</form>`;$('#dlg').showModal()}
const blank=()=>({title:'',desc:'',cat:filter.c&&page==='all'?filter.c:meta.cats[0],pri:2,created:today(),due:today(),est:30,remind:'',status:'todo',follow:'',notes:'',repeat:'',sub:[]});
let pk;
function setDate(name,v){const i=$('#f').elements[name];i.value=v;i.nextElementSibling.textContent=show(v)||'انتخاب تاریخ'}
function drawPick(){const{y,m}=pk,first=fromJ(y,m,1),sel=$('#f').elements[pk.name].value,c=[];for(let d=first;jp(d)[1]===m;d=add(d,1))c.push(`<button data-a="cd" data-id="${d}" class="${d===sel?'primary':d===today()?'has':''}">${fa(jp(d)[2])}</button>`);
$('#pick').innerHTML=`<div class="bar"><button data-a="cm" data-id="-1" aria-label="ماه قبل">›</button><b>${date(first).toLocaleDateString('fa-IR-u-ca-persian',{month:'long',year:'numeric'})}</b><button data-a="cm" data-id="1" aria-label="ماه بعد">‹</button></div><div class="cal">${[...'شیدسچپج'].map(x=>`<b>${x}</b>`).join('')}${'<span></span>'.repeat((date(first).getDay()+1)%7)}${c.join('')}</div><p class="row"><button data-a="cd" data-id="${today()}">امروز</button><button data-a="cd" data-id="">بدون تاریخ</button><button data-a="cx">بستن</button></p>`}
function toast(m){const t=$('#toast');t.textContent=m;t.className='show';clearTimeout(t.h);t.h=setTimeout(()=>t.className='',2200)}
document.addEventListener('click',async e=>{const el=e.target.closest('[data-a]');if(!el)return;const{a,id,i}=el.dataset;
 if(a==='cat'){filter.c=id;page='all';render()}
 else if(a==='tog'){exp.has(+id)?exp.delete(+id):exp.add(+id);render()}
 else if(a==='sub'){const t=tasks.find(x=>x.id===+id);t.sub[i].d=el.checked;await save(t);if(t.sub.every(x=>x.d))toast('همه مراحل تمام شد. حالا خود کار را تیک بزن.');render()}
 else if(a==='addst'){$('#steps').insertAdjacentHTML('beforeend',step());$('#steps').lastChild.children[1].focus()}
 else if(a==='rm')el.parentNode.remove();
 else if(a==='q')setDate('due',add(today(),+id));
 else if(a==='pick'){const[y,m]=jp($('#f').elements[id].value||today());pk={name:id,y,m};drawPick();$('#pick').showModal()}
 else if(a==='cm'){pk.m+=+id;if(pk.m>12){pk.y++;pk.m=1}if(!pk.m){pk.y--;pk.m=12}drawPick()}
 else if(a==='cd'){setDate(pk.name,id);$('#pick').close()}
 else if(a==='cx')$('#pick').close()});
async function complete(t){t.status='done';t.doneAt=today();
 if(t.repeat){const c={...t,status:'todo',doneAt:'',due:next(t.due||today(),t.repeat),remind:'',follow:'',sub:t.sub.map(x=>({t:x.t,d:false}))};delete c.id;t.repeat='';await save(c);tasks.push(c)}}
async function file(name,text,type){const f=new File([text],name,{type});
 if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch{}return}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click()}
const cell=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};

document.addEventListener('click',async e=>{const el=e.target.closest('[data-a]');if(!el)return;const{a,id}=el.dataset,t=tasks.find(x=>x.id===+id),f=$('#f'),cur=f&&tasks.find(x=>x.id===+f.dataset.id);
 if(a==='go'){page=id;scrollTo(0,0)}
 else if(a==='edit')return edit(t);
 else if(a==='close')return $('#dlg').close();
 else if(a==='split'){if(confirm('چهار مرحله پیشنهادی اضافه شود؟'))['مشخص کردن خروجی نهایی','جمع‌آوری اطلاعات و وسایل','انجام بخش اصلی','بازبینی و تحویل'].forEach(x=>$('#steps').insertAdjacentHTML('beforeend',step({t:x})));return}
 else if(a==='del'){if(!confirm('این کار حذف شود؟'))return;await req(store('tasks',1).delete(cur.id));tasks=tasks.filter(x=>x!==cur);$('#dlg').close()}
 else if(a==='ics'){const when=cur.remind||(cur.due&&cur.due+'T09:00');if(!when)return alert('ابتدا سررسید یا یادآوری را ذخیره کنید.');
  const z=d=>d.toISOString().replace(/[-:]|\.\d+/g,''),s=cur.title.replace(/[\\,;]/g,'\\$&');
  return file('reminder.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:tasks','BEGIN:VEVENT','UID:'+cur.id+'@tasks','DTSTAMP:'+z(new Date()),'DTSTART:'+z(new Date(when)),'SUMMARY:'+s,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+s,'TRIGGER:PT0S','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n'),'text/calendar')}
 else if(a==='done'){if(el.checked){await complete(t);toast('آفرین! یک کار تمام شد 🎉')}else{t.status='todo';t.doneAt=''}await save(t)}
 else if(['plan','unplan','up','down'].includes(a)){const p=planIds(),i=p.indexOf(+id);if(a==='plan')p.push(+id);else if(a==='unplan')p.splice(i,1);else{const j=i+(a==='up'?-1:1);if(p[j]!==undefined)[p[i],p[j]]=[p[j],p[i]]}await setMeta('plan:'+today(),p)}
 else if(a==='suggest'){let left=meta.cap*60;const p=planIds();p.forEach(i=>left-=+tasks.find(x=>x.id===i).est||0);
  const pick=sort(open().filter(x=>!p.includes(x.id)&&x.status!=='wait')).filter(x=>(+x.est||30)<=left&&(left-=+x.est||30)>=0);
  if(!pick.length)return alert('پیشنهاد تازه‌ای نیست.');if(!confirm('افزوده شود؟\n'+pick.map(x=>'• '+x.title).join('\n')))return;await setMeta('plan:'+today(),[...p,...pick.map(x=>x.id)])}
 else if(a==='prev'||a==='next'){let[y,m]=month;m+=a==='next'?1:-1;if(m>12){y++;m=1}if(!m){y--;m=12}month=[y,m]}
 else if(a==='day')meta.sel=id;
 else if(a==='addc'||a==='ren'){const old=meta.cats[id],n=prompt('نام دسته',old||'')?.trim();if(!n||meta.cats.includes(n))return;
  if(a==='addc')meta.cats.push(n);else{meta.cats[id]=n;for(const x of tasks)if(x.cat===old){x.cat=n;await save(x)}}await setMeta('cats',meta.cats)}
 else if(a==='delc'){if(meta.cats.length<2)return;const old=meta.cats[id];if(!confirm('دسته حذف و کارهایش به دسته دیگر منتقل شود؟'))return;meta.cats.splice(id,1);for(const x of tasks)if(x.cat===old){x.cat=meta.cats[0];await save(x)}await setMeta('cats',meta.cats)}
 else if(a==='backup')return file(`tasks-backup-${today()}.json`,JSON.stringify({v:1,tasks,meta}),'application/json');
 else if(a==='csv')return file('tasks.csv','\ufeff'+[['عنوان','دسته','اولویت','وضعیت','سررسید','دقیقه','توضیحات'],...tasks.map(x=>[x.title,x.cat,PR[x.pri],ST[x.status],jtext(x.due),x.est,x.desc])].map(r=>r.map(cell).join(',')).join('\r\n'),'text/csv');
 else if(a==='notify'){if(!('Notification'in window))return alert('روی این دستگاه پشتیبانی نمی‌شود. روی آیفون ابتدا برنامه را نصب کنید.');return alert(await Notification.requestPermission()==='granted'?'فعال شد.':'اجازه داده نشد.')}
 else if(a==='wipe'){if(prompt('برای پاک شدن همه اطلاعات بنویسید: حذف')!=='حذف')return;await req(store('tasks',1).clear());await req(store('meta',1).clear());location.reload();return}
 render()});
$('#add').onclick=()=>edit(blank());
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.closest('#steps')){e.preventDefault();$('[data-a=addst]').click()}});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f));if(f.id!=='f'&&f.id!=='quick')return;
 if(!v.title.trim())return;
 if(f.id==='quick'){const t={...blank(),title:v.title.trim()};await save(t);tasks.push(t);toast('ثبت شد');return render()}
 const old=tasks.find(x=>x.id===+f.dataset.id),t=old||blank(),was=t.status,before=old?.remind;
 v.remind=v.rtime?(v.rdate||v.due||today())+'T'+v.rtime:'';delete v.rdate;delete v.rtime;
 Object.assign(t,v,{title:v.title.trim(),pri:+v.pri,est:+v.est,sub:[...f.querySelectorAll('.st')].map(r=>({t:r.children[1].value.trim(),d:r.children[0].checked})).filter(x=>x.t)});
 if(t.status==='done'&&was!=='done')await complete(t);if(t.status!=='done')t.doneAt='';await save(t);if(!old)tasks.push(t);$('#dlg').close();toast('ذخیره شد');render();if(t.remind!==before&&Date.parse(t.remind)>Date.now())alarmSheet(t)});
document.addEventListener('input',e=>{const k={q:'q',fc:'c',fs:'s'}[e.target.id];if(k){filter[k]=e.target.value;$('#res').innerHTML=results()}});
document.addEventListener('change',async e=>{if(e.target.id==='cap'){await setMeta('cap',Math.min(24,Math.max(1,+e.target.value||12)))}
 if(e.target.id!=='file'||!e.target.files[0])return;try{const d=JSON.parse(await e.target.files[0].text());
  if(d.v!==1||!Array.isArray(d.tasks)||!Array.isArray(d.meta.cats)||!d.tasks.every(x=>x.title&&Array.isArray(x.sub)))throw 0;
  if(!confirm('اطلاعات فعلی با محتوای فایل جایگزین می‌شود. ادامه؟'))return;
  const tx=db.transaction(['tasks','meta'],'readwrite'),T=tx.objectStore('tasks'),M=tx.objectStore('meta');T.clear();M.clear();d.tasks.forEach(x=>T.put(x));Object.entries(d.meta).forEach(([k,v])=>M.put(v,k));
  tx.oncomplete=()=>location.reload()}catch{alert('فایل پشتیبان معتبر نیست.')}});
async function remind(){const now=Date.now();if(window.Notification?.permission!=='granted')return;
 for(const t of open())if(t.remind&&t.notified!==t.remind&&Date.parse(t.remind)<=now){const r=await navigator.serviceWorker.ready;await r.showNotification('یادآوری',{body:t.title});t.notified=t.remind;await save(t)}}
/* روتین‌ها و باشگاه: meta.habits و meta.gym */
const WD=[[6,'ش'],[0,'ی'],[1,'د'],[2,'س'],[3,'چ'],[4,'پ'],[5,'ج']];
const H=()=>meta.habits||=[],G=()=>meta.gym||={days:[],next:0,session:null,log:[]};
const putH=()=>setMeta('habits',H()),putG=()=>setMeta('gym',G());
function finish(){const g=G(),s=g.session;if(!s)return;const d=g.days[s.i],k=s.done.filter(Boolean).length;g.session=null;
 if(d&&k){g.log.push({date:s.date,name:d.name,done:k,total:d.ex.length});g.next=(s.i+1)%g.days.length}putG()}
const settle=()=>{const s=G().session;if(s&&s.date<today())finish()};
const due=()=>H().filter(h=>h.days.includes(new Date().getDay())).sort((a,b)=>a.time.localeCompare(b.time));
const habit=(h,manage)=>{const on=h.log.includes(today()),isDay=h.days.includes(new Date().getDay());return`<div class="task ${on?'done':''}" style="--c:#2f9e8f"><input type="checkbox" class="ck" data-a="hlog" data-id="${+h.id}" aria-label="انجام شد" ${on?'checked':''} ${isDay?'':'disabled'}><div class="body"><b>${esc(h.name)}</b><div class="tags"><span>ساعت ${esc(h.time)}</span><span>${h.days.length===7?'هر روز':WD.filter(w=>h.days.includes(w[0])).map(w=>w[1]).join('، ')}</span></div>${manage?`<button data-a="halarm" data-id="${+h.id}">⏰ آلارم</button> <button data-a="hics" data-id="${+h.id}">افزودن زنگ به تقویم</button> <button data-a="hedit" data-id="${+h.id}">ویرایش</button>`:''}</div></div>`};
function routineHome(){settle();const g=G(),d=g.days[g.session?g.session.i:g.next],went=g.log.some(x=>x.date===today());
 return(due().length?'<h2>روتین‌های امروز</h2>'+due().map(h=>habit(h)).join(''):'')+(d?`<p><button data-a="go" data-id="gym" style="width:100%">${went?'تمرین امروز ثبت شد ✓':'باشگاه، جلسه بعدی: '+esc(d.name)}</button></p>`:'')}
pages.rt=()=>`<h1>روتین‌ها</h1>${H().map(h=>habit(h,true)).join('')||'<p class="empty">مثلاً «خوردن قرص‌ها» را با ساعتش اضافه کن.</p>'}<button class="primary wide" data-a="hedit">＋ یادآور تکرارشونده</button>`;
pages.gym=()=>{settle();const g=G(),week=g.log.filter(x=>x.date>=add(today(),-6)).length;
 const last=g.log.at(-1),went=last?.date===today()&&!g.session,i=g.session?g.session.i:g.next,d=g.days[i],done=g.session?.done||[],k=went?last.done:done.filter(Boolean).length,n=went?last.total:d?.ex.length||0,p=n?Math.round(k/n*100):0;
 return`<header class="hero gym"><div><small>${went?'تمرین امروز ثبت شد':'جلسه بعدی'}</small><h1>${esc(went?last.name:d?.name||'برنامه‌ات را بساز')}</h1><small>۷ روز اخیر: ${fa(week)} جلسه، در کل: ${fa(g.log.length)}</small></div><div class="ring" style="--p:${p}"><b>${fa(p)}٪</b></div></header>
 ${d&&!went?`<div class="chips">${g.days.map((x,j)=>`<button data-a="gpick" data-id="${j}" class="${j===i?'on':''}" style="--c:#c2410c">${esc(x.name)}</button>`).join('')}</div>${d.ex.map((x,j)=>`<label class="task ex ${done[j]?'done':''}" style="--c:#ea580c"><em>${fa(j+1)}</em><span>${esc(x)}</span><input type="checkbox" class="ck" data-a="gex" data-i="${j}" ${done[j]?'checked':''}></label>`).join('')}<button class="primary wide" data-a="gend">پایان جلسه (${fa(k)} از ${fa(n)})</button>`:''}
 ${went&&d?`<p class="empty">آفرین! دفعه بعد: ${esc(d.name)}</p>`:''}
 <h2>برنامه من</h2>${g.days.map((x,j)=>`<div class="task" style="--c:#ea580c"><div class="body"><b>${esc(x.name)}</b><div class="tags">${fa(x.ex.length)} حرکت</div></div><button data-a="gday" data-id="${j}">ویرایش</button></div>`).join('')}<button class="wide" data-a="gday">＋ جلسه تمرین</button>
 ${g.log.length?'<h2>تاریخچه</h2>'+g.log.slice(-8).reverse().map(x=>`<small>${show(x.date)}: ${esc(x.name)}، ${fa(x.done)} از ${fa(x.total)}</small><br>`).join(''):''}`};
pages.more=()=>`<h1>بیشتر</h1><div class="tiles">${[['plan','برنامه امروز','چیدن کارهای روز'],['cal','تقویم','کارها روی ماه شمسی'],['rep','گزارش‌ها','هفته و ماه اخیر'],['set','تنظیمات','دسته‌ها و پشتیبان']].map(([k,n,h])=>`<button data-a="go" data-id="${k}"><svg viewBox="0 0 24 24"><path d="${ICO[k]}"/></svg><b>${n}</b><small>${h}</small></button>`).join('')}</div><button class="wide" data-a="help">راهنمای راه‌اندازی آلارم آیفون</button>`;
/* آلارم: تا ۲۴ ساعت آینده با Shortcut در ساعت گوشی، دورتر با تقویم */
const SC='آلارم کارها';
const ring=(name,time)=>location.href='shortcuts://run-shortcut?name='+encodeURIComponent(SC)+'&input=text&text='+encodeURIComponent(time+'|'+name.replace(/\|/g,' '));
function taskAlarm(t){const ms=Date.parse(t.remind)-Date.now();if(!(ms>0))return alert('زمان یادآوری باید در آینده باشد.');
 if(ms<864e5)return ring(t.title,t.remind.slice(11,16));
 const z=d=>d.toISOString().replace(/[-:]|\.\d+/g,''),n=t.title.replace(/[\\,;]/g,'\\$&');
 file('alarm.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:tasks','BEGIN:VEVENT','UID:'+t.id+'@tasks','DTSTAMP:'+z(new Date()),'DTSTART:'+z(new Date(t.remind)),'SUMMARY:'+n,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+n,'TRIGGER:PT0S','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n'),'text/calendar')}
const info=body=>{$('#dlg').innerHTML=body+'<button class="wide" data-a="close">بستن</button>';if(!$('#dlg').open)$('#dlg').showModal()};
const alarmSheet=t=>info(`<h2>${esc(t.title)}</h2><p>یادآوری: ${show(t.remind.slice(0,10))}، ساعت ${esc(t.remind.slice(11,16))}</p><button class="primary wide" data-a="talarm" data-id="${+t.id}">${Date.parse(t.remind)-Date.now()<864e5?'⏰ ساخت آلارم در آیفون':'افزودن به تقویم با هشدار'}</button>`);
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el)return;const{a,id}=el.dataset;
 if(a==='talarm')taskAlarm(tasks.find(x=>x.id===+id));
 else if(a==='halarm'){const h=H().find(x=>x.id===+id);ring(h.name,h.time)}
 else if(a==='help')info(`<h2>راه‌اندازی آلارم (فقط یک بار)</h2><ol><li>برنامه Shortcuts را باز کنید و یک میان‌بر به نام «${SC}» بسازید.</li><li>اکشن Split Text را اضافه کنید: ورودی Shortcut Input، جداکننده Custom برابر |</li><li>اکشن Get Item from List: مورد First Item از Split Text.</li><li>دوباره Get Item from List: مورد Last Item از Split Text.</li><li>اکشن Create Alarm: ساعت را متغیر مورد اول و نام (Label) را متغیر مورد آخر بگذارید.</li></ol><p>سپس یک کار با یادآوریِ چند دقیقه بعد بسازید و امتحان کنید.</p>`)});
const sheet=(id,key,title,body,del)=>{$('#dlg').innerHTML=`<form id="${id}" data-key="${key}"><div class="bar"><button type="button" data-a="close">انصراف</button><b>${title}</b><button class="primary">ذخیره</button></div>${body}${del?`<p><button type="button" class="hot" data-a="${del}" data-id="${key}">حذف</button></p>`:''}</form>`;$('#dlg').showModal()};
function ics(h){let d=today();while(!h.days.includes(date(d).getDay()))d=add(d,1);
 const at=d.replace(/-/g,'')+'T'+h.time.replace(':','')+'00',n=h.name.replace(/[\\,;]/g,'\\$&'),B=['SU','MO','TU','WE','TH','FR','SA'];
 return file('routine.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:tasks','BEGIN:VEVENT','UID:r'+h.id+'@tasks','DTSTAMP:'+at+'Z','DTSTART:'+at,'RRULE:FREQ=WEEKLY;BYDAY='+h.days.map(x=>B[x]).join(','),'SUMMARY:'+n,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+n,'TRIGGER:PT0S','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n'),'text/calendar')}
document.addEventListener('click',async e=>{const el=e.target.closest('[data-a]');if(!el)return;const{a,id,i}=el.dataset,g=G(),h=H().find(x=>x.id===+id);
 if(a==='hlog'){h.log=h.log.filter(x=>x!==today());if(el.checked){h.log.push(today());toast('ثبت شد ✓')}await putH()}
 else if(a==='hics')return ics(h);
 else if(a==='hedit')return sheet('hf',h?h.id:'','یادآور تکرارشونده',`<label>عنوان<input name="name" required value="${esc(h?.name)}"></label><label>ساعت<input type="time" name="time" required value="${esc(h?.time||'09:00')}"></label><div class="chips wrap">${WD.map(([n,t])=>`<label style="--c:var(--main)"><input type="checkbox" name="wd" value="${n}" ${!h||h.days.includes(n)?'checked':''}><span>${t}</span></label>`).join('')}</div>`,h&&'hdel');
 else if(a==='hdel'){if(!confirm('حذف شود؟ رویداد تقویم را هم دستی پاک کن.'))return;meta.habits=H().filter(x=>x!==h);await putH();$('#dlg').close()}
 else if(a==='gday'){const k=id===undefined?'':+id,d=g.days[k];return sheet('gf',k,'جلسه تمرین',`<label>نام جلسه<input name="name" required placeholder="مثلاً روز اول: سینه" value="${esc(d?.name)}"></label><label>حرکت‌ها (هر خط یک حرکت)<textarea name="ex" rows="8" required placeholder="پرس سینه ۳×۱۲">${esc(d?.ex.join('\n'))}</textarea></label>`,d&&'gdel')}
 else if(a==='gdel'){if(!confirm('این جلسه حذف شود؟'))return;g.days.splice(+id,1);g.session=null;g.next=g.days.length?g.next%g.days.length:0;await putG();$('#dlg').close()}
 else if(a==='gpick'){if(g.session?.done.some(Boolean)&&!confirm('تیک‌های این جلسه پاک شود؟'))return;g.session=null;g.next=+id;await putG()}
 else if(a==='gex'){g.session||={date:today(),i:g.next,done:[]};g.session.done[+i]=el.checked;
  if(g.days[g.session.i].ex.every((_,j)=>g.session.done[j])){finish();toast('عالی! تمرین امروز کامل شد 💪')}else await putG()}
 else if(a==='gend'){if(!g.session?.done.some(Boolean))return toast('اول حداقل یک حرکت را تیک بزن');finish();toast('جلسه ثبت شد')}
 else return;render()});
document.addEventListener('submit',async e=>{const f=e.target;if(f.id!=='hf'&&f.id!=='gf')return;const d=new FormData(f),name=d.get('name').trim(),key=f.dataset.key;if(!name)return;
 if(f.id==='hf'){const days=d.getAll('wd').map(Number);if(!days.length)return alert('حداقل یک روز را انتخاب کنید.');const old=H().find(x=>x.id===+key),h=old||{id:Date.now(),log:[]};Object.assign(h,{name,time:d.get('time'),days});if(!old)H().push(h);await putH();toast('ذخیره شد. برای زنگ مطمئن، به تقویم اضافه‌اش کن.')}
 else{const g=G(),ex=d.get('ex').split('\n').map(x=>x.trim()).filter(Boolean);if(!ex.length)return;if(key==='')g.days.push({name,ex});else{g.days[+key]={name,ex};g.session=null}await putG()}
 $('#dlg').close();render()});
setInterval(async()=>{if(window.Notification?.permission!=='granted')return;const now=new Date().toTimeString().slice(0,5);
 for(const h of due())if(h.time<=now&&h.notified!==today()&&!h.log.includes(today())){const r=await navigator.serviceWorker.ready;await r.showNotification('یادآوری',{body:h.name});h.notified=today();await putH()}},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&db)render()});
(async()=>{const o=indexedDB.open('tasks',1);o.onupgradeneeded=()=>{o.result.createObjectStore('tasks',{keyPath:'id',autoIncrement:true});o.result.createObjectStore('meta')};db=await req(o);
 tasks=await req(store('tasks').getAll());const keys=await req(store('meta').getAllKeys());for(const k of keys)meta[k]=await req(store('meta').get(k));
 render();navigator.serviceWorker?.register('sw.js');navigator.storage?.persist?.();remind();setInterval(remind,30000)})().catch(()=>$('#view').textContent='خطا در باز کردن حافظه. حالت خصوصی مرورگر را ببندید.');
