export interface SymptomEntry {
  id: string;
  whatHappened: string;
  severity: number;
  trigger: string;
  timestamp: Date;
  // For local storage compatibility
  date?: string;
  time?: string;
  description?: string;
}

export interface User {
  uid: string;
  name: string;
  email: string;
  createdAt: Date;
  lastLogin: Date;
  photoURL?: string;
}

export interface Summary {
  id: string;
  type: 'weekly' | 'monthly' | 'yearly';
  startDate: Date;
  endDate: Date;
  summaryText: string;
  createdAt: Date;
}
