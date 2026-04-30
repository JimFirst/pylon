import { useState, useEffect, ReactElement } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Dropdown, Avatar, Typography } from 'antd';
import {
  PieChartOutlined,
  UserOutlined,
  BarChartOutlined,
  SettingOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons';
import { authAPI } from '../services/api';
import { clearAuth, getUser, User } from '../utils/auth';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

interface AppLayoutProps {
  children: ReactElement;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const user = getUser() as User | null;

  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  const handleLogout = async () => {
    try {
      await authAPI.logout();
    } finally {
      clearAuth();
      window.location.href = '/login';
    }
  };

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(`/${key}`);
  };

  const userMenu = (
    <Menu
      style={{
        borderRadius: 8,
        boxShadow: '0 6px 16px rgba(0, 0, 0, 0.12)',
      }}
    >
      <Menu.Item
        key='logout'
        onClick={handleLogout}
        icon={<LogoutOutlined />}
        style={{
          color: '#ff4d4f',
        }}
      >
        退出登录
      </Menu.Item>
    </Menu>
  );

  const menuItems = [
    { key: 'dashboard', icon: <PieChartOutlined />, label: '数据看板' },
    { key: 'events', icon: <BarChartOutlined />, label: '事件列表' },
    { key: 'projects', icon: <SettingOutlined />, label: '项目管理' },
  ];

  if (user?.role === 'super_admin') {
    menuItems.push({ key: 'users', icon: <UserOutlined />, label: '用户管理' });
  }

  const getSelectedKey = () => {
    const path = location.pathname.slice(1);
    return path || 'dashboard';
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          padding: '0 24px',
          background: 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              background: 'rgba(255, 255, 255, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <PieChartOutlined style={{ color: '#fff', fontSize: 20 }} />
          </div>
          <Text
            strong
            style={{
              color: '#fff',
              fontSize: 20,
              letterSpacing: 1,
            }}
          >
            Pylon
          </Text>
        </div>
        <Dropdown overlay={userMenu} trigger={['click']}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              cursor: 'pointer',
              padding: '6px 12px',
              borderRadius: 24,
              background: 'rgba(255, 255, 255, 0.1)',
              transition: 'all 0.3s',
            }}
          >
            <Avatar
              icon={<UserOutlined />}
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.3)',
              }}
              size='small'
            />
            <span
              style={{
                color: '#fff',
                fontWeight: 500,
              }}
            >
              {user?.name}
            </span>
          </div>
        </Dropdown>
      </Header>
      <Layout
        style={{
          marginTop: 64,
          background: '#f5f7fa',
        }}
      >
        <Sider
          collapsible
          collapsed={collapsed}
          onCollapse={setCollapsed}
          theme='light'
          width={220}
          style={{
            position: 'fixed',
            left: 0,
            top: 64,
            bottom: 0,
            overflow: 'auto',
            boxShadow: '2px 0 8px rgba(0, 0, 0, 0.05)',
          }}
        >
          <div
            style={{
              padding: collapsed ? '16px 8px' : '16px 24px',
              borderBottom: '1px solid #f0f0f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: collapsed ? 'center' : 'space-between',
            }}
          >
            {!collapsed && (
              <Text type='secondary' style={{ fontSize: 12 }}>
                菜单
              </Text>
            )}
          </div>
          <Menu
            mode='inline'
            selectedKeys={[getSelectedKey()]}
            onClick={handleMenuClick}
            style={{
              border: 'none',
              padding: '8px 0',
            }}
            theme='light'
          >
            {menuItems.map((item) => (
              <Menu.Item
                key={item.key}
                icon={item.icon}
                style={{
                  margin: '4px 8px',
                  borderRadius: 8,
                }}
              >
                {item.label}
              </Menu.Item>
            ))}
          </Menu>
        </Sider>
        <Content
          style={{
            marginLeft: collapsed ? 80 : 220,
            padding: 24,
            transition: 'margin-left 0.2s',
            minHeight: 'calc(100vh - 64px)',
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: 12,
              padding: 24,
              minHeight: '100%',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
            }}
          >
            {children}
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}
