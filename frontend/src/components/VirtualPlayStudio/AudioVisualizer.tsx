import React, { useEffect, useRef } from 'react';
import { soundEngine } from '../../services/soundEngine';

interface AudioVisualizerProps {
  height?: number;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ height = 96 }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;

    const render = () => {
      const analyser = soundEngine.getAnalyser();
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (!analyser) {
        ctx.strokeStyle = 'rgba(212, 163, 89, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const midY = canvas.height / 2;
        ctx.moveTo(0, midY);
        for (let x = 0; x < canvas.width; x += 6) {
          const y = midY + Math.sin(x * 0.025 + Date.now() * 0.002) * 3;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
        animationId = requestAnimationFrame(render);
        return;
      }

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      analyser.getByteFrequencyData(dataArray);

      const timeDomainArray = new Uint8Array(bufferLength);
      analyser.getByteTimeDomainData(timeDomainArray);

      const width = canvas.width;
      const h = canvas.height;

      const barCount = 56;
      const barWidth = width / barCount - 2;
      const step = Math.floor(bufferLength / barCount);

      for (let i = 0; i < barCount; i++) {
        const value = dataArray[i * step];
        const percent = value / 255;
        const barHeight = percent * (h * 0.72);

        const x = i * (barWidth + 2);
        const y = h - barHeight;

        ctx.fillStyle = percent > 0.55 ? 'rgba(212, 163, 89, 0.75)' : 'rgba(239, 233, 222, 0.22)';
        ctx.fillRect(x, y, barWidth, barHeight);
      }

      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(239, 233, 222, 0.7)';
      ctx.beginPath();

      const sliceWidth = width / bufferLength;
      let lineX = 0;

      for (let i = 0; i < bufferLength; i++) {
        const v = timeDomainArray[i] / 128.0;
        const lineY = (v * h) / 2;
        if (i === 0) ctx.moveTo(lineX, lineY);
        else ctx.lineTo(lineX, lineY);
        lineX += sliceWidth;
      }

      ctx.stroke();
      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <div className="relative w-full rounded-[12px] overflow-hidden bg-[#12110f] border border-[#efe9de]/[0.08] p-2">
      <div className="absolute top-2.5 left-3.5 pointer-events-none z-10">
        <span className="text-[11px] font-mono text-[#8a847a]">
          Acoustic spectrum
        </span>
      </div>
      <canvas
        ref={canvasRef}
        width={800}
        height={height}
        className="w-full h-full block"
      />
    </div>
  );
};
