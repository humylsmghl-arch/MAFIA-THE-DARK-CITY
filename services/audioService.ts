
class AudioService {
  private sounds: Record<string, HTMLAudioElement> = {};
  private bgm: HTMLAudioElement | null = null;
  private windGusts: HTMLAudioElement | null = null;
  private whispers: HTMLAudioElement | null = null;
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
     * Layered Horror Ambiance.
     * Combining hollow wind, heavy gusts, and ghostly whispers for a truly chilling graveyard atmosphere.
     */
    this.bgm = new Audio('https://actions.google.com/sounds/v1/weather/wind_hollow.ogg');
    this.windGusts = new Audio('https://actions.google.com/sounds/v1/weather/wind_heavy_gusts.ogg');
    this.whispers = new Audio('https://actions.google.com/sounds/v1/horror/ghostly_whisper.ogg');

    [this.bgm, this.windGusts, this.whispers].forEach(audio => {
      if (audio) {
        audio.loop = true;
        audio.preload = 'auto';
      }
    });

    // Balanced volumes to ensure ambiance is spooky but not overpowering
    if (this.bgm) this.bgm.volume = 0.4;
    if (this.windGusts) this.windGusts.volume = 0.25;
    if (this.whispers) this.whispers.volume = 0.15;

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
    
    [this.bgm, this.windGusts, this.whispers].forEach(audio => {
      audio?.play().catch(e => {
        console.debug('Ambient layer play deferred until user interaction:', e);
      });
    });
    
    this.initialized = true;
  }

  /**
   * Ensures the background scary noise is playing if it was paused or blocked.
   */
  public forcePlayBGM() {
    if (!this.isMuted) {
      [this.bgm, this.windGusts, this.whispers].forEach(audio => {
        if (audio && audio.paused) {
          audio.play().catch(e => console.debug('Ambient layer force play failed:', e));
        }
      });
    }
  }

  public toggleMute() {
    this.isMuted = !this.isMuted;
    Object.values(this.sounds).forEach(audio => {
      audio.muted = this.isMuted;
    });
    [this.bgm, this.windGusts, this.whispers].forEach(audio => {
      if (audio) {
        audio.muted = this.isMuted;
      }
    });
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
