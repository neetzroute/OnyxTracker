import React, { useState } from 'react';
import { X, User, Shield, KeyRound, Sparkles, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { useTasks } from '../context/TaskContext';

export const AuthModal: React.FC = () => {
  const { currentUser, login, verifyAdminPin } = useAuth();
  const { isAuthModalOpen, setIsAuthModalOpen } = useTasks();

  const [nickname, setNickname] = useState(currentUser?.nickname || '');
  const [role, setRole] = useState<UserRole>(currentUser?.role || 'developer');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isAuthModalOpen) return null;

  const handleClose = () => {
    setIsAuthModalOpen(false);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!nickname.trim()) {
      setError('Пожалуйста, укажите никнейм');
      return;
    }

    if (role === 'admin') {
      if (!pin.trim()) {
        setError('Для роли Тимлида требуется ввести PIN-код администратора');
        return;
      }
      if (!verifyAdminPin(pin)) {
        setError('Неверный PIN-код администратора! Попробуйте 1337');
        return;
      }
    }

    const success = login(nickname, role, role === 'admin' ? pin : undefined);
    if (success) {
      handleClose();
    } else {
      setError('Не удалось войти с указанными данными');
    }
  };

  const handleQuickSelect = (name: string, presetRole: UserRole, defaultPin = '1337') => {
    setNickname(name);
    setRole(presetRole);
    if (presetRole === 'admin') {
      setPin(defaultPin);
    } else {
      setPin('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-onyx-900 border border-onyx-800 rounded-2xl shadow-2xl p-6 space-y-5 animate-scale-in"
      >
        <div className="flex items-center justify-between border-b border-onyx-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Профиль и роль</h2>
              <span className="text-xs text-onyx-400">Авторизация в системе Onyx Tracker</span>
            </div>
          </div>
          {currentUser && (
            <button
              onClick={handleClose}
              className="p-1 rounded-lg text-onyx-400 hover:text-white hover:bg-onyx-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800/60 text-xs font-medium text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Nickname */}
          <div className="space-y-1">
            <label className="font-medium text-onyx-300">Никнейм / Имя разработчика</label>
            <input
              type="text"
              placeholder="Например: azotik или alex_dev"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="w-full bg-onyx-950 border border-onyx-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-onyx-600 focus:outline-none focus:border-indigo-500"
              required
              autoFocus
            />
          </div>

          {/* Role selection */}
          <div className="space-y-2">
            <label className="font-medium text-onyx-300">Роль в проекте:</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('developer')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  role === 'developer'
                    ? 'bg-indigo-950/30 border-indigo-500/80 text-white'
                    : 'bg-onyx-950/50 border-onyx-800 text-onyx-400 hover:border-onyx-700'
                }`}
              >
                <div className="font-semibold text-xs text-onyx-100 mb-1 flex items-center justify-between">
                  <span>Разработчик</span>
                  {role === 'developer' && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                </div>
                <p className="text-[10px] text-onyx-500 leading-tight">
                  Брать задачи в работу, прикреплять релизы и закрывать таски на проверку
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRole('admin')}
                className={`p-3 rounded-xl border text-left transition-all ${
                  role === 'admin'
                    ? 'bg-indigo-950/30 border-indigo-500/80 text-white'
                    : 'bg-onyx-950/50 border-onyx-800 text-onyx-400 hover:border-onyx-700'
                }`}
              >
                <div className="font-semibold text-xs text-onyx-100 mb-1 flex items-center justify-between">
                  <span>Тимлид (Admin)</span>
                  {role === 'admin' && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                </div>
                <p className="text-[10px] text-onyx-500 leading-tight">
                  Создавать, удалять, менять приоритеты, проверять и принимать готовые задачи
                </p>
              </button>
            </div>
          </div>

          {/* Admin PIN code protection */}
          {role === 'admin' && (
            <div className="space-y-1.5 p-3 rounded-xl bg-onyx-950/60 border border-onyx-800">
              <label className="font-medium text-onyx-300 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                <span>PIN-код администратора:</span>
              </label>
              <input
                type="password"
                placeholder="По умолчанию: 1337"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="w-full bg-onyx-900 border border-onyx-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-onyx-600 focus:outline-none focus:border-indigo-500"
                required
              />
              <p className="text-[10px] text-onyx-500">
                Защита от случайных действий. По умолчанию PIN равен <code className="text-amber-400">1337</code>.
              </p>
            </div>
          )}

          {/* Quick presets for testing */}
          <div className="space-y-1 pt-1">
            <span className="text-[11px] text-onyx-500">Быстрые демо-профили:</span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handleQuickSelect('azotik', 'admin', '1337')}
                className="px-2 py-1 rounded bg-onyx-950 border border-onyx-800 hover:border-indigo-500/60 text-onyx-300 text-[11px] transition-colors"
              >
                azotik (Admin)
              </button>
              <button
                type="button"
                onClick={() => handleQuickSelect('alex_dev', 'developer')}
                className="px-2 py-1 rounded bg-onyx-950 border border-onyx-800 hover:border-indigo-500/60 text-onyx-300 text-[11px] transition-colors"
              >
                alex_dev (Dev)
              </button>
              <button
                type="button"
                onClick={() => handleQuickSelect('dmitry_fe', 'developer')}
                className="px-2 py-1 rounded bg-onyx-950 border border-onyx-800 hover:border-indigo-500/60 text-onyx-300 text-[11px] transition-colors"
              >
                dmitry_fe (Dev)
              </button>
            </div>
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-onyx-800/80">
            {currentUser && (
              <button
                type="button"
                onClick={handleClose}
                className="px-3.5 py-2 rounded-xl bg-onyx-800 hover:bg-onyx-700 text-onyx-300 text-xs font-medium transition-colors"
              >
                Отмена
              </button>
            )}
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 transition-all active:scale-95"
            >
              <span>Сохранить сессию</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
