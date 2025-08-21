const config = {
  appId: "d31f44fd-11f3-43ba-a378-7b09df3bf900",
  aryaApiUrl: "https://staging.leoforce.com/IAryaAPI/api",
  apiV1Url: "https://app-staging.gocentriq.com/api",
  apiV2Url: "https://app-staging.goarya.com/api/v2",
  apiV3Url: "https://app-staging.goarya.com/api/v3",
  apiV4Url: "https://app-staging.goarya.com/api/v3.1",
  apiV5Url: "https://app-staging.goarya.com/api/v3.2",
  apiV6Url: "https://app-staging.goarya.com/api/v3.3",

  urls: {
    appUrl: "https://app-staging.goarya.com",
    accountsClient: "https://accountsapi-staging.goarya.com",
  },

  auth: {
    cognito: {
      clientId: "7vtslg5jbkjt2dnec3saajv7dm",
      poolId: "us-east-1_OmTFZPYTB",
      region: "us-east-1",
      domain: "aryaidentity-staging.auth.us-east-1.amazoncognito.com",
      redirectUri: "https://app-staging.goarya.com",
      identityPoolId: "us-east-1:cb56fabb-aaef-4c30-badc-5dd321a47031",
      roleArn: "arn:aws:iam::700190100279:role/Cognito_arya_ui_identity_pool_staging_Auth_Role",
      revokeEndpoint: "https://auth-staging.goarya.com/oauth2/",
    },
    sso: {
      loginUrl: "https://accounts-staging.goarya.com",
      logoutRedirectUrl: "https://app-staging.gocentriq.com/logout",
      sessionTokenRedirectUrl: "https://app-staging.gocentriq.com/accounts/setsid",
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
