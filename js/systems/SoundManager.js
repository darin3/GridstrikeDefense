// Event-based sound architecture — placeholder for future audio.
// Provides the API so game code can emit sound events; actual playback added later.

export class SoundManager {
  constructor(scene) {
    this.scene = scene;
    this.enabled = true;
  }

  play(eventName) {
    if (!this.enabled) return;
    // Placeholder — no audio files yet
    // When audio is added, map eventName to sound keys:
    // 'deploy', 'shoot', 'hit', 'die', 'explode', 'win', 'lose'
  }

  toggle() {
    this.enabled = !this.enabled;
  }
}
