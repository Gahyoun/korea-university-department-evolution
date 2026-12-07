// Run after make viz, or against the tracked GitHub Pages files with node build/check_keyword_queries.cjs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = process.argv[2] || path.join(__dirname, '..');
const dictionary = require(path.join(base, 'assets/department-keywords.js'));
const names = JSON.parse(fs.readFileSync(path.join(base, 'alignment-names.json'), 'utf8'));
const html = fs.readFileSync(path.join(base, 'keywords.html'), 'utf8');
const trend = JSON.parse(html.match(/^const PAYLOAD=(.*);$/m)[1]);
const pairs = names.annual.map(r => [names.labels[r[3]], names.labels[r[4]]]);
const fields = ['체육교육','물리교육','물리학','물리치료'];
for (const key of Object.keys(trend.examples)) assert.ok(dictionary.get(key), key);
function check(ko, en, key, side, expected){
  assert.equal(dictionary.matches(key, ko, en, side), expected, [ko,en,key,side].join(' | '));
}
const therapy = pairs.find(([ko,en]) => ko === '물리치료학과' && /physical therapy/i.test(en));
const nanophysics = pairs.find(([ko,en]) => ko.includes('나노') && ko.includes('물리') && /physics/i.test(en));
const education = pairs.find(([ko,en]) => ko.includes('물리교육') && /physics education/i.test(en));
const wrongTranslation = pairs.find(([ko,en]) => ko.includes('물리교육') && /physical education/i.test(en));
const rehab = pairs.find(([ko,en]) => ko.includes('재활') && /physical education/i.test(en));
for (const pair of [therapy,nanophysics,education,wrongTranslation,rehab]) assert.ok(pair);
for (const [pair,expected] of [[therapy,'물리치료'],[nanophysics,'물리학'],[education,'물리교육']]){
  for (const key of fields) for (const side of [0,1]) check(...pair,key,side,key===expected);
}
for (const key of fields) check(...wrongTranslation,key,1,false);
check(...wrongTranslation,'물리교육',0,true);
check(...rehab,'체육교육',1,false);
for (const side of [0,1]) check(...therapy,'치료',side,false);
assert.equal(dictionary.resolve('Physiotherapy').ko,'물리치료');
check(therapy[0],'Department of Physiotherapy','물리치료',1,true);
assert.equal(dictionary.resolve('physical education').ko,'체육교육');
assert.equal(dictionary.resolve('physics').ko,'물리학');
assert.equal(dictionary.resolve('물리').ko,'물리학');
for (const key of fields){
  const exp = trend.examples[key];
  assert.ok(exp.length>0 && exp.every(name => dictionary.matches(key,name,'',0)),key);
}
assert.deepEqual(trend.examples['물리치료'],['물리치료학과']);
assert.ok(!trend.examples['치료'].includes('물리치료학과'));
assert.ok(!Object.hasOwn(trend.examples,'물리'));
assert.ok(trend.data.ALL.act['체육교육'].every(n => n>0));
function totals(key,side){
  const out=trend.years.map(()=>0);
  for(const r of names.annual){
    if(!r[3+side] || !dictionary.matches(key,names.labels[r[3]],names.labels[r[4]],side))continue;
    out.forEach((n,i)=>out[i]+=r[5+i]);
  }
  return out;
}
assert.deepEqual(totals('물리치료',0),trend.data.ALL.act['물리치료']);
assert.ok(totals('체육교육',0).every(n=>n===0));
assert.ok(totals('체육교육',1).every(n=>n===0));
assert.ok(['신소재','생명공학'].every(k=>trend.data.ALL.act[k].every(n=>n>0)));
console.log('Passed Korean and English inclusion, exclusion, trend dictionary and observed 13-year counts.');
