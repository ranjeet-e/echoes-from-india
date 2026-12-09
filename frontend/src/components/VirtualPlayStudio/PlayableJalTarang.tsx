import React, { useState, useEffect } from 'react';
import { Droplets, RotateCcw } from 'lucide-react';
import { Instrument } from '../../types';
import { soundEngine } from '../../services/soundEngine';

interface PlayableJalTarangProps {
  instrument: Instrument;
}

export const PlayableJalTarang: React.FC<PlayableJalTarangProps> = ({ instrument }) => {
  const initialNotes = instrument.playInterface.notes || [];
  const defaultWaterLevels = instrument.playInterface.waterLevels || [85, 72, 60, 52, 40, 28, 16, 5];

  const [waterLevels, setWaterLevels] = useState<number[]>(defaultWaterLevels);
  const [activeBowls, setActiveBowls] = useState<{ [index: number]: boolean }>({});

  const handleStrike = (index: number) => {
    const note = initialNotes[index];
    if (!note) return;

    soundEngine.init();
    soundEngine.unlockMobileAudio();

    const waterFactor = 1 - (waterLevels[index] / 100) * 0.18;
    const dynamicFreq = note.frequency * waterFactor;

    soundEngine.playNote(dynamicFreq, instrument, 2.2, 0.95);

    setActiveBowls((prev) => ({ ...prev, [index]: true }));
    setTimeout(() => {
      setActiveBowls((prev) => ({ ...prev, [index]: false }));
    }, 320);
  };

  const handleWaterChange = (index: number, newLevel: number) => {
    setWaterLevels((prev) => {
      const copy = [...prev];
      copy[index] = newLevel;
      return copy;
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const idx = parseInt(e.key, 10) - 1;
      if (idx >= 0 && idx < initialNotes.length) {
        handleStrike(idx);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [waterLevels, initialNotes, instrument]);

  return (
    <div className="max-w-5xl mx-auto w-full space-y-5">
      <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[16px] p-5 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#efe9de]/[0.08]">
          <div className="flex items-center gap-3">
            <Droplets className="w-4 h-4 text-[#d4a359] stroke-[1.5]" />
            <div>
              <h3 className="font-serif text-[22px] text-[#efe9de]">
                Jal Tarang porcelain bowls
              </h3>
              <p className="text-[12px] text-[#8a847a]">
                Adjust water levels to tune pitch, or press keys 1 through 8 to strike.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setWaterLevels(defaultWaterLevels)}
            className="h-8 px-3 rounded-[8px] bg-[#161513] border border-[#efe9de]/[0.08] hover:bg-[#262421] text-[#aaa398] hover:text-[#efe9de] text-[12px] font-medium flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>Reset water</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
          {initialNotes.map((note, idx) => {
            const isActive = activeBowls[idx];
            const water = waterLevels[idx] ?? 50;

            return (
              <div key={idx} className="flex flex-col items-center gap-3 bg-[#161513] border border-[#efe9de]/[0.06] rounded-[12px] p-3">
                <span className="text-[11px] font-mono text-[#8a847a]">
                  Key {note.keyboardKey}
                </span>

                <button
                  type="button"
                  onClick={() => handleStrike(idx)}
                  className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 overflow-hidden flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'border-[#d4a359] bg-[#efe9de]'
                      : 'border-[#efe9de]/30 bg-[#e6dfd3] hover:border-[#efe9de]/70'
                  }`}
                >
                  <div
                    className="absolute inset-x-0 bottom-0 bg-[#5aa9c4]/40 border-t border-[#7bc4dc]/70 transition-[height] duration-150"
                    style={{ height: `${water}%` }}
                  />
                  <div className="relative z-10 text-center">
                    <span className="text-[13px] font-medium text-[#12110f] block">
                      {note.sargam}
                    </span>
                    <span className="text-[10px] font-mono text-[#4b453c] block">
                      {note.western}
                    </span>
                  </div>
                </button>

                <div className="w-full space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#8a847a] tabular-nums">
                    <span>Level</span>
                    <span className="text-[#efe9de]">{water}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={water}
                    onChange={(e) => handleWaterChange(idx, parseInt(e.target.value, 10))}
                    aria-label={`Water level for ${note.sargam}`}
                    className="w-full h-1 bg-[#262421] rounded-full appearance-none cursor-pointer accent-[#d4a359]"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
