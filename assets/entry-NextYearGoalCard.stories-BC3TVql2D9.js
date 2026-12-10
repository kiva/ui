import{z as Ar,q as l,y as I}from"./entry-vue.esm-bundler-BF-D8Us0jJ.js";import{u as Cr}from"./entry-vue-router-Ct78tv4ctx.js";import{_ as Nr}from"./entry-NextYearGoalCard-DfsoRyFZvW.js";import"./entry-KvButton-BBpw_EPSca.js";import"./entry-KvLoadingSpinner-CBBGEK5RKP.js";import"./entry-_plugin-vue_export-helper-9uN0dvLoeT.js";import"./entry-KvLoadingPlaceholder-CwdZtXbXcL.js";import"./entry-useGoalData-B_fGyo6z9D.js";import"./entry-logFormatter-C3zJjaAqCL.js";import"./entry-myKivaUtils-BGrca31vfE.js";import"./entry-userPreferenceUtils-CND_2oBzoj.js";import"./entry-logReadQueryError-BL2yt7MPC5.js";import"./entry-flssUtils-CvbChVVTMZ.js";import"./entry-loanCardFields-B0P-5lp--W.js";import"./entry-filterConfig-DEAS3GXiOC.js";import"./entry-numberUtils-fsNTpyFeOk.js";import"./entry-numeral-xVHG5DEP0A.js";import"./entry-_commonjsHelpers-Cpj98o6Yn6.js";import"./entry-filterUtils-D-4UasJaYo.js";import"./entry-orderBy-DoJGiSbsDH.js";import"./entry-get-CadldcjCrg.js";import"./entry-isSymbol-5pnFTpIKM9.js";import"./entry-_baseIteratee-CDxluaBz8l.js";import"./entry-keys-L20xH3fuYR.js";import"./entry-useBadgeData-JBYlBZgR3x.js";import"./entry-achievementUtils-BcNszypw35.js";import"./entry-imageUtils-D6MmKkERiK.js";import"./entry-contentfulUtils-jx9FhM09SQ.js";import"./entry-index-Dew-HucFLB.js";import"./entry-tokens-Cdn1heMTVo.js";import"./entry-index-C7qYbrGKZY.js";import"./entry-index-D4S0JsTkt8.js";import"./entry-index-COmIkRYU2t.js";import"./entry-index-BRVyLNfZZN.js";import"./entry-goalCopy-BQjVJ1t-LF.js";import"./entry-get-URTN0AnQsa.js";import"./entry-confetti.module-B5JVzsfHJX.js";import"./entry-goal-signup-illustration-L8wbMIcuoE.js";import"./entry-mdi-DFJvGt_bT4.js";import"./entry-KvMaterialIcon-AdhJXIFmKX.js";import"./entry-KvProgressCircle-k7ys2VQXeY.js";import"./entry-goalInReview-CLeQ1GNmBO.js";import"./entry-dateUtils-BK1I07QHBf.js";import"./entry-index-CN90oFOzzG.js";import"./entry-index-CbPSoDvqj7.js";import"./entry-index-Dqd_Clfzvk.js";import"./entry-stringParserUtils-ltRuUwZbQA.js";import"./entry-index-BjwKhfFwPW.js";import"./entry-index-tAHLmhMYuW.js";import"./entry-_plugin-vue_export-helper-DlAUqK2UKH.js";const Oe={title:"MyKiva/MyKivaNextYearGoalCard",component:Nr},e=(Wr={},{goalDate:_=null}={})=>{const r={loading:!1,...Wr},S=()=>({components:{MyKivaNextYearGoalCard:Nr},setup(){const fr=Cr(),D=Ar(!1);fr.replace({query:_?{goalDate:_}:{}}).finally(()=>{D.value=!0});const Mr=l(()=>{var p;const Y=((p=r==null?void 0:r.userGoal)==null?void 0:p.target)||0,E=(r==null?void 0:r.goalProgress)||0;return Y?Math.min(Math.round(E/Y*100),100):0}),Tr=l(()=>{const{height:Y,width:E,...p}=r;return p}),Or=l(()=>r!=null&&r.height?{height:`${r.height}px`}:{}),Qr=l(()=>({width:`${(r==null?void 0:r.width)||379}px`}));return I("goalData",{getCtaHref:()=>"/lend/filter",getGoalDisplayName:()=>"women",goalProgressPercentage:Mr,setHideGoalCardPreference:()=>Promise.resolve()}),I("$kvTrackEvent",()=>{}),{cardStyle:Or,componentArgs:Tr,routeReady:D,wrapperStyle:Qr}},template:`
            <div :style="wrapperStyle">
                <MyKivaNextYearGoalCard v-if="routeReady" v-bind="componentArgs" :style="cardStyle" />
            </div>
        `});return S.args=r,S},c=e({prevYearLoans:5,userGoal:null}),o=e({prevYearLoans:5,userGoal:null,width:336,height:361}),a=e({prevYearLoans:5,userGoal:null,width:336,height:380}),s=e({prevYearLoans:5,userGoal:null,width:336,height:426}),m=e({prevYearLoans:8,userGoal:{target:10,category:"ID_WOMENS_EQUALITY"},goalProgress:0}),g=e({prevYearLoans:8,userGoal:{target:10,category:"ID_WOMENS_EQUALITY"},goalProgress:2}),u=e({prevYearLoans:8,userGoal:{target:10,category:"ID_WOMENS_EQUALITY"},goalProgress:5}),d=e({prevYearLoans:8,userGoal:{target:10,category:"ID_WOMENS_EQUALITY"},goalProgress:8}),G=e({prevYearLoans:8,userGoal:{target:10,category:"ID_WOMENS_EQUALITY"},goalProgress:10}),y=e({prevYearLoans:100,userGoal:{target:101,category:"ID_WOMENS_EQUALITY"},goalProgress:100}),L=e({prevYearLoans:1e3,userGoal:{target:9089,category:"ID_WOMENS_EQUALITY"},goalProgress:9087}),h=e({prevYearLoans:1e4,userGoal:{target:90890,category:"ID_WOMENS_EQUALITY"},goalProgress:90870}),v={target:10,category:"ID_WOMENS_EQUALITY",dateStarted:"2026-02-01T12:00:00.000Z"},t=e({prevYearLoans:8,userGoal:v,goalProgress:2},{goalDate:"2026-11-15"}),n=e({prevYearLoans:8,userGoal:v,goalProgress:8},{goalDate:"2026-12-31"}),i=e({prevYearLoans:8,userGoal:v,goalProgress:10},{goalDate:"2026-11-15"});var P,U,w;c.parameters={...c.parameters,docs:{...(P=c.parameters)==null?void 0:P.docs,source:{originalSource:`story({
  prevYearLoans: 5,
  userGoal: null
})`,...(w=(U=c.parameters)==null?void 0:U.docs)==null?void 0:w.source}}};var N,W,f,M,T;o.parameters={...o.parameters,docs:{...(N=o.parameters)==null?void 0:N.docs,source:{originalSource:`story({
  prevYearLoans: 5,
  userGoal: null,
  width: 336,
  height: 361
})`,...(f=(W=o.parameters)==null?void 0:W.docs)==null?void 0:f.source},description:{story:"Row as tall as the card itself: the panel keeps its content height.",...(T=(M=o.parameters)==null?void 0:M.docs)==null?void 0:T.description}}};var O,Q,A,C,R;a.parameters={...a.parameters,docs:{...(O=a.parameters)==null?void 0:O.docs,source:{originalSource:`story({
  prevYearLoans: 5,
  userGoal: null,
  width: 336,
  height: 380
})`,...(A=(Q=a.parameters)==null?void 0:Q.docs)==null?void 0:A.source},description:{story:"A slightly taller sibling: the panel grows by that difference.",...(R=(C=a.parameters)==null?void 0:C.docs)==null?void 0:R.description}}};var x,F,H,K,b;s.parameters={...s.parameters,docs:{...(x=s.parameters)==null?void 0:x.docs,source:{originalSource:`story({
  prevYearLoans: 5,
  userGoal: null,
  width: 336,
  height: 426
})`,...(H=(F=s.parameters)==null?void 0:F.docs)==null?void 0:H.source},description:{story:"The tallest row the design covers.",...(b=(K=s.parameters)==null?void 0:K.docs)==null?void 0:b.description}}};var k,$,q;m.parameters={...m.parameters,docs:{...(k=m.parameters)==null?void 0:k.docs,source:{originalSource:`story({
  prevYearLoans: 8,
  userGoal: {
    target: 10,
    category: 'ID_WOMENS_EQUALITY'
  },
  goalProgress: 0
})`,...(q=($=m.parameters)==null?void 0:$.docs)==null?void 0:q.source}}};var z,Z,j;g.parameters={...g.parameters,docs:{...(z=g.parameters)==null?void 0:z.docs,source:{originalSource:`story({
  prevYearLoans: 8,
  userGoal: {
    target: 10,
    category: 'ID_WOMENS_EQUALITY'
  },
  goalProgress: 2
})`,...(j=(Z=g.parameters)==null?void 0:Z.docs)==null?void 0:j.source}}};var B,J,V;u.parameters={...u.parameters,docs:{...(B=u.parameters)==null?void 0:B.docs,source:{originalSource:`story({
  prevYearLoans: 8,
  userGoal: {
    target: 10,
    category: 'ID_WOMENS_EQUALITY'
  },
  goalProgress: 5
})`,...(V=(J=u.parameters)==null?void 0:J.docs)==null?void 0:V.source}}};var X,rr,er;d.parameters={...d.parameters,docs:{...(X=d.parameters)==null?void 0:X.docs,source:{originalSource:`story({
  prevYearLoans: 8,
  userGoal: {
    target: 10,
    category: 'ID_WOMENS_EQUALITY'
  },
  goalProgress: 8
})`,...(er=(rr=d.parameters)==null?void 0:rr.docs)==null?void 0:er.source}}};var or,ar,sr;G.parameters={...G.parameters,docs:{...(or=G.parameters)==null?void 0:or.docs,source:{originalSource:`story({
  prevYearLoans: 8,
  userGoal: {
    target: 10,
    category: 'ID_WOMENS_EQUALITY'
  },
  goalProgress: 10
})`,...(sr=(ar=G.parameters)==null?void 0:ar.docs)==null?void 0:sr.source}}};var tr,nr,ir;y.parameters={...y.parameters,docs:{...(tr=y.parameters)==null?void 0:tr.docs,source:{originalSource:`story({
  prevYearLoans: 100,
  userGoal: {
    target: 101,
    category: 'ID_WOMENS_EQUALITY'
  },
  goalProgress: 100
})`,...(ir=(nr=y.parameters)==null?void 0:nr.docs)==null?void 0:ir.source}}};var pr,lr,cr;L.parameters={...L.parameters,docs:{...(pr=L.parameters)==null?void 0:pr.docs,source:{originalSource:`story({
  prevYearLoans: 1000,
  userGoal: {
    target: 9089,
    category: 'ID_WOMENS_EQUALITY'
  },
  goalProgress: 9087
})`,...(cr=(lr=L.parameters)==null?void 0:lr.docs)==null?void 0:cr.source}}};var mr,gr,ur;h.parameters={...h.parameters,docs:{...(mr=h.parameters)==null?void 0:mr.docs,source:{originalSource:`story({
  prevYearLoans: 10000,
  userGoal: {
    target: 90890,
    category: 'ID_WOMENS_EQUALITY'
  },
  goalProgress: 90870
})`,...(ur=(gr=h.parameters)==null?void 0:gr.docs)==null?void 0:ur.source}}};var dr,Gr,yr,Lr,hr;t.parameters={...t.parameters,docs:{...(dr=t.parameters)==null?void 0:dr.docs,source:{originalSource:`story({
  prevYearLoans: 8,
  userGoal: inWindowGoal,
  goalProgress: 2
}, {
  goalDate: '2026-11-15'
})`,...(yr=(Gr=t.parameters)==null?void 0:Gr.docs)==null?void 0:yr.source},description:{story:'Nov 15 → "47 days left!" under the title.',...(hr=(Lr=t.parameters)==null?void 0:Lr.docs)==null?void 0:hr.description}}};var Yr,vr,_r,Sr,Dr;n.parameters={...n.parameters,docs:{...(Yr=n.parameters)==null?void 0:Yr.docs,source:{originalSource:`story({
  prevYearLoans: 8,
  userGoal: inWindowGoal,
  goalProgress: 8
}, {
  goalDate: '2026-12-31'
})`,...(_r=(vr=n.parameters)==null?void 0:vr.docs)==null?void 0:_r.source},description:{story:'Dec 31 → singular "1 day left!".',...(Dr=(Sr=n.parameters)==null?void 0:Sr.docs)==null?void 0:Dr.description}}};var Er,Ir,Pr,Ur,wr;i.parameters={...i.parameters,docs:{...(Er=i.parameters)==null?void 0:Er.docs,source:{originalSource:`story({
  prevYearLoans: 8,
  userGoal: inWindowGoal,
  goalProgress: 10
}, {
  goalDate: '2026-11-15'
})`,...(Pr=(Ir=i.parameters)==null?void 0:Ir.docs)==null?void 0:Pr.source},description:{story:"Completed goal inside the window → no countdown.",...(wr=(Ur=i.parameters)==null?void 0:Ur.docs)==null?void 0:wr.description}}};const Qe=["Default","NoGoalShortRow","NoGoalMediumRow","NoGoalTallRow","UserGoalWithoutProgress","UserGoalWithProgress","UserGoalWithHalfProgress","UserGoalAlmostCompleted","UserGoalCompleted","ThreeDigitsGoalLoans","FourDigitsGoalLoans","FiveDigitsGoalLoans","UserGoalDaysLeft","UserGoalLastDayLeft","UserGoalCompletedInWindow"];export{c as Default,h as FiveDigitsGoalLoans,L as FourDigitsGoalLoans,a as NoGoalMediumRow,o as NoGoalShortRow,s as NoGoalTallRow,y as ThreeDigitsGoalLoans,d as UserGoalAlmostCompleted,G as UserGoalCompleted,i as UserGoalCompletedInWindow,t as UserGoalDaysLeft,n as UserGoalLastDayLeft,u as UserGoalWithHalfProgress,g as UserGoalWithProgress,m as UserGoalWithoutProgress,Qe as __namedExportsOrder,Oe as default};
