import React from 'react';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth, googleProvider, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { Wallet, LogIn } from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const navigate = useNavigate();

  const handleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      
      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);
      
      if (!userSnap.exists()) {
        const userData = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          createdAt: new Date().toISOString()
        };
        try {
          await setDoc(userRef, userData);
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
        }
      }
      navigate('/');
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F3] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-[32px] p-12 shadow-sm border border-stone-100"
      >
        <div className="flex flex-col items-center text-center mb-10">
          <div className="w-16 h-16 bg-stone-900 rounded-2xl flex items-center justify-center mb-6 shadow-lg rotate-3">
            <Wallet className="text-white w-8 h-8" />
          </div>
          <h1 className="text-4xl font-semibold tracking-tight text-stone-900 mb-3">WealthWise</h1>
          <p className="text-stone-500 font-medium">Master your finances with precision.</p>
        </div>

        <button
          onClick={handleLogin}
          className="w-full py-4 px-6 bg-stone-900 hover:bg-stone-800 text-white rounded-2xl flex items-center justify-center gap-3 transition-all active:scale-[0.98] shadow-md font-medium"
        >
          <LogIn className="w-5 h-5" />
          Continue with Google
        </button>

        <div className="mt-12 pt-8 border-t border-stone-100 flex justify-between items-center px-2">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-widest text-stone-400 font-bold mb-1">Status</span>
            <span className="text-xs font-mono text-stone-600">Secure Environment</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase tracking-widest text-stone-400 font-bold mb-1">Version</span>
            <span className="text-xs font-mono text-stone-600">v1.0.0</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
