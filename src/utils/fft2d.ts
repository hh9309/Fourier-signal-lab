/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// A high-performance Complex number struct + 1D/2D Radix-2 FFT library.
export class Complex {
  constructor(public re: number = 0, public im: number = 0) {}

  clone() {
    return new Complex(this.re, this.im);
  }

  add(c: Complex) {
    return new Complex(this.re + c.re, this.im + c.im);
  }

  sub(c: Complex) {
    return new Complex(this.re - c.re, this.im - c.im);
  }

  mul(c: Complex) {
    return new Complex(
      this.re * c.re - this.im * c.im,
      this.re * c.im + this.im * c.re
    );
  }

  scale(s: number) {
    return new Complex(this.re * s, this.im * s);
  }

  magnitude() {
    return Math.sqrt(this.re * this.re + this.im * this.im);
  }
}

// Bit reversal permutation helper
function bitReverse(n: number, bits: number): number {
  let reversed = 0;
  for (let i = 0; i < bits; i++) {
    if ((n & (1 << i)) !== 0) {
      reversed |= 1 << (bits - 1 - i);
    }
  }
  return reversed;
}

// 1D Radix-2 FFT (Cooley-Tukey algorithm)
export function fft1D(input: Complex[], invert: boolean = false): Complex[] {
  const N = input.length;
  const bits = Math.round(Math.log2(N));
  if (1 << bits !== N) {
    throw new Error("FFT size must be a power of 2");
  }

  const output: Complex[] = new Array(N);
  for (let i = 0; i < N; i++) {
    output[bitReverse(i, bits)] = input[i].clone();
  }

  for (let len = 2; len <= N; len <<= 1) {
    const angle = (2 * Math.PI / len) * (invert ? -1 : 1);
    const wlen = new Complex(Math.cos(angle), -Math.sin(angle));

    for (let i = 0; i < N; i += len) {
      let w = new Complex(1, 0);
      const halfLen = len >> 1;
      for (let j = 0; j < halfLen; j++) {
        const u = output[i + j];
        const v = output[i + j + halfLen].mul(w);
        output[i + j] = u.add(v);
        output[i + j + halfLen] = u.sub(v);
        w = w.mul(wlen);
      }
    }
  }

  if (invert) {
    for (let i = 0; i < N; i++) {
      output[i] = output[i].scale(1 / N);
    }
  }

  return output;
}

// 2D FFT using Row-Column decomposition
export function fft2D(grid: Complex[][], invert: boolean = false): Complex[][] {
  const R = grid.length;
  const C = grid[0].length;

  let temp: Complex[][] = Array.from({ length: R }, () => new Array(C));

  // Step 1: Perform 1D FFT on rows
  for (let r = 0; r < R; r++) {
    temp[r] = fft1D(grid[r], invert);
  }

  let result: Complex[][] = Array.from({ length: R }, () => new Array(C));

  // Step 2: Transpose columns, perform 1D FFT on columns
  for (let c = 0; c < C; c++) {
    const col: Complex[] = new Array(R);
    for (let r = 0; r < R; r++) {
      col[r] = temp[r][c];
    }
    const colFFT = fft1D(col, invert);
    for (let r = 0; r < R; r++) {
      result[r][c] = colFFT[r];
    }
  }

  return result;
}

// Shift DC components to the center of the spectrum (FFT Shift)
export function fftShift(spectrum: Complex[][]): Complex[][] {
  const R = spectrum.length;
  const C = spectrum[0].length;
  const halfR = R >> 1;
  const halfC = C >> 1;

  const shifted: Complex[][] = Array.from({ length: R }, () => new Array(C));

  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      const targetR = (r + halfR) % R;
      const targetC = (c + halfC) % C;
      shifted[targetR][targetC] = spectrum[r][c];
    }
  }

  return shifted;
}

// Generate procedurally synthesized input images (128x128 pixels) for space frequency processing
export function generatePresetMatrix(type: "geometric" | "fourier" | "city" | "mandrill", size: number = 128): number[][] {
  const matrix: number[][] = Array.from({ length: size }, () => new Array(size).fill(0));
  const center = size / 2;

  if (type === "geometric") {
    // Elegant geometric lines and concentric circle
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const dx = c - center;
        const dy = r - center;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        // Circular ring
        const valCircle = Math.abs(dist - 30) < 3 || Math.abs(dist - 50) < 2 ? 1 : 0;
        // Radial check structure/spokes
        const angle = Math.atan2(dy, dx);
        const valSpokes = (Math.abs(Math.sin(angle * 8)) > 0.96) && (dist > 15 && dist < 60) ? 1 : 0;
        // Central square box
        const valBox = (Math.abs(dx) < 8 && Math.abs(dy) < 8) ? 0.8 : 0;

        matrix[r][c] = Math.min(1.0, valCircle + valSpokes + valBox);
      }
    }
  } else if (type === "fourier") {
    // Generate text-like patterns (letter F & Sine overlay)
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        // Draw elegant 'F' and 'λ' shape
        let val = 0.15;
        // Draw primary bar of F
        if (c >= 45 && c <= 53 && r >= 30 && r <= 98) val = 1.0;
        // Top bar of F
        if (c >= 45 && c <= 85 && r >= 30 && r <= 38) val = 1.0;
        // Middle bar of F
        if (c >= 45 && c <= 75 && r >= 58 && r <= 65) val = 1.0;

        // Add a high frequency spatial grid/sine background
        const backgroundSine = (Math.sin(r * 0.9) * Math.cos(c * 0.9) + 1.0) * 0.25;
        matrix[r][c] = Math.min(1.0, val + backgroundSine);
      }
    }
  } else if (type === "city") {
    // Sky and buildings silhouette (classic signal contrast)
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (r > 70) {
          // Dynamic city buildings skyline with windows
          const buildingWidth = 14;
          const bNum = Math.floor(c / buildingWidth);
          // Building heights
          const buildingHeights = [45, 60, 30, 75, 40, 85, 55, 68, 50, 40];
          const height = buildingHeights[bNum % buildingHeights.length];
          const pixelYFromBottom = size - r;
          
          if (pixelYFromBottom <= height) {
            // Draw yellow warning lights inside skyscrapers
            const winRow = Math.floor((height - pixelYFromBottom) / 8);
            const winCol = Math.floor((c % buildingWidth) / 4);
            if (winRow > 0 && winRow % 2 === 1 && winCol === 1 && Math.random() > 0.2) {
              matrix[r][c] = 0.95; // Golden window light
            } else {
              matrix[r][c] = 0.25; // Building concrete dark body
            }
          } else {
            matrix[r][c] = 0.1; // Dark city background
          }
        } else {
          // Night sky gradients and celestial stars
          const starSeed = Math.sin(r * 2235 + c * 3381) * 0.5 + 0.5;
          const isStar = starSeed > 0.994 && (r % 2 === 0 && c % 2 === 0);
          matrix[r][c] = isStar ? 1.0 : (70 - r) * 0.002;
        }
      }
    }
  } else {
    // "mandrill" procedural pattern (fine textures for compression/fourier filter testing)
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        // Multi-frequency Perlin style approximation
        const freq1 = Math.sin(r * 0.25) * Math.cos(c * 0.25);
        const freq2 = Math.sin(r * 0.08 + c * 0.08) * 0.4;
        const freq3 = Math.sin(r * 0.8) * Math.sin(c * 0.8) * 0.35; // noise texture fur
        const signal = (freq1 + freq2 + freq3 + 1.25) / 2.5;
        matrix[r][c] = Math.max(0.0, Math.min(1.0, signal));
      }
    }
  }

  return matrix;
}
