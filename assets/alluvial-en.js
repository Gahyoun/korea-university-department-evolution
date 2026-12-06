"use strict";
const $ = id => document.getElementById(id);
const text = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]));
const lower = s => (s || "").normalize("NFKC").toLowerCase().replace(/[\s·ㆍ-]/g, "");
const fmt = n => n.toLocaleString("en");
const branch = {"본교":"Main campus","분교":"Branch","제2캠퍼스":"Campus 2","제3캠퍼스":"Campus 3","제4캠퍼스":"Campus 4","야간":"Evening","주간":"Day","원격":"Remote"};
const state = {"기존":"Existing","신설":"New","통합":"Merged","분리":"Split","변경":"Changed","폐과":"Closed","폐지":"Discontinued"};
const changes = {en:"English only", both:"Both languages", ko:"Korean only",unknown:"Korean changed, English unknown"};
const legend = [[1,"new","Entry"], [2,"merge","Merge"], [4,"split","Split"], [8,"dead","Exit"], [16,"school","Field change"]];
const methods = ["Code match","Name match","Consensus","Other year","English unavailable"];
const field = sub => INDEX.fields[sub] || "Unclassified";
const english = l => l[2]===4 ? "["+field(l[7])+"]" : (l[2]===3 ? "† " : "")+l[1];
const method = l => methods[l[2]] + (l[2]===3 ? " · "+l[3] : "");
const via = r => EXTRA.labels[r[2]];
const campus = l => [branch[l[8]], l[10], branch[l[9]]].filter(Boolean).join(" · ");
const statusName = s => s.replace(/[가-힣]+/g, w=>state[w]||w).replace("["," · ").replace("]","");
const showNode = id => '<button type="button" data-goto="'+id+'">Locate</button>';
const SVGNS = "http://www.w3.org/2000/svg";
const NODEW=13, COLGAP=214, PADTOP=55, PADL=38, GAP=3, BANDGAP=64, COLTARGET=580;
let INDEX, DATA, EXTRA, activeSchool, selBroad, byNode, captions, changed, searchHits;
let pinned=null, request=0, timer;
const broadNames = Object.fromEntries([...$("broad").options].map(o=>[o.value,o.text]));
const softOn = () => $("softchk").checked;
const visN = n => selBroad==="ALL" || n[3]===selBroad;
const visL = l => (softOn() || l[2]!==3) && visN(DATA.nodes[l[0]]) && visN(DATA.nodes[l[1]]);
const SZv = n => n[4];
const query = () => lower($("q").value);
const schoolHint = {
  "건국대학교(글로컬)":"GLOCAL", "동국대학교(WISE)":"WISE",
  "영산대학교(양산)":"Yangsan", "영산대학교(해운대)":"Haeundae"
};
const schoolTitle = e => e.name + (e.name_year?"":" *") + (schoolHint[e.school]?" ("+schoolHint[e.school]+")":"");
const schoolMatches = (e,key) => [schoolTitle(e),e.school,...e.aliases].some(x=>lower(x).includes(lower(key)));
function syncLinks(){
  const params = new URLSearchParams({school:activeSchool.school});
  if(selBroad!=="ALL") params.set("broad", selBroad);
  if(/[가-힣]/.test($("q").value)) params.set("q",$("q").value);
  $("korean").href = "alluvial.html?"+params;
}
async function read(path){
  const response = await fetch(path,{cache:"no-cache"});
  if(!response.ok) throw Error("Network error ("+response.status+").");
  return response;
}
function error(e){
  DATA=null;
  $("results").hidden=true;
  $("notice").textContent="";
  $("err").hidden=false;
  $("err").textContent="Unable to load the chart. "+e.message+" Try reloading this page.";
}
function schools(selected){
  const found = INDEX.schools.filter(e=>schoolMatches(e,$("lookup").value));
  $("num").textContent = "("+found.length+")";
  $("school").replaceChildren(...found.map(e=>new Option(schoolTitle(e)+" · "+e.school,e.school)));
  if(found.some(e=>e.school===selected)) $("school").value=selected;
  if(activeSchool?.school!==$("school").value || !DATA) loadSchool();
}
async function boot(){
  INDEX=await (await read("alluvial-en/_index.json")).json();
  const c=INDEX.counts;
  $("retrieval").textContent="English results retrieved "+INDEX.retrieved.join(", ")+".";
  $("totals").textContent=fmt(INDEX.schools.length)+" university charts across all fields. "+
    fmt(c.active)+" active records include "+fmt(c.unplotted)+" outside the chart. "+
    fmt(c.same_year_code+c.same_year_name+c.same_year_consensus)+" have English names from the requested year, "+
    fmt(c.reference_only)+" have another-year reference and "+fmt(c.unresolved)+" have no matched English name. "+
    fmt(c.inactive)+" inactive records belong to these universities and their charted predecessors. "+
    fmt(c.out_of_scope)+" inactive records under other institutional keys are outside this collection.";
  $("school").onchange=loadSchool;
  $("lookup").oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>schools($("school").value),180);};
  $("broad").onchange=$("softchk").onchange=draw;
  $("q").oninput=search;
  $("changeType").onchange=changeTable;
  $("year").onchange=$("presence").onchange=recordTable;
  $("close").onclick=()=>select(null);
  $("results").addEventListener("click", e=>{
    const t=e.target.closest("[data-goto]");
    if(!t)return;
    const id=+t.dataset.goto;
    if(!visN(DATA.nodes[id])) { $("broad").value="ALL";draw(); }
    select(id);
    center(id);
    $("wrap").focus({preventScroll:true});
    $("wrap").scrollIntoView({block:"start"});
  });
  $("jump").onchange=()=>{
    $("wrap").scrollLeft=POS._yidx[$("jump").value]*COLGAP*zoom();
    $("jump").selectedIndex=0;
  };
  $("year").add(new Option("All years",""));
  INDEX.years.forEach(y=>$("year").add(new Option(y,y)));
  const params=new URLSearchParams(location.search), key=params.get("school");
  if(params.has("broad") && Object.hasOwn(broadNames,params.get("broad"))) $("broad").value=params.get("broad");
  $("q").value=params.get("q")||"";
  const start=INDEX.schools.find(e=>e.school===key) || INDEX.schools.find(e=>schoolMatches(e,key));
  if(!start && key) $("lookup").value=key;
  schools(start?.school);
}
async function loadSchool(){
  const seq=++request;
  DATA=null; $("results").hidden=true; $("err").hidden=true; $("tip").style.display="none";
  const entry=INDEX.schools.find(e=>e.school===$("school").value);
  if(!entry){$("notice").textContent="No university matches. Clear or change the university search.";return;}
  $("notice").textContent="Loading "+entry.name+"…";
  try{
    const [raw,extra]=await Promise.all([read(entry.graph).then(x=>x.arrayBuffer()),read(entry.file).then(x=>x.json())]);
    if(seq!==request)return;
    const graph=JSON.parse(new TextDecoder().decode(raw));
    if(graph.school!==entry.school || extra.school!==entry.school)throw Error("University mismatch.");
    if(crypto.subtle){
      const hash=await crypto.subtle.digest("SHA-256",raw);
      if(Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,"0")).join("")!==extra.sha256)
        throw Error("The graph and its labels belong to different snapshots.");
    }
    if(seq!==request)return;
    DATA=graph; EXTRA=extra; activeSchool=entry;
    byNode=DATA.nodes.map(()=>[]);
    for(const r of EXTRA.rows) if(r[1]!=null)byNode[r[1]].push(r);
    for(const rows of byNode)rows.sort((a,b)=>{
      const rank=r=>(via(r)[2]<3?0:via(r)[2]*10)+(via(r)[0]===DATA.nodes[r[1]][1]?0:4)+via(r)[2];
      return rank(a)-rank(b);
    });
    captions=byNode.map(rows=>english(via(rows[0])));
    $("jump").replaceChildren(new Option("Go to year",""), ...DATA.years.map(y=>new Option(y,y)));
    $("jump").options[0].disabled=true;
    $("jump").selectedIndex=0;
    $("year").value="";
    $("results").hidden=false; $("notice").textContent="";
    $("name").innerHTML=text(schoolTitle(entry))+' <span lang="ko">'+text(entry.school)+'</span>';
    const outside=EXTRA.rows.filter(r=>r[4]&&r[1]==null).length;
    $("scope").textContent="Includes original campus details and status entries. "+
      (outside ? fmt(outside)+" active records have no chart node. " : "")+
      "Open Source for the annual workbook row and matched codes. Selector label "+(entry.name_year?"from "+entry.name_year+".":"translated by the editors.");
    institutionalChanges();
    draw();
  }catch(e){if(seq===request)error(e);}
}
function institutionalChanges(){
  const parts=DATA.bands.map((b,i)=>"<p>Chart connection in "+b.year+" · "+text(EXTRA.bands[i])+" · "+text(b.name)+"</p>");
  const groups=new Map();
  for(const [pred,date,kind,url] of EXTRA.evidence){
    const key=[date,kind,url].join("|");
    if(!groups.has(key))groups.set(key,{date,kind,url,names:[]});
    groups.get(key).names.push(pred);
  }
  for(const {date,kind,url,names} of groups.values()){
    parts.push("<p>"+(kind==="university_merger"?"University merger":"Campus reclassification")+
      " effective "+text(date)+" · "+text(names.join(" + "))+' · <a href="'+text(url)+'">University source (Korean)</a></p>');
  }
  $("mergers").hidden=!parts.length;
  $("events").innerHTML=parts.join("")+"<p>Chart connections follow the annual data. Dates may differ from the effective date. Some predecessors fall outside the chart.</p>";
}
function draw(){
  if(!DATA)return;
  selBroad=$("broad").value;
  changed=new Set(EXTRA.changes.filter(c=>(c[2]==="both"||c[2]==="en")&&(softOn()||c[3]!==3)).map(c=>EXTRA.rows[c[1]][1]));
  const visible=DATA.nodes.filter(visN);
  $("legend").innerHTML=legend.slice(0,4).map(([mask,color,name])=>
    '<span><i class="sw" style="background:var(--'+color+')"></i>'+name+" "+visible.filter(n=>n[5]&mask).length+"</span>").join("")+
    (DATA.bands.length?'<span><i class="sw" style="background:var(--school)"></i>Institutional link</span>':"");
  $("coverage").textContent=DATA.years[0]+"–"+DATA.years[DATA.years.length-1]+" · "+broadNames[selBroad]+" · "+fmt(visible.length)+" nodes · Inferred links and events";
  $("wrap").hidden=!visible.length;
  NB=null;
  layout();render();search();
}
function zoom(){return $("svg").getBoundingClientRect().width/Number($("svg").getAttribute("width"));}
function center(id){
  const p=POS[id],w=$("wrap"),s=zoom();
  w.scrollTo(p.x*s-w.clientWidth/3,(p.y+p.h/2)*s-w.clientHeight/2);
}
function matchRow(r){
  const q=query(), l=via(r);
  return !q || [l[0],english(l),DATA.nodes[r[1]]?.[1]].some(x=>lower(x).includes(q));
}
function search(){
  if(!DATA)return;
  syncLinks();
  const matches=[];
  searchHits=query()?new Set():null;
  if(searchHits)byNode.forEach((rows,i)=>{
    if(!visN(DATA.nodes[i])||!rows.some(matchRow))return;
    matches.push(i);
    if(!searchHits.has(i))lineage(i).forEach(n=>searchHits.add(n));
  });
  select(null);
  if(matches.length)center(matches[0]);
  $("matches").textContent=$("wrap").hidden?"No chart nodes in this field. Check the annual records below.":
    !searchHits?"":matches.length?fmt(matches.length)+" matching nodes. Connected nodes are highlighted.":
    "No matching nodes. Check annual records or change your search.";
  changeTable(); recordTable();
}

