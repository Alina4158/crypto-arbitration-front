// src/types/arbitrage.ts

export interface ArbitrageData {
    id: string;
    fromExchange?: string;
    toExchange?: string;
    pairName: string;
    buyPrice: number;
    sellPrice?: number;
    totalFees?: number;
    spread: number;
    netProfit: number;
    buyLink?: string;
    sellLink?: string;
    fromExchangeImgLink?: string;
    toExchangeImgLink?: string;
    withdrawLink?: string;
    depositLink?: string;

    // внутреннее поле для анимации AG Grid
    _updateTick?: number;
}

export interface WebSocketEvent {
    type: 'INSERT' | 'UPDATE' | 'DELETE';
    data: ArbitrageData | { id: string };
}

export type SubscriptionType = 'in-exchange' | 'out-exchange';

export interface ConnectionStatus {
    connected: boolean;
    connecting: boolean;
    error: Error | null;
}

export interface ArbitrageTableProps {
    loading?: boolean;
    error?: Error | null;
}