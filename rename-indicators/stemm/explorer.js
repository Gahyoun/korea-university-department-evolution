"use strict";
const groups = {national:"전국",stemm_field:"STEMM 계열",mid:"중계열",sub:"소계열",capital_area:"수도권 여부",region:"시·도",school:"대학별",establishment:"설립 구분",school_type:"학교 유형",school_size:"학교 규모",department_places:"학과 모집 규모",broad:"공시 대계열",year:"기준연도"};
const el = id => document.getElementById(id);
const fmt = new Intl.NumberFormat("ko-KR");
const num = n => n == null ? "—" : n.toFixed(3).replace("-", "−");
const int = n => n == null ? "—" : fmt.format(n);
let dataset;
function render() {
  const unit = el("unit").value, group = el("group").value;
  const needle = el("search").value.trim().toLocaleLowerCase();
  const metrics = dataset.results[unit].filter(x => x.group === group && x.target === el("target").value && x.metric === el("metric").value);
  const byLabel = new Map(metrics.map(x => [x.label, x]));
  const labels = dataset.labels[group].filter(label => label.toLocaleLowerCase().includes(needle));
  const mode = el("order").value;
  if (mode !== "label") labels.sort((a,b) => {
    const x=byLabel.get(a)?.rho, y=byLabel.get(b)?.rho;
    if(x == null) return y == null ? 0 : 1;
    if(y == null) return -1;
    return mode === "low" ? x-y : y-x;
  });
  const rows = document.createDocumentFragment();
  let valid=0;
  for(const label of labels){
    const v=byLabel.get(label);
    const tr=document.createElement("tr");
    const th=document.createElement("th"); th.scope="row"; th.textContent=label; tr.append(th);
    const fields = v ? [int(v.n),num(v.rho),num(v.rho_lo)+" ~ "+num(v.rho_hi),v.rho_q==null?"—":v.rho_q<.001?"< 0.001":num(v.rho_q)] : ["—","—","추정 자료 부족","—"];
    if(v) valid++;
    for(const field of fields){const td=document.createElement("td"); td.textContent=field; tr.append(td);}
    rows.append(tr);
  }
  el("data").replaceChildren(rows);
  el("n-label").textContent = unit === "annual" ? "학과·연도" : "학과 계보";
  el("status").textContent = labels.length ? "선택 조건에 해당하는 집단 "+int(labels.length)+"개 중 "+int(valid)+"개의 추정치를 표시합니다." : "검색 결과가 없습니다.";
}
for(const [value,text] of Object.entries(groups)){ const opt=new Option(text,value);el("group").add(opt); }
el("group").value="stemm_field";
fetch("explorer.json").then(response=>{if(!response.ok) throw new Error(String(response.status)); return response.json();}).then(data=>{
  dataset=data;
  for(const id of ["unit","group","metric","target","order","search"]){el(id).addEventListener(id==="search"?"input":"change",render);}
  render();
}).catch(()=>{el("status").textContent="표를 불러오지 못했습니다. 아래 CSV 파일에서 결과를 확인할 수 있습니다.";});
