import { useEffect, useMemo, useState } from 'react';
import {
  Table,
  Tag,
  Button,
  Space,
  Modal,
  InputNumber,
  message,
  Card,
  Typography,
  Tooltip,
  Spin,
  Empty,
} from 'antd';
import {
  PlusOutlined,
  MinusOutlined,
  PhoneOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { getAllStudents, adjustPoints, getPointLedgers } from '../api/auth';
import type { Student, PointLedger } from '../api/types';
import ConditionSearchBar from '../components/ConditionSearchBar';
import { useConditionQuery } from '../hooks/useConditionQuery';
import dayjs from 'dayjs';

const { Text } = Typography;

export default function Students() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const query = useConditionQuery({ pageSize: 10 });
  const [adjustModal, setAdjustModal] = useState<{ visible: boolean; student: Student | null }>({
    visible: false,
    student: null,
  });
  const [adjustValue, setAdjustValue] = useState(0);
  const [adjustLoading, setAdjustLoading] = useState(false);
  const [historyModal, setHistoryModal] = useState<{ visible: boolean; student: Student | null }>({
    visible: false,
    student: null,
  });
  const [studentHistory, setStudentHistory] = useState<PointLedger[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    async function fetchStudents() {
      try {
        const data = await getAllStudents();
        setStudents(data);
      } catch {
        message.error('获取学生列表失败，请确认后端服务已启动');
      } finally {
        setLoading(false);
      }
    }
    fetchStudents();
  }, []);

  // 列表只由「已生效条件」派生（INV-3）：输入框里未提交的内容不影响结果
  const filtered = useMemo(() => {
    const keyword = query.applied;
    if (!keyword) return students; // 空条件 = 全集（INV-2 / INV-5）
    return students.filter(
      (s) =>
        s.name.includes(keyword) ||
        s.phoneNumber.includes(keyword) ||
        s.animal.includes(keyword)
    );
  }, [students, query.applied]);

  const handleOpenAdjust = (student: Student) => {
    setAdjustModal({ visible: true, student });
    setAdjustValue(0);
  };

  const handleAdjust = async () => {
    if (!adjustModal.student || adjustValue === 0) return;
    setAdjustLoading(true);
    try {
      const newPoints = adjustModal.student.points + adjustValue;
      const updated = await adjustPoints(adjustModal.student.userId, newPoints);
      setStudents((prev) =>
        prev.map((s) =>
          s.userId === adjustModal.student!.userId ? { ...s, ...updated } : s
        )
      );
      message.success(
        `已${adjustValue > 0 ? '增加' : '扣除'} ${Math.abs(adjustValue)} 积分`
      );
      setAdjustModal({ visible: false, student: null });
    } catch {
      message.error('积分调整失败');
    } finally {
      setAdjustLoading(false);
    }
  };

  const handleOpenHistory = async (student: Student) => {
    setHistoryModal({ visible: true, student });
    setHistoryLoading(true);
    try {
      const data = await getPointLedgers(student.userId);
      setStudentHistory(data);
    } catch {
      message.error('获取积分记录失败');
      setStudentHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const columns = [
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record: Student) => (
        <Space>
          <span style={{ fontWeight: 600 }}>{name}</span>
          <Tag color="volcano">{record.animal}</Tag>
        </Space>
      ),
    },
    {
      title: '手机号',
      dataIndex: 'phoneNumber',
      key: 'phoneNumber',
      render: (v: string) => (
        <Space>
          <PhoneOutlined />
          {v.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')}
        </Space>
      ),
    },
    {
      title: '年级',
      dataIndex: 'currentGrade',
      key: 'currentGrade',
      render: (v: string) => <Tag>{v}</Tag>,
    },
    {
      title: '积分',
      dataIndex: 'points',
      key: 'points',
      sorter: (a: Student, b: Student) => a.points - b.points,
      defaultSortOrder: 'descend' as const,
      render: (v: number) => (
        <Text strong style={{ fontSize: 16, color: v >= 300 ? '#FAAD14' : '#333' }}>
          {v}
        </Text>
      ),
    },
    {
      title: '今日听写',
      key: 'todayDictation',
      render: (_: unknown, record: Student) => (
        <span>
          {record.dailyAttempts}次
          {record.dailyCorrect > 0 && (
            <span style={{ color: '#52C41A', marginLeft: 4 }}>
              对{record.dailyCorrect}
            </span>
          )}
        </span>
      ),
    },
    {
      title: '最近活跃',
      key: 'lastActive',
      render: (_: unknown, record: Student) => {
        const today = Math.floor(Date.now() / 86400000);
        const diff = today - record.lastDictationDay;
        const color = diff === 0 ? 'green' : diff <= 1 ? 'orange' : 'red';
        const text = diff === 0 ? '今天' : diff === 1 ? '昨天' : `${diff}天前`;
        return <Tag color={color}>{text}</Tag>;
      },
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: Student) => (
        <Space>
          <Tooltip title="调整积分">
            <Button
              type="primary"
              size="small"
              icon={<PlusOutlined />}
              onClick={() => handleOpenAdjust(record)}
            >
              积分
            </Button>
          </Tooltip>
          <Button
            size="small"
            icon={<ReloadOutlined />}
            onClick={() => handleOpenHistory(record)}
          >
            记录
          </Button>
        </Space>
      ),
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <ConditionSearchBar
          ariaLabel="条件查询"
          placeholder="搜索学生姓名、手机号、灵兽"
          value={query.draft}
          onChange={query.handleDraftChange}
          onSearch={query.submit}
          onClear={query.clear}
          resultText={`共 ${filtered.length} 名学生`}
        />
      </Card>

      {filtered.length === 0 ? (
        <Empty
          description={query.applied ? '未找到匹配的学生' : '暂无学生数据'}
        />
      ) : (
        <Table
          dataSource={filtered}
          columns={columns}
          rowKey="userId"
          pagination={{
            current: query.pageNo,
            pageSize: query.pageSize,
            showTotal: (total) => `共 ${total} 条`,
          }}
          onChange={(pagination) =>
            query.handlePageChange(pagination.current ?? 1, pagination.pageSize)
          }
        />
      )}

      {/* 积分调整弹窗 */}
      <Modal
        title={`调整积分 - ${adjustModal.student?.name}`}
        open={adjustModal.visible}
        onOk={handleAdjust}
        onCancel={() => setAdjustModal({ visible: false, student: null })}
        confirmLoading={adjustLoading}
        okText="确认"
        cancelText="取消"
      >
        <div style={{ marginBottom: 16 }}>
          <Text>当前积分：</Text>
          <Text strong style={{ fontSize: 18, color: '#E85D2A' }}>
            {adjustModal.student?.points}
          </Text>
        </div>
        <Space align="center">
          <Button
            danger
            icon={<MinusOutlined />}
            onClick={() => setAdjustValue((v) => v - 5)}
          >
            -5
          </Button>
          <Button
            danger
            onClick={() => setAdjustValue((v) => v - 1)}
          >
            -1
          </Button>
          <InputNumber
            value={adjustValue}
            onChange={(v) => setAdjustValue(v || 0)}
            style={{ width: 100, textAlign: 'center' }}
          />
          <Button
            type="primary"
            onClick={() => setAdjustValue((v) => v + 1)}
          >
            +1
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setAdjustValue((v) => v + 5)}
          >
            +5
          </Button>
        </Space>
        <div style={{ marginTop: 16 }}>
          <Text type="secondary">
            调整后积分：
            <Text strong>
              {Math.max(0, (adjustModal.student?.points || 0) + adjustValue)}
            </Text>
          </Text>
        </div>
      </Modal>

      {/* 积分历史弹窗 */}
      <Modal
        title={`积分记录 - ${historyModal.student?.name}`}
        open={historyModal.visible}
        onCancel={() => setHistoryModal({ visible: false, student: null })}
        footer={null}
        width={600}
      >
        {historyLoading ? (
          <div style={{ textAlign: 'center', padding: 24 }}>
            <Spin />
          </div>
        ) : studentHistory.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 24, color: '#999' }}>暂无积分记录</div>
        ) : (
          <Table
            dataSource={[...studentHistory].sort((a, b) => b.createdAt - a.createdAt)}
            rowKey="id"
            pagination={false}
            size="small"
            columns={[
              { title: '来源', dataIndex: 'title', key: 'title' },
              {
                title: '变动',
                dataIndex: 'change',
                key: 'change',
                render: (v: number) => (
                  <Tag color={v > 0 ? 'success' : 'error'}>
                    {v > 0 ? '+' : ''}{v}
                  </Tag>
                ),
              },
              {
                title: '变动后',
                dataIndex: 'afterPoints',
                key: 'afterPoints',
              },
              {
                title: '时间',
                dataIndex: 'createdAt',
                key: 'createdAt',
                render: (v: number) => dayjs(v).format('YYYY-MM-DD HH:mm'),
              },
            ]}
          />
        )}
      </Modal>
    </div>
  );
}
