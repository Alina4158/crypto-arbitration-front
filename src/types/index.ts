export * from './arbitrage';

// Типы для навигации
export interface MenuItem {
  key: string;
  icon: string;
  label: string;
}

export type MenuKey = '1' | '2' | '3';