/* api.js — Google スプレッドシート（Apps Script）とのやりとり。
   GAS_URL が空なら、同じ動きを localStorage で再現する「デモモード」。 */
(function(){
'use strict';
const URL_=()=>(window.GAS_URL||'').trim();
const demo=()=>!URL_();

/* --- GAS: POST は Content-Type を付けない（text/plain 扱い）ので、プリフライト無しで送れる --- */
async function post(body){
  const r=await fetch(URL_(),{method:'POST',body:JSON.stringify(body),redirect:'follow'});
  if(!r.ok)throw new Error('HTTP '+r.status);
  const j=await r.json();if(!j.ok)throw new Error(j.error||'error');return j;
}
async function get(params){
  const q=new URLSearchParams(params).toString();
  const r=await fetch(URL_()+'?'+q,{redirect:'follow'});
  if(!r.ok)throw new Error('HTTP '+r.status);
  const j=await r.json();if(!j.ok)throw new Error(j.error||'error');return j;
}

/* --- デモモード（localStorage） --- */
const LS={get:k=>{try{return JSON.parse(localStorage.getItem('emoexp_'+k)||'[]')}catch(e){return[]}},
          set:(k,v)=>localStorage.setItem('emoexp_'+k,JSON.stringify(v))};
const now=()=>new Date().toISOString();
const mock={
  config(b){const id=b.id;const c=LS.get('configs');const hit=id?c.find(x=>x.id===id):c[c.length-1];if(!hit)throw new Error(id?'設定が見つかりません: '+id:'まだ実験設定が保存されていません');return {ok:true,config:hit.config}},
  saveConfig(b){const c=LS.get('configs');const id=b.config.id||('C'+Date.now().toString(36));const cfg={...b.config,id,savedAt:now()};c.push({id,savedAt:cfg.savedAt,name:cfg.name,config:cfg});LS.set('configs',c);return {ok:true,id}},
  listConfigs(){return {ok:true,configs:LS.get('configs').slice().reverse()}},
  submit(b){
    if(b.kind==='session'){const s=LS.get('sessions');s.push({...b.session,timestamp:now()});LS.set('sessions',s)}
    if(b.kind==='block'){const t=LS.get('trials');b.trials.forEach(r=>t.push({...r,timestamp:now()}));LS.set('trials',t);
      const g=LS.get('generated');g.push({...b.generated,timestamp:now()});LS.set('generated',g)}
    return {ok:true}},
  query(b){
    if(b.type==='summary'){const g=LS.get('generated'),m={};g.forEach(r=>{const k=r.robot+'|'+r.emotion;m[k]=(m[k]||0)+1});return {ok:true,summary:m,sessions:LS.get('sessions').length}}
    const rows=LS.get(b.type).filter(r=>(!b.robot||r.robot===b.robot)&&(!b.emotion||r.emotion===b.emotion));return {ok:true,rows}},
  checkKey(){return {ok:true}}
};
async function call(action,body={}){
  if(demo()){await new Promise(r=>setTimeout(r,80));return mock[action](body)}
  if(action==='config')return get({action:'config',id:body.id||''});
  return post({action,...body});
}
window.API={
  demo,
  getConfig:id=>call('config',{id}).then(j=>j.config),
  saveConfig:(key,config)=>call('saveConfig',{key,config}),
  listConfigs:key=>call('listConfigs',{key}).then(j=>j.configs),
  submit:payload=>call('submit',payload),
  query:(key,q)=>call('query',{key,...q}),
  checkKey:key=>call('checkKey',{key})
};
})();
