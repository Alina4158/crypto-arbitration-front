// src/components/pages/Tables/InterExchangeTable.tsx
import React, { useEffect, useMemo } from 'react';
import {
    Table,
    Tag,
    Button,
    Space,
    Typography,
    Card,
    Alert,
    Statistic,
    Row,
    Col,
    Progress,
    Tooltip
} from 'antd';
import {
    LinkOutlined,
    ReloadOutlined,
    StarOutlined,
    WifiOutlined,
    DisconnectOutlined,
    SyncOutlined,
    FireOutlined
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useWebSocket, useArbitrageData } from '../../hooks/useWebSocket';
import type {ArbitrageData} from '../../types';
import { formatPrice, formatPercent, getProfitColor, getProfitStatus } from '../../utils/formatters';
import {WEBSOCKET_CONFIG} from "../../utils/constants.ts";

const { Title, Text } = Typography;


const InterExchangeTable: React.FC = () => {
    const { connected, connecting, connect, error: connectionError, reconnectAttempts } = useWebSocket(WEBSOCKET_CONFIG.DEFAULT_URL);
    const { data, loading, error: subscriptionError, subscribe, unsubscribe, clearData } = useArbitrageData('in-exchange');

    // Подключение при монтировании компонента
    useEffect(() => {
        const initializeConnection = async () => {
            try {
                if (!connected && !connecting) {
                    await connect();
                }
            } catch (error) {
                console.error('Failed to connect:', error);
            }
        };

        initializeConnection();

        // Cleanup при размонтировании
        return () => {
            unsubscribe();
        };
    }, []);

    // Подписка на данные при установке соединения
    useEffect(() => {
        if (connected) {
            const unsubscribeFn = subscribe();
            return () => {
                if (unsubscribeFn) {
                    unsubscribeFn();
                }
            };
        } else {
            clearData();
        }
    }, [connected]);

    // Обработанные данные для таблицы
    const tableData: ArbitrageData[] = useMemo(() => {
        return data
            .filter(item => !item.fromExchange || !item.toExchange || item.fromExchange === item.toExchange) // Внутрибиржевые операции
            .map((item) => ({
                ...item,
                key: item.id,
                exchange: item.fromExchange || item.toExchange || 'Unknown',
            }))
            .sort((a, b) => (b.netProfit || 0) - (a.netProfit || 0)); // Сортируем по профиту
    }, [data]);

    const statistics = useMemo(() => {
        if (tableData.length === 0) return null;

        const maxProfit = Math.max(...tableData.map(item => item.netProfit));
        const avgProfit = tableData.reduce((sum, item) => sum + item.netProfit, 0) / tableData.length;
        const highProfitCount = tableData.filter(item => item.netProfit > 0.05).length;

        // Группировка по биржам
        const exchangeGroups = tableData.reduce((acc, item) => {
            const exchange = item.exchange || 'Unknown';
            acc[exchange] = (acc[exchange] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        return { maxProfit, avgProfit, highProfitCount, exchangeGroups };
    }, [tableData]);

    const columns: ColumnsType<ArbitrageData> = [
        {
            title: 'Рейтинг',
            key: 'ranking',
            width: 80,
            render: (_, __, index) => {
                if (index < 5) {
                    return (
                        <Tag icon={<StarOutlined />} color="gold">
                            #{index + 1}
                        </Tag>
                    );
                }
                return <Text type="secondary">#{index + 1}</Text>;
            },
        },
        {
            title: 'Тикер',
            dataIndex: 'pairName',
            key: 'pairName',
            width: 120,
            render: (pairName: string) => (
                <Text strong style={{ fontFamily: 'monospace', fontSize: '14px' }}>
                    {pairName}
                </Text>
            ),
            sorter: (a, b) => a.pairName.localeCompare(b.pairName),
        },
        {
            title: 'Биржа',
            dataIndex: 'exchange',
            key: 'exchange',
            width: 120,
            render: (exchange: string) => (
                <Tag color="blue">{exchange}</Tag>
            ),
            filters: statistics ? Object.keys(statistics.exchangeGroups).map(exchange => ({
                text: `${exchange} (${statistics.exchangeGroups[exchange]})`,
                value: exchange,
            })) : [],
            onFilter: (value, record) => record.exchange === value,
        },
        {
            title: 'Цена покупки',
            dataIndex: 'buyPrice',
            key: 'buyPrice',
            width: 150,
            render: (price: number) => (
                <Text style={{ color: '#52c41a', fontWeight: 'bold' }}>
                    ${formatPrice(price)}
                </Text>
            ),
            sorter: (a, b) => a.buyPrice - b.buyPrice,
        },
        {
            title: 'Цена продажи',
            dataIndex: 'sellPrice',
            key: 'sellPrice',
            width: 150,
            render: (price: number) => (
                <Text style={{ color: '#f5222d', fontWeight: 'bold' }}>
                    {price ? `$${formatPrice(price)}` : 'N/A'}
                </Text>
            ),
            sorter: (a, b) => (a.sellPrice || 0) - (b.sellPrice || 0),
        },
        {
            title: 'Спред',
            dataIndex: 'spread',
            key: 'spread',
            width: 120,
            render: (spread: number) => (
                <Tooltip title={`Спред: $${formatPrice(spread)}`}>
                    <Tag color="cyan">${formatPrice(spread)}</Tag>
                </Tooltip>
            ),
            sorter: (a, b) => a.spread - b.spread,
        },
        {
            title: 'Профит',
            key: 'profit',
            width: 180,
            render: (record: ArbitrageData) => {
                const profitStatus = getProfitStatus(record.netProfit);
                const profitColor = getProfitColor(record.netProfit);

                return (
                    <Space direction="vertical" size="small">
                        <Space size="small">
                            <Tag color={profitColor} icon={record.netProfit > 0.1 ? <FireOutlined /> : undefined}>
                                {formatPercent(record.netProfit)}
                            </Tag>
                            <Text type="secondary" style={{ fontSize: '12px' }}>
                                {profitStatus}
                            </Text>
                        </Space>
                        <Progress
                            percent={Math.min(record.netProfit * 200, 100)}
                            size="small"
                            strokeColor={
                                record.netProfit > 0.1 ? '#52c41a' :
                                    record.netProfit > 0.05 ? '#1890ff' : '#faad14'
                            }
                            showInfo={false}
                        />
                        {record.totalFees && record.totalFees > 0 && (
                            <Text type="secondary" style={{ fontSize: '11px' }}>
                                Комиссии: ${formatPrice(record.totalFees)}
                            </Text>
                        )}
                    </Space>
                );
            },
            sorter: (a, b) => a.netProfit - b.netProfit,
        },
        {
            title: 'Действия',
            key: 'actions',
            width: 150,
            render: (record: ArbitrageData) => (
                <Space direction="vertical" size="small">
                    {record.buyLink && (
                        <Button
                            type="primary"
                            size="small"
                            icon={<LinkOutlined />}
                            onClick={() => window.open(record.buyLink, '_blank')}
                            block
                        >
                            Торговать
                        </Button>
                    )}
                    {(record.withdrawLink || record.depositLink) && (
                        <Space size="small">
                            {record.withdrawLink && (
                                <Button
                                    size="small"
                                    icon={<LinkOutlined />}
                                    onClick={() => window.open(record.withdrawLink, '_blank')}
                                >
                                    Вывод
                                </Button>
                            )}
                            {record.depositLink && (
                                <Button
                                    size="small"
                                    icon={<LinkOutlined />}
                                    onClick={() => window.open(record.depositLink, '_blank')}
                                >
                                    Депозит
                                </Button>
                            )}
                        </Space>
                    )}
                </Space>
            ),
        },
    ];

    const handleReconnect = async (): Promise<void> => {
        try {
            await connect();
        } catch (error) {
            console.error('Failed to reconnect:', error);
        }
    };

    return (
        <div>
            <Card>
                <div style={{ marginBottom: 24 }}>
                    <Title level={2} style={{ color: '#1890ff', marginBottom: 8 }}>
                        Внутрибиржевой Арбитраж
                    </Title>
                    <Text type="secondary">
                        Арбитражные возможности внутри отдельных криптовалютных бирж
                    </Text>
                </div>

                {/* Статистика */}
                {statistics && (
                    <Row gutter={16} style={{ marginBottom: 24 }}>
                        <Col span={6}>
                            <Statistic
                                title="Всего возможностей"
                                value={tableData.length}
                                prefix={<SyncOutlined />}
                            />
                        </Col>
                        <Col span={6}>
                            <Statistic
                                title="Максимальный профит"
                                value={statistics.maxProfit}
                                formatter={(value) => formatPercent(Number(value))}
                                valueStyle={{ color: '#52c41a' }}
                                prefix={<FireOutlined />}
                            />
                        </Col>
                        <Col span={6}>
                            <Statistic
                                title="Средний профит"
                                value={statistics.avgProfit}
                                formatter={(value) => formatPercent(Number(value))}
                                valueStyle={{ color: '#1890ff' }}
                            />
                        </Col>
                        <Col span={6}>
                            <Statistic
                                title="Прибыльные (>5%)"
                                value={statistics.highProfitCount}
                                suffix={`/ ${tableData.length}`}
                                valueStyle={{ color: '#722ed1' }}
                            />
                        </Col>
                    </Row>
                )}

                {/* Статус соединения */}
                <Row gutter={16} style={{ marginBottom: 16 }}>
                    <Col span={12}>
                        <Alert
                            message={
                                <Space>
                                    {connected ? <WifiOutlined /> : <DisconnectOutlined />}
                                    {connecting ? "Подключение..." : connected ? "Онлайн" : "Оффлайн"}
                                </Space>
                            }
                            description={
                                connected
                                    ? "Получение данных в реальном времени"
                                    : connecting
                                        ? "Устанавливается соединение с сервером..."
                                        : `Нет соединения. Попытка: ${reconnectAttempts}/5`
                            }
                            type={connecting ? "info" : connected ? "success" : "warning"}
                            showIcon={false}
                            action={
                                !connected && !connecting && (
                                    <Button
                                        size="small"
                                        type="primary"
                                        icon={<ReloadOutlined />}
                                        onClick={handleReconnect}
                                    >
                                        Переподключить
                                    </Button>
                                )
                            }
                        />
                    </Col>
                    <Col span={12}>
                        {(connectionError || subscriptionError) && (
                            <Alert
                                message="Ошибка"
                                description={connectionError?.message || subscriptionError?.message}
                                type="error"
                                showIcon
                                closable
                            />
                        )}
                    </Col>
                </Row>

                {/* Распределение по биржам */}
                {statistics && Object.keys(statistics.exchangeGroups).length > 0 && (
                    <Card size="small" style={{ marginBottom: 16 }}>
                        <Title level={5}>Распределение по биржам:</Title>
                        <Space wrap>
                            {Object.entries(statistics.exchangeGroups).map(([exchange, count]) => (
                                <Tag key={exchange} color="blue">
                                    {exchange}: {count}
                                </Tag>
                            ))}
                        </Space>
                    </Card>
                )}

                <Table
                    columns={columns}
                    dataSource={tableData}
                    loading={loading}
                    pagination={{
                        pageSize: 15,
                        showSizeChanger: true,
                        showQuickJumper: true,
                        showTotal: (total, range) =>
                            `${range[0]}-${range[1]} из ${total} возможностей`,
                    }}
                    size="middle"
                    bordered
                    scroll={{ x: 1200 }}
                    rowClassName={(record, index) => {
                        if (record.netProfit > 0.15) return 'excellent-profit';
                        if (record.netProfit > 0.1) return 'high-profit';
                        if (index < 5) return 'top-opportunity';
                        return '';
                    }}
                />
            </Card>

            <style>{`
        .excellent-profit {
          background-color: #f6ffed !important;
          border-left: 3px solid #52c41a;
        }
        .excellent-profit:hover {
          background-color: #d9f7be !important;
        }
        .high-profit {
          background-color: #e6f7ff !important;
          border-left: 3px solid #1890ff;
        }
        .high-profit:hover {
          background-color: #bae7ff !important;
        }
        .top-opportunity {
          background-color: #fff7e6 !important;
        }
        .top-opportunity:hover {
          background-color: #ffd591 !important;
        }
      `}</style>
        </div>
    );
};

export default InterExchangeTable;