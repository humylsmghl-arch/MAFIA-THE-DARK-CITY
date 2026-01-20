
import React from 'react';
import { AVATAR_DATA } from '../constants';
import { UserProfile } from '../types';
import AHBadge from './AHBadge';
import { audioService } from '../services/audioService';

interface StoreProps {
  userProfile: UserProfile;
  onPurchase: (avatarUrl: string, price: number) => void;
  onIAPPurchase: (productId: string) => void;
  onClose: () => void;
}

const Store: React.FC<StoreProps> = ({ userProfile, onPurchase, onClose }) => {
  const handleAvatarClick = (avatar: typeof AVATAR_DATA[0]) => {
    const isUnlocked = userProfile.unlockedAvatars.includes(avatar.url);
    if (!isUnlocked && userProfile.ahBalance >= avatar.price) {
      audioService.play('ui_click');
      onPurchase(avatar.url, avatar.price);
    } else if (!isUnlocked) {
      // Potentially show an error or feedback that balance is too low
      audioService.play('ui_hover');
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl animate-in fade-in duration-500">
      <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-[3rem] max-w-4xl w-full max-h-[85vh] overflow-hidden flex flex-col shadow-2xl">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-serif text-white italic">Identity Vault</h2>
            <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-black mt-1">Free & Premium Avatars</p>
          </div>
          <div className="flex items-center gap-4">
            <AHBadge balance={userProfile.ahBalance} />
            <button onClick={onClose} className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white transition-colors">
              <i className="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar pb-8">
          <section className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6">
              {AVATAR_DATA.map((avatar) => {
                const isUnlocked = userProfile.unlockedAvatars.includes(avatar.url);
                const canAfford = userProfile.ahBalance >= avatar.price;
                
                return (
                  <div 
                    key={avatar.id} 
                    className={`group relative p-3 rounded-[2rem] border-2 transition-all duration-300 ${
                      isUnlocked 
                      ? 'border-emerald-900/30 bg-emerald-950/10' 
                      : 'border-zinc-800 bg-zinc-950/50 hover:border-red-600/50'
                    }`}
                  >
                    <div className="relative aspect-square rounded-[1.5rem] overflow-hidden mb-4">
                      <img 
                        src={avatar.url} 
                        alt="avatar" 
                        className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 ${!isUnlocked ? 'grayscale brightness-50' : ''}`} 
                      />
                      
                      {isUnlocked ? (
                        <div className="absolute top-2 right-2 w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-sm text-black shadow-lg">
                          <i className="fa-solid fa-check"></i>
                        </div>
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity">
                           <button 
                             onClick={() => handleAvatarClick(avatar)}
                             disabled={!canAfford}
                             className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl transition-all ${
                               canAfford ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                             }`}
                           >
                             {canAfford ? 'Unlock' : 'Low AH'}
                           </button>
                        </div>
                      )}
                    </div>

                    <div className="text-center space-y-1">
                      <span className={`text-[9px] uppercase font-black tracking-widest ${isUnlocked ? 'text-emerald-500' : 'text-zinc-500'}`}>
                        {isUnlocked ? 'OWNED' : 'LOCKED'}
                      </span>
                      {!isUnlocked && (
                        <div className="flex items-center justify-center gap-1.5">
                           <div className="w-3 h-3 rounded-full bg-red-600 flex items-center justify-center text-[5px] text-white font-black">AH</div>
                           <span className="text-xs text-white font-mono font-bold">{avatar.price.toLocaleString()}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
        
        <div className="mt-4 pt-4 border-t border-zinc-800">
           <p className="text-[9px] text-zinc-600 uppercase tracking-widest text-center">Gain AH by completing missions and winning matches.</p>
        </div>
      </div>
    </div>
  );
};

export default Store;
