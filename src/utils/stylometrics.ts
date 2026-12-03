import type { StylometricStats } from '../types/research.ts';

const AI_PHRASE_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  // Common English LLM research clichés
  { label: 'delve into / delves into', regex: /\bdelv(e|es|ing)\s+into\b/gi },
  { label: 'underscores the importance', regex: /\bunderscores?\s+the\s+(importance|need|significance)\b/gi },
  { label: 'multifaceted', regex: /\bmultifaceted\b/gi },
  { label: 'tapestry of', regex: /\btapestry\s+of\b/gi },
  { label: 'pivotal role', regex: /\bpivotal\s+role\b/gi },
  { label: 'comprehensive framework', regex: /\bcomprehensive\s+framework\b/gi },
  { label: 'rapidly evolving landscape', regex: /\brapidly\s+evolving\s+landscape\b/gi },
  { label: 'it is worth noting that', regex: /\bit\s+is\s+(worth\s+noting|important\s+to\s+note)\s+that\b/gi },
  { label: 'paradigm shift', regex: /\bparadigm\s+shift\b/gi },
  { label: 'in conclusion, this study', regex: /\bin\s+conclusion,\s+this\s+study\b/gi },
  { label: 'sheds light on', regex: /\bsheds?\s+light\s+on\b/gi },
  { label: 'paramount importance', regex: /\bparamount\s+importance\b/gi },

  // Common Thai LLM translationese / structural clichés
  { label: 'ภูมิทัศน์ที่เปลี่ยนแปลงอย่างรวดเร็ว', regex: /ภูมิทัศน์.{0,20}เปลี่ยนแปลงอย่างรวดเร็ว/g },
  { label: 'บทบาทสำคัญอย่างยิ่งยวด', regex: /บทบาทสำคัญอย่างยิ่งยวด/g },
  { label: 'การเปลี่ยนแปลงกระบวนทัศน์', regex: /การเปลี่ยนแปลงกระบวนทัศน์/g },
  { label: 'เปิดประตูสู่โอกาส', regex: /เปิดประตูสู่/g },
  { label: 'กรอบแนวคิดที่ครอบคลุม / รอบด้าน', regex: /กรอบแนวคิดที่(ครอบคลุม|รอบด้าน)/g },
  { label: 'ในยุคดิจิทัลที่พัฒนาอย่างไม่หยุดยั้ง', regex: /ในยุค.{0,15}พัฒนาอย่าง(รวดเร็ว|ไม่หยุดยั้ง)/g },
  { label: 'กล่าวโดยสรุปคือ / โดยสรุปแล้ว', regex: /(กล่าวโดยสรุปคือ|โดยสรุปแล้ว)/g },
  { label: 'นอกจากนี้ ยังเป็นที่น่าสังเกตว่า', regex: /นอกจากนี้\s*ยังเป็นที่น่าสังเกตว่า/g },
  { label: 'การบูรณาการอย่างมีประสิทธิภาพ', regex: /การบูรณาการ.{0,15}อย่างมีประสิทธิภาพ/g },
  { label: 'ก้าวข้ามขีดจำกัด', regex: /ก้าวข้ามขีดจำกัด/g },
  { label: 'ผลักดันขีดความสามารถ', regex: /ผลักดันขีดความสามารถ/g },
  { label: 'ปูทางไปสู่', regex: /ปูทางไปสู่/g },
];

export function computeStylometricStats(rawText: string): StylometricStats {
  const text = rawText.trim();
  if (!text) {
    return {
      wordCount: 0,
      sentenceCount: 0,
      avgSentenceLength: 0,
      sentenceLengthStdDev: 0,
      burstinessScore: 50,
      lexicalDiversityTTR: 0,
      aiPhraseHits: [],
      isEstimatedFromPdf: true,
    };
  }

  // Split by English sentence punctuation, Thai newline/double-space clause breaks
  const rawSegments = text
    .split(/(?<=[.!?])\s+|\n{1,}|(?<=ๆ)\s+|\s{2,}/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);

  const segments = rawSegments.length > 0 ? rawSegments : [text];

  // Tokenize words (English words + Thai space-delimited chunks; also approximate Thai word count by char length / 4.5 for Thai runs)
  const estimateUnitLength = (seg: string): number => {
    const thaiChars = (seg.match(/[\u0E00-\u0E7F]/g) ?? []).length;
    const latinWords = seg
      .replace(/[\u0E00-\u0E7F]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
    const approxThaiWords = Math.round(thaiChars / 4.8);
    return Math.max(1, latinWords + approxThaiWords);
  };

  const lengths = segments.map(estimateUnitLength);
  const wordCount = lengths.reduce((sum, n) => sum + n, 0);
  const sentenceCount = segments.length;
  const avg = wordCount / Math.max(1, sentenceCount);

  const variance =
    lengths.reduce((sum, n) => sum + Math.pow(n - avg, 2), 0) /
    Math.max(1, sentenceCount);
  const stdDev = Math.sqrt(variance);

  // Coefficient of variation mapped to 0-100 burstiness scale
  const cv = avg > 0 ? stdDev / avg : 0;
  const burstinessScore = Math.max(5, Math.min(98, Math.round(cv * 105)));

  // Lexical diversity approximation on whitespace/punctuation tokens
  const tokens = text
    .toLowerCase()
    .split(/[\s.,;:!?()"'“”‘’\[\]{}]+/)
    .filter((t) => t.length >= 2);
  const sampleSlice = tokens.slice(0, 600);
  const uniqueTokens = new Set(sampleSlice);
  const lexicalDiversityTTR =
    sampleSlice.length > 0
      ? Math.round((uniqueTokens.size / sampleSlice.length) * 100)
      : 0;

  const aiPhraseHits: string[] = [];
  for (const pat of AI_PHRASE_PATTERNS) {
    const matches = text.match(pat.regex);
    if (matches && matches.length > 0) {
      aiPhraseHits.push(`${pat.label} (${matches.length})`);
    }
  }

  return {
    wordCount,
    sentenceCount,
    avgSentenceLength: Number(avg.toFixed(1)),
    sentenceLengthStdDev: Number(stdDev.toFixed(1)),
    burstinessScore,
    lexicalDiversityTTR,
    aiPhraseHits,
    isEstimatedFromPdf: false,
  };
}
