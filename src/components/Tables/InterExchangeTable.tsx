// src/components/pages/Tables/InterExchangeTable.tsx
import React, { useEffect, useMemo, useCallback, useState } from 'react';
import {
    Tag,
    Button,
    Space,
    Card,
    Alert,
    Row,
    Col,
} from 'antd';
import {
    ReloadOutlined,
    StarOutlined,
    WifiOutlined,
    DisconnectOutlined,
    FireOutlined,
} from '@ant-design/icons';
import { AgGridReact } from 'ag-grid-react';
import {
    ColDef,
    ModuleRegistry,
    AllCommunityModule,
    themeQuartz,
    Theme,
} from 'ag-grid-community';

ModuleRegistry.registerModules([AllCommunityModule]);

import { useWebSocket } from '../../hooks/useWebSocket';
import { useArbitrageData } from '../../hooks/useArbitrageData';
import type { ArbitrageData } from '../../types';
import { formatPrice, formatPercent, getProfitColor } from '../../utils/formatters';
import { WEBSOCKET_CONFIG } from "../../utils/constants.ts";

const InterExchangeTable: React.FC = () => {
    const { connected, connecting, connect, error: connectionError, reconnectAttempts } = useWebSocket(WEBSOCKET_CONFIG.DEFAULT_URL);
    const { data, loading, error: subscriptionError, subscribe, unsubscribe, clearData } = useArbitrageData('in-exchange');

    // --- Подключение при монтировании ---
    useEffect(() => {
        if (!connected && !connecting) {
            connect();
        }
        return () => unsubscribe();
    }, []);

    // --- Подписка на данные ---
    useEffect(() => {
        if (connected) {
            const unsubscribeFn = subscribe();
            return () => unsubscribeFn?.();
        } else {
            clearData();
        }
    }, [connected]);

    const ExchangeCellRenderer = (props: any) => {
        const { data, colDef } = props;
        const isFromExchange = colDef.field === 'fromExchange';
        const exchangeName = isFromExchange ? data.fromExchange : data.toExchange;
        const imageLink = isFromExchange ? data.fromExchangeImgLink : data.toExchangeImgLink;
        const link = isFromExchange ? data.withdrawLink : data.depositLink;

        return (
            <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    width: '100%',
                    textDecoration: 'none',
                    color: 'inherit',
                    cursor: 'pointer'
                }}
            >
                <img
                    src={imageLink}
                    alt="exchange icon"
                    style={{
                        width: 20,
                        height: 20,
                        objectFit: "contain",
                    }}
                />
                <span>{exchangeName}</span>
            </a>
        );
    };

    // --- Колонки ---
    const columnDefs: ColDef[] = useMemo(() => [
        {
            headerName: 'Рейтинг',
            field: 'ranking',
            width: 50,
            sortable: false,
            pinned: 'left',
            cellRenderer: (props) => {
                const index = props.node.rowIndex;
                return index < 5
                    ? <Tag icon={<StarOutlined />} color="gold" size="small">#{index + 1}</Tag>
                    : <span style={{ color: '#8c8c8c' }}>#{index + 1}</span>;
            },
        },
        {
            headerName: 'Тикер',
            field: 'pairName',
            width: 120,
            sortable: true,
            filter: 'agTextColumnFilter',
            cellRenderer: (props) => <span style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>{props.value}</span>,
        },
        {
            headerName: 'Исходная биржа',
            field: 'fromExchange',
            width: 150,
            sortable: true,
            filter: 'agSetColumnFilter',
            cellRenderer: ExchangeCellRenderer,
        },
        {
            headerName: 'Целевая биржа',
            field: 'toExchange',
            width: 150,
            sortable: true,
            filter: 'agSetColumnFilter',
            cellRenderer: ExchangeCellRenderer,
        },
        {
            headerName: 'Профит',
            field: 'netProfit',
            width: 120,
            sortable: true,
            sort: 'desc',
            filter: 'agNumberColumnFilter',
            cellRenderer: (props) => {
                const color = getProfitColor(props.data.netProfit);
                return <Tag color={color} icon={props.data.netProfit > 0.1 ? <FireOutlined /> : undefined}>{formatPercent(props.data.netProfit)}</Tag>;
            },
        },
        {
            headerName: 'Цена покупки',
            field: 'buyPrice',
            width: 140,
            sortable: true,
            filter: 'agNumberColumnFilter',
            cellRenderer: (props) => <span style={{ color: '#52c41a', fontWeight: 'bold' }}>${formatPrice(props.value)}</span>,
        },
        {
            headerName: 'Цена продажи',
            field: 'sellPrice',
            width: 140,
            sortable: true,
            filter: 'agNumberColumnFilter',
            cellRenderer: (props) => <span style={{ color: '#f5222d', fontWeight: 'bold' }}>${formatPrice(props.value)}</span>,
        },
        {
            headerName: 'Спред',
            field: 'spread',
            width: 100,
            sortable: true,
            filter: 'agNumberColumnFilter',
            cellRenderer: (props) => <Tag color="cyan">${formatPrice(props.value)}</Tag>,
        },
    ], []);

    const defaultColDef = useMemo<ColDef>(() => ({
        resizable: true,
        sortable: true,
        filter: true,
    }), []);

    // --- Обновляем rowData через useState ---
    const [rowData, setRowData] = useState<ArbitrageData[]>([]);
    useEffect(() => {
        // создаём новые объекты для каждой строки
        const newData = data.map(item => ({ ...item }));
        setRowData(newData);
    }, [data]);

    // --- Анимация и getRowId ---
    const getRowId = useCallback((params) => params.data.id, []);

    const myTheme = themeQuartz
        .withParams({
            accentColor: "#087AD1",
            backgroundColor: "#141514",
            borderColor: "#2E2E2E",
            borderRadius: 3,
            browserColorScheme: "dark",
            cellHorizontalPaddingScale: 0.6014285714,
            cellTextColor: "#DBDBDB",
            chromeBackgroundColor: {
                ref: "backgroundColor"
            },
            columnBorder: false,
            // fontFamily: {
            //     googleFont: "Inter"
            // },
            fontSize: 13,
            foregroundColor: "#BFBFBF",
            headerBackgroundColor: "#141514",
            headerFontFamily: "inherit",
            headerFontSize: 13,
            headerFontWeight: 500,
            headerTextColor: "#BFBFBF",
            iconSize: 14,
            rowBorder: true,
            rowVerticalPaddingScale: 1,
            sidePanelBorder: false,
            spacing: 4,
            wrapperBorder: false,
            wrapperBorderRadius: 0
        });

    return (
        <Card>
            <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={12}>
                    <Alert
                        message={<Space>{connected ? <WifiOutlined /> : <DisconnectOutlined />}{connecting ? 'Подключение...' : connected ? 'Онлайн' : 'Оффлайн'}</Space>}
                        description={connected ? "Получение данных в реальном времени" : connecting ? "Устанавливается соединение..." : `Нет соединения. Попытка: ${reconnectAttempts}/5`}
                        type={connecting ? "info" : connected ? "success" : "warning"}
                        showIcon={false}
                    />
                </Col>
            </Row>

            <div style={{ height: '600px', width: '100%' }}>
                <AgGridReact<ArbitrageData>
                    columnDefs={columnDefs}
                    defaultColDef={defaultColDef}
                    rowData={rowData}
                    animateRows={true}
                    getRowId={getRowId}
                    pagination={true}
                    paginationPageSize={50}
                    theme={myTheme}
                />
            </div>
        </Card>
    );
};

export default InterExchangeTable;
