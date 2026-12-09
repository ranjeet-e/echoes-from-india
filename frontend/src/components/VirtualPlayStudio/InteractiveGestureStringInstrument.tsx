import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Camera, CameraOff, Volume2, Radio } from 'lucide-react';
import { Instrument } from '../../types';
import { HISTORICAL_INSTRUMENTS } from '../../data/instrumentsData';
import { karplusEngine, RAGA_SCALES, RagaScale } from '../../services/KarplusStrongEngine';
import { StringPhysics, PluckEvent } from '../../services/StringPhysics';
import { HandTracker, TrackedHandPoint } from '../../services/HandTracker';

interface InteractiveGestureStringInstrumentProps {
  instrument: Instrument;
  onNavigate?: (tab: any) => void;
  onSelectInstrument?: (inst: Instrument) => void;
}

export const InteractiveGestureStringInstrument: React.FC<InteractiveGestureStringInstrumentProps> = ({
  instrument,
  onSelectInstrument,
}) => {
  const [selectedInst, setSelectedInst] = useState<Instrument>(instrument);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [trackingStatus, setTrackingStatus] = useState<'ready' | 'loading' | 'tracking' | 'error' | 'no_hand'>('ready');
  const [fps, setFps] = useState<number>(0);
  const [isAudioReady, setIsAudioReady] = useState<boolean>(() => karplusEngine.isReady());
  const [isDroneOn, setIsDroneOn] = useState<boolean>(() => karplusEngine.isDroneActive());
  const [selectedRaga, setSelectedRaga] = useState<RagaScale>(RAGA_SCALES[0]);
  const [sensitivity, setSensitivity] = useState<number>(1.2);
  const [fretModulation, setFretModulation] = useState<boolean>(true);
  const [lastPluckInfo, setLastPluckInfo] = useState<PluckEvent | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const physicsRef = useRef<StringPhysics | null>(null);
  const trackerRef = useRef<HandTracker | null>(null);
  const latestTrackedPointRef = useRef<TrackedHandPoint | null>(null);
  const animFrameIdRef = useRef<number>(0);

  useEffect(() => {
    setSelectedInst(instrument);
    if (physicsRef.current) {
      physicsRef.current.setInstrument(instrument);
    }
  }, [instrument]);

  useEffect(() => {
    const initialWidth = containerRef.current?.clientWidth || 800;
    const initialHeight = Math.min(520, Math.max(380, window.innerHeight * 0.5));

    const physics = new StringPhysics(initialWidth, initialHeight, selectedInst);
    physics.sensitivity = sensitivity;
    physics.fretModulationEnabled = fretModulation;
    physics.setPluckCallback((event) => {
      setLastPluckInfo(event);
    });

    physicsRef.current = physics;

    return () => {
      if (trackerRef.current) trackerRef.current.stop();
    };
  }, []);

  useEffect(() => {
    if (physicsRef.current) {
      physicsRef.current.sensitivity = sensitivity;
      physicsRef.current.fretModulationEnabled = fretModulation;
    }
  }, [sensitivity, fretModulation]);

  const handleInstrumentChange = (instId: string) => {
    const found = HISTORICAL_INSTRUMENTS.find((i) => i.id === instId);
    if (found) {
      setSelectedInst(found);
      if (physicsRef.current) {
        physicsRef.current.setInstrument(found);
      }
      if (onSelectInstrument) {
        onSelectInstrument(found);
      }
    }
  };

  const handleEnableAudio = () => {
    karplusEngine.init();
    setIsAudioReady(true);
  };

  const handleToggleDrone = () => {
    const active = karplusEngine.toggleTanpuraDrone(130.81);
    setIsDroneOn(active);
  };

  const toggleCamera = async () => {
    handleEnableAudio();

    if (isCameraActive) {
      if (trackerRef.current) {
        trackerRef.current.stop();
        trackerRef.current = null;
      }
      setIsCameraActive(false);
      setTrackingStatus('ready');
      latestTrackedPointRef.current = null;
    } else {
      if (!videoRef.current || !canvasRef.current) return;

      const tracker = new HandTracker({
        onPointUpdate: (point) => {
          latestTrackedPointRef.current = point;
          if (point && physicsRef.current) {
            physicsRef.current.processTrackingPoint(point.x, point.y, point.timestamp);
          }
        },
        onFpsUpdate: (val) => setFps(val),
        onStatusChange: (status) => setTrackingStatus(status),
      });

      tracker.setDimensions(canvasRef.current.width, canvasRef.current.height);
      trackerRef.current = tracker;

      const started = await tracker.start(videoRef.current);
      setIsCameraActive(started);
    }
  };

  const handleResize = useCallback(() => {
    if (!containerRef.current || !canvasRef.current) return;
    const w = containerRef.current.clientWidth;
    const h = Math.min(520, Math.max(380, Math.round(w * 0.6)));

    canvasRef.current.width = w;
    canvasRef.current.height = h;

    if (physicsRef.current) {
      physicsRef.current.updateDimensions(w, h);
    }
    if (trackerRef.current) {
      trackerRef.current.setDimensions(w, h);
    }
  }, []);

  useEffect(() => {
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [handleResize]);

  useEffect(() => {
    let lastTime = performance.now();

    const loop = (currentTime: number) => {
      const dt = Math.min(0.1, (currentTime - lastTime) / 1000);
      lastTime = currentTime;

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          if (!isCameraActive) {
            ctx.fillStyle = '#12110f';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }

          if (physicsRef.current) {
            physicsRef.current.render(ctx, dt);
          }

          if (isCameraActive && trackerRef.current) {
            trackerRef.current.renderReticle(ctx, latestTrackedPointRef.current);
          }
        }
      }

      animFrameIdRef.current = requestAnimationFrame(loop);
    };

    animFrameIdRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animFrameIdRef.current);
  }, [isCameraActive]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    handleEnableAudio();
    if (isCameraActive) return;

    const canvas = canvasRef.current;
    if (!canvas || !physicsRef.current) return;

    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;

    physicsRef.current.processTrackingPoint(x, y, performance.now());
  };

  const getPhysicalAcousticDescription = (instId: string) => {
    switch (instId) {
      case 'yazh':
        return 'Silk string damping · Jackfruit resonator (185 Hz) · Parchment attack';
      case 'rudra-veena':
        return 'Dual bottle-gourd cavity (95 Hz) · Wide bone jivari overtone dispersion';
      case 'mayuri-veena':
        return 'Sympathetic tarab resonance · Bowed slip-stick friction';
      case 'kinnera':
        return 'Tri-cavity gourd formant (160 Hz) · Beeswax fret contact buzz';
      case 'morchang':
        return 'Spring-steel lamella · Oral cavity formant filters';
      case 'jal-tarang':
        return 'Multi-modal ceramic chime · Water-damped viscous resonance';
      case 'pakhawaj':
        return 'Wheat-dough bass slide · Syahi Bessel harmonic modes';
      case 'ravanahatha':
        return 'Coconut spike fiddle · Nasal bowed friction';
      case 'pena':
        return 'Coconut membrane fiddle · Bamboo spike resonator';
      case 'algoza':
      case 'nagfani':
        return 'Cylindrical aerophone waveguide · Breath and lip-reed harmonics';
      case 'pinaka-veena':
        return 'Bowed monochord · Flexible stave and bottom gourd (145 Hz)';
      default:
        return 'Jivari flat-bridge overtones · Resonant body filter';
    }
  };

  return (
    <div className="max-w-4xl w-full mx-auto">
      <video ref={videoRef} playsInline muted autoPlay className="hidden" />

      <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[16px] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#efe9de]/[0.08]">
          <div>
            <h2 className="font-serif text-[26px] text-[#efe9de]">
              {selectedInst.name} hand tracking
            </h2>
            <p className="text-[13px] text-[#aaa398] max-w-xl mt-0.5">
              Pluck in the air using your webcam fingertip or drag directly across the strings.
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <button
              type="button"
              onClick={toggleCamera}
              className={`h-9 px-3.5 rounded-[8px] text-[12px] font-medium flex items-center gap-2 transition-colors duration-150 cursor-pointer ${
                isCameraActive
                  ? 'bg-[#4cc38a] text-[#12110f]'
                  : 'bg-[#efe9de] text-[#12110f] hover:bg-white'
              }`}
            >
              {isCameraActive ? <Camera className="w-4 h-4 stroke-[1.5]" /> : <CameraOff className="w-4 h-4 stroke-[1.5]" />}
              <span>{isCameraActive ? 'Camera active' : 'Enable webcam'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleDrone}
              className={`h-9 px-3.5 rounded-[8px] text-[12px] font-medium flex items-center gap-2 border transition-colors duration-150 cursor-pointer ${
                isDroneOn
                  ? 'bg-[#d4a359] text-[#12110f] border-[#d4a359]'
                  : 'bg-[#161513] text-[#aaa398] border-[#efe9de]/[0.08] hover:text-[#efe9de]'
              }`}
            >
              <Radio className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>Tanpura</span>
            </button>
          </div>
        </div>

        {/* Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] bg-[#161513] px-3.5 py-2.5 rounded-[10px] border border-[#efe9de]/[0.06]">
          <span className="text-[#aaa398] truncate">
            {getPhysicalAcousticDescription(selectedInst.id)}
          </span>

          <div className="flex items-center gap-3 font-mono text-[11px] shrink-0">
            <span className="text-[#efe9de]">
              {!isCameraActive
                ? 'Pointer mode'
                : trackingStatus === 'tracking'
                ? `Tracking · ${fps} fps`
                : trackingStatus === 'loading'
                ? 'Loading tracker'
                : 'Waiting for hand'}
            </span>

            {lastPluckInfo && (
              <span className="text-[#d4a359] tabular-nums">
                {lastPluckInfo.noteName} ({lastPluckInfo.frequency} Hz)
              </span>
            )}
          </div>
        </div>

        {/* Interactive Canvas */}
        <div
          ref={containerRef}
          className="relative w-full rounded-[12px] overflow-hidden border border-[#efe9de]/[0.08] bg-[#12110f] flex items-center justify-center"
          style={{ minHeight: '380px' }}
        >
          {isCameraActive && (
            <div className="absolute inset-0 pointer-events-none opacity-35">
              <video
                ref={(el) => {
                  if (el && videoRef.current && videoRef.current.srcObject) {
                    el.srcObject = videoRef.current.srcObject;
                  }
                }}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover -scale-x-100"
              />
            </div>
          )}

          <canvas
            ref={canvasRef}
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerMove}
            className="relative z-10 w-full h-full cursor-crosshair"
          />

          {!isAudioReady && (
            <div className="absolute inset-0 z-30 bg-[#12110f]/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-3">
              <Volume2 className="w-7 h-7 text-[#efe9de] stroke-[1.5]" />
              <p className="text-[14px] text-[#efe9de]">
                Initialize acoustic engine to hear strings
              </p>
              <button
                type="button"
                onClick={handleEnableAudio}
                className="h-9 px-4 rounded-[8px] bg-[#efe9de] text-[#12110f] text-[13px] font-medium hover:bg-white cursor-pointer"
              >
                Start audio
              </button>
            </div>
          )}

          <div className="absolute bottom-2.5 inset-x-3 z-20 flex items-center justify-between text-[11px] font-mono text-[#8a847a] pointer-events-none">
            <span>
              {isCameraActive ? 'Move fingertip across strings' : 'Drag across strings to pluck'}
            </span>
            <span className="hidden sm:inline">Vertical position shapes pitch</span>
          </div>
        </div>

        {/* Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-[#161513] p-3 rounded-[10px] border border-[#efe9de]/[0.06] space-y-1.5">
            <span className="text-[11px] text-[#8a847a] block">Instrument</span>
            <select
              value={selectedInst.id}
              onChange={(e) => handleInstrumentChange(e.target.value)}
              className="w-full bg-[#12110f] border border-[#efe9de]/[0.08] text-[#efe9de] text-[12px] rounded-[6px] px-2.5 h-8 outline-none cursor-pointer"
            >
              {HISTORICAL_INSTRUMENTS.map((inst) => (
                <option key={inst.id} value={inst.id} className="bg-[#12110f]">
                  {inst.name}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-[#161513] p-3 rounded-[10px] border border-[#efe9de]/[0.06] space-y-1.5">
            <span className="text-[11px] text-[#8a847a] block">Raga scale</span>
            <select
              value={selectedRaga.id}
              onChange={(e) => {
                const found = RAGA_SCALES.find((r) => r.id === e.target.value);
                if (found) setSelectedRaga(found);
              }}
              className="w-full bg-[#12110f] border border-[#efe9de]/[0.08] text-[#efe9de] text-[12px] rounded-[6px] px-2.5 h-8 outline-none cursor-pointer"
            >
              {RAGA_SCALES.map((r) => (
                <option key={r.id} value={r.id} className="bg-[#12110f]">
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-[#161513] p-3 rounded-[10px] border border-[#efe9de]/[0.06] space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-[#8a847a]">
              <span>Sensitivity</span>
              <span className="text-[#efe9de] font-mono tabular-nums">{sensitivity.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="2.5"
              step="0.1"
              value={sensitivity}
              onChange={(e) => setSensitivity(parseFloat(e.target.value))}
              className="w-full h-1 bg-[#262421] rounded-full appearance-none cursor-pointer accent-[#d4a359]"
            />
          </div>

          <div className="bg-[#161513] p-3 rounded-[10px] border border-[#efe9de]/[0.06] flex flex-col justify-between">
            <span className="text-[11px] text-[#8a847a] block">Microtonal frets</span>
            <button
              type="button"
              onClick={() => setFretModulation(!fretModulation)}
              className={`w-full h-8 rounded-[6px] text-[12px] font-medium border transition-colors duration-150 cursor-pointer ${
                fretModulation
                  ? 'bg-[#262421] text-[#efe9de] border-[#d4a359]/40'
                  : 'bg-[#12110f] text-[#8a847a] border-[#efe9de]/[0.08]'
              }`}
            >
              {fretModulation ? 'Fret stops active' : 'Open strings'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
