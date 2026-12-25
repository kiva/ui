import{_ as r}from"./entry-CommentsAndWhySpecial-C0LG9c7pNs.js";import{a as i}from"./entry-apollo-story-mixin-BknzRbA6ws.js";import{c as a}from"./entry-cookie-store-story-mixin-Bv_t57ys9l.js";import{f as t,l as s,c as m}from"./entry-mockLoanFixtures-DZnlNUsQu7.js";import"./entry-mdi-CcnOEUJzYu.js";import"./entry-index-CWclSTHHJk.js";import"./entry-useIsMobile-Cy35wGt8m8.js";import"./entry-throttle-DL1zg7kAk0.js";import"./entry-_commonjsHelpers-Cpj98o6Yn6.js";import"./entry-isSymbol-5pnFTpIKM9.js";import"./entry-toNumber-MeiYJWOH0A.js";import"./entry-tokens-Cdn1heMTVo.js";import"./entry-vue.esm-bundler-DCnEiam4xW.js";import"./entry-loanUtils-CRPIx5jK8Z.js";import"./entry-numeral-xVHG5DEP0A.js";import"./entry-get-URTN0AnQsa.js";import"./entry-get-CadldcjCrg.js";import"./entry-LoanStatusEnum-Cvai-0kFu9.js";import"./entry-_plugin-vue_export-helper-DlAUqK2UKH.js";import"./entry-CommentReportLightbox-Bh-j6Ts2LA.js";import"./entry-KvButton-fT1As6oPmi.js";import"./entry-KvLoadingSpinner-CR1yYP-zcG.js";import"./entry-_plugin-vue_export-helper-9uN0dvLoeT.js";import"./entry-KvLightbox-Cgh1W1hfc5.js";import"./entry-printing-3cJlLTj0FH.js";import"./entry-KvMaterialIcon-BJZqH2yK35.js";import"./entry-KvRadio-v60D_uxiwL.js";import"./entry-index.browser-vcSNLBTfP4.js";import"./entry-attrs-C2OODjD6EW.js";import"./entry-logFormatter-C3zJjaAqCL.js";import"./entry-click-outside-DsIhxHJU82.js";import"./entry-BorrowerImage-BNwN9v9SYK.js";import"./entry-imageUtils-Bap1kCOa3o.js";import"./entry-KvCarousel-BM3ysQnhHW.js";import"./entry-throttle-4FNEI5INvC.js";import"./entry-KvLoadingPlaceholder-CKa9THuikD.js";import"./entry-kiva_k-DzDbbfmjWV.js";const me={title:"Components/BorrowerProfile/CommentsAndWhySpecial",component:r},e=()=>({components:{CommentsAndWhySpecial:r},mixins:[i({queryResult:m(t)}),a()],template:`
        <comments-and-why-special
            :loan-id="${t.id}"
        />
    `}),o=()=>({components:{CommentsAndWhySpecial:r},mixins:[i({queryResult:m(t)}),a()],template:`
        <comments-and-why-special
            :loan-id="${t.id}"
            :is-logged-in="true"
        />
    `}),n=()=>({components:{CommentsAndWhySpecial:r},mixins:[i({queryResult:m(s)}),a()],template:`
        <comments-and-why-special
            :loan-id="${s.id}"
            :is-logged-in="true"
        />
    `});var p,c,l,d,u;e.parameters={...e.parameters,docs:{...(p=e.parameters)==null?void 0:p.docs,source:{originalSource:`() => ({
  components: {
    CommentsAndWhySpecial
  },
  mixins: [apolloStoryMixin({
    queryResult: createQueryResult(fundraisingPartnerLoan)
  }), cookieStoreStoryMixin()],
  template: \`
        <comments-and-why-special
            :loan-id="\${fundraisingPartnerLoan.id}"
        />
    \`
})`,...(l=(c=e.parameters)==null?void 0:c.docs)==null?void 0:l.source},description:{story:"Logged out: no comment menu, so the report flow is unreachable.",...(u=(d=e.parameters)==null?void 0:d.docs)==null?void 0:u.description}}};var g,h,y,S,x;o.parameters={...o.parameters,docs:{...(g=o.parameters)==null?void 0:g.docs,source:{originalSource:`() => ({
  components: {
    CommentsAndWhySpecial
  },
  mixins: [apolloStoryMixin({
    queryResult: createQueryResult(fundraisingPartnerLoan)
  }), cookieStoreStoryMixin()],
  template: \`
        <comments-and-why-special
            :loan-id="\${fundraisingPartnerLoan.id}"
            :is-logged-in="true"
        />
    \`
})`,...(y=(h=o.parameters)==null?void 0:h.docs)==null?void 0:y.source},description:{story:`Logged in, which is the only thing isLoggedIn gates: the comment menu button
appears, opening "Report this comment" and the report lightbox.`,...(x=(S=o.parameters)==null?void 0:S.docs)==null?void 0:x.description}}};var L,f,C,R,w;n.parameters={...n.parameters,docs:{...(L=n.parameters)==null?void 0:L.docs,source:{originalSource:`() => ({
  components: {
    CommentsAndWhySpecial
  },
  mixins: [apolloStoryMixin({
    queryResult: createQueryResult(longTeamNameCommentsLoan)
  }), cookieStoreStoryMixin()],
  template: \`
        <comments-and-why-special
            :loan-id="\${longTeamNameCommentsLoan.id}"
            :is-logged-in="true"
        />
    \`
})`,...(C=(f=n.parameters)==null?void 0:f.docs)==null?void 0:C.source},description:{story:`Team name long enough to wrap. The avatar must stay circular rather than
being squeezed into an oval. Step through the carousel to see each avatar
branch: photo, letter, anonymous Kiva K, then a short-name control.`,...(w=(R=n.parameters)==null?void 0:R.docs)==null?void 0:w.description}}};const se=["WithComments","LoggedIn","LongTeamName"];export{o as LoggedIn,n as LongTeamName,e as WithComments,se as __namedExportsOrder,me as default};
