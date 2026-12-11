import {BarChart3, CalendarDays, Footprints, History, MapPin, User} from 'lucide-react';
import React from 'react';
import {AppTab, UserAccount} from '../types/models';
import {PWAInstallButton} from './PWAInstallButton';

interface NavigationProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
  user: UserAccount;
  isWalking: boolean;
}

const NAV_ITEMS: {id: AppTab; label: string; icon: React.ComponentType<{className?: string}>}[] = [
  {id: 'walk', label: 'Spacer', icon: MapPin},
  {id: 'history', label: 'Historia', icon: History},
  {id: 'journal', label: 'Dzienniczek', icon: CalendarDays},
  {id: 'stats', label: 'Statystyki', icon: BarChart3},
  {id: 'profile', label: 'Profil', icon: User},
];

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onChangeTab,
  user,
  isWalking,
}) => {
  return (
    <>
      <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-[#E4E7E2] bg-white/90 px-4 backdrop-blur-md lg:hidden">
        <span className="flex items-center gap-2 text-base font-bold text-[#162019] whitespace-nowrap shrink-0">
          <Footprints className="h-5 w-5 text-[#1B6B4A]" />
          PawTrail
        </span>
        <div className="flex items-center gap-2">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={() => onChangeTab('profile')}
            className="flex min-h-[40px] items-center gap-2 rounded-xl px-2 text-xs font-semibold text-[#162019]"
          >
            <span>{user.dog.name}</span>
          </button>
        </div>
      </header>

      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:justify-between lg:border-r lg:border-[#E4E7E2] lg:bg-white lg:p-5">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1B6B4A] text-white">
              <Footprints className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-[#162019]">PawTrail</span>
          </div>

          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeTab(item.id)}
                  className={`flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition whitespace-nowrap ${
                    active
                      ? 'bg-[#EBF5EF] text-[#15543A]'
                      : 'text-[#526056] hover:bg-[#F7F8F6] hover:text-[#162019]'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span>{item.label}</span>
                  {item.id === 'walk' && isWalking && (
                    <span className="ml-auto text-[11px] font-bold text-[#D97706]">Trwa</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-[#EAECE8] pt-4">
          <PWAInstallButton />
          <div className="flex items-center gap-3 px-1">
            {user.dog.photoUrl ? (
              <img
                src={user.dog.photoUrl}
                alt={user.dog.name}
                className="h-10 w-10 rounded-xl object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1F3EF] text-sm font-bold text-[#1B6B4A]">
                {user.dog.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#162019]">{user.username}</p>
              <p className="truncate text-xs text-[#526056]">Pies: {user.dog.name}</p>
            </div>
          </div>
        </div>
      </aside>

      <nav className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-5 border-t border-[#E4E7E2] bg-white/95 backdrop-blur-md lg:hidden">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              className={`flex min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 px-1 transition ${
                active ? 'text-[#1B6B4A]' : 'text-[#526056]'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="max-w-full truncate text-[10px] font-semibold tracking-tight whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
