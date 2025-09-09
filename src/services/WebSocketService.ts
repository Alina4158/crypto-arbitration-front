import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

/* eslint-disable @typescript-eslint/no-explicit-any */
// Типы данных для WebSocket сообщений
export interface WebSocketMessage {
    type: string;
    data: any;
    timestamp: number;
}

// Конфигурация для WebSocket соединения
interface WebSocketConfig {
    brokerURL: string;
    subscribePath: string;
    reconnectDelay?: number;
    heartbeatIncoming?: number;
    heartbeatOutgoing?: number;
    debug?: boolean;
}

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
            debug: true,
            ...config
        };

        console.log('🔧 Создание WebSocket клиента с конфигурацией:', this.config);

        const socket = new SockJS(this.config.brokerURL)
        // Создание STOMP клиента
        this.client = new Client({
            // Функция для создания WebSocket соединения
            webSocketFactory: () => {
                console.log('🌐 Создание SockJS соединения к:', this.config.brokerURL);

                // Добавляем обработчики событий SockJS для отладки
                socket.onopen = (event) => {
                    console.log('✅ SockJS соединение открыто:', event);
                };

                socket.onclose = (event) => {
                    console.log('❌ SockJS соединение закрыто:', event);
                    console.log('Код закрытия:', event.code);
                    console.log('Причина:', event.reason);
                };

                socket.onerror = (error) => {
                    console.error('❌ Ошибка SockJS:', error);
                };

                return socket;
            },

            // Настройки heartbeat
            heartbeatIncoming: this.config.heartbeatIncoming,
            heartbeatOutgoing: this.config.heartbeatOutgoing,

            // Автоматическое переподключение
            reconnectDelay: this.config.reconnectDelay,

            // Обработчики событий STOMP
            onConnect: (frame) => {
                console.log('🎯 STOMP подключение установлено:', frame);
                this.onConnect(frame);
            },

            onDisconnect: (frame) => {
                console.log('🔌 STOMP отключение:', frame);
                this.onDisconnect(frame);
            },

            onStompError: (frame) => {
                console.error('❌ STOMP ошибка:', frame);
                this.onError(frame);
            },

            onWebSocketClose: (event) => {
                console.log('🔌 WebSocket закрыт:', event);
                this.isConnected = false;
            },

            onWebSocketError: (error) => {
                console.error('❌ WebSocket ошибка:', error);
                if (this.onErrorCallback) {
                    this.onErrorCallback(error);
                }
            },

            // Включаем отладочные логи
            debug: this.config.debug ? (str) => {
                console.log('🐛 STOMP Debug:', str);
            } : undefined,
        });
    }

    // Метод для подключения к WebSocket серверу
    connect(): void {
        if (this.client.connected) {
            console.log('⚠️ WebSocket уже подключен');
            return;
        }

        if (this.client.active) {
            console.log('⚠️ WebSocket уже активен, ожидание подключения...');
            return;
        }

        console.log('🚀 Подключение к WebSocket серверу:', this.config.brokerURL);

        try {
            this.client.activate();
        } catch (error) {
            console.error('❌ Ошибка при активации клиента:', error);
            if (this.onErrorCallback) {
                this.onErrorCallback(error);
            }
        }
    }

    // Метод для отключения от WebSocket сервера
    disconnect(): void {
        console.log('🛑 Отключение от WebSocket сервера...');
        this.client.deactivate();
    }

    // Обработчик успешного подключения
    private onConnect(frame?: any): void {
        console.log('✅ STOMP соединение установлено успешно');
        console.log('Фрейм подключения:', frame);

        this.isConnected = true;
        this.reconnectAttempts = 0;

        // Подписываемся на получение данных
        try {
            console.log('📡 Подписка на путь:', this.config.subscribePath);

            const subscription = this.client.subscribe(
                this.config.subscribePath,
                (message) => {
                    console.log('📨 Получено сообщение (raw):', message);

                    try {
                        const parsedMessage = JSON.parse(message.body);
                        console.log('📨 Распарсенное сообщение:', parsedMessage);

                        // Вызываем коллбек если он установлен
                        if (this.onMessageCallback) {
                            this.onMessageCallback(parsedMessage);
                        }
                    } catch (parseError) {
                        console.error('❌ Ошибка парсинга сообщения:', parseError);
                        console.log('Тело сообщения:', message.body);

                        // Если не JSON, отправляем как есть
                        if (this.onMessageCallback) {
                            this.onMessageCallback({ raw: message.body });
                        }
                    }
                }
            );

            console.log('✅ Подписка создана:', subscription);

        } catch (subscribeError) {
            console.error('❌ Ошибка при создании подписки:', subscribeError);
            if (this.onErrorCallback) {
                this.onErrorCallback(subscribeError);
            }
        }

        // Вызываем коллбек подключения если он установлен
        if (this.onConnectCallback) {
            console.log('🎉 Вызов коллбека подключения');
            this.onConnectCallback();
        }
    }

    // Обработчик отключения
    private onDisconnect(frame?: any): void {
        console.log('❌ STOMP соединение разорвано');
        console.log('Фрейм отключения:', frame);

        this.isConnected = false;

        // Вызываем коллбек отключения если он установлен
        if (this.onDisconnectCallback) {
            console.log('📞 Вызов коллбека отключения');
            this.onDisconnectCallback();
        }

        // Логика переподключения
        this.handleReconnect();
    }

    // Обработчик ошибок
    private onError(error: any): void {
        console.error('❌ STOMP ошибка:', error);
        console.error('Детали ошибки:', error.headers);
        console.error('Тело ошибки:', error.body);

        // Вызываем коллбек ошибки если он установлен
        if (this.onErrorCallback) {
            console.log('🚨 Вызов коллбека ошибки');
            this.onErrorCallback(error);
        }
    }

    // Логика переподключения
    private handleReconnect(): void {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            console.log(`🔄 Попытка переподключения ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);

            setTimeout(() => {
                if (!this.isConnected && !this.client.connected) {
                    console.log('🔄 Выполняем переподключение...');
                    this.connect();
                }
            }, this.config.reconnectDelay);
        } else {
            console.log('❌ Превышено максимальное количество попыток переподключения');
            if (this.onErrorCallback) {
                this.onErrorCallback(new Error('Превышено максимальное количество попыток переподключения'));
            }
        }
    }

    // Отправка сообщения на сервер
    sendMessage(destination: string, message: any): void {
        if (this.client.connected) {
            console.log('📤 Отправка сообщения:', { destination, message });
            try {
                this.client.publish({
                    destination: destination,
                    body: JSON.stringify(message)
                });
                console.log('✅ Сообщение отправлено успешно');
            } catch (error) {
                console.error('❌ Ошибка отправки сообщения:', error);
            }
        } else {
            console.warn('⚠️ WebSocket не подключен. Сообщение не отправлено.');
            console.log('Статус клиента:', {
                connected: this.client.connected,
                active: this.client.active
            });
        }
    }

    // Методы для установки коллбеков
    onMessage(callback: (message: any) => void): void {
        console.log('📝 Установка коллбека сообщений');
        this.onMessageCallback = callback;
    }

    onConnectionEstablished(callback: () => void): void {
        console.log('📝 Установка коллбека подключения');
        this.onConnectCallback = callback;
    }

    onConnectionLost(callback: () => void): void {
        console.log('📝 Установка коллбека отключения');
        this.onDisconnectCallback = callback;
    }

    oneError(callback: (error: any) => void): void {
        console.log('📝 Установка коллбека ошибок');
        this.onErrorCallback = callback;
    }

    // Геттеры
    get connected(): boolean {
        return this.client.connected;
    }

    get connectionInfo() {
        return {
            connected: this.client.connected,
            active: this.client.active,
            reconnectAttempts: this.reconnectAttempts,
            brokerURL: this.config.brokerURL,
            subscribePath: this.config.subscribePath
        };
    }
}

// Экспорт фабричной функции
export const createWebSocketService = (brokerURL: string, subscribePath: string) => {
    return new WebSocketService({
        brokerURL,
        subscribePath,
        reconnectDelay: 3000,
        heartbeatIncoming: 4000,
        heartbeatOutgoing: 4000,
        debug: true
    });
};