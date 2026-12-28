import k from"./entry-GoalInReviewBorrowers-BR32gjW6of.js";import{M as w}from"./entry-goalInReview-B4jtV5hv1f.js";import{s as r}from"./entry-goalInReviewSampleData-YU4OCIUT6t.js";import"./entry-vue.esm-bundler-DCnEiam4xW.js";import"./entry-numeral-xVHG5DEP0A.js";import"./entry-_commonjsHelpers-Cpj98o6Yn6.js";import"./entry-BorrowerImage-BNwN9v9SYK.js";import"./entry-imageUtils-Bap1kCOa3o.js";import"./entry-_plugin-vue_export-helper-DlAUqK2UKH.js";import"./entry-useBadgeData-TI4odw_xzX.js";import"./entry-logReadQueryError-BL2yt7MPC5.js";import"./entry-logFormatter-C3zJjaAqCL.js";import"./entry-achievementUtils-BcNszypw35.js";import"./entry-imageUtils-D6MmKkERiK.js";import"./entry-contentfulUtils-jx9FhM09SQ.js";import"./entry-index-Dew-HucFLB.js";import"./entry-tokens-Cdn1heMTVo.js";import"./entry-useGoalData-ByqErv9Qwc.js";import"./entry-myKivaUtils-Dz0V3T7G1o.js";import"./entry-userPreferenceUtils-CND_2oBzoj.js";import"./entry-useGoalNow-DgWEv3g4fb.js";import"./entry-vue-router-ykhWSPeYo1.js";import"./entry-flssUtils-CJXm0tcfYf.js";import"./entry-loanCardFields-B0P-5lp--W.js";import"./entry-filterConfig-DlkrYLxoOg.js";import"./entry-numberUtils-BPrMFnunTW.js";import"./entry-filterUtils-D-4UasJaYo.js";import"./entry-orderBy-DoJGiSbsDH.js";import"./entry-get-CadldcjCrg.js";import"./entry-isSymbol-5pnFTpIKM9.js";import"./entry-_baseIteratee-CDxluaBz8l.js";import"./entry-keys-L20xH3fuYR.js";import"./entry-index-C7qYbrGKZY.js";import"./entry-index-D4S0JsTkt8.js";import"./entry-index-COmIkRYU2t.js";import"./entry-index-BRVyLNfZZN.js";import"./entry-dateUtils-BK1I07QHBf.js";import"./entry-index-CN90oFOzzG.js";import"./entry-index-CbPSoDvqj7.js";import"./entry-index-Dqd_Clfzvk.js";import"./entry-stringParserUtils-ltRuUwZbQA.js";import"./entry-index-BjwKhfFwPW.js";import"./entry-index-tAHLmhMYuW.js";const zo={title:"MyKiva/GoalInReview/GoalInReviewBorrowers",component:k,parameters:{layout:"fullscreen"}},o=(e={})=>{const s=(q,{argTypes:K})=>({props:Object.keys(K),components:{GoalInReviewBorrowers:k},setup(){return{args:e}},template:'<GoalInReviewBorrowers v-bind="args" />'});return s.args=e,s},a=o({loans:r,borrowerCount:14}),n=o({loans:r.slice(0,1),borrowerCount:1}),t=o({loans:r.slice(0,6),borrowerCount:6}),m=o({loans:r.slice(0,w),borrowerCount:w}),p=o({loans:r.slice(0,w+1),borrowerCount:w+1}),i=o({loans:r,borrowerCount:1248}),l=o({loans:r.slice(0,4),borrowerCount:20}),c=o({loans:r.map(e=>({...e,name:`${e.name} Del Carmen Villalobos Hernández`})),borrowerCount:14}),u=o({loans:r.slice(0,6).map((e,s)=>s%2===0?{...e,image:null}:e),borrowerCount:6}),d=o({loans:[],borrowerCount:null});var C,R,b;a.parameters={...a.parameters,docs:{...(C=a.parameters)==null?void 0:C.docs,source:{originalSource:`story({
  loans: sampleGoalLoans,
  borrowerCount: 14
})`,...(b=(R=a.parameters)==null?void 0:R.docs)==null?void 0:b.source}}};var g,L,O;n.parameters={...n.parameters,docs:{...(g=n.parameters)==null?void 0:g.docs,source:{originalSource:`story({
  loans: sampleGoalLoans.slice(0, 1),
  borrowerCount: 1
})`,...(O=(L=n.parameters)==null?void 0:L.docs)==null?void 0:O.source}}};var _,G,S;t.parameters={...t.parameters,docs:{...(_=t.parameters)==null?void 0:_.docs,source:{originalSource:`story({
  loans: sampleGoalLoans.slice(0, 6),
  borrowerCount: 6
})`,...(S=(G=t.parameters)==null?void 0:G.docs)==null?void 0:S.source}}};var y,B,A;m.parameters={...m.parameters,docs:{...(y=m.parameters)==null?void 0:y.docs,source:{originalSource:`story({
  loans: sampleGoalLoans.slice(0, MAX_BORROWER_CARDS),
  borrowerCount: MAX_BORROWER_CARDS
})`,...(A=(B=m.parameters)==null?void 0:B.docs)==null?void 0:A.source}}};var v,f,D;p.parameters={...p.parameters,docs:{...(v=p.parameters)==null?void 0:v.docs,source:{originalSource:`story({
  loans: sampleGoalLoans.slice(0, MAX_BORROWER_CARDS + 1),
  borrowerCount: MAX_BORROWER_CARDS + 1
})`,...(D=(f=p.parameters)==null?void 0:f.docs)==null?void 0:D.source}}};var M,E,x;i.parameters={...i.parameters,docs:{...(M=i.parameters)==null?void 0:M.docs,source:{originalSource:`story({
  loans: sampleGoalLoans,
  borrowerCount: 1248
})`,...(x=(E=i.parameters)==null?void 0:E.docs)==null?void 0:x.source}}};var I,W,X;l.parameters={...l.parameters,docs:{...(I=l.parameters)==null?void 0:I.docs,source:{originalSource:`story({
  loans: sampleGoalLoans.slice(0, 4),
  borrowerCount: 20
})`,...(X=(W=l.parameters)==null?void 0:W.docs)==null?void 0:X.source}}};var N,h,z;c.parameters={...c.parameters,docs:{...(N=c.parameters)==null?void 0:N.docs,source:{originalSource:`story({
  loans: sampleGoalLoans.map(loan => ({
    ...loan,
    name: \`\${loan.name} Del Carmen Villalobos Hernández\`
  })),
  borrowerCount: 14
})`,...(z=(h=c.parameters)==null?void 0:h.docs)==null?void 0:z.source}}};var F,H,P;u.parameters={...u.parameters,docs:{...(F=u.parameters)==null?void 0:F.docs,source:{originalSource:`story({
  loans: sampleGoalLoans.slice(0, 6).map((loan, index) => index % 2 === 0 ? {
    ...loan,
    image: null
  } : loan),
  borrowerCount: 6
})`,...(P=(H=u.parameters)==null?void 0:H.docs)==null?void 0:P.source}}};var V,$,j;d.parameters={...d.parameters,docs:{...(V=d.parameters)==null?void 0:V.docs,source:{originalSource:`story({
  loans: [],
  borrowerCount: null
})`,...(j=($=d.parameters)==null?void 0:$.docs)==null?void 0:j.source}}};const Fo=["Default","SingleBorrower","FullRow","AtCardLimit","OneOverCardLimit","LargeOverflow","GroupLoans","LongBorrowerNames","MissingPhotos","NoLoans"];export{m as AtCardLimit,a as Default,t as FullRow,l as GroupLoans,i as LargeOverflow,c as LongBorrowerNames,u as MissingPhotos,d as NoLoans,p as OneOverCardLimit,n as SingleBorrower,Fo as __namedExportsOrder,zo as default};
