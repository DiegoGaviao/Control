// Sistema de Feature Flags por Plano

export type PlanType = 'essentials' | 'professional' | 'enterprise' | 'free';

export interface PlanFeatures {
  ai_analyses: {
    monthly_limit: number; // -1 = ilimitado
    approaches: number | 'all'; // número de abordagens ou 'all'
  };
  patients: {
    limit: number; // -1 = ilimitado
  };
  financial: {
    basic?: boolean;
    full?: boolean;
    enterprise?: boolean;
  };
  ai_chat?: boolean;
  white_label?: boolean;
  custom_domain?: boolean;
  priority_support?: boolean;
  api_access?: boolean;
}

export const FEATURE_ACCESS: Record<PlanType, PlanFeatures> = {
  free: {
    ai_analyses: { monthly_limit: 2, approaches: 3 },
    patients: { limit: 5 },
    financial: { basic: true },
  },
  essentials: {
    ai_analyses: { monthly_limit: 5, approaches: 5 },
    patients: { limit: 30 },
    financial: { basic: true },
  },
  professional: {
    ai_analyses: { monthly_limit: 50, approaches: 'all' },
    patients: { limit: -1 },
    financial: { full: true },
    ai_chat: true,
    priority_support: true,
  },
  enterprise: {
    ai_analyses: { monthly_limit: -1, approaches: 'all' },
    patients: { limit: -1 },
    financial: { enterprise: true },
    white_label: true,
    custom_domain: true,
    priority_support: true,
    api_access: true,
  },
};

export function hasFeatureAccess(
  plan: PlanType,
  feature: keyof PlanFeatures
): boolean {
  const planFeatures = FEATURE_ACCESS[plan];
  return planFeatures[feature] !== undefined;
}

export function getFeatureLimit(
  plan: PlanType,
  feature: 'ai_analyses' | 'patients',
  limitType: 'monthly_limit' | 'limit' | 'approaches'
): number | string {
  const planFeatures = FEATURE_ACCESS[plan];
  if (feature === 'ai_analyses' && limitType === 'monthly_limit') {
    return planFeatures.ai_analyses.monthly_limit;
  }
  if (feature === 'ai_analyses' && limitType === 'approaches') {
    return planFeatures.ai_analyses.approaches;
  }
  if (feature === 'patients' && limitType === 'limit') {
    return planFeatures.patients.limit;
  }
  return 0;
}

export function canAccessFeature(
  plan: PlanType,
  feature: string
): { allowed: boolean; message?: string } {
  const planFeatures = FEATURE_ACCESS[plan];

  switch (feature) {
    case 'ai_chat':
      return {
        allowed: !!planFeatures.ai_chat,
        message: planFeatures.ai_chat
          ? undefined
          : 'Upgrade para Professional ou Enterprise para acessar o chat de IA',
      };
    case 'white_label':
      return {
        allowed: !!planFeatures.white_label,
        message: planFeatures.white_label
          ? undefined
          : 'Upgrade para Enterprise para personalização white label',
      };
    case 'api_access':
      return {
        allowed: !!planFeatures.api_access,
        message: planFeatures.api_access
          ? undefined
          : 'Upgrade para Enterprise para acesso à API',
      };
    default:
      return { allowed: true };
  }
}
