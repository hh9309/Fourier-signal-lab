/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Harmonic {
  n: number;       // Harmonic order (1, 2, 3...)
  amplitude: number; // Amplitude multiplier (0.0 - 1.0)
  phase: number;     // Phase shift in radians (0 - 2PI)
}

export type SignalType = "sine" | "square" | "triangle" | "sawtooth" | "noise" | "custom" | "chirp";

export interface SignalConfig {
  type: SignalType;
  baseFreq: number; // Hz
  amplitude: number; // 0 - 100
  harmonics: Harmonic[]; // Custom harmonics for additive synthesis
  showPhase: boolean;
}

export type ImageFilterType = "lowpass" | "highpass" | "bandpass" | "notch" | "none";

export interface ImageSandboxConfig {
  filterType: ImageFilterType;
  cutoff: number;      // 1 - 100
  bandwidth: number;   // for bandpass/notch
  xPosition: number;   // filter center shift X
  yPosition: number;   // filter center shift Y
  presetImage: "geometric" | "fourier" | "city" | "mandrill";
}

export type PdeType = "heat" | "wave";
export type BoundaryCondition = "dirichlet" | "neumann"; // Fixed edges vs Free boundaries

export interface PdeConfig {
  type: PdeType;
  boundary: BoundaryCondition;
  speed: number;       // Wave speed c / Heat diffusivity alpha (0.1 - 2.0)
  damping: number;     // Damping factor (0.0 - 0.1)
  initialShape: "sine" | "pulse" | "triangle" | "noise";
}

export type WindowFunctionType = "rectangular" | "gaussian" | "hamming" | "hanning";

export interface QuantumConfig {
  windowType: WindowFunctionType;
  windowWidth: number; // Standard deviation / filter span in milliseconds
  phaseTilt: number;   // Momentum coordinate k (shifts frequency spectrum)
  hologramAngle: number; // Virtual interference reference angle
  coherenceLength: number; // Hologram overlap length
}

export interface CodeConversionResult {
  python: string;
  cpp: string;
  webAudio: string;
}

export interface AIInsightResponse {
  isFallback?: boolean;
  fallbackReason?: string;
  noiseAnalysis: {
    profileName: string;
    frequencyRange: string;
    mitigationStrategy: string;
    weights: number[];
    explanation: string;
  };
  knowledgeGraph: {
    nodes: Array<{
      id: string;
      label: string;
      era: string;
      description: string;
    }>;
    links: Array<{
      source: string;
      target: string;
      relation: string;
    }>;
  };
  philosophicalThought: string;
}
