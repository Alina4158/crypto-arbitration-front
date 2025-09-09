import React, { useState, useEffect } from 'react';
import { Table, Badge } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type {InterExchangeData} from '../../../types';
import { useWebSocket } from '../../../hooks/useWebSocket';

// Конфигурация WebSocket для межбиржевых данных
const WS_CONFIG = {
  BROKER_URL: 'http://192.168.1.45:8080/health',     // Замените на ваш адрес
  SUBSCRIBE_PATH: '/app/out-exchange/arbitrage/links/all',    // Замените на ваш путь
};

const InterExchangeTable: React.FC = () => {
  // Состояние для данных таблицы
  const [tableData, setTableData] = useState<InterExchangeData[]>([]);

  // WebSocket соединение
  const { data, connectionStatus } = useWebSocket(
      WS_CONFIG.BROKER_URL,
      WS_CONFIG.SUBSCRIBE_PATH,
      true // автоподключение
  );

  // Начальные данные (можно убрать когда WebSocket заработает)
  useEffect(() => {
    const initialData: InterExchangeData[] = [
      { key: '1', currency: 'USD/RUB', rate: 95.50, change: '+1.2%' },
      { key: '2', currency: 'EUR/RUB', rate: 103.25, change: '-0.8%' },
      { key: '3', currency: 'CNY/RUB', rate: 13.15, change: '+0.5%' },
      { key: '4', currency: 'GBP/RUB', rate: 120.80, change: '+2.1%' },
    ];
    setTableData(initialData);
  }, []);

  // Обновление данных при получении WebSocket сообщений
  useEffect(() => {
    if (data && data.type === 'interexchange') {
      console.log('📊 Получены новые данные межбиржевых операций:', data);

      // Обновляем данные в таблице
      if (data.currencies && Array.isArray(data.currencies)) {
        setTableData(data.currencies);
      }

      // Или обновляем конкретную валютную пару
      if (data.currency && data.rate && data.change) {
        setTableData(prevData =>
            prevData.map(item =>
                item.currency === data.currency
                    ? { ...item, rate: data.rate, change: data.change }
                    : item
            )
        );
      }
    }
  }, [data]);

  // Конфигурация колонок таблицы
  const columns: ColumnsType<InterExchangeData> = [
    {
      title: 'Валютная пара',
      dataIndex: 'currency',
      key: 'currency',
      width: '40%',
    },
    {
      title: 'Курс',
      dataIndex: 'rate',
      key: 'rate',
      width: '30%',
      render: (rate: number) => `${rate.toFixed(2)} ₽`,
      sorter: (a, b) => a.rate - b.rate,
    },
    {
      title: 'Изменение',
      dataIndex: 'change',
      key: 'change',
      width: '30%',
      render: (change: string) => (
          <span style={{
            color: change.startsWith('+') ? '#52c41a' : '#f5222d',
            fontWeight: 'bold'
          }}>
          {change}
        </span>
      ),
    },
  ];

  return (
      <div>
        {/* Заголовок с индикатором статуса WebSocket */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px'
        }}>
          <h2>Межбиржевые операции</h2>
          <Badge
              status={connectionStatus.connected ? 'success' : 'error'}
              text={connectionStatus.connected ? 'Онлайн' : 'Офлайн'}
          />
        </div>

        {/* Таблица */}
        <Table
            columns={columns}
            dataSource={tableData}
            pagination={false}
            size="middle"
            bordered
            scroll={{ x: true }}
            loading={connectionStatus.connecting}
        />

        {/* Информация о последнем обновлении */}
        {data && (
            <div style={{
              marginTop: '8px',
              fontSize: '12px',
              color: '#666',
              textAlign: 'right'
            }}>
              Последнее обновление: {new Date().toLocaleTimeString()}
            </div>
        )}
      </div>
  );
};

export default InterExchangeTable;