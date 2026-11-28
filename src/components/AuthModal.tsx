import React, { useState } from 'react';
import { X, User, KeyRound, Check, ShieldAlert } from 'lucide-react';
import { useAuth, ALLOWED_USERNAMES } from '../context/AuthContext';
import { UserRole } from '../types';
import { useTasks } from '../context/TaskContext';

export const AuthModal: React.FC = () => {
  const { currentUser, login, hasPasswordSet } = useAuth();
  const { isAuthModalOpen, setIsAuthModalOpen } = useTasks();

  const [nickname, setNickname] = useState(currentUser?.nickname || '');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>(currentUser?.role || 'developer');
  const [adminPin, setAdminPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Mandatory auth: if not logged in, modal is always visible and cannot be closed
  const isMandatory = !currentUser;
  const isOpen = isMandatory || isAuthModalOpen;

  if (!isOpen) return null;

  const handleClose = () => {
    if (isMandatory) return; // Cannot close if not logged in
    setIsAuthModalOpen(false);
    setError(null);
  };

  const isPasswordAlreadySet = nickname.trim() ? hasPasswordSet(nickname) : false;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const result = login(nickname, password, role, role === 'admin' ? adminPin : undefined);
    if (result.success) {
      setIsAuthModalOpen(false);
      setPassword('');
      setAdminPin('');
    } else {
      setError(result.message || 'Ошибка авторизации');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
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
              <h2 className="text-base font-bold text-white font-manrope">
                {currentUser ? 'Смена профиля' : 'Авторизация в Onyx Tracker'}
              </h2>
              <span className="text-xs text-zinc-400">
                {currentUser ? 'Текущий: ' + currentUser.nickname : 'Вход для команды разработчиков'}
              </span>
            </div>
          </div>
          {!isMandatory && (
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
          {/* Username selection / input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-zinc-300">Логин пользователя</label>
              <span className="text-[11px] text-zinc-500">Доступ: {ALLOWED_USERNAMES.join(', ')}</span>
            </div>
            <input
              type="text"
              placeholder="NetzRoute / Avrin / Kirik"
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
                setError(null);
              }}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500 font-medium"
              required
              autoFocus
            />
          </div>

          {/* Password field with dynamic hint */}
          <div className="space-y-1.5">
            <label className="font-semibold text-zinc-300 flex items-center justify-between">
              <span>Пароль</span>
              {nickname.trim() && (
                <span className="text-[11px] font-normal text-teal-400">
                  {isPasswordAlreadySet ? 'Пароль сохранён в базе' : 'Первый вход: пароль будет сохранён'}
                </span>
              )}
            </label>
            <input
              type="password"
              placeholder={isPasswordAlreadySet ? 'Введите ваш пароль' : 'Придумайте пароль для первого входа'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500"
              required
            />
            {nickname.trim() && !isPasswordAlreadySet && (
              <p className="text-[11px] text-zinc-400">
                Для пользователя <strong>{nickname}</strong> пароль ещё не установлен. Введённый пароль автоматически закрепится за вами.
              </p>
            )}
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

          {/* Admin code check: fixed to 1337 */}
          {role === 'admin' && (
            <div className="space-y-1.5 p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800">
              <label className="font-semibold text-zinc-300 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                <span>Код администратора:</span>
              </label>
              <input
                type="password"
                placeholder="Введите код админа"
                value={adminPin}
                onChange={(e) => setAdminPin(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-750 rounded-lg px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500 font-mono"
                required
              />
            </div>
          )}

          {/* Submit */}
          <div className="flex items-center justify-end gap-2.5 pt-3.5 border-t border-zinc-800">
            {!isMandatory && (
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
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-600 active:scale-95 text-white text-xs font-semibold shadow-md shadow-teal-500/20 transition-all w-full justify-center"
            >
              <span>{currentUser ? 'Сохранить изменения' : 'Войти в систему'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
