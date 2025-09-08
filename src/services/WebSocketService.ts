import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

// Типы данных для WebSocket сообщений
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface WebSocketMessage {
    type: string;
    data: any;
    timestamp: number;
}

// Конфигурация для WebSocket соединения
interface WebSocketConfig {
    brokerURL: string;        // Адрес WebSocket сервера
    subscribePath: string;    // Путь для подписки на данные
    reconnectDelay?: number;  // Задержка переподключения (мс)
    heartbeatIncoming?: number;
    heartbeatOutgoing?: number;
}

// Класс для управления WebSocket соединением
export class WebSocketService {
    private client: Client;
    private config: WebSocketConfig;
    private isConnected: boolean = false;
    private reconnectAttempts: number = 0;
    private maxReconnectAttempts: number = 5;

    // Коллбеки для обработки событий
    private onMessageCallback?: (message: any) => void;
    private onConnectCallback?: () => void;
    private onDisconnectCallback?: () => void;
    private onErrorCallback?: (error: any) => void;

    constructor(config: WebSocketConfig) {
        this.config = {
            reconnectDelay: 5000,
            heartbeatIncoming: 4000,
            heartbeatOutgoing: 4000,
            ...config
        };

        // Создание STOMP клиента
        this.client = new Client({
            // Использование SockJS для кроссбраузерной совместимости
            webSocketFactory: () => new SockJS(this.config.brokerURL),

            // Настройки heartbeat для поддержания соединения
            heartbeatIncoming: this.config.heartbeatIncoming,
            heartbeatOutgoing: this.config.heartbeatOutgoing,

            // Автоматическое переподключение
            reconnectDelay: this.config.reconnectDelay,

            // Обработчики событий
            onConnect: this.onConnect.bind(this),
            onDisconnect: this.onDisconnect.bind(this),
            onStompError: this.onError.bind(this),

            // Отключаем консольные логи в продакшене
            debug: process.env.NODE_ENV === 'development' ? console.log : undefined,
        });
    }

    // Метод для подключения к WebSocket серверу
    connect(): void {
        if (!this.isConnected) {
            console.log('Подключение к WebSocket серверу...');
            this.client.activate();
        }
    }

    // Метод для отключения от WebSocket сервера
    disconnect(): void {
        if (this.isConnected) {
            console.log('Отключение от WebSocket сервера...');
            this.client.deactivate();
        }
    }

    // Обработчик успешного подключения
    private onConnect(): void {
        console.log('✅ Соединение с WebSocket установлено');
        this.isConnected = true;
        this.reconnectAttempts = 0;

        // Подписываемся на получение данных
        this.client.subscribe(this.config.subscribePath, (message) => {
            try {
                const parsedMessage = JSON.parse(message.body);
                console.log('📨 Получено сообщение:', parsedMessage);

                // Вызываем коллбек если он установлен
                if (this.onMessageCallback) {
                    this.onMessageCallback(parsedMessage);
                }
            } catch (error) {
                console.error('❌ Ошибка парсинга сообщения:', error);
            }
        });

        // Вызываем коллбек подключения если он установлен
        if (this.onConnectCallback) {
            this.onConnectCallback();
        }
    }

    // Обработчик отключения
    private onDisconnect(): void {
        console.log('❌ Соединение с WebSocket разорвано');
        this.isConnected = false;

        // Вызываем коллбек отключения если он установлен
        if (this.onDisconnectCallback) {
            this.onDisconnectCallback();
        }

        // Логика переподключения
        this.handleReconnect();
    }

    // Обработчик ошибок
    private onError(error: any): void {
        console.error('❌ Ошибка WebSocket:', error);

        // Вызываем коллбек ошибки если он установлен
        if (this.onErrorCallback) {
            this.onErrorCallback(error);
        }
    }

    // Логика переподключения
    private handleReconnect(): void {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            console.log(`🔄 Попытка переподключения ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);

            setTimeout(() => {
                if (!this.isConnected) {
                    this.connect();
                }
            }, this.config.reconnectDelay);
        } else {
            console.log('❌ Превышено максимальное количество попыток переподключения');
        }
    }

    // Отправка сообщения на сервер
    sendMessage(destination: string, message: any): void {
        if (this.isConnected && this.client.connected) {
            this.client.publish({
                destination: destination,
                body: JSON.stringify(message)
            });
            console.log('📤 Сообщение отправлено:', message);
        } else {
            console.warn('⚠️ WebSocket не подключен. Сообщение не отправлено.');
        }
    }

    // Методы для установки коллбеков
    onMessage(callback: (message: any) => void): void {
        this.onMessageCallback = callback;
    }

    onConnectionEstablished(callback: () => void): void {
        this.onConnectCallback = callback;
    }

    onConnectionLost(callback: () => void): void {
        this.onDisconnectCallback = callback;
    }

    oneError(callback: (error: any) => void): void {
        this.onErrorCallback = callback;
    }

    // Геттер для проверки статуса соединения
    get connected(): boolean {
        return this.isConnected;
    }

    // Геттер для получения информации о клиенте
    get connectionInfo() {
        return {
            connected: this.isConnected,
            reconnectAttempts: this.reconnectAttempts,
            brokerURL: this.config.brokerURL,
            subscribePath: this.config.subscribePath
        };
    }
}

// Экспорт конфигурации по умолчанию
export const createWebSocketService = (brokerURL: string, subscribePath: string) => {
    return new WebSocketService({
        brokerURL,
        subscribePath,
        reconnectDelay: 3000,
        heartbeatIncoming: 4000,
        heartbeatOutgoing: 4000
    });
};
