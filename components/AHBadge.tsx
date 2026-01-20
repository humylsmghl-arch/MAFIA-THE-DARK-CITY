import React from 'react';

interface AHBadgeProps {
  balance: number;
  className?: string;
  animate?: boolean;
}

const AHBadge: React.FC<AHBadgeProps> = ({ balance, className = '', animate = false }) => {
  return (
    <div className={`flex flex-col items-start gap-1 ${className}`}>
      <span className="text-[9px] text-red-600 font-black uppercase tracking-[0.3em] leading-none drop-shadow-sm">
        Assassins Honor
      </span>
      <div className={`flex items-center gap-2 bg-black border border-red-900/50 px-3 py-1.5 rounded-xl shadow-2xl backdrop-blur-md`}>
        <div className={`relative flex items-center justify-center w-5 h-5 rounded-full bg-red-600 text-[8px] font-black text-white shadow-[0_0_15px_rgba(220,38,38,0.5)] ${animate ? 'animate-bounce' : ''}`}>
          AH
        </div>
        <span className="text-white font-mono font-bold tracking-tight text-sm">
          {balance.toLocaleString()}
        </span>
      </div>
    </div>
  );
};

export default AHBadge;