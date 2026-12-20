export interface AuthUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  company: string | null;
  phone: string | null;
  country: string | null;
  industry: string | null;
  jobTitle: string | null;
  newsletterOptIn: boolean;
  role: string;
  onboardingCompletedAt: string | null;
  marketProfile: {
    regionCity: string | null;
    currency: string | null;
    procurementCategories: string[];
    commodities: string[];
    purchaseMix: string | null;
    sourcingCountries: string[];
    tradeLanes: string[];
    procurementChallenges: string[];
  } | null;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

export interface RequestLoginCodeInput {
  email: string;
  mode: 'LOGIN' | 'SIGNUP' | 'HEALTH_CHECK';
}

export interface RequestLoginCodeResponse {
  message: string;
  expiresInSeconds: number;
  developmentCode?: string;
}

export interface VerifyLoginCodeInput extends RequestLoginCodeInput {
  code: string;
  campaignEntryAsset?: 'Health Check';
}

export interface CompleteOnboardingInput {
  firstName: string;
  lastName: string;
  company: string;
  jobTitle: string;
  phone?: string;
  country: string;
  regionCity?: string;
  preferredCurrency: string;
  industry: string;
  procurementCategories: string[];
  commodities: string[];
  purchaseMix?: string;
  sourcingCountries: string[];
  tradeLanes: string[];
  procurementChallenges: string[];
  newsletterOptIn: boolean;
}
