import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  Volume2,
  ChevronLeft,
  ChevronRight,
  Music2,
  Landmark,
  Calendar,
} from 'lucide-react';
import { HISTORICAL_INSTRUMENTS } from '../../data/instrumentsData';
import { Instrument } from '../../types';
import { ActiveTab } from '../Navbar';
import { soundEngine } from '../../services/soundEngine';

interface MuseumKioskProps {
  onSelectInstrument: (inst: Instrument) => void;
  onNavigate: (tab: ActiveTab) => void;
}

export const MuseumKiosk: React.FC<MuseumKioskProps> = ({
  onSelectInstrument,
  onNavigate,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoCycling, setIsAutoCycling] = useState(false);
  const [isPlayingAudition, setIsPlayingAudition] = useState(false);

  const current = HISTORICAL_INSTRUMENTS[currentIndex];

  const nextInstrument = () => {
    setCurrentIndex((prev) => (prev + 1) % HISTORICAL_INSTRUMENTS.length);
  };

  const prevInstrument = () => {
    setCurrentIndex((prev) => (prev - 1 + HISTORICAL_INSTRUMENTS.length) % HISTORICAL_INSTRUMENTS.length);
  };

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isAutoCycling) {
      timer = setInterval(() => {
        nextInstrument();
      }, 7000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isAutoCycling]);

  const handleAudition = () => {
    soundEngine.init();
    soundEngine.unlockMobileAudio();
    setIsPlayingAudition(true);
    const notes = current.playInterface.notes;
    if (notes && notes.length > 0) {
      notes.forEach((n, idx) => {
        setTimeout(() => {
          soundEngine.playNote(n.frequency, current, 1.2, 0.95);
          if (idx === notes.length - 1) {
            setTimeout(() => setIsPlayingAudition(false), 1200);
          }
        }, idx * 260);
      });
    } else if (current.playInterface.bols) {
      current.playInterface.bols.forEach((b, idx) => {
        setTimeout(() => {
          soundEngine.playBol(b.name, b.pitch, b.decay, b.head);
          if (idx === current.playInterface.bols!.length - 1) {
            setTimeout(() => setIsPlayingAudition(false), 1200);
          }
        }, idx * 300);
      });
    } else {
      setIsPlayingAudition(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-[32px] leading-[1.15] text-[#efe9de]">
            Gallery exhibit kiosk
          </h2>
          <p className="text-[13px] text-[#aaa398]">
            Full-screen display mode for museum floors and listening stations
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAutoCycling(!isAutoCycling)}
          className={`h-9 px-4 rounded-[8px] text-[13px] font-medium border flex items-center gap-2 transition-colors duration-150 cursor-pointer ${
            isAutoCycling
              ? 'bg-[#d4a359] text-[#12110f] border-[#d4a359]'
              : 'bg-[#1c1a18] border-[#efe9de]/[0.08] text-[#efe9de] hover:bg-[#262421]'
          }`}
        >
          {isAutoCycling ? <Pause className="w-4 h-4 stroke-[1.5]" /> : <Play className="w-4 h-4 stroke-[1.5]" />}
          <span>{isAutoCycling ? 'Pause tour' : 'Auto tour'}</span>
        </button>
      </div>

      {/* Showcase Card */}
      <div className="relative rounded-[16px] bg-[#1c1a18] border border-[#efe9de]/[0.08] p-6 sm:p-10">
        <button
          type="button"
          onClick={prevInstrument}
          aria-label="Previous instrument"
          className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-[10px] bg-[#12110f]/90 hover:bg-[#262421] text-[#efe9de] border border-[#efe9de]/[0.08] flex items-center justify-center transition-colors duration-150 z-20 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5 stroke-[1.5]" />
        </button>

        <button
          type="button"
          onClick={nextInstrument}
          aria-label="Next instrument"
          className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-[10px] bg-[#12110f]/90 hover:bg-[#262421] text-[#efe9de] border border-[#efe9de]/[0.08] flex items-center justify-center transition-colors duration-150 z-20 cursor-pointer"
        >
          <ChevronRight className="w-5 h-5 stroke-[1.5]" />
        </button>

        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center px-6">
          <div className="lg:col-span-6 space-y-3">
            <div className="relative aspect-[4/3] rounded-[12px] overflow-hidden bg-[#12110f] border border-[#efe9de]/[0.08]">
              <img
                src={current.image}
                alt={current.name}
                className="w-full h-full object-cover"
              />
              <span className="absolute top-3 left-3 text-[11px] font-medium capitalize px-2.5 py-0.5 rounded-[6px] bg-[#12110f]/85 text-[#efe9de] border border-[#efe9de]/10">
                {current.status}
              </span>
            </div>

            {current.carvingImage && (
              <div className="bg-[#161513] border border-[#efe9de]/[0.06] rounded-[10px] p-3 flex items-center gap-3">
                <img
                  src={current.carvingImage}
                  alt="Historical relief"
                  className="w-12 h-12 rounded-[6px] object-cover border border-[#efe9de]/[0.08]"
                />
                <div className="text-[12px]">
                  <span className="font-medium text-[#efe9de] block">Temple relief evidence</span>
                  <span className="text-[#8a847a]">Archaeological parallel for this form</span>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[12px] font-mono text-[#8a847a] tabular-nums">
                <span>
                  Exhibit {currentIndex + 1} of {HISTORICAL_INSTRUMENTS.length}
                </span>
                <span>·</span>
                <span>{current.century}</span>
              </div>

              <h3 className="font-serif text-[36px] sm:text-[44px] leading-[1.08] text-[#efe9de]">
                {current.name}
              </h3>
              <p className="text-[15px] text-[#aaa398]">{current.sanskritName}</p>
            </div>

            <p className="text-[14px] text-[#aaa398] leading-[1.6]">
              {current.shortDescription}
            </p>

            <div className="flex flex-wrap gap-2 text-[12px] text-[#aaa398]">
              <span className="bg-[#161513] px-3 py-1.5 rounded-[8px] border border-[#efe9de]/[0.06] flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5 text-[#d4a359] stroke-[1.5]" />
                <span>
                  {current.museums?.length ? current.museums.join(' · ') : current.region}
                </span>
              </span>
              <span className="bg-[#161513] px-3 py-1.5 rounded-[8px] border border-[#efe9de]/[0.06] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>{current.era}</span>
              </span>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleAudition}
                disabled={isPlayingAudition}
                className="h-11 px-5 rounded-[10px] bg-[#d4a359] text-[#12110f] text-[14px] font-medium flex items-center gap-2 hover:brightness-105 transition-all duration-150 cursor-pointer"
              >
                <Volume2 className="w-4 h-4 stroke-[1.5]" />
                <span>{isPlayingAudition ? 'Playing scale' : 'Hear sound'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectInstrument(current);
                  onNavigate('studio');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="h-11 px-5 rounded-[10px] bg-[#efe9de] text-[#12110f] text-[14px] font-medium flex items-center gap-2 hover:bg-white transition-colors duration-150 cursor-pointer"
              >
                <Music2 className="w-4 h-4 stroke-[1.5]" />
                <span>Open in Studio</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
