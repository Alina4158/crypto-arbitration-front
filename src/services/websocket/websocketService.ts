// src/services/websocket/websocketService.ts
import SockJS from 'sockjs-client';
import { Stomp, Client } from '@stomp/stompjs';
import type { WebSocketEvent } from '../../types';

export type EventCallback = (events: WebSocketEvent[]) => void;

class WebSocketService {
    private stompClient: Client | null = null;
    private connected: boolean = false;
    private subscriptions: Map<string, EventCallback> = new Map();
    private activeSubscriptions: Map<string, any> = new Map();
    private reconnectAttempts: number = 0;
    private readonly maxReconnectAttempts: number = 5;
    private readonly reconnectInterval: number = 5000;
    private connectionPromise: Promise<void> | null = null;

    async connect(url: string = '/ws'): Promise<void> {
        if (this.connectionPromise) {
            return this.connectionPromise;
        }


        this.connectionPromise = new Promise((resolve, reject) => {
            try {
                // // Создаем SockJS соединение
                const socket = new SockJS(url);

                // console.log('🌐 Создание SockJS соединения к:', url);
                //
                // // Добавляем обработчики событий SockJS для отладки
                // socket.onopen = (event) => {
                //     console.log('✅ SockJS соединение открыто:', event);
                // };
                //
                // socket.onclose = (event) => {
                //     console.log('❌ SockJS соединение закрыто:', event);
                //     console.log('Код закрытия:', event.code);
                //     console.log('Причина:', event.reason);
                // };
                //
                // socket.onerror = (error) => {
                //     console.error('❌ Ошибка SockJS:', error);
                // };

                this.stompClient = Stomp.over(socket);

                // Создание STOMP клиента
                this.stompClient = new Client({
                    // Функция для создания WebSocket соединения
                    webSocketFactory: () => new SockJS("http://localhost:8080/ws"),

                    // // Настройки heartbeat
                    // heartbeatIncoming: this.config.heartbeatIncoming,
                    // heartbeatOutgoing: this.config.heartbeatOutgoing,
                    //
                    // // Автоматическое переподключение
                    // reconnectDelay: this.config.reconnectDelay,

                    // Обработчики событий STOMP
                    onConnect: (frame) => {
                        console.log('🎯 STOMP подключение установлено:', frame);
                        // this.onConnect(frame);
                    },

                    onDisconnect: (frame) => {
                        console.log('🔌 STOMP отключение:', frame);
                        // this.onDisconnect(frame);
                    },

                    onStompError: (frame) => {
                        console.error('❌ STOMP ошибка:', frame);
                        // this.onError(frame);
                    },

                    onWebSocketClose: (event) => {
                        console.log('🔌 WebSocket закрыт:', event);
                        // this.isConnected = false;
                    },

                    onWebSocketError: (error) => {
                        console.error('❌ WebSocket ошибка:', error);
                        // if (this.onErrorCallback) {
                        //     this.onErrorCallback(error);
                        // }
                    },

                    // Включаем отладочные логи
                    debug: (str) => {
                        console.log('🐛 STOMP Debug:', str);
                    }
                });

                // // Создаем STOMP клиент
                // this.stompClient = Stomp.over(socket);
                //
                // // Настройка логирования STOMP
                // this.stompClient.debug = (str: string) => {
                //     console.log('STOMP: ' + str);
                // };
                //
                // // Подключаемся
                // this.stompClient.connect(
                //     {}, // headers
                //     (frame) => {
                //         console.log('WebSocket Connected: ' + frame);
                //         this.connected = true;
                //         this.reconnectAttempts = 0;
                //         this.connectionPromise = null;
                //
                //         // Восстанавливаем подписки после переподключения
                //         this.restoreSubscriptions();
                //
                //         resolve();
                //     },
                //     (error) => {
                //         console.error('WebSocket Connection error:', error);
                //         this.connected = false;
                //         this.connectionPromise = null;
                //
                //         // Попытка переподключения
                //         this.handleReconnect();
                //
                //         reject(new Error(`WebSocket connection failed: ${error}`));
                //     }
                // );
                //
                // // Обработка отключения
                // socket.onclose = () => {
                //     console.log('WebSocket connection closed');
                //     this.connected = false;
                //     this.connectionPromise = null;
                //     this.handleReconnect();
                // };
                this.stompClient.activate()

            } catch (error) {
                console.error('Error creating WebSocket connection:', error);
                this.connectionPromise = null;
                reject(error);
            }
        });

        return this.connectionPromise;
    }