// Chart layout and ribbon geometry follow the Korean department viewer.
function hashHue(s){let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))%360;return h;}
function subColor(s){return `hsl(${hashHue(s)},50%,60%)`;}

let POS=null, PPU=1, VYEARS=[], BANDLAY=[];
function layout(){
  const N=DATA.nodes;
  VYEARS=DATA.years; const yidx={}; VYEARS.forEach((y,i)=>yidx[y]=i);
  const bandIds=[...new Set(N.map(n=>n[7]))].sort((a,b)=>a-b);
  // same-band adjacency
  const fwd={},bwd={};
  DATA.links.forEach(l=>{ if(l[4]===1)return; if(!visL(l))return;
    if(N[l[0]][7]!==N[l[1]][7])return;
    (fwd[l[0]]=fwd[l[0]]||[]).push(l[1]); (bwd[l[1]]=bwd[l[1]]||[]).push(l[0]); });
  const xbTargets=new Set(); DATA.links.forEach(l=>{ if(l[4]===1) xbTargets.add(l[1]); });
  // global PPU: tallest band-year column
  const cellSum={};
  N.forEach((n,i)=>{ if(!visN(n))return; const k=n[7]+"|"+n[0]; cellSum[k]=(cellSum[k]||0)+SZv(n); });
  let maxsum=1; for(const k in cellSum) maxsum=Math.max(maxsum,cellSum[k]);
  PPU=Math.max(17, Math.min(34, COLTARGET/maxsum));

  POS={}; BANDLAY=[]; let yBase=PADTOP;
  bandIds.forEach(bid=>{
    const bnodes=N.map((n,i)=>i).filter(i=>visN(N[i]) && N[i][7]===bid);
    if(!bnodes.length){ return; }
    const byear={}; bnodes.forEach(i=>{ (byear[N[i][0]]=byear[N[i][0]]||[]).push(i); });
    const yrs=Object.keys(byear).map(Number).sort((a,b)=>a-b);
    // init order per col
    yrs.forEach(y=>byear[y].sort((a,b)=>(N[a][2]||"").localeCompare(N[b][2]||"")||N[a][1].localeCompare(N[b][1])));
    const ord={}; const reidx=()=>yrs.forEach(y=>byear[y].forEach((id,k)=>ord[id]=k)); reidx();
    const bary=(id,adj)=>{const a=adj[id]; if(!a||!a.length)return null; let s=0,w=0;
      a.forEach(x=>{if(ord[x]===undefined)return; const m=SZv(N[x]); s+=ord[x]*m; w+=m;}); return w?s/w:null;};
    for(let it=0; it<8; it++){ const dir=it%2===0;
      const seq=dir?yrs.slice(1):yrs.slice(0,-1).reverse();
      seq.forEach(y=>{ const adj=dir?bwd:fwd;
        byear[y].sort((a,b)=>{let ka=bary(a,adj),kb=bary(b,adj);
          if(ka===null)ka=ord[a]; if(kb===null)kb=ord[b];
          // band0의 흡수-출신 노드는 컬럼 하단(밴드 경계쪽)으로
          ka+= xbTargets.has(a)?1e6:0; kb+= xbTargets.has(b)?1e6:0;
          return ka-kb;}); reidx(); });
    }
    // assign y within band
    let bandH=0;
    yrs.forEach(y=>{ let yy=yBase; byear[y].forEach(id=>{ const h=Math.max(3,SZv(N[id])*PPU);
      POS[id]={x:PADL+yidx[y]*COLGAP, y:yy, h, band:bid}; yy+=h+GAP; }); bandH=Math.max(bandH,yy-yBase); });
    const meta={bid, y0:yBase, h:bandH, name: bid===0? DATA.school : (DATA.bands[bid-1]?DATA.bands[bid-1].name:""),
                year: bid===0? null : (DATA.bands[bid-1]?DATA.bands[bid-1].year:null),
                cols:byear, yrs};
    BANDLAY.push(meta);
    yBase += bandH + BANDGAP;
  });
  POS._maxH=yBase; POS._yidx=yidx;
}

