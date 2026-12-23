// Lightweight Web Audio synth + optional objectURL audio playback controller

class GlassAudioController {
  private audioEl: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private pulseInterval: number | null = null;

  public startPlayback(url?: string, speed: number = 1, isMusic: boolean = false) {
    this.stop();

    if (url && typeof Audio !== 'undefined') {
      try {
        const el = new Audio(url);
        el.playbackRate = speed;
        void el.play().catch(() => {
          this.playGentleChime(isMusic);
        });
        this.audioEl = el;
        return;
      } catch {
        // Fallback to soft synthesized acoustic tone
      }
    }

    this.playGentleChime(isMusic);
  }

  public setSpeed(speed: number) {
    if (this.audioEl) {
      this.audioEl.playbackRate = speed;
    }
  }

  public seekTo(seconds: number) {
    if (this.audioEl && Number.isFinite(seconds)) {
      this.audioEl.currentTime = Math.max(0, seconds);
    }
  }

  private playGentleChime(isMusic: boolean) {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = this.ctx ?? new AudioCtx();
      this.ctx = ctx;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const notes = isMusic ? [261.63, 329.63, 392.0, 493.88] : [440, 523.25];
      let step = 0;

      const triggerNote = () => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = notes[step % notes.length];
        gain.gain.setValueAtTime(0.001, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.035, this.ctx.currentTime + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.45);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.48);
        step += 1;
      };

      triggerNote();
      this.pulseInterval = window.setInterval(triggerNote, isMusic ? 680 : 1200);
    } catch {
      // Ignore Web Audio restrictions in headless environments
    }
  }

  public stop() {
    if (this.audioEl) {
      try {
        this.audioEl.pause();
      } catch {
        // Ignore
      }
      this.audioEl = null;
    }
    if (this.pulseInterval !== null) {
      window.clearInterval(this.pulseInterval);
      this.pulseInterval = null;
    }
  }
}

export const glassAudio = new GlassAudioController();
