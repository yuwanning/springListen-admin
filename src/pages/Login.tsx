import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, Typography, message } from 'antd';
import { PhoneOutlined, BookOutlined } from '@ant-design/icons';
import { loginByPhone } from '../api/auth';

const { Title, Text } = Typography;

export default function Login() {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onFinish = async (values: { phoneNumber: string }) => {
    setLoading(true);
    try {
      const result = await loginByPhone(values.phoneNumber);
      sessionStorage.setItem('admin_token', result.token);
      sessionStorage.setItem('admin_phone', result.phoneNumber);
      sessionStorage.setItem('admin_name', result.name);
      message.success('登录成功');
      navigate('/');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '登录失败，请重试';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #FFF7E0 0%, #FFE4C4 50%, #FFDAB9 100%)',
      }}
    >
      <Card
        style={{
          width: 420,
          borderRadius: 16,
          boxShadow: '0 8px 32px rgba(232, 93, 42, 0.12)',
        }}
        styles={{ body: { padding: '40px 32px' } }}
      >
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <BookOutlined style={{ fontSize: 40, color: '#E85D2A', marginBottom: 12 }} />
          <Title level={3} style={{ margin: 0, color: '#A84912' }}>
            春听管理平台
          </Title>
          <Text style={{ color: '#8B5A16' }}>教师端 · 手机号登录</Text>
        </div>

        <Form layout="vertical" onFinish={onFinish} size="large">
          <Form.Item
            name="phoneNumber"
            rules={[
              { required: true, message: '请输入手机号' },
              {
                pattern: /^\d{7,15}$/,
                message: '请输入正确的手机号（7-15位数字）',
              },
            ]}
          >
            <Input
              prefix={<PhoneOutlined style={{ color: '#E85D2A' }} />}
              placeholder="请输入手机号"
              maxLength={15}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 16 }}>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              block
              style={{ height: 48, fontSize: 16, fontWeight: 600 }}
            >
              登 录
            </Button>
          </Form.Item>
        </Form>

        <div style={{ textAlign: 'center' }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            SpringListen Admin v1.0
          </Text>
        </div>
      </Card>
    </div>
  );
}
