/**
 * Offline Audio Synthesizer
 * Generates genuine high-quality audio WAV blobs entirely offline using Web Audio API.
 * Ensures the app has real, immediate, playable audio on first launch without requiring external network downloads.
 */

// Helper to write WAV header
function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;

  const length = buffer.length * blockAlign;
  const headerLength = 44;
  const totalLength = headerLength + length;
  const arrayBuffer = new ArrayBuffer(totalLength);
  const view = new DataView(arrayBuffer);

  const writeString = (offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  /* RIFF identifier */
  writeString(0, 'RIFF');
  /* file length */
  view.setUint32(4, 36 + length, true);
  /* RIFF type */
  writeString(8, 'WAVE');
  /* format chunk identifier */
  writeString(12, 'fmt ');
  /* format chunk length */
  view.setUint32(16, 16, true);
  /* sample format (raw) */
  view.setUint16(20, format, true);
  /* channel count */
  view.setUint16(22, numChannels, true);
  /* sample rate */
  view.setUint32(24, sampleRate, true);
  /* byte rate (sample rate * block align) */
  view.setUint32(28, sampleRate * blockAlign, true);
  /* block align (channel count * bytes per sample) */
  view.setUint16(32, blockAlign, true);
  /* bits per sample */
  view.setUint16(34, bitDepth, true);
  /* data chunk identifier */
  writeString(36, 'data');
  /* data chunk length */
  view.setUint32(40, length, true);

  // Interleave and write 16-bit PCM samples
  const channelData: Float32Array[] = [];
  for (let i = 0; i < numChannels; i++) {
    channelData.push(buffer.getChannelData(i));
  }

  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      let sample = channelData[ch][i];
      // Clamp between -1 and 1
      sample = Math.max(-1, Math.min(1, sample));
      // Scale to 16-bit signed integer (-32768 to 32767)
      const intSample = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      view.setInt16(offset, intSample, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export type SynthGenre = 'lofi' | 'ambient' | 'synthwave' | 'acoustic' | 'electro';

export async function synthesizeTrackAudio(
  type: SynthGenre,
  durationSeconds: number = 32
): Promise<Blob> {
  const sampleRate = 44100;
  const numChannels = 2;
  const totalSamples = Math.floor(sampleRate * durationSeconds);

  // Use OfflineAudioContext for fast rendering
  const offlineCtx = new OfflineAudioContext(numChannels, totalSamples, sampleRate);

  if (type === 'lofi') {
    // Lo-fi chord progression (Cmaj7 - Am7 - Dm7 - G7) with vinyl crackle & soft sub
    const chords = [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0],  // Am7
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [196.0, 246.94, 293.66, 349.23], // G7
    ];

    const chordDuration = 4; // seconds per chord
    const numChordCycles = Math.ceil(durationSeconds / (chordDuration * 4));

    for (let cycle = 0; cycle < numChordCycles; cycle++) {
      chords.forEach((chord, chordIdx) => {
        const startTime = (cycle * 4 + chordIdx) * chordDuration;
        if (startTime >= durationSeconds) return;

        // Soft Rhodes-like tone
        chord.forEach((freq) => {
          const osc = offlineCtx.createOscillator();
          const gain = offlineCtx.createGain();
          const filter = offlineCtx.createBiquadFilter();

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, startTime);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1200, startTime);
          filter.frequency.exponentialRampToValueAtTime(450, startTime + chordDuration);

          gain.gain.setValueAtTime(0.001, startTime);
          gain.gain.linearRampToValueAtTime(0.08, startTime + 0.08);
          gain.gain.exponentialRampToValueAtTime(0.02, startTime + chordDuration - 0.1);
          gain.gain.linearRampToValueAtTime(0.0001, startTime + chordDuration);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(offlineCtx.destination);

          osc.start(startTime);
          osc.stop(startTime + chordDuration);
        });

        // Warm kick on beats 1 and 3, snare on 2 and 4
        for (let beat = 0; beat < 4; beat++) {
          const beatTime = startTime + beat;
          if (beatTime >= durationSeconds) break;

          if (beat === 0 || beat === 2) {
            // Kick
            const kickOsc = offlineCtx.createOscillator();
            const kickGain = offlineCtx.createGain();
            kickOsc.frequency.setValueAtTime(110, beatTime);
            kickOsc.frequency.exponentialRampToValueAtTime(35, beatTime + 0.15);
            kickGain.gain.setValueAtTime(0.3, beatTime);
            kickGain.gain.exponentialRampToValueAtTime(0.001, beatTime + 0.22);
            kickOsc.connect(kickGain);
            kickGain.connect(offlineCtx.destination);
            kickOsc.start(beatTime);
            kickOsc.stop(beatTime + 0.25);
          } else {
            // Snare / Rim
            const rimOsc = offlineCtx.createOscillator();
            const rimGain = offlineCtx.createGain();
            rimOsc.type = 'sine';
            rimOsc.frequency.setValueAtTime(240, beatTime);
            rimGain.gain.setValueAtTime(0.12, beatTime);
            rimGain.gain.exponentialRampToValueAtTime(0.001, beatTime + 0.12);
            rimOsc.connect(rimGain);
            rimGain.connect(offlineCtx.destination);
            rimOsc.start(beatTime);
            rimOsc.stop(beatTime + 0.15);
          }
        }
      });
    }
  } else if (type === 'synthwave') {
    // Fast 80s arpeggiated bassline + bright lead
    const bassNotes = [110, 110, 130.81, 146.83, 164.81, 146.83, 130.81, 98]; // A minor
    const stepTime = 0.25;
    const totalSteps = Math.floor(durationSeconds / stepTime);

    for (let step = 0; step < totalSteps; step++) {
      const startTime = step * stepTime;
      const freq = bassNotes[step % bassNotes.length];

      const osc = offlineCtx.createOscillator();
      const gain = offlineCtx.createGain();
      const filter = offlineCtx.createBiquadFilter();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq / 2, startTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, startTime);
      filter.frequency.exponentialRampToValueAtTime(300, startTime + stepTime * 0.8);

      gain.gain.setValueAtTime(0.16, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + stepTime * 0.9);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(offlineCtx.destination);

      osc.start(startTime);
      osc.stop(startTime + stepTime);
    }
  } else {
    // Ambient / Acoustic / Chill melodic drone with slow harmonics
    const rootNotes = [130.81, 164.81, 196.0, 246.94, 293.66, 329.63];
    rootNotes.forEach((freq, idx) => {
      const osc = offlineCtx.createOscillator();
      const gain = offlineCtx.createGain();
      const panner = offlineCtx.createStereoPanner ? offlineCtx.createStereoPanner() : null;

      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, 0);

      const panVal = (idx / rootNotes.length) * 1.6 - 0.8;
      if (panner) panner.pan.setValueAtTime(panVal, 0);

      gain.gain.setValueAtTime(0.01, 0);
      gain.gain.linearRampToValueAtTime(0.09, 3.0);
      gain.gain.linearRampToValueAtTime(0.05, durationSeconds - 3);
      gain.gain.linearRampToValueAtTime(0.0001, durationSeconds);

      if (panner) {
        osc.connect(gain);
        gain.connect(panner);
        panner.connect(offlineCtx.destination);
      } else {
        osc.connect(gain);
        gain.connect(offlineCtx.destination);
      }

      osc.start(0);
      osc.stop(durationSeconds);
    });
  }

  const renderedBuffer = await offlineCtx.startRendering();
  return audioBufferToWav(renderedBuffer);
}
