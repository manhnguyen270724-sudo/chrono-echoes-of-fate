class VoiceNarrator {
  private rate = 1.05;

  isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  private pickVietnameseVoice(): SpeechSynthesisVoice | null {
    if (!this.isSupported()) return null;
    const voices = window.speechSynthesis.getVoices();
    const viVoices = voices.filter((v) =>
      v.lang.toLowerCase().startsWith('vi'),
    );
    if (viVoices.length === 0) return null;

    // Prefer Microsoft Natural / Online or Google Vietnamese voices
    const preferred = viVoices.find((v) =>
      /hoaimy|namminh|google|natural|online/i.test(v.name),
    );
    return preferred ?? viVoices[0];
  }

  speak(
    text: string,
    callbacks?: { onStart?: () => void; onEnd?: () => void },
  ): void {
    if (!this.isSupported() || !text.trim()) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'vi-VN';
    utterance.rate = this.rate;
    utterance.pitch = 1.0;

    const voice = this.pickVietnameseVoice();
    if (voice) {
      utterance.voice = voice;
    }

    utterance.onstart = () => callbacks?.onStart?.();
    utterance.onend = () => callbacks?.onEnd?.();
    utterance.onerror = () => callbacks?.onEnd?.();

    window.speechSynthesis.speak(utterance);
  }

  stop(): void {
    if (!this.isSupported()) return;
    window.speechSynthesis.cancel();
  }

  setRate(rate: number): void {
    this.rate = rate;
  }

  getRate(): number {
    return this.rate;
  }
}

export const voiceNarrator = new VoiceNarrator();
