// src/main.tsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { ConfigProvider, theme } from "antd";
import "antd/dist/reset.css"; // обязательно, чтобы убрать старые стили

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