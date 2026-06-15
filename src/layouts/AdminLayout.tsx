import { useEffect, useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Avatar, Dropdown, Badge, Typography } from 'antd';
import {
  DashboardOutlined,
  TeamOutlined,
  BarChartOutlined,
  EditOutlined,
  BellOutlined,
  LogoutOutlined,
  UserOutlined,
  BookOutlined,
} from '@ant-design/icons';
import { getUnreadCount } from '../api/auth';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const menuItems = [
  { key: '/', icon: <DashboardOutlined />, label: '工作台' },
  { key: '/students', icon: <TeamOutlined />, label: '学生管理' },
  { key: '/analysis', icon: <BarChartOutlined />, label: '成绩分析' },
  { key: '/dictation', icon: <EditOutlined />, label: '听写情况' },
  { key: '/notifications', icon: <BellOutlined />, label: '通知中心' },
];

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    async function fetchUnread() {
      try {
        const count = await getUnreadCount();
        setUnreadCount(count);
      } catch {
        // API 不可用时保持 0
      }
    }
    fetchUnread();
    // 每 60 秒刷新一次未读数
    const timer = setInterval(fetchUnread, 60000);
    return () => clearInterval(timer);
  }, []);
  const phone = sessionStorage.getItem('admin_phone') || '';

  const handleLogout = () => {
    sessionStorage.removeItem('admin_token');
    sessionStorage.removeItem('admin_phone');
    navigate('/login');
  };

  const userMenu = {
    items: [
      { key: 'phone', label: phone, disabled: true, icon: <UserOutlined /> },
      { type: 'divider' as const },
      { key: 'logout', label: '退出登录', icon: <LogoutOutlined />, danger: true },
    ],
    onClick: ({ key }: { key: string }) => {
      if (key === 'logout') handleLogout();
    },
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        theme="light"
        style={{
          borderRight: '1px solid #f0f0f0',
        }}
      >
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            borderBottom: '1px solid #f0f0f0',
          }}
        >
          <BookOutlined style={{ fontSize: 22, color: '#E85D2A' }} />
          {!collapsed && (
            <Text strong style={{ fontSize: 16, color: '#E85D2A', whiteSpace: 'nowrap' }}>
              春听管理后台
            </Text>
          )}
        </div>
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ borderRight: 0 }}
        />
      </Sider>

      <Layout>
        <Header
          style={{
            background: '#fff',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #f0f0f0',
            height: 64,
          }}
        >
          <Text style={{ fontSize: 16, fontWeight: 500 }}>
            {menuItems.find((m) => m.key === location.pathname)?.label || '工作台'}
          </Text>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <Badge count={unreadCount} size="small">
              <BellOutlined
                style={{ fontSize: 20, cursor: 'pointer' }}
                onClick={() => navigate('/notifications')}
              />
            </Badge>
            <Dropdown menu={userMenu} placement="bottomRight">
              <Avatar
                icon={<UserOutlined />}
                style={{ cursor: 'pointer', backgroundColor: '#E85D2A' }}
              />
            </Dropdown>
          </div>
        </Header>

        <Content
          style={{
            margin: 24,
            padding: 24,
            background: '#fff',
            borderRadius: 8,
            minHeight: 280,
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
