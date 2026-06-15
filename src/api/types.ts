export interface Student {
  userId: string;
  name: string;
  animal: string;
  phoneNumber: string;
  points: number;
  currentGrade: string;
  lastDictationDay: number;
  dailyAttempts: number;
  dailyCorrect: number;
  createdAt: number;
}

export interface DictationRecord {
  id: string;
  userId: string;
  studentName: string;
  scopeType: string;
  scopeValue: string;
  totalCount: number;
  correctCount: number;
  wrongCount: number;
  accuracy: number;
  completedAt: number;
}

export interface PointLedger {
  id: string;
  userId: string;
  studentName: string;
  source: string;
  title: string;
  change: number;
  beforePoints: number;
  afterPoints: number;
  createdAt: number;
}

export interface Notification {
  id: string;
  title: string;
  content: string;
  type: 'info' | 'warning' | 'success' | 'error';
  read: boolean;
  createdAt: number;
}

export interface NotificationCreate {
  title: string;
  content: string;
  type: 'info' | 'warning' | 'success' | 'error';
  targetAudience?: string;
}

export interface ClassStats {
  totalStudents: number;
  avgPoints: number;
  avgAccuracy: number;
  todayActive: number;
  weeklyGrowth: number;
  totalDictations: number;
}

export interface DailyAccuracyTrend {
  date: string;
  accuracy: number;
  count: number;
}

export interface PointsDistribution {
  range: string;
  count: number;
}
