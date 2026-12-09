import React from 'react';
import { ActiveTab } from './Navbar';
import { ArrowRight, Play, ScanLine } from 'lucide-react';
import { HISTORICAL_INSTRUMENTS } from '../data/instrumentsData';

interface HeroSectionProps {
  onNavigate: (tab: ActiveTab) => void;
  onSelectSample: (id: string) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onNavigate, onSelectSample }) => {
  const scrollToScanner = () => {
    const el = document.getElementById('main-suite-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      onNavigate('scanner');
    }
  };

  const curatedShelf = [
    {
      id: 'yazh',
      title: 'Sangam Yazh',
      subtitle: 'Extinct Tamil bow-harp',
      era: '3rd c. BCE',
      image: '/hero2.jpeg',
    },
    {
      id: 'rudra-veena',
      title: 'Rudra Veena',
      subtitle: 'Dual-gourd Dhrupad chordophone',
      era: '16th c. CE',
      image: '/hero1.jpeg',
    },
    ...HISTORICAL_INSTRUMENTS.filter(
      (i) => i.id !== 'yazh' && i.id !== 'rudra-veena'
    )
      .slice(0, 4)
      .map((i) => ({
        id: i.id,
        title: i.name,
        subtitle: i.categoryLabel.split('(')[0].trim(),
        era: i.century,
        image: i.image,
      })),
  ];

  return (
    <section className="w-full border-b border-[#efe9de]/[0.08] bg-[#161513]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-10 sm:pb-14 space-y-12">
        {/* Asymmetric Editorial Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p className="text-[12px] font-mono text-[#d4a359] tracking-[0.02em]">
              Digital sound archive for museum exhibits
            </p>

            <h1 className="font-serif text-[40px] sm:text-[56px] lg:text-[64px] leading-[1.04] tracking-[-0.02em] text-[#efe9de]">
              Hear what the museum keeps behind glass
            </h1>

            <p className="text-[16px] sm:text-[18px] leading-[1.6] text-[#aaa398] max-w-[36rem]">
              Identify a silent historical Indian instrument from any photograph or gallery carving, hear its nearest reconstructed timbre, and play it yourself.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={scrollToScanner}
                className="h-11 px-5 rounded-[10px] bg-[#efe9de] text-[#12110f] text-[14px] font-medium flex items-center gap-2 hover:bg-white active:scale-[0.98] transition-[background-color,transform] duration-150 cursor-pointer"
              >
                <ScanLine className="w-4 h-4 stroke-[1.5]" />
                <span>Identify an instrument</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('studio')}
                className="h-11 px-5 rounded-[10px] bg-[#1c1a18] text-[#efe9de] border border-[#efe9de]/10 text-[14px] font-medium flex items-center gap-2 hover:bg-[#262421] active:scale-[0.98] transition-[background-color,transform] duration-150 cursor-pointer"
              >
                <Play className="w-4 h-4 stroke-[1.5]" />
                <span>Open Play Studio</span>
              </button>
            </div>
          </div>

          {/* Right Gallery Frame */}
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] lg:aspect-[5/4] rounded-[16px] overflow-hidden bg-[#12110f] border border-[#efe9de]/[0.08]">
              <img
                src="/musician.png"
                alt="Classical Indian musician playing a stringed instrument"
                className="w-full h-full object-contain object-bottom pt-4 px-4"
                style={{
                  maskImage: 'linear-gradient(to bottom, #000 82%, transparent 100%)',
                  WebkitMaskImage: 'linear-gradient(to bottom, #000 82%, transparent 100%)',
                }}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/instruments/rudra-veena.jpg';
                }}
              />
            </div>
          </div>
        </div>

        {/* Netflix / Spotify Horizontal Gallery Shelf */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-sans font-medium text-[#efe9de]">
              From the collection
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('archive')}
              className="text-[13px] text-[#aaa398] hover:text-[#efe9de] flex items-center gap-1 transition-colors duration-150 cursor-pointer"
            >
              <span>View all exhibits</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />
            </button>
          </div>

          <div className="flex gap-4 overflow-x-auto no-scrollbar pb-1">
            {curatedShelf.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSample(item.id)}
                className="group shrink-0 w-[220px] sm:w-[240px] rounded-[12px] bg-[#1c1a18] border border-[#efe9de]/[0.08] hover:border-[#efe9de]/20 hover:bg-[#262421] p-2.5 text-left transition-colors duration-150 cursor-pointer"
              >
                <div className="aspect-[16/10] rounded-[8px] overflow-hidden bg-[#12110f] mb-3">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity duration-150"
                  />
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[14px] font-medium text-[#efe9de] truncate">
                    {item.title}
                  </span>
                  <span className="text-[11px] font-mono text-[#8a847a] shrink-0 tabular-nums">
                    {item.era}
                  </span>
                </div>
                <p className="text-[12px] text-[#8a847a] truncate mt-0.5">
                  {item.subtitle}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
