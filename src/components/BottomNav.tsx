import { LayoutGrid, PieChart, Plus } from 'lucide-react';
import type { TabId } from '../types/subscription';

interface BottomNavProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  onOpenAdd: () => void;
}

export function BottomNav({ activeTab, onTabChange, onOpenAdd }: BottomNavProps) {
  const tabs: Array<{ id: TabId; label: string; icon: typeof LayoutGrid }> = [
    { id: 'overview', label: 'Tổng quan', icon: LayoutGrid },
    { id: 'analytics', label: 'Thống kê', icon: PieChart },
  ];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 pb-[env(safe-area-inset-bottom)]">
      <div className="pointer-events-auto flex items-center gap-3">
        {/* Floating Pill-Shaped Liquid Glass Bottom Tab Bar */}
        <nav
          aria-label="Điều hướng chính"
          role="tablist"
          className="glass-pill flex items-center gap-1 rounded-full p-1.5"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                data-sound="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(tab.id)}
                className={`relative z-10 flex min-h-[46px] min-w-[116px] items-center justify-center gap-2 rounded-full px-4 text-[13px] font-semibold whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/80 ${
                  isActive
                    ? 'border border-white/25 border-t-white/55 bg-white/16 text-white shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.42),0_0_20px_rgba(129,140,248,0.28)]'
                    : 'border border-transparent text-white/60 hover:text-white/90'
                }`}
              >
                <Icon
                  size={18}
                  aria-hidden="true"
                  strokeWidth={isActive ? 2.25 : 1.9}
                  className={isActive ? 'text-indigo-200' : 'text-white/55'}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Floating "+" Liquid Glass Button */}
        <button
          type="button"
          data-sound="pop"
          onClick={onOpenAdd}
          aria-label="Thêm gói đăng ký mới"
          className="glass-fab spring-press flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-full text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/85"
        >
          <Plus size={25} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
