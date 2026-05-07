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
import { SavingsGoal } from '../types';
import { Plus, Trash2, Target, Calendar, CheckCircle2, X } from 'lucide-react';
import { format, differenceInDays, parseISO } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';

export default function Goals() {
  const { user } = useAuth();
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  // Form state
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [deadline, setDeadline] = useState('');

  // Contribution state
  const [activeGoalId, setActiveGoalId] = useState<string | null>(null);
  const [contribution, setContribution] = useState('');

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'savingsGoals'), where('userId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snap) => {
      setGoals(snap.docs.map(d => ({ id: d.id, ...d.data() } as SavingsGoal)));
      setLoading(false);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'savingsGoals'));
    return unsubscribe;
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name || !targetAmount) return;

    const newGoal = {
      userId: user.uid,
      name,
      targetAmount: parseFloat(targetAmount),
      currentAmount: parseFloat(currentAmount),
      deadline: deadline || null,
      createdAt: new Date().toISOString()
    };

    try {
      await addDoc(collection(db, 'savingsGoals'), newGoal);
      setShowForm(false);
      resetForm();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'savingsGoals');
    }
  };

  const resetForm = () => {
    setName('');
    setTargetAmount('');
    setCurrentAmount('0');
    setDeadline('');
  };

  const handleContribute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGoalId || !contribution) return;

    const goal = goals.find(g => g.id === activeGoalId);
    if (!goal) return;

    try {
      await updateDoc(doc(db, 'savingsGoals', activeGoalId), {
        currentAmount: goal.currentAmount + parseFloat(contribution)
      });
      setActiveGoalId(null);
      setContribution('');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `savingsGoals/${activeGoalId}`);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this goal?')) return;
    try {
      await deleteDoc(doc(db, 'savingsGoals', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `savingsGoals/${id}`);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden text-slate-900">
      {/* Header */}
      <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-8 shadow-sm shrink-0">
        <h1 className="text-2xl font-semibold text-slate-900">Savings Goals</h1>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition-all active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" />
          Add Strategy
        </button>
      </header>

      {/* Content Area */}
      <div className="p-8 flex-1 overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {goals.map((goal, i) => {
            const progress = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
            const isComplete = goal.currentAmount >= goal.targetAmount;
            const daysLeft = goal.deadline ? differenceInDays(parseISO(goal.deadline), new Date()) : null;

            return (
              <motion.div
                key={goal.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col"
              >
                <div className="flex items-start justify-between mb-6">
                  <div className={`p-2.5 rounded-lg ${isComplete ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                    {isComplete ? <CheckCircle2 className="w-5 h-5" /> : <Target className="w-5 h-5" />}
                  </div>
                  <button 
                    onClick={() => goal.id && handleDelete(goal.id)}
                    className="p-1.5 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 shrink-0">
                  <h3 className="text-lg font-bold text-slate-900 mb-1 truncate">{goal.name}</h3>
                  <div className="flex items-center gap-2 mb-6">
                    {goal.deadline ? (
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <Calendar className="w-3 h-3" />
                        <span className="text-[10px] font-bold uppercase tracking-widest leading-none pt-0.5">
                          {daysLeft && daysLeft > 0 ? `${daysLeft}d Remaining` : 'Deadline Reached'}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300 leading-none pt-0.5">Continuous Goal</span>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-end justify-between">
                      <div>
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Current Progress</div>
                        <div className="text-xl font-bold text-slate-900">
                          ${goal.currentAmount.toLocaleString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Target</div>
                        <div className="text-sm font-bold text-slate-600">
                          ${goal.targetAmount.toLocaleString()}
                        </div>
                      </div>
                    </div>

                    <div className="relative h-2 bg-slate-100 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 1, ease: 'easeOut' }}
                        className={`h-full rounded-full ${isComplete ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]' : 'bg-slate-900'}`}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{Math.round(progress)}% of total target</span>
                      {isComplete && (
                        <div className="flex items-center gap-1 text-emerald-600">
                          <CheckCircle2 className="w-3 h-3" />
                          <span className="text-[10px] font-bold uppercase tracking-widest leading-none">Goal Achieved</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {!isComplete && (
                  <button 
                    onClick={() => setActiveGoalId(goal.id || null)}
                    className="mt-6 w-full py-2.5 bg-slate-50 text-slate-900 text-[10px] font-bold uppercase tracking-widest rounded-lg hover:bg-slate-100 transition-all active:scale-[0.98]"
                  >
                    Boost Savings
                  </button>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {activeGoalId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setActiveGoalId(null)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative bg-white w-full max-w-sm rounded-2xl shadow-3xl overflow-hidden"
            >
              <div className="p-8 border-b border-slate-100">
                <h2 className="text-xl font-bold text-slate-900">Contribution Input</h2>
              </div>
              <form onSubmit={handleContribute} className="p-8 space-y-6">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">$</span>
                  <input 
                    type="number" 
                    autoFocus
                    placeholder="0.00"
                    value={contribution}
                    onChange={(e) => setContribution(e.target.value)}
                    className="w-full pl-8 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-bold text-2xl"
                  />
                </div>
                <div className="flex gap-4">
                  <button 
                    type="button" 
                    onClick={() => setActiveGoalId(null)}
                    className="flex-1 py-3 text-sm font-bold text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    Discard
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] py-3 bg-blue-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-blue-500/20 hover:bg-blue-700 active:scale-95 transition-all"
                  >
                    Update Funds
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
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setShowForm(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden p-0"
            >
              <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900">Define Strategy Goal</h2>
                <button onClick={() => setShowForm(false)} className="p-2 hover:bg-slate-50 rounded-lg transition-colors">
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-8 space-y-6">
                <div>
                  <label className="block text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2">Strategy Identifier</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Asset Accumulation" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none font-medium" />
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2">Principal Target</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">$</span>
                      <input type="number" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} required className="w-full pl-8 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none font-bold" placeholder="0.00" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-2">Target Date (Optional)</label>
                    <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none font-medium" />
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
                    Deploy Strategy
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
