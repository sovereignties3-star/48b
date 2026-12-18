/**
 * Auto-generated Environments & Base URLs
 * Generated: 2026-12-17T22:57:04.606Z
 */

export interface ServerConfig {
  url: string;
  description: string;
  environment: 'production' | 'sandbox' | 'mock' | 'custom';
}

export interface SpecEnvironments {
  title: string;
  format: string;
  servers: ServerConfig[];
}

export const SPEC_ENVIRONMENTS: Record<string, SpecEnvironments> = {
  "Accounts_AccountTransactions_FinancialDetails_Digital_Domain_OpenAPI-2-swagger__1__yaml": {
    "title": "Accounts_AccountTransactions_FinancialDetails_Digital_Domain_OpenAPI",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://127.0.0.1/openapi/accounttransactions/findtls/v1",
        "description": "CUSTOM Server",
        "environment": "custom"
      }
    ]
  },
  "Auth_Digital_Public_Token_Api-2-swagger__1__yaml": {
    "title": "Token Authorization",
    "format": "swagger_2",
    "servers": [
      {
        "url": "/api/identity/auth/v1",
        "description": "Default Swagger 2.0 Base URL",
        "environment": "sandbox"
      }
    ]
  },
  "Broker_API_postman_collection_json_txt": {
    "title": "Broker API",
    "format": "postman",
    "servers": [
      {
        "url": "https://sandbox.api.example.com",
        "description": "Postman Target Environment",
        "environment": "sandbox"
      }
    ]
  },
  "CardAccountBalanceTransferEligibility_OpenAPI-4-swagger_yaml": {
    "title": "CardAccountBalanceTransferEligibility_OpenAPI",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://127.0.0.1/openapi/v1/accounts/loans/balanceTransfers",
        "description": "CUSTOM Server",
        "environment": "custom"
      }
    ]
  },
  "IAM_TokenManagement_PartnerOauth2AuthorizationCodeManagement_Digital_Domain_OpenAPI-3-swagger__1__yaml": {
    "title": "IAM_TokenManagement_PartnerOauth2AuthorizationCodeManagement_Digital_Domain_OpenAPI",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://127.0.0.1/openapi/iam/tokenManagement/partner/authCode/oauth2/cgw/v1",
        "description": "CUSTOM Server",
        "environment": "custom"
      }
    ]
  },
  "IAM_TokenManagement_PartnerOauth2AuthorizationCodeManagement_Digital_Domain_OpenAPI-3-swagger_yaml": {
    "title": "IAM_TokenManagement_PartnerOauth2AuthorizationCodeManagement_Digital_Domain_OpenAPI",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://127.0.0.1/openapi/iam/tokenManagement/partner/authCode/oauth2/cgw/v1",
        "description": "CUSTOM Server",
        "environment": "custom"
      }
    ]
  },
  "Oauth20_Authorize_Api-5-swagger_yaml__1_": {
    "title": "Token Authorization",
    "format": "openapi_3",
    "servers": [
      {
        "url": "/api/identity/auth/v1",
        "description": "CUSTOM Server",
        "environment": "custom"
      }
    ]
  },
  "Oauth2_Security_Idp_Api-4-swagger_yaml": {
    "title": "Consent Authorization",
    "format": "openapi_3",
    "servers": [
      {
        "url": "/api/identity/v1",
        "description": "CUSTOM Server",
        "environment": "custom"
      }
    ]
  },
  "Openbanking_Customerprofile_Orchestrator_Api-5-swagger_yaml": {
    "title": "Customers Profiles",
    "format": "openapi_3",
    "servers": [
      {
        "url": "/api/custmgmt/profiles/v1",
        "description": "CUSTOM Server",
        "environment": "custom"
      }
    ]
  },
  "PayPal_APIs_postman_collection_json_txt": {
    "title": "PayPal APIs",
    "format": "postman",
    "servers": [
      {
        "url": "https://sandbox.api.example.com",
        "description": "Postman Target Environment",
        "environment": "sandbox"
      }
    ]
  },
  "RewardLinkageShopWithPoints_OpenAPI-4-swagger_yaml__1_": {
    "title": "RewardLinkageShopWithPoints_OpenAPI",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://127.0.0.1/openapi/v1/rewards/shopWithPoints",
        "description": "CUSTOM Server",
        "environment": "custom"
      }
    ]
  },
  "RewardRedemptionSelectAndCredit_OpenAPI-5-swagger_yaml__1_": {
    "title": "RewardRedemptionSelectAndCredit_OpenAPI",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://127.0.0.1/openapi/v1/rewards/selectAndCredit/redemption",
        "description": "CUSTOM Server",
        "environment": "custom"
      }
    ]
  },
  "SecurityE2EKeyExchangePreLogin_Partner_OpenAPI-5-swagger_yaml": {
    "title": "SecurityE2EKeyExchangePreLogin_Partner_OpenAPI",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://127.0.0.1/openapi/partner/v1/prelogin/security/e2eKey",
        "description": "CUSTOM Server",
        "environment": "custom"
      }
    ]
  },
  "Statement_Digital_Orchestration_Api-5-swagger_yaml__1_": {
    "title": "Account Statements",
    "format": "openapi_3",
    "servers": [
      {
        "url": "/api/docmgmt/acctStmt/v1",
        "description": "CUSTOM Server",
        "environment": "custom"
      }
    ]
  },
  "TaxStatement_Digital_Orchestration_Api-1-swagger_yaml__1_": {
    "title": "TaxStatement_Digital_Orchestation",
    "format": "openapi_3",
    "servers": [
      {
        "url": "/gcgapi/docmgmt/taxforms/v1",
        "description": "CUSTOM Server",
        "environment": "custom"
      }
    ]
  },
  "api_reference__1__json": {
    "title": "VisaNet Connect - Issuing",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.api.visa.com",
        "description": "Sandbox server",
        "environment": "sandbox"
      }
    ]
  },
  "api_reference__10__json": {
    "title": "B2B Virtual Account Payment Method",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.api.visa.com",
        "description": "Sandbox server",
        "environment": "sandbox"
      }
    ]
  },
  "api_reference__11__json": {
    "title": "Visa DCVV2 Generate",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.api.visa.com",
        "description": "Sandbox server",
        "environment": "sandbox"
      }
    ]
  },
  "api_reference__12__json": {
    "title": "Visa Pay",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.api.visa.com",
        "description": "Sandbox server",
        "environment": "sandbox"
      }
    ]
  },
  "api_reference__13__json": {
    "title": "Click to Pay",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.api.visa.com",
        "description": "Sandbox server",
        "environment": "sandbox"
      }
    ]
  },
  "api_reference__14__json": {
    "title": "Visa Card Program Management",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.api.visa.com",
        "description": "Sandbox server",
        "environment": "sandbox"
      }
    ]
  },
  "api_reference__15__json": {
    "title": "Visa BIN Attribute Sharing Service",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.api.visa.com",
        "description": "Sandbox server",
        "environment": "sandbox"
      }
    ]
  },
  "api_reference__16__json": {
    "title": "Foreign Exchange Rates",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.api.visa.com",
        "description": "Sandbox server",
        "environment": "sandbox"
      }
    ]
  },
  "api_reference__17__json": {
    "title": "Card on File Data Inquiry",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.api.visa.com",
        "description": "Sandbox server",
        "environment": "sandbox"
      }
    ]
  },
  "api_reference__18__json": {
    "title": "Visa Payment Passkey ",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.api.visa.com",
        "description": "Sandbox server",
        "environment": "sandbox"
      }
    ]
  },
  "api_reference__19__json": {
    "title": "Visa Consumer Authentication Service",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.api.visa.com",
        "description": "Sandbox server",
        "environment": "sandbox"
      }
    ]
  },
  "api_reference__3__json": {
    "title": "DPS Card and Account Services",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.api.visa.com",
        "description": "Sandbox server",
        "environment": "sandbox"
      }
    ]
  },
  "api_reference__4__json": {
    "title": "Visa Travel Notification Service",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.api.visa.com",
        "description": "Sandbox server",
        "environment": "sandbox"
      }
    ]
  },
  "api_reference__5__json": {
    "title": "Visa Credit Card Application",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.api.visa.com",
        "description": "Sandbox server",
        "environment": "sandbox"
      }
    ]
  },
  "api_reference__6__json": {
    "title": "Visa Direct Connect",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.api.visa.com",
        "description": "Sandbox server",
        "environment": "sandbox"
      }
    ]
  },
  "api_reference__8__json": {
    "title": "Kernel in the Cloud",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.api.visa.com",
        "description": "Sandbox server",
        "environment": "sandbox"
      }
    ]
  },
  "api_reference__9__json": {
    "title": "Visa Accounts Receivable Manager",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.api.visa.com",
        "description": "Sandbox server",
        "environment": "sandbox"
      }
    ]
  },
  "api_reference_json": {
    "title": "Visa Direct",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.api.visa.com",
        "description": "Sandbox server",
        "environment": "sandbox"
      }
    ]
  },
  "aws-storage-gateway_openapi_json": {
    "title": "AWS Storage Gateway Enterprise API (54 Operations)",
    "format": "openapi_3",
    "servers": [
      {
        "url": "http://127.0.0.1:3000",
        "description": "CUSTOM Server",
        "environment": "custom"
      }
    ]
  },
  "finicity-apimatic-20220106_yaml": {
    "title": "Finicity API",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://api.finicity.com",
        "description": "Production",
        "environment": "production"
      }
    ]
  },
  "openapi__3__json": {
    "title": "Custody",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://sandbox.usbank.com/wmis/custody-services/v1",
        "description": "Sandbox URL",
        "environment": "sandbox"
      },
      {
        "url": "https://alpha-api2.usbank.com/wmis/custody-services/v1",
        "description": "UAT URL",
        "environment": "custom"
      },
      {
        "url": "https://api2.usbank.com/wmis/custody-services/v1",
        "description": "Production URL",
        "environment": "custom"
      }
    ]
  },
  "openapi__4__json": {
    "title": "Access Online Transactions and Orders",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://apip2.usbank.com/access-online-transactions/v1",
        "description": "Production gateway",
        "environment": "custom"
      },
      {
        "url": "https://alpha-apip2.usbank.com/access-online-transactions/v1",
        "description": "UAT gateway",
        "environment": "custom"
      }
    ]
  },
  "openapi__5__json": {
    "title": "Virtual Card Payments",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://apip2.usbank.com/virtual-cards/v2",
        "description": "Production gateway",
        "environment": "custom"
      },
      {
        "url": "https://alpha-apip2.usbank.com/virtual-cards/v2",
        "description": "UAT gateway",
        "environment": "custom"
      }
    ]
  },
  "openapi__6__json": {
    "title": "Corporate Account Information",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://api2.usbank.com/commercial-banking/account-management/v2",
        "description": "Production environment",
        "environment": "custom"
      },
      {
        "url": "https://cert-api2.usbank.com/commercial-banking/account-management/v2",
        "description": "Certification environment",
        "environment": "custom"
      },
      {
        "url": "https://api2.usbank.com/certification/commercial-banking/account-management/v2",
        "description": "Legacy certification environment",
        "environment": "custom"
      },
      {
        "url": "https://sandbox.usbank.com/commercial-banking/account-management/v2",
        "description": "Sandbox environment",
        "environment": "sandbox"
      }
    ]
  },
  "openapi-1_json": {
    "title": "Citibank Multi-Market OpenAPI Catalog (openapi-1.json)",
    "format": "citi_catalog",
    "servers": [
      {
        "url": "https://127.0.0.1/openapi/open-banking/v3.1/cbpii",
        "description": "United Kingdom • Citi Private Bank • Confirmation of Funds API",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/moneyMovement/crossBorderWireTransfers",
        "description": "United Kingdom • Retail Bank • MoneyMovementCrossBorderWireTransfer",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/moneyMovement/internalDomesticTransfers",
        "description": "United Kingdom • Retail Bank • MoneyMovementInternalDomesticTransfers",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/open-banking/v3.1/pisp",
        "description": "United Kingdom • Citi Private Bank • Payment Initiation API",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/emea/moneyMovement/sepaTransfers",
        "description": "United Kingdom • Retail Bank • MoneyMovementSEPATransfers_EMEA",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/paymentInitiation/{accountId}/repeatingPayments",
        "description": "United Kingdom • Retail Bank • MoneyMovement_InterInstitutionPTPTransfer_RepeatingPayments_Digital_Domain",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/authCode/oauth2/token/{countrycode}/{businesscode}",
        "description": "United Kingdom • Retail Bank • Oauth2AccessTokenRetrieval",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/moneyMovement/payees/sourceAccounts",
        "description": "United Kingdom • Retail Bank • MoneyMovementAllAccountPayeeEligibility",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/accounts/clearData/retrieve",
        "description": "United Kingdom • Retail Bank • Foundations_DataEncryption_ClearDataRetrieval_Digital_Domain",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/clientCredentials/oauth2/token",
        "description": "United Kingdom • Retail Bank • Oauth2ClientCredentialTokenManagement",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/open-banking/v3.1/aisp",
        "description": "United Kingdom • Citi Private Bank • Account and Transaction API",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/paymentInitiation/repeatingPayments",
        "description": "United Kingdom • Retail Bank • MoneyMovement_InterInstitutionPTPTransfer_Digital_Domain",
        "environment": "mock"
      },
      {
        "url": "/openapi/authCode/oauth2",
        "description": "United Kingdom • Retail Bank • OAuth2AuthCodeManagement",
        "environment": "production"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/moneyMovement/externalDomesticTransfers",
        "description": "United Kingdom • Retail Bank • MoneyMovementExternalDomesticTransfers",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/oidcapi/oauth2",
        "description": "United Kingdom • Citi Private Bank • Security Profile",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/citi",
        "description": "United Kingdom • Citi Private Bank • Dynamic Client Registration",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/creditChargeCard/creditPlan/epp/refund",
        "description": "Singapore • Retail Bank • CardCreditPlanEppRefund",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/mfa",
        "description": "Singapore • Retail Bank • MFA",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/issuedDeviceAdministration/accessToken",
        "description": "Singapore • Retail Bank • Oauth2AccessTokenManagement",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/creditCards/rewards/pointBalance",
        "description": "Singapore • Retail Bank • RewardPointBalance",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/accounts",
        "description": "Singapore • Retail Bank • AccountListingAndDetails",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/rewards/selectAndCredit/redemption",
        "description": "Singapore • Retail Bank • RewardRedemptionSelectAndCredit",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/insurance/bookings",
        "description": "Singapore • Retail Bank • InsuranceBooking_OpenAPI",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/insurance/bookings/sourceAccounts",
        "description": "Singapore • Retail Bank • InsuranceSourceAccountEligibility",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/apac/onboarding/products/unsecured/applications",
        "description": "Singapore • Retail Bank • OnboardingUnsecuredProductsApplicationAdd",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/cardAuth/oauth2",
        "description": "Singapore • Retail Bank • OAuth2CardAuthorizationTokenManagement",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/partner/v1/moneyMovement/cards/purchases",
        "description": "Singapore • Retail Bank • CardPurchaseMaintenance_Partner",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/partner/v1/cards",
        "description": "Singapore • Retail Bank • CardListing_Partner",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/prospectCampaignExecution/leads",
        "description": "Singapore • Citi Global Wealth • Customers_CustomerDemographics_Prospect_Digital_Domain",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/rewards/shopWithPoints/redemption",
        "description": "Singapore • Retail Bank • RewardRedemptionShopWithPoints",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/documents/documentServices/prospect/v1",
        "description": "Singapore • Citi Global Wealth • Documents_DocumentServices_Prospect_Digital_Domain_OpenAPI",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/partner/v1/customers/profiles",
        "description": "Singapore • Retail Bank • CustomerProfileMaintenance_Partner",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/emea/onboarding/applications/{applicationId}/offerAcceptance",
        "description": "United Arab Emirates • Retail Bank • OnboardingApplicationOfferAcceptance_EMEA",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/emea/onboarding/applications/{applicationId}/inPrincipleApprovals",
        "description": "United Arab Emirates • Retail Bank • OnboardingUnsecuredProductsInPrincipleApprovals_EMEA",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/emea/onboarding/applications/{applicationId}/products/unsecured",
        "description": "United Arab Emirates • Retail Bank • OnboardingUnsecuredProductsApplicationMaintenance_EMEA",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/emea/onboarding/applications",
        "description": "United Arab Emirates • Retail Bank • OnboardingApplicationMaintenance_EMEA",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/hkreg/sme/v1",
        "description": "Hong Kong • Retail Bank • IAM_TokenManagement_OIDC_SME_Digital_Regulatory_OpenAPI",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/hkreg",
        "description": "Hong Kong • Retail Bank • IAM_TokenManagement_Oauth2_HKMA_Digital_Domain_OpenAPI",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/hkreg/v1/accounts/revokedConsents/events",
        "description": "Hong Kong • Retail Bank • RevokedEvents HKMA",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/hkreg/retail/v1",
        "description": "Hong Kong • Retail Bank • IAM_TokenManagement_OIDC_Retail_Digital_Regulatory_OpenAPI",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/hkreg/v2/accounts",
        "description": "Hong Kong • Retail Bank • Accounts_AccountDetails_Hkma_Digital_Regulatory_OpenAPI_V2",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/hkreg/v1/accounts-consents",
        "description": "Hong Kong • Retail Bank • IAM_TokenManagement_Consent_HKMA_Digital_Domain_OpenAPI",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/hkreg/v1/accounts",
        "description": "Hong Kong • Retail Bank • Accounts_AccountDetails_Hkma_Digital_Regulatory_OpenAPI",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/security/e2eKey",
        "description": "Hong Kong • Retail Bank • SecurityE2EKeyExchange",
        "environment": "mock"
      },
      {
        "url": "/api/identity/auth/v1",
        "description": "United States • Retail Bank • Token Authorization",
        "environment": "production"
      },
      {
        "url": "/api/dcr/v1/authorize",
        "description": "United States • Retail Bank • Dynamic Client Registration Authorization",
        "environment": "production"
      },
      {
        "url": "https://127.0.0.1/openapi/iam/tokenManagement/partner/authCode/oauth2/cgw/v1",
        "description": "United States • Citi Global Wealth • IAM_TokenManagement_PartnerOauth2AuthorizationCodeManagement_Digital_Domain_OpenAPI",
        "environment": "mock"
      },
      {
        "url": "/api/docmgmt/acctStmt/v1",
        "description": "United States • Retail Bank • Account Statements",
        "environment": "production"
      },
      {
        "url": "https://localhost/api/productDirectory/v1",
        "description": "United States • Retail Bank • Products",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/api/acctmgmt/acctfin",
        "description": "United States • Retail Bank • FDX Accounts",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/api/billmgmt/billpay/v2",
        "description": "United States • Retail Bank • FDX Scheduled Payments",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/accounttransactions/findtls/v1",
        "description": "United States • Citi Global Wealth • Accounts_AccountTransactions_FinancialDetails_Digital_Domain",
        "environment": "mock"
      },
      {
        "url": "https://localhost/api/accounts/account-transactions/partner/v1",
        "description": "United States • Retail Bank • Accounts and Transactions",
        "environment": "mock"
      },
      {
        "url": "/api/custmgmt/profiles/v1",
        "description": "United States • Retail Bank • Customers Profiles",
        "environment": "production"
      },
      {
        "url": "https://127.0.0.1/api/custmgmt/profiles/v2",
        "description": "United States • Retail Bank • FDX Customer Profiles",
        "environment": "mock"
      },
      {
        "url": "/api/identity/v1",
        "description": "United States • Retail Bank • Consent Authorization",
        "environment": "production"
      },
      {
        "url": "/api/dcr/v1",
        "description": "United States • Retail Bank • Dynamic Client Registration",
        "environment": "production"
      },
      {
        "url": "https://127.0.0.1/api/acctmgmt/acctfin/accttrans",
        "description": "United States • Retail Bank • FDX Transactions",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/api/docmgmt/acctStmt/v2",
        "description": "United States • Retail Bank • FDX Account Statements",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/partner/accounts/{accountId}/transactions",
        "description": "Poland • Bank Handlowy w Warszawie S.A. • PSD2 Transaction",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/moneyMovement/payees",
        "description": "Poland • Bank Handlowy w Warszawie S.A. • MoneyMovementPayeeManagement",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/paymentInitiation/multipleTransfers",
        "description": "Poland • Bank Handlowy w Warszawie S.A. • MoneyMovementMultipleTransfers",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/accounts/{accountId}/funds/sufficiencyCheck",
        "description": "Poland • Bank Handlowy w Warszawie S.A. • Accounts_AccountFeatureEligibility_BalanceCheck_Digital_Domain",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/accounts/{accountId}/transactions",
        "description": "Poland • Bank Handlowy w Warszawie S.A. • AccountTransactionListingAndDetails",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/paymentInitiation/adhoc/multipleTransfers",
        "description": "Poland • Bank Handlowy w Warszawie S.A. • MoneyMovementAdhocMultipleTransfers",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/moneyMovement/sepaTransfers",
        "description": "Poland • Bank Handlowy w Warszawie S.A. • MoneyMovement_InterInstitutionPTPTransfer_SEPA_Digital_Domain",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/paymentInitiation/bulk/sourceAccountAndPayees/eligibility",
        "description": "Poland • Bank Handlowy w Warszawie S.A. • MoneyMovementBulkSourceAccountPayeeEligibility",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/v1/auth/clients/register",
        "description": "Poland • Bank Handlowy w Warszawie S.A. • IAM_IdentityPolicy_ClientRegistration_Digital_Domain",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/foundations/outageMaintenance/discovery/retrieval/v1",
        "description": "Poland • Bank Handlowy w Warszawie S.A. • Outage Maintenance",
        "environment": "mock"
      },
      {
        "url": "https://127.0.0.1/openapi/customers/customerDemographics/digital/v1",
        "description": "Poland • Bank Handlowy w Warszawie S.A. • Customers_CustomerDemographics_Digital_Domain_OpenAPI",
        "environment": "mock"
      }
    ]
  },
  "openapi_json": {
    "title": "Incoming webhooks",
    "format": "openapi_3",
    "servers": [
      {
        "url": "https://api2.usbank.com/event-notifications/webhook/v1",
        "description": "Production URL",
        "environment": "custom"
      },
      {
        "url": "https://alpha-api2.usbank.com/event-notifications/webhook/v1",
        "description": "UAT URL",
        "environment": "custom"
      }
    ]
  },
  "paymentservices-v3-swagger_yaml": {
    "title": "Payment Services",
    "format": "swagger_2",
    "servers": [
      {
        "url": "https://$(catalog.host)/paymentservices/v3",
        "description": "HTTPS Server",
        "environment": "production"
      }
    ]
  },
  "sovereign-wallets-v3_openapi_json": {
    "title": "Sovereign Wallet Mask Version 3 (WALLETS Env Linked)",
    "format": "openapi_3",
    "servers": [
      {
        "url": "http://127.0.0.1:3000",
        "description": "CUSTOM Server",
        "environment": "custom"
      }
    ]
  }
};

export function getDefaultBaseUrl(specId: string): string {
  const spec = SPEC_ENVIRONMENTS[specId];
  if (!spec || !spec.servers || spec.servers.length === 0) {
    return 'https://sandbox.api.example.com';
  }
  const sandbox = spec.servers.find(s => s.environment === 'sandbox');
  return (sandbox || spec.servers[0]).url;
}
