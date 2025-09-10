// src/utils/formatters.ts

/**
 * Форматирует цену в соответствии с локалью
 */
export const formatPrice = (price: number, currency: string = 'USD'): string => {
    return new Intl.NumberFormat('ru-RU', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 6,
    }).format(price);
};

/**
 * Форматирует процентное значение
 */
export const formatPercent = (value: number): string => {
    return new Intl.NumberFormat('ru-RU', {
        style: 'percent',
        minimumFractionDigits: 2,
        maximumFractionDigits: 4,
    }).format(value / 100);
};

/**
 * Форматирует большие числа с сокращениями (K, M, B)
 */
export const formatLargeNumber = (value: number): string => {
    if (value >= 1e9) {
        return (value / 1e9).toFixed(2) + 'B';
    }
    if (value >= 1e6) {
        return (value / 1e6).toFixed(2) + 'M';
    }
    if (value >= 1e3) {
        return (value / 1e3).toFixed(2) + 'K';
    }
    return value.toFixed(2);
};

/**
 * Получает цвет для профита в зависимости от значения
 */
export const getProfitColor = (profit: number): 'success' | 'processing' | 'warning' | 'error' => {
    if (profit > 0.2) return 'success';
    if (profit > 0.1) return 'processing';
    if (profit > 0.05) return 'warning';
    return 'error';
};

/**
 * Получает статус профита в текстовом виде
 */
export const getProfitStatus = (profit: number): string => {
    if (profit > 0.2) return 'Отличный';
    if (profit > 0.1) return 'Хороший';
    if (profit > 0.05) return 'Средний';
    return 'Низкий';
};

/**
 * Форматирует время в читаемый формат
 */
export const formatTimestamp = (timestamp: number | Date): string => {
    const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
    return new Intl.DateTimeFormat('ru-RU', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    }).format(date);
};

/**
 * Сокращает длинные строки с многоточием
 */
export const truncateString = (str: string, maxLength: number = 20): string => {
    if (str.length <= maxLength) return str;
    return str.substring(0, maxLength - 3) + '...';
};