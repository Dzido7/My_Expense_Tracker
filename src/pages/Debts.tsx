import React, { useEffect, useState } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  updateDoc 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../components/FirebaseProvider';
import { Debt } from '../types';
import { Plus, Trash2, TrendingDown, Calendar, Percent, X } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';

export default function Debts() {
  const { user } = useAuth();
  const [debts, setDebts] = useState<Debt[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  // Form state
  const [name, setName] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [remainingAmount, setRemainingAmount] = useState('');
  const [interestRate, setInterestRate] = useState('');
  const [dueDate, setDueDate] = useState('');

  // Payment state
  const [activeDebtId, setActiveDebtId] = useState<string | null>(null);
  const [payment, setPayment] = useState('');

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'debts'), where('userId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snap) => {
      setDebts(snap.docs.map(d => ({ id: d.id, ...d.data() } as Debt)));
      setLoading(false);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'debts'));
    return unsubscribe;
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name || !totalAmount) return;

    const newDebt = {
      userId: user.uid,
      name,
      totalAmount: parseFloat(totalAmount),
      remainingAmount: parseFloat(remainingAmount) || parseFloat(totalAmount),
      interestRate: parseFloat(interestRate) || 0,
      dueDate: dueDate || null,
      createdAt: new Date().toISOString()
    };

    try {
      await addDoc(collection(db, 'debts'), newDebt);
      setShowForm(false);
      resetForm();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'debts');
    }
  };

  const resetForm = () => {
    setName('');
    setTotalAmount('');
    setRemainingAmount('');
    setInterestRate('');
    setDueDate('');
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDebtId || !payment) return;
    const debt = debts.find(d => d.id === activeDebtId);
    if (!debt) return;

    try {
      await updateDoc(doc(db, 'debts', activeDebtId), {
        remainingAmount: Math.max(0, debt.remainingAmount - parseFloat(payment))
      });
      setActiveDebtId(null);
      setPayment('');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `debts/${activeDebtId}`);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this debt?')) return;
    try {
      await deleteDoc(doc(db, 'debts', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `debts/${id}`);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden text-slate-900">
      {/* Header */}
      <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-8 shadow-sm shrink-0">
        <h1 className="text-2xl font-semibold text-slate-900">Debt Management</h1>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition-all active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" />
          Add Obligation
        </button>
      </header>

      {/* Content Area */}
      <div className="p-8 flex-1 overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {debts.map((debt, i) => {
            const paidAmount = debt.totalAmount - debt.remainingAmount;
            const progress = (paidAmount / debt.totalAmount) * 100;
            const isPaidOff = debt.remainingAmount <= 0;

            return (
              <motion.div
                key={debt.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col"
              >
                <div className="flex items-start justify-between mb-6">
                  <div className={`p-2.5 rounded-lg ${isPaidOff ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-500'}`}>
                    <TrendingDown className="w-5 h-5" />
                  </div>
                  <button 
                    onClick={() => debt.id && handleDelete(debt.id)}
                    className="p-1.5 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 shrink-0">
                  <h3 className="text-lg font-bold text-slate-900 mb-1 truncate">{debt.name}</h3>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <Percent className="w-3.5 h-3.5" />
                      <span className="text-[10px] font-bold uppercase tracking-widest leading-none pt-0.5">{debt.interestRate}% Interest</span>
                    </div>
                    {debt.dueDate && (
                      <div className="flex items-center gap-1.5 text-slate-400 border-l border-slate-100 pl-3">
                        <Calendar className="w-3.5 h-3.5" />
                        <span className="text-[10px] font-bold uppercase tracking-widest leading-none pt-0.5">Due {format(parseISO(debt.dueDate), 'MMM d')}</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-end justify-between">
                      <div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Outstanding</div>
                        <div className={`text-xl font-bold ${isPaidOff ? 'text-emerald-600' : 'text-slate-900'}`}>
                          ${debt.remainingAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Principal</div>
                        <div className="text-sm font-bold text-slate-500">
                          ${debt.totalAmount.toLocaleString()}
                        </div>
                      </div>
                    </div>

                    <div className="relative h-2 bg-slate-100 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 1, ease: 'easeOut' }}
                        className={`h-full rounded-full ${isPaidOff ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]' : 'bg-slate-900'}`}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Reduction Progress</span>
                      <span className="text-[10px] font-bold text-slate-900 uppercase tracking-widest">{Math.round(progress)}% Extinguished</span>
                    </div>
                  </div>
                </div>

                {!isPaidOff && (
                  <button 
                    onClick={() => setActiveDebtId(debt.id || null)}
                    className="mt-6 w-full py-2.5 bg-slate-50 text-slate-900 text-[10px] font-bold uppercase tracking-widest rounded-lg hover:bg-slate-100 transition-all active:scale-[0.98]"
                  >
                    Post Payment
                  </button>
                )}
                {isPaidOff && (
                  <div className="mt-6 w-full py-2.5 bg-emerald-50 text-emerald-600 text-center text-[10px] font-bold uppercase tracking-widest rounded-lg">
                    Debt Extinguished
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {activeDebtId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setActiveDebtId(null)}
            />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white w-full max-w-sm rounded-2xl shadow-3xl overflow-hidden"
            >
              <div className="p-8 border-b border-slate-100">
                <h2 className="text-xl font-bold text-slate-900">Payment Contribution</h2>
              </div>
              <form onSubmit={handlePayment} className="p-8 space-y-6">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">$</span>
                  <input type="number" autoFocus step="0.01" placeholder="0.00" value={payment} onChange={(e) => setPayment(e.target.value)} required
                    className="w-full pl-8 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-bold text-2xl"
                  />
                </div>
                <div className="flex gap-4">
                  <button 
                    type="button" 
                    onClick={() => setActiveDebtId(null)}
                    className="flex-1 py-3 text-sm font-bold text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    Discard
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] py-3 bg-blue-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-blue-500/20 hover:bg-blue-700 active:scale-95 transition-all"
                  >
                    Apply Payment
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setShowForm(false)}
            />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden p-0"
            >
              <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900">Capture Obligation</h2>
                <button onClick={() => setShowForm(false)}><X className="w-5 h-5 text-slate-400" /></button>
              </div>
              <form onSubmit={handleSubmit} className="p-8 space-y-6">
                <div>
                  <label className="block text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2">Obligation Name</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Corporate Loan, Credit Balance" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none font-medium" />
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2">Principal Sum</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">$</span>
                      <input type="number" step="0.01" value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} required className="w-full pl-8 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none font-bold" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2">Present Balance</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">$</span>
                      <input type="number" step="0.01" value={remainingAmount} onChange={(e) => setRemainingAmount(e.target.value)} placeholder="0.00" className="w-full pl-8 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none font-bold" />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2">APR Percentage</label>
                    <input type="number" step="0.1" value={interestRate} onChange={(e) => setInterestRate(e.target.value)} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none font-medium" placeholder="0.0%" />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2">Settlement Date</label>
                    <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none font-medium" />
                  </div>
                </div>
                <div className="flex gap-4 pt-6 border-t border-slate-100">
                  <button 
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="flex-1 py-3 text-sm font-bold text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    Discard
                  </button>
                  <button 
                    type="submit" 
                    className="flex-1 py-3 bg-blue-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-blue-500/20 hover:bg-blue-700 active:scale-[0.98] transition-all"
                  >
                    Initialize Tracking
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
