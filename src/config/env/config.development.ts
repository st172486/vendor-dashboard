const config = {
  appId: "d31f44fd-11f3-43ba-a378-7b09df3bf900",
  aryaApiUrl: "https://qa.leoforce.com/IAryaAPI/api",
  apiV1Url: "https://app-qa.gocentriq.com/api",
  // apiV1Url: 'https://localhost:5001/api/v1',
  apiV2Url: "https://app-qa.goarya.com/api/v2",
  // apiV3Url: 'https://localhost:5001/api/v3',
  // apiV4Url: 'https://localhost:5001/api/v3.1',
  // apiV5Url: 'https://localhost:5002/api/v3',
  apiV3Url: "https://app-qa.goarya.com/api/v3",
  apiV4Url: "https://app-qa.goarya.com/api/v3.1",
  apiV5Url: "https://app-qa.goarya.com/api/v3.2",
  apiV6Url: "https://app-qa.goarya.com/api/v3.3",
  urls: {
    appUrl: "https://app-qa.goarya.com",
    accountsClient: "https://accountsapi-qa.goarya.com",
  },

  auth: {
    cognito: {
      clientId: "11v64u80pnfsjfo6fb85vm3u6h",
      poolId: "us-east-1_CoBq70Cuo",
      region: "us-east-1",
      domain: "aryaidentity-qa.auth.us-east-1.amazoncognito.com",
      redirectUri: "https://app-qa.goarya.com",
      identityPoolId: "us-east-1:d844f23e-1352-4e05-a3e7-11d21ca157d9",
      roleArn: "arn:aws:iam::700190100279:role/Cognito_arya_ui_identity_pool_qa_Auth_Role",
      revokeEndpoint: "https://auth-qa.goarya.com/oauth2/",
    },
    sso: {
      loginUrl: "https://accounts-qa.goarya.com",
      logoutRedirectUrl: "http://localhost:3000/logout",
      sessionTokenRedirectUrl: "http://localhost:3000/accounts/setsid",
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
