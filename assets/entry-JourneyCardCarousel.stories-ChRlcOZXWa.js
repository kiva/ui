import{_ as Z,w as ee,j as re}from"./entry-my-kiva-slides-mock-YXQjswrMZG.js";import{G as oe}from"./entry-useGoalNow-BlhGn4I8Lt.js";import{c as se}from"./entry-badge-journey-data-mock-CA_V6NnPCv.js";import"./entry-vue.esm-bundler-k3qsG0Z92Z.js";import"./entry-useBreakpoints-BC7nmSJGoV.js";import"./entry-throttle-DL1zg7kAk0.js";import"./entry-_commonjsHelpers-Cpj98o6Yn6.js";import"./entry-isSymbol-5pnFTpIKM9.js";import"./entry-toNumber-MeiYJWOH0A.js";import"./entry-tokens-Cdn1heMTVo.js";import"./entry-achievementUtils-BcNszypw35.js";import"./entry-imageUtils-D6MmKkERiK.js";import"./entry-logFormatter-C3zJjaAqCL.js";import"./entry-contentfulUtils-jx9FhM09SQ.js";import"./entry-index-Dew-HucFLB.js";import"./entry-useBadgeData-BipNUSTvVq.js";import"./entry-logReadQueryError-BL2yt7MPC5.js";import"./entry-KvCarousel-CozeSq6Tmo.js";import"./entry-mdi-CyCRaMRxIZ.js";import"./entry-throttle-4FNEI5INvC.js";import"./entry-KvMaterialIcon-D1Y-C2RAMq.js";import"./entry-_plugin-vue_export-helper-9uN0dvLoeT.js";import"./entry-social-sharing-mixin-DPfgj_7cmE.js";import"./entry-urlUtils-D59-4GikCB.js";import"./entry-KvButton-cw1m69HW-i.js";import"./entry-KvLoadingSpinner-DZNd_GWArT.js";import"./entry-KvLightbox-R6kR85VuFx.js";import"./entry-printing-CG-6yVQL-q.js";import"./entry-_plugin-vue_export-helper-DlAUqK2UKH.js";import"./entry-MyKivaCard-Cp897ji90z.js";import"./iframe-B1Zkq5Td.js";import"./entry-KvBorrowerImage-DL-UVjwH3f.js";import"./entry-imageUtils-Bap1kCOa3o.js";import"./entry-NextYearGoalCard-CIg-U4NytY.js";import"./entry-KvLoadingPlaceholder-DDRYEldOj2.js";import"./entry-useGoalData-CbXux7_U-q.js";import"./entry-myKivaUtils-Dz0V3T7G1o.js";import"./entry-userPreferenceUtils-CND_2oBzoj.js";import"./entry-flssUtils-CJXm0tcfYf.js";import"./entry-loanCardFields-B0P-5lp--W.js";import"./entry-filterConfig-DlkrYLxoOg.js";import"./entry-numberUtils-BPrMFnunTW.js";import"./entry-numeral-xVHG5DEP0A.js";import"./entry-filterUtils-D-4UasJaYo.js";import"./entry-orderBy-DoJGiSbsDH.js";import"./entry-get-CadldcjCrg.js";import"./entry-_baseIteratee-CDxluaBz8l.js";import"./entry-keys-L20xH3fuYR.js";import"./entry-index-C7qYbrGKZY.js";import"./entry-index-D4S0JsTkt8.js";import"./entry-index-COmIkRYU2t.js";import"./entry-index-BRVyLNfZZN.js";import"./entry-goalCopy-DlpAyunN9M.js";import"./entry-experimentUtils-D2GPpobLuj.js";import"./entry-settingsUtils-DmiCd-vQln.js";import"./entry-get-URTN0AnQsa.js";import"./entry-vue-router-DuWC1TfJ1p.js";import"./entry-confetti.module-B5JVzsfHJX.js";import"./entry-goal-signup-illustration-JaNRMOemAS.js";import"./entry-KvProgressCircle-D-9Jo8b0Cx.js";import"./entry-goalInReview-Dqh8ENngYv.js";import"./entry-dateUtils-BK1I07QHBf.js";import"./entry-index-CN90oFOzzG.js";import"./entry-index-CbPSoDvqj7.js";import"./entry-index-Dqd_Clfzvk.js";import"./entry-stringParserUtils-ltRuUwZbQA.js";import"./entry-index-BjwKhfFwPW.js";import"./entry-index-tAHLmhMYuW.js";import"./entry-annual-goal-flag-CEjtQlV9vY.js";import"./entry-MyKivaEmailUpdatesCard-Ci0mtK0wSs.js";import"./entry-useOptIn-cwUxrLItN8.js";import"./entry-index-CWclSTHHJk.js";import"./entry-ThankYouCard-DK6DXmcaNj.js";import"./entry-MyKivaLatestLoanCard-DjCyMjKRYp.js";import"./entry-MyKivaSurveyCard-BxuU_AljX1.js";import"./entry-useGoalInReview-Dh4rLMsZbC.js";import"./entry-useDelayUntilVisible-Cvik91L9tn.js";import"./entry-observerUtils-Cg16I4RRYc.js";import"./entry-givingFundUtils-wigr8Zqq9b.js";import"./entry-index-B2fPe4RJm7.js";const Br={title:"MyKiva/JourneyCardCarousel",component:Z,parameters:{chromatic:{viewports:[414,834,1440]}}},o=[se],s=[ee,re],c={category:"womens-equality",target:10},te={getCtaHref:()=>"/lend-by-category/women",getGoalDisplayName:(r,t)=>!r||r>1?t==="womens-equality"?"women":"loans":t==="womens-equality"?"woman":"loan",goalProgressPercentage:{value:50},setHideGoalCardPreference:()=>{}},ae={query:()=>Promise.resolve({data:{}}),mutate:()=>Promise.resolve({data:{}})},ne=r=>({get:t=>t===oe?r:null,set:()=>{}}),e=(r={},{goalDate:t="2027-06-15"}={})=>{const S=(ie,{argTypes:$})=>({props:Object.keys($),components:{JourneyCardCarousel:Z},setup(){return{args:r}},provide:{goalData:te,apollo:ae,cookieStore:ne(t)},template:`
            <div style="max-width: 1200px;">
                <journey-card-carousel v-bind="args" />
            </div>
        `});return S.args=r,S},l=e({slides:s,badgesData:o}),m=e({slides:s,heroBadgeData:o,heroTieredAchievements:[],slidesNumber:3,showLendingNextStepsCards:!1,inLendingStats:!0,userGoal:c,goalProgress:10,goalProgressLoading:!1,userInfo:{},lender:{name:"Test User"},loans:[]}),p=e({slides:s,heroBadgeData:o,heroTieredAchievements:[],slidesNumber:3,showLendingNextStepsCards:!0,showPostLendingNextStepsCards:!0,inLendingStats:!0,userGoal:c,goalProgress:10,goalProgressLoading:!1,userInfo:{},lender:{name:"Test User"},loans:[]}),u=e({slides:s,heroBadgeData:o,heroTieredAchievements:[],slidesNumber:3,showLendingNextStepsCards:!0,showPostLendingNextStepsCards:!0,inLendingStats:!0,userGoal:c,goalProgress:10,goalProgressLoading:!1,userInfo:{},lender:{name:"Test User"},loans:[]}),a=e({slides:s,heroBadgeData:o,heroTieredAchievements:[],slidesNumber:3,showLendingNextStepsCards:!0,showPostLendingNextStepsCards:!0,inLendingStats:!0,userGoal:c,goalProgress:10,goalProgressLoading:!1,userInfo:{},lender:{name:"Test User"},loans:[]},{goalDate:"2027-02-15"}),g=e({slides:s,heroBadgeData:o,heroTieredAchievements:[],slidesNumber:3,showLendingNextStepsCards:!0,showPostLendingNextStepsCards:!0,inLendingStats:!0,userGoal:null,hideGoalCard:!0,goalProgress:0,goalProgressLoading:!1,userInfo:{},lender:{name:"Test User"},loans:[]}),h={slides:s,heroBadgeData:o,heroTieredAchievements:[],slidesNumber:3,showLendingNextStepsCards:!0,showPostLendingNextStepsCards:!0,inLendingStats:!0,userGoal:null,hideGoalCard:!1,goalProgress:0,goalProgressLoading:!1,userInfo:{},lender:{name:"Test User"},loans:[]},n=e(h),i=e({...h,showHolidayFundraiserCard:!0}),d=e(h,{goalDate:"2027-02-15"});var L,G,f;l.parameters={...l.parameters,docs:{...(L=l.parameters)==null?void 0:L.docs,source:{originalSource:`story({
  slides,
  badgesData
})`,...(f=(G=l.parameters)==null?void 0:G.docs)==null?void 0:f.source}}};var w,N,C;m.parameters={...m.parameters,docs:{...(w=m.parameters)==null?void 0:w.docs,source:{originalSource:`story({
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
})`,...(C=(N=m.parameters)==null?void 0:N.docs)==null?void 0:C.source}}};var y,P,D;p.parameters={...p.parameters,docs:{...(y=p.parameters)==null?void 0:y.docs,source:{originalSource:`story({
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
})`,...(D=(P=p.parameters)==null?void 0:P.docs)==null?void 0:D.source}}};var A,b,T;u.parameters={...u.parameters,docs:{...(A=u.parameters)==null?void 0:A.docs,source:{originalSource:`story({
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
})`,...(T=(b=u.parameters)==null?void 0:b.docs)==null?void 0:T.source}}};var x,v,I,U,F;a.parameters={...a.parameters,docs:{...(x=a.parameters)==null?void 0:x.docs,source:{originalSource:`story({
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
}, {
  goalDate: '2027-02-15'
})`,...(I=(v=a.parameters)==null?void 0:v.docs)==null?void 0:I.source},description:{story:"Jan-Mar is goal sign up season: the Almost Funded card goes after the achievements.",...(F=(U=a.parameters)==null?void 0:U.docs)==null?void 0:F.description}}};var B,k,_;g.parameters={...g.parameters,docs:{...(B=g.parameters)==null?void 0:B.docs,source:{originalSource:`story({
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
})`,...(_=(k=g.parameters)==null?void 0:k.docs)==null?void 0:_.source}}};var J,R,q,O,j;n.parameters={...n.parameters,docs:{...(J=n.parameters)==null?void 0:J.docs,source:{originalSource:"story(noGoalRow)",...(q=(R=n.parameters)==null?void 0:R.docs)==null?void 0:q.source},description:{story:"No goal yet: the sign up card leads the row and its shorter siblings stretch to it.",...(j=(O=n.parameters)==null?void 0:O.docs)==null?void 0:j.description}}};var E,H,M,W,K;i.parameters={...i.parameters,docs:{...(E=i.parameters)==null?void 0:E.docs,source:{originalSource:`story({
  ...noGoalRow,
  showHolidayFundraiserCard: true
})`,...(M=(H=i.parameters)==null?void 0:H.docs)==null?void 0:M.source},description:{story:`A taller sibling (the holiday fundraiser card) sets the row height; the sign up card's
illustration panel takes the spare height instead of the copy block.`,...(K=(W=i.parameters)==null?void 0:W.docs)==null?void 0:K.description}}};var z,Q,V,X,Y;d.parameters={...d.parameters,docs:{...(z=d.parameters)==null?void 0:z.docs,source:{originalSource:`story(noGoalRow, {
  goalDate: '2027-02-15'
})`,...(V=(Q=d.parameters)==null?void 0:Q.docs)==null?void 0:V.source},description:{story:"Jan-Mar, no goal yet: the sign up card shows last year's loans and the Almost Funded card goes after the achievements.",...(Y=(X=d.parameters)==null?void 0:X.docs)==null?void 0:Y.description}}};const kr=["Default","AlmostFundedDisabled","AlmostFundedBasic","AlmostFundedWithGoal","AlmostFundedInGoalSignupSeason","AlmostFundedNoGoal","NoGoalSignupCard","NoGoalSignupCardTallRow","NoGoalSignupCardInGoalSignupSeason"];export{p as AlmostFundedBasic,m as AlmostFundedDisabled,a as AlmostFundedInGoalSignupSeason,g as AlmostFundedNoGoal,u as AlmostFundedWithGoal,l as Default,n as NoGoalSignupCard,d as NoGoalSignupCardInGoalSignupSeason,i as NoGoalSignupCardTallRow,kr as __namedExportsOrder,Br as default};
