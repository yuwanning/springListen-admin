import client from './client';
import axios from 'axios';
import type {
  Student,
  DictationRecord,
  PointLedger,
  Notification,
  NotificationCreate,
  ClassStats,
  DailyAccuracyTrend,
  PointsDistribution,
} from './types';

/* ========== 认证 ========== */

/** 手机号登录（教师/管理员） */
export async function loginByPhone(phoneNumber: string): Promise<{ token: string; phoneNumber: string; name: string }> {
  const res = await axios.post('/admin/login', { phoneNumber }, {
    headers: { 'Content-Type': 'application/json' },
    timeout: 10000,
  });
  return res.data;
}

/* ========== 学生 ========== */

/** 获取所有学生列表 */
export async function getAllStudents(): Promise<Student[]> {
  const res = await client.get('/profiles');
  return res.data;
}

/** 根据手机号查找关联的学生列表 */
export async function getStudentsByPhone(phoneNumber: string): Promise<Student[]> {
  const res = await client.get('/profiles', { params: { phoneNumber } });
  return res.data;
}

/** 修改学生积分 */
export async function adjustPoints(userId: string, points: number): Promise<Student> {
  const res = await client.put(`/profiles/${userId}/points`, { points });
  return res.data;
}

/* ========== 工作台 / 统计 ========== */

/** 获取班级统计概览 */
export async function getClassStats(): Promise<ClassStats> {
  const res = await client.get('/stats/class');
  return res.data;
}

/** 获取每日准确率趋势 */
export async function getDailyAccuracyTrend(range: 'week' | 'month' = 'week'): Promise<DailyAccuracyTrend[]> {
  const res = await client.get('/stats/daily-accuracy', { params: { range } });
  return res.data;
}

/** 获取积分分布 */
export async function getPointsDistribution(): Promise<PointsDistribution[]> {
  const res = await client.get('/stats/points-distribution');
  return res.data;
}

/* ========== 听写 ========== */

/** 获取听写记录列表 */
export async function getDictationRecords(): Promise<DictationRecord[]> {
  const res = await client.get('/dictation/records');
  return res.data;
}

/* ========== 积分流水 ========== */

/** 获取积分流水记录 */
export async function getPointLedgers(userId?: string): Promise<PointLedger[]> {
  const res = await client.get('/point-ledgers', { params: userId ? { userId } : {} });
  return res.data;
}

/* ========== 通知 ========== */

/** 获取通知列表 */
export async function getNotifications(): Promise<Notification[]> {
  const res = await client.get('/notifications');
  return res.data;
}

/** 获取未读通知数量 */
export async function getUnreadCount(): Promise<number> {
  const res = await client.get('/notifications/unread-count');
  return res.data.count ?? 0;
}

/** 发布新通知 */
export async function createNotification(data: NotificationCreate): Promise<Notification> {
  const res = await client.post('/notifications', data);
  return res.data;
}

/** 标记通知为已读 */
export async function markNotificationRead(id: string): Promise<void> {
  await client.put(`/notifications/${id}/read`);
}

/** 批量标记所有通知为已读 */
export async function markAllNotificationsRead(): Promise<void> {
  await client.put('/notifications/read-all');
}

/** 删除通知 */
export async function deleteNotification(id: string): Promise<void> {
  await client.delete(`/notifications/${id}`);
}
