import{_ as R,w as J,j as W}from"./entry-my-kiva-slides-mock-DRa2P5Bt1L.js";import{c as E}from"./entry-badge-journey-data-mock-CA_V6NnPCv.js";import"./entry-vue.esm-bundler-BF-D8Us0jJ.js";import"./entry-useBreakpoints-B2NOQ8jZtK.js";import"./entry-throttle-DL1zg7kAk0.js";import"./entry-_commonjsHelpers-Cpj98o6Yn6.js";import"./entry-isSymbol-5pnFTpIKM9.js";import"./entry-toNumber-MeiYJWOH0A.js";import"./entry-tokens-Cdn1heMTVo.js";import"./entry-achievementUtils-BcNszypw35.js";import"./entry-imageUtils-D6MmKkERiK.js";import"./entry-logFormatter-C3zJjaAqCL.js";import"./entry-contentfulUtils-jx9FhM09SQ.js";import"./entry-index-Dew-HucFLB.js";import"./entry-useBadgeData-JBYlBZgR3x.js";import"./entry-logReadQueryError-BL2yt7MPC5.js";import"./entry-KvCarousel-xzCJsDBBVK.js";import"./entry-mdi-DFJvGt_bT4.js";import"./entry-throttle-4FNEI5INvC.js";import"./entry-KvMaterialIcon-AdhJXIFmKX.js";import"./entry-_plugin-vue_export-helper-9uN0dvLoeT.js";import"./entry-social-sharing-mixin-DPfgj_7cmE.js";import"./entry-urlUtils-D59-4GikCB.js";import"./entry-KvButton-BBpw_EPSca.js";import"./entry-KvLoadingSpinner-CBBGEK5RKP.js";import"./entry-KvLightbox-DBzR1_7wEX.js";import"./entry-printing-DSdvhxrRES.js";import"./entry-_plugin-vue_export-helper-DlAUqK2UKH.js";import"./entry-MyKivaCard-zx6vENk7Q9.js";import"./iframe-C6d0COUF.js";import"./entry-KvBorrowerImage-B6jMQ30yjH.js";import"./entry-imageUtils-Bap1kCOa3o.js";import"./entry-NextYearGoalCard-DfsoRyFZvW.js";import"./entry-KvLoadingPlaceholder-CwdZtXbXcL.js";import"./entry-useGoalData-B_fGyo6z9D.js";import"./entry-myKivaUtils-BGrca31vfE.js";import"./entry-userPreferenceUtils-CND_2oBzoj.js";import"./entry-vue-router-Ct78tv4ctx.js";import"./entry-flssUtils-CvbChVVTMZ.js";import"./entry-loanCardFields-B0P-5lp--W.js";import"./entry-filterConfig-DEAS3GXiOC.js";import"./entry-numberUtils-fsNTpyFeOk.js";import"./entry-numeral-xVHG5DEP0A.js";import"./entry-filterUtils-D-4UasJaYo.js";import"./entry-orderBy-DoJGiSbsDH.js";import"./entry-get-CadldcjCrg.js";import"./entry-_baseIteratee-CDxluaBz8l.js";import"./entry-keys-L20xH3fuYR.js";import"./entry-index-C7qYbrGKZY.js";import"./entry-index-D4S0JsTkt8.js";import"./entry-index-COmIkRYU2t.js";import"./entry-index-BRVyLNfZZN.js";import"./entry-goalCopy-BQjVJ1t-LF.js";import"./entry-get-URTN0AnQsa.js";import"./entry-confetti.module-B5JVzsfHJX.js";import"./entry-goal-signup-illustration-L8wbMIcuoE.js";import"./entry-KvProgressCircle-k7ys2VQXeY.js";import"./entry-goalInReview-CLeQ1GNmBO.js";import"./entry-dateUtils-BK1I07QHBf.js";import"./entry-index-CN90oFOzzG.js";import"./entry-index-CbPSoDvqj7.js";import"./entry-index-Dqd_Clfzvk.js";import"./entry-stringParserUtils-ltRuUwZbQA.js";import"./entry-index-BjwKhfFwPW.js";import"./entry-index-tAHLmhMYuW.js";import"./entry-MyKivaEmailUpdatesCard-DA-4Tjfqgh.js";import"./entry-useOptIn-cwUxrLItN8.js";import"./entry-index-CWclSTHHJk.js";import"./entry-ThankYouCard-DHoHs0BGl2.js";import"./entry-MyKivaLatestLoanCard-BUZlwkMqfQ.js";import"./entry-MyKivaSurveyCard-DbxBO9k_sB.js";import"./entry-useGoalInReview-CpK-M-QW8q.js";import"./entry-useDelayUntilVisible-BhdWqRpVkH.js";import"./entry-observerUtils-Cg16I4RRYc.js";import"./entry-givingFundUtils-DbBAppaSM4.js";import"./entry-index-B2fPe4RJm7.js";const Sr={title:"MyKiva/JourneyCardCarousel",component:R,parameters:{chromatic:{viewports:[414,834,1440]}}},r=[E],o=[J,W],u={category:"womens-equality",target:10},O={getCtaHref:()=>"/lend-by-category/women",getGoalDisplayName:(s,t)=>!s||s>1?t==="womens-equality"?"women":"loans":t==="womens-equality"?"woman":"loan",goalProgressPercentage:{value:50},setHideGoalCardPreference:()=>{}},K={query:()=>Promise.resolve({data:{}}),mutate:()=>Promise.resolve({data:{}})},M={get:()=>null,set:()=>{}},e=(s={})=>{const t=(z,{argTypes:H})=>({props:Object.keys(H),components:{JourneyCardCarousel:R},setup(){return{args:s}},provide:{goalData:O,apollo:K,cookieStore:M},template:`
            <div style="max-width: 1200px;">
                <journey-card-carousel v-bind="args" />
            </div>
        `});return t.args=s,t},i=e({slides:o,badgesData:r}),d=e({slides:o,heroBadgeData:r,heroTieredAchievements:[],slidesNumber:3,showLendingNextStepsCards:!1,inLendingStats:!0,userGoal:u,goalProgress:10,goalProgressLoading:!1,userInfo:{},lender:{name:"Test User"},loans:[]}),m=e({slides:o,heroBadgeData:r,heroTieredAchievements:[],slidesNumber:3,showLendingNextStepsCards:!0,showPostLendingNextStepsCards:!0,inLendingStats:!0,userGoal:u,goalProgress:10,goalProgressLoading:!1,userInfo:{},lender:{name:"Test User"},loans:[]}),l=e({slides:o,heroBadgeData:r,heroTieredAchievements:[],slidesNumber:3,showLendingNextStepsCards:!0,showPostLendingNextStepsCards:!0,inLendingStats:!0,userGoal:u,goalProgress:10,goalProgressLoading:!1,userInfo:{},lender:{name:"Test User"},loans:[]}),p=e({slides:o,heroBadgeData:r,heroTieredAchievements:[],slidesNumber:3,showLendingNextStepsCards:!0,showPostLendingNextStepsCards:!0,inLendingStats:!0,userGoal:null,hideGoalCard:!0,goalProgress:0,goalProgressLoading:!1,userInfo:{},lender:{name:"Test User"},loans:[]}),j={slides:o,heroBadgeData:r,heroTieredAchievements:[],slidesNumber:3,showLendingNextStepsCards:!0,showPostLendingNextStepsCards:!0,inLendingStats:!0,userGoal:null,hideGoalCard:!1,goalProgress:0,goalProgressLoading:!1,userInfo:{},lender:{name:"Test User"},loans:[]},a=e(j),n=e({...j,showHolidayFundraiserCard:!0});var g,c,h;i.parameters={...i.parameters,docs:{...(g=i.parameters)==null?void 0:g.docs,source:{originalSource:`story({
  slides,
  badgesData
})`,...(h=(c=i.parameters)==null?void 0:c.docs)==null?void 0:h.source}}};var S,w,f;d.parameters={...d.parameters,docs:{...(S=d.parameters)==null?void 0:S.docs,source:{originalSource:`story({
  slides,
  heroBadgeData: badgesData,
  heroTieredAchievements: [],
  slidesNumber: 3,
  showLendingNextStepsCards: false,
  inLendingStats: true,
  userGoal: mockUserGoal,
  goalProgress: 10,
  goalProgressLoading: false,
  userInfo: {},
  lender: {
    name: 'Test User'
  },
  loans: []
})`,...(f=(w=d.parameters)==null?void 0:w.docs)==null?void 0:f.source}}};var C,L,N;m.parameters={...m.parameters,docs:{...(C=m.parameters)==null?void 0:C.docs,source:{originalSource:`story({
  slides,
  heroBadgeData: badgesData,
  heroTieredAchievements: [],
  slidesNumber: 3,
  showLendingNextStepsCards: true,
  showPostLendingNextStepsCards: true,
  inLendingStats: true,
  userGoal: mockUserGoal,
  goalProgress: 10,
  goalProgressLoading: false,
  userInfo: {},
  lender: {
    name: 'Test User'
  },
  loans: []
})`,...(N=(L=m.parameters)==null?void 0:L.docs)==null?void 0:N.source}}};var y,G,P;l.parameters={...l.parameters,docs:{...(y=l.parameters)==null?void 0:y.docs,source:{originalSource:`story({
  slides,
  heroBadgeData: badgesData,
  heroTieredAchievements: [],
  slidesNumber: 3,
  showLendingNextStepsCards: true,
  showPostLendingNextStepsCards: true,
  inLendingStats: true,
  userGoal: mockUserGoal,
  goalProgress: 10,
  goalProgressLoading: false,
  userInfo: {},
  lender: {
    name: 'Test User'
  },
  loans: []
})`,...(P=(G=l.parameters)==null?void 0:G.docs)==null?void 0:P.source}}};var b,D,T;p.parameters={...p.parameters,docs:{...(b=p.parameters)==null?void 0:b.docs,source:{originalSource:`story({
  slides,
  heroBadgeData: badgesData,
  heroTieredAchievements: [],
  slidesNumber: 3,
  showLendingNextStepsCards: true,
  showPostLendingNextStepsCards: true,
  inLendingStats: true,
  userGoal: null,
  hideGoalCard: true,
  goalProgress: 0,
  goalProgressLoading: false,
  userInfo: {},
  lender: {
    name: 'Test User'
  },
  loans: []
})`,...(T=(D=p.parameters)==null?void 0:D.docs)==null?void 0:T.source}}};var x,A,v,U,k;a.parameters={...a.parameters,docs:{...(x=a.parameters)==null?void 0:x.docs,source:{originalSource:"story(noGoalRow)",...(v=(A=a.parameters)==null?void 0:A.docs)==null?void 0:v.source},description:{story:"No goal yet: the sign up card leads the row and its shorter siblings stretch to it.",...(k=(U=a.parameters)==null?void 0:U.docs)==null?void 0:k.description}}};var B,F,I,_,q;n.parameters={...n.parameters,docs:{...(B=n.parameters)==null?void 0:B.docs,source:{originalSource:`story({
  ...noGoalRow,
  showHolidayFundraiserCard: true
})`,...(I=(F=n.parameters)==null?void 0:F.docs)==null?void 0:I.source},description:{story:`A taller sibling (the holiday fundraiser card) sets the row height; the sign up card's
illustration panel takes the spare height instead of the copy block.`,...(q=(_=n.parameters)==null?void 0:_.docs)==null?void 0:q.description}}};const wr=["Default","AlmostFundedDisabled","AlmostFundedBasic","AlmostFundedWithGoal","AlmostFundedNoGoal","NoGoalSignupCard","NoGoalSignupCardTallRow"];export{m as AlmostFundedBasic,d as AlmostFundedDisabled,p as AlmostFundedNoGoal,l as AlmostFundedWithGoal,i as Default,a as NoGoalSignupCard,n as NoGoalSignupCardTallRow,wr as __namedExportsOrder,Sr as default};
