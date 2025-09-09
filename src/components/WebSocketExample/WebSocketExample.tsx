import React, { useEffect, useState } from 'react';
import { Card, Badge, Button, Alert, Typography, Space, Divider } from 'antd';
import { useWebSocket } from '../../hooks/useWebSocket';

const { Text, Title } = Typography;

// Конфигурация WebSocket соединения
const WS_CONFIG = {
    BROKER_URL: 'http://192.168.1.45:8080/health', // Адрес для соединения с сокетом
    SUBSCRIBE_PATH: '/app/out-exchange/arbitrage/links/all',        // Путь для получения данных
};

const WebSocketExample: React.FC = () => {
    // Использование кастомного хука для WebSocket
    const {
        data,
        connectionStatus,
        sendMessage,
        connect,
        disconnect,
        clearData
    } = useWebSocket(WS_CONFIG.BROKER_URL, WS_CONFIG.SUBSCRIBE_PATH, true);

    // Состояние для отображения истории сообщений
    const [messageHistory, setMessageHistory] = useState<any[]>([]);

    // Обновление истории сообщений при получении новых данных
    useEffect(() => {
        if (data) {
            setMessageHistory(prev => [...prev.slice(-9), { // Храним последние 10 сообщений
                ...data,
                receivedAt: new Date().toLocaleTimeString()
            }]);
        }
    }, [data]);

    // Функция для отправки тестового сообщения
    const handleSendTestMessage = () => {
        const testMessage = {
            type: 'test',
            content: 'Тестовое сообщение',
            timestamp: Date.now()
        };
        sendMessage('/app/send', testMessage);
    };

    // Определение цвета статуса соединения
    const getStatusColor = () => {
        if (connectionStatus.connected) return 'success';
        if (connectionStatus.connecting) return 'processing';
        if (connectionStatus.error) return 'error';
        return 'default';
    };

    // Получение текста статуса
    const getStatusText = () => {
        if (connectionStatus.connected) return 'Подключено';
        if (connectionStatus.connecting) return 'Подключение...';
        if (connectionStatus.error) return 'Ошибка';
        return 'Отключено';
    };

    return (
        <div style={{ padding: '24px', maxWidth: '800px', margin: '0 auto' }}>
            <Title level={2}>WebSocket STOMP Соединение</Title>

            {/* Статус соединения */}
            <Card style={{ marginBottom: '16px' }}>
                <Space direction="vertical" size="small" style={{ width: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text strong>Статус соединения:</Text>
                        <Badge
                            status={getStatusColor()}
                            text={getStatusText()}
                        />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Text>Адрес сервера:</Text>
                        <Text code>{WS_CONFIG.BROKER_URL}</Text>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Text>Путь подписки:</Text>
                        <Text code>{WS_CONFIG.SUBSCRIBE_PATH}</Text>
                    </div>

                    {connectionStatus.reconnectAttempts > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Text>Попытки переподключения:</Text>
                            <Text>{connectionStatus.reconnectAttempts}</Text>
                        </div>
                    )}
                </Space>
            </Card>

            {/* Ошибки соединения */}
            {connectionStatus.error && (
                <Alert
                    message="Ошибка соединения"
                    description={connectionStatus.error}
                    type="error"
                    showIcon
                    style={{ marginBottom: '16px' }}
                />
            )}

            {/* Управление соединением */}
            <Card title="Управление соединением" style={{ marginBottom: '16px' }}>
                <Space>
                    <Button
                        type="primary"
                        onClick={connect}
                        disabled={connectionStatus.connected || connectionStatus.connecting}
                    >
                        Подключиться
                    </Button>

                    <Button
                        onClick={disconnect}
                        disabled={!connectionStatus.connected}
                    >
                        Отключиться
                    </Button>

                    <Button
                        type="default"
                        onClick={handleSendTestMessage}
                        disabled={!connectionStatus.connected}
                    >
                        Отправить тест
                    </Button>

                    <Button
                        onClick={clearData}
                        disabled={!data && messageHistory.length === 0}
                    >
                        Очистить данные
                    </Button>
                </Space>
            </Card>

            {/* Последние полученные данные */}
            {data && (
                <Card title="Последние данные" style={{ marginBottom: '16px' }}>
          <pre style={{
              background: '#f5f5f5',
              padding: '12px',
              borderRadius: '4px',
              overflow: 'auto',
              fontSize: '12px'
          }}>
            {JSON.stringify(data, null, 2)}
          </pre>
                </Card>
            )}

            {/* История сообщений */}
            {messageHistory.length > 0 && (
                <Card title={`История сообщений (${messageHistory.length})`}>
                    <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                        {messageHistory.map((message, index) => (
                            <div key={index}>
                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    marginBottom: '8px'
                                }}>
                                    <Text strong>#{index + 1}</Text>
                                    <Text type="secondary">{message.receivedAt}</Text>
                                </div>
                                <pre style={{
                                    background: '#fafafa',
                                    padding: '8px',
                                    borderRadius: '4px',
                                    fontSize: '11px',
                                    marginBottom: '12px'
                                }}>
                  {JSON.stringify(message, null, 2)}
                </pre>
                                {index < messageHistory.length - 1 && <Divider style={{ margin: '12px 0' }} />}
                            </div>
                        ))}
                    </div>
                </Card>
            )}
        </div>
    );
};

export default WebSocketExample;