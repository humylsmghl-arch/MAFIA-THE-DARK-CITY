
import React from 'react';
import { GameMode, UserProfile } from '../types';

interface BecomeMafiaDialogProps {
  mode: GameMode;
  userProfile: UserProfile;
  onChoice: (becomeMafia: boolean) => void;
  onPurchaseMafia: () => void;
}

const BecomeMafiaDialog: React.FC<BecomeMafiaDialogProps> = ({ onChoice }) => {
  return (
    <div className="fixed inset-0 z-[140] flex items-center justify-center p-4 bg-black/95 backdrop-blur-2xl animate-in fade-in">
      <div className="relative max-w-md w-full bg-zinc-900 border-2 border-red-600/40 p-10 rounded-[3rem] shadow-2xl text-center">
        <div className="space-y-8">
          <div className="space-y-3">
             <i className="fa-solid fa-mask text-6xl text-red-600"></i>
             <h2 className="text-4xl font-serif italic text-white">Choose Your Side</h2>
             <p className="text-zinc-500 text-[10px] uppercase tracking-widest font-black">Professional Role Selection</p>
          </div>
          <div className="space-y-3">
            <button 
              onClick={() => onChoice(true)}
              className="w-full py-5 bg-red-600 text-white rounded-2xl font-black transition-all hover:bg-red-700 uppercase tracking-widest text-sm"
            >
              Start as Mafia
            </button>
            <button 
              onClick={() => onChoice(false)}
              className="w-full py-4 bg-zinc-800 text-zinc-400 rounded-2xl font-bold transition-all hover:text-white uppercase tracking-widest text-[10px]"
            >
              Random Role
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BecomeMafiaDialog;
