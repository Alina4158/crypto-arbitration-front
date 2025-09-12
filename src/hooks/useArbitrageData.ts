import type {ArbitrageData, SubscriptionType, WebSocketEvent} from "../types";
import { useCallback, useRef, useState } from "react";
import webSocketService from "../services/websocket/websocketService.ts";

export interface UseArbitrageDataReturn {
    data: ArbitrageData[];
    loading: boolean;
    error: Error | null;
    subscribe: () => (() => void) | null;
    unsubscribe: () => void;
    clearData: () => void;
}

interface ArbitrageDataWithTick extends ArbitrageData {
    _updateTick?: number;
}

// Хук для подписки на данные арбитража
export const useArbitrageData = (subscriptionType: SubscriptionType): UseArbitrageDataReturn => {
    const [data, setData] = useState<ArbitrageDataWithTick[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<Error | null>(null);
    const unsubscribeRef = useRef<(() => void) | null>(null);
    const tickRef = useRef<number>(0);

    const handleWebSocketEvents = useCallback((events: WebSocketEvent[]): void => {
        setLoading(false);
        setError(null);

        if (!Array.isArray(events)) {
            console.warn('Expected array of events, got:', events);
            return;
        }

        tickRef.current += 1; // уникальный "тикт" для обновлений

        events.forEach(event => {
            const { type, data: eventData } = event;

            setData(prevData => {
                switch (type) {
                    case 'INSERT': {
                        const exists = prevData.find(item => item.id === eventData.id);
                        if (exists) return prevData;

                        const newItem: ArbitrageDataWithTick = {
                            ...(eventData as ArbitrageData),
                            _updateTick: tickRef.current
                        };
                        return [...prevData, newItem];
                    }

                    case 'UPDATE': {
                        // заменяем объект полностью, добавляем _updateTick
                        return prevData.map(item =>
                            item.id === eventData.id
                                ? { ...(item as ArbitrageDataWithTick), ...(eventData as ArbitrageData), _updateTick: tickRef.current }
                                : item
                        );
                    }

                    case 'DELETE': {
                        return prevData.filter(item => item.id !== eventData.id);
                    }

                    default:
                        return prevData;
                }
            });
        });
    }, []);

    const subscribe = useCallback((): (() => void) | null => {
        if (!webSocketService.isConnected()) {
            console.warn('WebSocket is not connected, cannot subscribe');
            return null;
        }

        try {
            setLoading(true);
            setError(null);

            const unsubscribeFn = subscriptionType === 'in-exchange'
                ? webSocketService.subscribeToInExchangeArbitrage(handleWebSocketEvents)
                : webSocketService.subscribeToOutExchangeArbitrage(handleWebSocketEvents);

            unsubscribeRef.current = unsubscribeFn;
            return unsubscribeFn;
        } catch (err) {
            const error = err instanceof Error ? err : new Error('Subscription failed');
            setError(error);
            setLoading(false);
            console.error('Subscription error:', error);
            return null;
        }
    }, [subscriptionType, handleWebSocketEvents]);

    const unsubscribe = useCallback((): void => {
        if (unsubscribeRef.current) {
            unsubscribeRef.current();
            unsubscribeRef.current = null;
        }
        setLoading(true);
    }, []);

    const clearData = useCallback((): void => {
        setData([]);
        setError(null);
        setLoading(true);
    }, []);

    return {
        data,
        loading,
        error,
        subscribe,
        unsubscribe,
        clearData,
    };
};
