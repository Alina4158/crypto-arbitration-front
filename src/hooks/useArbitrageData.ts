import type {ArbitrageData, SubscriptionType, WebSocketEvent} from "../types";
import {useCallback, useRef, useState} from "react";
import webSocketService from "../services/websocket/websocketService.ts";

export interface UseArbitrageDataReturn {
    data: ArbitrageData[];
    loading: boolean;
    error: Error | null;
    subscribe: () => (() => void) | null;
    unsubscribe: () => void;
    clearData: () => void;
}

// Хук для подписки на данные арбитража
export const useArbitrageData = (subscriptionType: SubscriptionType): UseArbitrageDataReturn => {
    const [data, setData] = useState<ArbitrageData[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<Error | null>(null);
    const unsubscribeRef = useRef<(() => void) | null>(null);

    const handleWebSocketEvents = useCallback((events: WebSocketEvent[]): void => {
        setLoading(false);
        setError(null);

        if (!Array.isArray(events)) {
            console.warn('Expected array of events, got:', events);
            return;
        }

        events.forEach(event => {
            const { type, data: eventData } = event;

            setData(prevData => {
                switch (type) {
                    case 'INSERT': {
                        // Проверяем, не существует ли уже такая запись
                        const exists = prevData.find(item => item.id === eventData.id);
                        if (exists) {
                            console.log('Item already exists, skipping insert:', eventData.id);
                            return prevData;
                        }
                        console.log('Inserting new item:', eventData.id);
                        return [...prevData, eventData as ArbitrageData];
                    }

                    case 'UPDATE': {
                        console.log('Updating item:', eventData.id);
                        return prevData.map(item =>
                            item.id === eventData.id
                                ? { ...item, ...(eventData as ArbitrageData) }
                                : item
                        );
                    }

                    case 'DELETE': {
                        console.log('Deleting item:', eventData.id);
                        return prevData.filter(item => item.id !== eventData.id);
                    }

                    default:
                        console.warn('Unknown event type:', type);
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
            console.log(`Subscribed to ${subscriptionType} arbitrage data`);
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
            console.log(`Unsubscribed from ${subscriptionType} arbitrage data`);
        }
        setLoading(true);
    }, [subscriptionType]);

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