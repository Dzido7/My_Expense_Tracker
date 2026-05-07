import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { auth } from '../lib/firebase';
import { 
  LayoutDashboard, 
  ReceiptText, 
  PieChart, 
  Target, 
  TrendingDown, 
  LogOut,
  Wallet,
  Menu,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from './FirebaseProvider';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/transactions', label: 'Transactions', icon: ReceiptText },
  { path: '/budgets', label: 'Budgets', icon: PieChart },
  { path: '/goals', label: 'Savings Goals', icon: Target },
  { path: '/debts', label: 'Debt Tracker', icon: TrendingDown },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);

  const handleLogout = async () => {
    await auth.signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex text-slate-900 font-sans">
      {/* Mobile Top Bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 z-40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <Wallet className="text-white w-4 h-4" />
          </div>
          <span className="font-bold text-lg tracking-tight">WealthWise</span>
        </div>
        <button onClick={() => setIsSidebarOpen(true)}>
          <Menu className="w-6 h-6 text-slate-600" />
        </button>
      </div>

      {/* Sidebar for Desktop */}
      <aside className="hidden lg:flex flex-col w-64 bg-slate-900 text-white h-screen sticky top-0 overflow-hidden">
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
            <Wallet className="text-white w-5 h-5" />
          </div>
          <span className="text-xl font-bold tracking-tight">WealthWise</span>
        </div>

        <nav className="mt-4 flex-1 flex flex-col">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-6 py-3 transition-colors text-sm font-medium ${
                  isActive 
                    ? 'bg-slate-800 border-l-4 border-blue-500 text-blue-400' 
                    : 'text-slate-400 hover:bg-slate-800'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User profile */}
        <div className="p-6 bg-slate-950 border-t border-slate-800">
          <div className="flex items-center gap-3 mb-4">
            <img src={user?.photoURL || ''} alt="" className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700" />
            <div className="flex flex-col overflow-hidden">
              <span className="text-xs font-semibold truncate leading-none text-white">{user?.displayName}</span>
              <span className="text-[10px] text-slate-500 truncate uppercase tracking-widest mt-1">Premium Plan</span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold text-slate-500 hover:text-rose-400 transition-colors"
          >
            <LogOut className="w-3 h-3" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 lg:hidden"
              onClick={() => setIsSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 left-0 bottom-0 w-[85%] max-w-[320px] bg-slate-900 text-white z-[60] p-6 lg:hidden flex flex-col"
            >
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
                    <Wallet className="text-white w-5 h-5" />
                  </div>
                  <span className="font-bold text-xl tracking-tight text-white">WealthWise</span>
                </div>
                <button onClick={() => setIsSidebarOpen(false)}>
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>

              <nav className="flex-1 flex flex-col gap-1">
                {navItems.map((item) => {
                  const isActive = location.pathname === item.path;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setIsSidebarOpen(false)}
                      className={`flex items-center gap-3 px-4 py-4 rounded-xl transition-all font-semibold ${
                        isActive 
                          ? 'bg-slate-800 text-blue-400' 
                          : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
                      }`}
                    >
                      <Icon className={`w-5 h-5 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-auto pt-6 border-t border-slate-800 flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <img src={user?.photoURL || ''} alt="" className="w-10 h-10 rounded-full border border-slate-700" />
                  <span className="font-bold text-white text-sm">{user?.displayName}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-3 p-4 bg-slate-800 text-slate-400 rounded-xl font-bold active:scale-[0.98] transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <main className="flex-1 lg:ml-0 pt-16 lg:pt-0 min-h-screen flex flex-col">
          {children}
      </main>
    </div>
  );
}
