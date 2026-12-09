import React, { useState } from 'react';
import {
  BookOpen,
  Landmark,
  Calendar,
  Scroll,
  Cpu,
  Music2,
  Volume2,
  Layers,
  Gamepad2,
} from 'lucide-react';
import { HISTORICAL_INSTRUMENTS } from '../../data/instrumentsData';
import { ANCIENT_TREATISES } from '../../data/treatisesData';
import { Instrument } from '../../types';
import { ActiveTab } from '../Navbar';
import { soundEngine } from '../../services/soundEngine';

interface HistoricalPanelProps {
  currentInstrument: Instrument;
  onSelectInstrument: (inst: Instrument) => void;
  onNavigate: (tab: ActiveTab) => void;
}

export const HistoricalPanel: React.FC<HistoricalPanelProps> = ({
  currentInstrument,
  onSelectInstrument,
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'materials' | 'treatises' | 'acoustics'>('overview');
  const [isPlayingAudition, setIsPlayingAudition] = useState(false);

  const handleAuditionSample = () => {
    soundEngine.init();
    soundEngine.unlockMobileAudio();
    setIsPlayingAudition(true);
    const notes = currentInstrument.playInterface.notes;
    if (notes && notes.length > 0) {
      notes.forEach((note, idx) => {
        setTimeout(() => {
          soundEngine.playNote(note.frequency, currentInstrument, 1.2, 0.85);
          if (idx === notes.length - 1) {
            setTimeout(() => setIsPlayingAudition(false), 1200);
          }
        }, idx * 280);
      });
    } else if (currentInstrument.playInterface.bols) {
      currentInstrument.playInterface.bols.forEach((bol, idx) => {
        setTimeout(() => {
          soundEngine.playBol(bol.name, bol.pitch, bol.decay, bol.head);
          if (idx === currentInstrument.playInterface.bols!.length - 1) {
            setTimeout(() => setIsPlayingAudition(false), 1200);
          }
        }, idx * 350);
      });
    } else {
      setIsPlayingAudition(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Instrument Switcher Strip */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {HISTORICAL_INSTRUMENTS.map((inst) => {
          const isSelected = inst.id === currentInstrument.id;
          return (
            <button
              key={inst.id}
              type="button"
              onClick={() => onSelectInstrument(inst)}
              className={`h-9 px-3.5 rounded-[8px] text-[13px] font-medium whitespace-nowrap border transition-colors duration-150 cursor-pointer shrink-0 ${
                isSelected
                  ? 'bg-[#efe9de] text-[#12110f] border-[#efe9de]'
                  : 'bg-[#1c1a18] text-[#aaa398] border-[#efe9de]/[0.08] hover:text-[#efe9de] hover:bg-[#262421]'
              }`}
            >
              {inst.name}
            </button>
          );
        })}
      </div>

      {/* Main Dossier Header */}
      <div className="rounded-[16px] bg-[#1c1a18] border border-[#efe9de]/[0.08] p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#aaa398]">
              <span className="px-2.5 py-1 rounded-[6px] bg-[#161513] border border-[#efe9de]/[0.08] text-[#efe9de]">
                {currentInstrument.categoryLabel.split('(')[0].trim()}
              </span>
              <span className="px-2.5 py-1 rounded-[6px] bg-[#161513] border border-[#efe9de]/[0.08] capitalize">
                {currentInstrument.status}
              </span>
              <span className="flex items-center gap-1.5 text-[#8a847a]">
                <Calendar className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>{currentInstrument.century}</span>
              </span>
            </div>

            <div className="space-y-1">
              <h1 className="font-serif text-[36px] sm:text-[48px] leading-[1.08] text-[#efe9de]">
                {currentInstrument.name}
              </h1>
              <p className="text-[15px] text-[#aaa398]">
                {currentInstrument.sanskritName}
              </p>
            </div>

            <p className="text-[15px] text-[#efe9de]/90 max-w-2xl leading-[1.6]">
              {currentInstrument.shortDescription}
            </p>

            <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#8a847a]">
              <span className="flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5 text-[#d4a359] stroke-[1.5]" />
                <span>
                  {currentInstrument.museums?.length
                    ? currentInstrument.museums[0]
                    : currentInstrument.region}
                </span>
              </span>
              <span>·</span>
              <span>{currentInstrument.regionalNames.join(', ')}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleAuditionSample}
                disabled={isPlayingAudition}
                className="h-10 px-4 rounded-[10px] bg-[#d4a359] text-[#12110f] text-[13px] font-medium flex items-center gap-2 hover:brightness-105 transition-all duration-150 cursor-pointer"
              >
                <Volume2 className="w-4 h-4 stroke-[1.5]" />
                <span>{isPlayingAudition ? 'Playing scale' : 'Hear sound'}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('studio')}
                className="h-10 px-4 rounded-[10px] bg-[#efe9de] text-[#12110f] text-[13px] font-medium flex items-center gap-2 hover:bg-white transition-colors duration-150 cursor-pointer"
              >
                <Music2 className="w-4 h-4 stroke-[1.5]" />
                <span>Play in Studio</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('game')}
                className="h-10 px-4 rounded-[10px] bg-[#262421] border border-[#efe9de]/[0.08] text-[#efe9de] text-[13px] font-medium flex items-center gap-2 hover:bg-[#2f2c28] transition-colors duration-150 cursor-pointer"
              >
                <Gamepad2 className="w-4 h-4 stroke-[1.5]" />
                <span>Rhythm Game</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="aspect-[4/5] rounded-[12px] overflow-hidden bg-[#12110f] border border-[#efe9de]/[0.08] relative">
              <img
                src={currentInstrument.image}
                alt={currentInstrument.name}
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-2 left-2 bg-[#12110f]/85 text-[#efe9de] text-[11px] px-2 py-0.5 rounded-[4px]">
                Artifact
              </span>
            </div>

            <div className="aspect-[4/5] rounded-[12px] overflow-hidden bg-[#12110f] border border-[#efe9de]/[0.08] relative">
              <img
                src={currentInstrument.carvingImage || currentInstrument.image}
                alt={`${currentInstrument.name} relief`}
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-2 left-2 bg-[#12110f]/85 text-[#efe9de] text-[11px] px-2 py-0.5 rounded-[4px]">
                Relief
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-[#efe9de]/[0.08] pb-3 overflow-x-auto no-scrollbar">
        {[
          { id: 'overview', label: 'Context', icon: BookOpen },
          { id: 'materials', label: 'Materials', icon: Layers },
          { id: 'treatises', label: 'Treatises', icon: Scroll },
          { id: 'acoustics', label: 'Acoustics', icon: Cpu },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`h-9 px-3.5 rounded-[8px] text-[13px] font-medium flex items-center gap-2 whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                isActive
                  ? 'bg-[#262421] text-[#efe9de]'
                  : 'text-[#8a847a] hover:text-[#efe9de]'
              }`}
            >
              <Icon className="w-4 h-4 stroke-[1.5]" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[14px] p-6 space-y-3">
            <h3 className="text-[16px] font-medium text-[#efe9de]">
              Historical background
            </h3>
            <p className="text-[14px] text-[#aaa398] leading-[1.6]">
              {currentInstrument.historicalContext}
            </p>
          </div>

          <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[14px] p-6 space-y-4">
            <div className="space-y-2">
              <h3 className="text-[16px] font-medium text-[#efe9de]">
                Cultural significance
              </h3>
              <p className="text-[14px] text-[#aaa398] leading-[1.6]">
                {currentInstrument.culturalSignificance}
              </p>
            </div>
            <div className="bg-[#161513] p-4 rounded-[10px] border border-[#efe9de]/[0.06] space-y-1">
              <span className="text-[12px] font-medium text-[#efe9de] block">
                Playing technique
              </span>
              <p className="text-[13px] text-[#aaa398] leading-[1.6]">
                {currentInstrument.playingTechnique}
              </p>
            </div>
          </div>

          <div className="md:col-span-2 bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[14px] p-6 space-y-4">
            <h3 className="text-[16px] font-medium text-[#efe9de]">
              Museum collections
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {currentInstrument.museums?.length ? (
                currentInstrument.museums.map((museum, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 bg-[#161513] border border-[#efe9de]/[0.06] rounded-[10px] p-3.5"
                  >
                    <Landmark className="w-4 h-4 text-[#d4a359] shrink-0 mt-0.5 stroke-[1.5]" />
                    <span className="text-[13px] text-[#efe9de] leading-snug">{museum}</span>
                  </div>
                ))
              ) : (
                <div className="text-[13px] text-[#8a847a]">
                  Archived in National Heritage Collections
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'materials' && (
        <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[14px] p-6 space-y-5">
          <div className="space-y-1">
            <h3 className="text-[16px] font-medium text-[#efe9de]">
              Materials and anatomy
            </h3>
            <p className="text-[13px] text-[#8a847a]">
              Physical construction shapes resonance, harmonic impedance, and decay.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentInstrument.constructionMaterials.map((mat, idx) => (
              <div
                key={idx}
                className="bg-[#161513] border border-[#efe9de]/[0.06] rounded-[12px] p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[14px] text-[#efe9de]">{mat.name}</span>
                  <span className="text-[11px] font-mono text-[#8a847a] tabular-nums">
                    0{idx + 1}
                  </span>
                </div>
                <p className="text-[13px] text-[#aaa398] leading-[1.5]">{mat.description}</p>
                {mat.acousticRole && (
                  <p className="text-[12px] text-[#8a847a] pt-1 border-t border-[#efe9de]/[0.06]">
                    <span className="text-[#efe9de]">Acoustic role:</span> {mat.acousticRole}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'treatises' && (
        <div className="space-y-6">
          <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[14px] p-6 space-y-4">
            <h3 className="text-[16px] font-medium text-[#efe9de]">
              Treatise citations for {currentInstrument.name}
            </h3>

            <div className="space-y-3">
              {currentInstrument.treatiseCitations.map((cite, idx) => (
                <div
                  key={idx}
                  className="bg-[#161513] border border-[#efe9de]/[0.06] rounded-[12px] p-5 space-y-3"
                >
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-medium text-[#efe9de]">{cite.treatise}</span>
                    {cite.chapter && (
                      <span className="text-[#8a847a] font-mono text-[12px]">{cite.chapter}</span>
                    )}
                  </div>
                  <p className="font-serif text-[18px] text-[#efe9de] leading-relaxed">
                    "{cite.quote}"
                  </p>
                  <p className="text-[13px] text-[#aaa398] leading-[1.6]">
                    {cite.translation}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[14px] p-6 space-y-4">
            <h4 className="text-[14px] font-medium text-[#efe9de]">
              Referenced musicological treatises
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {ANCIENT_TREATISES.map((t) => (
                <div
                  key={t.id}
                  className="bg-[#161513] p-4 rounded-[10px] border border-[#efe9de]/[0.06] space-y-1.5"
                >
                  <span className="font-medium text-[13px] text-[#efe9de] block">{t.name}</span>
                  <span className="text-[12px] text-[#8a847a] block">
                    {t.author} · {t.century}
                  </span>
                  <p className="text-[12px] text-[#aaa398] line-clamp-2">{t.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'acoustics' && (
        <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[14px] p-6 space-y-6">
          <div className="space-y-1.5 pb-4 border-b border-[#efe9de]/[0.08]">
            <h3 className="text-[18px] font-medium text-[#efe9de]">
              Acoustic reconstruction parameters
            </h3>
            <p className="text-[13px] text-[#aaa398] max-w-3xl leading-[1.6]">
              When original recordings do not exist, timbre is synthesized from physical properties: cavity resonance, bridge dispersion, string tension, and natural decay.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-[#161513] p-4 rounded-[12px] border border-[#efe9de]/[0.06] space-y-1">
              <span className="text-[12px] text-[#8a847a] block">Body resonance</span>
              <span className="text-[24px] font-mono font-medium text-[#efe9de] tabular-nums block">
                {currentInstrument.acousticProfile.bodyResonanceFreq} Hz
              </span>
            </div>

            <div className="bg-[#161513] p-4 rounded-[12px] border border-[#efe9de]/[0.06] space-y-1">
              <span className="text-[12px] text-[#8a847a] block">Jivari dispersion</span>
              <span className="text-[24px] font-mono font-medium text-[#efe9de] tabular-nums block">
                {Math.round(currentInstrument.acousticProfile.jawariBuzz * 100)}%
              </span>
            </div>

            <div className="bg-[#161513] p-4 rounded-[12px] border border-[#efe9de]/[0.06] space-y-1">
              <span className="text-[12px] text-[#8a847a] block">Decay time</span>
              <span className="text-[24px] font-mono font-medium text-[#efe9de] tabular-nums block">
                {currentInstrument.acousticProfile.decayTime}s
              </span>
            </div>

            <div className="bg-[#161513] p-4 rounded-[12px] border border-[#efe9de]/[0.06] space-y-1">
              <span className="text-[12px] text-[#8a847a] block">Harmonic density</span>
              <span className="text-[24px] font-mono font-medium text-[#efe9de] tabular-nums block">
                {Math.round(currentInstrument.acousticProfile.harmonicRichness * 100)}%
              </span>
            </div>
          </div>

          <div className="bg-[#161513] border border-[#efe9de]/[0.06] rounded-[12px] p-4 space-y-1.5">
            <span className="text-[12px] font-medium text-[#efe9de] block">
              Synthesis notes
            </span>
            <p className="text-[13px] text-[#aaa398] leading-[1.6] font-mono">
              {currentInstrument.acousticProfile.soundReconstructionNotes}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
