import React, { useState, useRef, MouseEvent, TouchEvent } from 'react';
import { Sparkles, ShieldCheck } from 'lucide-react';

interface ThreeDCardEffectProps {
  image: string;
  name: string;
  rarity?: string;
  isSlab?: boolean;
  slabCompany?: string;
  slabGrade?: number | string;
  slabLabel?: string;
  certNumber?: string;
  showHolo?: boolean;
  className?: string;
}

export const ThreeDCardEffect: React.FC<ThreeDCardEffectProps> = ({
  image,
  name,
  rarity = "Rare",
  isSlab = false,
  slabCompany = "PSA",
  slabGrade = 10,
  slabLabel = "GEM MT 10",
  certNumber = "88941032",
  showHolo = true,
  className = ""
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [rotateX, setRotateX] = useState<number>(0);
  const [rotateY, setRotateY] = useState<number>(0);
  const [glarePosition, setGlarePosition] = useState<{ x: number; y: number; opacity: number }>({
    x: 50,
    y: 50,
    opacity: 0
  });
  const [isInteracting, setIsInteracting] = useState<boolean>(false);

  const handlePointerMove = (clientX: number, clientY: number) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const width = rect.width;
    const height = rect.height;

    // Calculate rotation (-15 to +15 deg)
    const rY = ((x - width / 2) / (width / 2)) * 14;
    const rX = -((y - height / 2) / (height / 2)) * 14;

    // Glare position in percent
    const gX = (x / width) * 100;
    const gY = (y / height) * 100;

    setRotateX(rX);
    setRotateY(rY);
    setGlarePosition({ x: gX, y: gY, opacity: 0.85 });
    setIsInteracting(true);
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    handlePointerMove(e.clientX, e.clientY);
  };

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    if (e.touches.length > 0) {
      handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  const handleLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setGlarePosition(prev => ({ ...prev, opacity: 0 }));
    setIsInteracting(false);
  };

  return (
    <div
      className={`perspective-1000 select-none ${className}`}
      style={{ perspective: '1100px' }}
    >
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onTouchMove={handleTouchMove}
        onMouseLeave={handleLeave}
        onTouchEnd={handleLeave}
        className="relative w-full aspect-5/7 rounded-2xl transition-transform duration-150 ease-out cursor-grab active:cursor-grabbing will-change-transform shadow-2xl overflow-hidden bg-slate-950 border border-slate-700/80"
        style={{
          transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(${isInteracting ? '1.03, 1.03, 1.03' : '1, 1, 1'})`,
          transformStyle: 'preserve-3d',
          boxShadow: isInteracting
            ? `${-rotateY * 1.5}px ${rotateX * 1.5}px 30px rgba(0, 0, 0, 0.7), 0 0 25px rgba(239, 68, 68, 0.35)`
            : '0 10px 25px -5px rgba(0, 0, 0, 0.6)'
        }}
      >
        {/* Graded Slab Header if this is a certified slab */}
        {isSlab && (
          <div className="absolute top-0 inset-x-0 z-30 bg-gradient-to-b from-slate-900 via-slate-900/95 to-slate-950 border-b border-amber-500/50 p-2 sm:p-2.5 text-center shadow-lg backdrop-blur">
            <div className="flex items-center justify-between text-[10px] font-mono font-black text-amber-400">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                {slabCompany}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                {slabLabel}
              </span>
              <span>#{certNumber.slice(-4)}</span>
            </div>
          </div>
        )}

        {/* Card Artwork */}
        <div className={`w-full h-full flex items-center justify-center ${isSlab ? 'pt-8 pb-1' : ''}`}>
          <img
            src={image}
            alt={name}
            className="w-full h-full object-contain pointer-events-none"
            loading="lazy"
          />
        </div>

        {/* Dynamic Holographic Rainbow Sheen Layer */}
        {showHolo && (
          <div
            className="pointer-events-none absolute inset-0 z-10 mix-blend-color-dodge transition-opacity duration-300"
            style={{
              opacity: glarePosition.opacity,
              background: `radial-gradient(circle at ${glarePosition.x}% ${glarePosition.y}%, rgba(255,255,255,0.7) 0%, rgba(255,100,200,0.45) 25%, rgba(100,220,255,0.45) 50%, rgba(255,220,100,0.3) 70%, transparent 85%)`
            }}
          />
        )}

        {/* Diagonal Foil Flare */}
        {showHolo && (
          <div
            className="pointer-events-none absolute inset-0 z-20 mix-blend-overlay transition-opacity duration-300"
            style={{
              opacity: glarePosition.opacity * 0.7,
              background: `linear-gradient(${115 + rotateY * 2}deg, transparent 20%, rgba(255,255,255,0.6) 45%, rgba(255,255,255,0.1) 55%, transparent 80%)`
            }}
          />
        )}

        {/* Micro Sparkle Foil Particles */}
        <div className="pointer-events-none absolute top-2 right-2 z-20 flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-950/70 border border-slate-700/80 text-amber-300 backdrop-blur">
          <Sparkles className="w-3 h-3 text-amber-400 animate-pulse" />
          <span>3D HOLO</span>
        </div>
      </div>
    </div>
  );
};
