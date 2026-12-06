'use client';

import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { CheckCircle, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

interface ToastContextType {
  showToast: (message: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

const TOAST_AUTO_DISMISS_MS = 4500;

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const clearTimer = useCallback((id: string) => {
    const existing = timersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(id);
    }
  }, []);

  const removeToast = useCallback(
    (id: string) => {
      clearTimer(id);
      setToasts((prev) => prev.filter((t) => t.id !== id));
    },
    [clearTimer]
  );

  const scheduleDismiss = useCallback(
    (id: string) => {
      clearTimer(id);
      const timer = setTimeout(() => {
        removeToast(id);
      }, TOAST_AUTO_DISMISS_MS);
      timersRef.current.set(id, timer);
    },
    [clearTimer, removeToast]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'success') => {
      const id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : Math.random().toString(36).substring(2, 9);
      setToasts((prev) => [...prev, { id, message, type }]);
      scheduleDismiss(id);
    },
    [scheduleDismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        className="toast-container"
        role="region"
        aria-label="Notificações"
        style={{
          position: 'fixed',
          top: '24px',
          right: '24px',
          zIndex: 999999,
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          maxWidth: '440px',
          width: 'calc(100% - 48px)',
          pointerEvents: 'none',
        }}
      >
        {toasts.map((toast) => {
          const isAssertive = toast.type === 'error' || toast.type === 'warning';
          return (
            <div
              key={toast.id}
              className="toast"
              role={isAssertive ? 'alert' : 'status'}
              aria-atomic="true"
              onMouseEnter={() => clearTimer(toast.id)}
              onMouseLeave={() => scheduleDismiss(toast.id)}
              onFocus={() => clearTimer(toast.id)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  scheduleDismiss(toast.id);
                }
              }}
              style={{
                pointerEvents: 'auto',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                padding: '14px 18px',
                borderRadius: '10px',
                backgroundColor:
                  toast.type === 'error'
                    ? '#7f1d1d'
                    : toast.type === 'warning'
                    ? '#78350f'
                    : toast.type === 'info'
                    ? '#1e3a8a'
                    : '#064e3b',
                color: '#ffffff',
                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.35), 0 8px 10px -6px rgba(0, 0, 0, 0.35)',
                fontSize: '0.88rem',
                fontWeight: 500,
                lineHeight: 1.45,
                border:
                  toast.type === 'warning'
                    ? '1px solid rgba(251, 191, 36, 0.4)'
                    : '1px solid rgba(255, 255, 255, 0.2)',
              }}
            >
              <div style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true">
                {toast.type === 'success' && <CheckCircle size={18} color="#fde047" />}
                {toast.type === 'error' && <AlertCircle size={18} color="#fca5a5" />}
                {toast.type === 'warning' && <AlertTriangle size={18} color="#fcd34d" />}
                {toast.type === 'info' && <Info size={18} color="#93c5fd" />}
              </div>
              <span style={{ flex: 1, wordBreak: 'break-word' }}>{toast.message}</span>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  marginLeft: '8px',
                  color: 'rgba(255, 255, 255, 0.85)',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '2px',
                }}
                aria-label="Fechar notificação"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast deve ser usado dentro de um ToastProvider');
  }
  return context;
}
