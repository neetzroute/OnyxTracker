import React from 'react';
import { Sparkles, Check, LayoutGrid, LayoutList, Terminal, AppWindow } from 'lucide-react';

export type UIConceptId = 'current' | 'linear' | 'studio' | 'console';

interface VariantSwitcherProps {
  currentVariant: UIConceptId;
  onSelect: (variant: UIConceptId) => void;
}

export const VariantSwitcher: React.FC<VariantSwitcherProps> = ({ currentVariant, onSelect }) => {
  const [isOpen, setIsOpen] = React.useState(false);

  const concepts: {
    id: UIConceptId;
    name: string;
    tag: string;
    icon: React.ReactNode;
    desc: string;
  }[] = [
    {
      id: 'current',
      name: 'Текущий (Classic)',
      tag: 'Базовый',
      icon: <LayoutGrid className="w-3.5 h-3.5" />,
      desc: 'Классический Канбан с модальными окнами',
    },
    {
      id: 'linear',
      name: 'Linear Pro (Split-Pane)',
      tag: 'Рекомендуемый',
      icon: <LayoutList className="w-3.5 h-3.5" />,
      desc: 'Компактный список + инспектор справа без всплывающих окон',
    },
    {
      id: 'studio',
      name: 'Craft Studio (Canvas)',
      tag: 'Визуальный',
      icon: <AppWindow className="w-3.5 h-3.5" />,
      desc: 'Плавающий остров управления + слайд-панель справа',
    },
    {
      id: 'console',
      name: 'Dev Console (HUD)',
      tag: 'Для гиков',
      icon: <Terminal className="w-3.5 h-3.5" />,
      desc: 'IDE-стиль, матричная таблица и консоль задачи',
    },
  ];

  return (
    <div className="fixed bottom-4 right-4 z-50 select-none">
      {isOpen ? (
        <div className="bg-zinc-950/95 border border-zinc-800 rounded-2xl shadow-2xl p-3 w-80 backdrop-blur-xl animate-scale-in space-y-2">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-850 px-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white">
              <Sparkles className="w-3.5 h-3.5 text-teal-400" />
              <span>Концепты нового дизайна</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-zinc-500 hover:text-white text-xs px-1"
            >
              ✕
            </button>
          </div>

          <div className="space-y-1.5">
            {concepts.map((c) => {
              const active = currentVariant === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => {
                    onSelect(c.id);
                    setIsOpen(false);
                  }}
                  className={`w-full p-2.5 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                    active
                      ? 'bg-teal-500/10 border-teal-500/40 text-white shadow-sm'
                      : 'bg-zinc-900/50 border-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                  }`}
                >
                  <div
                    className={`mt-0.5 p-1.5 rounded-lg border shrink-0 ${
                      active
                        ? 'bg-teal-500/20 border-teal-500/40 text-teal-300'
                        : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                    }`}
                  >
                    {c.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-zinc-100 truncate">{c.name}</span>
                      <span
                        className={`text-[9px] px-1 rounded font-medium ${
                          active
                            ? 'bg-teal-500/20 text-teal-300'
                            : 'bg-zinc-800 text-zinc-500'
                        }`}
                      >
                        {c.tag}
                      </span>
                    </div>
                    <p className="text-[10px] text-zinc-500 leading-tight mt-0.5">{c.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-zinc-900/90 hover:bg-zinc-850 border border-teal-500/40 shadow-xl backdrop-blur-md text-xs font-semibold text-zinc-200 hover:text-white transition-all hover:scale-105 active:scale-95 group"
        >
          <Sparkles className="w-3.5 h-3.5 text-teal-400 animate-pulse" />
          <span>Дизайн:</span>
          <span className="text-teal-400 font-bold">
            {concepts.find((c) => c.id === currentVariant)?.name.split(' ')[0]}
          </span>
        </button>
      )}
    </div>
  );
};
