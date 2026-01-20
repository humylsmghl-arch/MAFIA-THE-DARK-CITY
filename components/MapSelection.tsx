
import React, { useState } from 'react';
import { MAPS_DATA } from '../constants';
import { UserProfile } from '../types';
import AHBadge from './AHBadge';

interface MapSelectionProps {
  userProfile: UserProfile;
  selectedMapId?: string;
  onSelect: (mapId: string) => void;
  onUnlockWithAH: (mapId: string, price: number) => void;
  onUnlockWithAd: (mapId: string) => void;
  onClose: () => void;
}

const MapSelection: React.FC<MapSelectionProps> = ({ 
  userProfile, selectedMapId, onSelect, onClose 
}) => {
  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/95 backdrop-blur-3xl animate-in fade-in duration-500">
      <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-[4rem] max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
        <div className="flex justify-between items-start mb-8">
          <div className="space-y-1">
            <h2 className="text-4xl font-serif text-white italic">Choose Your Domain</h2>
            <p className="text-[10px] uppercase tracking-[0.5em] text-zinc-500 font-black">Professional Scene Selection</p>
          </div>
          <button onClick={onClose} className="w-12 h-12 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white">
            <i className="fa-solid fa-xmark text-xl"></i>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pr-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 custom-scrollbar pb-10">
          {MAPS_DATA.map((map) => {
            const isSelected = selectedMapId === map.id;
            return (
              <div 
                key={map.id} 
                onClick={() => onSelect(map.id)}
                className={`group relative rounded-[2rem] border-2 transition-all overflow-hidden flex flex-col cursor-pointer ${
                  isSelected ? 'border-red-600 shadow-[0_0_30px_rgba(220,38,38,0.2)]' : 'border-zinc-800 bg-zinc-950/40 hover:border-zinc-600'
                }`}
              >
                <div className="relative aspect-video overflow-hidden">
                  <img src={map.thumbnail} alt={map.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent"></div>
                  {isSelected && (
                    <div className="absolute top-4 right-4 w-8 h-8 rounded-full bg-red-600 flex items-center justify-center border-2 border-white">
                      <i className="fa-solid fa-check text-xs"></i>
                    </div>
                  )}
                </div>
                <div className="p-5 bg-zinc-900/50 backdrop-blur-xl">
                  <h3 className="text-lg font-serif italic text-white">{map.name}</h3>
                  <p className="text-[8px] text-zinc-500 uppercase font-black tracking-widest mt-1">{map.scariness} Intensity</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default MapSelection;
