import { useEffect, useState } from 'react';
import {
  Table,
  Tag,
  Card,
  Input,
  Select,
  Space,
  Progress,
  Statistic,
  Row,
  Col,
  Spin,
  Empty,
  message,
} from 'antd';
import {
  SearchOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  FilterOutlined,
} from '@ant-design/icons';
import { getDictationRecords } from '../api/auth';
import type { DictationRecord } from '../api/types';
import dayjs from 'dayjs';

export default function Dictation() {
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<DictationRecord[]>([]);
  const [search, setSearch] = useState('');
  const [scopeFilter, setScopeFilter] = useState<string>('all');
  const [accuracyFilter, setAccuracyFilter] = useState<string>('all');

  useEffect(() => {
    async function fetchData() {
      try {
        const data = await getDictationRecords();
        setRecords(data);
      } catch {
        message.error('获取听写记录失败，请确认后端服务已启动');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const filtered = records.filter((r) => {
    if (search && !r.studentName.includes(search)) return false;
    if (scopeFilter !== 'all' && r.scopeType !== scopeFilter) return false;
    if (accuracyFilter === 'high' && r.accuracy < 80) return false;
    if (accuracyFilter === 'mid' && (r.accuracy < 60 || r.accuracy >= 80)) return false;
    if (accuracyFilter === 'low' && r.accuracy >= 60) return false;
    return true;
  });

  // 统计
  const totalRecords = records.length;
  const avgAccuracy = totalRecords > 0
    ? Math.round(records.reduce((s, r) => s + r.accuracy, 0) / totalRecords)
    : 0;
  const perfectCount = records.filter((r) => r.accuracy === 100).length;
  const failCount = records.filter((r) => r.accuracy < 60).length;

  const columns = [
    {
      title: '学生',
      dataIndex: 'studentName',
      key: 'studentName',
      render: (name: string) => <span style={{ fontWeight: 600 }}>{name}</span>,
    },
    {
      title: '范围',
      key: 'scope',
      render: (_: unknown, record: DictationRecord) => {
        const typeMap: Record<string, string> = { all: '全部', unit: '单元', lesson: '课文' };
        return (
          <Space>
            <Tag color="blue">{typeMap[record.scopeType] || record.scopeType}</Tag>
            {record.scopeValue && <span>{record.scopeValue}</span>}
          </Space>
        );
      },
    },
    {
      title: '题数',
      dataIndex: 'totalCount',
      key: 'totalCount',
      width: 70,
    },
    {
      title: '正确',
      dataIndex: 'correctCount',
      key: 'correctCount',
      width: 70,
      render: (v: number) => (
        <span style={{ color: '#52C41A' }}>
          <CheckCircleOutlined /> {v}
        </span>
      ),
    },
    {
      title: '错误',
      dataIndex: 'wrongCount',
      key: 'wrongCount',
      width: 70,
      render: (v: number) => (
        <span style={{ color: v > 0 ? '#FF4D4F' : '#999' }}>
          <CloseCircleOutlined /> {v}
        </span>
      ),
    },
    {
      title: '正确率',
      dataIndex: 'accuracy',
      key: 'accuracy',
      width: 180,
      sorter: (a: DictationRecord, b: DictationRecord) => a.accuracy - b.accuracy,
      defaultSortOrder: 'descend' as const,
      render: (v: number) => (
        <Progress
          percent={v}
          size="small"
          strokeColor={v >= 80 ? '#52C41A' : v >= 60 ? '#FAAD14' : '#FF4D4F'}
          format={(p) => `${p}%`}
        />
      ),
    },
    {
      title: '完成时间',
      dataIndex: 'completedAt',
      key: 'completedAt',
      render: (v: number) => dayjs(v).format('MM/DD HH:mm'),
      sorter: (a: DictationRecord, b: DictationRecord) => a.completedAt - b.completedAt,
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
      {/* 统计卡片 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}>
          <Card>
            <Statistic title="总听写次数" value={totalRecords} suffix="次" />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card>
            <Statistic
              title="平均正确率"
              value={avgAccuracy}
              suffix="%"
              valueStyle={{
                color: avgAccuracy >= 80 ? '#52C41A' : avgAccuracy >= 60 ? '#FAAD14' : '#FF4D4F',
              }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card>
            <Statistic
              title="满分次数"
              value={perfectCount}
              suffix="次"
              prefix={<CheckCircleOutlined style={{ color: '#52C41A' }} />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card>
            <Statistic
              title="不及格"
              value={failCount}
              suffix="次"
              prefix={<CloseCircleOutlined style={{ color: '#FF4D4F' }} />}
              valueStyle={{ color: failCount > 0 ? '#FF4D4F' : '#52C41A' }}
            />
          </Card>
        </Col>
      </Row>

      {/* 筛选栏 */}
      <Card style={{ marginBottom: 16 }}>
        <Space wrap>
          <Input
            placeholder="搜索学生姓名"
            prefix={<SearchOutlined />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 200 }}
            allowClear
          />
          <Select
            value={scopeFilter}
            onChange={setScopeFilter}
            style={{ width: 120 }}
            options={[
              { label: '全部范围', value: 'all' },
              { label: '全部词库', value: 'filter_all' },
              { label: '单元', value: 'unit' },
              { label: '课文', value: 'lesson' },
            ]}
            suffixIcon={<FilterOutlined />}
          />
          <Select
            value={accuracyFilter}
            onChange={setAccuracyFilter}
            style={{ width: 140 }}
            options={[
              { label: '全部正确率', value: 'all' },
              { label: '优秀 (>=80%)', value: 'high' },
              { label: '一般 (60-79%)', value: 'mid' },
              { label: '需关注 (<60%)', value: 'low' },
            ]}
          />
        </Space>
      </Card>

      {filtered.length === 0 && !search && scopeFilter === 'all' && accuracyFilter === 'all' ? (
        <Empty description="暂无听写记录" />
      ) : (
        <Table
          dataSource={filtered}
          columns={columns}
          rowKey="id"
          pagination={{ pageSize: 10, showSizeChanger: true }}
          scroll={{ x: 800 }}
        />
      )}
    </div>
  );
}
