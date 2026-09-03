import React from 'react';
import { Home, Library, ListMusic, Heart, Settings2 } from 'lucide-react';
import { NavigationTab } from '../types';
import { useLibraryStore } from '../store/libraryStore';
import { triggerHaptic } from '../utils/haptics';

interface NavigationBarProps {
  activeTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
}

export const NavigationBar: React.FC<NavigationBarProps> = ({ activeTab, onSelectTab }) => {
  const tracks = useLibraryStore((s) => s.tracks);
  const favoritesCount = React.useMemo(() => tracks.filter((t) => t.isFavorite).length, [tracks]);

  const navItems: { id: NavigationTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'library', label: 'Library', icon: Library },
    { id: 'playlists', label: 'Playlists', icon: ListMusic },
    { id: 'favorites', label: 'Favorites', icon: Heart },
    { id: 'settings', label: 'Settings', icon: Settings2 },
  ];

  const handleTabClick = (tab: NavigationTab) => {
    triggerHaptic('selection');
    onSelectTab(tab);
  };

  return (
    <nav
      id="bottom-navigation-bar"
      aria-label="Main Navigation"
      className="sticky bottom-0 z-30 w-full px-3 py-2 backdrop-blur-md"
      style={{
        background: 'var(--hx-bg-0)',
        borderTop: '1px solid var(--hx-border-1)',
      }}
    >
      <div className="mx-auto flex max-w-md items-stretch justify-around">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.icon;
          const isFav = item.id === 'favorites' && favoritesCount > 0;

          return (
            <button
              key={item.id}
              id={`nav-tab-${item.id}`}
              type="button"
              onClick={() => handleTabClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className="relative flex flex-1 flex-col items-center justify-center gap-1 px-2 py-2 transition active:scale-95"
              style={{
                color: isActive ? 'var(--hx-amber)' : 'var(--hx-text-3)',
              }}
            >
              <div className="relative">
                <span
                  className="block transition-transform"
                  style={{ transform: isActive ? 'scale(1.1) translateY(-1px)' : 'scale(1)' }}
                >
                  <Icon className="w-5 h-5" />
                </span>
                {isFav && item.id === 'favorites' && (
                  <span
                    className="absolute -top-1 -right-2 flex h-3.5 min-w-[14px] items-center justify-center rounded-full px-1 text-[9px] font-bold"
                    style={{
                      background: 'var(--hx-rose)',
                      color: '#0A0909',
                    }}
                  >
                    {favoritesCount}
                  </span>
                )}
              </div>
              <span
                className="text-[10px] tracking-tight leading-none font-semibold"
                style={{ fontWeight: isActive ? 600 : 500 }}
              >
                {item.label}
              </span>
              {isActive && (
                <span
                  className="absolute -bottom-0.5 h-[2px] w-5 rounded-full"
                  style={{ background: 'var(--hx-amber)' }}
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
