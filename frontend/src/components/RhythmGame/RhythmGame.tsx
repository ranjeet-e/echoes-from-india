import React, { useState, useEffect, useRef } from 'react';
import {
  Gamepad2,
  Play,
  Trophy,
  Volume2,
  Radio,
  Brain,
} from 'lucide-react';
import { HERITAGE_SONGS } from '../../data/songsData';
import { HISTORICAL_INSTRUMENTS } from '../../data/instrumentsData';
import { Instrument, SongChart, SongNote } from '../../types';
import { soundEngine } from '../../services/soundEngine';
import { EchoMatchGame } from './EchoMatchGame';

interface RhythmGameProps {
  currentInstrument: Instrument;
  onSelectInstrument: (inst: Instrument) => void;
  initialMode?: 'tiles' | 'echo';
}

interface ActiveTile {
  id: number;
  note: SongNote;
  y: number;
  hit: boolean;
  missed: boolean;
}

export const RhythmGame: React.FC<RhythmGameProps> = ({
  currentInstrument,
  onSelectInstrument,
  initialMode = 'tiles',
}) => {
  const [gameMode, setGameMode] = useState<'tiles' | 'echo'>(initialMode);
  const [selectedSong, setSelectedSong] = useState<SongChart>(HERITAGE_SONGS[0]);
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'paused' | 'gameover'>('idle');
  const [bestTilesScore, setBestTilesScore] = useState<number>(0);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [perfectHits, setPerfectHits] = useState(0);
  const [greatHits, setGreatHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [lastJudgement, setLastJudgement] = useState<{ text: string; color: string } | null>(null);

  const [tileSpeedMultiplier, setTileSpeedMultiplier] = useState(1.0);
  const [activeLaneTouch, setActiveLaneTouch] = useState<{ [lane: number]: boolean }>({});
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [isRhythmBeatActive, setIsRhythmBeatActive] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startTimeRef = useRef<number>(0);
  const animationFrameRef = useRef<number>(0);
  const noteIndexRef = useRef<number>(0);
  const activeTilesRef = useRef<ActiveTile[]>([]);
  const previewTimersRef = useRef<number[]>([]);

  const stopPreview = () => {
    previewTimersRef.current.forEach((t) => clearTimeout(t));
    previewTimersRef.current = [];
    setIsPreviewPlaying(false);
    if (gameState === 'playing') {
      setGameState('idle');
    }
  };

  const startPreview = () => {
    stopPreview();
    soundEngine.init();
    soundEngine.unlockMobileAudio();
    setIsPreviewPlaying(true);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setPerfectHits(0);
    setGreatHits(0);
    setMisses(0);
    setLastJudgement({ text: 'Demo', color: 'text-[#4cc38a]' });

    noteIndexRef.current = 0;
    activeTilesRef.current = [];
    startTimeRef.current = performance.now();
    setGameState('playing');
  };

  const toggleRhythmBeat = () => {
    soundEngine.init();
    if (isRhythmBeatActive) {
      soundEngine.stopRhythmBeat();
      setIsRhythmBeatActive(false);
    } else {
      soundEngine.startRhythmBeat(selectedSong.bpm);
      setIsRhythmBeatActive(true);
    }
  };

  useEffect(() => {
    try {
      const stored = localStorage.getItem(`piano_tiles_best_${currentInstrument.id}`);
      setBestTilesScore(stored ? parseInt(stored, 10) : 0);
    } catch {
      setBestTilesScore(0);
    }

    return () => {
      stopPreview();
      soundEngine.stopRhythmBeat();
    };
  }, [selectedSong, currentInstrument.id]);

  const getFrequencyForPitch = (pitch: string): number => {
    const noteMap: { [key: string]: number } = {
      C3: 130.81, Db3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, 'F#3': 185.0, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
      C4: 261.63, Db4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, 'F#4': 369.99, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
      C5: 523.25, Db5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, 'F#5': 739.99, G5: 783.99, Ab5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
    };
    return noteMap[pitch] || 261.63;
  };

  const startGame = () => {
    stopPreview();
    soundEngine.init();
    soundEngine.unlockMobileAudio();
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setPerfectHits(0);
    setGreatHits(0);
    setMisses(0);
    setLastJudgement(null);

    noteIndexRef.current = 0;
    activeTilesRef.current = [];

    if (isRhythmBeatActive) {
      soundEngine.startRhythmBeat(selectedSong.bpm);
    }

    startTimeRef.current = performance.now();
    setGameState('playing');
  };

  const handleTileHit = (lane: number) => {
    soundEngine.init();

    if (gameState !== 'playing' || isPreviewPlaying) {
      if (gameState === 'idle' || gameState === 'gameover' || isPreviewPlaying) {
        startGame();
      }
      return;
    }

    setActiveLaneTouch((prev) => ({ ...prev, [lane]: true }));
    setTimeout(() => {
      setActiveLaneTouch((prev) => ({ ...prev, [lane]: false }));
    }, 140);

    const targetY = 0.85;
    const hitWindow = 0.22;

    let closestTile: ActiveTile | null = null;
    let minDistance = 999;

    for (const tile of activeTilesRef.current) {
      if (!tile.hit && !tile.missed && tile.note.lane === lane) {
        const dist = Math.abs(tile.y - targetY);
        if (dist < hitWindow && dist < minDistance) {
          minDistance = dist;
          closestTile = tile;
        }
      }
    }

    if (closestTile) {
      closestTile.hit = true;
      const freq = getFrequencyForPitch(closestTile.note.pitch);
      soundEngine.playNote(freq, currentInstrument, closestTile.note.duration, 0.95);

      if (minDistance <= 0.08) {
        setScore((s) => s + 100 * (1 + Math.min(4, Math.floor(combo / 10)) * 0.5));
        setCombo((c) => {
          const next = c + 1;
          setMaxCombo((m) => Math.max(m, next));
          return next;
        });
        setPerfectHits((p) => p + 1);
        setLastJudgement({ text: 'Perfect', color: 'text-[#d4a359]' });
      } else {
        setScore((s) => s + 50 * (1 + Math.min(4, Math.floor(combo / 10)) * 0.5));
        setCombo((c) => {
          const next = c + 1;
          setMaxCombo((m) => Math.max(m, next));
          return next;
        });
        setGreatHits((g) => g + 1);
        setLastJudgement({ text: 'Great', color: 'text-[#4cc38a]' });
      }
    } else {
      const defaultPitches = ['C4', 'D4', 'E4', 'G4'];
      soundEngine.playNote(getFrequencyForPitch(defaultPitches[lane]), currentInstrument, 0.4, 0.75);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key.toUpperCase();
      if (key === 'D' || key === '1') handleTileHit(0);
      else if (key === 'F' || key === '2') handleTileHit(1);
      else if (key === 'J' || key === '3') handleTileHit(2);
      else if (key === 'K' || key === '4') handleTileHit(3);
      else if (key === ' ') {
        e.preventDefault();
        if (gameState === 'idle' || gameState === 'gameover') startGame();
        else if (gameState === 'playing') setGameState('paused');
        else if (gameState === 'paused') setGameState('playing');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, currentInstrument, combo, isPreviewPlaying]);

  useEffect(() => {
    if (gameState !== 'playing') return;

    let tileIdCounter = 0;
    const fallDuration = 2.0 / tileSpeedMultiplier;
    const targetY = 0.85;

    const renderCanvas = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      const laneWidth = w / 4;

      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < 4; i++) {
        const x = i * laneWidth;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(239, 233, 222, 0.02)' : 'rgba(239, 233, 222, 0.04)';
        ctx.fillRect(x, 0, laneWidth, h);

        ctx.strokeStyle = 'rgba(239, 233, 222, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      const hitY = h * targetY;
      ctx.strokeStyle = 'rgba(212, 163, 89, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, hitY);
      ctx.lineTo(w, hitY);
      ctx.stroke();

      for (const tile of activeTilesRef.current) {
        if (tile.hit && !isPreviewPlaying) continue;

        const x = tile.note.lane * laneWidth + 6;
        const tileWidth = laneWidth - 12;
        const tileHeight = Math.max(34, tile.note.duration * 42);
        const tileY = tile.y * h - tileHeight / 2;

        ctx.fillStyle = tile.missed
          ? 'rgba(229, 72, 77, 0.45)'
          : tile.hit
          ? '#4cc38a'
          : '#d4a359';

        ctx.beginPath();
        ctx.roundRect(x, tileY, tileWidth, tileHeight, 8);
        ctx.fill();

        ctx.fillStyle = '#12110f';
        ctx.font = '500 12px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(tile.note.sargam, x + tileWidth / 2, tileY + tileHeight / 2 + 4);
      }
    };

    const gameLoop = (timestamp: number) => {
      const elapsedSeconds = (timestamp - startTimeRef.current) / 1000;

      while (
        noteIndexRef.current < selectedSong.notes.length &&
        selectedSong.notes[noteIndexRef.current].time - fallDuration * targetY <= elapsedSeconds
      ) {
        const note = selectedSong.notes[noteIndexRef.current];
        activeTilesRef.current.push({
          id: ++tileIdCounter,
          note,
          y: 0,
          hit: false,
          missed: false,
        });
        noteIndexRef.current++;
      }

      for (const tile of activeTilesRef.current) {
        const timeSinceSpawn = elapsedSeconds - (tile.note.time - fallDuration * targetY);
        tile.y = timeSinceSpawn / fallDuration;

        if (isPreviewPlaying && !tile.hit && tile.y >= targetY) {
          tile.hit = true;
          const freq = getFrequencyForPitch(tile.note.pitch);
          soundEngine.playNote(freq, currentInstrument, tile.note.duration, 0.95);

          setActiveLaneTouch((prev) => ({ ...prev, [tile.note.lane]: true }));
          setTimeout(() => {
            setActiveLaneTouch((prev) => ({ ...prev, [tile.note.lane]: false }));
          }, Math.min(180, tile.note.duration * 400));
        }

        if (!isPreviewPlaying && !tile.hit && !tile.missed && tile.y > targetY + 0.16) {
          tile.missed = true;
          setCombo(0);
          setMisses((m) => m + 1);
          setLastJudgement({ text: 'Miss', color: 'text-[#e5484d]' });
        }
      }

      activeTilesRef.current = activeTilesRef.current.filter((t) => t.y <= 1.2);
      renderCanvas();

      if (elapsedSeconds >= selectedSong.duration + 1.2) {
        if (isPreviewPlaying) {
          setIsPreviewPlaying(false);
          setGameState('idle');
        } else {
          setGameState('gameover');
          setScore((currentScore) => {
            if (currentScore > bestTilesScore) {
              setBestTilesScore(currentScore);
              try {
                localStorage.setItem(`piano_tiles_best_${currentInstrument.id}`, currentScore.toString());
              } catch {}
            }
            return currentScore;
          });
        }
        return;
      }

      animationFrameRef.current = requestAnimationFrame(gameLoop);
    };

    animationFrameRef.current = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animationFrameRef.current);
  }, [gameState, selectedSong, tileSpeedMultiplier, currentInstrument, isPreviewPlaying]);

  const accuracy = Math.round(
    perfectHits + greatHits + misses > 0
      ? ((perfectHits + greatHits * 0.7) / (perfectHits + greatHits + misses)) * 100
      : 100
  );

  if (gameMode === 'echo') {
    return (
      <EchoMatchGame
        currentInstrument={currentInstrument}
        onSelectInstrument={onSelectInstrument}
        onSwitchMode={setGameMode}
      />
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto w-full">
      {/* Mode Switcher & Best Score */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-[10px] bg-[#12110f] border border-[#efe9de]/[0.08]">
          <button
            type="button"
            className="h-8 px-3.5 rounded-[8px] text-[12px] font-medium bg-[#262421] text-[#efe9de] flex items-center gap-1.5 cursor-pointer"
          >
            <Gamepad2 className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>Piano Tiles</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopPreview();
              soundEngine.stopRhythmBeat();
              setGameMode('echo');
            }}
            className="h-8 px-3.5 rounded-[8px] text-[12px] font-medium text-[#8a847a] hover:text-[#efe9de] flex items-center gap-1.5 cursor-pointer"
          >
            <Brain className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>Echo Match</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-[13px] text-[#8a847a] tabular-nums">
          <Trophy className="w-4 h-4 text-[#d4a359] stroke-[1.5]" />
          <span>Best score</span>
          <span className="font-mono text-[#efe9de] font-medium">{bestTilesScore}</span>
        </div>
      </div>

      {/* Header & Soundfont Picker */}
      <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[16px] p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-serif text-[28px] sm:text-[32px] leading-[1.12] text-[#efe9de]">
            {selectedSong.title}
          </h2>
          <p className="text-[13px] text-[#aaa398]">
            Every tile triggers the reconstructed sound of <span className="text-[#efe9de]">{currentInstrument.name}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <select
            value={currentInstrument.id}
            onChange={(e) => {
              const inst = HISTORICAL_INSTRUMENTS.find((i) => i.id === e.target.value);
              if (inst) onSelectInstrument(inst);
            }}
            className="h-10 bg-[#161513] border border-[#efe9de]/[0.08] text-[#efe9de] text-[13px] rounded-[8px] px-3 outline-none cursor-pointer"
          >
            {HISTORICAL_INSTRUMENTS.map((inst) => (
              <option key={inst.id} value={inst.id} className="bg-[#12110f]">
                {inst.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              soundEngine.init();
              soundEngine.unlockMobileAudio();
              soundEngine.playNote(392.0, currentInstrument, 1.2, 1.0);
            }}
            className="h-10 px-3.5 rounded-[8px] bg-[#161513] border border-[#efe9de]/[0.08] hover:bg-[#262421] text-[#efe9de] text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Volume2 className="w-4 h-4 stroke-[1.5]" />
            <span>Test sound</span>
          </button>
        </div>
      </div>

      {/* Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Song list & Tempo */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[14px] p-4 space-y-3">
            <span className="text-[13px] font-medium text-[#efe9de] block">
              Melodies
            </span>
            <div className="space-y-1.5">
              {HERITAGE_SONGS.map((song) => {
                const isSelected = song.id === selectedSong.id;
                return (
                  <button
                    key={song.id}
                    type="button"
                    disabled={gameState === 'playing'}
                    onClick={() => {
                      setSelectedSong(song);
                      setGameState('idle');
                    }}
                    className={`w-full text-left p-3 rounded-[10px] border transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? 'bg-[#262421] border-[#d4a359]/50 text-[#efe9de]'
                        : 'bg-[#161513] border-[#efe9de]/[0.06] text-[#aaa398] hover:text-[#efe9de]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-medium truncate">{song.title}</span>
                      <span className="text-[11px] font-mono text-[#8a847a] shrink-0">
                        {song.difficulty}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#8a847a] truncate mt-0.5">{song.ragaOrOrigin}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[14px] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-[#8a847a]">Speed</span>
              <div className="flex items-center gap-1.5">
                {[
                  { label: '1.0x', val: 1.0 },
                  { label: '1.3x', val: 1.3 },
                ].map((sp) => (
                  <button
                    key={sp.label}
                    type="button"
                    onClick={() => setTileSpeedMultiplier(sp.val)}
                    className={`h-7 px-2.5 rounded-[6px] text-[12px] font-mono border cursor-pointer ${
                      tileSpeedMultiplier === sp.val
                        ? 'bg-[#efe9de] text-[#12110f] border-[#efe9de]'
                        : 'bg-[#161513] border-[#efe9de]/[0.08] text-[#8a847a] hover:text-[#efe9de]'
                    }`}
                  >
                    {sp.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={isPreviewPlaying ? stopPreview : startPreview}
              className={`w-full h-9 px-3 rounded-[8px] border text-[12px] font-medium flex items-center justify-center gap-2 cursor-pointer ${
                isPreviewPlaying
                  ? 'bg-[#4cc38a]/15 border-[#4cc38a]/40 text-[#4cc38a]'
                  : 'bg-[#161513] border-[#efe9de]/[0.08] text-[#efe9de] hover:bg-[#262421]'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>{isPreviewPlaying ? 'Stop demo' : 'Listen to demo'}</span>
            </button>

            <button
              type="button"
              onClick={toggleRhythmBeat}
              className={`w-full h-9 px-3 rounded-[8px] border text-[12px] font-medium flex items-center justify-center gap-2 cursor-pointer ${
                isRhythmBeatActive
                  ? 'bg-[#d4a359] text-[#12110f] border-[#d4a359]'
                  : 'bg-[#161513] border-[#efe9de]/[0.08] text-[#aaa398] hover:text-[#efe9de]'
              }`}
            >
              <Radio className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>{isRhythmBeatActive ? 'Tabla beat on' : 'Add Tabla beat'}</span>
            </button>
          </div>
        </div>

        {/* Right: HUD, Canvas & Touch Pads */}
        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-4 gap-3 text-center">
            <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] p-3 rounded-[10px]">
              <span className="text-[11px] text-[#8a847a] block">Score</span>
              <span className="text-[18px] font-mono text-[#efe9de] tabular-nums">{score}</span>
            </div>
            <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] p-3 rounded-[10px]">
              <span className="text-[11px] text-[#8a847a] block">Combo</span>
              <span className="text-[18px] font-mono text-[#efe9de] tabular-nums">{combo}x</span>
            </div>
            <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] p-3 rounded-[10px]">
              <span className="text-[11px] text-[#8a847a] block">Accuracy</span>
              <span className="text-[18px] font-mono text-[#4cc38a] tabular-nums">{accuracy}%</span>
            </div>
            <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] p-3 rounded-[10px]">
              <span className="text-[11px] text-[#8a847a] block">Timing</span>
              <span className={`text-[14px] font-mono font-medium ${lastJudgement?.color || 'text-[#8a847a]'}`}>
                {lastJudgement?.text || 'Ready'}
              </span>
            </div>
          </div>

          <div className="relative aspect-[4/3] sm:aspect-[16/10] max-h-[420px] rounded-[16px] overflow-hidden bg-[#12110f] border border-[#efe9de]/[0.08]">
            <canvas ref={canvasRef} width={600} height={420} className="w-full h-full block" />

            {gameState === 'idle' && !isPreviewPlaying && (
              <div className="absolute inset-0 bg-[#12110f]/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-4">
                <div className="space-y-1">
                  <h3 className="font-serif text-[28px] text-[#efe9de]">
                    {selectedSong.title}
                  </h3>
                  <p className="text-[13px] text-[#aaa398]">
                    Soundfont: {currentInstrument.name} · Keys D, F, J, K or tap lanes below
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={startGame}
                    className="h-10 px-5 rounded-[10px] bg-[#efe9de] text-[#12110f] text-[13px] font-medium flex items-center gap-2 hover:bg-white cursor-pointer"
                  >
                    <Play className="w-4 h-4 stroke-[1.5]" />
                    <span>Start</span>
                  </button>
                  <button
                    type="button"
                    onClick={startPreview}
                    className="h-10 px-4 rounded-[10px] bg-[#1c1a18] border border-[#efe9de]/[0.08] text-[#efe9de] text-[13px] font-medium flex items-center gap-2 hover:bg-[#262421] cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4 stroke-[1.5]" />
                    <span>Demo</span>
                  </button>
                </div>
              </div>
            )}

            {gameState === 'paused' && (
              <div className="absolute inset-0 bg-[#12110f]/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-4">
                <h3 className="font-serif text-[28px] text-[#efe9de]">Paused</h3>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setGameState('playing')}
                    className="h-9 px-4 rounded-[8px] bg-[#efe9de] text-[#12110f] text-[13px] font-medium cursor-pointer"
                  >
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={startGame}
                    className="h-9 px-4 rounded-[8px] bg-[#1c1a18] border border-[#efe9de]/[0.08] text-[#efe9de] text-[13px] cursor-pointer"
                  >
                    Restart
                  </button>
                </div>
              </div>
            )}

            {gameState === 'gameover' && (
              <div className="absolute inset-0 bg-[#12110f]/92 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-4">
                <div className="space-y-1">
                  <span className="text-[12px] text-[#8a847a]">Completed</span>
                  <h3 className="font-serif text-[34px] text-[#efe9de] tabular-nums">
                    Score {score}
                  </h3>
                  <p className="text-[13px] text-[#aaa398] tabular-nums">
                    Accuracy {accuracy}% · Max combo {maxCombo}x
                  </p>
                </div>
                <button
                  type="button"
                  onClick={startGame}
                  className="h-10 px-5 rounded-[10px] bg-[#efe9de] text-[#12110f] text-[13px] font-medium hover:bg-white cursor-pointer"
                >
                  Play again
                </button>
              </div>
            )}
          </div>

          {/* Touch Pads */}
          <div className="grid grid-cols-4 gap-2.5">
            {[
              { key: 'D', lane: 0, sargam: 'Dheem / Sa' },
              { key: 'F', lane: 1, sargam: 'Ta / Re' },
              { key: 'J', lane: 2, sargam: 'Dare / Ga' },
              { key: 'K', lane: 3, sargam: 'Dani / Pa' },
            ].map((col) => {
              const isTouched = activeLaneTouch[col.lane];
              return (
                <button
                  key={col.key}
                  type="button"
                  onMouseDown={() => handleTileHit(col.lane)}
                  onTouchStart={(e) => {
                    e.preventDefault();
                    handleTileHit(col.lane);
                  }}
                  className={`py-4 rounded-[12px] border text-center transition-colors duration-100 select-none cursor-pointer ${
                    isTouched
                      ? 'bg-[#d4a359] border-[#d4a359] text-[#12110f]'
                      : 'bg-[#1c1a18] hover:bg-[#262421] border-[#efe9de]/[0.08] text-[#efe9de]'
                  }`}
                >
                  <span className="font-mono text-[15px] font-medium block">{col.key}</span>
                  <span className={`text-[11px] block mt-0.5 truncate ${isTouched ? 'text-[#12110f]/80' : 'text-[#8a847a]'}`}>
                    {col.sargam}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
