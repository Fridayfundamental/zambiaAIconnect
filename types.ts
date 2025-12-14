export interface Message {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface UserBalance {
  credits: number; // 1 credit = 1 interaction
  isPremium: boolean;
}

export interface PricingPackage {
  id: string;
  name: string;
  price: number; // in Kwacha
  credits: number;
  description: string;
  color: string;
}

export enum AppView {
  HOME = 'HOME',
  CHAT = 'CHAT',
  TOPUP = 'TOPUP',
  ANALYTICS = 'ANALYTICS',
  HISTORY = 'HISTORY'
}

export type PaymentProvider = 'AIRTEL' | 'MTN' | 'ZAMTEL';