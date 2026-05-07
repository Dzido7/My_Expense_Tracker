import React, { useEffect, useState } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  orderBy, 
  limit 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../components/FirebaseProvider';
import { Transaction } from '../types';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart as RePieChart,
  Pie
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Clock,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';
import { motion } from 'motion/react';

export default function Dashboard() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'transactions'),
      where('userId', '==', user.uid),
      orderBy('date', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
      setTransactions(docs);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'transactions');
    });

    return unsubscribe;
  }, [user]);

  // Calculations
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  const monthlyTrans = transactions.filter(t => isWithinInterval(parseISO(t.date), { start: monthStart, end: monthEnd }));
  const totalIncome = monthlyTrans.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
  const totalExpenses = monthlyTrans.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
  const balance = transactions.reduce((acc, t) => t.type === 'income' ? acc + t.amount : acc - t.amount, 0);

  // Chart data: Daily income/expense for this month
  const dailyData: any[] = [];
  const daysInMonth = monthEnd.getDate();
  for (let i = 1; i <= daysInMonth; i++) {
    const day = i.toString().padStart(2, '0');
    const dayStr = `${format(now, 'yyyy-MM')}-${day}`;
    const dayTrans = monthlyTrans.filter(t => t.date.startsWith(dayStr));
    dailyData.push({
      name: day,
      income: dayTrans.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0),
      expense: dayTrans.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0),
    });
  }

  // Category data
  const categoryMap: any = {};
  monthlyTrans.filter(t => t.type === 'expense').forEach(t => {
    categoryMap[t.category] = (categoryMap[t.category] || 0) + t.amount;
  });
  const categoryData = Object.keys(categoryMap).map(cat => ({
    name: cat,
    value: categoryMap[cat]
  })).sort((a, b) => b.value - a.value);

  const COLORS = ['#1C1C1C', '#404040', '#737373', '#A3A3A3', '#D4D4D4', '#E5E5E5'];

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-stone-900"></div>
    </div>
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-8 shadow-sm shrink-0">
        <h1 className="text-2xl font-semibold text-slate-900">Financial Overview</h1>
        <div className="flex gap-12">
          <div className="text-right">
            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Total Balance</div>
            <div className="text-xl font-bold text-slate-900">${balance.toLocaleString()}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Monthly Cashflow</div>
            <div className={`text-xl font-bold ${balance >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {balance >= 0 ? '+' : '-'}${Math.abs(totalIncome - totalExpenses).toLocaleString()}
            </div>
          </div>
        </div>
      </header>

      {/* Content Grid */}
      <div className="p-8 grid grid-cols-12 gap-6 flex-1 overflow-y-auto">
        {/* Left Column: Quick Stats */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
          <motion.section 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm"
          >
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-slate-700 tracking-tight">Main Balances</h3>
            </div>
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Monthly Income</div>
                  <div className="text-lg font-bold text-emerald-600">+${totalIncome.toLocaleString()}</div>
                </div>
                <div className="p-2 bg-emerald-100 rounded-lg">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                </div>
              </div>
              <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Monthly Expenses</div>
                  <div className="text-lg font-bold text-rose-600">-${totalExpenses.toLocaleString()}</div>
                </div>
                <div className="p-2 bg-rose-100 rounded-lg">
                  <TrendingDown className="w-4 h-4 text-rose-600" />
                </div>
              </div>
            </div>
          </motion.section>

          <motion.section 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex-1"
          >
            <h3 className="font-bold text-slate-700 mb-6">Cashflow Distribution</h3>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <RePieChart>
                  <Pie
                    data={categoryData}
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </RePieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-6 space-y-2">
              {categoryData.slice(0, 3).map((cat, i) => (
                <div key={cat.name} className="flex justify-between text-xs">
                  <span className="text-slate-500 font-medium">{cat.name}</span>
                  <span className="font-bold text-slate-900">${cat.value.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </motion.section>
        </div>

        {/* Center Column: Charts */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
          <motion.section 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-full flex flex-col"
          >
            <div className="flex items-center justify-between mb-8">
              <h3 className="font-bold text-slate-700">Financial Activity</h3>
              <div className="flex gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-slate-900 rounded-full" />
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Income</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-slate-300 rounded-full" />
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Expenses</span>
                </div>
              </div>
            </div>
            <div className="flex-1 min-h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyData}>
                  <XAxis dataKey="name" fontSize={10} axisLine={false} tickLine={false} tick={{fill: '#94A3B8'}} />
                  <YAxis hide />
                  <Tooltip cursor={{fill: '#F8FAFC'}} contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: 'none' }} />
                  <Bar dataKey="income" fill="#0F172A" radius={[4, 4, 0, 0]} barSize={6} />
                  <Bar dataKey="expense" fill="#CBD5E1" radius={[4, 4, 0, 0]} barSize={6} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.section>

          {/* Recent Activity Mini-List */}
          <motion.section 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col"
          >
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-700">Recent Transactions</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {transactions.slice(0, 4).map((t) => (
                <div key={t.id} className="px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 ${t.type === 'income' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-600'} rounded-full flex items-center justify-center font-bold text-[10px]`}>
                      {t.category.charAt(0)}
                    </div>
                    <div>
                      <div className="text-sm font-semibold">{t.description || t.category}</div>
                      <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{t.category}</div>
                    </div>
                  </div>
                  <div className={`text-sm font-bold ${t.type === 'income' ? 'text-emerald-600' : 'text-slate-900'}`}>
                    {t.type === 'income' ? '+' : '-'}${t.amount.toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </motion.section>
        </div>
      </div>
    </div>
  );
}