// ---------- render ----------
function nodeFill(n){ return selBroad==="ALL" ? "var(--node)" : subColor(n[2]); }
function render(){
  const svg=$("svg"); svg.innerHTML=""; const N=DATA.nodes;
  const W=PADL+(VYEARS.length-1)*COLGAP+260, H=POS._maxH+20;
  svg.setAttribute("viewBox",`0 0 ${W} ${H}`); svg.setAttribute("width",W); svg.setAttribute("height",H);
  const heading=el("g",{});
  heading.appendChild(el("rect",{x:0,y:0,width:W,height:46,fill:"var(--gk-surface)"}));
  VYEARS.forEach((y,i)=>{const x=PADL+i*COLGAP;
    let t=el("text",{class:"yearlbl",x:x+NODEW/2,y:22});t.textContent=y;heading.appendChild(t);});
  // band labels + dividers
  BANDLAY.forEach(b=>{ if(b.bid===0)return;
    svg.appendChild(el("line",{class:"banddiv",x1:PADL-40,y1:b.y0-BANDGAP/2,x2:W-20,y2:b.y0-BANDGAP/2}));
    const t=el("text",{class:"bandlbl",x:12,y:b.y0-BANDGAP/2-8});
    t.textContent=`${EXTRA.bands[b.bid-1]} · ${b.name} → ${b.year}`; svg.appendChild(t);});
  // per-band per-year count under header (band0) and small caption
  const b0=BANDLAY.find(b=>b.bid===0);
  if(b0) VYEARS.forEach((y,i)=>{const col=b0.cols[y]||[]; let s=0; col.forEach(id=>s+=SZv(N[id]));
    const c=el("text",{class:"ycount",x:PADL+i*COLGAP+NODEW/2,y:38});
    c.textContent=`${col.length} · ${s}`; heading.appendChild(c);});
  // degrees
  const outs={},ins={};
  DATA.links.forEach(l=>{ if(!visL(l))return;

    (outs[l[0]]=outs[l[0]]||[]).push(l); (ins[l[1]]=ins[l[1]]||[]).push(l); });
  const lg=el("g",{}); svg.appendChild(lg);
  function linkW(l){const A=N[l[0]],B=N[l[1]];
    const oS=SZv(A)/Math.max(1,(outs[l[0]]||[]).length), iS=SZv(B)/Math.max(1,(ins[l[1]]||[]).length);
    return Math.min(oS,iS)*PPU;}
  Object.values(outs).forEach(a=>a.sort((p,q)=>(POS[p[1]]?POS[p[1]].y:0)-(POS[q[1]]?POS[q[1]].y:0)));
  Object.values(ins).forEach(a=>a.sort((p,q)=>(POS[p[0]]?POS[p[0]].y:0)-(POS[q[0]]?POS[q[0]].y:0)));
  const outCur={},inCur={};
  DATA.links.forEach(l=>{
    const xb=l[4]===1;
    if(!visL(l))return;
    const a=POS[l[0]],b=POS[l[1]]; if(!a||!b)return;
    const w=linkW(l);
    if(outCur[l[0]]===undefined)outCur[l[0]]=a.y; if(inCur[l[1]]===undefined)inCur[l[1]]=b.y;
    const y1=outCur[l[0]], y2=inCur[l[1]]; outCur[l[0]]+=w; inCur[l[1]]+=w;
    const x1=a.x+NODEW, x2=b.x, mx=(x1+x2)/2;
    const d=`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2} L${x2},${y2+w} C${mx},${y2+w} ${mx},${y1+w} ${x1},${y1+w} Z`;
    const cross=l[3]===1;
    const col= xb?"var(--school)": l[2]===1?"var(--merge)": l[2]===2?"var(--split)": cross?"var(--gk-icon-primary)": "var(--node)";
    const op= xb?0.5: l[2]===3?0.14: l[2]===0?0.20:0.4;
    const p=el("path",{class:"ribbon",d, fill:col, "fill-opacity":op});
    p.dataset.s=l[0]; p.dataset.t=l[1]; lg.appendChild(p);
  });
  const ng=el("g",{}); svg.appendChild(ng);
  DATA.nodes.forEach((n,i)=>{ const p=POS[i]; if(!p)return; const c=n[5];
    const g=el("g",{}); g.dataset.id=i;
    g.appendChild(el("rect",{x:p.x,y:p.y,width:NODEW,height:p.h,fill:nodeFill(n),rx:2}));
    if(c&1) g.appendChild(el("rect",{x:p.x-2.5,y:p.y,width:2.5,height:p.h,fill:"var(--new)"}));
    if(c&8) g.appendChild(el("rect",{x:p.x+NODEW,y:p.y,width:2.5,height:p.h,fill:"var(--dead)"}));
    if(c&2) g.appendChild(el("rect",{x:p.x-0.6,y:p.y-0.6,width:NODEW+1.2,height:p.h+1.2,fill:"none",stroke:"var(--merge)","stroke-width":1.4,rx:2}));
    if(c&4) g.appendChild(el("rect",{x:p.x-0.6,y:p.y-0.6,width:NODEW+1.2,height:p.h+1.2,fill:"none",stroke:"var(--split)","stroke-width":1.4,rx:2}));
    const big=n[4]>1;
    const name=el("text",{class:"nlabel"+(big?" big":""),x:p.x+NODEW+6,y:p.y+p.h/2});
    const compact=captions[i].replace(/^(Department|Dept\.?|Division|School|Major) of /i,"");
    const prefix=(changed.has(i)?"◆ ":"")+(byNode[i].length>1?"+ ":"")+(selBroad!=="ALL"&&c&16?"↔ ":"");
    name.textContent=shorten(prefix+compact+(compact==="[Other fields]"?" "+n[1]:""),big);
    g.appendChild(name);
    g.addEventListener("mouseenter",e=>showTip(e,i));
    g.addEventListener("mousemove",positionPlotTip);
    g.addEventListener("mouseleave",hideTip);
    g.addEventListener("click",e=>{select(i===pinned?null:i);if(pinned!=null)showTip(e,i);});
    ng.appendChild(g);
  });
  svg.appendChild(heading);
  $("wrap").onscroll=()=>{
    const k=zoom();
    if(k)heading.setAttribute("transform","translate(0 "+$("wrap").scrollTop/k+")");
  };
  $("wrap").dispatchEvent(new Event("chart-render"));
}
function el(tag,attr){const e=document.createElementNS(SVGNS,tag);for(const k in attr)e.setAttribute(k,attr[k]);return e;}
const measure=document.createElement("canvas").getContext("2d");
function shorten(s,big){
  measure.font=(big?"bold ":"")+"13px Arial";
  const limit=COLGAP-NODEW-16;
  if(measure.measureText(s).width<=limit)return s;
  let lo=0,hi=s.length;
  while(lo<hi){
    const mid=Math.ceil((lo+hi)/2);
    if(measure.measureText(s.slice(0,mid)+"…").width<=limit)lo=mid;else hi=mid-1;
  }
  return s.slice(0,lo)+"…";
}
let NB;
function lineage(id){
  if(!NB){
    NB=DATA.nodes.map(()=>[]);
    for(const l of DATA.links)if(visL(l)){NB[l[0]].push(l[1]);NB[l[1]].push(l[0]);}
  }
  const ids=new Set([id]);
  for(const i of ids) NB[i].forEach(x=>ids.add(x));
  return ids;
}
function emphasize(ids){
  $("svg").querySelectorAll("[data-id]").forEach(g=>g.classList.toggle("dim",!!ids&&!ids.has(+g.dataset.id)));
  $("svg").querySelectorAll(".ribbon").forEach(p=>p.classList.toggle("dim",!!ids&&!(ids.has(+p.dataset.s)&&ids.has(+p.dataset.t))));
}
function hideTip(){
  $("tip").style.display="none";
  if(DATA)emphasize(pinned!=null?lineage(pinned):searchHits);
}
function describe(i){
  const n=DATA.nodes[i];
  const faculty=n[8]==null?"Faculty count unknown":n[8]+" full-time faculty"+(n[9]?" (estimated)":"");
  const bits=legend.filter(b=>n[5]&b[0]).map(b=>b[2]);
  return [broadNames[n[3]],field(n[2]),n[4]+" program"+(n[4]>1?"s":""),faculty,...bits,
    changed.has(i)?"English wording changed":""].filter(Boolean).join(" · ");
}
function describeRow(r){
  const l=via(r);
  return text([english(l),l[0],method(l),l[4],campus(l),statusName(r[3])].filter(Boolean).join(" · "));
}
function showTip(e,i){
  const n=DATA.nodes[i], tip=$("tip"), records=byNode[i];
  tip.innerHTML='<div class="d">'+n[0]+" · "+text(n[1])+'</div><div class="m">'+text(describe(i))+"</div>"+
    records.slice(0,2).map(r=>"<p>"+describeRow(r)+"</p>").join("")+
    (records.length>2?"+"+(records.length-2)+" more":"")+
    (pinned===i?"<p>Details below the chart</p>":"");
  tip.style.display="block";positionPlotTip(e);emphasize(lineage(i));
}
function select(i){
  pinned=i;
  $("selection").hidden=i==null;
  hideTip();
  if(i==null)return;
  const n=DATA.nodes[i];
  $("selectedName").textContent=n[0]+" · "+n[1];
  $("detail").textContent=describe(i);
  $("members").innerHTML=byNode[i].map(r=>"<li>"+describeRow(r)+"</li>").join("");
  const links=[];
  for(const [a,b,k,,transfer] of DATA.links){
    if((k===3&&!softOn()) || (a!==i && b!==i))continue;
    const x=a===i?b:a;
    const kind=transfer?"Institutional link":["Continuation","Merge","Split","Tentative"][k];
    links.push('<button type="button" data-goto="'+x+'">'+(x===a?"← ":"→ ")+DATA.nodes[x][0]+" · "+
      text(captions[x])+" · "+kind+(visN(DATA.nodes[x])?"":" · Show all fields")+"</button>");
  }
  $("neighbors").innerHTML=links.join(" ")||"No chart links with these settings.";
}
function table(id,caption,headers,rows,rowHtml){
  const container=$(id), size=40;
  if(!rows.length){container.innerHTML='<p class="pager" role="status">No '+caption.toLowerCase()+' for these filters.</p>';return;}
  container.innerHTML='<div class="pager"><span role="status"></span><button type="button">Previous</button><button type="button">Next</button></div>'+
    '<div tabindex="0" class="scroll" role="region" aria-label="'+caption+'"><table><caption class="sr-only">'+caption+
    "</caption><thead><tr>"+headers.map(s=>'<th scope="col">'+s+"</th>").join("")+"</tr></thead><tbody></tbody></table></div>";
  const [prev,next]=container.querySelectorAll("button");
  function page(start){
    const end=Math.min(rows.length,start+size);
    container.querySelector('[role="status"]').textContent=fmt(start+1)+"–"+fmt(end)+" of "+fmt(rows.length)+" "+caption.toLowerCase();
    prev.hidden=next.hidden=rows.length<=size;
    prev.disabled=!start; next.disabled=end===rows.length;
    prev.onclick=()=>page(start-size);next.onclick=()=>page(end);
    container.querySelector("tbody").innerHTML=rows.slice(start,end).map(r=>"<tr>"+rowHtml(r).map(c=>"<td>"+c+"</td>").join("")+"</tr>").join("");
    container.querySelector(".scroll").scrollTop=0;
  }
  page(0);
}
const inField = r=>selBroad==="ALL"||via(r)[6]===selBroad;
const department = l=>text(english(l))+'<small lang="ko">'+text(l[0])+"</small><small>"+text(method(l))+"</small>";
function changeTable(){
  if(!DATA)return;
  const tag=$("changeType").value;
  const items=EXTRA.changes.filter(([i,j,type,k])=>{
    const a=EXTRA.rows[i],b=EXTRA.rows[j];
    return (!tag||type===tag) && (softOn()||k!==3) && (inField(a)||inField(b)) && (matchRow(a)||matchRow(b));
  });
  table("changeTable","Name changes",["Years","Difference","Earlier record","Later record","Chart"],items,([i,j,type,k,codes])=>{
    const a=EXTRA.rows[i],b=EXTRA.rows[j];
    const note=codes==null?"Code unavailable":codes?"Same code":"Different codes";
    return [a[0]+" → "+b[0],'<b class="delta">'+changes[type]+"</b><small>"+note+(k===3?" · Tentative link":"")+"</small>",
            department(via(a)),department(via(b)),showNode(b[1])];
  });
}
function recordTable(){
  if(!DATA)return;
  const y=$("year").value,p=$("presence").value;
  const items=EXTRA.rows.filter(r=>(!y||r[0]===+y)&&
    (!p||(p==="u"?r[4]&&r[1]==null:r[4]===+p))&&inField(r)&&matchRow(r));
  table("recordTable","Annual records",["Year","Department","Institution & campus","Reported status","Source","Chart"],items,r=>{
    const l=via(r);
    return [r[0],department(l),text(l[5]||"English unavailable")+'<small lang="ko">'+text(l[4])+"</small><small>"+text(campus(l))+"</small>",
      text(statusName(r[3]))+'<small lang="ko">'+text(r[3])+"</small>",
      "<details><summary>Source</summary>Row "+r[5]+"<small>School "+text(l[12]||"—")+"</small><small>Dept. "+text(l[13]||"—")+
      '</small><small lang="ko">'+text(l[11])+"</small><small>"+text(field(l[7]))+"</small></details>",
      r[1]!=null?showNode(r[1]):r[4]?"Outside chart":"Inactive"];
  });
}
boot().catch(error);
