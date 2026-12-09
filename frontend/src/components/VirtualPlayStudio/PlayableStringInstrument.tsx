import React, { useState, useEffect, useRef } from 'react';
import { Sliders } from 'lucide-react';
import { Instrument, NoteDefinition } from '../../types';
import { soundEngine } from '../../services/soundEngine';

interface PlayableStringInstrumentProps {
  instrument: Instrument;
}

export const PlayableStringInstrument: React.FC<PlayableStringInstrumentProps> = ({ instrument }) => {
  const [activeStrings, setActiveStrings] = useState<{ [key: string]: boolean }>({});
  const [meendBend, setMeendBend] = useState<number>(0);
  const lastPluckedTimeRef = useRef<{ [key: string]: number }>({});

  const fixedFourStrings: NoteDefinition[] = [
    { sargam: 'Kharaj (Mandra Sa)', western: 'C3', frequency: 130.81, keyboardKey: '1' },
    { sargam: 'Pancham (Pa)', western: 'G3', frequency: 196.0, keyboardKey: '2' },
    { sargam: 'Madhya Sa (Sa)', western: 'C4', frequency: 261.63, keyboardKey: '3' },
    { sargam: "Taar Sa / Chikari (Sa')", western: 'C5', frequency: 523.25, keyboardKey: '4' },
  ];

  const stringSpecs = [
    { thickness: 'h-[4px]', color: 'bg-[#a67c52]', wire: 'Wound bronze' },
    { thickness: 'h-[3px]', color: 'bg-[#d4a359]', wire: 'Brass core' },
    { thickness: 'h-[2px]', color: 'bg-[#d6d1c7]', wire: 'Polished steel' },
    { thickness: 'h-[1.5px]', color: 'bg-[#efe9de]', wire: 'Resonant silver' },
  ];

  const handlePluck = (note: NoteDefinition) => {
    const now = Date.now();
    const lastTime = lastPluckedTimeRef.current[note.western] || 0;
    if (now - lastTime < 70) return;
    lastPluckedTimeRef.current[note.western] = now;

    soundEngine.init();
    soundEngine.unlockMobileAudio();

    const bentFreq = note.frequency * Math.pow(2, meendBend / 12);
    soundEngine.playNote(bentFreq, instrument, 3.2, 1.0);

    setActiveStrings((prev) => ({ ...prev, [note.western]: true }));
    setTimeout(() => {
      setActiveStrings((prev) => ({ ...prev, [note.western]: false }));
    }, 360);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;

    const element = document.elementFromPoint(touch.clientX, touch.clientY);
    if (!element) return;

    const stringElement = element.closest('[data-string-note]') as HTMLElement;
    if (stringElement) {
      const noteWestern = stringElement.getAttribute('data-string-note');
      if (noteWestern) {
        const matched = fixedFourStrings.find((n) => n.western === noteWestern);
        if (matched) {
          handlePluck(matched);
        }
      }
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const num = parseInt(e.key, 10);
      if (!isNaN(num) && num >= 1 && num <= 4) {
        handlePluck(fixedFourStrings[num - 1]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [meendBend, instrument]);

  return (
    <div className="max-w-2xl w-full mx-auto">
      <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[16px] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#efe9de]/[0.08]">
          <div>
            <h3 className="font-serif text-[24px] leading-tight text-[#efe9de]">
              {instrument.name} strings
            </h3>
            <p className="text-[13px] text-[#aaa398] mt-0.5">
              Hover, tap, or press keys 1 through 4 to pluck each string.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-[#161513] px-3 py-2 rounded-[10px] border border-[#efe9de]/[0.06] shrink-0">
            <Sliders className="w-3.5 h-3.5 text-[#8a847a] stroke-[1.5]" />
            <span className="text-[12px] text-[#aaa398]">Meend</span>
            <input
              type="range"
              min="0"
              max="3"
              step="0.1"
              value={meendBend}
              onChange={(e) => setMeendBend(parseFloat(e.target.value))}
              aria-label="Meend pitch bend"
              className="w-20 h-1 bg-[#262421] rounded-full appearance-none cursor-pointer accent-[#d4a359]"
            />
            <span className="text-[12px] font-mono text-[#efe9de] tabular-nums w-12 text-right">
              +{meendBend.toFixed(1)}
            </span>
          </div>
        </div>

        <div
          onTouchMove={handleTouchMove}
          className="space-y-3 bg-[#12110f] border border-[#efe9de]/[0.08] rounded-[12px] p-3 sm:p-4"
        >
          {fixedFourStrings.map((note, index) => {
            const isVibrating = activeStrings[note.western];
            const spec = stringSpecs[index];

            return (
              <div
                key={note.western}
                data-string-note={note.western}
                onMouseEnter={() => handlePluck(note)}
                onClick={() => handlePluck(note)}
                className={`flex items-center gap-4 py-4 px-4 rounded-[10px] border transition-colors duration-150 cursor-pointer select-none ${
                  isVibrating
                    ? 'bg-[#262421] border-[#d4a359]/60'
                    : 'bg-[#161513] hover:bg-[#1f1d1a] border-[#efe9de]/[0.06]'
                }`}
              >
                <div className="w-28 shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[14px] font-medium text-[#efe9de]">
                      {note.western}
                    </span>
                    <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#12110f] text-[#8a847a] border border-[#efe9de]/[0.08]">
                      {index + 1}
                    </span>
                  </div>
                  <span className="text-[12px] text-[#8a847a] block truncate mt-0.5">
                    {note.sargam}
                  </span>
                </div>

                <div className="flex-1 relative h-6 flex items-center">
                  <div
                    className={`w-full rounded-full transition-transform duration-100 ${spec.color} ${spec.thickness} ${
                      isVibrating ? 'scale-y-150' : ''
                    }`}
                  />
                </div>

                <span className="hidden sm:inline text-[11px] font-mono text-[#8a847a] shrink-0">
                  {spec.wire}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
