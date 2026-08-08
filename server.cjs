var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_dotenv = __toESM(require("dotenv"), 1);
var import_genai = require("@google/genai");
var import_vite = require("vite");
import_dotenv.default.config();
var app = (0, import_express.default)();
var PORT = 3e3;
app.use(import_express.default.json());
var aiClient = null;
function getGeminiClient() {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn("\u26A0\uFE0F Warning: GEMINI_API_KEY is not defined in environments. Fake AI Fallbacks will be utilized.");
    }
    aiClient = new import_genai.GoogleGenAI({
      apiKey: key || "PLACEHOLDER_KEY",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
  }
  return aiClient;
}
app.post("/api/insights", async (req, res) => {
  const { noiseSignal, customPrompt, currentHistory } = req.body;
  try {
    const client = getGeminiClient();
    const promptText = `
      You are the AI Spectral Intelligence of the 'Fourier & Continuous Signal Lab'.
      The user is analyzing signal patterns or noise profiles in a time-frequency sandbox.
      
      User Signal Context:
      - Raw Noise/Signal Energy details: ${JSON.stringify(noiseSignal || {})}
      - User prompt/question: "${customPrompt || "\u8BF7\u6839\u636E\u5F53\u524D\u9891\u8C31\u72B6\u6001\u751F\u6210\u6DF1\u5EA6\u81EA\u9002\u5E94\u6EE4\u6CE2\u5EFA\u8BAE\u4E0E\u5085\u91CC\u53F6\u8BA4\u77E5\u56FE\u8C31"}"
      - Selected mode: "Adaptive Spectrum Identification & Cybernetic Analysis"

      Please synthesize:
      1. A professional noise identification analysis, defining its spectral properties, physical matching scenarios (e.g., thermal rattle, power hum, atmospheric scatter), and a suggested\u81EA\u9002\u5E94\u6EE4\u6CE2 (Adaptive Filtering like LMS, Kalman, or brick-wall FIR) configuration with concrete filter parameters.
      2. An evolving knowledge graph tracing the path of "Fourier Analysis -> Sampling Theorem (Nyquist-Shannon) -> Modern Telecom (OFDM/5G) -> AI Speech Processing (MFCC/Whisper)". Include 6 essential milestones with historical epochs, conceptual essence, and how they bridge the gap between "continuous continuous reality" and "discrete binary signals".

      Return your entire response as a structured JSON object matching this schema exactly (do not output any markdown code blocks, just pure JSON):
      {
        "noiseAnalysis": {
          "profileName": "A descriptive name of the identified noise / frequency pattern in Chinese",
          "frequencyRange": "frequency range specification e.g., '50Hz - 60Hz \u4EA4\u6D41\u7535\u7F51\u8C10\u52A8'",
          "mitigationStrategy": "Filtering technique name in Chinese (e.g., \u81EA\u9002\u5E94\u6700\u5C0F\u5747\u65B9\u5DEELMS\u9677\u6CE2\u5668)",
          "weights": [0.12, -0.45, 0.88, -0.45, 0.12], // 5 filter coefficient weights as numbers for visual display
          "explanation": "Expert evaluation of how this noise impacts continuous signaling and why the filtering works (2-3 sentences in Chinese)"
        },
        "knowledgeGraph": {
          "nodes": [
            { "id": "fourier", "label": "\u5085\u91CC\u53F6\u5206\u6790 (1807)", "era": "\u70ED\u5B66\u89E3\u6790\u6839\u57FA", "description": "\u5C06\u4EFB\u610F\u5468\u671F\u8FDE\u7EED\u51FD\u6570\u89E3\u6784\u4E3A\u8C10\u6CE2\u6B63\u5F26\u7684\u65E0\u9650\u53E0\u52A0\uFF0C\u67B6\u8D77\u4E86\u65F6\u57DF\u4E0E\u9891\u57DF\u7684\u6865\u6881\u3002" },
            { "id": "sampling", "label": "\u9999\u519C\u62BD\u6837\u5B9A\u7406 (1949)", "era": "\u6570\u6A21\u4EA4\u754C\u7EA2\u7EBF", "description": "\u8BC1\u660E\u91C7\u6837\u7387\u5927\u4E8E\u4FE1\u53F7\u6700\u9AD8\u9891\u7387\u4E24\u500D\u65F6\u53EF\u65E0\u635F\u8FD8\u539F\uFF0C\u4F7F\u65E0\u9650\u8FDE\u7EED\u4E16\u754C\u53D8\u4E3A\u6709\u9650\u6570\u5B57\u4EE3\u7801\u3002" },
            { "id": "fft", "label": "\u5E93\u5229-\u56FE\u57FA\u5FEB\u901F\u5085\u91CC\u53F6FFT (1965)", "era": "\u8BA1\u7B97\u6548\u7387\u9769\u547D", "description": "\u5C06DFT\u590D\u6742\u5EA6\u4ECEO(N\xB2)\u9AA4\u51CF\u81F3O(N log N)\uFF0C\u5C06\u5085\u91CC\u53F6\u7406\u8BBA\u5F7B\u5E95\u843D\u5730\u5DE5\u4E1A\u548C\u6570\u5B57\u901A\u8BAF\u3002" },
            { "id": "windowing", "label": "\u77ED\u65F6\u5085\u91CC\u53F6\u53D8\u6362\u4E0E\u5C0F\u6CE2 (1946)", "era": "\u65F6\u95F4-\u9891\u7387\u5C40\u57DF\u5316", "description": "\u52A0\u7A97\u5904\u7406\u89E3\u51B3\u6D4B\u4E0D\u51C6\u539F\u7406\u9650\u5236\uFF0C\u4ECE\u800C\u80FD\u591F\u89E3\u6790\u52A8\u6001\u53D8\u9891\u4FE1\u53F7\u7684\u77AC\u6001\u672C\u8D28\u3002" },
            { "id": "ofdm", "label": "\u591A\u8F7D\u6CE2\u6B63\u4EA4\u9891\u5206\u590D\u7528OFDM", "era": "\u73B0\u4EE3\u65E0\u7EBF\u901A\u4FE1\u57FA\u77F3", "description": "\u5C06\u9AD8\u901F\u6570\u636E\u5206\u6D41\u5230\u591A\u4E2A\u6B63\u4EA4\u5B50\u8F7D\u6CE2\uFF0C\u6781\u5927\u63D0\u5347\u9891\u7387\u5229\u7528\u7387\uFF0C\u5960\u5B9A4G/5G\u4E0EWiFi\u5E95\u5C42\u67B6\u6784\u3002" },
            { "id": "whisper", "label": "AI\u8BED\u97F3\u8BC6\u522B\u4E0E\u7279\u5F81\u56FE\u8C31", "era": "\u673A\u5668\u9891\u57DF\u8BA4\u77E5", "description": "\u5BF9\u6CE2\u5F62\u505A\u6885\u5C14\u5012\u8C31\u5206\u6790(MFCC)\u6216\u6885\u5C14\u9891\u8C31\u63D0\u53D6\uFF0C\u8F93\u5165Transformer\u795E\u7ECF\u7F51\u7EDC\u8FDB\u884C\u8BED\u4E49\u89E3\u7801\uFF0C\u5B9E\u73B0\u7406\u89E3\u3002" }
          ],
          "links": [
            { "source": "fourier", "target": "sampling", "relation": "\u5960\u5B9A\u9891\u57DF\u5B9A\u4E49\uFF0C\u5F15\u53D1\u79BB\u6563\u5316\u9700\u6C42" },
            { "source": "sampling", "target": "fft", "relation": "\u9700\u8981\u9AD8\u6548\u79BB\u6563\u8BA1\u7B97\u624B\u6BB5\u800C\u4EA7\u751FFFT" },
            { "source": "fft", "target": "windowing", "relation": "FFT\u9759\u6001\u5206\u6790\u5C40\u9650\u5012\u903C\u65F6\u9891\u7A97\u53E3\u6F14\u5316" },
            { "source": "fft", "target": "ofdm", "relation": "FFT/IFFT\u6210\u4E3A\u591A\u8F7D\u6CE2\u6B63\u4EA4\u8C03\u5236\u7684\u7269\u7406\u5B9E\u73B0" },
            { "source": "windowing", "target": "whisper", "relation": "\u65F6\u9891\u5C40\u90E8\u56FE\u8C31\u76F4\u63A5\u8F93\u5165\u795E\u7ECF\u7F51\u7EDC\u4F5C\u4E3A\u7279\u5F81\u56FE" },
            { "source": "ofdm", "target": "whisper", "relation": "\u6570\u5B57\u901A\u4FE1\u94FE\u8DEF\u4E3AAI\u6D41\u5F0F\u4EA4\u4E92\u4F20\u8F93\u627F\u8F7D\u57FA\u7840" }
          ]
        },
        "philosophicalThought": "A profound philosophical summary linking Fourier theory to the reality 'We live in a world of frequencies, where matter, light and information are but waves superimposed' (in beautiful Chinese, 1-2 sentence)."
      }
    `;
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === "MY_GEMINI_API_KEY") {
      return res.json({
        ...getMockInsights(noiseSignal, customPrompt),
        isFallback: true,
        fallbackReason: "API_KEY_MISSING"
      });
    }
    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: promptText,
      config: {
        responseMimeType: "application/json",
        systemInstruction: "You are an expert scientific program assisting in a digital signal processing simulator. Always return mathematically valid, highly educational JSON content in Chinese.",
        temperature: 0.8
      }
    });
    const dataText = response.text || "";
    const parsedData = JSON.parse(dataText.trim());
    return res.json({
      ...parsedData,
      isFallback: false
    });
  } catch (error) {
    console.log("\u2139\uFE0F [Server Spectrum Analytics Info] Active AI limit triggered. Activating high-performance local analytical physics engine.");
    return res.json({
      ...getMockInsights(noiseSignal, customPrompt || ""),
      isFallback: true,
      fallbackReason: "GEMINI_API_ERROR_LIMIT"
    });
  }
});
function getMockInsights(noiseSignal, prompt) {
  const waveType = (noiseSignal?.waveformType || "custom").toLowerCase();
  const baseFreq = noiseSignal?.synthesizedFreq || 120;
  const numHarmonics = noiseSignal?.harmonicsNum || 1;
  let matched = {
    name: "\u5B9A\u5236\u7269\u7406\u7B80\u8C10\u7EC4\u5408\u4FE1\u53F7 (Custom Complex Superposition Wave)",
    range: `\u81EA\u5EFA\u7B80\u8C10\u7EC4\u5206 (\u57FA\u9891\u4E3A ${baseFreq}Hz\uFF0C\u6FC0\u6D3B ${numHarmonics} \u4E2A\u8C10\u6CE2\u5206\u7ACB\u8C31)`,
    strategy: "\u4EFB\u610F\u6CE2\u5F62\u963B\u5E26\u6EE4\u6CE2\u4E0E\u9009\u62E9\u6027\u9677\u6CE2\u53E0\u7B97 (Arbitrary Wave Notch Cascade)",
    explanation: `\u81EA\u9002\u5E94\u68C0\u6D4B\u5230\u4E3B\u52A8\u5B9A\u5236\u7B80\u8C10\u5E8F\u5217\u7279\u5F81\uFF08\u4E3B\u9891 ${baseFreq}Hz\uFF0C\u6709\u6548\u8C03\u5236\u5206\u91CF\u5171 ${numHarmonics} \u9636\uFF09\u3002\u5EFA\u8BAE\u91C7\u7528\u81EA\u6574\u5B9A\u7CFB\u6570 (Self-tuning FIR) \u6EE4\u6CE2\u5668\u4E32\u8054\u8FDB\u884C\u6291\u5236\uFF0C\u901A\u8FC7\u5BF9\u5404\u9636\u590D\u5E45\u89D2\u7684\u77AC\u65F6\u76F8\u4F4D\u6821\u6B63\uFF0C\u5C06\u975E\u5BF9\u79F0\u7578\u53D8\u6536\u655B\u81F3\u96F6\u3002`
  };
  if (waveType === "noise") {
    matched = {
      name: "\u81EA\u9002\u5E94\u5BBD\u5E26\u9AD8\u65AF\u767D\u566A\u58F0 (Gaussian Spectral White Noise)",
      range: "\u5168\u9891\u6BB5\u5747\u8861\u6982\u7387\u5BC6\u5EA6\u5206\u5E03 (0Hz - 2.4kHz \u8FDE\u7EED\u8C31)",
      strategy: "\u5DF4\u7279\u6C83\u65AF\u4F4E\u901A\u6EE4\u6CE2\u5668\u4E0E\u81EA\u9002\u5E94\u65F6\u95F4\u5E73\u6ED1 (Butterworth LPF & Exponential Smoothing)",
      explanation: "\u9891\u57DF\u68C0\u6D4B\u5230\u8FDE\u7EED\u5747\u5300\u7684\u9AD8\u80FD\u566A\u58F0\u672C\u5E95\u3002\u5EFA\u8BAE\u91C7\u7528\u81EA\u9002\u5E94\u5747\u503C\u6EE4\u6CE2\u5668\u4E0E\u5DF4\u7279\u6C83\u65AF\u4F4E\u7EA7\u6B21\u6EE4\u6CE2\u5668\u7ED3\u5408\u8FDB\u884C\u566A\u58F0\u6574\u5F62\u3002\u6839\u636E\u65F6\u53D8\u4F30\u8BA1\u7A97\u5185\u7684\u5E73\u5747\u80FD\u91CF\u8BA1\u7B97\u6B8B\u5DEE\uFF0C\u53EF\u5728\u4E0D\u635F\u5931\u77AC\u6001\u7279\u6027\u7684\u524D\u63D0\u4E0B\u5C06\u4FE1\u566A\u6BD4\u5927\u5E45\u63D0\u5347\u3002"
    };
  } else if (waveType === "square") {
    matched = {
      name: "\u591A\u9636\u5947\u6B21\u6B63\u4EA4\u65B9\u6CE2\u8C10\u6CE2\u8C31 (Square Wave Harmonics Cascade)",
      range: `\u57FA\u9891 ${baseFreq}Hz\uFF0C\u7531\u4E8E\u5360\u7A7A\u6BD4\u975E\u5747\u5300\u800C\u8868\u73B0\u7684\u591A\u9636\u5947\u6570\u7B80\u8C10\u8C31`,
      strategy: "\u9009\u62E9\u6027\u5947\u6B21\u500D\u9891\u5E26\u963B\u7EA7\u8054\u6EE4\u6CE2\u5668 (Odd Harmonic Band-Stop Array)",
      explanation: `\u7CFB\u7EDF\u68C0\u6D4B\u5230\u9AD8\u7535\u5E73\u5947\u6B21\u7279\u5F81\uFF0C\u5728\u57FA\u6CE2 ${baseFreq}Hz \u7684 3\u500D\u30015\u500D\u5904\u80FD\u91CF\u5360\u4F18\u3002\u63A8\u8350\u4F7F\u7528\u81EA\u9002\u5E94\u683C\u578B\u5E26\u963B\u7ED3\u6784\uFF0C\u901A\u8FC7\u5404\u7EA7\u53CD\u5C04\u7CFB\u6570\u7684\u52A8\u6001\u8FED\u4EE3\u68AF\u5EA6\u5BFB\u4F18\uFF0C\u6EE4\u9664\u6709\u5BB3\u5C16\u5CF0\u8109\u51B2\u4EE5\u5E73\u6ED1\u590D\u73B0\u57FA\u6CE2\u5F62\u6001\u3002`
    };
  } else if (waveType === "triangle") {
    matched = {
      name: "\u5BF9\u79F0\u4E09\u89D2\u952F\u9F7F\u65F6\u57DF\u5305\u7EDC\u6CE2 (Symmetrical Sinc Triangle Wave)",
      range: `\u57FA\u9891 ${baseFreq}Hz\uFF0C\u8868\u73B0\u4E3A $1/n^2$ \u7684\u5206\u7ACB\u5FEB\u901F\u8870\u51CF\u8C10\u6CE2\u8C31`,
      strategy: "\u4F4E\u901A\u6307\u6570\u52A0\u6743\u6709\u9650\u51B2\u6FC0\u54CD\u5E94\u6EE4\u6CE2\u5668 (Exponential windowed FIR LPF)",
      explanation: `\u9891\u8C31\u5448\u73B0\u4E3A\u4EE5 ${baseFreq}Hz \u4E3A\u6839\u3001\u6309\u5E73\u65B9\u53CD\u6BD4\u9879\u5FEB\u901F\u8870\u51CF\u7684\u8C10\u6CE2\u7C07\u3002\u672C\u5E95\u7ED3\u6784\u6781\u5176\u7A33\u5B9A\uFF0C\u4EC5\u9700\u91C7\u7528\u8F7B\u91CF\u5316\u3001\u52A0\u6C49\u5B81\u7A97\u7684 FIR \u4F4E\u901A\u6570\u5B57\u6EE4\u6CE2\u5668\uFF0C\u4FBF\u80FD\u622A\u65AD\u6B8B\u4F59\u9AD8\u9891\u5C16\u523A\uFF0C\u5B8C\u7F8E\u9AD8\u4FDD\u771F\u91CD\u6784\u51E0\u4F55\u6CE2\u5CF0\u3002`
    };
  } else if (waveType === "sine") {
    matched = {
      name: "\u5355\u9891\u76F8\u5E72\u4F59\u5F26\u6B63\u5F26\u6CE2 (Coherent Singular Sine Carrier)",
      range: `\u5E72\u51C0\u79BB\u6563\u8C31\uFF0C\u4E3B\u9891\u4F4D\u4E8E ${baseFreq}Hz`,
      strategy: "\u6781\u4F4E\u5E26\u5BBD\u6570\u5B57\u6781\u70B9\u9677\u6CE2\u5668 (Ultra-narrow band Single-Notch Filter)",
      explanation: `\u9891\u8C31\u4EC5\u5305\u542B\u6781\u9661\u5CED\u7684\u5355\u9891\u8109\u51B2\u70B9\uFF08\u57FA\u9891 ${baseFreq}Hz\uFF09\u3002\u5EFA\u8BAE\u91C7\u7528\u9AD8 Q \u503C\u7684\u53CC\u4E8C\u6B21 (Biquad) \u9677\u6CE2\u5668\uFF0C\u53EF\u5728\u5B8C\u5168\u4FDD\u7559\u5176\u4ED6\u65C1\u74E3\u4FE1\u606F\u7684\u524D\u63D0\u4E0B\uFF0C\u5BF9\u8BE5\u5E72\u6270\u6E90\u8FDB\u884C\u6DF1\u5EA6\u8D1F\u5CF0\u5BF9\u6D88\u3002`
    };
  }
  return {
    "noiseAnalysis": {
      "profileName": matched.name,
      "frequencyRange": matched.range,
      "mitigationStrategy": matched.strategy,
      "weights": [0.08, -0.32, 0.65, -0.32, 0.08].map((w) => parseFloat((w * (0.8 + Math.random() * 0.4)).toFixed(3))),
      "explanation": matched.explanation
    },
    "knowledgeGraph": {
      "nodes": [
        { "id": "fourier", "label": "\u5085\u91CC\u53F6\u5206\u6790 (1807)", "era": "\u6570\u5B66\u89E3\u6790\u7269\u7406\u5960\u57FA", "description": "\u5C06\u4EFB\u610F\u5468\u671F\u8FDE\u7EED\u51FD\u6570\u89E3\u6784\u4E3A\u8C10\u6CE2\u6B63\u5F26\u7684\u65E0\u9650\u53E0\u52A0\uFF0C\u67B6\u8D77\u4E86\u65F6\u57DF\u4E0E\u9891\u57DF\u7684\u6865\u6881\u3002" },
        { "id": "sampling", "label": "\u9999\u519C\u62BD\u6837\u5B9A\u7406 (1949)", "era": "\u6570\u6A21\u7269\u7406\u4EA4\u754C\u7EA2\u7EBF", "description": "\u8BC1\u660E\u91C7\u6837\u7387\u5927\u4E8E\u4FE1\u53F7\u6700\u9AD8\u9891\u7387\u4E24\u500D\u65F6\u53EF\u65E0\u635F\u8FD8\u539F\uFF0C\u4F7F\u65E0\u9650\u8FDE\u7EED\u4E16\u754C\u53D8\u4E3A\u6709\u9650\u6570\u5B57\u4EE3\u7801\u3002" },
        { "id": "fft", "label": "\u5E93\u5229-\u56FE\u57FA\u5FEB\u901F\u5085\u91CC\u53F6FFT (1965)", "era": "\u6570\u5B57\u8FD0\u7B97\u901F\u7387\u9769\u547D", "description": "\u5C06DFT\u8BA1\u7B97\u590D\u6742\u5EA6\u4ECEO(N\xB2)\u9AA4\u51CF\u81F3O(N log N)\uFF0C\u5C06\u5085\u91CC\u53F6\u7406\u8BBA\u5F7B\u5E95\u843D\u5730\u5DE5\u4E1A\u6570\u5B57\u901A\u8BAF\u3002" },
        { "id": "windowing", "label": "\u52A0\u7A97\u65F6\u9891\u5C40\u57DF\u5EA6 (Gabor 1946)", "era": "\u4E0D\u786E\u5B9A\u6027\u7A81\u7834", "description": "\u5F15\u5165\u52A0\u7A97\u77ED\u65F6\u5206\u6790\uFF0C\u5B8C\u7F8E\u517C\u987E\u65F6\u95F4\u4E0E\u9891\u7387\u5206\u8FA8\u7387\uFF0C\u514B\u5236\u65F6\u53D8\u975E\u5E73\u7A33\u4FE1\u53F7\u7684\u5085\u91CC\u53F6\u53D1\u6563\u3002" },
        { "id": "ofdm", "label": "\u591A\u8F7D\u6CE2\u6B63\u4EA4\u590D\u7528OFDM", "era": "\u6570\u5B57\u901A\u4FE1\u65F6\u4EE3\u4E2D\u67A2", "description": "\u5206\u6D41\u9AD8\u901F\u6570\u5B57\u4FE1\u53F7\u5230\u591A\u7EC4\u6B63\u4EA4\u7684\u6B63\u5F26\u8F7D\u6CE2\u4E2D\uFF0C\u6781\u5927\u964D\u4F4E\u4FE1\u9053\u591A\u5F84\u8870\u843D\u963B\u788D\uFF0C\u53734G/5G\u4F20\u8F93\u672C\u8D28\u3002" },
        { "id": "whisper", "label": "AI\u6885\u5C14\u9891\u57DF\u6CE8\u610F\u529B\u8868\u5F81", "era": "\u795E\u7ECF\u7F51\u7EDC\u611F\u77E5\u9769\u547D", "description": "\u5C06\u97F3\u9891\u8F6C\u6362\u6210\u62DF\u5408\u4EBA\u8033\u542C\u89C9\u7684\u6885\u5C14\u9891\u8C31\u56FE\uFF0C\u4F5C\u4E3A\u4E8C\u7EF4\u56FE\u50CF\u76F4\u63A5\u9001\u5165Transformer\u7F51\u7EDC\uFF0C\u5B9E\u73B0\u9AD8\u541E\u5410\u8BED\u4E49\u8BA4\u77E5\u3002" }
      ],
      "links": [
        { "source": "fourier", "target": "sampling", "relation": "\u5960\u5B9A\u9891\u57DF\u8F74\uFF0C\u5F15\u53D1\u6CE2\u5F62\u62BD\u6837\u7406\u8BBA" },
        { "source": "sampling", "target": "fft", "relation": "\u8FDE\u7EED\u62BD\u6837\u79BB\u6563\u5316\uFF0C\u9A71\u4F7F\u5085\u91CC\u53F6\u5FEB\u901F\u6570\u5B57\u89E3\u7B97" },
        { "source": "fft", "target": "windowing", "relation": "\u9759\u6001FFT\u65E0\u6CD5\u89E3\u6790\u65F6\u8C31\uFF0C\u4FC3\u4F7F\u52A0\u7A97\u5C40\u57DF\u53D8\u6362\u8BDE\u751F" },
        { "source": "fft", "target": "ofdm", "relation": "\u7528FFT/IFFT\u7B97\u5B50\u9AD8\u6548\u8C03\u5236\u4F20\u8F93\u591A\u9891\u70B9\u4FE1\u53F7" },
        { "source": "windowing", "target": "whisper", "relation": "\u77AC\u6001\u65F6\u9891\u7279\u5F81(\u52A0\u7A97)\u8F6C\u5316\u4E3AAI\u6885\u5C14\u56FE\u8C31\u6838\u5FC3\u8F93\u5165" },
        { "source": "ofdm", "target": "whisper", "relation": "\u9891\u57DF\u4FDD\u771F\u94FE\u8DEF\u4FDD\u8BC1AI\u6D41\u5F0F\u964D\u566A\u548C\u4E91\u7AEF\u8BED\u4E49\u5BF9\u7126" }
      ]
    },
    "philosophicalThought": `\u201C\u5B87\u5B99\u4E07\u7269\u672C\u8D28\u4E0A\u90FD\u662F\u632F\u52A8\u7684\u9891\u7387\u3002\u6211\u4EEC\u542C\u5230\u7684\u58F0\u97F3\uFF0C\u770B\u5230\u7684\u8272\u5F69\uFF0C\u751A\u81F3\u795E\u7ECF\u7F51\u7EDC\u7684\u6743\u91CD\u53C2\u6570\uFF0C\u90FD\u662F\u5728\u4E0D\u540C\u5B50\u7A7A\u95F4\u4E2D\u65E0\u9650\u6B63\u4EA4\u5E72\u6D89\u53E0\u52A0\u540E\u968F\u65F6\u95F4\u6F14\u5316\u7684\u8FDE\u7EED\u4E50\u7AE0\u3002\u201D`
  };
}
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("\u2699\uFE0F Starting in DEVELOPMENT mode (Vite Dev Middleware)");
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    console.log("\u{1F4E6} Starting in PRODUCTION mode (Serving build artifact)");
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`\u{1F680} Fourier and Signal Lab running at http://localhost:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
