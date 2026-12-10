import{_ as S}from"./entry-GoalInProgress-I7N2OSGYAe.js";import{a as h}from"./entry-apollo-story-mixin-Be98L1yqJn.js";import{l as _}from"./entry-loan-data-mock-B1RgYuoN0n.js";import"./entry-vue.esm-bundler-BF-D8Us0jJ.js";import"./entry-KvButton-BBpw_EPSca.js";import"./entry-KvLoadingSpinner-CBBGEK5RKP.js";import"./entry-_plugin-vue_export-helper-9uN0dvLoeT.js";import"./entry-KvLoadingPlaceholder-CwdZtXbXcL.js";import"./entry-KvMaterialIcon-AdhJXIFmKX.js";import"./entry-KvUserAvatar-DE1io0x3hU.js";import"./entry-mdi-DFJvGt_bT4.js";import"./entry-imageUtils-Bap1kCOa3o.js";import"./entry-useBadgeData-JBYlBZgR3x.js";import"./entry-logReadQueryError-BL2yt7MPC5.js";import"./entry-logFormatter-C3zJjaAqCL.js";import"./entry-achievementUtils-BcNszypw35.js";import"./entry-imageUtils-D6MmKkERiK.js";import"./entry-contentfulUtils-jx9FhM09SQ.js";import"./entry-index-Dew-HucFLB.js";import"./entry-_commonjsHelpers-Cpj98o6Yn6.js";import"./entry-tokens-Cdn1heMTVo.js";import"./entry-useGoalData-B_fGyo6z9D.js";import"./entry-myKivaUtils-BGrca31vfE.js";import"./entry-userPreferenceUtils-CND_2oBzoj.js";import"./entry-vue-router-Ct78tv4ctx.js";import"./entry-flssUtils-CvbChVVTMZ.js";import"./entry-loanCardFields-B0P-5lp--W.js";import"./entry-filterConfig-DEAS3GXiOC.js";import"./entry-numberUtils-fsNTpyFeOk.js";import"./entry-numeral-xVHG5DEP0A.js";import"./entry-filterUtils-D-4UasJaYo.js";import"./entry-orderBy-DoJGiSbsDH.js";import"./entry-get-CadldcjCrg.js";import"./entry-isSymbol-5pnFTpIKM9.js";import"./entry-_baseIteratee-CDxluaBz8l.js";import"./entry-keys-L20xH3fuYR.js";import"./entry-index-C7qYbrGKZY.js";import"./entry-index-D4S0JsTkt8.js";import"./entry-index-COmIkRYU2t.js";import"./entry-index-BRVyLNfZZN.js";import"./entry-_plugin-vue_export-helper-DlAUqK2UKH.js";const uo={title:"MyKiva/GoalInProgress",component:S},a=s=>{const p=(k,{argTypes:f})=>({props:Object.keys(f),components:{GoalInProgress:S},mixins:[h()],setup(){return{args:s}},template:`
            <div style="max-width: 620px;">
                <goal-in-progress v-bind="args" />
            </div>
        `});return p.args=s,p},O={loan:_[2],currentGoal:{category:"womens-equality"},targetLoansAmount:5},o=a({loading:!0}),r=a({...O,isOptedIn:!0}),t=a({...O,isOptedIn:!1}),e=a({loan:_[2],currentGoal:{category:"support-all"},targetLoansAmount:12,isOptedIn:!0});var n,i,m;o.parameters={...o.parameters,docs:{...(n=o.parameters)==null?void 0:n.docs,source:{originalSource:`story({
  loading: true
})`,...(m=(i=o.parameters)==null?void 0:i.docs)==null?void 0:m.source}}};var c,l,u;r.parameters={...r.parameters,docs:{...(c=r.parameters)==null?void 0:c.docs,source:{originalSource:`story({
  ...womenGoalArgs,
  isOptedIn: true
})`,...(u=(l=r.parameters)==null?void 0:l.docs)==null?void 0:u.source}}};var d,g,y;t.parameters={...t.parameters,docs:{...(d=t.parameters)==null?void 0:d.docs,source:{originalSource:`story({
  ...womenGoalArgs,
  isOptedIn: false
})`,...(y=(g=t.parameters)==null?void 0:g.docs)==null?void 0:y.source}}};var I,A,G;e.parameters={...e.parameters,docs:{...(I=e.parameters)==null?void 0:I.docs,source:{originalSource:`story({
  loan: loanDataMock[2],
  currentGoal: {
    category: 'support-all'
  },
  targetLoansAmount: 12,
  isOptedIn: true
})`,...(G=(A=e.parameters)==null?void 0:A.docs)==null?void 0:G.source}}};const go=["Loading","SaysThankYou","ThankYouInAnotherModule","SupportAll"];export{o as Loading,r as SaysThankYou,e as SupportAll,t as ThankYouInAnotherModule,go as __namedExportsOrder,uo as default};
