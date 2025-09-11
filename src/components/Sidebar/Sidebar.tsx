import React, { useState } from 'react';
import { Layout, Menu, ConfigProvider } from 'antd';
import type { MenuKey } from '../../types';
import { menuItems } from '../../data/mockData';

const { Sider } = Layout;

interface SidebarProps {
    selectedKey: MenuKey;
    onSelect: (key: string) => void;
    collapsed?: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({
                                             selectedKey,
                                             onSelect
                                         }) => {
    const [collapsed, setCollapsed] = useState(true);

    return (
        <ConfigProvider
            theme={{
                components: {
                    Layout: {
                        siderBg: '#141a26', // фон сайдбара
                    },
                    Menu: {
                        darkItemBg: '#141414',        // фон пунктов
                        darkSubMenuItemBg: '#1b2230', // фон подпунктов
                        darkItemSelectedBg: '#2a3a55',    // фон выбранного
                        darkItemHoverBg: '#1e2a40',       // фон hover
                        darkItemSelectedColor: '#ffffff', // текст выбранного
                        darkItemColor: '#b0bec5',         // текст обычного
                        darkItemHoverColor: '#ffffff',    // текст при hover
                        itemPaddingInline: 15, // padding-left и padding-right
                    },
                },
            }}
        >
            <Sider
                width={200}
                theme="dark"
                collapsible
                collapsed={collapsed}
                onCollapse={(value) => setCollapsed(value)}
            >
                <Menu
                    mode="inline"
                    selectedKeys={[selectedKey]}
                    style={{
                        height: '100%',
                        borderRight: 0,
                        paddingTop: '10px',
                    }}
                    theme="dark"
                    onSelect={({ key }) => onSelect(key)}
                    inlineCollapsed={collapsed}
                    items={menuItems.map(item => ({
                        key: item.key,
                        icon: <span style={{ fontSize: '16px' }}>{item.icon}</span>,
                        label: item.label,
                    }))}
                />
            </Sider>
        </ConfigProvider>
    );
};

export default Sidebar;
