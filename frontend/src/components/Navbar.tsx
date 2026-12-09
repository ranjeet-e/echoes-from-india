import React from 'react';
import {
  ScanLine,
  Music2,
  Gamepad2,
  BookOpen,
  Library,
  Monitor,
  Volume2,
  VolumeX,
  Radio,
} from 'lucide-react';
import { soundEngine } from '../services/soundEngine';

export type ActiveTab = 'scanner' | 'studio' | 'knowledge' | 'game' | 'archive' | 'kiosk';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  isDroneActive: boolean;
  onToggleDrone: () => void;
  masterVolume: number;
  onVolumeChange: (vol: number) => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'scanner', label: 'Discover', icon: ScanLine },
  { id: 'studio', label: 'Studio', icon: Music2 },
  { id: 'game', label: 'Games', icon: Gamepad2 },
  { id: 'archive', label: 'Museum', icon: Library },
  { id: 'knowledge', label: 'Dossier', icon: BookOpen },
  { id: 'kiosk', label: 'Exhibit', icon: Monitor },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  isDroneActive,
  onToggleDrone,
  masterVolume,
  onVolumeChange,
}) => {
  const handleTabChange = (id: ActiveTab) => {
    setActiveTab(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#161513]/90 backdrop-blur-md border-b border-[#efe9de]/[0.08]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleTabChange('scanner')}
          className="flex items-center gap-2.5 text-left shrink-0 cursor-pointer group"
        >
          <span className="w-2 h-2 rounded-full bg-[#d4a359]" aria-hidden="true" />
          <span className="font-serif text-[20px] leading-none text-[#efe9de] tracking-[-0.01em] group-hover:text-white transition-colors duration-150">
            Echoes of India
          </span>
        </button>

        {/* Primary Navigation Links (Desktop) */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                className={`flex items-center gap-2 h-9 px-3.5 rounded-lg text-[13px] font-medium transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-[#262421] text-[#efe9de] shadow-[inset_0_1px_0_rgba(239,233,222,0.1)]'
                    : 'text-[#8a847a] hover:text-[#efe9de] hover:bg-[#1c1a18]'
                }`}
              >
                <Icon className="w-4 h-4 stroke-[1.5]" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Audio & Drone Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleDrone}
            title={isDroneActive ? 'Stop Tanpura drone' : 'Start Tanpura drone'}
            className={`flex items-center gap-2 h-8 px-3 rounded-lg text-[12px] font-medium border transition-colors duration-150 cursor-pointer ${
              isDroneActive
                ? 'bg-[#d4a359] text-[#12110f] border-[#d4a359]'
                : 'bg-[#1c1a18] text-[#aaa398] border-[#efe9de]/[0.08] hover:text-[#efe9de] hover:border-[#efe9de]/20'
            }`}
          >
            <Radio className="w-3.5 h-3.5 stroke-[1.5]" />
            <span className="hidden sm:inline">Tanpura</span>
          </button>

          <div className="flex items-center gap-2 h-8 px-2.5 rounded-lg bg-[#1c1a18] border border-[#efe9de]/[0.08]">
            <button
              type="button"
              onClick={() => {
                const newVol = masterVolume > 0 ? 0 : 0.85;
                onVolumeChange(newVol);
                soundEngine.setMasterVolume(newVol);
              }}
              aria-label={masterVolume > 0 ? 'Mute audio' : 'Unmute audio'}
              className="text-[#aaa398] hover:text-[#efe9de] transition-colors duration-150 cursor-pointer"
            >
              {masterVolume > 0 ? (
                <Volume2 className="w-4 h-4 stroke-[1.5]" />
              ) : (
                <VolumeX className="w-4 h-4 stroke-[1.5] text-[#e5484d]" />
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={masterVolume}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                onVolumeChange(val);
                soundEngine.setMasterVolume(val);
              }}
              aria-label="Master volume"
              className="w-14 h-1 bg-[#262421] rounded-full appearance-none cursor-pointer accent-[#d4a359] hidden sm:block"
            />
          </div>
        </div>
      </div>

      {/* Mobile Scrollable Tab Strip */}
      <nav
        className="md:hidden flex items-center gap-1 px-4 pb-2.5 overflow-x-auto no-scrollbar"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTabChange(item.id)}
              className={`flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                isActive
                  ? 'bg-[#262421] text-[#efe9de] border border-[#efe9de]/10'
                  : 'text-[#8a847a] hover:text-[#efe9de]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
};
