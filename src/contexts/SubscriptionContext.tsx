import { createContext, useContext, useState, ReactNode } from 'react';
import { PlanTier, PLAN_FEATURES, UserSubscription } from '@/types/subscription';

interface SubscriptionContextValue {
  subscription: UserSubscription;
  features: typeof PLAN_FEATURES['free'];
  setPlan: (plan: PlanTier) => void;
}

const defaultSub: UserSubscription = {
  userId: 'local',
  plan: 'free',
  active: true,
};

const SubscriptionContext = createContext<SubscriptionContextValue>({
  subscription: defaultSub,
  features: PLAN_FEATURES.free,
  setPlan: () => {},
});

export const useSubscription = () => useContext(SubscriptionContext);

/** Local-first subscription provider — ready to be backed by auth + DB */
export const SubscriptionProvider = ({ children }: { children: ReactNode }) => {
  const [subscription, setSubscription] = useState<UserSubscription>(() => {
    try {
      const raw = localStorage.getItem('robocode_subscription');
      return raw ? JSON.parse(raw) : defaultSub;
    } catch { return defaultSub; }
  });

  const setPlan = (plan: PlanTier) => {
    const next = { ...subscription, plan };
    setSubscription(next);
    localStorage.setItem('robocode_subscription', JSON.stringify(next));
  };

  return (
    <SubscriptionContext.Provider value={{
      subscription,
      features: PLAN_FEATURES[subscription.plan],
      setPlan,
    }}>
      {children}
    </SubscriptionContext.Provider>
  );
};
