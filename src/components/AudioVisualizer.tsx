import React, { useEffect, useRef } from 'react';
import { AudioService } from '../services/AudioService';

interface AudioVisualizerProps {
  isPlaying: boolean;
  barCount?: number;
  className?: string;
  accentColor?: string;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  isPlaying,
  barCount = 28,
  className = 'h-12 w-full',
  accentColor = '#C89B58',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const audioService = AudioService.getInstance();

    const render = () => {
      const data = audioService.getFrequencyData();
      const width = canvas.width;
      const height = canvas.height;

      ctx.clearRect(0, 0, width, height);

      const totalBars = barCount;
      const spacing = 3;
      const barWidth = Math.max(2, (width - (totalBars - 1) * spacing) / totalBars);

      for (let i = 0; i < totalBars; i++) {
        let barHeight = 4;

        if (isPlaying && data && data.length > 0) {
          // Sample frequency data proportionally
          const sampleIndex = Math.floor((i / totalBars) * (data.length * 0.75));
          const val = data[sampleIndex] || 0;
          barHeight = Math.max(4, (val / 255) * (height - 4));
        } else if (isPlaying) {
          // Subtle simulated idle bounce if data node is connecting
          const t = Date.now() / 400 + i * 0.3;
          barHeight = Math.max(4, 10 + Math.sin(t) * 8);
        }

        const x = i * (barWidth + spacing);
        const y = height - barHeight;

        // Gradient bar
        const grad = ctx.createLinearGradient(0, height, 0, y);
        grad.addColorStop(0, accentColor);
        grad.addColorStop(1, '#E5A855');

        ctx.fillStyle = isPlaying ? grad : '#282522';
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 2);
        ctx.fill();
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, barCount, accentColor]);

  return (
    <canvas
      ref={canvasRef}
      width={280}
      height={48}
      className={`${className} block opacity-90 transition-opacity`}
    />
  );
};
