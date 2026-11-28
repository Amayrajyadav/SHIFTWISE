import React from 'react';
import { LayoutDashboard, Mic, Database, ArrowRightLeft, History, type LucideIcon } from 'lucide-react';

export type TabKey = 'overview' | 'voice' | 'memory' | 'handover' | 'activity';

interface NavItem {
  key: TabKey;
  label: string;
  icon: LucideIcon;
  highlight?: boolean;
  badge?: number;
}

interface NavigationProps {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  openIssuesCount: number;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onTabChange,
  openIssuesCount,
}) => {
  const tabs: NavItem[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'voice', label: 'Voice Assistant', icon: Mic, highlight: true },
    { key: 'memory', label: 'Operational Memory', icon: Database, badge: openIssuesCount },
    { key: 'handover', label: 'Shift Handover', icon: ArrowRightLeft },
    { key: 'activity', label: 'Activity History', icon: History },
  ];

  return (
    <nav className="w-full border-b border-zinc-800 bg-zinc-950/95 backdrop-blur-xl sticky top-16 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex space-x-1 sm:space-x-2 overflow-x-auto py-2 scrollbar-none">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => onTabChange(tab.key)}
                className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-medium transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-zinc-800 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60'
                } ${tab.highlight && !isActive ? 'text-amber-400/90 hover:text-amber-300' : ''}`}
              >
                <Icon className={`w-3.5 sm:w-4 h-3.5 sm:h-4 ${tab.highlight && !isActive ? 'text-amber-400' : ''}`} />
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-zinc-700 text-zinc-200">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
