
class AudioService {
  private sounds: Record<string, HTMLAudioElement> = {};
  private bgm: HTMLAudioElement | null = null;
  private isMuted: boolean = false;
  private initialized: boolean = false;

  constructor() {
    this.sounds = {
      night: new Audio('https://actions.google.com/sounds/v1/ambiences/ambient_hum_base.ogg'),
      kill: new Audio('https://actions.google.com/sounds/v1/horror/horror_stinger.ogg'),
      save: new Audio('https://actions.google.com/sounds/v1/scifi/shimmering_object.ogg'),
      suspect: new Audio('https://actions.google.com/sounds/v1/human_voices/footsteps_on_cement.ogg'),
      fireStrike: new Audio('https://actions.google.com/sounds/v1/horror/horror_stinger.ogg'),
      vote: new Audio('https://actions.google.com/sounds/v1/doors/wood_door_slam.ogg'),
      ui_hover: new Audio('https://actions.google.com/sounds/v1/foley/paper_shuffle.ogg'),
      ui_click: new Audio('https://actions.google.com/sounds/v1/impacts/fleshy_thump.ogg'),
      discovery: new Audio('https://actions.google.com/sounds/v1/scifi/high_tech_scanner.ogg'),
    };

    /**
     * Haunted Graveyard Ambience.
     * A hollow, eerie wind sound that provides a constant, chilling atmosphere.
     */
    this.bgm = new Audio('https://actions.google.com/sounds/v1/weather/wind_hollow.ogg');
    if (this.bgm) {
      this.bgm.loop = true;
      this.bgm.volume = 0.5; // Medium volume
    }

    Object.values(this.sounds).forEach(audio => {
      audio.preload = 'auto';
    });

    // Global listeners to catch the first user interaction and start the spooky atmosphere
    const startAudio = () => this.initialize();
    window.addEventListener('click', startAudio, { once: true });
    window.addEventListener('touchstart', startAudio, { once: true });
    window.addEventListener('mousedown', startAudio, { once: true });
    window.addEventListener('keydown', startAudio, { once: true });
  }

  public initialize() {
    if (this.initialized) {
      this.forcePlayBGM();
      return;
    }
    
    if (this.bgm) {
      this.bgm.play().catch(e => {
        console.debug('BGM play deferred until user interaction:', e);
      });
    }
    
    this.initialized = true;
  }

  /**
   * Ensures the background scary noise is playing if it was paused or blocked.
   */
  public forcePlayBGM() {
    if (this.bgm && this.bgm.paused && !this.isMuted) {
      this.bgm.play().catch(e => console.debug('BGM force play failed:', e));
    }
  }

  public toggleMute() {
    this.isMuted = !this.isMuted;
    Object.values(this.sounds).forEach(audio => {
      audio.muted = this.isMuted;
    });
    if (this.bgm) {
      this.bgm.muted = this.isMuted;
    }
    return this.isMuted;
  }

  public play(key: string) {
    if (this.isMuted) return;
    const audio = this.sounds[key];
    if (audio) {
      audio.currentTime = 0;
      audio.play().catch(e => console.debug('Audio playback blocked:', e));
    }
  }

  public getMuteState() {
    return this.isMuted;
  }
}

export const audioService = new AudioService();
