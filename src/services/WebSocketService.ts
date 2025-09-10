// Импортируем webstomp-client для работы по STOMP поверх WebSocket/SockJS
import webstomp, { Client, Frame, type Message } from 'webstomp-client';
// Импортируем SockJS как транспорт
import SockJS from 'sockjs-client';

/* eslint-disable @typescript-eslint/no-explicit-any */
// Типы данных для WebSocket сообщений
export interface WebSocketMessage {
    type: string;       // Тип сообщения
    data: any;          // Данные сообщения
    timestamp: number;  // Время получения
}

// Конфигурация для WebSocket соединения
interface WebSocketConfig {
    brokerURL: string;       // URL STOMP-брокера (обычно через SockJS)
    subscribePath: string;   // Путь для подписки
    reconnectDelay?: number; // Задержка перед переподключением
    heartbeatIncoming?: number; // Интервал heartbeat входящий
    heartbeatOutgoing?: number; // Интервал heartbeat исходящий
    debug?: boolean;          // Включение логов
}

export class WebSocketService {
    private client: Client | null = null;   // STOMP клиент
    private config: WebSocketConfig;        // Конфигурация подключения
    private isConnected: boolean = false;   // Флаг состояния соединения
    private reconnectAttempts: number = 0;  // Количество попыток переподключения
    private maxReconnectAttempts: number = 5; // Максимум переподключений

    // Коллбеки для обработки событий
    private onMessageCallback?: (message: any) => void;
    private onConnectCallback?: () => void;
    private onDisconnectCallback?: () => void;
    private onErrorCallback?: (error: any) => void;

    constructor(config: WebSocketConfig) {
        // Объединяем переданную конфигурацию с настройками по умолчанию
        this.config = {
            reconnectDelay: 5000,
            heartbeatIncoming: 4000,
            heartbeatOutgoing: 4000,
            debug: true,
            ...config
        };

        console.log('🔧 Конфигурация WebSocket клиента:', this.config);
    }

    // Метод подключения
    connect(): void {
        // Если уже подключены — выходим
        if (this.isConnected) {
            console.log('⚠️ WebSocket уже подключен');
            return;
        }

        console.log('🚀 Подключение к WebSocket серверу:', this.config.brokerURL);

        // Создаем новый SockJS-сокет
        const socket = new SockJS(this.config.brokerURL);

        // Оборачиваем его в STOMP клиент
        this.client = webstomp.over(socket, {
            // Настройки heartbeat
            heartbeat: {
                incoming: this.config.heartbeatIncoming || 0,
                outgoing: this.config.heartbeatOutgoing || 0
            }
        });

// Логи дебага можно повесить отдельно, если нужно
        if (this.config.debug) {
            (this.client as any).debug = (msg: string) => {
                console.log('🐛 STOMP Debug:', msg);
            };
        }

        // Устанавливаем обработчики событий SockJS
        socket.onopen = (event) => {
            console.log('✅ SockJS соединение открыто:', event);
        };

        socket.onclose = (event) => {
            console.log('❌ SockJS соединение закрыто:', event);
            this.isConnected = false;
            this.handleReconnect(); // Пробуем переподключиться
        };

        socket.onerror = (error) => {
            console.error('❌ Ошибка SockJS:', error);
            if (this.onErrorCallback) this.onErrorCallback(error);
        };

        (this.client as any).connect(
            {}, // заголовки
            (frame?: Frame) => {
                console.log('🎯 STOMP подключение установлено:', frame);
                this.onConnect(frame);
            },
            (error?: Frame | string) => {
                console.error('❌ STOMP ошибка подключения:', error);
                this.onError(error);
            }
        );
    }

    // Метод отключения
    disconnect(): void {
        console.log('🛑 Отключение от WebSocket сервера...');
        if (this.client && this.isConnected) {
            this.client.disconnect(() => {
                console.log('🔌 Соединение закрыто вручную');
                this.isConnected = false;
                if (this.onDisconnectCallback) this.onDisconnectCallback();
            });
        }
    }

    // Обработчик успешного подключения
    private onConnect(frame?: any): void {
        console.log('✅ STOMP соединение установлено успешно');
        console.log('Frame подключения:', frame);
        this.isConnected = true;
        this.reconnectAttempts = 0;

        // Подписываемся на заданный путь
        try {
            console.log('📡 Подписка на путь:', this.config.subscribePath);

            this.client?.subscribe(this.config.subscribePath, (message: Message) => {
                console.log('📨 Получено сообщение (raw):', message);

                try {
                    const parsedMessage = JSON.parse(message.body);
                    console.log('📨 Распарсенное сообщение:', parsedMessage);

                    if (this.onMessageCallback) {
                        this.onMessageCallback(parsedMessage);
                    }
                } catch (parseError) {
                    console.error('❌ Ошибка парсинга сообщения:', parseError);
                    console.log('Тело сообщения:', message.body);

                    if (this.onMessageCallback) {
                        this.onMessageCallback({ raw: message.body });
                    }
                }
            });

            console.log('✅ Подписка создана');
        } catch (subscribeError) {
            console.error('❌ Ошибка при создании подписки:', subscribeError);
            if (this.onErrorCallback) {
                this.onErrorCallback(subscribeError);
            }
        }

        // Вызываем коллбек при успешном подключении
        if (this.onConnectCallback) {
            console.log('🎉 Вызов коллбека подключения');
            this.onConnectCallback();
        }
    }

    // Обработчик ошибок
    private onError(error: any): void {
        console.error('❌ STOMP ошибка:', error);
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
                if (!this.isConnected) {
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

    // Отправка сообщения
    sendMessage(destination: string, message: any): void {
        if (this.client && this.isConnected) {
            console.log('📤 Отправка сообщения:', { destination, message });
            try {
                this.client.send(destination, JSON.stringify(message), {});
                console.log('✅ Сообщение отправлено успешно');
            } catch (error) {
                console.error('❌ Ошибка отправки сообщения:', error);
            }
        } else {
            console.warn('⚠️ WebSocket не подключен. Сообщение не отправлено.');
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

    onErrorCallbackSet(callback: (error: any) => void): void {
        console.log('📝 Установка коллбека ошибок');
        this.onErrorCallback = callback;
    }

    // Геттеры
    get connected(): boolean {
        return this.isConnected;
    }

    get connectionInfo() {
        return {
            connected: this.isConnected,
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
