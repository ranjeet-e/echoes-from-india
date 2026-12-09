import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  Camera,
  Music2,
  BookOpen,
  Gamepad2,
  Check,
  RefreshCw,
  X,
  ArrowRight,
  SlidersHorizontal,
  Volume2,
  Key,
} from 'lucide-react';
import { HISTORICAL_INSTRUMENTS } from '../../data/instrumentsData';
import { GeminiVisionService } from '../../services/geminiVisionService';
import { ApiClient } from '../../services/api';
import { soundEngine } from '../../services/soundEngine';
import { Instrument, VisionDetectionResult } from '../../types';
import { ActiveTab } from '../Navbar';

interface VisionScannerProps {
  onInstrumentIdentified: (inst: Instrument) => void;
  onNavigate: (tab: ActiveTab) => void;
  selectedInstrument: Instrument;
}

export const VisionScanner: React.FC<VisionScannerProps> = ({
  onInstrumentIdentified,
  onNavigate,
  selectedInstrument,
}) => {
  const [selectedImage, setSelectedImage] = useState<string>(selectedInstrument.image);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [detectionResult, setDetectionResult] = useState<VisionDetectionResult | null>(null);
  const [activeFeatureBox, setActiveFeatureBox] = useState<number | null>(null);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [confirmedMsg, setConfirmedMsg] = useState<string | null>(null);
  const [isAuditioning, setIsAuditioning] = useState(false);

  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState(() => GeminiVisionService.getApiKey());
  const [hasGemini, setHasGemini] = useState(() => GeminiVisionService.hasApiKey());

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const sampleArtifacts = [
    {
      id: 'yazh',
      title: 'Amaravati Yazh',
      subtitle: '2nd c. BCE harp',
      image:
        'https://upload.wikimedia.org/wikipedia/commons/b/bf/2024-03-22_Burmis_Swam%2C_Villadi_Yaaz%2C_Villadi_Naadmandal_in_Raja_Dinkar_Kelkar_Museum%2C_Pune.jpg?utm_source=en.wikipedia.org&utm_campaign=index&utm_content=original',
    },
    {
      id: 'rudra-veena',
      title: 'Rudra Veena',
      subtitle: 'Twin gourd chordophone',
      image:
        'https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/Rudra_Vina_MIM_Brussels.jpg/800px-Rudra_Vina_MIM_Brussels.jpg',
    },
    {
      id: 'pena',
      title: 'Meitei Pena',
      subtitle: 'Sacred lute',
      image: '/instruments/pena.jpg',
    },
    {
      id: 'nagfani',
      title: 'Nagfani',
      subtitle: 'Serpentine brass horn',
      image:
        'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/01234_SerpentineHorn_001.jpeg/800px-01234_SerpentineHorn_001.jpeg',
    },
    {
      id: 'shankha',
      title: 'Shankha',
      subtitle: 'Conch aerophone',
      image: '/instruments/shankha.jpg',
    },
    {
      id: 'jal-tarang',
      title: 'Jal Tarang',
      subtitle: 'Porcelain water chimes',
      image: '/instruments/jal-tarang.jpg',
    },
    {
      id: 'algoza',
      title: 'Algoza',
      subtitle: 'Twin flutes',
      image: '/instruments/algoza.jpg',
    },
    {
      id: 'ravanahatha',
      title: 'Ravanahatha',
      subtitle: 'Bowed monochord',
      image: 'https://images.indianexpress.com/2026/07/Ravanhatha.png?w=350',
    },
    {
      id: 'pakhawaj',
      title: 'Pakhawaj',
      subtitle: 'Double-head drum',
      image: '/instruments/pakhawaj.jpg',
    },
  ];

  useEffect(() => {
    runScanPipeline(selectedInstrument.image, selectedInstrument.id);
  }, []);

  const handleSaveApiKey = () => {
    GeminiVisionService.setApiKey(apiKeyInput);
    setHasGemini(Boolean(apiKeyInput.trim()));
    setIsSettingsOpen(false);
    runScanPipeline(selectedImage);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const resultUrl = reader.result as string;
        setSelectedImage(resultUrl);
        runScanPipeline(resultUrl, undefined, file.name);
      };
      reader.readAsDataURL(file);
    }
  };

  const runScanPipeline = async (imageUrl: string, forcedId?: string, fileName?: string) => {
    setIsScanning(true);
    setIsConfirmed(false);
    setConfirmedMsg(null);
    setScanProgress(30);

    const t1 = setTimeout(() => setScanProgress(70), 180);

    try {
      const result = await ApiClient.classifyImage(imageUrl, forcedId, fileName);
      clearTimeout(t1);
      setScanProgress(100);

      setTimeout(() => {
        setIsScanning(false);
        setDetectionResult(result);
        onInstrumentIdentified(result.instrument);
      }, 150);
    } catch (err) {
      clearTimeout(t1);
      console.error('Scan error:', err);
      setIsScanning(false);
    }
  };

  const handleAuditionMatched = () => {
    if (!detectionResult || isAuditioning) return;
    const inst = detectionResult.instrument;
    soundEngine.init();
    soundEngine.unlockMobileAudio();
    setIsAuditioning(true);

    const notes = inst.playInterface.notes;
    if (notes && notes.length > 0) {
      notes.slice(0, 4).forEach((note, idx) => {
        setTimeout(() => {
          soundEngine.playNote(note.frequency, inst, 1.0, 0.9);
          if (idx === Math.min(3, notes.length - 1)) {
            setTimeout(() => setIsAuditioning(false), 900);
          }
        }, idx * 240);
      });
    } else if (inst.playInterface.bols && inst.playInterface.bols.length > 0) {
      inst.playInterface.bols.slice(0, 3).forEach((bol, idx) => {
        setTimeout(() => {
          soundEngine.playBol(bol.name, bol.pitch, bol.decay, bol.head);
          if (idx === Math.min(2, inst.playInterface.bols!.length - 1)) {
            setTimeout(() => setIsAuditioning(false), 900);
          }
        }, idx * 280);
      });
    } else {
      setIsAuditioning(false);
    }
  };

  const handleConfirmClassification = async (confirmedInstId: string) => {
    if (!detectionResult) return;
    setIsConfirming(true);
    try {
      await ApiClient.confirmVisionClassification({
        imageDataUrl: selectedImage,
        predictedId: detectionResult.instrument.id,
        confirmedId: confirmedInstId,
        userCorrected: confirmedInstId !== detectionResult.instrument.id,
        confidenceScore: detectionResult.similarity_score || detectionResult.confidence / 100,
      });
      setIsConfirmed(true);
      setConfirmedMsg('Confirmed and added to reference index');
    } catch {
      setIsConfirmed(true);
      setConfirmedMsg('Match recorded locally');
    } finally {
      setIsConfirming(false);
    }
  };

  const startCamera = async () => {
    setIsCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setIsCameraOpen(false);
      cameraInputRef.current?.click();
    }
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setSelectedImage(dataUrl);
        stopCamera();
        runScanPipeline(dataUrl);
      }
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraOpen(false);
  };

  const handleSelectSample = (sample: (typeof sampleArtifacts)[0]) => {
    setSelectedImage(sample.image);
    runScanPipeline(sample.image, sample.id);
  };

  return (
    <div className="space-y-8">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileUpload}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileUpload}
      />

      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="font-serif text-[28px] sm:text-[34px] leading-[1.15] text-[#efe9de]">
            Identify a museum instrument
          </h2>
          <p className="text-[14px] text-[#aaa398] max-w-2xl">
            Upload a photograph or capture an exhibit to match its closest historical acoustic profile.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-10 px-4 rounded-[10px] bg-[#efe9de] text-[#12110f] text-[13px] font-medium flex items-center gap-2 hover:bg-white transition-colors duration-150 cursor-pointer"
          >
            <Upload className="w-4 h-4 stroke-[1.5]" />
            <span>Upload photo</span>
          </button>

          <button
            type="button"
            onClick={startCamera}
            className="h-10 px-4 rounded-[10px] bg-[#1c1a18] border border-[#efe9de]/[0.08] text-[#efe9de] text-[13px] font-medium flex items-center gap-2 hover:bg-[#262421] transition-colors duration-150 cursor-pointer"
          >
            <Camera className="w-4 h-4 stroke-[1.5]" />
            <span>Camera</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="h-10 px-3.5 rounded-[10px] bg-[#1c1a18] border border-[#efe9de]/[0.08] text-[#aaa398] hover:text-[#efe9de] text-[13px] flex items-center gap-2 transition-colors duration-150 cursor-pointer"
            title="Configure vision engine"
          >
            <SlidersHorizontal className="w-4 h-4 stroke-[1.5]" />
            <span className="hidden sm:inline">{hasGemini ? 'Gemini Vision' : 'Local Index'}</span>
          </button>
        </div>
      </div>

      {/* Vision Engine Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#1c1a18] border border-[#efe9de]/10 rounded-[16px] p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#efe9de]/[0.08]">
              <h3 className="text-[16px] font-medium text-[#efe9de]">Vision engine</h3>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="p-1.5 rounded-lg text-[#8a847a] hover:text-[#efe9de] hover:bg-[#262421] cursor-pointer"
              >
                <X className="w-4 h-4 stroke-[1.5]" />
              </button>
            </div>

            <div className="space-y-4 text-[13px] text-[#aaa398]">
              <p>
                By default, Echoes of India matches specimens offline against the 193-sample reference index. Add a Gemini API key to enable multimodal vision classification for worn or partial carvings.
              </p>

              <div className="space-y-2">
                <label className="text-[12px] text-[#8a847a] block">
                  Gemini API key (optional)
                </label>
                <div className="flex items-center gap-2 bg-[#12110f] border border-[#efe9de]/[0.08] rounded-[8px] px-3 h-10">
                  <Key className="w-4 h-4 text-[#8a847a] shrink-0 stroke-[1.5]" />
                  <input
                    type="password"
                    placeholder="Paste API key"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    className="flex-1 bg-transparent text-[13px] text-[#efe9de] outline-none font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#efe9de]/[0.08]">
              <button
                type="button"
                onClick={() => {
                  setApiKeyInput('');
                  GeminiVisionService.setApiKey('');
                  setHasGemini(false);
                  setIsSettingsOpen(false);
                  runScanPipeline(selectedImage);
                }}
                className="h-9 px-3.5 rounded-[8px] text-[13px] text-[#8a847a] hover:text-[#efe9de] cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleSaveApiKey}
                className="h-9 px-4 rounded-[8px] bg-[#efe9de] text-[#12110f] text-[13px] font-medium hover:bg-white cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Camera Viewfinder */}
      {isCameraOpen && (
        <div className="fixed inset-0 z-50 bg-[#12110f] flex flex-col justify-between overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/75 pointer-events-none" />

          <div className="relative z-10 p-4 sm:p-6 flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#efe9de] bg-[#12110f]/80 px-3.5 py-1.5 rounded-lg border border-[#efe9de]/10">
              Align exhibit inside frame
            </span>
            <button
              type="button"
              onClick={stopCamera}
              className="p-2.5 rounded-lg bg-[#12110f]/80 text-[#efe9de] border border-[#efe9de]/15 hover:bg-[#262421] cursor-pointer"
            >
              <X className="w-5 h-5 stroke-[1.5]" />
            </button>
          </div>

          <div className="relative z-10 inset-x-0 flex items-center justify-center px-6 pointer-events-none">
            <div className="w-full max-w-md aspect-[4/3] rounded-[16px] border border-[#efe9de]/50" />
          </div>

          <div className="relative z-10 p-6 sm:p-8 flex items-center justify-center gap-8">
            <button
              type="button"
              onClick={() => {
                stopCamera();
                fileInputRef.current?.click();
              }}
              className="p-3 rounded-lg bg-[#12110f]/80 border border-[#efe9de]/15 text-[#efe9de] cursor-pointer"
            >
              <Upload className="w-5 h-5 stroke-[1.5]" />
            </button>

            <button
              type="button"
              onClick={capturePhoto}
              aria-label="Capture photo"
              className="w-16 h-16 rounded-full bg-[#efe9de] p-1 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <div className="w-full h-full rounded-full border-2 border-[#12110f]" />
            </button>

            <button
              type="button"
              onClick={stopCamera}
              className="p-3 rounded-lg bg-[#12110f]/80 border border-[#efe9de]/15 text-[#efe9de] cursor-pointer"
            >
              <X className="w-5 h-5 stroke-[1.5]" />
            </button>
          </div>
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left: Specimen Viewfinder + Horizontal Sample Shelf */}
        <div className="lg:col-span-7 space-y-6">
          <div className="relative aspect-[4/3] rounded-[16px] overflow-hidden bg-[#12110f] border border-[#efe9de]/[0.08] flex items-center justify-center">
            {selectedImage ? (
              <>
                <img
                  src={selectedImage}
                  alt="Selected instrument specimen"
                  className="w-full h-full object-contain p-3"
                />

                {isScanning && (
                  <div className="absolute inset-0 bg-[#12110f]/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-4">
                    <p className="text-[15px] font-medium text-[#efe9de]">
                      Matching specimen geometry
                    </p>
                    <div className="w-48 bg-[#262421] rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-[#d4a359] h-full transition-[width] duration-200"
                        style={{ width: `${scanProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {!isScanning && detectionResult && (
                  <div className="absolute inset-0 pointer-events-none">
                    {detectionResult.detectedFeatures.map((feat, idx) => {
                      if (!feat.box) return null;
                      const [x, y, w, h] = feat.box;
                      const isHovered = activeFeatureBox === idx;
                      return (
                        <div
                          key={idx}
                          className={`absolute border transition-colors duration-150 ${
                            isHovered
                              ? 'border-[#d4a359] bg-[#d4a359]/15'
                              : 'border-[#efe9de]/40 bg-[#efe9de]/5'
                          }`}
                          style={{
                            left: `${x}%`,
                            top: `${y}%`,
                            width: `${w}%`,
                            height: `${h}%`,
                          }}
                        >
                          <span className="absolute -top-5 left-0 bg-[#12110f]/90 border border-[#efe9de]/15 text-[#efe9de] text-[10px] font-mono px-1.5 py-0.5 rounded whitespace-nowrap tabular-nums">
                            {feat.feature} ({Math.round(feat.confidence * 100)}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {!isScanning && (
                  <button
                    type="button"
                    onClick={() => runScanPipeline(selectedImage)}
                    className="absolute bottom-3 right-3 h-8 px-3 rounded-[8px] bg-[#161513]/90 border border-[#efe9de]/15 text-[#efe9de] text-[12px] font-medium flex items-center gap-1.5 hover:bg-[#262421] transition-colors duration-150 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 stroke-[1.5]" />
                    <span>Re-analyze</span>
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-center p-8 space-y-2 cursor-pointer"
              >
                <Upload className="w-6 h-6 text-[#8a847a] mx-auto stroke-[1.5]" />
                <p className="text-[14px] font-medium text-[#efe9de]">
                  Upload an exhibit photograph
                </p>
                <p className="text-[12px] text-[#8a847a]">
                  Museum artifacts, stone reliefs, or manuscripts
                </p>
              </button>
            )}
          </div>

          {/* Curated Museum Specimens Shelf */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-medium text-[#efe9de]">
                Try a museum specimen
              </h3>
              <span className="text-[12px] text-[#8a847a]">
                Select to identify and hear
              </span>
            </div>

            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {sampleArtifacts.map((sample) => {
                const active = detectionResult?.instrument.id === sample.id;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleSelectSample(sample)}
                    className={`shrink-0 w-[148px] rounded-[12px] border p-2 text-left transition-colors duration-150 cursor-pointer ${
                      active
                        ? 'bg-[#262421] border-[#d4a359]/60'
                        : 'bg-[#1c1a18] border-[#efe9de]/[0.08] hover:bg-[#262421]'
                    }`}
                  >
                    <div className="aspect-[4/3] rounded-[6px] overflow-hidden bg-[#12110f] mb-2">
                      <img
                        src={sample.image}
                        alt={sample.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="text-[12px] font-medium text-[#efe9de] truncate">
                      {sample.title}
                    </p>
                    <p className="text-[11px] text-[#8a847a] truncate">
                      {sample.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Matched Instrument Card & Direct Actions */}
        <div className="lg:col-span-5">
          {detectionResult ? (
            <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[16px] p-5 sm:p-6 space-y-6">
              {/* Match Header */}
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#efe9de]/[0.08]">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-[12px] text-[#4cc38a] font-medium">
                    <Check className="w-3.5 h-3.5 stroke-[1.5]" />
                    <span>Closest acoustic match</span>
                  </div>
                  <h3 className="font-serif text-[30px] leading-[1.1] text-[#efe9de]">
                    {detectionResult.instrument.name}
                  </h3>
                  <p className="text-[13px] text-[#aaa398]">
                    {detectionResult.instrument.sanskritName}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[11px] text-[#8a847a] block">Confidence</span>
                  <span className="text-[22px] font-mono font-medium text-[#efe9de] tabular-nums">
                    {detectionResult.confidence}%
                  </span>
                </div>
              </div>

              {/* Manual Switcher */}
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="instrument-switch" className="text-[12px] text-[#8a847a]">
                  Instrument profile
                </label>
                <select
                  id="instrument-switch"
                  value={detectionResult.instrument.id}
                  onChange={(e) => {
                    const targetInst = HISTORICAL_INSTRUMENTS.find((i) => i.id === e.target.value);
                    if (targetInst) {
                      setSelectedImage(targetInst.image);
                      runScanPipeline(targetInst.image, targetInst.id);
                    }
                  }}
                  className="bg-[#12110f] border border-[#efe9de]/[0.08] text-[#efe9de] text-[13px] rounded-[8px] px-3 h-9 outline-none focus:border-[#d4a359] cursor-pointer max-w-[240px]"
                >
                  {HISTORICAL_INSTRUMENTS.map((inst) => (
                    <option key={inst.id} value={inst.id} className="bg-[#12110f]">
                      {inst.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Primary Actions: Hear Sound, Play Studio, Play Game */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleAuditionMatched}
                  className="w-full h-11 px-4 rounded-[10px] bg-[#d4a359] text-[#12110f] text-[14px] font-medium flex items-center justify-between hover:brightness-105 active:scale-[0.99] transition-all duration-150 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Volume2 className="w-4 h-4 stroke-[1.5]" />
                    <span>{isAuditioning ? 'Playing reconstructed scale' : 'Hear nearest reconstructed sound'}</span>
                  </span>
                  <ArrowRight className="w-4 h-4 stroke-[1.5]" />
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onInstrumentIdentified(detectionResult.instrument);
                      onNavigate('studio');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="h-10 px-3 rounded-[10px] bg-[#efe9de] text-[#12110f] text-[13px] font-medium flex items-center justify-center gap-2 hover:bg-white cursor-pointer"
                  >
                    <Music2 className="w-4 h-4 stroke-[1.5]" />
                    <span>Play in Studio</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onInstrumentIdentified(detectionResult.instrument);
                      onNavigate('game');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="h-10 px-3 rounded-[10px] bg-[#262421] border border-[#efe9de]/[0.08] text-[#efe9de] text-[13px] font-medium flex items-center justify-center gap-2 hover:bg-[#2f2c28] cursor-pointer"
                  >
                    <Gamepad2 className="w-4 h-4 stroke-[1.5]" />
                    <span>Play Game</span>
                  </button>
                </div>
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-2 gap-3 text-[13px]">
                <div className="bg-[#161513] p-3 rounded-[10px] border border-[#efe9de]/[0.06]">
                  <span className="text-[11px] text-[#8a847a] block">Classification</span>
                  <span className="text-[#efe9de] font-medium truncate block mt-0.5">
                    {detectionResult.instrument.categoryLabel.split('(')[0].trim()}
                  </span>
                </div>

                <div className="bg-[#161513] p-3 rounded-[10px] border border-[#efe9de]/[0.06]">
                  <span className="text-[11px] text-[#8a847a] block">Historical era</span>
                  <span className="text-[#efe9de] font-medium truncate block mt-0.5">
                    {detectionResult.instrument.century}
                  </span>
                </div>

                <div className="bg-[#161513] p-3 rounded-[10px] border border-[#efe9de]/[0.06]">
                  <span className="text-[11px] text-[#8a847a] block">Exhibited at</span>
                  <span
                    className="text-[#efe9de] font-medium truncate block mt-0.5"
                    title={detectionResult.instrument.museums?.join(', ')}
                  >
                    {detectionResult.instrument.museums?.length
                      ? detectionResult.instrument.museums[0]
                      : detectionResult.instrument.region}
                  </span>
                </div>

                <div className="bg-[#161513] p-3 rounded-[10px] border border-[#efe9de]/[0.06]">
                  <span className="text-[11px] text-[#8a847a] block">Status</span>
                  <span className="text-[#efe9de] font-medium capitalize block mt-0.5">
                    {detectionResult.instrument.status}
                  </span>
                </div>
              </div>

              {/* Top Candidate Matches */}
              {detectionResult.top_matches && detectionResult.top_matches.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-[#efe9de]/[0.08]">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-medium text-[#efe9de]">Candidate matches</span>
                    <span className="text-[#8a847a] font-mono text-[11px]">
                      {detectionResult.classification_source === 'vision_llm_attribute_matching'
                        ? 'Vision attributes'
                        : 'Reference index'}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {detectionResult.top_matches.map((cand) => {
                      const isCurrent = cand.instrument_id === detectionResult.instrument.id;
                      return (
                        <button
                          key={cand.instrument_id}
                          type="button"
                          onClick={() => {
                            const inst = HISTORICAL_INSTRUMENTS.find((i) => i.id === cand.instrument_id);
                            if (inst) {
                              setSelectedImage(inst.image);
                              runScanPipeline(inst.image, inst.id);
                            }
                          }}
                          className={`w-full text-left p-2.5 rounded-[10px] border transition-colors duration-150 cursor-pointer ${
                            isCurrent
                              ? 'bg-[#262421] border-[#d4a359]/40'
                              : 'bg-[#161513] border-[#efe9de]/[0.06] hover:bg-[#262421]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[12px]">
                            <span className="font-medium text-[#efe9de]">
                              {cand.rank}. {cand.instrument_name}
                            </span>
                            <span className="font-mono text-[#aaa398] tabular-nums">
                              {cand.confidence_percent}%
                            </span>
                          </div>
                          {cand.matched_reasons && cand.matched_reasons.length > 0 && (
                            <p className="text-[11px] text-[#8a847a] mt-1 truncate">
                              {cand.matched_reasons.join(' · ')}
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Detected Features & Dossier Link */}
              {detectionResult.detectedFeatures.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[#efe9de]/[0.08]">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-medium text-[#efe9de]">Detected cues</span>
                    <span className="text-[#8a847a]">Tap to highlight</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {detectionResult.detectedFeatures.map((feat, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveFeatureBox(activeFeatureBox === idx ? null : idx)}
                        className={`px-2.5 py-1 rounded-[6px] text-[11px] border transition-colors duration-150 cursor-pointer tabular-nums ${
                          activeFeatureBox === idx
                            ? 'bg-[#d4a359] text-[#12110f] border-[#d4a359] font-medium'
                            : 'bg-[#161513] border-[#efe9de]/[0.08] text-[#aaa398] hover:text-[#efe9de]'
                        }`}
                      >
                        {feat.feature} {Math.round(feat.confidence * 100)}%
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quiet Confirm & Full Dossier Row */}
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#efe9de]/[0.08]">
                <button
                  type="button"
                  onClick={() => {
                    onInstrumentIdentified(detectionResult.instrument);
                    onNavigate('knowledge');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-[13px] text-[#efe9de] hover:text-[#d4a359] flex items-center gap-1.5 transition-colors duration-150 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 stroke-[1.5]" />
                  <span>Read full dossier</span>
                </button>

                {isConfirmed ? (
                  <span className="text-[12px] text-[#4cc38a]">
                    {confirmedMsg || 'Match confirmed'}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={isConfirming}
                    onClick={() => handleConfirmClassification(detectionResult.instrument.id)}
                    className="h-8 px-3 rounded-[8px] bg-[#161513] border border-[#efe9de]/[0.08] text-[12px] text-[#aaa398] hover:text-[#efe9de] cursor-pointer"
                  >
                    {isConfirming ? 'Saving...' : 'Confirm match'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[16px] p-8 text-center min-h-[280px] flex flex-col items-center justify-center space-y-2">
              <p className="text-[14px] font-medium text-[#efe9de]">
                Analyzing instrument features
              </p>
              <p className="text-[12px] text-[#8a847a]">
                Preparing acoustic profile and historical dossier
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
