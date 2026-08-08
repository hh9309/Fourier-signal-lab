/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useMemo, MouseEvent } from "react";
import {
  Activity,
  AudioLines,
  Brain,
  History,
  FileCode,
  Binary,
  Settings,
  Play,
  Pause,
  RotateCcw,
  Code,
  Copy,
  Mic,
  MicOff,
  Image as ImageIcon,
  Sliders,
  Database,
  Sparkles,
  Globe,
  Cpu,
  ChevronRight,
  Info,
  BookOpen,
  Compass,
  Check
} from "lucide-react";
import {
  Complex,
  fft1D,
  fft2D,
  fftShift,
  generatePresetMatrix
} from "./utils/fft2d";
import { generateExportCode } from "./utils/codeTemplates";
import {
  Harmonic,
  SignalType,
  SignalConfig,
  ImageSandboxConfig,
  PdeConfig,
  QuantumConfig,
  WindowFunctionType,
  AIInsightResponse
} from "./types";

const GUIDES_DATA: Record<
  string,
  {
    knowledge: {
      title: string;
      content: string;
      formula?: string;
      bullets: string[];
    };
    lab: {
      title: string;
      steps: string[];
    };
  }
> = {
  m1_time_freq: {
    knowledge: {
      title: "一维傅里叶级数级联构成定理",
      content: "约瑟夫·傅里叶（Joseph Fourier）于1807年提出了一项颠覆性的物理假设：任何满足狄利克雷条件的周期函数，无论其波形如何复杂（例如阶梯波、矩形脉冲或锯齿波），都可以且只能表示为一系列正弦项与余弦项在频域上的线性叠加之和。这一理论将现实中随时间起伏跳变的“时域连续波形”映射为离散或连续的高维正交复空间内的“频谱特征”，实现了量子力学、信息论和频域控制论最核心的数学契合。",
      formula: "公式表达: f(t) = a₀/2 + ∑ [a_n cos(nω₀t) + b_n sin(nω₀t)]",
      bullets: [
        "正交基底：正弦与余弦波在内积积分空间中是相互正交的基底，这确保了能量分解无损。",
        "吉布斯现象：在间断点（不连续点）附近，傅里叶级数的前 N 项部分和会出现明显的过冲和摆动，即便 N 趋于无穷，最大过冲仍然会收敛于幅值阶跃的约 8.95%。",
        "时间-频率对偶性：时域和频域是观察同一物理实体的两面。时域的变宽对应频域的压缩（不确定性原理基础形式）。"
      ]
    },
    lab: {
      title: "探究方波向正弦基解算演进规律",
      steps: [
        "在左侧面板，将基本波形类型切换为「Square (方波)」。查看时域连续波形的折线走势。",
        "点击或拖拽下方的「谐波系数控制滑块」（Tap n），手动缩减高次简正谐波（如 n=3, 5, 7）的幅值因子。观察随着高频分量流失，方波如何逐渐平滑并演变为标准的单一基波正弦线。",
        "在时域图上通过鼠标悬浮，查看任一点对应信号的时间和瞬时振幅，并对比极点离散算子的数学重叠图谱。"
      ]
    }
  },
  m2_image_spatial: {
    knowledge: {
      title: "二维空间频率分布与图像特征",
      content: "图像可视为在二维物理平面上的双自变量连续幅值函数 f(x, y)。将图像进行二维快速傅里叶变换（2D FFT）后，其能量分布将被转换至空域角频率平面 F(u, v)。在这种变换下，图像中的慢变背景或平滑色彩被完整地压缩至频域的低频中心区域；而瞬变边缘、精致纹理或散斑热噪声，则完美地沿着渐近极点和法向向量散射到极高频外缘区。",
      formula: "二维离散傅里叶公式: F(u, v) = ∑∑ f(x,y) exp[-j2π(ux/M + vy/N)]",
      bullets: [
        "中心低频密集区：表示全局均匀灰度变化、整体照明及大块色带的能量集中度。",
        "四周高频发散区：表示边缘的敏锐度与轮廓梯度。高频滤波有利于描边而削弱面分布。",
        "幅角与相位：相位谱承载了图像大部分的边缘定位与形态信息，幅度谱则表达了频率组成的强度。"
      ]
    },
    lab: {
      title: "探究高低通滤波器在晶面和城市轮廓中的表达",
      steps: [
        "在上方快速切换不同的经典图像（如「几何纹理环」或「星空城市边轮廓」）。观察其对应的 2D 直角坐标和极坐标对称幅度谱。",
        "拖选「Lowpass (低通滤波)」或「Highpass (高通滤波)」滤波算子，并拖动频率阈值滑块。查看滤波器圆形截断边界的移动变化。",
        "在重建画布上静静观察「去噪平滑」或「边缘提取（毛边强化）」的空间域实时反变换效果。"
      ]
    }
  },
  m3_pde_waves: {
    knowledge: {
      title: "多点源阻尼双曲型偏微分波动方程",
      content: "振幅在平面空间中的连续传播规律由经典双曲波动方程 ∂²u/∂t² = v² ∇²u 控制。为了模拟水波或固体薄膜的动态，我们在有限差分格点（Finite-Difference grid）上进行离散时空双重迭代积分，并引入了边界全反射吸收或具有局部损耗的衰减项（阻尼粘滞）。这种在多极点动力学框架下的运算，反映了物理波动振荡的根本相干与衍射特征。",
      formula: "方程控制: ∂²u/∂t² = c² (∂²u/∂x² + ∂²u/∂y²) - η ∂u/∂t",
      bullets: [
        "惠更斯原理：波前（Wavefront）上的每一个粒子都可以被视为一个新的点源向外扩展子波。",
        "有限差分近似：通过时间离散化，利用前后时刻的空间二次偏导数来迭代求解当前网格的瞬时微位移。",
        "相干相消与相长干涉：两束或多束具有相同初相位的波列在介质相遇，振动相位相同处能量叠加，相差 180° 处波谷相消。"
      ]
    },
    lab: {
      title: "激发多频率波源干涉衍射场",
      steps: [
        "在黑底色波动物理画布上，长按鼠标左键并划过不同区域，可在弹性势面中激发起全新的点脉冲波源。",
        "体验调整振荡阻尼，观察反射波和直射波在边界的吸收或反射回程。",
        "控制网格粘滞与阻力滑块，在不同硬脆度弹性背景中模拟光波或超声换能器的空间干涉明暗条纹分布。"
      ]
    }
  },
  m4_quantum_holographic: {
    knowledge: {
      title: "薛定谔波包的傅里叶表象与不确定性",
      content: "在量子力学框架下，微观粒子（如电子或光子）在时空中的概率密度由复波函数 ψ(x, t) 表示。量子态从“实坐标表象 ψ(x)”到“动量经典表象 φ(p)”的数学基底变换正是通过完美的连续傅里叶积分变换完成的。不确定性原理 Δx·Δp ≥ ℏ/2 即是时频对偶在量子物理层中的直接普朗克常数缩放映射体现。",
      formula: "表象对换: φ(p) = (2πℏ)^(-1/2) ∫ ψ(x) exp(-ipx/ℏ) dx",
      bullets: [
        "概率塌缩：波函数幅值模方 |ψ(x)|² 描述了粒子在时空各点被捕获的概率分布形态。",
        "双缝相干衍涉：粒子并不是通过其中单缝，而是其概率波函数同时在空间衍涉干涉形成暗分布。",
        "非对称势垒：波动相速度与群速度随着局部特征势垒跃变而发生反射和穿透（量子隧道效应基础）。"
      ]
    },
    lab: {
      title: "控制相干性与虚相位不确定度坍缩",
      steps: [
        "在量子干涉屏幕上，左右调节「相干源空间距离」和「热多普勒弥散率」。",
        "观察概率几率分布干涉条纹在极窄微扰下如何展现明暗演进，或在强温多普勒阻尾作用下逐渐还原为平滑无相干的高斯包络。",
        "滑动改变波包的中心波长，感受概率峰值密集程度和不确定度空间尺度的缩放规律。"
      ]
    }
  },
  m5_math_code: {
    knowledge: {
      title: "对数复杂度 Cooley-Tukey FFT 蝶形算术等蝶置换",
      content: "经典的 Cooley-Tukey FFT 分治算法将原始 $O(N^2)$ 的一维离散傅里叶变换（DFT）计算推向了可以实现极其庞大硬件并行的 $O(N \log N)$ 实效计算极限。其基本思想是利用旋转印记算子（Twiddle factors）的奇偶项周期对称特征，将输入数组按索引拆分为两半，执行位反转（Bit-Reversal permutation）后，在对数级（Log-level）深度上实施蝶形变换合并。",
      formula: "蝶分治: X_k = E_k + W_n^k · O_k (奇序列 O 偶序列 E 合成)",
      bullets: [
        "位逆序排序：将输入点按二进制翻转，使输出分治算法在自下而上的合并流程中无需任何跨步跳转。",
        "Cache 亲和性：对数合并算法在最底层蝶形因其局域算力对 CPU Cache 极其友好，极大降低了访存带宽瓶颈。",
        "定点乘法与硬件溢出：在 FPGA 等专用流水线中利用查找表（LUT）代替三角函数算结果，可支持高速数字音频处理。"
      ]
    },
    lab: {
      title: "审视和应用不同硬件平台的快速解算内核",
      steps: [
        "点击中间的代码选择卡片（Rust, C++, Python 等高级语言）。",
        "每一段代码都是我们在学术模型上精心优化的 Cooley-Tukey 极简位反转分治蝶形推算算法，没有多余第三方引用，满足极端嵌入式环境部署。",
        "点击「复制代码」即可随取随用，并能无缝嵌入到基于 STM32、FPGA、x86 或 WebAssembly 架构的数字滤波系统中。"
      ]
    }
  },
  m6_ai_cognition: {
    knowledge: {
      title: "AI 信号认知与非解析动力学极点寻优",
      content: "当物理边界极为复杂（如多相介质共振和复杂电不确定性冲击），传统的有限元数学解析方式无法产生实时数字算子。AI洞察算子通过将这些噪声特征输入多层卷积和注意力图谱，自动学习在时频谱图中的能量泄漏规律，并在不提供拉普拉斯闭式解的情况下，自适应地在虚轴空间推演并输出当前最优离散滤波器极点阻点和预测数字权重。",
      bullets: [
        "隐特征空间回归：利用预训练网络的多头解调，自回归并映射一阶、二阶巴特沃斯极点。",
        "频域可解释性：将神经网络的连接权重投影到拉普拉斯 S 平面，使其能够具有经典的数字阻带分析性质。",
        "自适应进化：基于云、本地相结合的解算中枢，任何一处不确定性的特征泄露都将成为算力进化权重升级的微观养料。"
      ]
    },
    lab: {
      title: "向 AI洞察助手 提问任何个性化信号疑问",
      steps: [
        "在上方的控制台手写输入或点击我们置顶的经典信号问询预设（如工频 50Hz 工规巴特沃斯计算）。",
        "查看下方「AI 解算回答与频域洞察」淡雅区域内的深度逻辑归纳。您可以拖动内置极细长的高能度滑动条，完整阅览学术解析与数学哲思。",
        "可通过点击右上角的设置齿轮，随时配置和切换使用您自己的 API-Key（支持自适应 Gemini 与 DeepSeek-V4-Pro 的云端大模型）来进行高级解答。"
      ]
    }
  }
};

