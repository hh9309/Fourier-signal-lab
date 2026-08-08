/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SignalConfig, ImageSandboxConfig, WindowFunctionType } from "../types";

export function generateExportCode(
  signal: SignalConfig,
  imageConfig: ImageSandboxConfig,
  windowType: WindowFunctionType,
  windowWidth: number
): { python: string; cpp: string; webAudio: string } {
  // Python generator
  const activeHarmonics = signal.harmonics
    .filter((h) => h.amplitude > 0.01)
    .map((h) => `    (1.0 / ${h.n}) * np.sin(2 * np.pi * ${h.n} * f0 * t + ${h.phase.toFixed(2)}) * ${h.amplitude.toFixed(2)}`)
    .join(" +\n");

  const python = `import numpy as np
import scipy.signal as signal
import matplotlib.pyplot as plt

# 1. 时域信号合成与采校参数 (Time-Domain Waveform)
f0 = ${signal.baseFreq}  # 基波频率 (Base Frequency)
fs = ${Math.max(1000, signal.baseFreq * 16)}  # 采样频率 (Nyquist Limit check: f0 * 16)
duration = 0.05  # 观察时间窗口 (Seconds)

t = np.linspace(0, duration, int(fs * duration), endpoint=False)

# Additive Fourier series synthesis
fundamental = np.sin(2 * np.pi * f0 * t) * ${signal.amplitude / 100}
harmonics = (
${activeHarmonics || "    0 # No active harmonics configured"}
)
complex_signal = fundamental + harmonics

# 2. 2D 频域空域滤波器 (2D Spatial Filter)
# 二维 ${imageConfig.filterType} 滤波器实现 (Cutoff: ${imageConfig.cutoff} px)
def create_2d_filter(shape, cutoff=${imageConfig.cutoff}):
    rows, cols = shape
    crow, ccol = rows // 2, cols // 2
    y, x = np.ogrid[-crow:rows-crow, -ccol:cols-ccol]
    
    # Distance matrix from Fourier DC center
    dist = np.sqrt(x*x + y*y)
    
    if "${imageConfig.filterType}" == "lowpass":
        mask = np.where(dist <= cutoff, 1, 0)
    elif "${imageConfig.filterType}" == "highpass":
        mask = np.where(dist > cutoff, 1, 0)
    elif "${imageConfig.filterType}" == "bandpass":
        low, high = cutoff - 5, cutoff + 5
        mask = np.where((dist >= low) & (dist <= high), 1, 0)
    else:
        mask = np.ones(shape)
    return mask

# 3. 量子傅里叶加窗控制 (Windowing Function: ${windowType})
def apply_window(length, w_type="${windowType}"):
    if w_type == "gaussian":
        return signal.windows.gaussian(length, std=${(windowWidth * 10).toFixed(1)})
    elif w_type == "hamming":
        return signal.windows.hamming(length)
    elif w_type == "hanning":
        return signal.windows.hann(length)
    else:
        return np.ones(length)

# 绘制与可视化
window = apply_window(len(complex_signal))
windowed_signal = complex_signal * window
fft_vals = np.fft.fft(windowed_signal)
freqs = np.fft.fftfreq(len(complex_signal), 1/fs)

print("傅里叶数学实验室算法配置加载成功！基础频率：" + str(f0) + "Hz.")
`;

  // C++ generator
  const cppHarmonicsArray = signal.harmonics
    .filter((h) => h.amplitude > 0.01)
    .map((h) => `    // 谐波分量 N=${h.n}, 幅度=${h.amplitude.toFixed(2)}, 百分比相位=${h.phase.toFixed(2)}
    signal_out[i] += (1.0f / ${h.n}f) * sinf(2.0f * M_PI * ${h.n}f * base_freq * t + ${h.phase.toFixed(2)}f) * ${h.amplitude.toFixed(2)}f;`)
    .join("\n");

  const cpp = `#include <iostream>
#include <vector>
#include <cmath>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

// 傅里叶信号合成及 DSP 加窗解构模块
class TimeFrequencyProcessor {
private:
    float base_freq;     // hz
    float sample_rate;   // hz
    float amplitude;     // 0.0f - 1.0f

public:
    TimeFrequencyProcessor(float freq, float sr, float amp) 
        : base_freq(freq), sample_rate(sr), amplitude(amp) {}

    // 1D 时域多谐波自适应合成
    std::vector<float> synthesize(int sample_count) {
        std::vector<float> signal_out(sample_count, 0.0f);
        for (int i = 0; i < sample_count; ++i) {
            float t = (float)i / sample_rate;
            // 基波 (Fundamental mode)
            signal_out[i] = amplitude * sinf(2.0f * M_PI * base_freq * t);
            
${cppHarmonicsArray || "            // 无高阶谐波"}
        }
        return signal_out;
    }

    // ${windowType} 加窗函数实现，满足不确定性原理时变信号拦截
    void apply_fourier_window(std::vector<float>& data) {
        int N = data.size();
        for (int i = 0; i < N; ++i) {
            float coeff = 1.0f;
            if ("${windowType}" == "hamming") {
                coeff = 0.54f - 0.46f * cosf((2.0f * M_PI * i) / (N - 1));
            } else if ("${windowType}" == "hanning") {
                coeff = 0.5f * (1.0f - cosf((2.0f * M_PI * i) / (N - 1)));
            } else if ("${windowType}" == "gaussian") {
                float center = (N - 1) / 2.0f;
                float width = ${windowWidth * 12.0}f; // 缩放控制 width
                float ratio = (i - center) / width;
                coeff = expf(-0.5f * ratio * ratio);
            }
            data[i] *= coeff;
        }
    }
};

int main() {
    float f0 = ${signal.baseFreq}.0f;
    float fs = ${Math.max(1000, signal.baseFreq * 16)}.0f;
    float amp = ${signal.amplitude / 100}f;

    TimeFrequencyProcessor processor(f0, fs, amp);
    std::vector<float> raw_buffer = processor.synthesize(256);
    processor.apply_fourier_window(raw_buffer);

    std::cout << "--- 嵌入式 C++ 双阶 DSP 时频数组前十点 ---" << std::endl;
    for (int i = 0; i < 10; ++i) {
        std::cout << "Index [" << i << "]: " << raw_buffer[i] << std::endl;
    }
    return 0;
}
`;

  // Web Audio API template
  const webAudio = `// Web Audio API 动态浏览器正弦合成架构 (Web Audio Standard API)
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

// 1. 创建合成器网络
const mainGainNode = audioCtx.createGain();
mainGainNode.gain.setValueAtTime(${signal.amplitude / 100}, audioCtx.currentTime);

// 合成参数
const fundamentalFrequency = ${signal.baseFreq};

// 2. 基波振荡器
const oscFundamental = audioCtx.createOscillator();
oscFundamental.type = 'sine';
oscFundamental.frequency.setValueAtTime(fundamentalFrequency, audioCtx.currentTime);
oscFundamental.connect(mainGainNode);

// 3. 多重傅里叶谐波链路 (Additive Harmonic Osc Array)
const activeHarmonics = [
  ${signal.harmonics
    .filter((h) => h.amplitude > 0.01)
    .map((h) => `{ n: ${h.n}, amp: ${(h.amplitude / h.n).toFixed(4)}, phase: ${h.phase.toFixed(2)} }`)
    .join(",\n  ")}
];

activeHarmonics.forEach(harmonic => {
  const oscHarmonic = audioCtx.createOscillator();
  oscHarmonic.type = 'sine';
  oscHarmonic.frequency.setValueAtTime(fundamentalFrequency * harmonic.n, audioCtx.currentTime);
  
  // Web Audio 节点延迟控制声学相位差
  const oscIndexGain = audioCtx.createGain();
  oscIndexGain.gain.setValueAtTime(harmonic.amp, audioCtx.currentTime);
  
  // 连接
  oscHarmonic.connect(oscIndexGain);
  oscIndexGain.connect(mainGainNode);
  
  // 启动各个相位分波
  oscHarmonic.start();
});

// 4. 加载频域滤波器结构
const filterNode = audioCtx.createBiquadFilter();
filterNode.type = '${imageConfig.filterType === "lowpass" ? "lowpass" : imageConfig.filterType === "highpass" ? "highpass" : "peaking"}';
filterNode.frequency.setValueAtTime(${imageConfig.cutoff * 10}, audioCtx.currentTime);
filterNode.Q.setValueAtTime(1.0, audioCtx.currentTime);

mainGainNode.connect(filterNode);
filterNode.connect(audioCtx.destination);

// 启动全部振荡
oscFundamental.start();

console.log("Web Audio 连续相位相加器与离散滤波器调试面板初始化完成。");
`;

  return { python, cpp, webAudio };
}
