import React, { useState, useRef } from 'react';
import { Card, Button, Input, Alert, Space, Typography, Divider } from 'antd';
import { WebSocketService } from '../../services/WebSocketService';

const { Text, Title } = Typography;

/* eslint-disable @typescript-eslint/no-explicit-any */
const WebSocketTest: React.FC = () => {
    // Состояния компонента
    const [brokerURL, setBrokerURL] = useState('http://192.168.1.45:8080/ws');
    const [subscribePath, setSubscribePath] = useState('/app/out-exchange/arbitrage/links/all');
    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [messages, setMessages] = useState<any[]>([]);
    const [connectionInfo, setConnectionInfo] = useState<any>(null);

    // Ref для хранения экземпляра WebSocket сервиса
    const wsServiceRef = useRef<WebSocketService | null>(null);

    // Функция для создания нового соединения
    const createConnection = () => {
        console.log('🔧 Создание нового WebSocket соединения');

        // Если есть старое соединение, отключаем его
        if (wsServiceRef.current) {
            wsServiceRef.current.disconnect();
        }

        // Создаем новый сервис
        wsServiceRef.current = new WebSocketService({
            brokerURL,
            subscribePath,
            reconnectDelay: 3000,
            debug: true
        });

        const wsService = wsServiceRef.current;

        // Настраиваем коллбеки
        wsService.onMessage((message: any) => {
            console.log('🎉 Коллбек сообщения сработал!', message);
            setMessages(prev => [...prev.slice(-9), {
                ...message,
                receivedAt: new Date().toISOString()
            }]);
        });

        wsService.onConnectionEstablished(() => {
            console.log('🎉 Коллбек подключения сработал!');
            setIsConnected(true);
            setIsConnecting(false);
            setError(null);
        });

        wsService.onConnectionLost(() => {
            console.log('🎉 Коллбек отключения сработал!');
            setIsConnected(false);
            setIsConnecting(false);
        });

    /*    wsService.oneError((error: any) => {
            console.log('🎉 Коллбек ошибки сработал!', error);
            setError(error.message || 'Ошибка WebSocket соединения');
            setIsConnected(false);
            setIsConnecting(false);
        });
*/
        // Обновляем информацию о соединении каждую секунду
        const infoInterval = setInterval(() => {
            if (wsService) {
                setConnectionInfo(wsService.connectionInfo);
            }
        }, 1000);

        // Очистка интервала при размонтировании
        return () => {
            clearInterval(infoInterval);
        };
    };

    // Подключение к WebSocket
    const handleConnect = () => {
        console.log('🚀 Начало подключения к WebSocket');
        setIsConnecting(true);
        setError(null);
        setMessages([]);

        const cleanup = createConnection();

        if (wsServiceRef.current) {
            wsServiceRef.current.connect();
        }

        return cleanup;
    };

    // Отключение от WebSocket
    const handleDisconnect = () => {
        console.log('🛑 Отключение от WebSocket');
        if (wsServiceRef.current) {
            wsServiceRef.current.disconnect();
        }
        setIsConnected(false);
        setIsConnecting(false);
    };

    // Отправка тестового сообщения
    const handleSendTest = () => {
        if (wsServiceRef.current) {
            const testMessage = {
                type: 'test',
                content: 'Тестовое сообщение',
                timestamp: Date.now()
            };
            wsServiceRef.current.sendMessage('/app/test', testMessage);
        }
    };

    // Проверка доступности сервера
    const checkServerAvailability = async () => {
        try {
            console.log('🔍 Проверка доступности сервера...');

            // Попытка подключения к HTTP версии
            const httpUrl = brokerURL.replace('ws://', 'http://').replace('/ws', '/health');
            console.log('Проверка HTTP:', httpUrl);
            await fetch(httpUrl, {
                method: 'GET',
                mode: 'no-cors' // Игнорируем CORS для простой проверки доступности
            });
            console.log('✅ Сервер отвечает');
            setError(null);

        } catch (error) {
            console.log('❌ Сервер недоступен:', error);
            setError(`Сервер недоступен: ${error}`);
        }
    };

    return (
        <div style={{ padding: '24px', maxWidth: '900px', margin: '0 auto' }}>
            <Title level={2}>🧪 Тест WebSocket STOMP соединения</Title>

            {/* Настройки соединения */}
            <Card title="Настройки соединения" style={{ marginBottom: '16px' }}>
                <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                    <div>
                        <Text strong>WebSocket URL:</Text>
                        <Input
                            value={brokerURL}
                            onChange={(e) => setBrokerURL(e.target.value)}
                            placeholder="http://192.168.1.45:8080/ws"
                            disabled={isConnected || isConnecting}
                        />
                    </div>

                    <div>
                        <Text strong>Путь подписки:</Text>
                        <Input
                            value={subscribePath}
                            onChange={(e) => setSubscribePath(e.target.value)}
                            placeholder="/topic/test"
                            disabled={isConnected || isConnecting}
                        />
                    </div>

                    <Space>
                        <Button
                            type="primary"
                            onClick={handleConnect}
                            disabled={isConnected || isConnecting}
                            loading={isConnecting}
                        >
                            {isConnecting ? 'Подключение...' : 'Подключиться'}
                        </Button>

                        <Button
                            onClick={handleDisconnect}
                            disabled={!isConnected && !isConnecting}
                        >
                            Отключиться
                        </Button>

                        <Button
                            onClick={checkServerAvailability}
                            disabled={isConnecting}
                        >
                            Проверить сервер
                        </Button>

                        <Button
                            onClick={handleSendTest}
                            disabled={!isConnected}
                        >
                            Отправить тест
                        </Button>
                    </Space>
                </Space>
            </Card>

            {/* Статус соединения */}
            <Card title="Статус соединения" style={{ marginBottom: '16px' }}>
                <Space direction="vertical" size="small" style={{ width: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Text>Статус:</Text>
                        <Text strong style={{
                            color: isConnected ? '#52c41a' : (isConnecting ? '#1890ff' : '#f5222d')
                        }}>
                            {isConnected ? '✅ Подключено' : (isConnecting ? '🔄 Подключение...' : '❌ Отключено')}
                        </Text>
                    </div>

                    {connectionInfo && (
                        <>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <Text>STOMP соединение:</Text>
                                <Text>{connectionInfo.connected ? '✅' : '❌'}</Text>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <Text>Клиент активен:</Text>
                                <Text>{connectionInfo.active ? '✅' : '❌'}</Text>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <Text>Попытки переподключения:</Text>
                                <Text>{connectionInfo.reconnectAttempts}</Text>
                            </div>
                        </>
                    )}
                </Space>
            </Card>

            {/* Ошибки */}
            {error && (
                <Alert
                    message="Ошибка соединения"
                    description={error}
                    type="error"
                    showIcon
                    style={{ marginBottom: '16px' }}
                />
            )}

            {/* Полученные сообщения */}
            {messages.length > 0 && (
                <Card title={`Полученные сообщения (${messages.length})`}>
                    <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                        {messages.map((message, index) => (
                            <div key={index}>
                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    marginBottom: '8px'
                                }}>
                                    <Text strong>#{index + 1}</Text>
                                    <Text type="secondary">
                                        {new Date(message.receivedAt).toLocaleTimeString()}
                                    </Text>
                                </div>
                                <pre style={{
                                    background: '#f5f5f5',
                                    padding: '8px',
                                    borderRadius: '4px',
                                    fontSize: '12px',
                                    overflow: 'auto'
                                }}>
                  {JSON.stringify(message, null, 2)}
                </pre>
                                {index < messages.length - 1 && <Divider />}
                            </div>
                        ))}
                    </div>
                </Card>
            )}

            {/* Инструкции по отладке */}
            <Card title="💡 Инструкции по отладке" style={{ marginTop: '16px' }}>
                <Space direction="vertical" size="small">
                    <Text>1. <strong>Откройте DevTools</strong> (F12) и перейдите на вкладку Console</Text>
                    <Text>2. <strong>Нажмите "Подключиться"</strong> и следите за логами в консоли</Text>
                    <Text>3. <strong>Проверьте</strong>, что сервер запущен и доступен по указанному адресу</Text>
                    <Text>4. <strong>Убедитесь</strong>, что путь для подписки правильный</Text>
                    <Text>5. Если сервер недоступен, нажмите <strong>"Проверить сервер"</strong></Text>
                </Space>
            </Card>
        </div>
    );
};

export default WebSocketTest;