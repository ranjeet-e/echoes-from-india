import React, { useState, useEffect } from 'react';
import {
  Music2,
  Mic,
  Square,
  Download,
  Radio,
  Gamepad2,
  Brain,
  Camera,
} from 'lucide-react';
import { HISTORICAL_INSTRUMENTS } from '../../data/instrumentsData';
import { Instrument } from '../../types';
import { PlayableStringInstrument } from './PlayableStringInstrument';
import { PlayableJalTarang } from './PlayableJalTarang';
import { PlayablePakhawaj } from './PlayablePakhawaj';
import { PlayableWindInstrument } from './PlayableWindInstrument';
import { AudioVisualizer } from './AudioVisualizer';
import { audioRecorder } from '../../services/audioRecorder';
import { ActiveTab } from '../Navbar';
import { EchoMatchGame } from '../RhythmGame/EchoMatchGame';
import { InteractiveGestureStringInstrument } from './InteractiveGestureStringInstrument';

interface VirtualPlayStudioProps {
  currentInstrument: Instrument;
  onSelectInstrument: (inst: Instrument) => void;
  onNavigate: (tab: ActiveTab) => void;
  isDroneActive: boolean;
  onToggleDrone: () => void;
}

export const VirtualPlayStudio: React.FC<VirtualPlayStudioProps> = ({
  currentInstrument,
  onSelectInstrument,
  onNavigate,
  isDroneActive,
  onToggleDrone,
}) => {
  const [studioMode, setStudioMode] = useState<'play' | 'gesture' | 'echo'>('play');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } else {
      setRecordingDuration(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  const handleStartRecord = () => {
    const started = audioRecorder.startRecording();
    if (started) {
      setIsRecording(true);
      setRecordedAudioUrl(null);
    }
  };

  const handleStopRecord = async () => {
    const url = await audioRecorder.stopRecording();
    setIsRecording(false);
    if (url) {
      setRecordedAudioUrl(url);
    }
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <AudioVisualizer height={92} />

      {/* Studio Control Bar */}
      <div className="bg-[#1c1a18] border border-[#efe9de]/[0.08] rounded-[16px] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-serif text-[28px] sm:text-[32px] leading-[1.12] text-[#efe9de]">
              Play Studio: {currentInstrument.name}
            </h2>
            <p className="text-[13px] text-[#aaa398]">
              {currentInstrument.categoryLabel.split('(')[0].trim()} · {currentInstrument.acousticProfile.timbreType.replace(/_/g, ' ')}
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-2 w-full md:w-auto">
            {!isRecording ? (
              <button
                type="button"
                onClick={handleStartRecord}
                className="h-9 px-3.5 rounded-[8px] bg-[#161513] border border-[#efe9de]/[0.08] hover:border-[#e5484d]/50 text-[#efe9de] text-[12px] font-medium flex items-center gap-2 transition-colors duration-150 cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5 text-[#e5484d] stroke-[1.5]" />
                <span>Record</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopRecord}
                className="h-9 px-3.5 rounded-[8px] bg-[#e5484d] text-white text-[12px] font-medium flex items-center gap-2 cursor-pointer tabular-nums"
              >
                <Square className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>Stop {formatTimer(recordingDuration)}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleDrone}
              className={`h-9 px-3.5 rounded-[8px] text-[12px] font-medium border flex items-center gap-2 transition-colors duration-150 cursor-pointer ${
                isDroneActive
                  ? 'bg-[#d4a359] text-[#12110f] border-[#d4a359]'
                  : 'bg-[#161513] border-[#efe9de]/[0.08] text-[#aaa398] hover:text-[#efe9de]'
              }`}
            >
              <Radio className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>{isDroneActive ? 'Tanpura on' : 'Tanpura off'}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('game')}
              className="h-9 px-3.5 rounded-[8px] bg-[#161513] border border-[#efe9de]/[0.08] hover:bg-[#262421] text-[#efe9de] text-[12px] font-medium flex items-center gap-2 transition-colors duration-150 cursor-pointer"
            >
              <Gamepad2 className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>Piano Tiles</span>
            </button>
          </div>
        </div>

        {recordedAudioUrl && (
          <div className="bg-[#161513] border border-[#efe9de]/[0.08] rounded-[10px] p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <span className="text-[13px] font-medium text-[#efe9de]">
              Recording ready
            </span>
            <div className="flex items-center gap-3 w-full sm:w-auto justify-between">
              <audio src={recordedAudioUrl} controls className="h-8 max-w-[220px]" />
              <a
                href={recordedAudioUrl}
                download={`${currentInstrument.id}-performance.webm`}
                className="h-8 px-3 rounded-[8px] bg-[#efe9de] text-[#12110f] text-[12px] font-medium flex items-center gap-1.5 hover:bg-white"
              >
                <Download className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>Save</span>
              </a>
            </div>
          </div>
        )}

        {/* Mode Segmented Control & Instrument Selector */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-3 border-t border-[#efe9de]/[0.08]">
          <div className="inline-flex items-center p-1 rounded-[10px] bg-[#12110f] border border-[#efe9de]/[0.08] self-start">
            <button
              type="button"
              onClick={() => setStudioMode('play')}
              className={`h-8 px-3 rounded-[8px] text-[12px] font-medium flex items-center gap-1.5 transition-colors duration-150 cursor-pointer ${
                studioMode === 'play'
                  ? 'bg-[#262421] text-[#efe9de]'
                  : 'text-[#8a847a] hover:text-[#efe9de]'
              }`}
            >
              <Music2 className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>Tactile</span>
            </button>

            <button
              type="button"
              onClick={() => setStudioMode('gesture')}
              className={`h-8 px-3 rounded-[8px] text-[12px] font-medium flex items-center gap-1.5 transition-colors duration-150 cursor-pointer ${
                studioMode === 'gesture'
                  ? 'bg-[#262421] text-[#efe9de]'
                  : 'text-[#8a847a] hover:text-[#efe9de]'
              }`}
            >
              <Camera className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>Hand tracking</span>
            </button>

            <button
              type="button"
              onClick={() => setStudioMode('echo')}
              className={`h-8 px-3 rounded-[8px] text-[12px] font-medium flex items-center gap-1.5 transition-colors duration-150 cursor-pointer ${
                studioMode === 'echo'
                  ? 'bg-[#262421] text-[#efe9de]'
                  : 'text-[#8a847a] hover:text-[#efe9de]'
              }`}
            >
              <Brain className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>Echo Match</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {HISTORICAL_INSTRUMENTS.map((inst) => {
              const isSelected = inst.id === currentInstrument.id;
              return (
                <button
                  key={inst.id}
                  type="button"
                  onClick={() => onSelectInstrument(inst)}
                  className={`h-8 px-3 rounded-[8px] text-[12px] font-medium whitespace-nowrap border transition-colors duration-150 cursor-pointer shrink-0 ${
                    isSelected
                      ? 'bg-[#efe9de] text-[#12110f] border-[#efe9de]'
                      : 'bg-[#161513] text-[#aaa398] border-[#efe9de]/[0.08] hover:text-[#efe9de]'
                  }`}
                >
                  {inst.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {studioMode === 'gesture' && (
        <InteractiveGestureStringInstrument
          instrument={currentInstrument}
          onNavigate={onNavigate}
          onSelectInstrument={onSelectInstrument}
        />
      )}

      {studioMode === 'echo' && (
        <EchoMatchGame
          currentInstrument={currentInstrument}
          onSelectInstrument={onSelectInstrument}
          onSwitchMode={(m) => {
            if (m === 'tiles') onNavigate('game');
            else setStudioMode('echo');
          }}
        />
      )}

      {studioMode === 'play' && (
        <>
          {currentInstrument.playInterface.type === 'strings' && (
            <PlayableStringInstrument instrument={currentInstrument} />
          )}

          {currentInstrument.playInterface.type === 'jaltarang' && (
            <PlayableJalTarang instrument={currentInstrument} />
          )}

          {currentInstrument.playInterface.type === 'pakhawaj' && (
            <PlayablePakhawaj instrument={currentInstrument} />
          )}

          {currentInstrument.playInterface.type === 'wind' && (
            <PlayableWindInstrument instrument={currentInstrument} />
          )}
        </>
      )}
    </div>
  );
};
