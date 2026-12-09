import React, { useState, useEffect, useRef } from 'react';
import { Wind, Mic } from 'lucide-react';
import { Instrument } from '../../types';
import { soundEngine } from '../../services/soundEngine';

interface PlayableWindInstrumentProps {
  instrument: Instrument;
}

export const PlayableWindInstrument: React.FC<PlayableWindInstrumentProps> = ({ instrument }) => {
  const [holes, setHoles] = useState<boolean[]>([true, true, true, false, false, false]);
  const [isBlowing, setIsBlowing] = useState<boolean>(false);
  const [isMicActive, setIsMicActive] = useState<boolean>(false);
  const [breathPressure, setBreathPressure] = useState<number>(0);
  const [micPermissionDenied, setMicPermissionDenied] = useState<boolean>(false);

  const audioStreamRef = useRef<MediaStream | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number>(0);
  const activeSoundRef = useRef<{ stop: () => void; bendPitch: (f: number) => void } | null>(null);
  const isBlowingRef = useRef<boolean>(false);

  const holeFrequencies: { [holesCovered: number]: { note: string; freq: number; sargam: string } } = {
    6: { note: 'D4', freq: 293.66, sargam: 'Sa (Shadja)' },
    5: { note: 'E4', freq: 329.63, sargam: 'Re (Rishabha)' },
    4: { note: 'F#4', freq: 369.99, sargam: 'Ga (Gandhara)' },
    3: { note: 'G4', freq: 392.0, sargam: 'Ma (Madhyama)' },
    2: { note: 'A4', freq: 440.0, sargam: 'Pa (Panchama)' },
    1: { note: 'B4', freq: 493.88, sargam: 'Dha (Dhaivata)' },
    0: { note: 'C#5', freq: 554.37, sargam: 'Ni (Nishada)' },
  };

  const coveredCount = holes.filter(Boolean).length;
  const currentPitchInfo = holeFrequencies[coveredCount] || holeFrequencies[3];

  const toggleHole = (index: number) => {
    soundEngine.init();
    setHoles((prev) => {
      const next = [...prev];
      next[index] = !next[index];
      return next;
    });
  };

  const startSound = (velocity: number = 0.9) => {
    soundEngine.init();
    soundEngine.unlockMobileAudio();
    if (!activeSoundRef.current) {
      activeSoundRef.current = soundEngine.playNote(currentPitchInfo.freq, instrument, 15.0, velocity);
    } else {
      activeSoundRef.current.bendPitch(currentPitchInfo.freq);
    }
  };

  const stopSound = () => {
    if (activeSoundRef.current) {
      activeSoundRef.current.stop();
      activeSoundRef.current = null;
    }
  };

  useEffect(() => {
    if (activeSoundRef.current) {
      activeSoundRef.current.bendPitch(currentPitchInfo.freq);
    }
  }, [coveredCount]);

  const startMicBreathSensor = async () => {
    soundEngine.init();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
        video: false,
      });
      audioStreamRef.current = stream;

      const ctx = soundEngine.init();
      const source = ctx.createMediaStreamSource(stream);

      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 600;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.3;

      source.connect(filter);
      filter.connect(analyser);
      micAnalyserRef.current = analyser;

      setIsMicActive(true);
      setMicPermissionDenied(false);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const trackBreathLoop = () => {
        if (!micAnalyserRef.current) return;
        micAnalyserRef.current.getByteFrequencyData(dataArray);

        let energy = 0;
        for (let i = 0; i < dataArray.length; i++) {
          energy += dataArray[i];
        }
        const avg = energy / dataArray.length;
        const normalizedPressure = Math.min(1.0, Math.max(0.0, (avg - 10) / 45));

        setBreathPressure(normalizedPressure);

        if (normalizedPressure > 0.12) {
          if (!isBlowingRef.current) {
            isBlowingRef.current = true;
            setIsBlowing(true);
          }
          startSound(Math.min(1.0, 0.4 + normalizedPressure * 0.8));
        } else if (isBlowingRef.current) {
          isBlowingRef.current = false;
          setIsBlowing(false);
          stopSound();
        }

        animFrameRef.current = requestAnimationFrame(trackBreathLoop);
      };

      trackBreathLoop();
    } catch {
      setMicPermissionDenied(true);
      setIsMicActive(false);
    }
  };

  const stopMicBreathSensor = () => {
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((t) => t.stop());
      audioStreamRef.current = null;
    }
    cancelAnimationFrame(animFrameRef.current);
    micAnalyserRef.current = null;
    setIsMicActive(false);
    setBreathPressure(0);
    setIsBlowing(false);
    isBlowingRef.current = false;
    stopSound();
  };

  useEffect(() => {
    startMicBreathSensor();
    return () => {
      stopMicBreathSensor();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= 6) {
        toggleHole(num - 1);
      } else if (e.key === ' ' && !isMicActive) {
        e.preventDefault();
        setIsBlowing(true);
        startSound(1.0);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ' && !isMicActive) {
        setIsBlowing(false);
        stopSound();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [currentPitchInfo, isMicActive]);

  return (
    <div className="max-w-xl w-full mx-auto">
      <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[16px] p-5 sm:p-6 space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-[#efe9de]/[0.08]">
          <div>
            <h3 className="font-serif text-[24px] text-[#efe9de]">
              {instrument.name}
            </h3>
            <p className="text-[12px] text-[#8a847a]">
              Blow into your microphone or hold Space to sound the column.
            </p>
          </div>

          <span className={`text-[12px] font-mono px-2.5 py-1 rounded-[6px] border ${
            isMicActive
              ? 'bg-[#4cc38a]/10 border-[#4cc38a]/30 text-[#4cc38a]'
              : 'bg-[#161513] border-[#efe9de]/[0.08] text-[#8a847a]'
          }`}>
            {isMicActive ? 'Mic active' : 'Mic muted'}
          </span>
        </div>

        {/* Breath Sensor Panel */}
        <div className="bg-[#161513] border border-[#efe9de]/[0.06] rounded-[12px] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onMouseDown={() => {
                setIsBlowing(true);
                startSound(1.0);
              }}
              onMouseUp={() => {
                setIsBlowing(false);
                stopSound();
              }}
              onMouseLeave={() => {
                if (isBlowing && !isMicActive) {
                  setIsBlowing(false);
                  stopSound();
                }
              }}
              className={`h-12 px-5 rounded-[10px] border text-[13px] font-medium flex items-center gap-2 transition-colors duration-150 cursor-pointer ${
                isBlowing
                  ? 'bg-[#d4a359] text-[#12110f] border-[#d4a359]'
                  : 'bg-[#1c1a18] text-[#efe9de] border-[#efe9de]/[0.08] hover:bg-[#262421]'
              }`}
            >
              <Wind className="w-4 h-4 stroke-[1.5]" />
              <span>{isBlowing ? 'Sounding' : 'Hold to blow'}</span>
            </button>

            <div className="text-right">
              <span className="text-[11px] text-[#8a847a] block">Airflow</span>
              <span className="text-[18px] font-mono text-[#efe9de] tabular-nums">
                {Math.round(breathPressure * 100)}%
              </span>
            </div>
          </div>

          <div className="w-full h-1.5 bg-[#12110f] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#d4a359] transition-[width] duration-75"
              style={{ width: `${Math.min(100, Math.max(isBlowing ? 20 : 0, breathPressure * 100))}%` }}
            />
          </div>

          {!isMicActive ? (
            <button
              type="button"
              onClick={startMicBreathSensor}
              className="w-full h-9 rounded-[8px] bg-[#efe9de] text-[#12110f] text-[12px] font-medium flex items-center justify-center gap-2 hover:bg-white cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>Enable microphone breath input</span>
            </button>
          ) : (
            <div className="flex items-center justify-between text-[12px] text-[#8a847a]">
              <span>Listening for breath input</span>
              <button
                type="button"
                onClick={stopMicBreathSensor}
                className="text-[#aaa398] hover:text-[#efe9de] cursor-pointer"
              >
                Mute mic
              </button>
            </div>
          )}

          {micPermissionDenied && (
            <p className="text-[12px] text-[#d4a359]">
              Microphone access was declined. Use the Hold to blow button or Spacebar instead.
            </p>
          )}
        </div>

        {/* Finger Holes */}
        <div className="flex flex-col items-center space-y-3">
          <span className="text-[12px] text-[#8a847a]">
            Finger holes (tap or press 1 through 6)
          </span>
          <div className="w-20 py-4 bg-[#12110f] border border-[#efe9de]/[0.08] rounded-[24px] flex flex-col items-center gap-3">
            {holes.map((isCovered, index) => (
              <button
                key={index}
                type="button"
                onClick={() => toggleHole(index)}
                className={`w-10 h-10 rounded-full border text-[12px] font-mono transition-colors duration-150 cursor-pointer ${
                  isCovered
                    ? 'bg-[#efe9de] border-[#efe9de] text-[#12110f] font-medium'
                    : 'bg-[#161513] border-[#efe9de]/25 text-[#8a847a] hover:border-[#efe9de]/50'
                }`}
              >
                {index + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Active Note Footer */}
        <div className="pt-4 border-t border-[#efe9de]/[0.08] flex items-center justify-between text-[13px]">
          <div>
            <span className="text-[11px] text-[#8a847a] block">Active note</span>
            <span className="font-mono text-[#efe9de]">
              {currentPitchInfo.note} · {currentPitchInfo.sargam}
            </span>
          </div>
          <div className="text-right font-mono text-[#aaa398] tabular-nums">
            {coveredCount} / 6 closed
          </div>
        </div>
      </div>
    </div>
  );
};
