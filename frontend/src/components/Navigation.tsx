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
    <nav className="w-full border-b border-border bg-surface sticky top-16 z-30">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex flex-wrap lg:flex-nowrap items-center gap-1.5 sm:gap-2 py-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => onTabChange(tab.key)}
                className={`relative flex items-center gap-1.5 sm:gap-2 min-h-[44px] px-2.5 sm:px-3.5 py-2 rounded-[8px] text-xs sm:text-[14px] font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                  isActive
                    ? 'bg-primary/10 text-primary font-semibold'
                    : 'text-text-secondary hover:text-text-primary hover:bg-gray-100/80'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? 'text-primary'
                      : tab.highlight
                      ? 'text-primary'
                      : 'text-text-secondary'
                  }`}
                />
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      isActive
                        ? 'bg-primary text-white'
                        : 'bg-gray-100 text-text-primary border border-border'
                    }`}
                  >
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