    private handleReconnect(): void {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            console.log(`Attempting to reconnect... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

            setTimeout(() => {
                this.connect().catch(console.error);
            }, this.reconnectInterval);
        } else {
            console.error('Max reconnection attempts reached');
        }
    }

    private restoreSubscriptions(): void {
        // Восстанавливаем все активные подписки
        this.subscriptions.forEach((callback, destination) => {
            this.subscribeInternal(destination, callback);
        });
    }

    subscribe(destination: string, callback: EventCallback): (() => void) | null {
        if (!this.connected) {
            console.warn('WebSocket not connected. Subscription will be restored on reconnect.');
        }

        // Сохраняем подписку для восстановления
        this.subscriptions.set(destination, callback);

        const subscription = this.subscribeInternal(destination, callback);

        // Возвращаем функцию для отмены подписки
        return subscription ? () => {
            subscription.unsubscribe();
            this.subscriptions.delete(destination);
            this.activeSubscriptions.delete(destination);
        } : null;
    }

    private subscribeInternal(destination: string, callback: EventCallback): any | null {
        if (!this.stompClient || !this.connected) {
            return null;
        }

        try {
            const subscription = this.stompClient.subscribe(destination, (message) => {
                try {
                    const data: WebSocketEvent[] = JSON.parse(message.body);
                    callback(data);
                } catch (error) {
                    console.error('Error parsing WebSocket message:', error);
                    console.error('Raw message:', message.body);
                }
            });

            this.activeSubscriptions.set(destination, subscription);
            console.log(`Subscribed to ${destination}`);
            return subscription;
        } catch (error) {
            console.error(`Error subscribing to ${destination}:`, error);
            return null;
        }
    }

    unsubscribe(destination: string): void {
        const subscription = this.activeSubscriptions.get(destination);
        if (subscription) {
            subscription.unsubscribe();
            this.activeSubscriptions.delete(destination);
        }

        this.subscriptions.delete(destination);
        console.log(`Unsubscribed from ${destination}`);
    }

    send(destination: string, message: any): void {
        if (this.stompClient && this.connected) {
            this.stompClient.send(destination, {}, JSON.stringify(message));
        } else {
            console.warn('Cannot send message: WebSocket not connected');
        }
    }

    disconnect(): void {
        if (this.stompClient) {
            // Отписываемся от всех активных подписок
            this.activeSubscriptions.forEach((subscription, destination) => {
                subscription.unsubscribe();
            });

            this.stompClient.disconnect(() => {
                console.log('WebSocket Disconnected');
            });

            this.connected = false;
            this.subscriptions.clear();
            this.activeSubscriptions.clear();
            this.connectionPromise = null;
        }
    }

    isConnected(): boolean {
        return this.connected;
    }

    // Методы для управления таблицами арбитража
    subscribeToInExchangeArbitrage(callback: EventCallback): (() => void) | null {
        return this.subscribe('/app/in-exchange/arbitrage/links/all', callback);
    }

    subscribeToOutExchangeArbitrage(callback: EventCallback): (() => void) | null {
        return this.subscribe('/app/out-exchange/arbitrage/links/all', callback);
    }

    getConnectionStatus(): { connected: boolean; reconnectAttempts: number } {
        return {
            connected: this.connected,
            reconnectAttempts: this.reconnectAttempts
        };
    }
}

// Создаем singleton экземпляр
const webSocketService = new WebSocketService();

export default webSocketService;