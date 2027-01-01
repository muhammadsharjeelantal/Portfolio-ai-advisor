"use strict";
// Run from repository root: node docs/test.js
if(typeof require!=="undefined"){require("./data.js");require("./engine.js");}
(function(){
 const data=globalThis.HELIOS_DATA, p={risk:"medium",preferred:[],excluded:[],dividend:false,target:.30,maxWeight:.30,minHoldings:4};
 function check(c,msg){if(!c)throw Error(msg);}
 const all=Helios.compare(data,p),scores=all.rows;
 check(scores.length===15,"15 stocks");
 check(scores[0].ticker==="FFC"&&scores[0].score===80.21,"reference FFC score");
 check(scores[1].ticker==="ENGRO"&&scores[1].score===64.78,"reference ENGRO score");
 const equal=scores.map(()=>1/15),m=Helios.problem(data,p,scores).metrics(equal);
 const expected=data.rows.reduce((s,r)=>s+r.exp_annual_return,0)/15;
 const varRef=data.cov.flat().reduce((a,b)=>a+b,0)/225;
 check(Math.abs(m.historicalReturn-expected)<1e-12,"weighted return");
 check(Math.abs(m.vol-Math.sqrt(varRef))<1e-12,"variance");
 for(const x of [all,Helios.compare(data,{...p,risk:"low",excluded:["Banking","Cement"],maxWeight:.20,minHoldings:5,preferred:["Fertilizer"]}),Helios.compare(data,{...p,risk:"high",dividend:true,excluded:[...new Set(data.rows.map(r=>r.sector))].filter(s=>s!=="Technology")})]){
  for(const method of [x.hill,x.anneal]){
    check(method.weights.every(w=>w>=-1e-12),"nonnegative weights");
    check(Math.abs(method.weights.reduce((s,w)=>s+w,0)-1)<1e-9,"simplex");
    check(Number.isFinite(method.metrics.utility),"finite utility");
    check(method.history.every((v,i,h)=>i===0||v>=h[i-1]-1e-12),"monotonic best history");
  }
 }
 const low=Helios.compare(data,{...p,risk:"low",excluded:["Banking","Cement"]});
 check(low.rows.every(r=>!["Banking","Cement"].includes(r.sector))&&low.rows.length===10,"sector exclusion");
 check(all.best.metrics.utility!==low.best.metrics.utility,"adjustable scenario");
 const single=Helios.compare(data,{...p,excluded:[...new Set(data.rows.map(r=>r.sector))].filter(s=>s!=="Technology")});
 check(single.rows.length===1&&single.best.weights[0]===1&&single.best.metrics.penalty>0,"single stock penalties");
 let threw=false;try{Helios.compare(data,{...p,excluded:[...new Set(data.rows.map(r=>r.sector))]})}catch(e){threw=true}check(threw,"empty universe error");
 check(Helios.compare(data,p).best.metrics.utility===all.best.metrics.utility,"seed reproducibility");
 console.log("PASS: reference scores, weighted return, covariance, simplex, exclusion, adjustable profiles, convergence, one/zero-stock edge cases, deterministic seed.");
})();
