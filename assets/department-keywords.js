/* Korean trend tokens and English search equivalents. These are queries, not official translations. */
(() => {
  'use strict';
  const lexicon = `
AI|artificial intelligence;AI
ICT|information and communication technology;ICT
IT|information technology;IT
K|K
SW|software;SW
가정교육|home economics education
간호|nursing
개발|development
건강|health
건설|construction
건축|architecture;architectural
건축학|architecture
게임|game
경기|sport
경영|management;business administration
경영학|business administration;management
경제|economics
경제학|economics
경찰|police
경호|security
골프|golf
공간|space;spatial
공공|public
공연|performing arts;performance
공예|craft
공학|engineering
관광|tourism
관리|management
관현악|orchestral;orchestra
광고|advertising;advertisement
광학|optics;optical
교육|education
교육원|education institute;training institute
교통|transportation;traffic
교회|church
구조|structural;structure;rescue
국악|Korean traditional music
국어|Korean language
국어국문|Korean language and literature
국제|international
군사학|military science
글로벌|global
금속|metal;metallurgy
금융|finance;financial
기계|mechanical;machinery
기독교|Christian
기술|technology;technical
기악|instrumental music
나노|nano
대체|alternative
데이터|data
데이터 사이언스|data science
도시|urban
독어|German
동물|animal
동양화|oriental painting
드론|drone
디자인|design
디지털|digital
레저|leisure
로봇|robotics;robot
만화|cartoon;comics
매니지먼트|management
멀티미디어|multimedia
메디컬|medical
메이크업|makeup;make-up
메카트로닉스공학|mechatronics engineering
모빌리티|mobility
무도|martial arts
무역|trade
무용|dance
문예|creative writing;literary arts
문헌|library;literature
문화|culture;cultural
문화학|cultural studies
물류|logistics
물리학|physics
물리교육|physics education;physical science education
물리치료|physical therapy;physiotherapy
체육교육|physical education
뮤지컬|musical
뮤직|music
미디어|media
미래|future
미술|fine arts;art
미용|cosmetology;beauty
바이오|bio
반도체|semiconductor
반려동물|companion animal;pet
방사선|radiology;radiological;radiation
방송|broadcasting;broadcast
방재|disaster prevention
배터리|battery
법학|law
베이커리|bakery
병리학|pathology
보건|health
보안|security
복지|welfare
본과|medicine;dentistry;veterinary medicine
부동산|real estate
부품|components;parts
분자|molecular;molecule
뷰티|beauty
비즈니스|business
빅데이터|big data
사이버|cyber
사진|photography
사학|history
산림|forest;forestry
산업|industrial;industry
상담|counseling;counselling
생명|life science;bio
생물|biology;biological
생물학|biology
생활|living;human ecology
서비스|service
서양화|western painting
설계|design
섬유|textile;fiber
성악|vocal music;voice
세무|taxation;tax
소방|fire
소재|materials;material
소프트웨어|software
수산|fisheries;fishery
수의예|pre-veterinary;preveterinary
수의학|veterinary medicine
수학|mathematics;mathematical
스마트|smart
스포츠|sports;sport
시각|visual
시스템|system
식물|plant
식품|food
신학|theology;theological
실내|interior
실용|applied;practical
심리|psychology;psychological
아동|child
아트|art
안경|optometry;ophthalmic optics
안전|safety
애니메이션|animation
약학|pharmacy;pharmaceutical
어문|language and literature
어문학|language and literature
언론|journalism;mass communication
언어|language;linguistics
에너지|energy
엔터테인먼트|entertainment
역사|history;historical
연극|theater;theatre
연기|acting
영문학|English literature
영상|film;image;video
영양|nutrition
영양학|nutrition
영어|English
영화|film;cinema
예과|pre-medical;premedical;pre-dentistry;pre-veterinary
예체능|arts and sports;arts and physical education
외교|diplomacy;diplomatic
외국어|foreign language
외식|food service;foodservice;restaurant
우주|space;aerospace
운동|exercise;sport
운항|flight;navigation
원예|horticulture;horticultural
웹툰|webtoon
위생|hygiene
유아|early childhood
윤리|ethics;ethical
융합|convergence;convergent;interdisciplinary
음악|music
응급|emergency
응용|applied
의료|medical;healthcare;health care
의류|clothing;apparel
의약|pharmaceutical;medical and pharmaceutical
의예|pre-medical;premedical;pre-medicine
의학|medicine;medical
인공지능|artificial intelligence;AI
인재|talent;human resources
일문|Japanese literature
일본|Japan;Japanese
일어|Japanese
임상|clinical
자동차|automotive;automobile
자원|resource
작곡|composition
작업|occupational
재료|materials;material
재활|rehabilitation
전기|electrical;electric
전자|electronic
정보|information
정보학|informatics;information science
정비|maintenance
정치|political;politics
제빵|baking;bakery
제약|pharmaceutical
제어|control
제작|production
조경|landscape
조리|culinary;cooking
조선|shipbuilding;naval architecture
조소|sculpture
조형|formative arts;plastic arts
주얼리|jewelry;jewellery
중국|China;Chinese
중국어|Chinese
중문|Chinese literature
중어|Chinese
지구|earth
지능|intelligence;intelligent
지도|coaching;guidance
지리|geography;geographical
지역|regional;area studies
창업|entrepreneurship;startup
창의|creative;creativity
창작|creative;creation
천문|astronomy;astronomical
철도|railway;railroad
첨단|advanced
청소년|youth;adolescent
체육학|sports science;physical education
초등|elementary;primary education
축구|football;soccer
치료|therapy;therapeutics
치의학|dentistry;dental medicine
커뮤니케이션|communication
커뮤니케이션학|communication
컴퓨터|computer;computing
케어|care
콘텐츠|content
태권도|taekwondo
토목|civil engineering
통계|statistics;statistical
통계학|statistics;statistical
통상|international trade;commerce
통신|communication;telecommunication
특수|special
패션|fashion
평생|lifelong
푸드|food
피아노|piano
학제|interdisciplinary
한국|Korea;Korean
한국어|Korean language
한국학|Korean studies
한국화|Korean painting
한의|Korean medicine;oriental medicine
한의학|Korean medicine;oriental medicine
항공|aviation;aerospace;aeronautical
해양|marine;ocean;maritime
행정|administration;administrative
행정학|public administration
헤어|hair
헬스|health
헬스케어|healthcare;health care
현대|modern;contemporary
호텔|hotel
홍보|public relations
화공|chemical engineering
화장품|cosmetic
화학|chemistry;chemical
환경|environment
회계|accounting;accountancy
회계학|accounting;accountancy
회화|painting;conversation
양자|quantum
신소재|advanced materials;new materials
생명공학|biotechnology;biological engineering
인문|humanities
`;
  const clean = s => String(s || '').normalize('NFKC').toLowerCase().replace(/[\s·ㆍ・‧∙-]/gu,'');
  const entries = lexicon.trim().split('\n').map(line=>{
    const [ko, en] = line.split('|');
    return {ko, en:en.split(';')};
  });
  const byKo = new Map(entries.map(o=>[clean(o.ko),o]));
  const protectedKeys = new Set(['체육교육','물리학','물리치료','물리교육']);
  const byEn = new Map();
  for (const entry of entries) for(const term of entry.en){
    if (!byEn.has(clean(term)) || protectedKeys.has(entry.ko)) byEn.set(clean(term),entry);
  }
  byKo.set('물리',byKo.get('물리학'));
  const resolve = s => byKo.get(clean(s)) || byEn.get(clean(s));
  const get = s => byKo.get(clean(s));
  function koreanTags(name){
    let s=clean(name);
    const tags=new Set();
    for(const k of ['물리치료','물리교육','체육교육']){
      if(s.includes(k)){tags.add(k);s=s.replaceAll(k,'');}
    }
    if(s.includes('물리'))tags.add('물리학');
    return tags;
  }
  function englishTags(name){
    let s=clean(name);
    const tags=new Set();
    const patterns=[['물리치료',/physicaltherap(?:y|ist)|physiotherap(?:y|ist)/g],
      ['물리교육',/physicseducation|physicalscienceeducatio(?:n)?|physcialscienceeducation|educationofphysics/g],
      ['체육교육',/physicaleducation/g]];
    for(const [key,re] of patterns){
      s=s.replace(re,()=>{tags.add(key);return '';});
    }
    if(s.includes('physics'))tags.add('물리학');
    return tags;
  }
  function matches(raw, ko, en, side, choice){
    const entry=choice || resolve(raw);
    if(entry && protectedKeys.has(entry.ko)){
      const kor=koreanTags(ko);
      if(!side)return kor.has(entry.ko);
      // A contradictory official translation stays visible in the source record.
      // It does not turn a Korean physics-education program into sport education.
      if(entry.ko==='체육교육' && !kor.has('체육교육') && clean(ko).includes('재활')) return false;
      return (!kor.size || kor.has(entry.ko)) && englishTags(en).has(entry.ko);
    }
    if(entry && entry.ko==='치료'){
      if(!side)return clean(ko).replaceAll('물리치료','').includes('치료');
      return /therapy|therapeutics/.test(clean(en).replace(/physicaltherap(?:y|ist)|physiotherap(?:y|ist)/g,''));
    }
    if(!side) return clean(ko).includes(clean(entry ? entry.ko : raw));
    return (entry ? entry.en : [raw]).some(word=>{
      if(/^[A-Z]{1,3}$/.test(word)){
        return new RegExp('(?:^|[^a-z0-9])'+word+'(?:$|[^a-z0-9])','i').test(en);
      }
      return clean(en).includes(clean(word));
    });
  }
  function url(path,term,tab){
    const page=new URL(path,location.href);
    if(term)page.searchParams.set('keyword',term);
    if(tab)page.hash=tab;
    return page.href;
  }
  const api={entries,resolve,get,matches,url};
  if(typeof module!=='undefined' && module.exports)module.exports=api;
  if(typeof window!=='undefined')window.DepartmentKeywords=api;
})();
