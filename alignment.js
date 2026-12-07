'use strict';
(() => {
 const $ = id => document.getElementById(id);
 const pick = selector => Array.from(document.querySelectorAll(selector));
 const num = v => v.toLocaleString('ko-KR',{maximumFractionDigits:3});
 const val = (v,unit) => v===null?'—':(unit==='%'?v.toLocaleString('ko-KR',{maximumFractionDigits:2}):num(v))+unit;
 const clean = s => String(s).normalize('NFC').toLowerCase().replace(/[\s·ㆍ・‧∙]/gu,'');
 const html = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const range = (a,b) => Array.from({length:b-a+1},(_,i)=>a+i);
 const delay = fn => {let timer;return ()=>{clearTimeout(timer);timer=setTimeout(fn,120)}};

 // Native range input, pointer exploration and complete data table share the same year.
 const palette=['--gk-text-primary','--gk-text-point','--gk-text-secondary','--gk-text-bolder'];
 const color=i=>'var('+palette[i%4]+')';
 function chart(host,title,years,series,unit) {
   host.observer?.disconnect();
   host.innerHTML='';
   if(!series.length){host.textContent='검색어를 한 개 이상 입력하세요.';return}
   const n=years.length, available=years.map((_,j)=>series.some(s=>Number.isFinite(s.values[j])));
   if(!available.includes(true)){host.textContent='표시할 자료가 없습니다.';return}
   let j=available.lastIndexOf(true);
   if(host.dataset.selected&&years.includes(+host.dataset.selected))j=years.indexOf(+host.dataset.selected);
   const current=document.createElement('div');current.className='totals';
   const graph=document.createElement('div');graph.className='chart';graph.setAttribute('aria-hidden','true');
   const control=document.createElement('label');control.className='scrub';control.textContent='연도 선택';
   const slider=document.createElement('input');slider.type='range';slider.min=years[0];slider.max=years.at(-1);
   slider.setAttribute('aria-label',title+' 연도 선택');
   control.append(slider);
   const det=document.createElement('details');det.className='table-result';
   det.innerHTML='<summary>연도별 수치 보기</summary><div class="krds-table-wrap" tabindex="0" role="region" aria-label="연도별 수치 표"><table><caption class="sr-only">'+html(title)+'</caption><thead><tr><th scope="col">연도</th>'+series.map(s=>'<th scope="col">'+html(s.label)+'</th>').join('')+'</tr></thead><tbody>'+years.map((y,j)=>
     '<tr><th scope="row">'+y+'</th>'+series.map(s=>'<td>'+html(val(s.values[j],unit))+(s.base?'<br>'+html(s.base[j]):'')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
   host.append(current,graph,control,det);
   let max=0;
   for(const s of series)for(const v of s.values)if(Number.isFinite(v))max=Math.max(max,v);
   const power=max?Math.pow(10,Math.floor(Math.log10(max/4))):1;
   const tick=Math.max(unit==='%'?.01:1,[1,2,2.5,5,10].map(i=>i*power).find(a=>a>=max/5&&(unit==='%'||Number.isInteger(a)))||1);
   const ticks=Math.max(1,Math.ceil(max/tick)),cap=tick*ticks;
   let w,left,pw,xx,yy;
   function values(){
     slider.value=years[j];
     const lines=series.map(s=>s.label+' '+(s.values[j]===null?'표시하지 않음':val(s.values[j],unit)));
     slider.setAttribute('aria-valuetext',years[j]+'년, '+lines.join(', '));
     current.innerHTML='<span class="when">'+years[j]+'년</span>'+series.map((s,i)=>
      '<dl class="point"><dt style="color:'+color(i)+';--line:'+['solid','dashed','dotted','double'][i%4]+'">'+html(s.label)+'</dt><dd><b>'+html(val(s.values[j],unit))+'</b>'+(s.base?'<small>'+html(s.base[j])+'</small>':'')+'</dd></dl>').join('');
     if(!graph.firstChild)return;
     graph.querySelector('.marker').innerHTML='<line class="cross" x1="'+xx(j)+'" x2="'+xx(j)+'" y1="'+yy(0)+'" y2="'+yy(cap)+'"/>'+
       series.map((s,i)=>s.values[j]===null?'':'<circle class="dot sel" style="color:'+color(i)+'" cx="'+xx(j)+'" cy="'+yy(s.values[j])+'" r="'+(i%2?4:6)+'"/>').join('');
   }
   function draw(){
     if(!graph.clientWidth)return;
     w=graph.clientWidth;
     const h=w<520?216:260,top=14,bottom=h-33;
     const ylabels=range(0,ticks).map(k=>num(tick*k)+(unit==='%'?'%':''));
     left=Math.max(40,12+Math.max(...ylabels.map(s=>s.length))*8);
     pw=w-left-23;
     xx=index=>left+pw*index/(n-1);
     yy=v=>bottom-(bottom-top)*v/cap;
     let markup='<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">';
     ylabels.forEach((s,k)=>{
       const y=yy(tick*k);
       markup+='<line class="guide" x1="'+left+'" y1="'+y+'" x2="'+(left+pw)+'" y2="'+y+'"/><text class="axis" x="'+(left-9)+'" y="'+(y+5)+'" text-anchor="end">'+s+'</text>'
     });
     const skip=[1,2,3,4,5,6,10,13,26].find(k=>k*pw/(n-1)>54)||n;
     years.forEach((y,k)=>{
       if(k!==0&&k!==n-1&&(k%skip!==0||xx(n-1)-xx(k)<46))return;
       markup+='<text class="axis" text-anchor="middle" x="'+xx(k)+'" y="'+(bottom+24)+'">'+y+'</text>'
     });
     series.forEach((s,i)=>{
       let prev=false,d='',dots='';
       s.values.forEach((v,k)=>{
         if(!Number.isFinite(v)){prev=false;return}
         const x=xx(k),y=yy(v);
         d+=(prev?'L':'M')+x+','+y;
         if(w>440||!prev||!Number.isFinite(s.values[k+1]))dots+='<circle class="dot" cx="'+x+'" cy="'+y+'" r="2.4"/>';
         prev=true
       });
       markup+='<g style="color:'+color(i)+'"><path class="series" d="'+d+'" stroke-dasharray="'+['none','8 5','3 5','11 5 3 5'][i%4]+'"/>'+dots+'</g>'
     });
     graph.innerHTML=markup+'<g class="marker"></g></svg>';values()
   }
   function set(i){j=i;host.dataset.selected=years[j];values()}
   slider.oninput=()=>set(+slider.value-years[0]);
   function pointer(e){
     if(!pw)return;
     const bounds=graph.getBoundingClientRect();
     const k=Math.max(0,Math.min(n-1,Math.round(((e.clientX-bounds.left)*w/bounds.width-left)/pw*(n-1))));
     if(j!==k)set(k)
   }
   graph.onpointerdown=pointer;graph.onpointermove=pointer;
   values();draw();
   host.observer=new ResizeObserver(()=>{if(graph.clientWidth&&graph.clientWidth!==w)draw()});
   host.observer.observe(graph)
 }

 const tabs=pick('[role=tab]');
 const dictionary = window.DepartmentKeywords;
 const keyword = (new URLSearchParams(location.search).get('keyword') || '').trim().slice(0,80);
 const requested = location.hash.slice(1);
 let current = ['word', 'pair','move'].includes(requested) ? requested : (keyword?'word':'move');
 let namesLoaded=false,namesStarted=false,moveStarted=false;
 function show(name,focus){
   current=name;
   for(const t of tabs){
     const key=t.getAttribute('aria-controls'),on=key===name;
     $(key).hidden=!on||(!namesLoaded&&name!=='move');
     t.setAttribute('aria-selected',String(on));t.tabIndex=on?0:-1;
     if(on&&focus)t.focus()
   }
   $('nameState').hidden=namesLoaded||name==='move';
   $('methods').hidden=name==='move';
   if(name!=='move'&&!namesStarted){namesStarted=true;load('nameState','alignment-names.json',names)}
   if(name==='move'&&!moveStarted){moveStarted=true;load('moveState','alignment-mobility.json',mobility)}
 }
 window.addEventListener('hashchange',()=>{const name=location.hash.slice(1);if(['move','word','pair'].includes(name)) show(name,false)});
 tabs.forEach((t,i)=>{
   t.onclick=()=>show(t.getAttribute('aria-controls'),false);
   t.onkeydown=e=>{
     const j={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
     if(Number.isInteger(j)){e.preventDefault();show(tabs[j].getAttribute('aria-controls'),true)}
   }
 });

 function names(data){
   const {fields,labels,steps,annual}=data,L=labels.map(clean),years=range(data.first,data.last);
   const dump=i=>html(labels[i]||'');
   $('coverage').textContent='확장 기준으로 '+num(data.active)+'개 활성 공시행이 있고, 그중 '+num(data.english)+'행에 동년 영문명이 있습니다.';
   $('pairCoverage').textContent='확장 기준으로 '+num(data.eligible)+'쌍의 국문명을 비교할 수 있습니다. 양쪽에 영문명이 있는 '+num(data.eligibleEnglish)+'쌍에서만 영문 표기 차이를 판정했습니다.';
   $('extraNames').textContent=data.extras.join(', ');
   pick('.field').forEach(el=>{el.replaceChildren(new Option('전체 분야',''));fields.forEach((f,i)=>el.add(new Option(f,i)))});
   pick('.scope').forEach(el=>el.replaceChildren(...['공시 대계열','확장','보수적'].map((s,i)=>new Option(s,i))));
   function scope(choice,extra,border){return choice==='1'||(!extra&&(choice==='0'||!border))}
   const options=[...dictionary.entries].sort((a,b)=>a.ko.localeCompare(b.ko,'ko'));
   for(const entry of options)for(const id of ['wordKey','pairKey'])$(id).add(new Option(entry.ko+' · '+entry.en[0],entry.ko));
   for(const key of ['반도체','나노','데이터','인공지능','통계','기계','배터리','소프트웨어','바이오','간호','약학','물리학','물리치료','물리교육','체육교육']){
     const entry=dictionary.get(key);
     if(!entry)continue;
     const button=document.createElement('button');
     button.type='button';button.textContent=key;button.dataset.example=key;
     button.onclick=()=>{setWord(key);words()};$('wordExamples').append(button);
   }
   function setWord(value){
     const entry=dictionary.resolve(value);
     $('ko').value=entry?entry.ko:(/[ㄱ-힣]/u.test(value)?value:'');
     $('en').value=entry?entry.en[0]:($('ko').value?'':value);
   }
   if(keyword){setWord(keyword);$('q').value=keyword}
   function words(){
     const field=$('field1').value,mode=$('scope1').value,unit=$('unit').value;
     const inputs=[$('ko').value.trim(),$('en').value.trim()];
     const koEntry=dictionary.get(inputs[0]),enEntry=dictionary.resolve(inputs[1]);
     const entry=koEntry&&koEntry.en.some(w=>clean(w)===clean(inputs[1]))?koEntry:null;
     $('wordKey').value=entry?entry.ko:'';
     for(const btn of pick('#wordExamples button'))btn.setAttribute('aria-pressed',String(!!entry&&btn.dataset.example===entry.ko));
     const english=entry||enEntry;
     $('wordTerms').textContent=english?'영문 검색어 '+english.en.join(' · '):'입력한 영문 표기를 검색합니다.';
     const term=entry?entry.ko:(inputs[0]||inputs[1]);
     $('toPair').href=dictionary.url('alignment.html',term,'pair');
     $('toTrend').href=dictionary.url('keywords.html',term);

     const series=[];
     inputs.forEach((raw,c)=>{
       const word=clean(raw);
       if(!word)return;
       const base=years.map(()=>0),count=years.map(()=>0);
       for(const row of annual){
         if((field!==''&&row[0]!==+field)||!scope(mode,row[1],row[2])||!row[3+c])continue;
         const hit=dictionary.matches(raw,labels[row[3]],labels[row[4]],c,c?(entry||enEntry):koEntry);
         for(let j=0;j<base.length;j++){
           base[j]+=row[5+j];if(hit)count[j]+=row[5+j];
         }
       }
       series.push({label:(c?'영문 · ':'국문 · ')+raw,values:base.map((n,j)=>n===0?null:unit==='%'?100*count[j]/n:count[j]),base:base.map((n,j)=>num(count[j])+' / '+num(n)+'행')})
     });
     chart($('wordChart'),'학과명 키워드',years,series,unit);
   }
   const update=delay(words);
   ['ko','en','field1','unit','scope1'].forEach(id=>$(id).oninput=update);
   $('wordKey').onchange=()=>{setWord($('wordKey').value);words()};
   for(const y of years.slice(1).reverse())$('py').add(new Option(y,y));

   let page,matches;const size=10;
   const changed={both:'국문·영문 변화',en:'영문만 변화',ko:'국문만 변화',na:'국문 변화 · 영문 비교 불가',code:'코드만 교체',codena:'코드 교체 · 영문 비교 불가'};
   function card(r){
     const [id,y,field,kind,soft,school]=r;
     const city=Array.from(new Set([r[18],r[17]||r[16]].filter(Boolean))).map(dump).join(' · ');
     const proof=id===4393?'<div class="proof"><strong>공식 개명 확인</strong> · <a href="https://scphys.kangwon.ac.kr/physics/intro/history.do?article.offset=0&amp;mode=list">강원대학교 학과연혁</a>에 2024년 3월 명칭 변경으로 기록되어 있습니다.</div>':'';
     const notes=[id!==4393?(soft?'유사도 등으로 연결한 계보':'추정 계보'):'',r[19]?'학교 개편 연도':'',r[20]?'확장 기준':''].filter(Boolean);
     const enSchool=[...new Set([r[6],r[7]].filter(Boolean))].map(dump).join(' → ');
     function endpoint(i){
       const k=8+i*2;
       return '<div><span class="yr">'+(y+i-1)+'</span><strong>'+dump(r[k])+'</strong><div class="english" lang="'+(r[k+1]?'en':'ko')+'">'+(dump(r[k+1])||'동년 영문명 없음')+'</div><div class="codes">'+dump(r[14+i])+' · '+(r[12+i]?'학과 코드 '+dump(r[12+i]):'코드 미상')+'</div></div>';
     }
     return '<article class="pair"><div class="pairHead"><strong>'+dump(school)+'</strong><span>'+html(fields[field])+(city?' · '+city:'')+'</span><span>'+changed[kind]+'</span></div><div class="comparison">'+endpoint(0)+'<span class="arrow" aria-hidden="true">→</span>'+endpoint(1)+'</div>'+proof+'<div class="hint help">'+[enSchool,...notes].filter(Boolean).join(' · ')+'</div></article>';
   }
   function render(){
     const subset=matches.slice(page*size,(page+1)*size);
     $('pairList').innerHTML=subset.length?subset.map(card).join(''):'<p class="state">검색 결과가 없습니다. 검색어나 변화 유형을 바꿔 보세요.</p>';
     $('page').hidden=matches.length<=size;
     $('prev').disabled=!page;$('next').disabled=(page+1)*size>=matches.length;
     $('where').textContent=(page+1)+' / '+Math.ceil(matches.length/size);
   }
   function pairs(){
     const field=$('field2').value,year=+$('py').value,kind=$('kind').value,mode=$('scope2').value,q=clean($('q').value);
     page=0;
     const entry=dictionary.resolve($('q').value);
     $('pairKey').value=entry?entry.ko:'';
     $('pairTerms').replaceChildren();
     if(entry){
       const link=document.createElement('a');
       link.href=dictionary.url('alignment.html',entry.ko,'word');link.textContent='연도별 학과명 키워드 빈도';
       $('pairTerms').append(entry.ko+' · '+entry.en.join(' · ')+' | ',link);
     }
     const allYears=steps.filter(r=>{
       if((field!==''&&+field!==r[2])||!scope(mode,r[20],r[21]))return false;
       const code=r[3].startsWith('code');
       if(kind==='names'?code:kind==='codes'?(!code&&!(r[3]==='en'&&r[12]&&r[13]&&r[12]!==r[13])):kind!=='all'&&r[3]!==kind)return false;
       if(entry)return [[8,9],[10,11]].some(([k,e])=>
         dictionary.matches(q,labels[r[k]],labels[r[e]],0,entry)||dictionary.matches(q,labels[r[k]],labels[r[e]],1,entry));
       return !q||r.slice(5,12).some(k=>L[k].includes(q));
     });
     matches=year?allYears.filter(r=>r[1]===year):allYears;
     const periods=years.slice(1),trend=periods.map(()=>0);
     for(const r of allYears)trend[r[1]-periods[0]]++;
     if(year)$('pairChart').dataset.selected=year;
     chart($('pairChart'),'연도별 비교 건수',periods,[{label:$('kind').selectedOptions[0].textContent,values:trend}],'쌍');
     $('count').textContent='비교 결과 '+num(matches.length)+'쌍';
     $('sort').textContent=matches.length?(matches[0][0]===4393?'강원대 사례 우선 · ':'')+'최근 연도순':'';
     render()
   }
   const ids=['q','kind','py','field2','scope2'],search=delay(pairs);
   ids.forEach(id=>$(id).oninput=search);
   $('pairKey').onchange=()=>{$('q').value=$('pairKey').value;pairs()};
   $('reset').onclick=()=>{$('q').value='';ids.slice(1).forEach(id=>$(id).selectedIndex=0);pairs()};
   function turn(dir){page+=dir;render();$('count').tabIndex=-1;$('count').focus();$('count').scrollIntoView()}
   $('prev').onclick=()=>turn(-1);$('next').onclick=()=>turn(1);
   namesLoaded=true;show(current,false);words();pairs();
 }

 function mobility(data){
   const charts=data.charts||[data],years=range(2000,2026);
   $('moveCharts').replaceChildren();
   for(const c of charts){
     const series=c.series.map(s=>{
       const map=new Map(s.points.map(([y,x])=>[Number(y),x]));
       const bs=new Map((s.bases||[]).map(([year,a,b])=>[Number(year),num(a)+' / '+num(b)+'개 프로필']));
       return {label:s.label,base:years.map(y=>bs.get(y)||''),values:years.map(y=>Number.isFinite(map.get(y))?map.get(y):null)}
     });
     const wrap=document.createElement('section');wrap.className='panel';
     const title=document.createElement('h3');title.textContent=c.title+' ('+c.unit+')';
     const text=document.createElement('p'),note=document.createElement('p'),host=document.createElement('div');
     text.textContent=c.definition||'';note.textContent=c.note||'';
     wrap.append(title,text,host,note);$('moveCharts').append(wrap);
     chart(host,c.title,years,series,c.unit)
   }
   $('moveBody').hidden=false;
 }

 async function load(status,file,init){
   const el=$(status),btn=el.querySelector('button'),msg=el.querySelector('span');
   btn.hidden=true;msg.textContent='자료를 읽는 중입니다.';
   try{
     const res=await fetch(file,{cache:'no-cache'});
     if(!res.ok)throw new Error(String(res.status));
     init(await res.json());el.hidden=true
   }catch(e){
     if(status==='nameState'){namesLoaded=false;show(current,false)}
     msg.textContent='자료를 읽지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.';
     btn.hidden=false;btn.onclick=()=>load(status,file,init)
   }
 }
 show(current,false);
})();
