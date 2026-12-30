/**
 * First-party radix-2 FFT for VAD spectral features.
 * No third-party DSP library.
 */

export function nextPowerOfTwo(value: number): number {
  let n = 1;
  while (n < value) n <<= 1;
  return n;
}

export function hannWindow(length: number): Float64Array {
  const window = new Float64Array(length);
  if (length <= 1) {
    window[0] = 1;
    return window;
  }
  for (let i = 0; i < length; i += 1) {
    window[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (length - 1)));
  }
  return window;
}

/** In-place iterative radix-2 Cooley–Tukey FFT. Length must be a power of two. */
export function fftRadix2(real: Float64Array, imag: Float64Array): void {
  const n = real.length;
  if (n !== imag.length || n === 0 || (n & (n - 1)) !== 0) {
    throw new Error('FFT length must be a power of two.');
  }

  let j = 0;
  for (let i = 1; i < n; i += 1) {
    let bit = n >> 1;
    while (j & bit) {
      j ^= bit;
      bit >>= 1;
    }
    j ^= bit;
    if (i < j) {
      const tmpR = real[i];
      real[i] = real[j];
      real[j] = tmpR;
      const tmpI = imag[i];
      imag[i] = imag[j];
      imag[j] = tmpI;
    }
  }

  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const angle = (-2 * Math.PI) / len;
    const wLenR = Math.cos(angle);
    const wLenI = Math.sin(angle);
    for (let i = 0; i < n; i += len) {
      let wR = 1;
      let wI = 0;
      for (let k = 0; k < half; k += 1) {
        const even = i + k;
        const odd = even + half;
        const tR = wR * real[odd] - wI * imag[odd];
        const tI = wR * imag[odd] + wI * real[odd];
        real[odd] = real[even] - tR;
        imag[odd] = imag[even] - tI;
        real[even] += tR;
        imag[even] += tI;
        const nextWR = wR * wLenR - wI * wLenI;
        wI = wR * wLenI + wI * wLenR;
        wR = nextWR;
      }
    }
  }
}

export interface SpectrumFeatures {
  magnitudes: Float64Array;
  centroidHz: number;
  flatness: number;
  speechBandRatio: number;
  lowBandEnergy: number;
  speechBandEnergy: number;
  highBandEnergy: number;
}

export function spectrumFeatures(
  samples: ArrayLike<number>,
  sampleRate: number
): SpectrumFeatures {
  const fftSize = Math.max(32, nextPowerOfTwo(Math.min(samples.length, 512)));
  const real = new Float64Array(fftSize);
  const imag = new Float64Array(fftSize);
  const window = hannWindow(fftSize);
  const copyCount = Math.min(samples.length, fftSize);
  for (let i = 0; i < copyCount; i += 1) {
    real[i] = Number(samples[i]) * window[i];
  }
  fftRadix2(real, imag);

  const binCount = fftSize / 2;
  const magnitudes = new Float64Array(binCount);
  let magSum = 0;
  let weighted = 0;
  let logSum = 0;
  let low = 0;
  let speech = 0;
  let high = 0;
  const hzPerBin = sampleRate / fftSize;

  for (let i = 0; i < binCount; i += 1) {
    const mag = Math.hypot(real[i], imag[i]);
    magnitudes[i] = mag;
    magSum += mag;
    weighted += mag * i * hzPerBin;
    logSum += Math.log(mag + 1e-12);
    const hz = i * hzPerBin;
    const energy = mag * mag;
    if (hz < 80) low += energy;
    else if (hz <= 4000) speech += energy;
    else high += energy;
  }

  const centroidHz = magSum > 0 ? weighted / magSum : 0;
  const arithmetic = magSum / Math.max(1, binCount);
  const geometric = Math.exp(logSum / Math.max(1, binCount));
  const flatness = arithmetic > 0 ? geometric / arithmetic : 1;
  const total = low + speech + high;
  return {
    magnitudes,
    centroidHz,
    flatness,
    speechBandRatio: total > 0 ? speech / total : 0,
    lowBandEnergy: low,
    speechBandEnergy: speech,
    highBandEnergy: high,
  };
}
