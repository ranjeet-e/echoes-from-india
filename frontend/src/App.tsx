import React, { useState } from 'react';
import { Volume2, Music2, Gamepad2, BookOpen } from 'lucide-react';
import { Navbar, ActiveTab } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { VisionScanner } from './components/VisionScanner/VisionScanner';
import { HistoricalPanel } from './components/KnowledgePanel/HistoricalPanel';
import { VirtualPlayStudio } from './components/VirtualPlayStudio/VirtualPlayStudio';
import { RhythmGame } from './components/RhythmGame/RhythmGame';
import { CulturalArchive } from './components/CulturalArchive/CulturalArchive';
import { MuseumKiosk } from './components/KioskMode/MuseumKiosk';
import { HISTORICAL_INSTRUMENTS } from './data/instrumentsData';
import { Instrument } from './types';
import { soundEngine } from './services/soundEngine';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('scanner');
  const [currentInstrument, setCurrentInstrument] = useState<Instrument>(HISTORICAL_INSTRUMENTS[0]);
  const [isDroneActive, setIsDroneActive] = useState<boolean>(false);
  const [masterVolume, setMasterVolume] = useState<number>(0.85);
  const [isAuditioning, setIsAuditioning] = useState<boolean>(false);

  const handleToggleDrone = () => {
    const status = soundEngine.toggleDrone(130.81);
    setIsDroneActive(status);
  };

  const handleSelectSampleFromHero = (sampleId: string) => {
    const found = HISTORICAL_INSTRUMENTS.find((i) => i.id === sampleId);
    if (found) {
      setCurrentInstrument(found);
      setActiveTab('knowledge');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleQuickAudition = () => {
    if (isAuditioning) return;
    soundEngine.init();
    soundEngine.unlockMobileAudio();
    setIsAuditioning(true);

    const notes = currentInstrument.playInterface.notes;
    if (notes && notes.length > 0) {
      notes.slice(0, 4).forEach((note, idx) => {
        setTimeout(() => {
          soundEngine.playNote(note.frequency, currentInstrument, 1.0, 0.9);
          if (idx === Math.min(3, notes.length - 1)) {
            setTimeout(() => setIsAuditioning(false), 900);
          }
        }, idx * 240);
      });
    } else if (currentInstrument.playInterface.bols && currentInstrument.playInterface.bols.length > 0) {
      currentInstrument.playInterface.bols.slice(0, 3).forEach((bol, idx) => {
        setTimeout(() => {
          soundEngine.playBol(bol.name, bol.pitch, bol.decay, bol.head);
          if (idx === Math.min(2, currentInstrument.playInterface.bols!.length - 1)) {
            setTimeout(() => setIsAuditioning(false), 900);
          }
        }, idx * 280);
      });
    } else {
      setIsAuditioning(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#161513] text-[#efe9de] flex flex-col font-sans pb-16">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isDroneActive={isDroneActive}
        onToggleDrone={handleToggleDrone}
        masterVolume={masterVolume}
        onVolumeChange={setMasterVolume}
      />

      {activeTab === 'scanner' && (
        <HeroSection
          onNavigate={setActiveTab}
          onSelectSample={handleSelectSampleFromHero}
        />
      )}

      <main
        id="main-suite-section"
        className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10"
      >
        {activeTab === 'scanner' && (
          <VisionScanner
            onInstrumentIdentified={setCurrentInstrument}
            onNavigate={setActiveTab}
            selectedInstrument={currentInstrument}
          />
        )}

        {activeTab === 'studio' && (
          <VirtualPlayStudio
            currentInstrument={currentInstrument}
            onSelectInstrument={setCurrentInstrument}
            onNavigate={setActiveTab}
            isDroneActive={isDroneActive}
            onToggleDrone={handleToggleDrone}
          />
        )}

        {activeTab === 'knowledge' && (
          <HistoricalPanel
            currentInstrument={currentInstrument}
            onSelectInstrument={setCurrentInstrument}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'game' && (
          <RhythmGame
            currentInstrument={currentInstrument}
            onSelectInstrument={setCurrentInstrument}
          />
        )}

        {activeTab === 'archive' && (
          <CulturalArchive
            onSelectInstrument={(inst) => {
              setCurrentInstrument(inst);
              setActiveTab('knowledge');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'kiosk' && (
          <MuseumKiosk
            onSelectInstrument={setCurrentInstrument}
            onNavigate={setActiveTab}
          />
        )}
      </main>

      <footer className="border-t border-[#efe9de]/[0.08] bg-[#12110f] py-8 px-4 sm:px-6 lg:px-8 text-[12px] text-[#8a847a]">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="font-serif text-[18px] text-[#efe9de] block">
              Echoes of India
            </span>
            <p className="text-[12px] text-[#8a847a]">
              Acoustic preservation archive grounded in Natya Shastra and Sangita Ratnakara.
            </p>
          </div>
          <div className="text-[12px] text-[#8a847a]">
            Curated by <span className="text-[#efe9de]">Ranjeet</span>
          </div>
        </div>
      </footer>

      {/* Spotify-inspired Now Active Instrument Bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 h-14 bg-[#12110f]/95 backdrop-blur-md border-t border-[#efe9de]/[0.08] px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1440px] mx-auto h-full flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setActiveTab('knowledge');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
          >
            <img
              src={currentInstrument.image}
              alt={currentInstrument.name}
              className="w-9 h-9 rounded-[6px] object-cover bg-[#1c1a18] border border-[#efe9de]/[0.08] shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[13px] font-medium text-[#efe9de] truncate group-hover:text-white">
                {currentInstrument.name}
              </div>
              <div className="text-[11px] text-[#8a847a] truncate">
                {currentInstrument.sanskritName} · {currentInstrument.century}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleQuickAudition}
              className="h-8 px-3 rounded-[8px] bg-[#efe9de] text-[#12110f] text-[12px] font-medium flex items-center gap-1.5 hover:bg-white transition-colors duration-150 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>{isAuditioning ? 'Playing' : 'Hear sound'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('studio');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hidden sm:flex h-8 px-3 rounded-[8px] bg-[#1c1a18] border border-[#efe9de]/[0.08] text-[#efe9de] text-[12px] font-medium items-center gap-1.5 hover:bg-[#262421] transition-colors duration-150 cursor-pointer"
            >
              <Music2 className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>Play</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('game');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hidden sm:flex h-8 px-3 rounded-[8px] bg-[#1c1a18] border border-[#efe9de]/[0.08] text-[#efe9de] text-[12px] font-medium items-center gap-1.5 hover:bg-[#262421] transition-colors duration-150 cursor-pointer"
            >
              <Gamepad2 className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>Games</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('knowledge');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hidden md:flex h-8 px-2.5 rounded-[8px] text-[#aaa398] hover:text-[#efe9de] text-[12px] items-center gap-1.5 transition-colors duration-150 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>Dossier</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
