/** SaaS subscription types — modular, ready for backend integration */

export type PlanTier = 'free' | 'teacher' | 'premium';

export interface SubscriptionPlan {
  id: PlanTier;
  name: string;
  description: string;
  features: string[];
  price: number; // 0 for free
  currency: string;
}

export interface UserSubscription {
  userId: string;
  plan: PlanTier;
  expiresAt?: string; // ISO date
  active: boolean;
}

/** Feature flags controlled by plan tier */
export const PLAN_FEATURES: Record<PlanTier, {
  maxStudents: number;
  maxClasses: number;
  loopEnabled: boolean;
  bluetoothEnabled: boolean;
  analytics: boolean;
}> = {
  free: {
    maxStudents: 10,
    maxClasses: 2,
    loopEnabled: false,
    bluetoothEnabled: true,
    analytics: false,
  },
  teacher: {
    maxStudents: 50,
    maxClasses: 10,
    loopEnabled: true,
    bluetoothEnabled: true,
    analytics: true,
  },
  premium: {
    maxStudents: 999,
    maxClasses: 999,
    loopEnabled: true,
    bluetoothEnabled: true,
    analytics: true,
  },
};

export const PLANS: SubscriptionPlan[] = [
  {
    id: 'free',
    name: 'Gratuito',
    description: 'Para experimentar o RoboCode',
    features: ['Até 10 alunos', 'Até 2 turmas', 'Comandos básicos', 'Conexão Bluetooth'],
    price: 0,
    currency: 'BRL',
  },
  {
    id: 'teacher',
    name: 'Professor / Escola',
    description: 'Para uso em sala de aula',
    features: ['Até 50 alunos', 'Até 10 turmas', 'Comandos + Loop', 'Bluetooth', 'Relatórios'],
    price: 29.9,
    currency: 'BRL',
  },
  {
    id: 'premium',
    name: 'Premium',
    description: 'Acesso completo e ilimitado',
    features: ['Alunos ilimitados', 'Turmas ilimitadas', 'Todos os recursos', 'Suporte prioritário'],
    price: 59.9,
    currency: 'BRL',
  },
];
