import React, { useState } from 'react';
import { Search, BookOpen, Music2, Volume2, Landmark } from 'lucide-react';
import {
  HISTORICAL_INSTRUMENTS,
  INSTRUMENT_CATEGORIES,
  HISTORICAL_ERAS,
} from '../../data/instrumentsData';
import { Instrument } from '../../types';
import { ActiveTab } from '../Navbar';
import { soundEngine } from '../../services/soundEngine';

interface CulturalArchiveProps {
  onSelectInstrument: (inst: Instrument) => void;
  onNavigate: (tab: ActiveTab) => void;
}

export const CulturalArchive: React.FC<CulturalArchiveProps> = ({
  onSelectInstrument,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedEra, setSelectedEra] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');

  const filteredInstruments = HISTORICAL_INSTRUMENTS.filter((inst) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      inst.name.toLowerCase().includes(q) ||
      inst.sanskritName.toLowerCase().includes(q) ||
      (inst.museums && inst.museums.some((m) => m.toLowerCase().includes(q))) ||
      inst.region.toLowerCase().includes(q) ||
      inst.shortDescription.toLowerCase().includes(q);

    const matchesCategory = selectedCategory === 'all' || inst.family === selectedCategory;
    const matchesEra = selectedEra === 'all' || inst.period === selectedEra;
    const matchesStatus = selectedStatus === 'all' || inst.status === selectedStatus;

    return matchesSearch && matchesCategory && matchesEra && matchesStatus;
  });

  const handleAudition = (inst: Instrument) => {
    soundEngine.init();
    soundEngine.unlockMobileAudio();
    const notes = inst.playInterface.notes;
    if (notes && notes.length > 0) {
      notes.slice(0, 4).forEach((n, idx) => {
        setTimeout(() => {
          soundEngine.playNote(n.frequency, inst, 1.0, 0.9);
        }, idx * 220);
      });
    } else if (inst.playInterface.bols) {
      inst.playInterface.bols.slice(0, 3).forEach((b, idx) => {
        setTimeout(() => {
          soundEngine.playBol(b.name, b.pitch, b.decay, b.head);
        }, idx * 250);
      });
    }
  };

  return (
    <div className="space-y-8">
      {/* Archive Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="font-serif text-[32px] sm:text-[36px] leading-[1.12] text-[#efe9de]">
            Museum collection
          </h2>
          <p className="text-[14px] text-[#aaa398] max-w-2xl">
            Browse instruments across the four Natya Shastra families — Tata, Sushira, Avanaddha, and Ghana.
          </p>
        </div>

        <div className="text-[13px] font-mono text-[#8a847a] tabular-nums">
          {filteredInstruments.length} of {HISTORICAL_INSTRUMENTS.length} exhibits
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-4 relative">
          <Search className="w-4 h-4 text-[#8a847a] absolute left-3.5 top-1/2 -translate-y-1/2 stroke-[1.5]" />
          <input
            type="text"
            placeholder="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 bg-[#1c1a18] text-[#efe9de] placeholder-[#8a847a] pl-10 pr-4 rounded-[10px] text-[13px] border border-[#efe9de]/[0.08] focus:border-[#d4a359] outline-none"
          />
        </div>

        <div className="sm:col-span-3">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full h-10 bg-[#1c1a18] text-[#efe9de] px-3 rounded-[10px] text-[13px] border border-[#efe9de]/[0.08] focus:border-[#d4a359] outline-none cursor-pointer"
          >
            {INSTRUMENT_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id} className="bg-[#12110f]">
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            value={selectedEra}
            onChange={(e) => setSelectedEra(e.target.value)}
            className="w-full h-10 bg-[#1c1a18] text-[#efe9de] px-3 rounded-[10px] text-[13px] border border-[#efe9de]/[0.08] focus:border-[#d4a359] outline-none cursor-pointer"
          >
            {HISTORICAL_ERAS.map((era) => (
              <option key={era.id} value={era.id} className="bg-[#12110f]">
                {era.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full h-10 bg-[#1c1a18] text-[#efe9de] px-3 rounded-[10px] text-[13px] border border-[#efe9de]/[0.08] focus:border-[#d4a359] outline-none cursor-pointer"
          >
            <option value="all" className="bg-[#12110f]">All status</option>
            <option value="extinct" className="bg-[#12110f]">Extinct</option>
            <option value="rare" className="bg-[#12110f]">Rare</option>
            <option value="living" className="bg-[#12110f]">Living</option>
          </select>
        </div>
      </div>

      {/* Exhibit Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredInstruments.map((inst) => (
          <div
            key={inst.id}
            className="group bg-[#1c1a18] border border-[#efe9de]/[0.08] hover:border-[#efe9de]/20 rounded-[14px] overflow-hidden flex flex-col justify-between transition-colors duration-150"
          >
            <div>
              <div className="relative aspect-[16/10] overflow-hidden bg-[#12110f]">
                <img
                  src={inst.image}
                  alt={inst.name}
                  className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity duration-150"
                />
                <span className="absolute top-3 left-3 text-[11px] font-medium capitalize px-2.5 py-0.5 rounded-[6px] bg-[#12110f]/85 text-[#efe9de] border border-[#efe9de]/10">
                  {inst.status}
                </span>
                <button
                  type="button"
                  onClick={() => handleAudition(inst)}
                  aria-label={`Hear ${inst.name}`}
                  className="absolute bottom-3 right-3 w-9 h-9 rounded-full bg-[#efe9de] text-[#12110f] flex items-center justify-center hover:bg-white transition-colors duration-150 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4 stroke-[1.5]" />
                </button>
              </div>

              <div className="p-5 space-y-2.5">
                <div className="flex items-center justify-between text-[12px] text-[#8a847a]">
                  <span>{inst.categoryLabel.split('(')[0].trim()}</span>
                  <span className="font-mono tabular-nums">{inst.century}</span>
                </div>

                <div>
                  <h3 className="font-serif text-[24px] leading-[1.15] text-[#efe9de]">
                    {inst.name}
                  </h3>
                  <p className="text-[12px] text-[#8a847a] mt-0.5">{inst.sanskritName}</p>
                </div>

                <p className="text-[13px] text-[#aaa398] line-clamp-2 leading-[1.5]">
                  {inst.shortDescription}
                </p>

                <div className="pt-2 border-t border-[#efe9de]/[0.06] flex items-center gap-1.5 text-[12px] text-[#8a847a]">
                  <Landmark className="w-3.5 h-3.5 text-[#d4a359] shrink-0 stroke-[1.5]" />
                  <span className="truncate">
                    {inst.museums?.length ? inst.museums[0] : inst.region}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 pt-0 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onSelectInstrument(inst);
                  onNavigate('knowledge');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="h-9 rounded-[8px] bg-[#161513] border border-[#efe9de]/[0.08] hover:bg-[#262421] text-[#efe9de] text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>Dossier</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectInstrument(inst);
                  onNavigate('studio');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="h-9 rounded-[8px] bg-[#efe9de] hover:bg-white text-[#12110f] text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer"
              >
                <Music2 className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>Play</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