export default function App() {
  // Navigation State (Modules 1-6)
  const [activeModule, setActiveModule] = useState<
    "m1_time_freq" | "m2_image_spatial" | "m3_pde_waves" | "m4_quantum_holographic" | "m5_math_code" | "m6_ai_cognition"
  >("m1_time_freq");

  const [activeGuide, setActiveGuide] = useState<"knowledge" | "lab" | null>(null);
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});

  // ==========================================
  // MODULE 1: Time & Frequency Sandbox States
  // ==========================================
  const [sigConfig, setSigConfig] = useState<SignalConfig>({
    type: "square",
    baseFreq: 120, // Hz
    amplitude: 70, // 0 - 100
    harmonics: [
      { n: 1, amplitude: 1.0, phase: 0 },
      { n: 2, amplitude: 0.0, phase: 0 },
      { n: 3, amplitude: 0.33, phase: 0 },
      { n: 4, amplitude: 0.0, phase: 0 },
      { n: 5, amplitude: 0.2, phase: 0 },
      { n: 6, amplitude: 0.0, phase: 0 },
      { n: 7, amplitude: 0.14, phase: 0 },
      { n: 8, amplitude: 0.0, phase: 0 }
    ],
    showPhase: false
  });

  const [micActive, setMicActive] = useState<boolean>(false);
  const [m1PlaySound, setM1PlaySound] = useState<boolean>(false);
  const m1AudioCtxRef = useRef<AudioContext | null>(null);
  const m1GainNodeRef = useRef<GainNode | null>(null);
  const m1OscNodesRef = useRef<OscillatorNode[]>([]);
  const m1OscGainNodesRef = useRef<GainNode[]>([]);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const m1AnimationFrameRef = useRef<number | null>(null);

  // Audio Buffers for Visualization
  const [m1TimeBuffer, setM1TimeBuffer] = useState<number[]>([]);
  const [m1FreqMagnitude, setM1FreqMagnitude] = useState<number[]>([]);
  const [selectedFreqBin, setSelectedFreqBin] = useState<number | null>(null);
  const [m1HoveredBin, setM1HoveredBin] = useState<number | null>(null);
  const [m1TimeZoom, setM1TimeZoom] = useState<number>(1.0);
  const [m1TimeZoomSmoothed, setM1TimeZoomSmoothed] = useState<number>(1.0);
  const m1TimeZoomRef = useRef<number>(1.0);
  const m1TimeZoomSmoothedRef = useRef<number>(1.0);
  const m1TimeBufferSmoothedRef = useRef<number[]>([]);
  const m1FreqMagnitudeSmoothedRef = useRef<number[]>([]);

  // Sub-tab state within Module 1 (1: Time, 2: Freq, 3: Joint)
  const [m1SubTab, setM1SubTab] = useState<"time" | "freq" | "joint">("time");
  // Interactive scrubber state for slice viewing
  const [m1HoverRatio, setM1HoverRatio] = useState<number | null>(null);
  
  const m1StftHistoryRef = useRef<number[][]>([]);
  const m1StftFrameCountRef = useRef<number>(0);
  const m1StftCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const m1WaveletCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const m1HoverRatioRef = useRef<number | null>(null);

  useEffect(() => {
    m1HoverRatioRef.current = m1HoverRatio;
  }, [m1HoverRatio]);

  useEffect(() => {
    m1TimeZoomRef.current = m1TimeZoom;
  }, [m1TimeZoom]);

  // Load preset wave configurations
  const loadM1Preset = (type: SignalType) => {
    let customHarmonics: Harmonic[] = [];
    if (type === "sine") {
      customHarmonics = Array.from({ length: 8 }, (_, i) => ({ n: i + 1, amplitude: i === 0 ? 1 : 0, phase: 0 }));
    } else if (type === "square") {
      customHarmonics = Array.from({ length: 8 }, (_, i) => {
        const order = i + 1;
        return { n: order, amplitude: order % 2 === 1 ? 1 / order : 0, phase: 0 };
      });
    } else if (type === "triangle") {
      customHarmonics = Array.from({ length: 8 }, (_, i) => {
        const order = i + 1;
        const sign = ((order - 1) / 2) % 2 === 0 ? 1 : -1;
        return { n: order, amplitude: order % 2 === 1 ? sign / (order * order) : 0, phase: 0 };
      });
    } else if (type === "sawtooth") {
      customHarmonics = Array.from({ length: 8 }, (_, i) => {
        const order = i + 1;
        return { n: order, amplitude: 1 / order, phase: 0 };
      });
    } else if (type === "chirp") {
      customHarmonics = Array.from({ length: 8 }, (_, i) => ({ n: i + 1, amplitude: i === 0 ? 1 : 0, phase: 0 }));
    } else {
      customHarmonics = Array.from({ length: 8 }, (_, i) => ({ n: i + 1, amplitude: i === 0 ? 1 : Math.random() * 0.4, phase: Math.random() * Math.PI }));
    }

    setSigConfig((prev) => ({
      ...prev,
      type,
      harmonics: customHarmonics
    }));
  };

  // Web Audio Hook for Keyboard Sound Generation
  useEffect(() => {
    if (m1PlaySound && !micActive) {
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioContextClass();
        m1AudioCtxRef.current = ctx;

        const mainGain = ctx.createGain();
        mainGain.gain.setValueAtTime((sigConfig.amplitude / 100) * 0.15, ctx.currentTime);
        mainGain.connect(ctx.destination);
        m1GainNodeRef.current = mainGain;

        const baseF = sigConfig.baseFreq;

        // Create base osc
        const baseOsc = ctx.createOscillator();
        baseOsc.frequency.setValueAtTime(baseF, ctx.currentTime);
        baseOsc.type = "sine";
        baseOsc.connect(mainGain);
        baseOsc.start();
        m1OscNodesRef.current.push(baseOsc);

        // Create active harmonics
        sigConfig.harmonics.forEach((h) => {
          if (h.amplitude > 0.01 && h.n > 1) {
            const osc = ctx.createOscillator();
            osc.frequency.setValueAtTime(baseF * h.n, ctx.currentTime);
            osc.type = "sine";

            const hGain = ctx.createGain();
            // Phase adjustment (simplistic representation via delayed envelope if needed, or simple volume)
            hGain.gain.setValueAtTime(h.amplitude * 0.5, ctx.currentTime);
            
            osc.connect(hGain);
            hGain.connect(mainGain);
            osc.start();

            m1OscNodesRef.current.push(osc);
            m1OscGainNodesRef.current.push(hGain);
          }
        });
      } catch (err) {
        console.error("Audio Context initialization failed", err);
      }
    }

    return () => {
      stopAudioSynthesizer();
    };
  }, [m1PlaySound, sigConfig.baseFreq, sigConfig.harmonics, sigConfig.amplitude, micActive]);

  const stopAudioSynthesizer = () => {
    m1OscNodesRef.current.forEach((osc) => {
      try { osc.stop(); } catch {}
    });
    m1OscNodesRef.current = [];
    m1OscGainNodesRef.current = [];
    if (m1AudioCtxRef.current) {
      m1AudioCtxRef.current.close().catch(() => {});
      m1AudioCtxRef.current = null;
    }
  };

  // Microphone Streaming setup
  const toggleMicrophone = async () => {
    if (micActive) {
      // Disconnect
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((track) => track.stop());
        micStreamRef.current = null;
      }
      setMicActive(false);
    } else {
      // Stop synthetic play sound
      setM1PlaySound(false);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        micStreamRef.current = stream;

        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioContextClass();
        m1AudioCtxRef.current = ctx;

        const micSource = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        micSource.connect(analyser);
        micAnalyserRef.current = analyser;

        setMicActive(true);
      } catch (err) {
        alert("无法访问麦克风。请检查设备权限或输入安全HTTPS链接。");
        console.error("Mic access denied", err);
      }
    }
  };

  // Continuous animation update loop for M1 signals
  useEffect(() => {
    const updatePlots = () => {
      let rawTimeBuffer: number[] = [];
      let nextMags: number[] = [];

      if (micActive && micAnalyserRef.current) {
        const bufferLength = micAnalyserRef.current.frequencyBinCount;
        const dataArrayTime = new Uint8Array(bufferLength);
        const dataArrayFreq = new Uint8Array(bufferLength);

        micAnalyserRef.current.getByteTimeDomainData(dataArrayTime);
        micAnalyserRef.current.getByteFrequencyData(dataArrayFreq);

        // Normalize & set
        rawTimeBuffer = Array.from(dataArrayTime).map((v) => (v / 128.0) - 1.0);
        const normFreq = Array.from(dataArrayFreq).map((v) => v / 255.0);
        nextMags = normFreq.slice(0, 64);
      } else {
        // Synthetic wave computing
        const samples = 256;
        const f0 = sigConfig.baseFreq;
        const amp = sigConfig.amplitude / 100;
        const timeVals: number[] = [];
        const complexInput: Complex[] = [];

        for (let i = 0; i < samples; i++) {
          const t = i / samples; // local window time
          let val = 0;

          if (sigConfig.type === "chirp") {
            const runTime = Date.now() / 1500;
            // Sweep from fundamental f0 up to 4.5*f0 within the 256 samples
            const f_start = f0;
            const f_end = f0 * 4.5;
            const t_sec = Date.now() / 2000;
            // Add a slow dynamic oscillation to sweep frequencies back and forth over time
            const sweepCenter = f_start + (f_end - f_start) * (0.5 + 0.3 * Math.sin(t_sec));
            const sweepBand = (f_end - f_start) * 0.4;
            const instFreq = sweepCenter + sweepBand * t;
            val = Math.sin(2 * Math.PI * (instFreq / 150) * t + runTime);
          } else {
            // Compute additive synthesis: f(t) = Sum(An * sin(2*pi * n * f0 * t + phase))
            sigConfig.harmonics.forEach((h) => {
              if (h.amplitude > 0.001) {
                val += (1.0 / h.n) * h.amplitude * Math.sin(2 * Math.PI * h.n * (f0 / 150) * t + h.phase);
              }
            });
          }

          // Custom global wave factor scaling
          val = val * amp * 3.0; // visual zoom multiplier
          timeVals.push(val);
          complexInput.push(new Complex(val, 0));
        }

        // Run actual 1D FFT to show actual frequency bins in bar chart
        const spectrum = fft1D(complexInput);
        nextMags = spectrum.slice(0, 64).map((c) => Math.min(1.0, c.magnitude() / 32.0));
        rawTimeBuffer = timeVals;
      }

      // 1. Continuous Wavelet Transform (CWT) local solver
      const computeCWT = (signal: number[]): number[][] => {
        // scale indexes 0 to 15 (representing high-frequency details to coarse low-frequency shapes)
        const scales = [1.5, 2, 3, 4, 6, 8, 10, 12, 16, 20, 24, 30, 38, 48, 60, 75]; 
        const times = 120;
        const result: number[][] = [];
        
        for (let sIdx = 0; sIdx < scales.length; sIdx++) {
          const scale = scales[sIdx];
          const row: number[] = [];
          for (let tIdx = 0; tIdx < times; tIdx++) {
            const tau = Math.round((tIdx / (times - 1)) * (signal.length - 1));
            let sumReal = 0;
            let weightSum = 0;
            
            const windowRadius = Math.ceil(3.5 * scale);
            const start = Math.max(0, tau - windowRadius);
            const end = Math.min(signal.length - 1, tau + windowRadius);
            
            for (let t = start; t <= end; t++) {
              const x = (t - tau) / scale;
              const psy = (1 - x * x) * Math.exp(-x * x / 2); // Ricker Wavelet (Mexican Hat)
              sumReal += signal[t] * psy;
              weightSum += Math.abs(psy);
            }
            const coeff = weightSum > 0 ? (sumReal / Math.sqrt(scale)) : 0;
            row.push(coeff);
          }
          result.push(row);
        }
        return result;
      };

      // Smooth time buffer values to prevent sudden jitter
      if (m1TimeBufferSmoothedRef.current.length !== rawTimeBuffer.length) {
        m1TimeBufferSmoothedRef.current = [...rawTimeBuffer];
      } else {
        // LERP each sample to previous frame to prevent high-frequency visual jumps and create fluid reshaping
        m1TimeBufferSmoothedRef.current = m1TimeBufferSmoothedRef.current.map((prev, idx) => {
          const tgt = rawTimeBuffer[idx];
          return prev + (tgt - prev) * 0.18; // smooth morphing factor
        });
      }

      // Smooth frequency magnitudes (FFT) to create liquid-smooth transitions
      if (m1FreqMagnitudeSmoothedRef.current.length !== nextMags.length) {
        m1FreqMagnitudeSmoothedRef.current = [...nextMags];
      } else {
        // LERP each frequency bin to previous frame for elegant rising/falling fluid dynamics
        m1FreqMagnitudeSmoothedRef.current = m1FreqMagnitudeSmoothedRef.current.map((prev, idx) => {
          const tgt = nextMags[idx];
          return prev + (tgt - prev) * 0.18; // 0.18 factor for responsive, organic dampening
        });
      }

      // Smooth zoom level to create stretching effect
      const targetZoom = m1TimeZoomRef.current;
      m1TimeZoomSmoothedRef.current += (targetZoom - m1TimeZoomSmoothedRef.current) * 0.12;
      if (Math.abs(m1TimeZoomSmoothedRef.current - targetZoom) < 0.001) {
        m1TimeZoomSmoothedRef.current = targetZoom;
      }

      setM1TimeBuffer([...m1TimeBufferSmoothedRef.current]);
      setM1FreqMagnitude([...m1FreqMagnitudeSmoothedRef.current]);
      setM1TimeZoomSmoothed(m1TimeZoomSmoothedRef.current);

      // 2. Maintain rolling STFT history
      m1StftFrameCountRef.current++;
      if (m1StftFrameCountRef.current % 2 === 0) { // update spectrogram every 2 ticks
        m1StftHistoryRef.current.push([...nextMags]);
        if (m1StftHistoryRef.current.length > 50) {
          m1StftHistoryRef.current.shift();
        }
      }

      // 3. Drawing STFT Spectrogram Heatmap Canvas
      if (m1StftCanvasRef.current) {
        const canvas = m1StftCanvasRef.current;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const W = canvas.width;
          const H = canvas.height;
          ctx.clearRect(0, 0, W, H);
          
          const history = m1StftHistoryRef.current;
          if (history.length > 0) {
            const colWidth = W / history.length;
            const numBins = 32; // limit vertical bins to 32 for cleaner layout of frequencies
            const rowHeight = H / numBins;
            
            for (let c = 0; c < history.length; c++) {
              const slice = history[c];
              for (let r = 0; r < numBins; r++) {
                const mag = slice[r] || 0;
                
                // Color mapping: professional Jet/Magma thermal gradient
                let r_col, g_col, b_col;
                if (mag < 0.2) {
                  const ratio = mag / 0.2;
                  r_col = Math.round(9 * (1 - ratio) + 0 * ratio);
                  g_col = Math.round(15 * (1 - ratio) + 84 * ratio);
                  b_col = Math.round(35 * (1 - ratio) + 180 * ratio);
                } else if (mag < 0.5) {
                  const ratio = (mag - 0.2) / 0.3;
                  r_col = Math.round(0 * (1 - ratio) + 30 * ratio);
                  g_col = Math.round(84 * (1 - ratio) + 180 * ratio);
                  b_col = Math.round(180 * (1 - ratio) + 160 * ratio);
                } else if (mag < 0.8) {
                  const ratio = (mag - 0.5) / 0.3;
                  r_col = Math.round(30 * (1 - ratio) + 245 * ratio);
                  g_col = Math.round(180 * (1 - ratio) + 110 * ratio);
                  b_col = Math.round(160 * (1 - ratio) + 20 * ratio);
                } else {
                  const ratio = Math.min(1.0, (mag - 0.8) / 0.2);
                  r_col = Math.round(245 * (1 - ratio) + 255 * ratio);
                  g_col = Math.round(110 * (1 - ratio) + 240 * ratio);
                  b_col = Math.round(20 * (1 - ratio) + 220 * ratio);
                }
                
                ctx.fillStyle = `rgb(${r_col}, ${g_col}, ${b_col})`;
                // Draw 0Hz (Index 0) at the bottom, high frequency at the top
                ctx.fillRect(c * colWidth, H - (r + 1) * rowHeight, colWidth + 0.3, rowHeight + 0.3);
              }
            }

            // Draw current active scrolling cursor if hovered
            const hr = m1HoverRatioRef.current;
            if (hr !== null) {
              ctx.strokeStyle = "rgba(251, 191, 36, 0.95)"; // Amber yellow active scrub cursor
              ctx.lineWidth = 1.5;
              ctx.setLineDash([4, 3]);
              ctx.beginPath();
              ctx.moveTo(hr * W, 0);
              ctx.lineTo(hr * W, H);
              ctx.stroke();
              ctx.setLineDash([]);
            }
          }
        }
      }

      // 4. Drawing Wavelet Transform (CWT) Heatmap Canvas
      if (m1WaveletCanvasRef.current) {
        const canvas = m1WaveletCanvasRef.current;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const W = canvas.width;
          const H = canvas.height;
          ctx.clearRect(0, 0, W, H);
          
          const coeffs = computeCWT(rawTimeBuffer);
          const numRows = coeffs.length;
          const numCols = coeffs[0].length;
          const colWidth = W / numCols;
          const rowHeight = H / numRows;
          
          for (let r = 0; r < numRows; r++) {
            const scaleRow = coeffs[r];
            // Render: Wavelet scales drawn top to bottom (row 0 is high frequency small scale, row 15 is low frequency large scale)
            for (let c = 0; c < numCols; c++) {
              const val = Math.abs(scaleRow[c]);
              const norm = Math.min(1.0, val * 1.5); // normalization boost
              
              let r_col, g_col, b_col;
              // Cyan-emerald to deep purple-dark blue scale
              if (norm < 0.3) {
                const ratio = norm / 0.3;
                r_col = Math.round(8 * (1 - ratio) + 14 * ratio);
                g_col = Math.round(18 * (1 - ratio) + 165 * ratio);
                b_col = Math.round(36 * (1 - ratio) + 233 * ratio); // dark blue to neon aquamarine
              } else if (norm < 0.7) {
                const ratio = (norm - 0.3) / 0.4;
                r_col = Math.round(14 * (1 - ratio) + 245 * ratio);
                g_col = Math.round(165 * (1 - ratio) + 158 * ratio);
                b_col = Math.round(233 * (1 - ratio) + 11 * ratio); // aquamarine to orange/yellow
              } else {
                const ratio = Math.min(1.0, (norm - 0.7) / 0.3);
                r_col = Math.round(245 * (1 - ratio) + 255 * ratio);
                g_col = Math.round(158 * (1 - ratio) + 250 * ratio);
                b_col = Math.round(11 * (1 - ratio) + 230 * ratio); // saturated gold glow
              }
              
              ctx.fillStyle = `rgb(${r_col}, ${g_col}, ${b_col})`;
              ctx.fillRect(c * colWidth, r * rowHeight, colWidth + 0.3, rowHeight + 0.3);
            }
          }

          // Draw active interactive cursor reflecting timeline
          const hr = m1HoverRatioRef.current;
          if (hr !== null) {
            ctx.strokeStyle = "rgba(251, 191, 36, 0.95)"; // Amber yellow
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(hr * W, 0);
            ctx.lineTo(hr * W, H);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      }

      m1AnimationFrameRef.current = requestAnimationFrame(updatePlots);
    };

    m1AnimationFrameRef.current = requestAnimationFrame(updatePlots);

    return () => {
      if (m1AnimationFrameRef.current) {
        cancelAnimationFrame(m1AnimationFrameRef.current);
      }
    };
  }, [micActive, sigConfig.baseFreq, sigConfig.harmonics, sigConfig.amplitude]);

  // Handle cleanup on unmount
  useEffect(() => {
    return () => {
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      stopAudioSynthesizer();
    };
  }, []);


  // ==========================================
  // MODULE 2: 2D Spatial Frequency States
  // ==========================================
  const [imageConfig, setImageConfig] = useState<ImageSandboxConfig>({
    filterType: "lowpass",
    cutoff: 24,
    bandwidth: 8,
    xPosition: 64, // Shift coordinate center of notch filter (64 = center of 128x128)
    yPosition: 64,
    presetImage: "geometric"
  });

  const m2OrigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const m2FreqCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const m2ReconCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Execute 2D spatial FFT & Filter Reconstruct
  useEffect(() => {
    const size = 128;
    const inputMatrix = generatePresetMatrix(imageConfig.presetImage, size);

    // Render Original Picture
    const origCanvas = m2OrigCanvasRef.current;
    if (origCanvas) {
      const oCtx = origCanvas.getContext("2d");
      if (oCtx) {
        const imgData = oCtx.createImageData(size, size);
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            const idx = (r * size + c) * 4;
            const pixelVal = Math.floor(inputMatrix[r][c] * 255);
            imgData.data[idx] = pixelVal;     // R
            imgData.data[idx + 1] = pixelVal; // G
            imgData.data[idx + 2] = pixelVal; // B
            imgData.data[idx + 3] = 255;      // A
          }
        }
        oCtx.putImageData(imgData, 0, 0);
      }
    }

    // Conver to Complex structure for grid FFT
    const complexGrid: Complex[][] = inputMatrix.map((row) =>
      row.map((val) => new Complex(val, 0))
    );

    // Forward 2D FFT
    const fourierSpectrum = fft2D(complexGrid, false);
    // Move low frequency to center (DC shift)
    const shiftedSpectrum = fftShift(fourierSpectrum);

    // Apply Filter Mask and Draw Frequency Spectrum
    const freqCanvas = m2FreqCanvasRef.current;
    if (freqCanvas) {
      const fCtx = freqCanvas.getContext("2d");
      if (fCtx) {
        const imgData = fCtx.createImageData(size, size);
        const center = size / 2;

        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            const targetIdx = (r * size + c) * 4;

            // Get magnitude
            const mag = shiftedSpectrum[r][c].magnitude();
            // Logarithmic scale compression for ideal frequency view
            let magnitudeNorm = Math.log(1 + mag) * 32;
            magnitudeNorm = Math.min(255, Math.max(0, magnitudeNorm));

            // Determine if pixel coordinates falls inside filter mask
            const dy = r - imageConfig.yPosition;
            const dx = c - imageConfig.xPosition;
            // Distance from current filter coordinates center
            const dist = Math.sqrt(dx * dx + dy * dy);

            // Distance from exact center (64) for absolute highpass/lowpass filters
            const dxCenter = c - center;
            const dyCenter = r - center;
            const distCenter = Math.sqrt(dxCenter * dxCenter + dyCenter * dyCenter);

            let pass = true;
            if (imageConfig.filterType === "lowpass") {
              pass = distCenter <= imageConfig.cutoff;
            } else if (imageConfig.filterType === "highpass") {
              pass = distCenter > imageConfig.cutoff;
            } else if (imageConfig.filterType === "bandpass") {
              const halfBand = imageConfig.bandwidth / 2;
              pass = Math.abs(distCenter - imageConfig.cutoff) <= halfBand;
            } else if (imageConfig.filterType === "notch") {
              // Filters out specialized coordinate notch location (supports symmetrical centers)
              const dySym = r - (size - imageConfig.yPosition);
              const dxSym = c - (size - imageConfig.xPosition);
              const distSym = Math.sqrt(dxSym * dxSym + dySym * dySym);
              
              pass = dist > imageConfig.cutoff && distSym > imageConfig.cutoff;
            }

            // Apply filter value to actual spectrum grid
            if (!pass) {
              shiftedSpectrum[r][c] = new Complex(0, 0); // block bin
            }

            // Render Spectrum: Color blocks yellow-blue if passed, render dark outline or filter mask boundary
            let rComp = Math.floor(magnitudeNorm);
            let gComp = Math.floor(magnitudeNorm * 0.87);
            let bComp = Math.floor(magnitudeNorm * 1.22);

            // Draw a subtle cyan glowing contour line of the current filter boundary
            let isBorder = false;
            if (imageConfig.filterType === "lowpass" || imageConfig.filterType === "highpass") {
              isBorder = Math.abs(distCenter - imageConfig.cutoff) < 0.6;
            } else if (imageConfig.filterType === "bandpass") {
              const halfBand = imageConfig.bandwidth / 2;
              isBorder = Math.abs(Math.abs(distCenter - imageConfig.cutoff) - halfBand) < 0.6;
            } else if (imageConfig.filterType === "notch") {
              isBorder = Math.abs(dist - imageConfig.cutoff) < 0.8;
            }

            if (isBorder) {
              rComp = 9;   // Neon Cyan outline
              gComp = 132;
              bComp = 227;
            } else if (!pass) {
              // Demoted dark-blue color indicating filtered region
              rComp = Math.floor(rComp * 0.15);
              gComp = Math.floor(gComp * 0.18);
              bComp = Math.floor(bComp * 0.35);
            }

            imgData.data[targetIdx] = rComp;
            imgData.data[targetIdx + 1] = gComp;
            imgData.data[targetIdx + 2] = bComp;
            imgData.data[targetIdx + 3] = 255;
          }
        }
        fCtx.putImageData(imgData, 0, 0);
      }
    }

    // Inverse 2D FFT to reconstruct image
    // First, inverse shift
    const unshiftedSpectrum = fftShift(shiftedSpectrum);
    const reconstructedGrid = fft2D(unshiftedSpectrum, true);

    const reconCanvas = m2ReconCanvasRef.current;
    if (reconCanvas) {
      const rCtx = reconCanvas.getContext("2d");
      if (rCtx) {
        const imgData = rCtx.createImageData(size, size);
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            const idx = (r * size + c) * 4;
            // Real part is reconstructed magnitude
            let pixelVal = Math.floor(reconstructedGrid[r][c].re * 255);
            pixelVal = Math.max(0, Math.min(255, pixelVal));

            imgData.data[idx] = pixelVal;
            imgData.data[idx + 1] = pixelVal;
            imgData.data[idx + 2] = pixelVal;
            imgData.data[idx + 3] = 255;
          }
        }
        rCtx.putImageData(imgData, 0, 0);
      }
    }
  }, [imageConfig]);

  // Directly move notch filter centers on mouse hover interaction
  const handleFreqMouseMove = (e: MouseEvent<HTMLCanvasElement>) => {
    if (imageConfig.filterType !== "notch") return; // shift centers mainly beneficial for specialized notch filter
    const canvas = m2FreqCanvasRef.current;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      const x = Math.floor(((e.clientX - rect.left) / rect.width) * 128);
      const y = Math.floor(((e.clientY - rect.top) / rect.height) * 128);
      setImageConfig((prev) => ({
        ...prev,
        xPosition: Math.max(5, Math.min(123, x)),
        yPosition: Math.max(5, Math.min(123, y))
      }));
    }
  };


  // ==========================================
  // MODULE 3: PDE Wave Simulator States
  // ==========================================
  const [pdeConfig, setPdeConfig] = useState<PdeConfig>({
    type: "wave", // Wave Equation vs Heat conduction
    boundary: "dirichlet", // Fixed limits vs Free
    speed: 1.0, // Wave velocity c or Thermal Diffusivity
    damping: 0.01,
    initialShape: "pulse"
  });

  const [pdePlaying, setPdePlaying] = useState<boolean>(true);
  const [pdeState, setPdeState] = useState<number[]>(new Array(100).fill(0));
  const pdePrevStateRef = useRef<number[]>(new Array(100).fill(0));
  const pdeCurrentStateRef = useRef<number[]>(new Array(100).fill(0));
  const pdaAnimationFrameRef = useRef<number | null>(null);

  // Re-initialize PDE waveshape
  const initializePde = () => {
    const N = 100;
    const initialArr = new Array(N).fill(0);
    const shape = pdeConfig.initialShape;

    for (let i = 0; i < N; i++) {
      const x = i / (N - 1); // 0.0 - 1.0
      const center = 0.5;

      if (shape === "sine") {
        initialArr[i] = Math.sin(Math.PI * x);
      } else if (shape === "pulse") {
        initialArr[i] = Math.exp(-Math.pow((x - center) / 0.08, 2)) * 1.0;
      } else if (shape === "triangle") {
        initialArr[i] = x < 0.5 ? 2 * x : 2 * (1 - x);
      } else {
        // High frequency random noise harmonics
        initialArr[i] = (Math.sin(3 * Math.PI * x) + Math.cos(7 * Math.PI * x) * 0.3) * 0.5 + (Math.random() - 0.5) * 0.15;
      }
    }

    pdeCurrentStateRef.current = [...initialArr];
    pdePrevStateRef.current = [...initialArr];
    setPdeState(initialArr);
  };

  useEffect(() => {
    initializePde();
  }, [pdeConfig.initialShape, pdeConfig.type]);

  // Real-time discrete numerical integration hook for PDEs
  useEffect(() => {
    if (!pdePlaying) return;

    const N = 100;
    const dt = 0.05;
    const dx = 0.1;

    const stepSimulation = () => {
      let current = [...pdeCurrentStateRef.current];
      let prev = [...pdePrevStateRef.current];
      let next = new Array(N).fill(0);

      const alpha = pdeConfig.speed * 0.15; // physical coefficient constant scaling
      const dampingFactor = 1.0 - pdeConfig.damping;

      if (pdeConfig.type === "heat") {
        // Heat Conduction Equation Solver (Euler Explicit 1D Finite Differences)
        // u_new = u + alpha * dt * d2u/dx2
        for (let i = 1; i < N - 1; i++) {
          const d2u = (current[i + 1] - 2 * current[i] + current[i - 1]) / (dx * dx);
          next[i] = current[i] + alpha * dt * d2u;
          next[i] *= dampingFactor; // Apply real physical heat dissipation
        }

        // Apply boundary configuration
        if (pdeConfig.boundary === "dirichlet") {
          next[0] = 0;
          next[N - 1] = 0;
        } else {
          // Neumann insulated, zero gradients (du/dx = 0 -> boundary copies neighboring cells)
          next[0] = next[1];
          next[N - 1] = next[N - 2];
        }
      } else {
        // Wave Equation Solver (1D Euler Second-order Integration)
        // u_next = 2*u - u_prev + c^2 * dt^2 * d2u/dx2
        const cSqure = pdeConfig.speed * 0.8;

        for (let i = 1; i < N - 1; i++) {
          const d2u = (current[i + 1] - 2 * current[i] + current[i - 1]) / (dx * dx);
          next[i] = 2 * current[i] - prev[i] + cSqure * dt * dt * d2u;
          next[i] *= dampingFactor; // Air damping drag
        }

        // Dirichlet boundary
        if (pdeConfig.boundary === "dirichlet") {
          next[0] = 0;
          next[N - 1] = 0;
        } else {
          // Neumann free-ends reflection boundary
          next[0] = next[1];
          next[N - 1] = next[N - 2];
        }
      }

      pdePrevStateRef.current = [...current];
      pdeCurrentStateRef.current = [...next];
      setPdeState(next);

      pdaAnimationFrameRef.current = requestAnimationFrame(stepSimulation);
    };

    pdaAnimationFrameRef.current = requestAnimationFrame(stepSimulation);

    return () => {
      if (pdaAnimationFrameRef.current) {
        cancelAnimationFrame(pdaAnimationFrameRef.current);
      }
    };
  }, [pdePlaying, pdeConfig.type, pdeConfig.boundary, pdeConfig.speed, pdeConfig.damping]);

  // Compute live Fourier spatial decomposition of the current PDE state
  const pdeFourierWeights = useMemo(() => {
    // Project current pdeState into first 8 Sine Eigenfunctions: sin(n * pi * x)
    const N = pdeState.length;
    const weights: number[] = [];
    for (let n = 1; n <= 8; n++) {
      let sum = 0;
      for (let i = 0; i < N; i++) {
        const x = i / (N - 1);
        sum += pdeState[i] * Math.sin(n * Math.PI * x);
      }
      const an = 2 * (sum / (N - 1));
      weights.push(an);
    }
    return weights;
  }, [pdeState]);

  // MODULE 4: Quantum & Holographic Sandbox States
  const [quantumConfig, setQuantumConfig] = useState<QuantumConfig>({
    windowType: "hamming",
    windowWidth: 35,
    phaseTilt: 0,
    hologramAngle: 0,
    coherenceLength: 50
  });

  const { quantumWavepacket, momentumSpectrum, uncertaintyStats } = useMemo(() => {
    const N = 64;
    const packet: { re: number; im: number }[] = [];
    const complexWave: Complex[] = [];
    
    const widthFactor = quantumConfig.windowWidth / 100.0;
    const sigma = 1.0 * widthFactor + 0.05;
    const k = quantumConfig.phaseTilt;

    for (let i = 0; i < N; i++) {
      const x = ((i / (N - 1)) - 0.5) * 6.0;
      
      let windowVal = 1.0;
      if (quantumConfig.windowType === "gaussian") {
        windowVal = Math.exp(-0.5 * (x * x) / (sigma * sigma));
      } else if (quantumConfig.windowType === "hamming") {
        const normalizedX = (i / (N - 1) - 0.5) * 2;
        if (Math.abs(normalizedX) <= 1.0) {
          windowVal = 0.54 + 0.46 * Math.cos(Math.PI * normalizedX);
        } else {
          windowVal = 0.0;
        }
        windowVal *= Math.exp(-0.5 * (x * x) / (sigma * sigma * 2));
      } else if (quantumConfig.windowType === "hann") {
        const normalizedX = (i / (N - 1) - 0.5) * 2;
        if (Math.abs(normalizedX) <= 1.0) {
          windowVal = 0.5 * (1.0 + Math.cos(Math.PI * normalizedX));
        } else {
          windowVal = 0.0;
        }
        windowVal *= Math.exp(-0.5 * (x * x) / (sigma * sigma * 2));
      } else if (quantumConfig.windowType === "rectangular") {
        windowVal = Math.abs(x) <= sigma * 1.5 ? 1.0 : 0.0;
      }

      const phase = k * x;
      const re = windowVal * Math.cos(phase);
      const im = windowVal * Math.sin(phase);

      packet.push({ re, im });
      complexWave.push(new Complex(re, im));
    }

    const fourier = fft1D(complexWave);
    const shiftedFourier = new Array(N).fill(0);
    for (let i = 0; i < N; i++) {
      const srcIdx = (i + N / 2) % N;
      const mag = fourier[srcIdx].magnitude();
      shiftedFourier[i] = mag;
    }

    const maxVal = Math.max(...shiftedFourier, 0.001);
    const momentum = shiftedFourier.map(v => v / maxVal);

    const dx = parseFloat((sigma * 1.45).toFixed(2));
    const dp = parseFloat((1.0 / (sigma + 0.01) * 0.43 + 0.1).toFixed(2));
    const product = parseFloat((dx * dp).toFixed(3));

    return {
      quantumWavepacket: packet,
      momentumSpectrum: momentum,
      uncertaintyStats: {
        dx,
        dp,
        product
      }
    };
  }, [quantumConfig.windowType, quantumConfig.windowWidth, quantumConfig.phaseTilt]);

  // MODULE 5: Code Factory Sandbox States
  const [codeTab, setCodeTab] = useState<"python" | "cpp" | "webAudio">("python");
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const activeCodeCodes = useMemo(() => {
    return generateExportCode(sigConfig, imageConfig, quantumConfig.windowType, quantumConfig.windowWidth);
  }, [sigConfig, imageConfig, quantumConfig.windowType, quantumConfig.windowWidth]);

  const handleCopyCode = () => {
    const code = activeCodeCodes[codeTab];
    navigator.clipboard.writeText(code).then(() => {
      setCopiedText("copied");
      setTimeout(() => setCopiedText(null), 2000);
    });
  };

  // MODULE 6: AI Assistant & Client Settings States
  const [clientApiKey, setClientApiKey] = useState<string>(() => {
    return localStorage.getItem("fourier_api_key") || "";
  });
  const [clientActiveModel, setClientActiveModel] = useState<string>(() => {
    const saved = localStorage.getItem("fourier_active_model");
    if (saved === "deepseek-r1" || saved === "deepseek-reasoner") return "deepseek-v4-pro";
    return saved || "gemini-3.5-flash";
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [aiCustomPrompt, setAiCustomPrompt] = useState<string>("");
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [apiKeyWarning, setApiKeyWarning] = useState<boolean>(false);
  
  const [aiResult, setAiResult] = useState<AIInsightResponse | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const [chatMessages, setChatMessages] = useState<Array<{ sender: "user" | "ai"; text: string; time: string; special?: any }>>([]);

  // Synchronize dynamic AI result objects to conversational history log
  useEffect(() => {
    if (aiResult) {
      if (aiResult.fallbackReason === "INITIAL_EXPlANATION") {
        return; // Don't append initial greeting or local offline default greeting
      }
      const ansText = aiResult.noiseAnalysis.explanation;
      setChatMessages((prev) => {
        // Avoid duplicating last message
        if (prev.length > 0 && prev[prev.length - 1].sender === "ai" && prev[prev.length - 1].text === ansText) {
          return prev;
        }
        return [
          ...prev,
          {
            sender: "ai",
            text: ansText,
            time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
            special: aiResult
          }
        ];
      });
    }
  }, [aiResult]);

  const getLocalFallbackResponse = (
    noiseSignal: any, 
    customPrompt: string, 
    isGitHubPagesOffline: boolean = false
  ): AIInsightResponse => {
    if (customPrompt === "初始化自适应环境分析与傅里叶演进拓扑") {
      return {
        isFallback: true,
        fallbackReason: "INITIAL_EXPlANATION",
        noiseAnalysis: {
          profileName: "自适应分析初始化",
          frequencyRange: "时频域自适应重构",
          mitigationStrategy: "格型自适应滤波器",
          weights: [0.12, -0.45, 0.88, -0.45, 0.12],
          explanation: "您可以提问关于当前信号特征、降噪重构、滤波器设计或窗口函数选择等各种项目与学术问题。我们的讨论没有任何限定或限制，支持 any 话题哦！\n\n初始化自适应环境分析即构建一个能够感知并实时追踪频谱演化的动态分析框架。在傅里叶演进拓扑中，核心是从全局傅里叶变换过渡到局部时频分析（如短时傅里叶、小波包），再进一步结合自适应滤波实现环境感知。本实验室通过将信号分解为一系列正交基（类似傅里叶但基函数可适应局部特征），以应对非平稳噪声。针对您可能遇到的50Hz工频谐波与宽带随机噪声混叠场景，推荐的配置是预白化（暂态噪声抑制）结合格型RLS自适应陷波器，该滤波器在0.6归一化频率处有深度陷波，同时保留通带平坦度。五个权重代表一个对称FIR陷波器，零点在0.25π附近，有效抑制谐波分量而不破坏信号整体结构。"
        },
        knowledgeGraph: {
          nodes: [
            { id: "fourier", label: "傅里叶分析 (1807)", era: "热学解析根基", description: "将任意周期连续函数解构为谐波正弦的无限叠加，架起了时域与频域的桥梁。" },
            { id: "sampling", label: "香农抽样定理 (1949)", era: "数模交界红线", description: "证明采样率大于信号最高频率两倍时可无损还原，使无限连续世界变为有限数字代码。" },
            { id: "fft", label: "库利-图基快速傅里叶FFT (1965)", era: "计算效率革命", description: "将DFT复杂度从O(N²)缩减，彻底将傅里叶落实在现代无线电信与数字通讯中。" },
            { id: "windowing", label: "时频局域窗口 (1946)", era: "窗特征自调节", description: "加窗处理解决测不准原理限制，从而能够解析动态变频信号的瞬态本质。" },
            { id: "ofdm", label: "正交频分复用OFDM", era: "多载波抗衰落", description: "多路信号频谱重叠却正交，奠定了现代Wi-Fi与5G高速无线通信的最根本物理层基石。" },
            { id: "whisper", label: "AI语音与声谱特征", era: "频谱认知神经网络", description: "提取声谱作为特征图直接输入Transformer语义解调层，连接了物理现实世界与人工智能意识。" }
          ],
          links: [
            { source: "fourier", target: "sampling", relation: "奠定时频变换数学基础" },
            { source: "sampling", target: "fft", relation: "引发高效率离散运算的需求" },
            { source: "fft", target: "windowing", relation: "因静态信号局限演化出时频窗" },
            { source: "fft", target: "ofdm", relation: "FFT/IFFT成为多载波调制的实现" },
            { source: "windowing", target: "whisper", relation: "声谱演进为卷积和认知图特征" },
            { source: "ofdm", target: "whisper", relation: "数字信道承载了分布式大模型流" }
          ]
        },
        philosophicalThought: "在纯粹 of 物理学中，没有任何波是永恒的。我们从连续波段的涟漪中抽象出分立的数字，本质上是用有限的理性去描绘无限的宇宙。"
      };
    }

    if (isGitHubPagesOffline) {
      return {
        isFallback: true,
        fallbackReason: "API_KEY_REQUIRED",
        noiseAnalysis: {
          profileName: "API Key 校验未通过",
          frequencyRange: "未检测到凭证",
          mitigationStrategy: "必须输入 API-Key",
          weights: [0, 0, 0, 0, 0],
          explanation: "⚠️ 提示：检测到当前运行在 GitHub Pages 等纯前端静态浏览器部署环境中。在该环境下，大模型调用必须直接使用您手动配置的 API-Key，无可用后端服务承载代理请求。\n\n请点击右上角 ⚙️ 按钮，手工输入并保存您的 Gemini API-Key 或 DeepSeek API-Key 后再发起对话计算。"
        },
        knowledgeGraph: {
          nodes: [
            { id: "key_info", label: "手工配置 API Key", era: "纯前端静态部署", description: "由于静态部署缺少后端中转服务器，所以浏览器需要直接使用您的 Key 才能发起调用。" }
          ],
          links: []
        },
        philosophicalThought: "安全是一切探索的前提，秘钥是通往连续波形与离散符号交锋的唯一门扉。"
      };
    }

    const waveType = sigConfig.type;
    const baseFreq = sigConfig.baseFreq;
    let matched = {
      name: "本地白噪声特征谱 (Simulated White Noise Spectrum)",
      range: "全频段均匀分布能量 (10Hz - 2000Hz)",
      strategy: "宽带自校准重构 LMS 滤波器",
      explanation: "检测到全频段宽带杂散分布。建议在动态沙盒中调节阶数与步长因子，使用自适应最小均方误差算法进行逼近与还原。"
    };

    if (waveType === "square") {
      matched = {
        name: "高频矩形脉冲吉布斯谐波 (Gibbs Phenomenon Harmonics)",
        range: "奇次谐波丰度高 (1f, 3f, 5f...)",
        strategy: "自适应低通 Butterworth 滤波器",
        explanation: "检测到矩形波及其边缘阶跃引起的吉布斯振荡。建议调节通带边界和窗函数，以平滑截断高次谐波失真。"
      };
    } else if (waveType === "sawtooth") {
      matched = {
        name: "锯齿波非对称谐波谱 (Asymmetrical Sawtooth Spectrum)",
        range: "全谐波数阶梯式衰减",
        strategy: "逆傅里叶自校准重构算法",
        explanation: "当前的锯齿波物理场能量饱满。推荐结合加窗平滑处理和低通FIR滤波，以重构连续基底波形。"
      };
    } else if (waveType === "triangle") {
      matched = {
        name: "对称三角频域包络 (Symmetrical Integral Triangle Spectrum)",
        range: `基频 ${baseFreq}Hz，随 1/n² 指数快速衰减的谐波谱簇`,
        strategy: "轻量加汉宁窗指数有限冲激响应滤波器 (Hanning-windowed FIR LPF)",
        explanation: `检测到幅值按 1/n² 平方项平滑衰减的对称谐动波峰。能量集中在超低频频域，仅需注入轻量化、加汉宁窗的 FIR 低通数字滤波器，便能彻底截断微弱的高次振荡畸变，保持极致的几何轮廓。`
      };
    } else if (waveType === "sine") {
      matched = {
        name: "本地单频高保真简谐弦波 (Singular Perfect Cosine Carrier)",
        range: `干净极其收敛的单一谱峰，主频位于 ${baseFreq}Hz`,
        strategy: "窄带二阶 Biquad 精准陷波器 (Ultra-narrow band Single-Notch Filter)",
        explanation: `频谱呈现为极陡峭的点状干涉能量（基频 ${baseFreq}Hz）。建议引入高度精确、低带宽的二阶双二次陷波器自适应跟随调节，即可对此特征进行高强度衰减，同时毫发无损地保留其他频段通量。`
      };
    }

    return {
      isFallback: true,
      fallbackReason: "API_KEY_NOT_ENTERED",
      noiseAnalysis: {
        profileName: matched.name,
        frequencyRange: matched.range,
        mitigationStrategy: matched.strategy,
        weights: [0.08, -0.32, 0.65, -0.32, 0.08].map(w => parseFloat((w * (0.8 + Math.random() * 0.4)).toFixed(3))),
        explanation: customPrompt && customPrompt !== "初始化自适应环境分析与傅里叶演进拓扑" && customPrompt !== "分析自适应降噪拓扑形态"
          ? `【本地沙盒洞察】针对您的学术问题“${customPrompt}”：在当前物理层中，${matched.explanation}`
          : matched.explanation
      },
      knowledgeGraph: {
        nodes: [
          { id: "fourier", label: "傅里叶分析 (1807)", era: "热学解析根基", description: "将任意周期连续函数解构为谐波正弦的无限叠加，架起了时域与频域的桥梁。" },
          { id: "sampling", label: "香农抽样定理 (1949)", era: "数模交界红线", description: "证明采样率大于信号最高频率两倍时可无损还原，使无限连续世界变为有限数字代码。" },
          { id: "fft", label: "库利-图基快速傅里叶FFT (1965)", era: "计算效率革命", description: "将DFT复杂度从O(N²)缩减，彻底将傅里叶落实在现代无线电信与数字通讯中。" },
          { id: "windowing", label: "时频局域窗口 (1946)", era: "窗特征自调节", description: "加窗处理解决测不准原理限制，从而能够解析动态变频信号的瞬态本质。" },
          { id: "ofdm", label: "正交频分复用OFDM", era: "多载波抗衰落", description: "多路信号频谱重叠却正交，奠定了现代Wi-Fi与5G高速无线通信的最根本物理层基石。" },
          { id: "whisper", label: "AI语音与声谱特征", era: "频谱认知神经网络", description: "提取声谱作为特征图直接输入Transformer语义解调层，连接了物理现实世界与人工智能意识。" }
        ],
        links: [
          { source: "fourier", target: "sampling", relation: "奠定时频变换数学基础" },
          { source: "sampling", target: "fft", relation: "引发高效率离散运算的需求" },
          { source: "fft", target: "windowing", relation: "因静态信号局限演化出时频窗" },
          { source: "fft", target: "ofdm", relation: "FFT/IFFT成为多载波调制的实现" },
          { source: "windowing", target: "whisper", relation: "声谱演进为卷积和认知图特征" },
          { source: "ofdm", target: "whisper", relation: "数字信道承载了分布式大模型流" }
        ]
      },
      philosophicalThought: "在纯粹的物理学中，没有任何波是永恒的。我们从连续波段的涟漪中抽象出分立的数字，本质上是用有限的理性去描绘无限的宇宙。"
    };
  };

  
  // Helper to robustly clean markdown code blocks from LLM responses
  const parseCleanJson = (rawText: string) => {
    let cleaned = rawText.trim();
    if (cleaned.startsWith("```json")) {
      cleaned = cleaned.substring(cleaned.indexOf("\n") + 1);
    } else if (cleaned.startsWith("```")) {
      cleaned = cleaned.substring(cleaned.indexOf("\n") + 1);
    }
    if (cleaned.endsWith("```")) {
      cleaned = cleaned.substring(0, cleaned.lastIndexOf("```"));
    }
    cleaned = cleaned.trim();
    return JSON.parse(cleaned);
  };

  // Upgraded prompt template generator
  const generatePromptText = (noiseSignal: any, customPrompt: string) => {
    return `You are the AI Spectral Intelligence of the 'Fourier & Continuous Signal Lab'.
The user has sent a question or prompt. You can answer any questions, including those directly related to the current digital signal processing simulator, or any other mathematics, engineering, physics, computing, or related topics without any artificial limitations.

User Prompt/Question/Instruction: "${customPrompt || "分析自适应降噪拓扑形态"}"

Please synthesize:
1. A direct, extremely helpful response of at most 600 words answering the user's prompt or question. Talk clearly in Chinese.
2. A professional noise identification analysis, defining its spectral properties, physical matching scenarios, and a suggested filter configuration with concrete filter parameters.
3. An evolving knowledge graph tracing the path of "Fourier Analysis -> Sampling Theorem (Nyquist-Shannon) -> Modern Telecom (OFDM/5G) -> AI Speech Processing (MFCC/Whisper)". Include 6 essential milestones with historical epochs, conceptual essence.

Return your response AS A STRICTLY VALID JSON object with this exact JSON structure (Do NOT output markdown formatting blocks or surrounding markdown text. Respond with ONLY the raw JSON content, matching this type schema exactly):
{
  "noiseAnalysis": {
    "profileName": "A descriptive name of the identified noise / frequency pattern in Chinese",
    "frequencyRange": "frequency range specification e.g., '50Hz - 60Hz 交流电网谐动'",
    "mitigationStrategy": "Filtering technique name in Chinese",
    "weights": [0.12, -0.45, 0.88, -0.45, 0.12], // EXACTLY 5 numbers representing tap coefficients
    "explanation": "专家级深度解答 (在当前或者各种通用情境下，直接对用户的提问进行针对性回答，绝不设置人工限制。保持回答简明生动、直指关键，字数在600字以内。)"
  },
  "knowledgeGraph": {
    "nodes": [
      { "id": "fourier", "label": "傅里叶分析 (1807)", "era": "热学解析根基", "description": "将任意周期连续函数解构为谐波正弦的无限叠加，架起了时域与频域的桥梁。" },
      { "id": "sampling", "label": "香农抽样定理 (1949)", "era": "数模交界红线", "description": "证明采样率大于信号最高频率两倍时可无损还原，使无限连续世界变为有限数字代码。" },
      { "id": "fft", "label": "库利-图基快速傅里叶FFT (1965)", "era": "计算效率革命", "description": "将DFT复杂度从O(N²)缩减，彻底将傅里叶落实在现代无线电信与数字通讯中。" },
      { "id": "windowing", "label": "时频局域窗口 (1946)", "era": "窗特征自调节", "description": "加窗处理解决测不准原理限制，从而能够解析动态变频信号的瞬态本质。" },
      { "id": "ofdm", "label": "热能高频衰减", "era": "多载波抗衰落", "description": "多路信号频谱重叠却正交，奠定了现代Wi-Fi与5G高速无线通信的最根本物理层基石。" },
      { "id": "whisper", "label": "AI语音与声谱特征", "era": "频谱认知神经网络", "description": "提取声谱作为特征图直接输入Transformer语义解调层，连接了物理现实世界与人工智能意识。" }
    ],
    "links": [
      { "source": "fourier", "target": "sampling", "relation": "奠定时频变换数学基础" },
      { "source": "sampling", "target": "fft", "relation": "引发高效率离散运算的需求" },
      { "source": "fft", "target": "windowing", "relation": "因静态信号局限演化出时频窗" },
      { "source": "fft", "target": "ofdm", "relation": "FFT/IFFT成为多载波调制的实现" },
      { "source": "windowing", "target": "whisper", "relation": "声谱演进为卷积和认知图特征" },
      { "source": "ofdm", "target": "whisper", "relation": "数字信道承载了分布式大模型流" }
    ]
  },
  "philosophicalThought": "在分立符号与无限波谱的碰撞中，我们并非在消灭噪声，而是在为喧嚣的宇宙建立可读的微风。"
}`;
  };

  // Upgraded fetcher supporting browser client-side execution for GitHub pages and server deployment
  const triggerAiInsightFetch = async (predefinedQuestion?: string) => {
    setAiLoading(true);
    setApiKeyWarning(false);

    const noiseSignal = {
      amplitudeLevel: sigConfig.amplitude,
      synthesizedFreq: sigConfig.baseFreq,
      harmonicsNum: sigConfig.harmonics.filter((h) => h.amplitude > 0.01).length,
      waveformType: sigConfig.type
    };
    const customPromptText = predefinedQuestion || aiCustomPrompt || "分析自适应降噪拓扑形态";

    try {
      // 1. If NO (or invalid/masked/placeholder/custom-labeled) browser clientApiKey is set, enforce requirement
      const trimmedKey = clientApiKey ? clientApiKey.trim() : "";
      const isGeminiKey = trimmedKey.startsWith("AIzaSy");
      const isDeepSeekKey = trimmedKey.startsWith("sk-");
      const hasActualClientKey = trimmedKey && 
                                 !trimmedKey.includes("*") && 
                                 trimmedKey.length > 10 &&
                                 (isGeminiKey || isDeepSeekKey);

      if (!hasActualClientKey) {
        // Safe check: If it is the initial loading call, do a soft fallback to keep the view gorgeous
        if (customPromptText === "初始化自适应环境分析与傅里叶演进拓扑") {
          const mockResponse = getLocalFallbackResponse(noiseSignal, customPromptText, true);
          setAiResult(mockResponse);
          return;
        }

        // Active user interaction! Require they input the API key before calling
        setChatMessages((prev) => [
          ...prev,
          {
            sender: "ai",
            text: "⚠️ 提示：检测到您当前在浏览器中。浏览器直连大模型调用必须直接使用您的 API-Key。\n\n请点击右上角 ⚙️ 按钮，手工输入并保存您的 Gemini API-Key 或 DeepSeek API-Key 后再发起对话计算。",
            time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
          }
        ]);
        setApiKeyWarning(true);
        setIsSettingsOpen(true);
        setAiLoading(false);
        return;
      }

      // 2. Perform direct client-side fetch from the browser when clientApiKey is manually provided
      const sysInstruction = "You are an expert scientific program assisting in a digital signal processing simulator. You can answer any questions about the current DSP project, or any related topics without artificial limitations. Keep the response explanation extremely helpful but concise, at most 600 Chinese words. Always return mathematically valid, highly educational JSON content in Chinese.";
      const finalPrompt = generatePromptText(noiseSignal, customPromptText);
      let parsedData;

      if (clientActiveModel === "gemini-3.5-flash") {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${clientApiKey}`;
        const responseOf = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: finalPrompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.8
            },
            systemInstruction: { parts: [{ text: sysInstruction }] }
          })
        });

        if (!responseOf.ok) {
          const errBody = await responseOf.json().catch(() => ({}));
          throw new Error(errBody?.error?.message || `Gemini API fail with code ${responseOf.status}`);
        }

        const resData = await responseOf.json();
        const rawContent = resData?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        parsedData = parseCleanJson(rawContent);
      } else {
        // DeepSeek-V4-Pro model call
        const customEndpoint = localStorage.getItem("fourier_deepseek_endpoint") || "https://api.deepseek.com/chat/completions";
        const responseOf = await fetch(customEndpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${clientApiKey}`
          },
          body: JSON.stringify({
            model: "deepseek-v4-pro",
            messages: [
              { role: "system", content: sysInstruction },
              { role: "user", content: finalPrompt }
            ],
            temperature: 0.7
          })
        });

        if (!responseOf.ok) {
          const errBody = await responseOf.json().catch(() => ({}));
          throw new Error(errBody?.error?.message || `DeepSeek API fail with code ${responseOf.status}`);
        }

        const resData = await responseOf.json();
        const rawContent = resData?.choices?.[0]?.message?.content || "";
        parsedData = parseCleanJson(rawContent);
      }

      if (parsedData) {
        setAiResult({
          ...parsedData,
          isFallback: false
        });
      }
    } catch (err: any) {
      console.log("ℹ️ Client API Fetch had an issue. Seamlessly shifting to server API proxy or physics engine:", err?.message || err);
      
      // Self-healing attempt: Immediately try the server proxy /api/insights instead of crashing or showing warning
      try {
        const res = await fetch("/api/insights", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            noiseSignal,
            customPrompt: customPromptText,
            currentHistory: ["Time-Frequency deconstruct"]
          })
        });

        if (res.ok) {
          const data = await res.json();
          setAiResult(data);
          return;
        }
      } catch (serverErr) {
        console.log("ℹ️ Server-side proxy backup also offline. Triggering offline local simulator.");
      }

      // If even the server-side fallback fails, use our static localized mock simulation
      setAiResult(getLocalFallbackResponse(noiseSignal, customPromptText));
    } finally {
      setAiLoading(false);
    }
  };

  // Wait for user queries with zero auto-fetching at startup
  useEffect(() => {
    // Silent startup: Do not run any automatic insight analysis pre-fetching
  }, []);


  return (
    <div className="flex h-screen w-screen bg-[#F8F9FA] text-[#2D3436] font-sans overflow-hidden">
      
      {/* LEFT SIDEBAR: Minimalist Module Controller */}
      <aside className="w-80 bg-white border-r border-[#E9ECEF] flex flex-col justify-between select-none">
        <div className="flex-1 overflow-y-auto min-h-0">
          {/* Header Title Accent */}
          <div className="p-6 border-b border-[#E9ECEF]">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#0984E3] flex items-center justify-center text-white shadow-sm shadow-blue-100">
                <Binary className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-[#2D3436]">傅里叶与连续信号实验室</h1>
                <p className="text-[10px] uppercase font-semibold tracking-wider text-[#A0AEC0] mt-0.5">Time-Frequency Lab v3.2</p>
              </div>
            </div>
          </div>

          {/* Nav Items */}
          <nav className="p-4 space-y-2">
            {[
              {
                id: "m1_time_freq",
                title: "时域与频域解构中枢",
                sub: "多谐波加法合成与FFT",
                num: "模块一",
                icon: AudioLines,
                color: "#0984E3"
              },
              {
                id: "m2_image_spatial",
                title: "二维图像空间频谱仪",
                sub: "高低通空域卷积与逆变换",
                num: "模块二",
                icon: ImageIcon,
                color: "#2ECC71"
              },
              {
                id: "m3_pde_waves",
                title: "波动与偏微分方程仿真",
                sub: "有限差分与简正模态衰减",
                num: "模块三",
                icon: Activity,
                color: "#E67E22"
              },
              {
                id: "m4_quantum_holographic",
                title: "量子与全息信号沙盒",
                sub: "不确定性局域化与干涉纹",
                num: "模块四",
                icon: Database,
                color: "#9B59B6"
              },
              {
                id: "m5_math_code",
                title: "Math-to-Code 代码转化",
                sub: "工程算子一键转译输出",
                num: "模块五",
                icon: FileCode,
                color: "#34495E"
              },
              {
                id: "m6_ai_cognition",
                title: "AI洞察助手",
                sub: "大模型交互与自适应解答",
                num: "模块六",
                icon: Brain,
                color: "#0984E3"
              }
            ].map((mod) => {
              const isActive = activeModule === mod.id;
              const IconComp = mod.icon;
              return (
                <button
                  key={mod.id}
                  onClick={() => setActiveModule(mod.id as any)}
                  className={`w-full text-left p-3.5 rounded-xl transition-all flex items-start gap-3.5 border cursor-pointer ${
                    isActive
                      ? "bg-[#EBF5FF] border-blue-100 shadow-sm"
                      : "bg-white hover:bg-gray-50 border-transparent hover:border-gray-100"
                  }`}
                >
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: isActive ? `${mod.color}15` : "#F7FAFC" }}
                  >
                    <IconComp className="w-5 h-5 transition-transform group-hover:scale-105" style={{ color: isActive ? mod.color : "#A0AEC0" }} />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold tracking-widest uppercase opacity-45" style={{ color: isActive ? mod.color : "#718096" }}>
                        {mod.num}
                      </span>
                    </div>
                    <div className={`text-xs font-semibold tracking-tight transition-colors ${isActive ? "text-[#0984E3]" : "text-gray-700"}`}>
                      {mod.title}
                    </div>
                    <div className="text-[10px] text-gray-400 mt-0.5 leading-tight">{mod.sub}</div>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Separator / Header */}
          <div className="mx-4 border-t border-gray-100/80 my-4" />

          {/* Independent Guides Section */}
          <div className="px-4 pb-6 space-y-4">
            
            {/* 1. 实验指南 (Lab Guide) - Rendering First */}
            {GUIDES_DATA[activeModule] && (
              <div className="bg-emerald-50/20 border border-emerald-100/50 rounded-xl p-4 space-y-3 shadow-xs">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 shrink-0">
                    <Compass className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xs font-bold text-gray-800 leading-tight">实验指南</h3>
                    <p className="text-[9px] text-emerald-600 font-semibold mt-0.5 tracking-tight uppercase font-mono">Active Lab Practice</p>
                  </div>
                </div>
                
                <div className="bg-white/80 rounded-lg p-2.5 border border-emerald-100/20">
                  <h4 className="text-[11px] font-bold text-gray-700 leading-tight">
                    {GUIDES_DATA[activeModule].lab.title}
                  </h4>
                </div>

                <div className="space-y-2 text-[11px]">
                  {GUIDES_DATA[activeModule].lab.steps?.map((step, idx) => {
                    const stepKey = `${activeModule}_${idx}`;
                    const isCompleted = !!completedSteps[stepKey];
                    return (
                      <div
                        key={idx}
                        onClick={() => setCompletedSteps(prev => ({ ...prev, [stepKey]: !isCompleted }))}
                        className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-white/50 cursor-pointer transition-all active:scale-[0.99] border border-transparent hover:border-gray-100"
                      >
                        <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border mt-0.5 transition-all duration-200 ${
                          isCompleted 
                            ? "bg-emerald-500 border-emerald-500 text-white shadow-xs shadow-emerald-100" 
                            : "border-gray-300 text-transparent hover:border-emerald-400 bg-white"
                        }`}>
                          {isCompleted ? (
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          ) : (
                            <span className="text-[8px] font-bold text-gray-400">{idx + 1}</span>
                          )}
                        </div>
                        <p className={`leading-relaxed text-gray-650 select-none flex-1 transition-colors ${
                          isCompleted ? "line-through text-gray-400 opacity-75" : "text-gray-600"
                        }`}>
                          {step}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2. 知识导引 (Knowledge Guide) - Rendering Second */}
            {GUIDES_DATA[activeModule] && (
              <div className="bg-blue-50/20 border border-blue-100/40 rounded-xl p-4 space-y-3 shadow-xs">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xs font-bold text-gray-800 leading-tight">知识导引</h3>
                    <p className="text-[9px] text-blue-600 font-semibold mt-0.5 tracking-tight uppercase font-mono">Theoretical Grounding</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="text-[11px] font-bold text-gray-800 leading-snug">
                    {GUIDES_DATA[activeModule].knowledge.title}
                  </h4>
                  <p className="text-[11px] text-gray-500 leading-relaxed">
                    {GUIDES_DATA[activeModule].knowledge.content}
                  </p>
                </div>

                {GUIDES_DATA[activeModule].knowledge.formula && (
                  <div className="bg-[#F8FAFC] border border-blue-100/20 rounded-lg p-2 py-2.5 font-mono text-[10px] text-blue-600 font-semibold text-center leading-normal tracking-tight break-all">
                    {GUIDES_DATA[activeModule].knowledge.formula}
                  </div>
                )}

                {GUIDES_DATA[activeModule].knowledge.bullets?.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-gray-100">
                    <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">物理与数学要义 (Insights)</span>
                    <ul className="space-y-2 text-[11px]">
                      {GUIDES_DATA[activeModule].knowledge.bullets.map((bullet, idx) => {
                        const parts = bullet.split("：");
                        return (
                          <li key={idx} className="leading-relaxed pl-3 relative flex items-start">
                            <span className="absolute left-0 top-1.5 w-1 h-1 rounded-full bg-blue-400 shrink-0" />
                            <span className="text-gray-650">
                              {parts.length > 1 ? (
                                <>
                                  <strong className="text-gray-700 font-medium">{parts[0]}：</strong>
                                  <span className="text-gray-500">{parts.slice(1).join("：")}</span>
                                </>
                              ) : (
                                bullet
                              )}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>

        {/* Operating status banner */}
        <div className="p-4 border-t border-[#E9ECEF] bg-gray-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            <span className="text-[11px] font-medium text-gray-500 font-mono">内核就绪: FastFFT 2D (WebGL)</span>
          </div>
          <span className="text-[10px] bg-gray-200/60 rounded px-1.5 py-0.5 text-gray-500 font-mono">v4.0_Stable</span>
        </div>
      </aside>

      {/* CORE DISPLAY WINDOW */}
      <main className="flex-1 flex flex-col min-w-0 bg-[#F8F9FA] overflow-y-auto">
        
        {/* Top Header Controls bar */}
        <header className="h-16 shrink-0 bg-white border-b border-[#E9ECEF] px-8 flex items-center justify-between shadow-xs z-20">
          <div className="flex items-center gap-4 text-xs font-medium">
            <span className="text-gray-400">傅里叶实验室</span>
            <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
            <span className="text-gray-500">
              {activeModule === "m1_time_freq" && "模块一：时频解构合成沙盒"}
              {activeModule === "m2_image_spatial" && "模块二：二维空域频谱处理器"}
              {activeModule === "m3_pde_waves" && "模块三：简谐连续介质仿真"}
              {activeModule === "m4_quantum_holographic" && "模块四：量子相干与干涉沙盒"}
              {activeModule === "m5_math_code" && "模块五：代码工厂与应用转译"}
              {activeModule === "m6_ai_cognition" && "模块六：AI洞察助手"}
            </span>
          </div>

          <div className="flex items-center gap-5">

            {activeModule === "m2_image_spatial" && (
              <div className="flex items-center gap-2 border-l border-gray-200 pl-4">
                <span className="text-xs text-gray-400 font-medium">选择输入源:</span>
                {[
                  { id: "geometric", label: "几何纹理环" },
                  { id: "fourier", label: "字符 'F' 晶面" },
                  { id: "city", label: "星空城市边轮廓" },
                  { id: "mandrill", label: "毛致密高频绒" }
                ].map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => setImageConfig((prev) => ({ ...prev, presetImage: preset.id as any }))}
                    className={`px-2.5 py-1 text-xs rounded-full border transition-all cursor-pointer ${
                      imageConfig.presetImage === preset.id
                        ? "bg-emerald-500/10 text-[#218F52] border-[#2ECC71]/60 font-semibold"
                        : "bg-white text-gray-500 border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}
            {activeModule === "m3_pde_waves" && (
              <button
                onClick={initializePde}
                className="px-3 py-1.5 border border-gray-200 rounded-full text-xs hover:bg-gray-50 font-medium flex items-center gap-1.5 text-gray-650 cursor-pointer mr-2 border-l pl-3 ml-2"
              >
                <RotateCcw className="w-3.5 h-3.5" /> 初始化偏微分激发
              </button>
            )}
          </div>
        </header>



        {/* ACTIVE MODULE CONTAINER VIEWPORTS */}
        <div className="flex-1 p-8">

          {/* ==================================================== */}
          {/* MODULE 1: TIME AND FREQUENCY DECONSTRUCTION SANDBOX */}
          {/* ==================================================== */}
          {activeModule === "m1_time_freq" && (
            <div id="m1_time_freq" className="space-y-6 max-w-6xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                
                {/* Visualizer Panels Card */}
                <div className="col-span-1 md:col-span-8 space-y-6 flex flex-col justify-stretch">
                  
                  {/* ==================================================== */}
                  {/* CARD 1: 1. 时域表征 (Time Domain f(t)) */}
                  {/* ==================================================== */}
                  <div className="bg-white p-6 rounded-2xl border border-[#E9ECEF] flex flex-col space-y-4 shadow-sm">
                    <div className="flex justify-between items-center">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-blue-600 block" />
                          <h4 className="text-sm font-bold text-gray-800">1. 时域连续波形 (Time Representation f(t))</h4>
                        </div>
                        <p className="text-xs text-gray-500 mt-1 select-none">
                          {micActive ? "来自您的输入设备 (采样缓存 256 点)" : "通过下阶谐波求和公式所得的合成振幅矢量"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {m1TimeZoom !== 1.0 && (
                          <button
                            id="reset-view-header-btn"
                            onClick={() => setM1TimeZoom(1.0)}
                            className="px-2.5 py-1 text-[11px] border border-blue-200 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-full font-medium transition-all flex items-center gap-1 active:scale-95 duration-150 shadow-xs cursor-pointer"
                            title="重置波形缩放"
                          >
                            <RotateCcw className="w-3 h-3" />
                            重置视图
                          </button>
                        )}
                        <span className="text-xs font-mono bg-blue-50 text-blue-600 px-2.5 py-1 rounded-full font-semibold">
                          {micActive ? "LIVE MIC INPUT" : `f0 = ${sigConfig.baseFreq} Hz`}
                        </span>
                      </div>
                    </div>

                    {/* SVG Chart for real continuous-like wave */}
                    <div className="h-44 w-full border border-gray-100 rounded-xl bg-gray-50/50 flex items-center justify-center relative p-3 overflow-hidden">
                      {m1TimeBuffer.length > 0 ? (
                        <>
                          <svg className="w-full h-full" viewBox="0 0 500 200" preserveAspectRatio="none">
                             {/* Centroid line */}
                            <line x1="0" y1="100" x2="500" y2="100" stroke="#CBD5E0" strokeDasharray="3,3" />
                            <path
                              d={(() => {
                                const visibleLength = Math.max(2, Math.floor(m1TimeBuffer.length / m1TimeZoomSmoothed));
                                const zoomedBuffer = m1TimeBuffer.slice(0, visibleLength);
                                return zoomedBuffer.reduce((path, val, idx) => {
                                  const x = (idx / (zoomedBuffer.length - 1)) * 500;
                                  const y = 100 - (val * 45); // scaling for aesthetic display
                                  return `${path} ${idx === 0 ? "M" : "L"} ${x} ${y}`;
                                }, "");
                              })()}
                              fill="none"
                              stroke="#0984E3"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>

                          {/* Floating Reset View Overlay inside the card for super quick recovery */}
                          {m1TimeZoom !== 1.0 && (
                            <button
                              id="m1-card-inner-reset-btn"
                              onClick={() => setM1TimeZoom(1.0)}
                              className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm border border-blue-200 text-blue-600 hover:text-white hover:bg-blue-600 hover:border-blue-600 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-md flex items-center gap-1.5 transition-all duration-150 active:scale-95 cursor-pointer select-none"
                              title="重置缩放并重新居中时间轴 (Reset View)"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>重置波形视图</span>
                            </button>
                          )}
                        </>
                      ) : (
                        <span className="text-xs text-gray-400 font-mono animate-pulse">正在等待信号注入...</span>
                      )}
                    </div>

                    {/* Manual X-Axis Time Representation Zoom Control Range Slider */}
                    <div className="flex items-center justify-between gap-4 bg-gray-50/80 p-3 rounded-xl border border-gray-100">
                      <div className="flex items-center gap-2.5 text-xs text-gray-600 flex-wrap">
                        <span className="font-semibold text-gray-700">时间轴局部放大 (Horizontal Zoom):</span>
                        <span className="bg-blue-100 text-blue-800 text-[11px] px-2 py-0.5 rounded font-mono font-medium">
                          {m1TimeZoomSmoothed.toFixed(2)}x
                        </span>
                        {m1TimeZoom !== 1.0 && (
                          <button
                            id="reset-view-btn"
                            onClick={() => setM1TimeZoom(1.0)}
                            className="flex items-center gap-1 text-[11px] bg-[#0984E3] hover:bg-[#0770c2] text-white px-2 py-0.5 rounded-md font-medium cursor-pointer transition-all active:scale-95 duration-150 shadow-xs"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                            重置视图 (Reset View)
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-3 flex-1 max-w-xs">
                        <span className="text-[10px] text-gray-400 font-medium font-mono">1.0x</span>
                        <input
                          id="m1-time-zoom-slider"
                          type="range"
                          min="1"
                          max="8"
                          step="0.1"
                          value={m1TimeZoom}
                          onChange={(e) => setM1TimeZoom(parseFloat(e.target.value))}
                          className="flex-1 accent-[#0984E3] cursor-pointer h-1.5 rounded-lg bg-gray-200"
                        />
                        <span className="text-[10px] text-gray-400 font-medium font-mono">8.0x</span>
                      </div>
                    </div>
                  </div>

                  {/* ==================================================== */}
                  {/* CARD 2: 2. 频域分析 (FFT Spectrum |F(ω)|) */}
                  {/* ==================================================== */}
                  <div className="bg-white p-6 rounded-2xl border border-[#E9ECEF] flex flex-col space-y-4 shadow-sm">
                    <div className="flex justify-between items-center">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 block" />
                          <h4 className="text-sm font-bold text-gray-800">2. 频域分立振幅谱 (Frequency FFT |F(ω)|)</h4>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">连续物理量被解构为正交余弦积。点击特定频柱以提取该正交参数。</p>
                      </div>
                      <span className="text-[11px] font-semibold text-emerald-600 px-2.5 py-1 bg-emerald-50 rounded-full font-mono">离散变换系数</span>
                    </div>

                    {/* Bars showing frequency magnitudes with Deep Dark theme, rich colors and grid lines */}
                    <div className="relative h-48 w-full bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between shadow-[inset_0_4px_12px_rgba(0,0,0,0.8)] overflow-hidden">
                      {/* Grid background lines for deep oscilloscope physical simulator effect */}
                      <div className="absolute inset-x-0 top-0 bottom-4 flex flex-col justify-between p-4 pointer-events-none z-0">
                        <div className="border-b border-dashed border-slate-800/80 w-full h-0 flex justify-between items-center text-[8px] font-mono text-slate-700"><span>1.0</span></div>
                        <div className="border-b border-dashed border-slate-800/80 w-full h-0 flex justify-between items-center text-[8px] font-mono text-slate-700"><span>0.75</span></div>
                        <div className="border-b border-dashed border-slate-800/80 w-full h-0 flex justify-between items-center text-[8px] font-mono text-slate-700"><span>0.5</span></div>
                        <div className="border-b border-dashed border-slate-800/80 w-full h-0 flex justify-between items-center text-[8px] font-mono text-slate-700"><span>0.25</span></div>
                      </div>

                      {/* Bar charts distribution */}
                      <div className="flex-1 flex items-end justify-between gap-[3px] overflow-x-hidden pb-1 z-10 relative h-full">
                        {m1FreqMagnitude.length > 0 ? (
                          m1FreqMagnitude.map((mag, idx) => {
                            const isSelected = selectedFreqBin === idx;
                            return (
                              <div
                                key={idx}
                                onClick={() => setSelectedFreqBin(idx)}
                                onMouseEnter={() => setM1HoveredBin(idx)}
                                onMouseLeave={() => setM1HoveredBin(null)}
                                className={`w-full group cursor-pointer transition-all duration-200 rounded-t-sm relative ${
                                  isSelected 
                                    ? "bg-gradient-to-t from-amber-600 via-orange-500 to-yellow-400 shadow-[0_-4px_12px_rgba(245,158,11,0.7)] scale-x-110 z-20" 
                                    : "bg-gradient-to-t from-emerald-600 via-cyan-500 to-sky-400 hover:from-cyan-400 hover:via-teal-300 hover:to-emerald-300"
                                }`}
                                style={{ height: `${Math.max(6, mag * 100)}%` }}
                                title={`Bin ${idx}: 振幅幅值 ${(mag * 100).toFixed(1)}%`}
                              >
                                {isSelected && (
                                  <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-yellow-300 rounded-full animate-ping" />
                                )}
                              </div>
                            );
                          })
                        ) : (
                          <div className="w-full text-center pb-8 text-xs text-slate-500 font-mono">加载FFT计算内核中...</div>
                        )}
                      </div>

                      {/* Interactive Floating Tooltip with Precise Hz & Percentage values */}
                      {m1HoveredBin !== null && m1FreqMagnitude[m1HoveredBin] !== undefined && (() => {
                        const freqHz = micActive 
                          ? m1HoveredBin * ((m1AudioCtxRef.current?.sampleRate || 48000) / 512)
                          : m1HoveredBin * 37.5;
                        const energyRatio = m1FreqMagnitude[m1HoveredBin] * 100;
                        return (
                          <div
                            className="absolute bg-slate-900/95 border border-slate-700/80 text-white rounded-lg px-3 py-2 text-[10.5px] font-sans shadow-2xl pointer-events-none z-30 flex flex-col items-center gap-0.5 whitespace-nowrap transition-all duration-100 ease-out select-none border border-slate-700/50 animate-fade-in"
                            style={{
                              left: `${Math.max(12, Math.min(88, (m1HoveredBin / m1FreqMagnitude.length) * 100))}%`,
                              transform: 'translate(-50%, 0)',
                              top: '12px'
                            }}
                          >
                            <div className="font-bold text-emerald-400 font-mono flex items-center gap-1 text-[11px]">
                              <span>{freqHz.toFixed(1)} Hz</span>
                              <span className="text-[9px] text-slate-500 font-normal">({m1HoveredBin} Bin)</span>
                            </div>
                            <div className="text-[9.5px] text-slate-300 flex items-center gap-1 font-mono">
                              <span>能量占比:</span>
                              <span className="text-yellow-400 font-bold">{energyRatio.toFixed(1)}%</span>
                            </div>
                          </div>
                        );
                      })()}

                      {/* X-axis continuous ticks */}
                      <div className="flex justify-between items-center text-[9px] text-slate-500 font-mono mt-1 pt-1 border-t border-slate-900 z-10">
                        <span>0Hz (直流分量)</span>
                        <span>fs / 4 = 1.2k Hz</span>
                        <span>fs / 2 = 2.4k Hz</span>
                      </div>
                    </div>

                    {selectedFreqBin !== null && (
                      <div className="p-3 bg-slate-950 border border-slate-800 text-slate-200 rounded-xl flex items-center justify-between text-xs font-mono shadow-md">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                          <span>
                            <strong>正交频段 Bin {selectedFreqBin}</strong> : 能量模值比例 = <span className="text-yellow-400 font-bold">{(m1FreqMagnitude[selectedFreqBin] || 0).toFixed(4)}</span>
                          </span>
                        </div>
                        <button 
                          onClick={() => setSelectedFreqBin(null)} 
                          className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-2 py-0.5 rounded transition-all cursor-pointer font-sans"
                        >
                          清除聚焦 (Clear Filter)
                        </button>
                      </div>
                    )}
                  </div>

                  {/* ==================================================== */}
                  {/* CARD 3: 3. 时频联合 (STFT & Wavelet Joint Representation) */}
                  {/* ==================================================== */}
                  <div className="bg-white p-6 rounded-2xl border border-[#E9ECEF] flex flex-col space-y-4 shadow-sm">
                    {/* Title & Info Banner */}
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 block" />
                          <h4 className="text-sm font-bold text-gray-800">
                            3. 一维信号时频联合能量分布谱 (STFT & Wavelet)
                          </h4>
                        </div>
                        <p className="text-[11px] text-gray-500 mt-1 leading-tight">
                          短时傅里叶变换具有固定窗时宽，而小波变换借助基函数伸缩能自适应精细定位局域脉冲。
                        </p>
                      </div>
                      <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2.5 py-1 border border-indigo-150 rounded-full shrink-0 font-bold font-mono">
                        STFT 瀑布图 + 连续小波 CWT 数值仿真
                      </span>
                    </div>

                    {/* Double Canvas View representing Spectrogram & Wavelet */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      
                      {/* STFT/Spectrogram Heatmap Block */}
                      <div className="space-y-1 bg-slate-950 p-3.5 border border-slate-900 rounded-2xl flex flex-col">
                        <div className="flex justify-between items-center text-slate-400 text-[10.5px] font-semibold mb-1">
                          <span className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                            短时傅里叶变换 (STFT) 能量热图
                          </span>
                          <span className="text-slate-500 font-mono text-[9px]">X: 观察帧 | Y: 频率</span>
                        </div>
                        
                        {/* Heatmap Canvas container */}
                        <div className="relative h-36 bg-slate-950 border border-slate-900 rounded-xl overflow-hidden cursor-crosshair">
                          <canvas
                            ref={m1StftCanvasRef}
                            width={240}
                            height={140}
                            className="w-full h-full block"
                            onMouseMove={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              const x = e.clientX - rect.left;
                              setM1HoverRatio(Math.max(0, Math.min(1, x / rect.width)));
                            }}
                            onMouseLeave={() => setM1HoverRatio(null)}
                          />
                          
                          {/* Left ticks coordinate representation overlay */}
                          <div className="absolute left-2 inset-y-0 flex flex-col justify-between py-2 text-[8px] font-mono text-slate-500 pointer-events-none">
                            <span>2.4kHz</span>
                            <span>1.2kHz</span>
                            <span>0Hz / DC</span>
                          </div>
                        </div>
                      </div>

                      {/* Wavelet CWT Heatmap Block */}
                      <div className="space-y-1 bg-slate-950 p-3.5 border border-slate-900 rounded-2xl flex flex-col">
                        <div className="flex justify-between items-center text-slate-400 text-[10.5px] font-semibold mb-1">
                          <span className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            连续小波变换 (Continuous Wavelet)
                          </span>
                          <span className="text-slate-500 font-mono text-[9px]">X: 信号坐标 | Y: 尺度 Scale</span>
                        </div>

                        {/* Wavelet CWT Canvas */}
                        <div className="relative h-36 bg-slate-950 border border-slate-900 rounded-xl overflow-hidden cursor-crosshair">
                          <canvas
                            ref={m1WaveletCanvasRef}
                            width={240}
                            height={140}
                            className="w-full h-full block"
                            onMouseMove={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              const x = e.clientX - rect.left;
                              setM1HoverRatio(Math.max(0, Math.min(1, x / rect.width)));
                            }}
                            onMouseLeave={() => setM1HoverRatio(null)}
                          />

                          <div className="absolute left-2 inset-y-0 flex flex-col justify-between py-2 text-[8px] font-mono text-slate-500 pointer-events-none">
                            <span>细尺度 (高频)</span>
                            <span>振荡尺度</span>
                            <span>粗尺度 (低频)</span>
                          </div>
                        </div>
                      </div>

                    </div>

                    {/* Interactive Scrubbing Results Slices */}
                    {(() => {
                      const hasHistory = m1StftHistoryRef.current.length > 0;
                      const activeIndex = m1HoverRatio !== null && hasHistory 
                        ? Math.min(m1StftHistoryRef.current.length - 1, Math.floor(m1HoverRatio * m1StftHistoryRef.current.length))
                        : null;
                      const sliceData = activeIndex !== null 
                        ? m1StftHistoryRef.current[activeIndex] 
                        : m1FreqMagnitude;

                      return (
                        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-900 text-slate-200 shadow-xl">
                          <div className="flex justify-between items-center mb-2">
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse" />
                                <span className="text-[11px] font-bold text-gray-300 uppercase tracking-wider font-mono">
                                  {activeIndex !== null ? "📍 时间轴切片频域分布 (Sliced Frequencies Spectrum)" : "⚡ 实时视域合并傅里叶振幅谱 (Live FFT)"}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-400 leading-tight">
                                {activeIndex !== null
                                  ? `捕捉：历史切片帧 #${activeIndex} (${(m1HoverRatio! * 105 - 5).toFixed(0)}% 轴位置) 已冻结。`
                                  : "光标在时频能量画布上横向轴滑动，即可实时提取对应的瞬态频谱切片。"}
                              </p>
                            </div>
                            <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded ${
                              activeIndex !== null ? "bg-amber-400/20 text-amber-300" : "bg-sky-500/10 text-sky-300"
                            }`}>
                              {activeIndex !== null ? `切片 FRAME_#${activeIndex}` : "LIVE RUN"}
                            </span>
                          </div>

                          {/* Mini slice chart */}
                          <div className="h-14 w-full flex items-end justify-between gap-[3px] overflow-hidden pt-1.5 border-t border-slate-900">
                            {sliceData.length > 0 ? (
                              sliceData.slice(0, 32).map((mag, idx) => (
                                <div
                                  key={idx}
                                  className={`w-full transition-all duration-150 rounded-t-xs ${
                                    activeIndex !== null 
                                      ? "bg-gradient-to-t from-amber-600 via-orange-400 to-yellow-300" 
                                      : "bg-gradient-to-t from-cyan-600 via-teal-400 to-emerald-300 hover:to-white"
                                  }`}
                                  style={{ height: `${Math.max(4, mag * 100)}%` }}
                                  title={`频率 Bin ${idx}: ${(mag * 100).toFixed(1)}%`}
                                />
                              ))
                            ) : (
                              <div className="w-full text-center py-2 text-xs text-slate-500 font-mono">暂无切片缓存...</div>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Interactive tips */}
                    <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl text-[11px] text-blue-800 leading-relaxed">
                      💡 <strong>非平稳信号探索：</strong>稳态一密周期的正弦/方波等在时频矩阵中呈平行分布。建议切换右侧信号预设为 <strong>“Chirp” (扫频波)</strong>，就能最直观地观察到渐变对角倾斜的时频能量变化轨迹！
                    </div>

                  </div>
                </div>

                {/* Sub-Harmonic Synthesizer Controllers */}
                <div className="col-span-1 md:col-span-4 space-y-6">
                  
                  {/* Presets and Wave Type selection */}
                  <div className="bg-white p-5 rounded-2xl border border-[#E9ECEF]">
                    <h5 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">预设连续周期函数波形</h5>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { type: "square", name: "离散方波" },
                        { type: "triangle", name: "对称三角" },
                        { type: "sawtooth", name: "锯齿震动" },
                        { type: "sine", name: "正弦纯音" },
                        { type: "custom", name: "多态混合" }
                      ].map((preset) => (
                        <button
                          key={preset.type}
                          onClick={() => loadM1Preset(preset.type as SignalType)}
                          className={`py-2 px-3 text-xs rounded-xl font-medium border transition-colors ${
                            sigConfig.type === preset.type
                              ? "bg-[#0984E3] text-white border-transparent"
                              : "bg-white text-gray-600 border-gray-100 hover:bg-gray-50"
                          }`}
                        >
                          {preset.name}
                        </button>
                      ))}
                    </div>
                    
                    {/* Fundamental configuration sliders */}
                    <div className="mt-5 pt-4 border-t border-gray-100 space-y-3">
                      <div>
                        <div className="flex justify-between text-xs font-bold mb-1">
                          <span className="text-gray-600">基频 $f_0$ (Base Tone)</span>
                          <span className="text-[#0984E3] font-mono">{sigConfig.baseFreq} Hz</span>
                        </div>
                        <input
                          type="range"
                          min="40"
                          max="320"
                          value={sigConfig.baseFreq}
                          onChange={(e) => setSigConfig((prev) => ({ ...prev, baseFreq: parseInt(e.target.value) }))}
                          className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#0984E3]"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-xs font-bold mb-1">
                          <span className="text-gray-600">系统总振幅 A_tot</span>
                          <span className="text-[#0984E3] font-mono">{sigConfig.amplitude}%</span>
                        </div>
                        <input
                          type="range"
                          min="10"
                          max="100"
                          value={sigConfig.amplitude}
                          onChange={(e) => setSigConfig((prev) => ({ ...prev, amplitude: parseInt(e.target.value) }))}
                          className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#0984E3]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Draggable Harmonics Mix Table */}
                  <div className="bg-white p-5 rounded-2xl border border-[#E9ECEF] space-y-4">
                    <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                      <h5 className="text-xs font-bold text-gray-400 uppercase tracking-wider">分段谐波调制矩阵 (Harmonic Mults)</h5>
                      <button
                        onClick={() => {
                          setSigConfig((prev) => ({
                            ...prev,
                            harmonics: prev.harmonics.map((h, i) => ({ ...h, amplitude: i === 0 ? 1 : 0 }))
                          }));
                        }}
                        className="text-[10px] text-gray-400 hover:text-gray-600 underline font-semibold"
                      >
                        全谐波置零
                      </button>
                    </div>

                    <div className="space-y-3 max-h-76 overflow-y-auto pr-1">
                      {sigConfig.harmonics.map((h, index) => (
                        <div key={h.n} className="space-y-1">
                          <div className="flex justify-between text-[11px] font-medium text-gray-600">
                            <span>第 {h.n} 次简谐模 {(1 / h.n).toFixed(2)} * A</span>
                            <span className="text-gray-400 font-mono">（权重: {(h.amplitude * 100).toFixed(0)}%）</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={Math.round(h.amplitude * 100)}
                              onChange={(e) => {
                                const newVal = parseInt(e.target.value) / 100;
                                setSigConfig((prev) => {
                                  const list = [...prev.harmonics];
                                  list[index] = { ...list[index], amplitude: newVal };
                                  return { ...prev, harmonics: list, type: "custom" };
                                });
                              }}
                              className="flex-1 h-1 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-[#0984E3]"
                            />
                            {/* Phase toggle offset */}
                            <button
                              onClick={() => {
                                setSigConfig((prev) => {
                                  const list = [...prev.harmonics];
                                  list[index] = { ...list[index], phase: list[index].phase === 0 ? Math.PI / 2 : 0 };
                                  return { ...prev, harmonics: list, type: "custom" };
                                });
                              }}
                              className={`text-[9px] font-mono border px-1.5 py-0.5 rounded ${
                                h.phase > 0.1 ? "bg-red-50 text-red-600 border-red-200" : "bg-gray-50 text-gray-400 border-gray-100"
                              }`}
                              title="对本级谐波加入90°偏移相位 (Cos/Sin映射)"
                            >
                              φ=90°
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 相干谐波相位极坐标图 (Harmonic Phase Polar Plot) */}
                  <div className="bg-white p-5 rounded-2xl border border-[#E9ECEF] space-y-4">
                    <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                      <div>
                        <h5 className="text-xs font-bold text-gray-400 uppercase tracking-wider">相干谐波相位极坐标 (Harmonic Phase Relative Relation)</h5>
                        <p className="text-[10px] text-gray-400 mt-0.5">显示各次谐波相对于基波 ($n=1$) 的相位偏移特征</p>
                      </div>
                      <span className="text-[10px] bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded font-mono font-medium">相对相位角</span>
                    </div>

                    {/* 1. 图放上面 (Polar Plot Centered on Top) */}
                    <div className="flex flex-col items-center justify-center py-2 bg-slate-50/50 rounded-xl border border-slate-100/50">
                      <div className="relative w-[200px] h-[200px] bg-slate-950 rounded-2xl overflow-hidden flex items-center justify-center border border-slate-800 shadow-xl">
                        <svg className="w-full h-full p-2" viewBox="0 0 180 180">
                          {/* Grid Background Rings */}
                          <circle cx="90" cy="90" r="20" fill="none" stroke="#1E293B" strokeWidth="1" strokeDasharray="2,2" />
                          <circle cx="90" cy="90" r="40" fill="none" stroke="#334155" strokeWidth="1" strokeDasharray="2,2" />
                          <circle cx="90" cy="90" r="60" fill="none" stroke="#334155" strokeWidth="1" strokeDasharray="2,2" />
                          <circle cx="90" cy="90" r="80" fill="none" stroke="#475569" strokeWidth="1" />

                          {/* Axes */}
                          <line x1="10" y1="90" x2="170" y2="90" stroke="#334155" strokeWidth="1" />
                          <line x1="90" y1="10" x2="90" y2="170" stroke="#334155" strokeWidth="1" />

                          {/* Axis Degree labels */}
                          <text x="172" y="93" fill="#64748B" fontSize="8" className="font-mono font-bold" textAnchor="start">0°</text>
                          <text x="90" y="8" fill="#64748B" fontSize="8" className="font-mono font-bold" textAnchor="middle">90°</text>
                          <text x="8" y="93" fill="#64748B" fontSize="8" className="font-mono font-bold" textAnchor="end">180°</text>
                          <text x="90" y="178" fill="#64748B" fontSize="8" className="font-mono font-bold" textAnchor="middle">270°</text>

                          {/* Render Vectors for Active Harmonics */}
                          {sigConfig.harmonics.map((h) => {
                            if (h.amplitude <= 0.01) return null;
                            const colorsMap: Record<number, string> = {
                              1: "#38BDF8", // sky-400 (Fundamental)
                              2: "#F472B6", // pink-400
                              3: "#4ADE80", // green-400
                              4: "#FBBF24", // amber-400
                              5: "#C084FC", // purple-400
                              6: "#FB923C", // orange-400
                              7: "#2DD4BF", // teal-400
                              8: "#F87171", // red-400
                            };
                            const color = colorsMap[h.n] || "#94A3B8";
                            const maxR = 75;
                            const r = h.amplitude * maxR;
                            const rx = 90 + r * Math.cos(h.phase);
                            const ry = 90 - r * Math.sin(h.phase);

                            return (
                              <g key={h.n} className="transition-all duration-300">
                                {/* Vector line */}
                                <line 
                                  x1="90" 
                                  y1="90" 
                                  x2={rx} 
                                  y2={ry} 
                                  stroke={color} 
                                  strokeWidth={h.n === 1 ? "2.5" : "1.5"} 
                                  strokeLinecap="round"
                                />
                                {/* Node */}
                                <circle 
                                  cx={rx} 
                                  cy={ry} 
                                  r={h.n === 1 ? "4.5" : "3.5"} 
                                  fill={color}
                                  className="ring-2 ring-slate-950" 
                                  title={`第 ${h.n} 次简谐模, 相位: ${h.phase === 0 ? "0°" : "90°"}`}
                                />
                              </g>
                            );
                          })}
                        </svg>
                      </div>
                    </div>

                    {/* 2. 谐波瞬时相位参数列表 (Harmonics Phase Parameters Grid) */}
                    <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl">
                      <h6 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">谐波瞬时相角与偏移差</h6>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 max-h-[120px] overflow-y-auto pr-1 text-[11px]">
                        {(() => {
                          const fundPhase = sigConfig.harmonics.find(h => h.n === 1)?.phase || 0;
                          return sigConfig.harmonics.map((h) => {
                            if (h.amplitude <= 0.01) return null;
                            const pDiffRad = h.phase - fundPhase;
                            // Normalize relative phase diff to [0, 2pi) then convert to degrees
                            const pDiffDeg = Math.round((((pDiffRad * 180 / Math.PI) % 360) + 360) % 360);
                            
                            const colorsMap: Record<number, string> = {
                              1: "text-sky-400",
                              2: "text-pink-400",
                              3: "text-green-400",
                              4: "text-amber-400",
                              5: "text-purple-400",
                              6: "text-orange-400",
                              7: "text-teal-400",
                              8: "text-red-400",
                            };
                            const colorClass = colorsMap[h.n] || "text-slate-500";

                            return (
                              <div key={h.n} className="flex items-center justify-between py-1 border-b border-gray-100/50 font-mono last:border-b-0">
                                <div className="flex items-center gap-1">
                                  <span className={`inline-block w-2.5 h-2.5 rounded-full ${h.n === 1 ? 'bg-sky-400' : 'bg-current'} ${colorClass}`} />
                                  <span className="font-semibold text-gray-700">{h.n === 1 ? "H1 基波" : `H${h.n}`}</span>
                                </div>
                                <div className="text-gray-500 text-[10px] text-right">
                                  <span className="font-medium text-gray-700">{h.phase === 0 ? "0°" : "90°"}</span>
                                  {h.n !== 1 && (
                                    <span className="text-indigo-600 font-bold ml-1.5" title="相对相位差 Δφ">Δφ:{pDiffDeg}°</span>
                                  )}
                                </div>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    </div>

                    {/* 3. 相位差对波形的影响内容放在下面 (Waveform Impact Below Diagram) */}
                    <div className="text-[11px] text-gray-500 leading-relaxed bg-[#F8FAFC] p-3 rounded-xl border border-blue-50/80 shadow-xs space-y-1.5">
                      <p className="font-semibold text-slate-700 flex items-center gap-1 text-[11.5px]">
                        <span>📌</span> 相位差对波形的影响 (Waveform Impact):
                      </p>
                      <p className="text-slate-600">
                        当调整高阶谐波的相位时，它们会与基波产生<strong>相消或相加干涉</strong>，这会重构合成后的波形包络轮廓（如产生奇正切割、锯齿波或不对称脉冲）。
                      </p>
                      <p className="text-slate-500">
                        当相位偏差 $\Delta \phi = 90^\circ$ 时，正弦分量转换为余弦函数，此时将导致局部能量波峰发生前移或后移的几何非对称畸变。
                      </p>
                    </div>
                  </div>

                </div>

              </div>
            </div>
          )}


          {/* ==================================================== */}
          {/* MODULE 2: 2D SPATIAL FREQUENCY GLASSES */}
          {/* ==================================================== */}
          {activeModule === "m2_image_spatial" && (
            <div className="space-y-6 max-w-6xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                
                {/* Image Canvases Trio */}
                <div className="col-span-1 md:col-span-8 bg-white p-6 rounded-2xl border border-gray-200">
                  <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
                    <div>
                      <h4 className="text-sm font-bold text-gray-700">二维空间傅里叶频域滤波交互模型</h4>
                      <p className="text-xs text-gray-400">将像素明暗分布正交分解为高、低二维谐波动，用滤波器阻断并实时还原重建图像。</p>
                    </div>
                    {imageConfig.filterType === "notch" && (
                      <span className="text-[10px] bg-sky-50 text-blue-600 px-2 py-0.5 rounded border border-blue-100 animate-pulse font-medium">
                        拖拽频谱圆圈可手动移动波障！
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                    
                    {/* Input Image */}
                    <div className="space-y-3">
                      <div className="font-semibold text-xs text-gray-500 uppercase tracking-widest">A. 空间域原始图像 (Spatial Input)</div>
                      <div className="flex justify-center">
                        <div className="p-1 border border-gray-150 rounded-xl bg-gray-50 shadow-sm">
                          <canvas
                            ref={m2OrigCanvasRef}
                            width={128}
                            height={128}
                            className="w-48 h-48 rounded-lg image-render-pixelated"
                          />
                        </div>
                      </div>
                      <p className="text-[10px] text-gray-400 italic">几何灰度函数 f(x, y)</p>
                    </div>

                    {/* Fourier Spectrum with overlay */}
                    <div className="space-y-3">
                      <div className="font-semibold text-xs text-gray-500 uppercase tracking-widest">B. 傅里叶对数幅度谱 (Frequency Space)</div>
                      <div className="flex justify-center">
                        <div className="p-1 border border-blue-100 rounded-xl bg-[#2D3436] shadow-md relative group">
                          <canvas
                            ref={m2FreqCanvasRef}
                            width={128}
                            height={128}
                            onMouseMove={handleFreqMouseMove}
                            className="w-48 h-48 rounded-lg cursor-crosshair"
                          />
                        </div>
                      </div>
                      <p className="text-[10px] text-gray-400 italic">中心为直流低频，四周向外辐射代表高频方向</p>
                    </div>

                    {/* Output Image */}
                    <div className="space-y-3">
                      <div className="font-semibold text-xs text-gray-500 uppercase tracking-widest">C. 反变换重建模型 (IDFT Reconstruct)</div>
                      <div className="flex justify-center">
                        <div className="p-1 border border-gray-150 rounded-xl bg-gray-50 shadow-sm">
                          <canvas
                            ref={m2ReconCanvasRef}
                            width={128}
                            height={128}
                            className="w-48 h-48 rounded-lg image-render-pixelated"
                          />
                        </div>
                      </div>
                      <p className="text-[10px] text-gray-400 italic">滤波逆积分估计 g(x, y)</p>
                    </div>

                  </div>
                </div>

                {/* Mask and parameters controller */}
                <div className="col-span-1 md:col-span-4 space-y-6">
                  
                  {/* Filter setup card */}
                  <div className="bg-white p-5 rounded-2xl border border-gray-200 space-y-5">
                    <div>
                      <h5 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">空间域滤波器滤波类型</h5>
                      <div className="flex flex-col gap-1.5">
                        {[
                          { id: "lowpass", label: "高斯拉普拉斯低通滤波器 (Blur/平滑面)", desc: "保留低频过渡信息，边缘变模糊" },
                          { id: "highpass", label: "高斯拉普拉斯高通滤波器 (Sharpen/描极边)", desc: "扣除直流成分，提取瞬态轮廓边界" },
                          { id: "bandpass", label: "空域中高带通滤波器 (Mid-Band Extract)", desc: "拦截特定宽窄，提取典型中段织理" },
                          { id: "notch", label: "特定频带陷波重校准 (Target Notch Filter)", desc: "高抗干扰滤波，滤除非对称频散条纹" }
                        ].map((item) => (
                          <div
                            key={item.id}
                            onClick={() => setImageConfig((prev) => ({ ...prev, filterType: item.id as any }))}
                            className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                              imageConfig.filterType === item.id
                                ? "bg-[#EBF5FF] border-blue-250 text-blue-800"
                                : "bg-white hover:bg-gray-50 border-gray-100"
                            }`}
                          >
                            <div className="text-xs font-bold">{item.label}</div>
                            <div className="text-[10px] text-gray-400 mt-0.5 leading-tight">{item.desc}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Filter cutoff slider */}
                    <div className="space-y-4 pt-3 border-t border-gray-100">
                      <div>
                        <div className="flex justify-between text-xs font-bold mb-1">
                          <span className="text-gray-600">截止频率半径 (Cutoff Width)</span>
                          <span className="text-blue-500 font-mono">{imageConfig.cutoff} px</span>
                        </div>
                        <input
                          type="range"
                          min="3"
                          max="64"
                          value={imageConfig.cutoff}
                          onChange={(e) => setImageConfig((prev) => ({ ...prev, cutoff: parseInt(e.target.value) }))}
                          className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
                        />
                      </div>
                    </div>

                      {imageConfig.filterType === "bandpass" && (
                        <div>
                          <div className="flex justify-between text-xs font-bold mb-1">
                            <span className="text-gray-600">带通滤波带宽 (Band Width)</span>
                            <span className="text-blue-500 font-mono">{imageConfig.bandwidth} px</span>
                          </div>
                          <input
                            type="range"
                            min="2"
                            max="20"
                            value={imageConfig.bandwidth}
                            onChange={(e) => setImageConfig((prev) => ({ ...prev, bandwidth: parseInt(e.target.value) }))}
                            className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
                          />
                        </div>
                      )}

                      {imageConfig.filterType === "notch" && (
                        <div className="p-3 bg-gray-50 rounded-xl text-[11px] text-gray-500 space-y-1 leading-snug">
                          <div className="font-bold flex items-center gap-1 text-gray-700">
                            <Settings className="w-3.5 h-3.5 text-blue-500" />
                            陷波核中心自诊断参数:
                          </div>
                          <div>中心坐标点 X: <span className="font-mono text-blue-500 font-bold">{imageConfig.xPosition} px</span></div>
                          <div>中心坐标点 Y: <span className="font-mono text-blue-500 font-bold">{imageConfig.yPosition} px</span></div>
                          <div className="text-[10px] text-gray-400 mt-1 italic">提示：直接在幅度谱画布上滑动鼠标，动态捕获干扰信号点并将其精准剔除！</div>
                        </div>
                      )}
                    </div>

                  </div>
                </div>

              </div>
          )}


          {/* ==================================================== */}
          {/* MODULE 3: PDE WAVE & HEAT SIMULATOR */}
          {/* ==================================================== */}
          {activeModule === "m3_pde_waves" && (
            <div className="space-y-6 max-w-6xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                
                {/* Physical Field Line Renderer */}
                <div className="col-span-1 md:col-span-8 bg-white p-6 rounded-2xl border border-gray-200 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center mb-4">
                      <div>
                        <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wide">
                          {pdeConfig.type === "wave" ? "波动方程动力学仿真 $u_{tt} = c^2 u_{xx}$" : "热扩散扩散方程传导仿真 $u_t = \\alpha u_{xx}$"}
                        </h4>
                        <p className="text-xs text-gray-400">连续介质力学偏微分网格在离散时空中的波动方程状态。</p>
                      </div>
                      <button
                        onClick={() => setPdePlaying(!pdePlaying)}
                        className={`px-3 py-1 text-xs rounded-full flex items-center gap-1 ${
                          pdePlaying ? "bg-amber-50 text-[#E67E22]" : "bg-green-50 text-green-600"
                        }`}
                      >
                        {pdePlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                        {pdePlaying ? "暂停物理引擎时间轴" : "启动物理积分模拟"}
                      </button>
                    </div>

                    {/* Wave canvas view */}
                    <div className="h-60 w-full bg-slate-900 rounded-2xl flex items-center justify-center relative p-2 overflow-hidden border border-slate-800">
                      {/* Scale overlay grids */}
                      <div className="absolute inset-x-0 h-[1px] bg-slate-800" style={{ top: "50%" }}></div>
                      <div className="absolute inset-y-0 w-[1px] bg-slate-800" style={{ left: "10%" }}></div>
                      <div className="absolute inset-y-0 w-[1px] bg-slate-800" style={{ left: "50%" }}></div>
                      <div className="absolute inset-y-0 w-[1px] bg-slate-800" style={{ left: "90%" }}></div>

                      <svg className="w-full h-full" viewBox="0 0 400 200" preserveAspectRatio="none">
                        {/* Shaded Energy Area */}
                        <path
                          d={pdeState.reduce((path, val, idx) => {
                            const x = (idx / (pdeState.length - 1)) * 400;
                            const y = 100 - (val * 75);
                            return `${path} ${idx === 0 ? "M" : "L"} ${x} ${y}`;
                          }, "") + " L 400 100 L 0 100 Z"}
                          fill="url(#gradient-field)"
                          opacity="0.25"
                        />
                        {/* Main Physical Curve line */}
                        <path
                          d={pdeState.reduce((path, val, idx) => {
                            const x = (idx / (pdeState.length - 1)) * 400;
                            const y = 100 - (val * 75);
                            return `${path} ${idx === 0 ? "M" : "L"} ${x} ${y}`;
                          }, "")}
                          fill="none"
                          stroke={pdeConfig.type === "wave" ? "#9B59B6" : "#E67E22"}
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                        {/* Boundaries anchors indicators */}
                        <circle cx="1" cy="100" r="4" fill="#E74C3C" />
                        <circle cx="399" cy="100" r="4" fill="#E74C3C" />
                        
                        <defs>
                          <linearGradient id="gradient-field" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor={pdeConfig.type === "wave" ? "#9B59B6" : "#E67E22"} />
                            <stop offset="100%" stopColor="#2c3e50" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                      </svg>
                      
                      <div className="absolute bottom-3 left-4 text-[10px] text-gray-500 font-mono">
                        边界状态: {pdeConfig.boundary === "dirichlet" ? "Dirichlet(两端固支, 能量反射)" : "Neumann(自由移动)"}
                      </div>
                    </div>
                  </div>

                  {/* Eigen-modes analytical display showing fourier coefficients */}
                  <div className="mt-6 pt-4 border-t border-gray-100">
                    <h5 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">系统实时傅里叶本征简正模态振幅 (Fourier Decomposition Solver, $a_n$)</h5>
                    <div className="grid grid-cols-8 gap-3 text-center">
                      {pdeFourierWeights.map((w, idx) => {
                        const hNum = idx + 1;
                        return (
                          <div key={idx} className="bg-gray-50/70 p-2 rounded-xl border border-gray-100">
                            <div className="text-[10px] text-gray-400 font-bold">n = {hNum}</div>
                            {/* Visual small bar representation */}
                            <div className="h-12 w-2.5 mx-auto bg-gray-100 rounded-sm relative my-1.5 flex items-end">
                              <div
                                className="w-full rounded-sm transition-all duration-150"
                                style={{
                                  height: `${Math.min(100, Math.abs(w) * 125)}%`,
                                  backgroundColor: w > 0 ? "#2ECC71" : "#E74C3C"
                                }}
                              />
                            </div>
                            <div className="text-[10px] font-mono font-bold text-gray-700">{w.toFixed(2)}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                </div>

                {/* Physics controls */}
                <div className="col-span-1 md:col-span-4 space-y-6">
                  <div className="bg-white p-5 rounded-2xl border border-gray-200 space-y-5">
                    
                    {/* Equation selecting */}
                    <div>
                      <h5 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">选择物理偏微分方程类型</h5>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setPdeConfig((p) => ({ ...p, type: "wave" }))}
                          className={`py-2 px-3 text-xs rounded-xl font-bold border transition-all ${
                            pdeConfig.type === "wave"
                              ? "bg-[#9B59B6] text-white border-transparent"
                              : "bg-white text-gray-600 border-gray-100 hover:bg-gray-50"
                          }`}
                        >
                          一维物理波动方程
                        </button>
                        <button
                          onClick={() => setPdeConfig((p) => ({ ...p, type: "heat" }))}
                          className={`py-2 px-3 text-xs rounded-xl font-bold border transition-all ${
                            pdeConfig.type === "heat"
                              ? "bg-[#E67E22] text-white border-transparent"
                              : "bg-white text-gray-600 border-gray-100 hover:bg-gray-50"
                          }`}
                        >
                          一维热传导扩散
                        </button>
                      </div>
                    </div>

                    {/* Boundaries Setup */}
                    <div>
                      <h5 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">设置边界反射约束模式 (Boundary)</h5>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setPdeConfig((p) => ({ ...p, boundary: "dirichlet" }))}
                          className={`py-1.5 px-3 rounded-lg text-xs font-semibold border ${
                            pdeConfig.boundary === "dirichlet"
                              ? "bg-slate-800 text-white border-transparent"
                              : "bg-white text-gray-500 border-gray-200"
                          }`}
                        >
                          全端壁锁死
                        </button>
                        <button
                          onClick={() => setPdeConfig((p) => ({ ...p, boundary: "neumann" }))}
                          className={`py-1.5 px-3 rounded-lg text-xs font-semibold border ${
                            pdeConfig.boundary === "neumann"
                              ? "bg-slate-800 text-white border-transparent"
                              : "bg-white text-gray-500 border-gray-200"
                          }`}
                        >
                          端点自由解耦
                        </button>
                      </div>
                    </div>

                    {/* Instigating Excitation profiles */}
                    <div>
                      <h5 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">初时状态形变刺激源</h5>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: "pulse", label: "高斯冲击脉冲" },
                          { id: "sine", label: "一阶余弦波" },
                          { id: "triangle", label: "拨子三角琴弦" },
                          { id: "noise", label: "多重随机杂波" }
                        ].map((init) => (
                          <button
                            key={init.id}
                            onClick={() => setPdeConfig((p) => ({ ...p, initialShape: init.id as any }))}
                            className={`py-2 px-2.5 text-xs rounded-lg border text-left font-medium ${
                              pdeConfig.initialShape === init.id
                                ? "bg-slate-50 border-slate-700 font-bold"
                                : "bg-white text-gray-500 hover:bg-gray-50 border-gray-150"
                            }`}
                          >
                            {init.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Physics Parameters sliders */}
                    <div className="space-y-4 pt-4 border-t border-gray-100">
                      <div>
                        <div className="flex justify-between text-xs font-bold mb-1">
                          <span className="text-gray-600">系统传播系数 c^2 或扩散通量 &alpha;</span>
                          <span className="text-slate-800 font-mono">x{pdeConfig.speed.toFixed(1)}</span>
                        </div>
                        <input
                          type="range"
                          min="1"
                          max="20"
                          value={Math.round(pdeConfig.speed * 10)}
                          onChange={(e) => setPdeConfig((prev) => ({ ...prev, speed: parseInt(e.target.value) / 10 }))}
                          className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-slate-800"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-bold mb-1">
                          <span className="text-gray-600">波阻尼衰减比 (Damping Factor)</span>
                          <span className="text-slate-800 font-mono">{(pdeConfig.damping * 100).toFixed(1)}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="8"
                          value={Math.round(pdeConfig.damping * 100)}
                          onChange={(e) => setPdeConfig((prev) => ({ ...prev, damping: parseInt(e.target.value) / 100 }))}
                          className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-slate-800"
                        />
                      </div>
                    </div>

                  </div>
                </div>

              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* MODULE 4: QUANTUM & HOLOGRAPHIC SANDBOX */}
          {/* ==================================================== */}
          {activeModule === "m4_quantum_holographic" && (
            <div className="space-y-6 max-w-6xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                
                {/* Visualizer Column */}
                <div className="col-span-1 md:col-span-8 space-y-6 flex flex-col justify-stretch">
                  
                  {/* Heisenberg packet displays */}
                  <div className="bg-white p-6 rounded-2xl border border-gray-200 flex-1">
                    <div className="flex items-center justify-between mb-4 border-b border-gray-50 pb-2">
                      <div>
                        <h4 className="text-sm font-bold text-gray-700 font-sans">海森堡不确定性原理：空间与动量的共轭极化</h4>
                        <p className="text-xs text-gray-400">一维粒子波包波函数：&psi;(x) = f_window(x) &middot; e^(i k x)。波色散符合傅里叶共轭特征。</p>
                      </div>
                      <span className="text-xs bg-purple-50 text-purple-600 px-2.5 py-1 rounded-full font-mono font-bold">
                        &Delta;x &middot; &Delta;p = {uncertaintyStats.product} &ge; 0.5
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Left: Spatial wave packet */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-slate-500 uppercase">粒子空间位置表示 &psi;(x)</span>
                          <span className="text-purple-500 font-bold text-[11px]">空间包围宽 &Delta;x &approx; {uncertaintyStats.dx} ms</span>
                        </div>
                        <div className="h-44 w-full bg-[#2F3640] rounded-xl flex items-center justify-center p-2 relative select-none">
                          <svg className="w-full h-full" viewBox="0 0 200 100" preserveAspectRatio="none">
                            {/* Reference center line */}
                            <line x1="0" y1="50" x2="200" y2="50" stroke="#7F8C8D" strokeDasharray="2,2" />
                            {/* Real part (Red line) */}
                            <path
                              d={quantumWavepacket.reduce((path, val, idx) => {
                                const x = (idx / (quantumWavepacket.length - 1)) * 200;
                                const y = 50 - (val.re * 40);
                                return `${path} ${idx === 0 ? "M" : "L"} ${x} ${y}`;
                              }, "")}
                              fill="none"
                              stroke="#E74C3C"
                              strokeWidth="2"
                            />
                            {/* Imaginary part (Blue line) */}
                            <path
                              d={quantumWavepacket.reduce((path, val, idx) => {
                                const x = (idx / (quantumWavepacket.length - 1)) * 200;
                                const y = 50 - (val.im * 40);
                                return `${path} ${idx === 0 ? "M" : "L"} ${x} ${y}`;
                              }, "")}
                              fill="none"
                              stroke="#3498DB"
                              strokeWidth="1.5"
                              strokeDasharray="3,1"
                            />
                          </svg>
                          <div className="absolute bottom-2 left-3 text-[9px] text-[#ECF0F1] font-mono">
                            实部 &psi;_R (红) / 虚部 &psi;_I (蓝)
                          </div>
                        </div>
                      </div>

                      {/* Right: Momentum spectrum */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-slate-500 uppercase">波包动量分布 |&Phi;(p)|^2</span>
                          <span className="text-purple-500 font-bold text-[11px]">动量展宽 &Delta;p &approx; {uncertaintyStats.dp} rad/s</span>
                        </div>
                        <div className="h-44 w-full bg-[#2F3640] rounded-xl flex items-center justify-center p-2 relative select-none">
                          <svg className="w-full h-full" viewBox="0 0 200 100" preserveAspectRatio="none">
                            {/* Reference center line */}
                            <line x1="0" y1="90" x2="200" y2="90" stroke="#7F8C8D" strokeDasharray="2,2" />
                            {/* Fourier conjugate spectrum distribution */}
                            <path
                              d={momentumSpectrum.reduce((path, val, idx) => {
                                const x = (idx / (momentumSpectrum.length - 1)) * 200;
                                const y = 90 - (val * 80);
                                return `${path} ${idx === 0 ? "M" : "L"} ${x} ${y}`;
                              }, "")}
                              fill="none"
                              stroke="#9B59B6"
                              strokeWidth="2.5"
                            />
                          </svg>
                          <div className="absolute bottom-2 left-3 text-[9px] text-[#ECF0F1] font-mono">
                            极化动量能级模量分布 (紫)
                          </div>
                        </div>
                      </div>
                      
                    </div>
                  </div>
                </div>

                {/* Right controls Column */}
                <div className="col-span-1 md:col-span-4 space-y-6">
                  <div className="bg-white p-5 rounded-2xl border border-gray-200 space-y-5">
                    <div>
                      <h5 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2.5">选择局域量子窗函数类型</h5>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: "gaussian", label: "Gaussian高斯窗" },
                          { id: "rectangular", label: "Rec矩形截断" },
                          { id: "hamming", label: "Hamming汉明窗" },
                          { id: "hanning", label: "Hanning汉宁窗" }
                        ].map((win) => (
                          <button
                            key={win.id}
                            onClick={() => setQuantumConfig((q) => ({ ...q, windowType: win.id as any }))}
                            className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                              quantumConfig.windowType === win.id
                                ? "bg-purple-100 border-purple-300 text-purple-800"
                                : "bg-white hover:bg-gray-50 border-gray-150 text-gray-650"
                            }`}
                          >
                            {win.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-gray-100">
                      <div>
                        <div className="flex justify-between text-xs font-bold mb-1">
                          <span>高斯窗局域宽度 (&Delta;x):</span>
                          <span className="font-mono text-purple-600">${quantumConfig.windowWidth} px</span>
                        </div>
                        <input
                          type="range"
                          min="5"
                          max="40"
                          step="1"
                          value={quantumConfig.windowWidth}
                          onChange={(e) => setQuantumConfig(q => ({ ...q, windowWidth: parseInt(e.target.value) }))}
                          className="w-full accent-purple-500 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-bold mb-1">
                          <span>相位倾斜/动量偏重 (k_0):</span>
                          <span className="font-mono text-purple-600">${quantumConfig.phaseTilt} rad/s</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="12"
                          step="0.5"
                          value={quantumConfig.phaseTilt}
                          onChange={(e) => setQuantumConfig(q => ({ ...q, phaseTilt: parseFloat(e.target.value) }))}
                          className="w-full accent-purple-500 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-bold mb-1">
                          <span>物理光干涉夹角 (&theta;_c):</span>
                          <span className="font-mono text-emerald-600">${quantumConfig.hologramAngle}°</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="90"
                          step="1"
                          value={quantumConfig.hologramAngle}
                          onChange={(e) => setQuantumConfig(q => ({ ...q, hologramAngle: parseInt(e.target.value) }))}
                          className="w-full accent-emerald-500 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-bold mb-1">
                          <span>参考光束相干长度 (&xi;_c):</span>
                          <span className="font-mono text-emerald-600">${quantumConfig.coherenceLength} um</span>
                        </div>
                        <input
                          type="range"
                          min="10"
                          max="150"
                          step="1"
                          value={quantumConfig.coherenceLength}
                          onChange={(e) => setQuantumConfig(q => ({ ...q, coherenceLength: parseInt(e.target.value) }))}
                          className="w-full accent-emerald-500 cursor-pointer"
                        />
                      </div>
                    </div>

                  </div>
                </div>

              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* MODULE 5: CODE FACTORY & MATH SCRIPT EXPORTER */}
          {/* ==================================================== */}
          {activeModule === "m5_math_code" && (
            <div className="max-w-4xl mx-auto animate-fade-in space-y-6 pb-6">
              <div className="bg-white p-6 rounded-2xl border border-gray-200 space-y-5 shadow-xs">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3 mt-1">
                  <div>
                    <h4 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                      <Code className="w-4 h-4 text-slate-700" />
                      <span>傅里叶代码工厂：算法转译与离线移植</span>
                    </h4>
                    <p className="text-xs text-gray-500 mt-1">
                      本模块根据上层 “波形合成”、“2D 滤波器” 和 “不确定性量子加窗” 的一揽子全局变常数，实时生成可执行的代码源。
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 bg-blue-500/10 text-[#0984E3] text-[11px] px-3 py-1 rounded-full font-mono">
                    <History className="w-3.5 h-3.5 shrink-0" />
                    <span>LMS Symmetrical Sync: Ready</span>
                  </div>
                </div>

                {/* Tabs selection */}
                <div className="grid grid-cols-3 gap-3 bg-gray-50 p-1.5 rounded-xl border border-gray-100">
                  <button
                    onClick={() => setCodeTab("python")}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      codeTab === "python"
                        ? "bg-slate-900 text-white shadow-xs"
                        : "text-gray-500 hover:text-gray-850 hover:bg-white"
                    }`}
                  >
                    <span>🐍 Python Script (SciPy)</span>
                  </button>
                  <button
                    onClick={() => setCodeTab("cpp")}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      codeTab === "cpp"
                        ? "bg-slate-900 text-white shadow-xs"
                        : "text-gray-500 hover:text-gray-850 hover:bg-white"
                    }`}
                  >
                    <span>⚙️ C++ DSP real-time</span>
                  </button>
                  <button
                    onClick={() => setCodeTab("webAudio")}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      codeTab === "webAudio"
                        ? "bg-slate-900 text-white shadow-xs"
                        : "text-gray-500 hover:text-gray-850 hover:bg-white"
                    }`}
                  >
                    <span>🌐 Web Audio API (Node/JS)</span>
                  </button>
                </div>

                {/* Display Output Terminal Area */}
                <div className="relative group">
                  <pre className="font-mono text-xs rounded-xl bg-slate-950 text-slate-100 p-5 border border-slate-800 h-[380px] overflow-auto whitespace-pre select-text leading-relaxed tracking-normal scrollbar-thin scrollbar-thumb-zinc-700 scrollbar-track-transparent">
                    {activeCodeCodes[codeTab]}
                  </pre>
                  
                  {/* Floating Action Bar */}
                  <div className="absolute right-3.5 top-3 flex gap-2">
                    <button
                      onClick={handleCopyCode}
                      className="px-3.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-[11px] font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer border border-zinc-700 active:scale-97"
                    >
                      {copiedText ? (
                        <>
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                          <span>已复制!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>一键复制算法源</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="text-[11px] text-gray-500 font-medium leading-relaxed bg-gray-50/70 p-3.5 rounded-xl border border-gray-100 flex items-center gap-2 select-none">
                  <span className="text-sky-500 shrink-0 select-none">💡</span>
                  <span>可将导出的文件保存在本地，通过命令行执行以进行外场对端或者硬件嵌入式数字信号过滤。</span>
                </div>
              </div>
            </div>
          )}



          {/* ==================================================== */}
          {/* MODULE 6: ACTIVE CHAT-CENTRIC AI ASSISTANT */}
          {/* ==================================================== */}
          {activeModule === "m6_ai_cognition" && (
            <div className="max-w-3xl mx-auto animate-fade-in pb-4">
              <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden flex flex-col h-[580px]">
                
                {/* Header controller bar */}
                <div className="flex justify-between items-center px-4 py-3 border-b border-gray-150 bg-gray-50/75 shrink-0 select-none">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse"></div>
                    <span className="text-xs font-bold text-gray-800 font-sans tracking-tight">AI洞察对话框</span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full font-mono border ${
                      clientApiKey 
                        ? "bg-emerald-50 text-emerald-600 border-emerald-100" 
                        : "bg-amber-50 text-amber-600 border-amber-100"
                    }`}>
                      {clientApiKey 
                        ? `${clientActiveModel.toUpperCase()}` 
                        : "SIMULATOR (全离线物理拟合)"
                      }
                    </span>

                    <button
                      onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                      className={`p-1.5 rounded-lg border transition-all cursor-pointer hover:bg-gray-100 select-none ${
                        isSettingsOpen 
                          ? "bg-blue-50 border-blue-200 text-[#0984E3]" 
                          : "bg-white border-gray-200 text-gray-400 hover:text-gray-700"
                      }`}
                      title="配置 API 密钥与大模型种类"
                    >
                      <Settings className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Settings Configuration sliding drawer */}
                {isSettingsOpen && (
                  <div className="p-4 bg-slate-900 text-slate-100 border-b border-slate-800 space-y-3.5 animate-slide-down shrink-0">
                    <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                      <span className="text-xs font-bold text-blue-400 tracking-wider">配制直连大模型 API</span>
                      <span className="text-[9px] bg-blue-500/15 text-blue-300 px-2 py-0.5 rounded-full font-mono">本地安全直连</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* API Key */}
                      <div className="space-y-1">
                        <label className="block text-[10px] font-semibold text-slate-300">手工输入 API-Key</label>
                        <input
                          type="password"
                          placeholder={clientActiveModel === "gemini-3.5-flash" ? "请输入 Gemini API Key" : "请输入 DeepSeek API Key"}
                          value={clientApiKey}
                          onChange={(e) => setClientApiKey(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-100 focus:outline-none focus:border-blue-500 font-mono"
                        />
                      </div>

                      {/* Model Select */}
                      <div className="space-y-1">
                        <label className="block text-[10px] font-semibold text-slate-300">模型选择</label>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setClientActiveModel("gemini-3.5-flash")}
                            className={`flex-1 py-1 rounded font-mono text-[11px] font-bold border cursor-pointer ${
                              clientActiveModel === "gemini-3.5-flash" 
                                ? "bg-blue-500/20 border-blue-400 text-blue-300" 
                                : "bg-slate-950 border-slate-800 text-slate-400"
                            }`}
                          >
                            Gemini 3.5
                          </button>
                          <button
                            onClick={() => setClientActiveModel("deepseek-v4-pro")}
                            className={`flex-1 py-1 rounded font-mono text-[11px] font-bold border cursor-pointer ${
                              clientActiveModel === "deepseek-v4-pro" 
                                ? "bg-purple-500/20 border-purple-400 text-purple-300" 
                                : "bg-slate-950 border-slate-800 text-slate-400"
                            }`}
                          >
                            DeepSeek-V4-Pro
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-[9px] text-slate-400">
                      <span>* API 密钥仅保存在本地浏览器 LocalStorage 中，决不上传到第三方服务器。</span>
                      <button
                        onClick={() => {
                          localStorage.setItem("fourier_api_key", clientApiKey);
                          localStorage.setItem("fourier_active_model", clientActiveModel);
                          setIsSettingsOpen(false);
                        }}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded font-bold cursor-pointer transition-colors"
                      >
                        保存配制
                      </button>
                    </div>
                  </div>
                )}

                {/* Chat Conversation scrollable screen */}
                <div className="flex-1 h-0 overflow-y-auto p-4 space-y-4 bg-slate-50/50 scrollbar-thin scrollbar-thumb-gray-200">
                  {chatMessages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`${
                          msg.sender === "user"
                            ? "p-3 bg-blue-600 text-white rounded-2xl rounded-tr-sm shadow-3xs max-w-[85%] text-xs font-normal leading-relaxed"
                            : "text-gray-800 py-1.5 px-0.5 max-w-[100%] text-xs font-normal whitespace-pre-wrap leading-relaxed space-y-2"
                        }`}
                      >
                        {msg.text}
                      </div>
                      
                      <span className="text-[9px] text-gray-400 mt-1 px-1 font-mono">{msg.time}</span>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>

                {/* Interactive preset chips directly above the bottom input bar */}
                <div className="px-4 py-2 bg-gray-50/50 border-t border-gray-100 flex flex-wrap gap-2 shrink-0 select-none">
                  {[
                    { label: "⚡ 诊断 50Hz 工频干扰", q: "诊断大功率工业电网50Hz工频串扰并输出巴特沃斯极点" },
                    { label: "🔥 高频高斯噪声整形", q: "如何进行高频自适应热噪声整形(LMS滤波)并调整参数？" },
                    { label: "🌈 脉冲雷击噪音重构", q: "分析当前信号受全频带高斯拉普拉斯脉冲突发噪音抑制算子重构特征" }
                  ].map((preset, pIdx) => (
                    <button
                      key={pIdx}
                      onClick={() => {
                        setChatMessages(prev => [
                          ...prev,
                          {
                            sender: "user",
                            text: preset.q,
                            time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
                          }
                        ]);
                        triggerAiInsightFetch(preset.q);
                      }}
                      className="px-2.5 py-1 bg-white hover:bg-blue-50 text-blue-600 border border-gray-150 hover:border-blue-200 rounded-full text-[10px] font-bold cursor-pointer transition-all active:scale-97"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* Chat Dialog input box placed at the absolute bottom */}
                <div className="p-3 bg-white border-t border-gray-150 flex gap-2 shrink-0 items-center">
                  <input
                    type="text"
                    placeholder={aiLoading ? "AI 频域计算引擎正在全力解算中，请稍候..." : "输入自定义降噪、信号解算询问（例如：如何改善巴特沃斯陷波器？）..."}
                    value={aiCustomPrompt}
                    onChange={(e) => setAiCustomPrompt(e.target.value)}
                    disabled={aiLoading}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !aiLoading) {
                        e.preventDefault();
                        if (!aiCustomPrompt.trim()) return;
                        setChatMessages(prev => [
                          ...prev,
                          {
                            sender: "user",
                            text: aiCustomPrompt,
                            time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
                          }
                        ]);
                        triggerAiInsightFetch(aiCustomPrompt);
                        setAiCustomPrompt("");
                      }
                    }}
                    className="flex-1 py-1.5 px-3 rounded-xl border border-gray-200 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none bg-gray-50/50 text-gray-750 placeholder-gray-400 font-sans"
                  />
                  <button
                    onClick={() => {
                      if (!aiCustomPrompt.trim() || aiLoading) return;
                      setChatMessages(prev => [
                        ...prev,
                        {
                          sender: "user",
                          text: aiCustomPrompt,
                          time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
                        }
                      ]);
                      triggerAiInsightFetch(aiCustomPrompt);
                      setAiCustomPrompt("");
                    }}
                    disabled={aiLoading}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-300 text-white rounded-xl text-xs font-bold shadow-sm transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {aiLoading && (
                      <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    )}
                    <span>提问 / 洞察</span>
                  </button>
                </div>

              </div>
            </div>
          )}

        </div>

        {/* BOTTOM GLOBAL STATUS BAR */}
        <footer className="h-10 shrink-0 bg-white border-t border-[#E9ECEF] flex items-center px-8 justify-between text-[11px] text-[#A0AEC0] font-medium leading-none select-none">
          <div className="flex gap-6 items-center">
            <span>声卡采集渲染：44.1 kHz (Web Audio Buffer API)</span>
            <div className="w-[1px] h-3.5 bg-gray-200"></div>
            <span>偏微分有限差分单元：100 节点</span>
            <div className="w-[1px] h-3.5 bg-gray-200"></div>
            <span>二维空间滤波网格：128 × 128 (FFT-2D Matrix)</span>
          </div>
          <div>
            <span className="text-slate-500 tracking-tight italic">“万物皆振幅，信息即频率的叠加。”</span>
          </div>
        </footer>

      </main>
    </div>
  );
}
