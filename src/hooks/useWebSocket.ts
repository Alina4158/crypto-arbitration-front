// src/hooks/useWebSocket.ts
import { useState, useEffect, useCallback } from 'react';
import webSocketService from '../services/websocket/websocketService';
import type { ConnectionStatus } from '../types';

export interface UseWebSocketReturn extends ConnectionStatus {
    connect: () => Promise<void>;
    disconnect: () => void;
    reconnectAttempts: number;
}

// Хук для управления WebSocket соединением
export const useWebSocket = (url: string): UseWebSocketReturn => {
    const [connected, setConnected] = useState<boolean>(false);
    const [connecting, setConnecting] = useState<boolean>(false);
    const [error, setError] = useState<Error | null>(null);
    const [reconnectAttempts, setReconnectAttempts] = useState<number>(0);

    const connect = useCallback(async (): Promise<void> => {
        if (connecting || connected) return;

        setConnecting(true);
        setError(null);

        try {
            await webSocketService.connect(url);
            setConnected(true);
        } catch (err) {
            setError(err instanceof Error ? err : new Error('Connection failed'));
            setConnected(false);
        } finally {
            setConnecting(false);
        }
    }, [url, connecting, connected]);

    const disconnect = useCallback((): void => {
        webSocketService.disconnect();
        setConnected(false);
        setError(null);
        setReconnectAttempts(0);
    }, []);

    // Проверка состояния соединения
    useEffect(() => {
        const checkConnection = (): void => {
            const isConnected = webSocketService.isConnected();
            const status = webSocketService.getConnectionStatus();

            if (isConnected !== connected) {
                setConnected(isConnected);
            }

            if (status.reconnectAttempts !== reconnectAttempts) {
                setReconnectAttempts(status.reconnectAttempts);
            }
        };

        const interval = setInterval(checkConnection, 1000);
        return () => clearInterval(interval);
    }, [connected, reconnectAttempts]);

    return {
        connected,
        connecting,
        error,
        connect,
        disconnect,
        reconnectAttempts,
    };
};