import{z as Rr,q as l,y as I}from"./entry-vue.esm-bundler-DCnEiam4xW.js";import{u as xr}from"./entry-vue-router-ykhWSPeYo1.js";import{_ as Nr}from"./entry-NextYearGoalCard-B77Y3qECdr.js";import"./entry-KvButton-fT1As6oPmi.js";import"./entry-KvLoadingSpinner-CR1yYP-zcG.js";import"./entry-_plugin-vue_export-helper-9uN0dvLoeT.js";import"./entry-KvLoadingPlaceholder-CKa9THuikD.js";import"./entry-useGoalData-ByqErv9Qwc.js";import"./entry-logFormatter-C3zJjaAqCL.js";import"./entry-myKivaUtils-Dz0V3T7G1o.js";import"./entry-userPreferenceUtils-CND_2oBzoj.js";import"./entry-logReadQueryError-BL2yt7MPC5.js";import"./entry-useGoalNow-DgWEv3g4fb.js";import"./entry-flssUtils-CJXm0tcfYf.js";import"./entry-loanCardFields-B0P-5lp--W.js";import"./entry-filterConfig-DlkrYLxoOg.js";import"./entry-numberUtils-BPrMFnunTW.js";import"./entry-numeral-xVHG5DEP0A.js";import"./entry-_commonjsHelpers-Cpj98o6Yn6.js";import"./entry-filterUtils-D-4UasJaYo.js";import"./entry-orderBy-DoJGiSbsDH.js";import"./entry-get-CadldcjCrg.js";import"./entry-isSymbol-5pnFTpIKM9.js";import"./entry-_baseIteratee-CDxluaBz8l.js";import"./entry-keys-L20xH3fuYR.js";import"./entry-useBadgeData-TI4odw_xzX.js";import"./entry-achievementUtils-BcNszypw35.js";import"./entry-imageUtils-D6MmKkERiK.js";import"./entry-contentfulUtils-jx9FhM09SQ.js";import"./entry-index-Dew-HucFLB.js";import"./entry-tokens-Cdn1heMTVo.js";import"./entry-index-C7qYbrGKZY.js";import"./entry-index-D4S0JsTkt8.js";import"./entry-index-COmIkRYU2t.js";import"./entry-index-BRVyLNfZZN.js";import"./entry-goalCopy-BjRiqf5E_r.js";import"./entry-experimentUtils-D2GPpobLuj.js";import"./entry-settingsUtils-DmiCd-vQln.js";import"./entry-get-URTN0AnQsa.js";import"./entry-confetti.module-B5JVzsfHJX.js";import"./entry-goal-signup-illustration-BW4Q4id2Su.js";import"./entry-mdi-CcnOEUJzYu.js";import"./entry-KvMaterialIcon-BJZqH2yK35.js";import"./entry-KvProgressCircle-DONGRA71MH.js";import"./entry-goalInReview-B4jtV5hv1f.js";import"./entry-dateUtils-BK1I07QHBf.js";import"./entry-index-CN90oFOzzG.js";import"./entry-index-CbPSoDvqj7.js";import"./entry-index-Dqd_Clfzvk.js";import"./entry-stringParserUtils-ltRuUwZbQA.js";import"./entry-index-BjwKhfFwPW.js";import"./entry-index-tAHLmhMYuW.js";import"./entry-_plugin-vue_export-helper-DlAUqK2UKH.js";import"./entry-annual-goal-flag-DAYn5GINyK.js";const be={title:"MyKiva/MyKivaNextYearGoalCard",component:Nr,argTypes:{showPill:{control:"boolean"},layout:{control:"select",options:["stacked","responsive"]},width:{control:"number"}}},r=(Wr={},{goalDate:_=null}={})=>{const fr={loading:!1,...Wr},S=e=>({components:{MyKivaNextYearGoalCard:Nr},setup(){const Mr=xr(),D=Rr(!1);Mr.replace({query:_?{goalDate:_}:{}}).finally(()=>{D.value=!0});const Tr=l(()=>{var p;const v=((p=e==null?void 0:e.userGoal)==null?void 0:p.target)||0,E=(e==null?void 0:e.goalProgress)||0;return v?Math.min(Math.round(E/v*100),100):0}),Or=l(()=>{const{height:v,width:E,...p}=e;return p}),Qr=l(()=>e!=null&&e.height?{height:`${e.height}px`}:{}),Cr=l(()=>({width:`${(e==null?void 0:e.width)||379}px`}));return I("goalData",{getCtaHref:()=>"/lend/filter",getGoalDisplayName:()=>"women",goalProgressPercentage:Tr,setHideGoalCardPreference:()=>Promise.resolve()}),I("$kvTrackEvent",()=>{}),{cardStyle:Qr,componentArgs:Or,routeReady:D,wrapperStyle:Cr}},template:`
            <div :style="wrapperStyle">
                <MyKivaNextYearGoalCard v-if="routeReady" v-bind="componentArgs" :style="cardStyle" />
            </div>
        `});return S.args=fr,S},c=r({prevYearLoans:5,userGoal:null}),o=r({prevYearLoans:5,userGoal:null,width:336,height:361}),a=r({prevYearLoans:5,userGoal:null,width:336,height:380}),s=r({prevYearLoans:5,userGoal:null,width:336,height:426}),m=r({prevYearLoans:8,userGoal:{target:10,category:"ID_WOMENS_EQUALITY"},goalProgress:0}),g=r({prevYearLoans:8,userGoal:{target:10,category:"ID_WOMENS_EQUALITY"},goalProgress:2}),d=r({prevYearLoans:8,userGoal:{target:10,category:"ID_WOMENS_EQUALITY"},goalProgress:5}),u=r({prevYearLoans:8,userGoal:{target:10,category:"ID_WOMENS_EQUALITY"},goalProgress:8}),G=r({prevYearLoans:8,userGoal:{target:10,category:"ID_WOMENS_EQUALITY"},goalProgress:10}),L=r({prevYearLoans:100,userGoal:{target:101,category:"ID_WOMENS_EQUALITY"},goalProgress:100}),h=r({prevYearLoans:1e3,userGoal:{target:9089,category:"ID_WOMENS_EQUALITY"},goalProgress:9087}),Y=r({prevYearLoans:1e4,userGoal:{target:90890,category:"ID_WOMENS_EQUALITY"},goalProgress:90870}),y={target:10,category:"ID_WOMENS_EQUALITY",dateStarted:"2026-02-01T12:00:00.000Z"},t=r({prevYearLoans:8,userGoal:y,goalProgress:2},{goalDate:"2026-11-15"}),n=r({prevYearLoans:8,userGoal:y,goalProgress:8},{goalDate:"2026-12-31"}),i=r({prevYearLoans:8,userGoal:y,goalProgress:10},{goalDate:"2026-11-15"});var P,U,w;c.parameters={...c.parameters,docs:{...(P=c.parameters)==null?void 0:P.docs,source:{originalSource:`story({
  prevYearLoans: 5,
  userGoal: null
})`,...(w=(U=c.parameters)==null?void 0:U.docs)==null?void 0:w.source}}};var N,W,f,M,T;o.parameters={...o.parameters,docs:{...(N=o.parameters)==null?void 0:N.docs,source:{originalSource:`story({
  prevYearLoans: 5,
  userGoal: null,
  width: 336,
  height: 361
})`,...(f=(W=o.parameters)==null?void 0:W.docs)==null?void 0:f.source},description:{story:"Row as tall as the card itself: the panel keeps its content height.",...(T=(M=o.parameters)==null?void 0:M.docs)==null?void 0:T.description}}};var O,Q,C,R,x;a.parameters={...a.parameters,docs:{...(O=a.parameters)==null?void 0:O.docs,source:{originalSource:`story({
  prevYearLoans: 5,
  userGoal: null,
  width: 336,
  height: 380
})`,...(C=(Q=a.parameters)==null?void 0:Q.docs)==null?void 0:C.source},description:{story:"A slightly taller sibling: the panel grows by that difference.",...(x=(R=a.parameters)==null?void 0:R.docs)==null?void 0:x.description}}};var b,k,F,H,K;s.parameters={...s.parameters,docs:{...(b=s.parameters)==null?void 0:b.docs,source:{originalSource:`story({
  prevYearLoans: 5,
  userGoal: null,
  width: 336,
  height: 426
})`,...(F=(k=s.parameters)==null?void 0:k.docs)==null?void 0:F.source},description:{story:"The tallest row the design covers.",...(K=(H=s.parameters)==null?void 0:H.docs)==null?void 0:K.description}}};var A,$,q;m.parameters={...m.parameters,docs:{...(A=m.parameters)==null?void 0:A.docs,source:{originalSource:`story({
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
})`,...(j=(Z=g.parameters)==null?void 0:Z.docs)==null?void 0:j.source}}};var B,J,V;d.parameters={...d.parameters,docs:{...(B=d.parameters)==null?void 0:B.docs,source:{originalSource:`story({
  prevYearLoans: 8,
  userGoal: {
    target: 10,
    category: 'ID_WOMENS_EQUALITY'
  },
  goalProgress: 5
})`,...(V=(J=d.parameters)==null?void 0:J.docs)==null?void 0:V.source}}};var X,rr,er;u.parameters={...u.parameters,docs:{...(X=u.parameters)==null?void 0:X.docs,source:{originalSource:`story({
  prevYearLoans: 8,
  userGoal: {
    target: 10,
    category: 'ID_WOMENS_EQUALITY'
  },
  goalProgress: 8
})`,...(er=(rr=u.parameters)==null?void 0:rr.docs)==null?void 0:er.source}}};var or,ar,sr;G.parameters={...G.parameters,docs:{...(or=G.parameters)==null?void 0:or.docs,source:{originalSource:`story({
  prevYearLoans: 8,
  userGoal: {
    target: 10,
    category: 'ID_WOMENS_EQUALITY'
  },
  goalProgress: 10
})`,...(sr=(ar=G.parameters)==null?void 0:ar.docs)==null?void 0:sr.source}}};var tr,nr,ir;L.parameters={...L.parameters,docs:{...(tr=L.parameters)==null?void 0:tr.docs,source:{originalSource:`story({
  prevYearLoans: 100,
  userGoal: {
    target: 101,
    category: 'ID_WOMENS_EQUALITY'
  },
  goalProgress: 100
})`,...(ir=(nr=L.parameters)==null?void 0:nr.docs)==null?void 0:ir.source}}};var pr,lr,cr;h.parameters={...h.parameters,docs:{...(pr=h.parameters)==null?void 0:pr.docs,source:{originalSource:`story({
  prevYearLoans: 1000,
  userGoal: {
    target: 9089,
    category: 'ID_WOMENS_EQUALITY'
  },
  goalProgress: 9087
})`,...(cr=(lr=h.parameters)==null?void 0:lr.docs)==null?void 0:cr.source}}};var mr,gr,dr;Y.parameters={...Y.parameters,docs:{...(mr=Y.parameters)==null?void 0:mr.docs,source:{originalSource:`story({
  prevYearLoans: 10000,
  userGoal: {
    target: 90890,
    category: 'ID_WOMENS_EQUALITY'
  },
  goalProgress: 90870
})`,...(dr=(gr=Y.parameters)==null?void 0:gr.docs)==null?void 0:dr.source}}};var ur,Gr,Lr,hr,Yr;t.parameters={...t.parameters,docs:{...(ur=t.parameters)==null?void 0:ur.docs,source:{originalSource:`story({
  prevYearLoans: 8,
  userGoal: inWindowGoal,
  goalProgress: 2
}, {
  goalDate: '2026-11-15'
})`,...(Lr=(Gr=t.parameters)==null?void 0:Gr.docs)==null?void 0:Lr.source},description:{story:'Nov 15 → "47 days left!" under the title.',...(Yr=(hr=t.parameters)==null?void 0:hr.docs)==null?void 0:Yr.description}}};var vr,yr,_r,Sr,Dr;n.parameters={...n.parameters,docs:{...(vr=n.parameters)==null?void 0:vr.docs,source:{originalSource:`story({
  prevYearLoans: 8,
  userGoal: inWindowGoal,
  goalProgress: 8
}, {
  goalDate: '2026-12-31'
})`,...(_r=(yr=n.parameters)==null?void 0:yr.docs)==null?void 0:_r.source},description:{story:'Dec 31 → singular "1 day left!".',...(Dr=(Sr=n.parameters)==null?void 0:Sr.docs)==null?void 0:Dr.description}}};var Er,Ir,Pr,Ur,wr;i.parameters={...i.parameters,docs:{...(Er=i.parameters)==null?void 0:Er.docs,source:{originalSource:`story({
  prevYearLoans: 8,
  userGoal: inWindowGoal,
  goalProgress: 10
}, {
  goalDate: '2026-11-15'
})`,...(Pr=(Ir=i.parameters)==null?void 0:Ir.docs)==null?void 0:Pr.source},description:{story:"Completed goal inside the window → no countdown.",...(wr=(Ur=i.parameters)==null?void 0:Ur.docs)==null?void 0:wr.description}}};const ke=["Default","NoGoalShortRow","NoGoalMediumRow","NoGoalTallRow","UserGoalWithoutProgress","UserGoalWithProgress","UserGoalWithHalfProgress","UserGoalAlmostCompleted","UserGoalCompleted","ThreeDigitsGoalLoans","FourDigitsGoalLoans","FiveDigitsGoalLoans","UserGoalDaysLeft","UserGoalLastDayLeft","UserGoalCompletedInWindow"];export{c as Default,Y as FiveDigitsGoalLoans,h as FourDigitsGoalLoans,a as NoGoalMediumRow,o as NoGoalShortRow,s as NoGoalTallRow,L as ThreeDigitsGoalLoans,u as UserGoalAlmostCompleted,G as UserGoalCompleted,i as UserGoalCompletedInWindow,t as UserGoalDaysLeft,n as UserGoalLastDayLeft,d as UserGoalWithHalfProgress,g as UserGoalWithProgress,m as UserGoalWithoutProgress,ke as __namedExportsOrder,be as default};
