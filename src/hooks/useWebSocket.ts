import { useState, useEffect, useRef, useCallback } from 'react';
import { WebSocketService, createWebSocketService } from '../services/WebSocketService';

// Интерфейс для статуса подключения
export interface ConnectionStatus {
    connected: boolean;
    connecting: boolean;
    error: string | null;
    reconnectAttempts: number;
}

// Интерфейс для возвращаемого объекта хука
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface UseWebSocketReturn {
    data: any | null;              // Последние полученные данные
    connectionStatus: ConnectionStatus; // Статус соединения
    sendMessage: (destination: string, message: any) => void; // Отправка сообщения
    connect: () => void;           // Подключение
    disconnect: () => void;        // Отключение
    clearData: () => void;         // Очистка данных
}

// Кастомный хук для работы с WebSocket
export const useWebSocket = (
    brokerURL: string,
    subscribePath: string,
    autoConnect: boolean = true
): UseWebSocketReturn => {

    // Состояния хука
    const [data, setData] = useState<any | null>(null);
    const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>({
        connected: false,
        connecting: false,
        error: null,
        reconnectAttempts: 0
    });

    // Ref для хранения экземпляра WebSocket сервиса
    const wsServiceRef = useRef<WebSocketService | null>(null);

    // Инициализация WebSocket сервиса
    useEffect(() => {
        // Создаем новый экземпляр сервиса
        wsServiceRef.current = createWebSocketService(brokerURL, subscribePath);

        const wsService = wsServiceRef.current;

        // Настройка коллбеков для WebSocket событий

        // Коллбек для обработки входящих сообщений
        wsService.onMessage((message: any) => {
            setData(message);
            console.log('🔄 Данные обновлены через WebSocket:', message);
        });

        // Коллбек для события подключения
        wsService.onConnectionEstablished(() => {
            setConnectionStatus(prev => ({
                ...prev,
                connected: true,
                connecting: false,
                error: null,
                reconnectAttempts: 0
            }));
            console.log('✅ WebSocket подключен успешно');
        });

        // Коллбек для события отключения
        wsService.onConnectionLost(() => {
            setConnectionStatus(prev => ({
                ...prev,
                connected: false,
                connecting: false,
                reconnectAttempts: prev.reconnectAttempts + 1
            }));
            console.log('❌ WebSocket соединение потеряно');
        });

       /* // Коллбек для обработки ошибок
        wsService.oneError((error: any) => {
            setConnectionStatus(prev => ({
                ...prev,
                connected: false,
                connecting: false,
                error: error.message || 'Ошибка WebSocket соединения'
            }));
            console.error('❌ Ошибка WebSocket:', error);
        });*/

        // Автоматическое подключение при монтировании компонента
        if (autoConnect) {
            setConnectionStatus(prev => ({ ...prev, connecting: true }));
            wsService.connect();
        }

        // Cleanup функция для размонтирования компонента
        return () => {
            if (wsService) {
                wsService.disconnect();
                wsServiceRef.current = null;
            }
        };
    }, [brokerURL, subscribePath, autoConnect]);

    // Функция для подключения
    const connect = useCallback(() => {
        if (wsServiceRef.current && !connectionStatus.connected) {
            setConnectionStatus(prev => ({ ...prev, connecting: true, error: null }));
            wsServiceRef.current.connect();
        }
    }, [connectionStatus.connected]);

    // Функция для отключения
    const disconnect = useCallback(() => {
        if (wsServiceRef.current && connectionStatus.connected) {
            wsServiceRef.current.disconnect();
        }
    }, [connectionStatus.connected]);

    // Функция для отправки сообщения
    const sendMessage = useCallback((destination: string, message: any) => {
        if (wsServiceRef.current && connectionStatus.connected) {
            wsServiceRef.current.sendMessage(destination, message);
        } else {
            console.warn('⚠️ Невозможно отправить сообщение: WebSocket не подключен');
        }
    }, [connectionStatus.connected]);

    // Функция для очистки данных
    const clearData = useCallback(() => {
        setData(null);
    }, []);

    // Возвращаем объект с данными и функциями
    return {
        data,
        connectionStatus,
        sendMessage,
        connect,
        disconnect,
        clearData
    };
};