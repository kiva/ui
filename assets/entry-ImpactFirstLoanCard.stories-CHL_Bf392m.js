import{i as o,a as G,_ as H}from"./entry-impact-first-loan-data-mock-gOlYWMmjKQ.js";import{a as J}from"./entry-apollo-story-mixin-BknzRbA6ws.js";import{c as N}from"./entry-cookie-store-story-mixin-Bv_t57ys9l.js";import"./entry-vue.esm-bundler-DCnEiam4xW.js";import"./entry-mdi-CcnOEUJzYu.js";import"./entry-KvBorrowerImage-DV2w6rC4Nd.js";import"./entry-imageUtils-Bap1kCOa3o.js";import"./entry-_plugin-vue_export-helper-9uN0dvLoeT.js";import"./entry-KvLoadingPlaceholder-CKa9THuikD.js";import"./entry-KvLoadingText-C9KQWMr13x.js";import"./entry-KvLoanUse-CImnBjbmUQ.js";import"./entry-index-CWclSTHHJk.js";import"./entry-numeral-xVHG5DEP0A.js";import"./entry-_commonjsHelpers-Cpj98o6Yn6.js";import"./entry-loanUtils-qciDU5Aj3L.js";import"./entry-KvPill-BcPmRef9f9.js";import"./entry-KvTextLink-Y-X4pW_VSr.js";import"./entry-KvMaterialIcon-BJZqH2yK35.js";import"./entry-ImpactSectionCard-hk45C6l4qG.js";import"./entry-KvCardFrame-CDOeD4RvFk.js";import"./entry-KvThemeProvider-iYX9ZIy882.js";import"./entry-kivaColors-BJyFMChe18.js";import"./entry-tokens-Cdn1heMTVo.js";import"./entry-logReadQueryError-BL2yt7MPC5.js";import"./entry-logFormatter-C3zJjaAqCL.js";import"./entry-LoanStatusEnum-Cvai-0kFu9.js";import"./entry-myKivaJourneyCardUtils-CP9KTaFOOg.js";import"./entry-useBadgeData-TI4odw_xzX.js";import"./entry-achievementUtils-BcNszypw35.js";import"./entry-imageUtils-D6MmKkERiK.js";import"./entry-contentfulUtils-jx9FhM09SQ.js";import"./entry-index-Dew-HucFLB.js";import"./entry-myKivaUtils-Dz0V3T7G1o.js";import"./entry-index-B2fPe4RJm7.js";import"./entry-index-COmIkRYU2t.js";import"./entry-index-C7qYbrGKZY.js";import"./entry-index-D4S0JsTkt8.js";import"./entry-index-CN90oFOzzG.js";import"./entry-index-CbPSoDvqj7.js";import"./entry-useApolloQuery-BivvuIE-PX.js";import"./entry-vue-router-ykhWSPeYo1.js";import"./entry-lazyApolloOperation-COqpNXNIst.js";import"./entry-observerUtils-Cg16I4RRYc.js";import"./entry-dateUtils-BK1I07QHBf.js";import"./entry-index-Dqd_Clfzvk.js";import"./entry-_plugin-vue_export-helper-DlAUqK2UKH.js";const je={title:"Portfolio/ImpactStats/ImpactFirstLoanCard"},V=()=>({subscribe:({next:d})=>(Promise.resolve().then(()=>d({errors:[{message:"Query failed"}]})),{unsubscribe(){}}),setVariables(){}}),e=({loans:d=[o()],loading:j=!1,failing:A=!1}={})=>{const{apollo:l}=J({queryResults:{impactFirstLoan:G(...d)},loading:j}).provide;return(()=>({components:{ImpactFirstLoanCard:H},mixins:[N()],provide:{apollo:A?{...l,watchQuery:V}:l},data:()=>({empty:!1}),template:`
            <div style="max-width: 363px;">
                <p v-if="empty">The page hides this section.</p>
                <impact-first-loan-card v-else @empty="empty = true" />
            </div>
        `})).bind({})},r={viewport:{defaultViewport:"largeBreakpoint"}},a=e();a.parameters=r;const t=e({loans:[o({id:1e3,name:"Refunded",status:"refunded"}),o()]});t.parameters=r;const s=e({loans:[o({name:"Mujeres Emprendedoras De San Juan Group",use:"to buy fabric, thread, buttons, zippers and a second sewing machine so that she can expand her textile stall in the central market, take on school uniform orders, and hire two neighbours for the busy season.",whySpecial:"It reaches women in rural areas who have never had access to formal credit.",activity:{id:2,name:"Personal Housing Expenses"}})]});s.parameters=r;const n=e({loans:[o({use:"",image:null,geocode:{city:null,country:null}})]});n.parameters=r;const i=e({loans:[]});i.parameters=r;const m=e({loans:[o({anonymizationLevel:"full"})]});m.parameters=r;const p=e({loading:!0});p.parameters=r;const c=e({failing:!0});c.parameters=r;var u,h,y;a.parameters={...a.parameters,docs:{...(u=a.parameters)==null?void 0:u.docs,source:{originalSource:"story()",...(y=(h=a.parameters)==null?void 0:h.docs)==null?void 0:y.source}}};var f,g,L;t.parameters={...t.parameters,docs:{...(f=t.parameters)==null?void 0:f.docs,source:{originalSource:`story({
  loans: [impactFirstLoan({
    id: 1000,
    name: 'Refunded',
    status: 'refunded'
  }), impactFirstLoan()]
})`,...(L=(g=t.parameters)==null?void 0:g.docs)==null?void 0:L.source}}};var b,v,S;s.parameters={...s.parameters,docs:{...(b=s.parameters)==null?void 0:b.docs,source:{originalSource:`story({
  loans: [impactFirstLoan({
    name: 'Mujeres Emprendedoras De San Juan Group',
    use: 'to buy fabric, thread, buttons, zippers and a second sewing machine so that she can expand her textile stall in the central market, take on school uniform orders, and hire two neighbours for the busy season.',
    whySpecial: 'It reaches women in rural areas who have never had access to formal credit.',
    activity: {
      id: 2,
      name: 'Personal Housing Expenses'
    }
  })]
})`,...(S=(v=s.parameters)==null?void 0:v.docs)==null?void 0:S.source}}};var x,w,F;n.parameters={...n.parameters,docs:{...(x=n.parameters)==null?void 0:x.docs,source:{originalSource:`story({
  loans: [impactFirstLoan({
    use: '',
    image: null,
    geocode: {
      city: null,
      country: null
    }
  })]
})`,...(F=(w=n.parameters)==null?void 0:w.docs)==null?void 0:F.source}}};var _,k,E;i.parameters={...i.parameters,docs:{...(_=i.parameters)==null?void 0:_.docs,source:{originalSource:`story({
  loans: []
})`,...(E=(k=i.parameters)==null?void 0:k.docs)==null?void 0:E.source}}};var z,I,M;m.parameters={...m.parameters,docs:{...(z=m.parameters)==null?void 0:z.docs,source:{originalSource:`story({
  loans: [impactFirstLoan({
    anonymizationLevel: 'full'
  })]
})`,...(M=(I=m.parameters)==null?void 0:I.docs)==null?void 0:M.source}}};var P,R,D;p.parameters={...p.parameters,docs:{...(P=p.parameters)==null?void 0:P.docs,source:{originalSource:`story({
  loading: true
})`,...(D=(R=p.parameters)==null?void 0:R.docs)==null?void 0:D.source}}};var C,Q,T;c.parameters={...c.parameters,docs:{...(C=c.parameters)==null?void 0:C.docs,source:{originalSource:`story({
  failing: true
})`,...(T=(Q=c.parameters)==null?void 0:Q.docs)==null?void 0:T.source}}};const Ae=["Populated","FirstLoanRefunded","LongText","MissingDetails","NoLoans","Anonymized","Loading","Error"];export{m as Anonymized,c as Error,t as FirstLoanRefunded,p as Loading,s as LongText,n as MissingDetails,i as NoLoans,a as Populated,Ae as __namedExportsOrder,je as default};
