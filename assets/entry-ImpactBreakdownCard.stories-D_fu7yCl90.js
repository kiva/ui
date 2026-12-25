import{a as Cr}from"./entry-apollo-story-mixin-BknzRbA6ws.js";import{c as Or}from"./entry-cookie-store-story-mixin-Bv_t57ys9l.js";import{i as t,a as Mr,s as qr,b as Qr}from"./entry-impact-stats-data-mock-CNarS_7J7W.js";import{_ as Rr}from"./entry-ImpactBreakdownCard-BNiTWUM2ax.js";import"./entry-country-facets-data-mock-l9X9_af47-.js";import"./entry-vue.esm-bundler-DCnEiam4xW.js";import"./entry-mdi-CcnOEUJzYu.js";import"./entry-KvButton-fT1As6oPmi.js";import"./entry-KvLoadingSpinner-CR1yYP-zcG.js";import"./entry-_plugin-vue_export-helper-9uN0dvLoeT.js";import"./entry-KvLightbox-Cgh1W1hfc5.js";import"./entry-printing-3cJlLTj0FH.js";import"./entry-KvMaterialIcon-BJZqH2yK35.js";import"./entry-KvLoadingPlaceholder-CKa9THuikD.js";import"./entry-KvLoadingText-C9KQWMr13x.js";import"./entry-KvPieChartV2-CG_mKf1by1.js";import"./entry-tokens-Cdn1heMTVo.js";import"./entry-KvTextLink-Y-X4pW_VSr.js";import"./entry-useBreakpoints-DDgreY1vpA.js";import"./entry-throttle-4FNEI5INvC.js";import"./entry-ImpactSectionCard-hk45C6l4qG.js";import"./entry-KvCardFrame-CDOeD4RvFk.js";import"./entry-KvThemeProvider-iYX9ZIy882.js";import"./entry-kivaColors-BJyFMChe18.js";import"./entry-KvPill-BcPmRef9f9.js";import"./entry-logReadQueryError-BL2yt7MPC5.js";import"./entry-logFormatter-C3zJjaAqCL.js";import"./entry-settingsUtils-DmiCd-vQln.js";import"./entry-get-URTN0AnQsa.js";import"./entry-_commonjsHelpers-Cpj98o6Yn6.js";import"./entry-get-CadldcjCrg.js";import"./entry-isSymbol-5pnFTpIKM9.js";import"./entry-index-COmIkRYU2t.js";import"./entry-useApolloQuery-BivvuIE-PX.js";import"./entry-vue-router-ykhWSPeYo1.js";import"./entry-lazyApolloOperation-COqpNXNIst.js";import"./entry-observerUtils-Cg16I4RRYc.js";import"./entry-_plugin-vue_export-helper-DlAUqK2UKH.js";const we={title:"Portfolio/ImpactStats/ImpactBreakdownCard"},r=({type:a="sector",my:o,loading:_=!1}={})=>{const{apollo:k}=Cr({queryResult:{data:{my:o,...Mr}},loading:_}).provide;return(()=>({components:{ImpactBreakdownCard:Rr},mixins:[Or()],provide:{apollo:_?{...k,readQuery:()=>null}:k},template:`<div style="max-width: 757px;"><impact-breakdown-card type="${a}" /></div>`})).bind({})},e={viewport:{defaultViewport:"largeBreakpoint"}},Vr=t({sectorLoans:qr.filter(a=>a!=="Entertainment").map((a,o)=>[a,15-o])}),Wr=t({activityLoans:Qr.filter(a=>a!=="Weaving").reverse().map((a,o)=>[a,15-o])}),$r=t({genderLoans:[["female",40],["male",12],["nonbinary",3],["unspecified",2]]}),N=t({sectorLoans:[],activityLoans:[],genderLoans:[],partnerLoans:[]}),s=r({my:t()});s.parameters=e;const n=r({my:Vr});n.parameters=e;const p=r({my:N});p.parameters=e;const m=r({my:t(),loading:!0});m.parameters=e;const c=r({my:null});c.parameters=e;const i=r({type:"activity",my:t()});i.parameters=e;const d=r({type:"activity",my:Wr});d.parameters=e;const y=r({type:"activity",my:N});y.parameters=e;const u=r({type:"activity",my:t(),loading:!0});u.parameters=e;const l=r({type:"activity",my:null});l.parameters=e;const g=r({type:"gender",my:t()});g.parameters=e;const L=r({type:"gender",my:$r});L.parameters=e;const v=r({type:"gender",my:N});v.parameters=e;const S=r({type:"gender",my:t(),loading:!0});S.parameters=e;const P=r({type:"gender",my:null});P.parameters=e;const E=r({type:"partner",my:t()});E.parameters=e;const f=r({type:"partner",my:t({partnerLoans:[[null,4]]})});f.parameters=e;const h=r({type:"partner",my:N});h.parameters=e;const A=r({type:"partner",my:t(),loading:!0});A.parameters=e;const G=r({type:"partner",my:null});G.parameters=e;var w,x,b;s.parameters={...s.parameters,docs:{...(w=s.parameters)==null?void 0:w.docs,source:{originalSource:`story({
  my: impactStatsLender()
})`,...(b=(x=s.parameters)==null?void 0:x.docs)==null?void 0:b.source}}};var B,D,I;n.parameters={...n.parameters,docs:{...(B=n.parameters)==null?void 0:B.docs,source:{originalSource:`story({
  my: everythingLent
})`,...(I=(D=n.parameters)==null?void 0:D.docs)==null?void 0:I.source}}};var C,O,M;p.parameters={...p.parameters,docs:{...(C=p.parameters)==null?void 0:C.docs,source:{originalSource:`story({
  my: noLoans
})`,...(M=(O=p.parameters)==null?void 0:O.docs)==null?void 0:M.source}}};var q,Q,R;m.parameters={...m.parameters,docs:{...(q=m.parameters)==null?void 0:q.docs,source:{originalSource:`story({
  my: impactStatsLender(),
  loading: true
})`,...(R=(Q=m.parameters)==null?void 0:Q.docs)==null?void 0:R.source}}};var V,W,$;c.parameters={...c.parameters,docs:{...(V=c.parameters)==null?void 0:V.docs,source:{originalSource:`story({
  my: null
})`,...($=(W=c.parameters)==null?void 0:W.docs)==null?void 0:$.source}}};var j,z,F;i.parameters={...i.parameters,docs:{...(j=i.parameters)==null?void 0:j.docs,source:{originalSource:`story({
  type: 'activity',
  my: impactStatsLender()
})`,...(F=(z=i.parameters)==null?void 0:z.docs)==null?void 0:F.source}}};var H,J,K;d.parameters={...d.parameters,docs:{...(H=d.parameters)==null?void 0:H.docs,source:{originalSource:`story({
  type: 'activity',
  my: everythingLentActivities
})`,...(K=(J=d.parameters)==null?void 0:J.docs)==null?void 0:K.source}}};var T,U,X;y.parameters={...y.parameters,docs:{...(T=y.parameters)==null?void 0:T.docs,source:{originalSource:`story({
  type: 'activity',
  my: noLoans
})`,...(X=(U=y.parameters)==null?void 0:U.docs)==null?void 0:X.source}}};var Y,Z,rr;u.parameters={...u.parameters,docs:{...(Y=u.parameters)==null?void 0:Y.docs,source:{originalSource:`story({
  type: 'activity',
  my: impactStatsLender(),
  loading: true
})`,...(rr=(Z=u.parameters)==null?void 0:Z.docs)==null?void 0:rr.source}}};var er,tr,ar;l.parameters={...l.parameters,docs:{...(er=l.parameters)==null?void 0:er.docs,source:{originalSource:`story({
  type: 'activity',
  my: null
})`,...(ar=(tr=l.parameters)==null?void 0:tr.docs)==null?void 0:ar.source}}};var or,sr,nr;g.parameters={...g.parameters,docs:{...(or=g.parameters)==null?void 0:or.docs,source:{originalSource:`story({
  type: 'gender',
  my: impactStatsLender()
})`,...(nr=(sr=g.parameters)==null?void 0:sr.docs)==null?void 0:nr.source}}};var pr,mr,cr;L.parameters={...L.parameters,docs:{...(pr=L.parameters)==null?void 0:pr.docs,source:{originalSource:`story({
  type: 'gender',
  my: everythingLentGenders
})`,...(cr=(mr=L.parameters)==null?void 0:mr.docs)==null?void 0:cr.source}}};var ir,dr,yr;v.parameters={...v.parameters,docs:{...(ir=v.parameters)==null?void 0:ir.docs,source:{originalSource:`story({
  type: 'gender',
  my: noLoans
})`,...(yr=(dr=v.parameters)==null?void 0:dr.docs)==null?void 0:yr.source}}};var ur,lr,gr;S.parameters={...S.parameters,docs:{...(ur=S.parameters)==null?void 0:ur.docs,source:{originalSource:`story({
  type: 'gender',
  my: impactStatsLender(),
  loading: true
})`,...(gr=(lr=S.parameters)==null?void 0:lr.docs)==null?void 0:gr.source}}};var Lr,vr,Sr;P.parameters={...P.parameters,docs:{...(Lr=P.parameters)==null?void 0:Lr.docs,source:{originalSource:`story({
  type: 'gender',
  my: null
})`,...(Sr=(vr=P.parameters)==null?void 0:vr.docs)==null?void 0:Sr.source}}};var Pr,Er,fr;E.parameters={...E.parameters,docs:{...(Pr=E.parameters)==null?void 0:Pr.docs,source:{originalSource:`story({
  type: 'partner',
  my: impactStatsLender()
})`,...(fr=(Er=E.parameters)==null?void 0:Er.docs)==null?void 0:fr.source}}};var hr,Ar,Gr;f.parameters={...f.parameters,docs:{...(hr=f.parameters)==null?void 0:hr.docs,source:{originalSource:`story({
  type: 'partner',
  my: impactStatsLender({
    partnerLoans: [[null, 4]]
  })
})`,...(Gr=(Ar=f.parameters)==null?void 0:Ar.docs)==null?void 0:Gr.source}}};var Nr,_r,kr;h.parameters={...h.parameters,docs:{...(Nr=h.parameters)==null?void 0:Nr.docs,source:{originalSource:`story({
  type: 'partner',
  my: noLoans
})`,...(kr=(_r=h.parameters)==null?void 0:_r.docs)==null?void 0:kr.source}}};var wr,xr,br;A.parameters={...A.parameters,docs:{...(wr=A.parameters)==null?void 0:wr.docs,source:{originalSource:`story({
  type: 'partner',
  my: impactStatsLender(),
  loading: true
})`,...(br=(xr=A.parameters)==null?void 0:xr.docs)==null?void 0:br.source}}};var Br,Dr,Ir;G.parameters={...G.parameters,docs:{...(Br=G.parameters)==null?void 0:Br.docs,source:{originalSource:`story({
  type: 'partner',
  my: null
})`,...(Ir=(Dr=G.parameters)==null?void 0:Dr.docs)==null?void 0:Ir.source}}};const xe=["Populated","EverythingLent","NoLoans","Loading","Error","ActivityPopulated","ActivityEverythingLent","ActivityNoLoans","ActivityLoading","ActivityError","GenderPopulated","GenderEverythingLent","GenderNoLoans","GenderLoading","GenderError","PartnerPopulated","PartnerDirectLoansOnly","PartnerNoLoans","PartnerLoading","PartnerError"];export{l as ActivityError,d as ActivityEverythingLent,u as ActivityLoading,y as ActivityNoLoans,i as ActivityPopulated,c as Error,n as EverythingLent,P as GenderError,L as GenderEverythingLent,S as GenderLoading,v as GenderNoLoans,g as GenderPopulated,m as Loading,p as NoLoans,f as PartnerDirectLoansOnly,G as PartnerError,A as PartnerLoading,h as PartnerNoLoans,E as PartnerPopulated,s as Populated,xe as __namedExportsOrder,we as default};
