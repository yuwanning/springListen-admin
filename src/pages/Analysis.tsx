import { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Select, Spin, Empty } from 'antd';
import {
  TrophyOutlined,
  CheckCircleOutlined,
  FireOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import ReactEChartsCore from 'echarts-for-react/lib/core';
import * as echarts from 'echarts/core';
import { LineChart, BarChart, PieChart } from 'echarts/charts';
import {
  TitleComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import {
  getAllStudents,
  getDictationRecords,
  getClassStats,
  getDailyAccuracyTrend,
  getPointsDistribution,
} from '../api/auth';
import type {
  Student,
  DictationRecord,
  ClassStats,
  DailyAccuracyTrend,
  PointsDistribution,
} from '../api/types';

echarts.use([
  LineChart,
  BarChart,
  PieChart,
  TitleComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  CanvasRenderer,
]);

// 模块级常量：避免在渲染期调用不纯函数 Date.now()（react-hooks/purity）
const TODAY_DAY = Math.floor(Date.now() / 86400000);

export default function Analysis() {
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'week' | 'month'>('week');
  const [students, setStudents] = useState<Student[]>([]);
  const [dictationRecords, setDictationRecords] = useState<DictationRecord[]>([]);
  const [classStats, setClassStats] = useState<ClassStats | null>(null);
  const [dailyTrend, setDailyTrend] = useState<DailyAccuracyTrend[]>([]);
  const [pointsDist, setPointsDist] = useState<PointsDistribution[]>([]);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const [studentsData, dictationData, statsData, trendData, distData] = await Promise.all([
          getAllStudents(),
          getDictationRecords(),
          getClassStats(),
          getDailyAccuracyTrend(timeRange),
          getPointsDistribution(),
        ]);
        setStudents(studentsData);
        setDictationRecords(dictationData);
        setClassStats(statsData);
        setDailyTrend(trendData);
        setPointsDist(distData);
      } catch {
        // API 不可用时保持空数据
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [timeRange]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
      </div>
    );
  }

  // 正确率分布
  const accuracyBuckets = [
    { label: '100分', count: 0, color: '#52C41A' },
    { label: '80-99', count: 0, color: '#1890FF' },
    { label: '60-79', count: 0, color: '#FAAD14' },
    { label: '<60', count: 0, color: '#FF4D4F' },
  ];
  dictationRecords.forEach((r) => {
    if (r.accuracy === 100) accuracyBuckets[0].count++;
    else if (r.accuracy >= 80) accuracyBuckets[1].count++;
    else if (r.accuracy >= 60) accuracyBuckets[2].count++;
    else accuracyBuckets[3].count++;
  });

  // 每日准确率趋势
  const trendOption = {
    tooltip: { trigger: 'axis' as const },
    legend: { data: ['平均正确率', '听写次数'] },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category' as const, data: dailyTrend.map((d) => d.date) },
    yAxis: [
      { type: 'value' as const, name: '正确率(%)', min: 0, max: 100 },
      { type: 'value' as const, name: '次数' },
    ],
    series: [
      {
        name: '平均正确率',
        type: 'line',
        data: dailyTrend.map((d) => d.accuracy),
        smooth: true,
        lineStyle: { color: '#E85D2A', width: 3 },
        itemStyle: { color: '#E85D2A' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(232, 93, 42, 0.3)' },
            { offset: 1, color: 'rgba(232, 93, 42, 0.02)' },
          ]),
        },
      },
      {
        name: '听写次数',
        type: 'bar',
        yAxisIndex: 1,
        data: dailyTrend.map((d) => d.count),
        itemStyle: { color: '#FAAD14', borderRadius: [4, 4, 0, 0] },
      },
    ],
  };

  // 积分分布
  const pointsOption = {
    tooltip: { trigger: 'axis' as const },
    xAxis: {
      type: 'category' as const,
      data: pointsDist.map((d) => d.range),
      axisLabel: { fontSize: 12 },
    },
    yAxis: { type: 'value' as const, name: '人数', minInterval: 1 },
    series: [
      {
        type: 'bar',
        data: pointsDist.map((d) => d.count),
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#E85D2A' },
            { offset: 1, color: '#FFA940' },
          ]),
          borderRadius: [6, 6, 0, 0],
        },
        barWidth: '40%',
      },
    ],
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
  };

  // 正确率分布饼图
  const pieOption = {
    tooltip: { trigger: 'item' as const },
    legend: { bottom: 0 },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: false,
        itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 2 },
        label: { show: true, formatter: '{b}\n{c}次' },
        data: accuracyBuckets.map((b) => ({
          name: b.label,
          value: b.count,
          itemStyle: { color: b.color },
        })),
      },
    ],
  };

  // 学生个人分析
  const studentAccuracy = students.map((s) => {
    const records = dictationRecords.filter((r) => r.userId === s.userId);
    const avg = records.length > 0
      ? Math.round(records.reduce((sum, r) => sum + r.accuracy, 0) / records.length)
      : 0;
    return { ...s, avgAccuracy: avg, totalRecords: records.length };
  }).sort((a, b) => a.avgAccuracy - b.avgAccuracy);

  const studentBarOption = {
    tooltip: { trigger: 'axis' as const },
    xAxis: {
      type: 'value' as const,
      name: '平均正确率(%)',
      min: 0,
      max: 100,
    },
    yAxis: {
      type: 'category' as const,
      data: studentAccuracy.map((s) => s.name),
      axisLabel: { fontSize: 12 },
    },
    series: [
      {
        type: 'bar',
        data: studentAccuracy.map((s) => ({
          value: s.avgAccuracy,
          itemStyle: {
            color:
              s.avgAccuracy >= 80 ? '#52C41A' : s.avgAccuracy >= 60 ? '#FAAD14' : '#FF4D4F',
            borderRadius: [0, 4, 4, 0],
          },
        })),
        barWidth: '50%',
      },
    ],
    grid: { left: '3%', right: '8%', bottom: '3%', containLabel: true },
  };

  // 预警学生
  const atRiskStudents = students.filter(
    (s) => TODAY_DAY - s.lastDictationDay >= 2
  );

  return (
    <div>
      {/* 顶部统计 */}
      {classStats ? (
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="班级平均正确率"
                value={classStats.avgAccuracy}
                precision={1}
                suffix="%"
                prefix={<CheckCircleOutlined style={{ color: '#1890FF' }} />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="总听写次数"
                value={classStats.totalDictations}
                prefix={<FireOutlined style={{ color: '#E85D2A' }} />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="积分最高"
                value={students.length > 0 ? Math.max(...students.map((s) => s.points)) : 0}
                suffix="分"
                prefix={<TrophyOutlined style={{ color: '#FAAD14' }} />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Statistic
                title="需关注学生"
                value={atRiskStudents.length}
                suffix="人"
                prefix={<WarningOutlined style={{ color: '#FF4D4F' }} />}
                valueStyle={{ color: atRiskStudents.length > 0 ? '#FF4D4F' : '#52C41A' }}
              />
            </Card>
          </Col>
        </Row>
      ) : (
        <Card style={{ marginBottom: 16 }}>
          <Empty description="暂无统计数据，请确认后端服务已启动" />
        </Card>
      )}

      {/* 时间范围选择 */}
      <div style={{ marginTop: 16, marginBottom: 8, textAlign: 'right' }}>
        <Select
          value={timeRange}
          onChange={setTimeRange}
          options={[
            { label: '最近一周', value: 'week' },
            { label: '最近一月', value: 'month' },
          ]}
          style={{ width: 120 }}
        />
      </div>

      {/* 趋势图 + 正确率分布 */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card title="每日正确率趋势" size="small">
            {dailyTrend.length > 0 ? (
              <ReactEChartsCore
                echarts={echarts}
                option={trendOption}
                style={{ height: 320 }}
              />
            ) : (
              <Empty description="暂无趋势数据" />
            )}
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="正确率分布" size="small">
            {dictationRecords.length > 0 ? (
              <ReactEChartsCore
                echarts={echarts}
                option={pieOption}
                style={{ height: 320 }}
              />
            ) : (
              <Empty description="暂无听写数据" />
            )}
          </Card>
        </Col>
      </Row>

      {/* 积分分布 + 学生正确率排行 */}
      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={10}>
          <Card title="积分分布" size="small">
            {pointsDist.length > 0 ? (
              <ReactEChartsCore
                echarts={echarts}
                option={pointsOption}
                style={{ height: 280 }}
              />
            ) : (
              <Empty description="暂无积分数据" />
            )}
          </Card>
        </Col>
        <Col xs={24} lg={14}>
          <Card title="学生平均正确率" size="small">
            {studentAccuracy.length > 0 ? (
              <ReactEChartsCore
                echarts={echarts}
                option={studentBarOption}
                style={{ height: 280 }}
              />
            ) : (
              <Empty description="暂无学生数据" />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
