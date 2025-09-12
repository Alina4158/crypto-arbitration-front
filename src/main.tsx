// src/main.tsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { ConfigProvider, theme } from "antd";
import "antd/dist/reset.css"; // обязательно, чтобы убрать старые стили
// AG Grid базовые стили
// import "ag-grid-community/styles/ag-grid.css";
// Стили для темы (например Quartz или Alpine)
import "ag-grid-community/styles/ag-theme-quartz.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
        <ConfigProvider
            theme={{
                algorithm: theme.darkAlgorithm, // включаем темную тему
                token: {
                    colorPrimary: "#1677ff", // можно переопределить основной цвет
                },
            }}
        >
            <App />
        </ConfigProvider>
    </React.StrictMode>
);