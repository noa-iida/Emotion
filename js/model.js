/* model.js — 刺激の選び方（ラテン超方格）と評価関数の推定（リッジ回帰）・最適点探索
   元のプログラムの式をそのまま、パラメータ数 D を引数で受け取る形にしたもの。 */
(function(){
'use strict';
const rnd=()=>Math.random();
function gauss(){let u=0,v=0;while(!u)u=rnd();while(!v)v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
const clip=v=>Math.min(1,Math.max(0,v));
function lhs(n,D){ // 各次元を n 等分し、どの区間からも1つずつ選ぶ（空間を均等に探索）
  const cols=[...Array(D)].map(()=>{const a=[...Array(n).keys()].map(i=>(i+rnd())/n);for(let i=n-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a});
  return [...Array(n).keys()].map(i=>cols.map(c=>c[i]));
}
const feat=x=>{const z=x.map(v=>(v-0.5)*2);return z.concat(z.map(v=>v*v-1/3))};
function solve(A,b){const n=b.length,M=A.map((r,i)=>[...r,b[i]]);
  for(let c=0;c<n;c++){let m=c;for(let r=c+1;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[m][c]))m=r;[M[c],M[m]]=[M[m],M[c]];
    for(let r=0;r<n;r++){if(r===c)continue;const f=M[r][c]/M[c][c];for(let k=c;k<=n;k++)M[r][k]-=f*M[c][k]}}
  return M.map((r,i)=>r[n]/r[i])}
function fit(data,lam=2){ // data: [{x:[...], r:評価}]
  const D=data[0].x.length;
  const X=data.map(d=>feat(d.x)),y=data.map(d=>d.r),my=y.reduce((a,b)=>a+b,0)/y.length,F=X[0].length;
  const A=[...Array(F)].map((_,i)=>[...Array(F)].map((_,j)=>X.reduce((s,r)=>s+r[i]*r[j],0)+(i===j?lam*(i<D?1:2):0)));
  const b=[...Array(F)].map((_,i)=>X.reduce((s,r,k)=>s+r[i]*(y[k]-my),0));
  const w=solve(A,b);
  const pred=x=>{const f=feat(x);return my+f.reduce((s,v,i)=>s+v*w[i],0)};
  const ss=y.reduce((s,v)=>s+(v-my)**2,0),se=data.reduce((s,d)=>s+(d.r-pred(d.x))**2,0);
  return {w,my,pred,r2:ss>0?1-se/ss:0};
}
function optimum(data,m){ // 予測評価が高く、かつ実際に高評価だった刺激から離れすぎない点
  const D=data[0].x.length;
  const top=[...data].sort((a,b)=>b.r-a.r).slice(0,5);
  const score=x=>{let dmin=1e9;for(const t of top){let d=0;for(let i=0;i<D;i++)d+=(x[i]-t.x[i])**2;dmin=Math.min(dmin,d)}return m.pred(x)-0.3*dmin};
  let best=top[0].x.slice(),bs=score(best);
  for(let n=0;n<3000;n++){const base=n%2?top[n%top.length].x:null;const x=base?base.map(v=>clip(v+gauss()*0.25)):[...Array(D)].map(rnd);const s=score(x);if(s>bs){bs=s;best=x}}
  for(const st of [0.1,0.05,0.02])for(let pass=0;pass<3;pass++)for(let i=0;i<D;i++)for(const sg of [-1,1]){const x=best.slice();x[i]=clip(x[i]+sg*st);const s=score(x);if(s>bs){bs=s;best=x}}
  return best;
}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
window.MD={gauss,clip,lhs,fit,optimum,shuffle};
})();
