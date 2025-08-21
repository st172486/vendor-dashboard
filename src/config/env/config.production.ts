const config = {
  appId: "d31f44fd-11f3-43ba-a378-7b09df3bf900",
  aryaApiUrl: "https://leoforce.com/IAryaAPI/api",
  apiV1Url: "https://app.gocentriq.com/api",
  apiV2Url: "https://app.goarya.com/api/v2",
  apiV3Url: "https://app.goarya.com/api/v3",
  apiV4Url: "https://app.goarya.com/api/v3.1",
  apiV5Url: "https://app.goarya.com/api/v3.2",
  apiV6Url: "https://app.goarya.com/api/v3.3",

  urls: {
    appUrl: "https://app.goarya.com",
    accountsClient: "https://accountsapi.goarya.com",
  },

  auth: {
    cognito: {
      clientId: "7ukb1d9th26qbinougkabni8l0",
      poolId: "us-east-1_ykv3w7NGV",
      region: "us-east-1",
      domain: "aryaidentity.auth.us-east-1.amazoncognito.com",
      redirectUri: "https://app.goarya.com",
      identityPoolId: "us-east-1:63fdcba4-cdc5-45a5-a34f-db17fac31915",
      roleArn: "arn:aws:iam::700190100279:role/Cognito_arya_ui_identity_pool_prod_Auth_Role",
      revokeEndpoint: "https://auth.goarya.com/oauth2/",
    },
    sso: {
      loginUrl: "https://accounts.goarya.com",
      logoutRedirectUrl: "https://gocentriq.com/logout",
      sessionTokenRedirectUrl: "https://gocentriq.com/accounts/setsid",
    },
  },

  sso: {
    providers: [
      {
        path: "/lenovo",
        identifier: "Lenovo",
      },
      {
        path: "/samling",
        identifier: "Samling",
      },
      {
        path: "/leforce.net",
        identifier: "Leoforce.Net",
      },
      {
        path: "/adprm",
        identifier: "adprm",
      },
      {
        path: "/adpwn",
        identifier: "adpwn",
      },
    ],
  },
};

export default config;
