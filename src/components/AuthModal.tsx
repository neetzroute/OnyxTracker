import React, { useState } from 'react';
import { X, User, KeyRound, Check } from 'lucide-react';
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
        setError('Неверный PIN-код администратора! (По умолчанию: 1337)');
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl p-6 space-y-5 animate-scale-in"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-manrope">Профиль участника</h2>
              <span className="text-xs text-zinc-400">Выбор никнейма и роли в команде</span>
            </div>
          </div>
          {currentUser && (
            <button
              onClick={handleClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-850 transition-colors"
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
          <div className="space-y-1.5">
            <label className="font-semibold text-zinc-300">Никнейм разработчика</label>
            <input
              type="text"
              placeholder="Например: azotik или alex_dev"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500"
              required
              autoFocus
            />
          </div>

          {/* Role selection */}
          <div className="space-y-2">
            <label className="font-semibold text-zinc-300">Роль:</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('developer')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  role === 'developer'
                    ? 'bg-zinc-900 border-teal-500 text-white'
                    : 'bg-zinc-900/40 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                }`}
              >
                <div className="font-semibold text-xs text-zinc-100 mb-1 flex items-center justify-between">
                  <span>Разработчик</span>
                  {role === 'developer' && <Check className="w-4 h-4 text-teal-400" />}
                </div>
                <p className="text-[11px] text-zinc-400 leading-tight">
                  Брать задачи в работу и отправлять на проверку с релизом
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRole('admin')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  role === 'admin'
                    ? 'bg-zinc-900 border-teal-500 text-white'
                    : 'bg-zinc-900/40 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                }`}
              >
                <div className="font-semibold text-xs text-zinc-100 mb-1 flex items-center justify-between">
                  <span>Тимлид (Admin)</span>
                  {role === 'admin' && <Check className="w-4 h-4 text-teal-400" />}
                </div>
                <p className="text-[11px] text-zinc-400 leading-tight">
                  Создавать, удалять, менять приоритеты и проверять задачи
                </p>
              </button>
            </div>
          </div>

          {/* Admin PIN code protection */}
          {role === 'admin' && (
            <div className="space-y-1.5 p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800">
              <label className="font-semibold text-zinc-300 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                <span>PIN-код администратора:</span>
              </label>
              <input
                type="password"
                placeholder="По умолчанию: 1337"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-750 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500 font-mono"
                required
              />
              <p className="text-[11px] text-zinc-500">
                По умолчанию PIN равен <code className="text-teal-400">1337</code>.
              </p>
            </div>
          )}

          {/* Quick presets */}
          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] text-zinc-500">Быстрый выбор:</span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleQuickSelect('azotik', 'admin', '1337')}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-teal-500/50 text-zinc-300 text-xs transition-colors"
              >
                azotik (Admin)
              </button>
              <button
                type="button"
                onClick={() => handleQuickSelect('alex_dev', 'developer')}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-teal-500/50 text-zinc-300 text-xs transition-colors"
              >
                alex_dev (Dev)
              </button>
              <button
                type="button"
                onClick={() => handleQuickSelect('dmitry_fe', 'developer')}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-teal-500/50 text-zinc-300 text-xs transition-colors"
              >
                dmitry_fe (Dev)
              </button>
            </div>
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end gap-2.5 pt-3.5 border-t border-zinc-800">
            {currentUser && (
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-xl bg-zinc-850 hover:bg-zinc-800 text-zinc-300 text-xs font-medium transition-colors"
              >
                Отмена
              </button>
            )}
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 active:scale-95 text-white text-xs font-semibold shadow-md shadow-teal-500/20 transition-all"
            >
              <span>Сохранить профиль</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
