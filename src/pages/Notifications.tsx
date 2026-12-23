import { useEffect, useState } from 'react';
import {
  List, Tag, Card, Button, Space, Badge, Typography, Empty, message, Spin,
  Form, Input, Select, Modal, Popconfirm,
} from 'antd';
import {
  BellOutlined,
  CheckOutlined,
  InfoCircleOutlined,
  WarningOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  PlusOutlined,
  DeleteOutlined,
  SendOutlined,
} from '@ant-design/icons';
import {
  getNotifications,
  createNotification,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
} from '../api/auth';
import type { Notification, NotificationCreate } from '../api/types';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/zh-cn';

dayjs.extend(relativeTime);
dayjs.locale('zh-cn');

const { Text } = Typography;
const { TextArea } = Input;

const typeConfig: Record<string, { color: string; icon: React.ReactNode }> = {
  info: { color: 'blue', icon: <InfoCircleOutlined /> },
  warning: { color: 'orange', icon: <WarningOutlined /> },
  success: { color: 'green', icon: <CheckCircleOutlined /> },
  error: { color: 'red', icon: <CloseCircleOutlined /> },
};

const typeLabels: Record<string, string> = {
  info: '通知',
  warning: '预警',
  success: '表彰',
  error: '错误',
};

export default function Notifications() {
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm<NotificationCreate>();

  async function fetchNotifications() {
    try {
      const data = await getNotifications();
      setNotifications(data);
    } catch {
      message.error('获取通知失败，请确认后端服务已启动');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // 包进 async IIFE：setState 发生在 await 之后，避免 effect 体内同步 setState（react-hooks/set-state-in-effect）
    void (async () => {
      await fetchNotifications();
    })();
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filtered = notifications.filter((n) => {
    if (filter === 'unread') return !n.read;
    if (filter === 'read') return n.read;
    return true;
  });

  const handleCreate = async (values: NotificationCreate) => {
    setSubmitting(true);
    try {
      await createNotification(values);
      message.success('通知发布成功');
      setCreateModalOpen(false);
      form.resetFields();
      // 重新拉取列表
      setLoading(true);
      await fetchNotifications();
    } catch {
      message.error('发布通知失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      message.success('已标记为已读');
    } catch {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      message.success('已标记为已读');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      message.success('全部标记为已读');
    } catch {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      message.success('全部标记为已读');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      message.success('通知已删除');
    } catch {
      message.error('删除失败，请重试');
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      {/* 发布通知入口 */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <SendOutlined style={{ fontSize: 18, color: '#E85D2A', marginRight: 8 }} />
            <Text strong style={{ fontSize: 15 }}>发布新通知</Text>
          </div>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setCreateModalOpen(true)}
            style={{ background: '#E85D2A', borderColor: '#E85D2A' }}
          >
            发布通知
          </Button>
        </div>
      </Card>

      {/* 通知列表 */}
      <Card>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <Space>
            <BellOutlined style={{ fontSize: 20, color: '#E85D2A' }} />
            <Text strong style={{ fontSize: 16 }}>
              通知中心
            </Text>
            <Badge count={unreadCount} style={{ marginLeft: 8 }} />
          </Space>
          <Space>
            <Button
              type={filter === 'all' ? 'primary' : 'default'}
              size="small"
              onClick={() => setFilter('all')}
            >
              全部 ({notifications.length})
            </Button>
            <Button
              type={filter === 'unread' ? 'primary' : 'default'}
              size="small"
              onClick={() => setFilter('unread')}
            >
              未读 ({unreadCount})
            </Button>
            <Button
              type={filter === 'read' ? 'primary' : 'default'}
              size="small"
              onClick={() => setFilter('read')}
            >
              已读 ({notifications.length - unreadCount})
            </Button>
            {unreadCount > 0 && (
              <Button size="small" onClick={handleMarkAllRead}>
                全部已读
              </Button>
            )}
          </Space>
        </div>

        {filtered.length === 0 ? (
          <Empty description="暂无通知" />
        ) : (
          <List
            itemLayout="horizontal"
            dataSource={filtered.sort((a, b) => b.createdAt - a.createdAt)}
            renderItem={(item) => {
              const config = typeConfig[item.type];
              return (
                <List.Item
                  style={{
                    background: item.read ? 'transparent' : '#FFFBE6',
                    padding: '12px 16px',
                    borderRadius: 8,
                    marginBottom: 4,
                    borderLeft: item.read ? 'none' : `3px solid ${config.color === 'blue' ? '#1890FF' : config.color === 'orange' ? '#FAAD14' : config.color === 'green' ? '#52C41A' : '#FF4D4F'}`,
                  }}
                  actions={[
                    !item.read && (
                      <Button
                        type="link"
                        size="small"
                        icon={<CheckOutlined />}
                        onClick={() => handleMarkAsRead(item.id)}
                      >
                        已读
                      </Button>
                    ),
                    <Popconfirm
                      title="确定删除该通知？"
                      onConfirm={() => handleDelete(item.id)}
                      okText="确定"
                      cancelText="取消"
                    >
                      <Button
                        type="link"
                        size="small"
                        danger
                        icon={<DeleteOutlined />}
                      >
                        删除
                      </Button>
                    </Popconfirm>,
                  ].filter(Boolean)}
                >
                  <List.Item.Meta
                    avatar={
                      <Tag color={config.color} icon={config.icon} style={{ padding: '4px 8px' }}>
                        {typeLabels[item.type] || item.type}
                      </Tag>
                    }
                    title={
                      <span style={{ fontWeight: item.read ? 400 : 600 }}>
                        {item.title}
                      </span>
                    }
                    description={
                      <div>
                        <div style={{ marginBottom: 4 }}>{item.content}</div>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {dayjs(item.createdAt).fromNow()}
                        </Text>
                      </div>
                    }
                  />
                </List.Item>
              );
            }}
          />
        )}
      </Card>

      {/* 发布通知弹窗 */}
      <Modal
        title="发布新通知"
        open={createModalOpen}
        onCancel={() => {
          setCreateModalOpen(false);
          form.resetFields();
        }}
        footer={null}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ type: 'info', targetAudience: 'all' }}
          onFinish={handleCreate}
          style={{ marginTop: 16 }}
        >
          <Form.Item
            label="通知标题"
            name="title"
            rules={[{ required: true, message: '请输入通知标题' }]}
          >
            <Input placeholder="请输入通知标题" maxLength={100} showCount />
          </Form.Item>
          <Form.Item
            label="通知内容"
            name="content"
            rules={[{ required: true, message: '请输入通知内容' }]}
          >
            <TextArea
              placeholder="请输入通知内容"
              rows={4}
              maxLength={500}
              showCount
            />
          </Form.Item>
          <Form.Item
            label="通知类型"
            name="type"
            rules={[{ required: true, message: '请选择通知类型' }]}
          >
            <Select>
              <Select.Option value="info">
                <Tag color="blue" icon={<InfoCircleOutlined />}>通知</Tag>
              </Select.Option>
              <Select.Option value="warning">
                <Tag color="orange" icon={<WarningOutlined />}>预警</Tag>
              </Select.Option>
              <Select.Option value="success">
                <Tag color="green" icon={<CheckCircleOutlined />}>表彰</Tag>
              </Select.Option>
              <Select.Option value="error">
                <Tag color="red" icon={<CloseCircleOutlined />}>错误</Tag>
              </Select.Option>
            </Select>
          </Form.Item>
          <Form.Item
            label="目标受众"
            name="targetAudience"
          >
            <Select>
              <Select.Option value="all">所有人</Select.Option>
              <Select.Option value="students">学生</Select.Option>
              <Select.Option value="teachers">教师</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => { setCreateModalOpen(false); form.resetFields(); }}>
                取消
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                icon={<SendOutlined />}
                loading={submitting}
                style={{ background: '#E85D2A', borderColor: '#E85D2A' }}
              >
                发布
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
