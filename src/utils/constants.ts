// src/utils/constants.ts

// WebSocket конфигурация
export const WEBSOCKET_CONFIG = {
    DEFAULT_URL: 'http://192.168.1.45:8080/ws',
    MAX_RECONNECT_ATTEMPTS: 5,
    RECONNECT_INTERVAL: 5000,
    CONNECTION_TIMEOUT: 10000,
} as const;

// Эндпоинты подписок
export const SUBSCRIPTION_ENDPOINTS = {
    IN_EXCHANGE_ARBITRAGE: '/app/in-exchange/arbitrage/links/all',
    OUT_EXCHANGE_ARBITRAGE: '/app/out-exchange/arbitrage/links/all',
} as const;

// Пороги прибыли
export const PROFIT_THRESHOLDS = {
    EXCELLENT: 0.2,    // 20%+ - отличная возможность
    GOOD: 0.1,         // 10%+ - хорошая возможность
    AVERAGE: 0.05,     // 5%+ - средняя возможность
    LOW: 0.01,         // 1%+ - низкая возможность
} as const;

// Цвета для профита
export const PROFIT_COLORS = {
    EXCELLENT: '#52c41a', // Зеленый
    GOOD: '#1890ff',      // Синий
    AVERAGE: '#faad14',   // Желтый
    LOW: '#f5222d',       // Красный
} as const;

// Размеры таблиц
export const TABLE_CONFIG = {
    DEFAULT_PAGE_SIZE: 10,
    INTER_EXCHANGE_PAGE_SIZE: 20,
    INTRA_EXCHANGE_PAGE_SIZE: 15,
    SCROLL_X: 1200,
} as const;

// Форматы валют
export const CURRENCY_CONFIG = {

}