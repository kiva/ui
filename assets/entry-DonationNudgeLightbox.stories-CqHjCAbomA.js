import{D as r}from"./entry-DonationNudgeLightbox-b9yzf9L50a.js";import{c as s}from"./entry-cookie-store-story-mixin-Bv_t57ys9l.js";import{a as p}from"./entry-apollo-story-mixin-5U_YI9jwRI.js";import"./entry-numeral-xVHG5DEP0A.js";import"./entry-_commonjsHelpers-Cpj98o6Yn6.js";import"./entry-KvButton-cw1m69HW-i.js";import"./entry-vue.esm-bundler-k3qsG0Z92Z.js";import"./entry-KvLoadingSpinner-DZNd_GWArT.js";import"./entry-_plugin-vue_export-helper-9uN0dvLoeT.js";import"./entry-KvTextInput-D9gmk5U2P8.js";import"./entry-mdi-CyCRaMRxIZ.js";import"./entry-attrs-C2OODjD6EW.js";import"./entry-KvMaterialIcon-D1Y-C2RAMq.js";import"./entry-experimentUtils-D2GPpobLuj.js";import"./entry-settingsUtils-DmiCd-vQln.js";import"./entry-get-URTN0AnQsa.js";import"./entry-get-CadldcjCrg.js";import"./entry-isSymbol-5pnFTpIKM9.js";import"./entry-index-COmIkRYU2t.js";import"./entry-logReadQueryError-BL2yt7MPC5.js";import"./entry-logFormatter-C3zJjaAqCL.js";import"./entry-_plugin-vue_export-helper-DlAUqK2UKH.js";import"./entry-KvLightbox-R6kR85VuFx.js";import"./entry-printing-CG-6yVQL-q.js";const m={visible:!0},q={title:"Components/Donation Nudge Lightbox",component:r,args:m},o=(e,{argTypes:a})=>({props:Object.keys(a),components:{DonationNudgeLightbox:r},mixins:[s(),p()],setup(){return e},template:`
        <donation-nudge-lightbox
            :loan-count="1"
            :loan-reservation-total="25"
            :visible="visible"
            :close-nudge-lightbox="() => {}"
            :update-donation-to="() => {}"
            :has-custom-donation="false"
            description="Lorem Ipsum"
            :current-donation-amount="'3.75'"
         />
        `});var t,n,i;o.parameters={...o.parameters,docs:{...(t=o.parameters)==null?void 0:t.docs,source:{originalSource:`(args, {
  argTypes
}) => ({
  props: Object.keys(argTypes),
  components: {
    DonationNudgeLightbox
  },
  mixins: [cookieStoreStoryMixin(), apolloStoryMixin()],
  setup() {
    return args;
  },
  template: \`
        <donation-nudge-lightbox
            :loan-count="1"
            :loan-reservation-total="25"
            :visible="visible"
            :close-nudge-lightbox="() => {}"
            :update-donation-to="() => {}"
            :has-custom-donation="false"
            description="Lorem Ipsum"
            :current-donation-amount="'3.75'"
         />
        \`
})`,...(i=(n=o.parameters)==null?void 0:n.docs)==null?void 0:i.source}}};const w=["Default"];export{o as Default,w as __namedExportsOrder,q as default};
