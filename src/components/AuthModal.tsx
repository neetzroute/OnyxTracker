import React, { useState } from 'react';
import { X, User, KeyRound, Check, Users, UserPlus } from 'lucide-react';
import { useAuth, ALLOWED_USERNAMES } from '../context/AuthContext';
import { UserRole } from '../types';
import { useTasks } from '../context/TaskContext';

export const AuthModal: React.FC = () => {
  const {
    currentUser,
    isAdmin,
    login,
    hasPasswordSet,
    isUserRegistered,
    registeredUsers,
    registerUser,
  } = useAuth();
  const { isAuthModalOpen, setIsAuthModalOpen } = useTasks();

  const [nickname, setNickname] = useState(currentUser?.nickname || '');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>(currentUser?.role || 'developer');
  const [adminPin, setAdminPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Team management (for logged in admin)
  const [activeTab, setActiveTab] = useState<'profile' | 'team'>('profile');
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<UserRole>('developer');
  const [memberMsg, setMemberMsg] = useState<{ text: string; error?: boolean } | null>(null);

  // Mandatory auth: if not logged in, modal is always visible and cannot be closed
  const isMandatory = !currentUser;
  const isOpen = isMandatory || isAuthModalOpen;

  if (!isOpen) return null;

  const handleClose = () => {
    if (isMandatory) return; // Cannot close if not logged in
    setIsAuthModalOpen(false);
    setError(null);
    setMemberMsg(null);
  };

  const isRegistered = nickname.trim() ? isUserRegistered(nickname) : false;
  const isPasswordAlreadySet = isRegistered ? hasPasswordSet(nickname) : false;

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

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemberMsg(null);
    if (!newMemberName.trim()) return;

    const res = await registerUser(newMemberName, newMemberRole);
    if (res.success) {
      setMemberMsg({ text: `Пользователь «${newMemberName.trim()}» успешно добавлен!` });
      setNewMemberName('');
    } else {
      setMemberMsg({ text: res.message || 'Ошибка добавления', error: true });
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
              {activeTab === 'team' ? <Users className="w-4 h-4" /> : <User className="w-4 h-4" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-manrope">
                {!currentUser
                  ? 'Авторизация в Onyx Tracker'
                  : activeTab === 'team'
                  ? 'Команда проекта'
                  : 'Смена профиля'}
              </h2>
              <span className="text-xs text-zinc-400">
                {!currentUser
                  ? 'Вход для команды разработчиков'
                  : activeTab === 'team'
                  ? `Участников: ${registeredUsers.length}`
                  : `Текущий: ${currentUser.nickname}`}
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

        {/* Admin Tabs */}
        {currentUser && isAdmin && (
          <div className="flex border-b border-zinc-800 -mx-6 px-6 gap-4 text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`pb-2.5 transition-colors border-b-2 flex items-center gap-1.5 ${
                activeTab === 'profile'
                  ? 'border-teal-400 text-white font-semibold'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Мой профиль</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('team')}
              className={`pb-2.5 transition-colors border-b-2 flex items-center gap-1.5 ${
                activeTab === 'team'
                  ? 'border-teal-400 text-white font-semibold'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Управление командой</span>
              <span className="px-1.5 py-0.2 rounded-full bg-zinc-800 text-[10px] text-zinc-300">
                {registeredUsers.length}
              </span>
            </button>
          </div>
        )}

        {/* Team Management Tab Content */}
        {currentUser && isAdmin && activeTab === 'team' ? (
          <div className="space-y-4 text-xs animate-fade-in">
            {/* List of existing members */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                Текущие участники ({registeredUsers.length})
              </label>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {registeredUsers.map((u) => (
                  <div
                    key={u.username}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-900 border border-zinc-800"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center font-bold text-teal-400 text-xs">
                        {u.username.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-semibold text-zinc-200 flex items-center gap-1.5">
                          <span>{u.username}</span>
                          {currentUser.nickname.toLowerCase() === u.username.toLowerCase() && (
                            <span className="text-[9px] px-1 rounded bg-zinc-800 text-zinc-400 font-normal">
                              Вы
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-zinc-500">
                          {u.password ? 'Пароль задан' : 'Ожидает первого входа'}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-medium border ${
                        u.role === 'admin'
                          ? 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                          : 'bg-teal-500/10 text-teal-300 border-teal-500/20'
                      }`}
                    >
                      {u.role === 'admin' ? 'Тимлид' : 'Разработчик'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Add member form */}
            <form onSubmit={handleAddMember} className="space-y-3 pt-3 border-t border-zinc-800">
              <div className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5 text-teal-400" />
                <span>Зарегистрировать нового пользователя</span>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400 font-medium">Логин пользователя</label>
                <input
                  type="text"
                  placeholder="Например: Roman, Alex..."
                  value={newMemberName}
                  onChange={(e) => {
                    setNewMemberName(e.target.value);
                    setMemberMsg(null);
                  }}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500 font-medium"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400 font-medium">Роль в проекте</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewMemberRole('developer')}
                    className={`px-3 py-2 rounded-xl border text-xs font-medium text-center transition-all ${
                      newMemberRole === 'developer'
                        ? 'bg-zinc-850 border-teal-500 text-teal-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    Разработчик
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewMemberRole('admin')}
                    className={`px-3 py-2 rounded-xl border text-xs font-medium text-center transition-all ${
                      newMemberRole === 'admin'
                        ? 'bg-zinc-850 border-teal-500 text-teal-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    Тимлид (Admin)
                  </button>
                </div>
              </div>

              {memberMsg && (
                <div
                  className={`p-2.5 rounded-xl text-xs font-medium ${
                    memberMsg.error
                      ? 'bg-rose-950/40 border border-rose-800/60 text-rose-300'
                      : 'bg-teal-950/40 border border-teal-800/60 text-teal-300'
                  }`}
                >
                  {memberMsg.text}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-teal-500 hover:bg-teal-600 active:scale-95 text-white text-xs font-semibold shadow-md shadow-teal-500/20 transition-all flex items-center justify-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Зарегистрировать в системе</span>
              </button>
            </form>
          </div>
        ) : (
          /* Profile / Login Form */
          <>
            {error && (
              <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800/60 text-xs font-medium text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Username selection / input */}
              <div className="space-y-1.5">
                <label className="font-semibold text-zinc-300">Логин пользователя</label>
                <input
                  type="text"
                  placeholder="Введите логин"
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

              {/* Password field */}
              <div className="space-y-1.5">
                <label className="font-semibold text-zinc-300 flex items-center justify-between">
                  <span>Пароль</span>
                  {isRegistered && !isPasswordAlreadySet && (
                    <span className="text-[11px] font-normal text-teal-400">
                      Первый вход: пароль будет сохранён
                    </span>
                  )}
                </label>
                <input
                  type="password"
                  placeholder="Введите пароль"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-teal-500"
                  required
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
          </>
        )}
      </div>
    </div>
  );
};
