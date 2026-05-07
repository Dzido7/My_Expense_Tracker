export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id?: string;
  userId: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string;
  description: string;
  createdAt: string;
}

export interface Budget {
  id?: string;
  userId: string;
  category: string;
  limit: number;
  period: string; // e.g., 'monthly'
  createdAt: string;
}

export interface SavingsGoal {
  id?: string;
  userId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
  createdAt: string;
}

export interface Debt {
  id?: string;
  userId: string;
  name: string;
  totalAmount: number;
  remainingAmount: number;
  interestRate: number;
  dueDate: string;
  createdAt: string;
}

export const CATEGORIES = {
  expense: [
    'Food & Dining',
    'Transportation',
    'Entertainment',
    'Utilities',
    'Rent/Mortgage',
    'Shopping',
    'Health',
    'Education',
    'Travel',
    'Other'
  ],
  income: [
    'Salary',
    'Freelance',
    'Investments',
    'Gifts',
    'Interest',
    'Other'
  ]
};
