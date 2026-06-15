import { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Table, Tag, Timeline, Typography, Spin, Empty } from 'antd';
import {
  TeamOutlined,
  TrophyOutlined,
  CheckCircleOutlined,
  RiseOutlined,
  FireOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import {
  getClassStats,
  getAllStudents,
  getDictationRecords,
  getPointLedgers,
  getNotifications,
} from '../api/auth';
import type {
  Student,
  DictationRecord,
  PointLedger,
  Notification,
  ClassStats,
} from '../api/types';
import dayjs from 'dayjs';

const { Title } = Typography;

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<ClassStats | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [dictationRecords, setDictationRecords] = useState<DictationRecord[]>([]);
  const [pointLedgers, setPointLedgers] = useState<PointLedger[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    async function fetchData() {
      try {
        const [statsData, studentsData, dictationData, ledgerData, notifData] = await Promise.all([
          getClassStats(),
          getAllStudents(),
          getDictationRecords(),
          getPointLedgers(),
          getNotifications(),
        ]);
        setStats(statsData);
        setStudents(studentsData);
        setDictationRecords(dictationData);
        setPointLedgers(ledgerData);
        setNotifications(notifData);
      } catch {
        // API 不可用时保持空数据
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
      </div>
    );
  }

  const topStudents = [...students].sort((a, b) => b.points - a.points).slice(0, 5);

  const recentDictations = [...dictationRecords]
    .sort((a, b) => b.completedAt - a.completedAt)
    .slice(0, 5);

  const recentPoints = [...pointLedgers]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 5);

  const unreadNotifs = notifications.filter((n) => !n.read);

  return (
    <div>
      {/* 概览统计卡片 */}
      {stats && (
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="班级学生"
                value={stats.totalStudents}
                suffix="人"
                prefix={<TeamOutlined style={{ color: '#E85D2A' }} />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="平均积分"
                value={stats.avgPoints}
                precision={0}
                prefix={<TrophyOutlined style={{ color: '#FAAD14' }} />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="今日活跃"
                value={stats.todayActive}
                suffix={`/ ${stats.totalStudents}`}
                prefix={<FireOutlined style={{ color: '#52C41A' }} />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="平均正确率"
                value={stats.avgAccuracy}
                precision={1}
                suffix="%"
                prefix={<CheckCircleOutlined style={{ color: '#1890FF' }} />}
                valueStyle={{
                  color: stats.avgAccuracy >= 80 ? '#52C41A' : stats.avgAccuracy >= 60 ? '#FAAD14' : '#FF4D4F',
                }}
              />
            </Card>
          </Col>
        </Row>
      )}

      {!stats && (
        <Card style={{ marginBottom: 16 }}>
          <Empty description="暂无统计数据，请确认后端服务已启动" />
        </Card>
      )}

      {/* 第二行：排行榜 + 最近听写 */}
      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={12}>
          <Card title={<span><TrophyOutlined /> 积分排行榜 TOP 5</span>} size="small">
            {topStudents.length === 0 ? (
              <Empty description="暂无学生数据" />
            ) : (
              <Table
                dataSource={topStudents}
                rowKey="userId"
                pagination={false}
                size="small"
                columns={[
                  {
                    title: '排名',
                    key: 'rank',
                    width: 60,
                    render: (_: unknown, __: unknown, index: number) => {
                      const colors = ['#FFD700', '#C0C0C0', '#CD7F32'];
                      return index < 3 ? (
                        <span style={{ color: colors[index], fontWeight: 700, fontSize: 16 }}>
                          {index + 1}
                        </span>
                      ) : (
                        index + 1
                      );
                    },
                  },
                  { title: '姓名', dataIndex: 'name', key: 'name' },
                  {
                    title: '灵兽',
                    dataIndex: 'animal',
                    key: 'animal',
                    render: (v: string) => <Tag color="volcano">{v}</Tag>,
                  },
                  {
                    title: '积分',
                    dataIndex: 'points',
                    key: 'points',
                    render: (v: number) => <span style={{ fontWeight: 600 }}>{v}</span>,
                    sorter: (a: { points: number }, b: { points: number }) => a.points - b.points,
                    defaultSortOrder: 'descend' as const,
                  },
                ]}
              />
            )}
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card title={<span><ClockCircleOutlined /> 最近听写记录</span>} size="small">
            {recentDictations.length === 0 ? (
              <Empty description="暂无听写记录" />
            ) : (
              <Timeline
                items={recentDictations.map((r) => ({
                  color: r.accuracy >= 80 ? 'green' : r.accuracy >= 60 ? 'orange' : 'red',
                  children: (
                    <div>
                      <span style={{ fontWeight: 500 }}>{r.studentName}</span>
                      <span style={{ marginLeft: 8, color: '#999' }}>
                        {r.scopeValue || '全部词库'}
                      </span>
                      <br />
                      <span style={{ fontSize: 12, color: '#666' }}>
                        正确率{' '}
                        <span
                          style={{
                            fontWeight: 600,
                            color:
                              r.accuracy >= 80 ? '#52C41A' : r.accuracy >= 60 ? '#FAAD14' : '#FF4D4F',
                          }}
                        >
                          {r.accuracy}%
                        </span>
                        （{r.correctCount}/{r.totalCount}）
                      </span>
                      <span style={{ fontSize: 12, color: '#aaa', marginLeft: 8 }}>
                        {dayjs(r.completedAt).format('MM/DD HH:mm')}
                      </span>
                    </div>
                  ),
                }))}
              />
            )}
          </Card>
        </Col>
      </Row>

      {/* 第三行：积分变动 + 待处理通知 */}
      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={12}>
          <Card title={<span><RiseOutlined /> 最近积分变动</span>} size="small">
            {recentPoints.length === 0 ? (
              <Empty description="暂无积分记录" />
            ) : (
              <Timeline
                items={recentPoints.map((l) => ({
                  color: l.change > 0 ? 'green' : 'red',
                  children: (
                    <div>
                      <span style={{ fontWeight: 500 }}>{l.studentName}</span>
                      <Tag
                        color={l.change > 0 ? 'success' : 'error'}
                        style={{ marginLeft: 8 }}
                      >
                        {l.change > 0 ? '+' : ''}{l.change}
                      </Tag>
                      <span style={{ fontSize: 12, color: '#666' }}>{l.title}</span>
                      <br />
                      <span style={{ fontSize: 12, color: '#aaa' }}>
                        {dayjs(l.createdAt).format('MM/DD HH:mm')}
                      </span>
                    </div>
                  ),
                }))}
              />
            )}
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            title={<span><Title level={5} style={{ margin: 0 }}>未读通知（{unreadNotifs.length}）</Title></span>}
            size="small"
          >
            {unreadNotifs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 24, color: '#999' }}>暂无未读通知</div>
            ) : (
              <Timeline
                items={unreadNotifs.map((n) => ({
                  color: n.type === 'warning' ? 'orange' : n.type === 'success' ? 'green' : 'blue',
                  children: (
                    <div>
                      <span style={{ fontWeight: 500 }}>{n.title}</span>
                      <br />
                      <span style={{ fontSize: 13, color: '#555' }}>{n.content}</span>
                      <br />
                      <span style={{ fontSize: 12, color: '#aaa' }}>
                        {dayjs(n.createdAt).format('MM/DD HH:mm')}
                      </span>
                    </div>
                  ),
                }))}
              />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
