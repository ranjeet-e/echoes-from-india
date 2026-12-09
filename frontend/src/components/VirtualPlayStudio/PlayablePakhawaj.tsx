import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Instrument } from '../../types';
import { soundEngine } from '../../services/soundEngine';

interface PlayablePakhawajProps {
  instrument: Instrument;
}

type PatternType = 'chautal' | 'dhamar' | 'jhaptaal' | 'free';

interface FallingNote {
  id: number;
  bol: string;
  laneIndex: number;
  targetTime: number;
  hit: boolean;
  missed: boolean;
}

interface BolLane {
  name: string;
  key: string;
  color: string;
  head: 'left_bass' | 'right_treble' | 'both';
  pitch: number;
  decay: number;
}

export const PlayablePakhawaj: React.FC<PlayablePakhawajProps> = ({ instrument }) => {
  const [currentPattern, setCurrentPattern] = useState<PatternType>('chautal');
  const [isPlayingGame, setIsPlayingGame] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  const [totalHits, setTotalHits] = useState<number>(0);
  const [totalAttempts, setTotalAttempts] = useState<number>(0);
  const [hitFeedback, setHitFeedback] = useState<{ text: string; color: string } | null>(null);

  const [isLeftActive, setIsLeftActive] = useState<boolean>(false);
  const [isRightActive, setIsRightActive] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const notesRef = useRef<FallingNote[]>([]);
  const nextNoteIdRef = useRef<number>(1);

  const LANES: BolLane[] = [
    { name: 'DHA', key: 'A', color: '#d4a359', head: 'both', pitch: 110, decay: 1.4 },
    { name: 'GE', key: 'S', color: '#4cc38a', head: 'left_bass', pitch: 75, decay: 1.8 },
    { name: 'TA', key: 'K', color: '#efe9de', head: 'right_treble', pitch: 320, decay: 0.6 },
    { name: 'TIT', key: 'L', color: '#aaa398', head: 'right_treble', pitch: 220, decay: 0.25 },
  ];

  const TAAL_PATTERNS: { [key in PatternType]?: { bol: string; offset: number }[] } = {
    chautal: [
      { bol: 'DHA', offset: 0.0 },
      { bol: 'DHA', offset: 0.6 },
      { bol: 'GE', offset: 1.2 },
      { bol: 'TA', offset: 1.8 },
      { bol: 'TIT', offset: 2.4 },
      { bol: 'TA', offset: 3.0 },
      { bol: 'DHA', offset: 3.6 },
      { bol: 'DHA', offset: 4.2 },
      { bol: 'TA', offset: 4.8 },
      { bol: 'TA', offset: 5.4 },
      { bol: 'TIT', offset: 6.0 },
      { bol: 'TIT', offset: 6.6 },
    ],
    dhamar: [
      { bol: 'GE', offset: 0.0 },
      { bol: 'DHA', offset: 0.5 },
      { bol: 'TIT', offset: 1.0 },
      { bol: 'TIT', offset: 1.5 },
      { bol: 'TA', offset: 2.0 },
      { bol: 'DHA', offset: 2.5 },
      { bol: 'GE', offset: 3.0 },
      { bol: 'DHA', offset: 3.5 },
      { bol: 'TA', offset: 4.0 },
      { bol: 'TIT', offset: 4.5 },
      { bol: 'GE', offset: 5.0 },
      { bol: 'TIT', offset: 5.5 },
      { bol: 'DHA', offset: 6.0 },
      { bol: 'TA', offset: 6.5 },
    ],
    jhaptaal: [
      { bol: 'DHA', offset: 0.0 },
      { bol: 'TA', offset: 0.7 },
      { bol: 'DHA', offset: 1.4 },
      { bol: 'DHA', offset: 2.1 },
      { bol: 'TA', offset: 2.8 },
      { bol: 'TIT', offset: 3.5 },
      { bol: 'TA', offset: 4.2 },
      { bol: 'DHA', offset: 4.9 },
      { bol: 'DHA', offset: 5.6 },
      { bol: 'TA', offset: 6.3 },
    ],
  };

  const showHitBadge = (text: string, color: string) => {
    setHitFeedback({ text, color });
    setTimeout(() => setHitFeedback(null), 500);
  };

  const handleGameHit = (bolName: string) => {
    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    const hitThreshold = 0.28;

    const candidates = notesRef.current.filter(
      (n) => !n.hit && !n.missed && n.bol === bolName && Math.abs(n.targetTime - elapsed) <= hitThreshold
    );

    setTotalAttempts((prev) => prev + 1);

    if (candidates.length > 0) {
      candidates.sort((a, b) => Math.abs(a.targetTime - elapsed) - Math.abs(b.targetTime - elapsed));
      const note = candidates[0];
      note.hit = true;

      const diff = Math.abs(note.targetTime - elapsed);
      const hitScore = diff > 0.14 ? 50 : 100;
      const text = diff > 0.14 ? 'Good' : 'Perfect';
      const color = diff > 0.14 ? '#d4a359' : '#4cc38a';

      setScore((prev) => prev + hitScore * Math.max(1, Math.floor(combo / 5) + 1));
      setCombo((prev) => {
        const next = prev + 1;
        if (next > maxCombo) setMaxCombo(next);
        return next;
      });
      setTotalHits((prev) => prev + 1);
      showHitBadge(text, color);
    } else {
      setCombo(0);
      showHitBadge('Miss', '#e5484d');
    }
  };

  const triggerBol = (bolName: string) => {
    soundEngine.init();
    soundEngine.unlockMobileAudio();

    const nameUpper = bolName.toUpperCase();
    const matched = LANES.find((l) => l.name === nameUpper) || LANES[0];

    soundEngine.playBol(matched.name, matched.pitch, matched.decay, matched.head);

    if (matched.head === 'left_bass' || matched.head === 'both') {
      setIsLeftActive(true);
      setTimeout(() => setIsLeftActive(false), 140);
    }
    if (matched.head === 'right_treble' || matched.head === 'both') {
      setIsRightActive(true);
      setTimeout(() => setIsRightActive(false), 140);
    }

    if (isPlayingGame && currentPattern !== 'free') {
      handleGameHit(matched.name);
    }
  };

  const generateTaalNotes = (pattern: PatternType) => {
    const sequence = TAAL_PATTERNS[pattern];
    if (!sequence) return;

    const patternDuration = sequence[sequence.length - 1].offset + 1.2;
    const repeats = 6;
    const generated: FallingNote[] = [];

    for (let r = 0; r < repeats; r++) {
      const loopOffset = r * patternDuration + 1.5;
      sequence.forEach((step) => {
        const laneIdx = LANES.findIndex((l) => l.name === step.bol);
        generated.push({
          id: nextNoteIdRef.current++,
          bol: step.bol,
          laneIndex: laneIdx !== -1 ? laneIdx : 0,
          targetTime: loopOffset + step.offset,
          hit: false,
          missed: false,
        });
      });
    }

    notesRef.current = generated;
  };

  const selectPattern = (pattern: PatternType) => {
    setCurrentPattern(pattern);
    setScore(0);
    setCombo(0);
    setTotalHits(0);
    setTotalAttempts(0);
    notesRef.current = [];

    if (pattern === 'free') {
      setIsPlayingGame(false);
    } else {
      setIsPlayingGame(true);
      generateTaalNotes(pattern);
      startTimeRef.current = performance.now() + 1500;
    }
  };

  const renderGameCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const now = performance.now();
    const elapsed = isPlayingGame ? (now - startTimeRef.current) / 1000 : 0;

    ctx.fillStyle = '#12110f';
    ctx.fillRect(0, 0, w, h);

    const laneCount = LANES.length;
    const laneWidth = w / laneCount;
    const hitLineY = h - 52;
    const noteSpeed = 220;

    for (let i = 0; i < laneCount; i++) {
      const laneX = i * laneWidth;
      ctx.strokeStyle = 'rgba(239, 233, 222, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(laneX, 0);
      ctx.lineTo(laneX, h);
      ctx.stroke();

      const centerX = laneX + laneWidth / 2;
      const lane = LANES[i];

      ctx.save();
      ctx.fillStyle = 'rgba(239, 233, 222, 0.04)';
      ctx.strokeStyle = lane.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(centerX, hitLineY, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '500 11px JetBrains Mono, monospace';
      ctx.fillStyle = '#efe9de';
      ctx.textAlign = 'center';
      ctx.fillText(lane.name, centerX, hitLineY + 4);

      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillStyle = '#8a847a';
      ctx.fillText(lane.key, centerX, hitLineY + 34);
      ctx.restore();
    }

    ctx.strokeStyle = 'rgba(212, 163, 89, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, hitLineY);
    ctx.lineTo(w, hitLineY);
    ctx.stroke();

    if (isPlayingGame) {
      notesRef.current.forEach((note) => {
        const timeDiff = note.targetTime - elapsed;
        const noteY = hitLineY - timeDiff * noteSpeed;

        if (!note.hit && !note.missed && timeDiff < -0.32) {
          note.missed = true;
          setCombo(0);
          showHitBadge('Miss', '#e5484d');
        }

        if (noteY >= -40 && noteY <= h + 20 && !note.hit) {
          const lane = LANES[note.laneIndex];
          const centerX = note.laneIndex * laneWidth + laneWidth / 2;

          ctx.save();
          ctx.fillStyle = lane.color;
          ctx.beginPath();
          ctx.roundRect(centerX - 24, noteY - 13, 48, 26, 6);
          ctx.fill();

          ctx.font = '500 11px JetBrains Mono, monospace';
          ctx.fillStyle = '#12110f';
          ctx.textAlign = 'center';
          ctx.fillText(note.bol, centerX, noteY + 4);
          ctx.restore();
        }
      });
    } else {
      ctx.fillStyle = '#8a847a';
      ctx.font = '13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Free play — tap either drumhead or press A, S, K, L', w / 2, h / 2);
    }
  }, [isPlayingGame]);

  useEffect(() => {
    const loop = () => {
      renderGameCanvas();
      animFrameRef.current = requestAnimationFrame(loop);
    };
    animFrameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [renderGameCanvas]);

  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current && canvasRef.current.parentElement) {
        canvasRef.current.width = canvasRef.current.parentElement.clientWidth;
        canvasRef.current.height = canvasRef.current.parentElement.clientHeight || 280;
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const keyUpper = e.key.toUpperCase();
      const matched = LANES.find((l) => l.key === keyUpper);
      if (matched) {
        triggerBol(matched.name);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlayingGame, currentPattern]);

  const accuracyPct = totalAttempts > 0 ? Math.round((totalHits / totalAttempts) * 100) : 100;

  return (
    <div className="max-w-4xl mx-auto w-full">
      <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[16px] p-5 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#efe9de]/[0.08]">
          <div>
            <h2 className="font-serif text-[26px] text-[#efe9de]">
              {instrument.name} percussion
            </h2>
            <p className="text-[13px] text-[#aaa398]">
              Play classical Dhrupad taal patterns or jam freely on both heads.
            </p>
          </div>

          {hitFeedback && (
            <span
              className="px-3 py-1 rounded-[6px] font-mono text-[12px] font-medium border self-start sm:self-auto"
              style={{
                backgroundColor: `${hitFeedback.color}18`,
                color: hitFeedback.color,
                borderColor: `${hitFeedback.color}40`,
              }}
            >
              {hitFeedback.text}
            </span>
          )}
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
          <div className="bg-[#161513] border border-[#efe9de]/[0.06] rounded-[10px] p-3 text-center">
            <span className="text-[11px] text-[#8a847a] block">Score</span>
            <span className="text-[20px] font-mono text-[#efe9de] tabular-nums">{score}</span>
          </div>
          <div className="bg-[#161513] border border-[#efe9de]/[0.06] rounded-[10px] p-3 text-center">
            <span className="text-[11px] text-[#8a847a] block">Streak</span>
            <span className="text-[20px] font-mono text-[#efe9de] tabular-nums">{combo}x</span>
          </div>
          <div className="bg-[#161513] border border-[#efe9de]/[0.06] rounded-[10px] p-3 text-center">
            <span className="text-[11px] text-[#8a847a] block">Accuracy</span>
            <span className="text-[20px] font-mono text-[#4cc38a] tabular-nums">{accuracyPct}%</span>
          </div>
        </div>

        {/* Taal Selector */}
        <div className="flex items-center justify-center flex-wrap gap-2">
          {[
            { id: 'chautal', label: 'Chautal (12 beats)' },
            { id: 'dhamar', label: 'Dhamar (14 beats)' },
            { id: 'jhaptaal', label: 'Jhaptaal (10 beats)' },
            { id: 'free', label: 'Free jam' },
          ].map((item) => {
            const active = currentPattern === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectPattern(item.id as PatternType)}
                className={`h-8 px-3.5 rounded-[8px] text-[12px] font-medium border transition-colors duration-150 cursor-pointer ${
                  active
                    ? 'bg-[#efe9de] text-[#12110f] border-[#efe9de]'
                    : 'bg-[#161513] text-[#aaa398] border-[#efe9de]/[0.08] hover:text-[#efe9de]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Falling Track Canvas */}
        <div className="relative w-full max-w-lg mx-auto h-64 rounded-[12px] overflow-hidden border border-[#efe9de]/[0.08] bg-[#12110f]">
          <canvas ref={canvasRef} className="w-full h-full block" />
        </div>

        {/* Dual Drumheads */}
        <div className="flex items-center justify-center gap-8 sm:gap-14 flex-wrap py-2">
          <div className="flex flex-col items-center space-y-2.5">
            <span className="text-[12px] text-[#aaa398]">Left head (Bayan)</span>
            <button
              type="button"
              onMouseDown={() => triggerBol('DHA')}
              onTouchStart={(e) => {
                e.preventDefault();
                triggerBol('DHA');
              }}
              className={`w-36 h-36 sm:w-40 sm:h-40 rounded-full border-4 flex items-center justify-center transition-transform duration-100 cursor-pointer ${
                isLeftActive ? 'scale-[0.97] border-[#d4a359]' : 'border-[#3a2a1d]'
              }`}
              style={{
                background: 'radial-gradient(circle at 40% 40%, #d8c399 0%, #b39260 75%, #6e4e2e 100%)',
              }}
            >
              <div className="w-20 h-20 rounded-full border border-dashed border-[#3c2410]/40 bg-[#c9b793] flex items-center justify-center">
                <div className="w-9 h-9 rounded-full bg-[#1a1612]" />
              </div>
            </button>
            <div className="flex items-center gap-2 text-[11px] font-mono text-[#8a847a]">
              <span className="px-2 py-0.5 rounded bg-[#161513] border border-[#efe9de]/[0.08] text-[#efe9de]">A · Dha</span>
              <span className="px-2 py-0.5 rounded bg-[#161513] border border-[#efe9de]/[0.08] text-[#efe9de]">S · Ge</span>
            </div>
          </div>

          <div className="flex flex-col items-center space-y-2.5">
            <span className="text-[12px] text-[#aaa398]">Right head (Dayan)</span>
            <button
              type="button"
              onMouseDown={() => triggerBol('TA')}
              onTouchStart={(e) => {
                e.preventDefault();
                triggerBol('TA');
              }}
              className={`w-32 h-32 sm:w-36 sm:h-36 rounded-full border-4 flex items-center justify-center transition-transform duration-100 cursor-pointer ${
                isRightActive ? 'scale-[0.97] border-[#d4a359]' : 'border-[#3a2a1d]'
              }`}
              style={{
                background: 'radial-gradient(circle at 45% 45%, #d8c399 0%, #b39260 75%, #6e4e2e 100%)',
              }}
            >
              <div className="w-24 h-24 rounded-full border border-[#6e4e2e]/40 flex items-center justify-center">
                <div className="w-14 h-14 rounded-full bg-[#1a1612]" />
              </div>
            </button>
            <div className="flex items-center gap-2 text-[11px] font-mono text-[#8a847a]">
              <span className="px-2 py-0.5 rounded bg-[#161513] border border-[#efe9de]/[0.08] text-[#efe9de]">K · Ta</span>
              <span className="px-2 py-0.5 rounded bg-[#161513] border border-[#efe9de]/[0.08] text-[#efe9de]">L · Tit</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
