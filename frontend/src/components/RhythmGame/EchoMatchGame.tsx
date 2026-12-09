import React, { useState, useEffect, useRef } from 'react';
import {
  RotateCcw,
  Trophy,
  Brain,
  Gamepad2,
} from 'lucide-react';
import { Instrument, BolDefinition } from '../../types';
import { HISTORICAL_INSTRUMENTS } from '../../data/instrumentsData';
import { soundEngine } from '../../services/soundEngine';

interface EchoMatchGameProps {
  currentInstrument: Instrument;
  onSelectInstrument: (inst: Instrument) => void;
  onSwitchMode?: (mode: 'tiles' | 'echo') => void;
}

type GamePhase = 'idle' | 'countdown' | 'playback' | 'input' | 'success_round' | 'gameover';

interface PlayZone {
  index: number;
  id: string;
  label: string;
  sublabel: string;
  key: string;
  frequency?: number;
  bol?: BolDefinition;
  waterLevel?: number;
}

export const EchoMatchGame: React.FC<EchoMatchGameProps> = ({
  currentInstrument,
  onSelectInstrument,
  onSwitchMode,
}) => {
  const [phase, setPhase] = useState<GamePhase>('idle');
  const [sequence, setSequence] = useState<number[]>([]);
  const [userStep, setUserStep] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(0);
  const [activeHighlightedZone, setActiveHighlightedZone] = useState<number | null>(null);
  const [lastTappedZone, setLastTappedZone] = useState<number | null>(null);
  const [wrongTappedZone, setWrongTappedZone] = useState<number | null>(null);
  const [playbackNoteIndex, setPlaybackNoteIndex] = useState<number | null>(null);

  const playbackTimeoutsRef = useRef<NodeJS.Timeout[]>([]);

  const getPlayZones = (): PlayZone[] => {
    const pType = currentInstrument.playInterface.type;

    if (pType === 'pakhawaj') {
      const bols = currentInstrument.playInterface.bols || [
        { name: 'Dha', westernEquivalent: 'Bass + Rim', key: 'Q', description: 'Open bass', pitch: 110, decay: 1.8, harmonicNoise: 0.2, head: 'both' },
        { name: 'Dhin', westernEquivalent: 'Open Syahi', key: 'W', description: 'Resonant', pitch: 146, decay: 1.6, harmonicNoise: 0.1, head: 'right_treble' },
        { name: 'Ta', westernEquivalent: 'Crisp Rim', key: 'E', description: 'Perimeter ring', pitch: 293, decay: 0.6, harmonicNoise: 0.05, head: 'right_treble' },
        { name: 'Na', westernEquivalent: 'Open Treble', key: 'R', description: 'Ringing', pitch: 261, decay: 1.2, harmonicNoise: 0.08, head: 'right_treble' },
        { name: 'Ge', westernEquivalent: 'Dough Slide', key: 'A', description: 'Sub-bass', pitch: 75, decay: 2.2, harmonicNoise: 0.15, head: 'left_bass' },
        { name: 'Ka', westernEquivalent: 'Slap', key: 'S', description: 'Palm slap', pitch: 90, decay: 0.3, harmonicNoise: 0.4, head: 'left_bass' },
        { name: 'Tit', westernEquivalent: 'Center Damp', key: 'D', description: 'Muted stroke', pitch: 220, decay: 0.2, harmonicNoise: 0.25, head: 'right_treble' },
      ];

      return bols.map((bol, idx) => ({
        index: idx,
        id: bol.name,
        label: bol.name,
        sublabel: bol.westernEquivalent || bol.head,
        key: bol.key,
        bol,
      }));
    }

    if (pType === 'jaltarang') {
      const notes = currentInstrument.playInterface.notes || [];
      const water = currentInstrument.playInterface.waterLevels || [85, 72, 60, 52, 40, 28, 16, 5];
      return notes.map((note, idx) => ({
        index: idx,
        id: `bowl-${idx}`,
        label: note.sargam || `Bowl ${idx + 1}`,
        sublabel: note.western || `${water[idx] || 0}%`,
        key: note.keyboardKey || `${idx + 1}`,
        frequency: note.frequency,
        waterLevel: water[idx] || 50,
      }));
    }

    const notes = currentInstrument.playInterface.notes || [
      { sargam: 'Sa', western: 'C4', frequency: 261.63, keyboardKey: '1' },
      { sargam: 'Re', western: 'D4', frequency: 293.66, keyboardKey: '2' },
      { sargam: 'Ga', western: 'E4', frequency: 329.63, keyboardKey: '3' },
      { sargam: 'Ma', western: 'F4', frequency: 349.23, keyboardKey: '4' },
      { sargam: 'Pa', western: 'G4', frequency: 392.0, keyboardKey: '5' },
      { sargam: 'Dha', western: 'A4', frequency: 440.0, keyboardKey: '6' },
      { sargam: 'Ni', western: 'B4', frequency: 493.88, keyboardKey: '7' },
    ];

    return notes.map((note, idx) => ({
      index: idx,
      id: `note-${idx}`,
      label: note.sargam,
      sublabel: note.western,
      key: note.keyboardKey || `${idx + 1}`,
      frequency: note.frequency,
    }));
  };

  const zones = getPlayZones();

  useEffect(() => {
    try {
      const stored = localStorage.getItem(`echo_match_best_${currentInstrument.id}`);
      setBestScore(stored ? parseInt(stored, 10) : 0);
    } catch {
      setBestScore(0);
    }
  }, [currentInstrument.id]);

  const clearPlaybackTimers = () => {
    playbackTimeoutsRef.current.forEach((t) => clearTimeout(t));
    playbackTimeoutsRef.current = [];
    setActiveHighlightedZone(null);
  };

  useEffect(() => {
    return () => clearPlaybackTimers();
  }, [currentInstrument.id]);

  const triggerZoneSound = (zoneIndex: number, isPreviewOrPlayback: boolean = false) => {
    const zone = zones[zoneIndex];
    if (!zone) return;

    soundEngine.init();
    soundEngine.unlockMobileAudio();

    if (zone.bol) {
      soundEngine.playBol(zone.bol.name, zone.bol.pitch, zone.bol.decay, zone.bol.head);
    } else if (zone.frequency) {
      let freq = zone.frequency;
      if (zone.waterLevel !== undefined) {
        const waterFactor = 1 - (zone.waterLevel / 100) * 0.18;
        freq = freq * waterFactor;
      }
      const dur = isPreviewOrPlayback ? 0.7 : 1.2;
      soundEngine.playNote(freq, currentInstrument, dur, 1.0);
    }
  };

  const getPlaybackTiming = (seqLength: number) => {
    if (seqLength <= 3) return { noteDuration: 550, pauseGap: 220 };
    if (seqLength <= 6) return { noteDuration: 450, pauseGap: 180 };
    if (seqLength <= 10) return { noteDuration: 370, pauseGap: 140 };
    return { noteDuration: 300, pauseGap: 100 };
  };

  const startPlaybackSequence = (seq: number[]) => {
    clearPlaybackTimers();
    setPhase('playback');
    setUserStep(0);
    setWrongTappedZone(null);

    const { noteDuration, pauseGap } = getPlaybackTiming(seq.length);
    const stepInterval = noteDuration + pauseGap;
    const startDelay = 400;

    seq.forEach((zoneIdx, stepIdx) => {
      const timeoutId = setTimeout(() => {
        setPlaybackNoteIndex(stepIdx + 1);
        setActiveHighlightedZone(zoneIdx);
        triggerZoneSound(zoneIdx, true);

        const offTimeout = setTimeout(() => {
          setActiveHighlightedZone(null);
        }, noteDuration);
        playbackTimeoutsRef.current.push(offTimeout);
      }, startDelay + stepIdx * stepInterval);

      playbackTimeoutsRef.current.push(timeoutId);
    });

    const totalPlaybackTime = startDelay + seq.length * stepInterval + 150;
    const endTimeout = setTimeout(() => {
      setPhase('input');
      setPlaybackNoteIndex(null);
      setActiveHighlightedZone(null);
    }, totalPlaybackTime);

    playbackTimeoutsRef.current.push(endTimeout);
  };

  const handleStartGame = () => {
    clearPlaybackTimers();
    soundEngine.init();
    setScore(0);
    setUserStep(0);
    setWrongTappedZone(null);

    const firstNote = Math.floor(Math.random() * zones.length);
    const initialSeq = [firstNote];
    setSequence(initialSeq);

    startPlaybackSequence(initialSeq);
  };

  const handleUserTap = (zoneIndex: number) => {
    if (phase !== 'input') return;

    triggerZoneSound(zoneIndex, false);
    setLastTappedZone(zoneIndex);
    setTimeout(() => setLastTappedZone(null), 220);

    const expectedZoneIndex = sequence[userStep];

    if (zoneIndex === expectedZoneIndex) {
      const nextStep = userStep + 1;
      setUserStep(nextStep);

      if (nextStep === sequence.length) {
        const newScore = sequence.length;
        setScore(newScore);
        setPhase('success_round');

        if (newScore > bestScore) {
          setBestScore(newScore);
          try {
            localStorage.setItem(`echo_match_best_${currentInstrument.id}`, newScore.toString());
          } catch {}
        }

        setTimeout(() => {
          const nextNote = Math.floor(Math.random() * zones.length);
          const nextSeq = [...sequence, nextNote];
          setSequence(nextSeq);
          startPlaybackSequence(nextSeq);
        }, 750);
      }
    } else {
      setWrongTappedZone(zoneIndex);
      setPhase('gameover');

      try {
        const ctx = soundEngine.init();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(70, ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      } catch {}
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || phase !== 'input') return;
      const key = e.key.toUpperCase();
      const matchedIdx = zones.findIndex((z) => z.key.toUpperCase() === key);
      if (matchedIdx !== -1) {
        handleUserTap(matchedIdx);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, sequence, userStep, zones]);

  const getZoneClass = (isHighlighted: boolean, isWrong: boolean, isLastTapped: boolean) => {
    if (isWrong) return 'bg-[#e5484d] text-white border-[#e5484d]';
    if (isHighlighted) return 'bg-[#d4a359] text-[#12110f] border-[#d4a359]';
    if (isLastTapped) return 'bg-[#efe9de] text-[#12110f] border-[#efe9de]';
    return 'bg-[#161513] text-[#efe9de] border-[#efe9de]/[0.08] hover:bg-[#262421]';
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto w-full">
      {/* Mode & Instrument Switcher */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-[10px] bg-[#12110f] border border-[#efe9de]/[0.08]">
          <button
            type="button"
            onClick={() => onSwitchMode && onSwitchMode('tiles')}
            className="h-8 px-3.5 rounded-[8px] text-[12px] font-medium text-[#8a847a] hover:text-[#efe9de] flex items-center gap-1.5 cursor-pointer"
          >
            <Gamepad2 className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>Piano Tiles</span>
          </button>

          <button
            type="button"
            className="h-8 px-3.5 rounded-[8px] text-[12px] font-medium bg-[#262421] text-[#efe9de] flex items-center gap-1.5 cursor-pointer"
          >
            <Brain className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>Echo Match</span>
          </button>
        </div>

        <select
          value={currentInstrument.id}
          onChange={(e) => {
            const inst = HISTORICAL_INSTRUMENTS.find((i) => i.id === e.target.value);
            if (inst) {
              clearPlaybackTimers();
              setPhase('idle');
              setSequence([]);
              setScore(0);
              onSelectInstrument(inst);
            }
          }}
          className="h-9 bg-[#1c1a18] border border-[#efe9de]/[0.08] text-[#efe9de] text-[13px] rounded-[8px] px-3 outline-none cursor-pointer"
        >
          {HISTORICAL_INSTRUMENTS.map((inst) => (
            <option key={inst.id} value={inst.id} className="bg-[#12110f]">
              {inst.name}
            </option>
          ))}
        </select>
      </div>

      {/* Header & Score */}
      <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[16px] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-serif text-[28px] sm:text-[32px] leading-[1.12] text-[#efe9de]">
              Echo Match: {currentInstrument.name}
            </h2>
            <p className="text-[13px] text-[#aaa398]">
              Listen to the phrase played by the instrument, then repeat the sequence from memory.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-[#161513] border border-[#efe9de]/[0.06] rounded-[10px] px-4 py-2.5">
              <span className="text-[11px] text-[#8a847a] block">Sequence</span>
              <span className="text-[20px] font-mono text-[#efe9de] tabular-nums">
                {sequence.length}
              </span>
            </div>

            <div className="bg-[#161513] border border-[#efe9de]/[0.06] rounded-[10px] px-4 py-2.5 flex items-center gap-2.5">
              <Trophy className="w-4 h-4 text-[#d4a359] stroke-[1.5]" />
              <div>
                <span className="text-[11px] text-[#8a847a] block">Best</span>
                <span className="text-[20px] font-mono text-[#efe9de] tabular-nums">{bestScore}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Status Bar */}
        <div className="p-3.5 rounded-[10px] bg-[#161513] border border-[#efe9de]/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-[13px] font-medium text-[#efe9de]">
            {phase === 'idle' && 'Press start to hear the first note'}
            {phase === 'playback' && `Listening: note ${playbackNoteIndex || 1} of ${sequence.length}`}
            {phase === 'input' && `Your turn: step ${userStep + 1} of ${sequence.length}`}
            {phase === 'success_round' && `Matched. Expanding to ${sequence.length + 1} notes`}
            {phase === 'gameover' && `Ended at sequence length ${score}`}
          </span>

          {sequence.length > 0 && phase !== 'idle' && (
            <div className="flex items-center gap-1.5">
              {sequence.map((_, idx) => (
                <span
                  key={idx}
                  className={`w-2 h-2 rounded-full ${
                    phase === 'playback' && (playbackNoteIndex || 0) > idx
                      ? 'bg-[#d4a359]'
                      : phase === 'input' && userStep > idx
                      ? 'bg-[#4cc38a]'
                      : phase === 'gameover' && userStep === idx
                      ? 'bg-[#e5484d]'
                      : 'bg-[#efe9de]/20'
                  }`}
                />
              ))}
            </div>
          )}

          {(phase === 'idle' || phase === 'gameover') && (
            <button
              type="button"
              onClick={handleStartGame}
              className="h-9 px-4 rounded-[8px] bg-[#efe9de] text-[#12110f] text-[13px] font-medium flex items-center gap-1.5 hover:bg-white cursor-pointer"
            >
              {phase === 'gameover' && <RotateCcw className="w-3.5 h-3.5 stroke-[1.5]" />}
              <span>{phase === 'gameover' ? 'Play again' : 'Start'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Tap Zones */}
      <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[16px] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between text-[12px] text-[#8a847a] pb-3 border-b border-[#efe9de]/[0.08]">
          <span>Tap pads or press keys {zones.map((z) => z.key).join(', ')}</span>
          <span className="font-mono tabular-nums">{zones.length} tones</span>
        </div>

        {(currentInstrument.playInterface.type === 'strings' ||
          currentInstrument.playInterface.type === 'wind') && (
          <div className="space-y-2.5">
            {zones.map((zone) => {
              const isHighlighted = activeHighlightedZone === zone.index;
              const isLastTapped = lastTappedZone === zone.index;
              const isWrong = wrongTappedZone === zone.index;

              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => handleUserTap(zone.index)}
                  disabled={phase === 'playback'}
                  className={`w-full flex items-center justify-between px-4 py-3.5 rounded-[12px] border transition-colors duration-100 cursor-pointer ${getZoneClass(
                    isHighlighted,
                    isWrong,
                    isLastTapped
                  )}`}
                >
                  <div className="flex items-center gap-3 text-left">
                    <span className="w-7 h-7 rounded-[6px] bg-black/20 flex items-center justify-center font-mono text-[12px]">
                      {zone.key}
                    </span>
                    <div>
                      <span className="text-[15px] font-medium block">{zone.label}</span>
                      <span className="text-[11px] opacity-70 font-mono">
                        {zone.sublabel} {zone.frequency ? `· ${Math.round(zone.frequency)} Hz` : ''}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {currentInstrument.playInterface.type === 'jaltarang' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {zones.map((zone) => {
              const isHighlighted = activeHighlightedZone === zone.index;
              const isLastTapped = lastTappedZone === zone.index;
              const isWrong = wrongTappedZone === zone.index;

              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => handleUserTap(zone.index)}
                  disabled={phase === 'playback'}
                  className={`aspect-[4/3] rounded-[12px] border flex flex-col items-center justify-between p-3.5 transition-colors duration-100 cursor-pointer ${getZoneClass(
                    isHighlighted,
                    isWrong,
                    isLastTapped
                  )}`}
                >
                  <div className="w-full flex items-center justify-between text-[11px] font-mono opacity-75">
                    <span>{zone.key}</span>
                    <span>{zone.sublabel}</span>
                  </div>
                  <div className="w-14 h-10 rounded-b-full border-2 border-current flex items-end overflow-hidden">
                    <div
                      className="w-full bg-[#5aa9c4]/40"
                      style={{ height: `${zone.waterLevel || 40}%` }}
                    />
                  </div>
                  <span className="text-[14px] font-medium">{zone.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {currentInstrument.playInterface.type === 'pakhawaj' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {zones.map((zone) => {
              const isHighlighted = activeHighlightedZone === zone.index;
              const isLastTapped = lastTappedZone === zone.index;
              const isWrong = wrongTappedZone === zone.index;

              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => handleUserTap(zone.index)}
                  disabled={phase === 'playback'}
                  className={`p-4 rounded-[12px] border flex flex-col items-start justify-between min-h-[100px] transition-colors duration-100 cursor-pointer ${getZoneClass(
                    isHighlighted,
                    isWrong,
                    isLastTapped
                  )}`}
                >
                  <div className="w-full flex items-center justify-between text-[11px] font-mono opacity-75">
                    <span>{zone.key}</span>
                    <span>
                      {zone.bol?.head === 'both'
                        ? 'Dual'
                        : zone.bol?.head === 'left_bass'
                        ? 'Bayan'
                        : 'Dayan'}
                    </span>
                  </div>
                  <div className="text-left">
                    <span className="text-[18px] font-medium block">{zone.label}</span>
                    <span className="text-[11px] opacity-75 block truncate">{zone.sublabel}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
