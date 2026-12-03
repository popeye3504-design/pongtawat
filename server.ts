import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import mammoth from 'mammoth';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { computeStylometricStats } from './src/utils/stylometrics.ts';
import type {
  AIDetectionConfig,
  AIDetectionReport,
  ExtractedCitationItem,
  FollowupMessage,
  GroundingWebSource,
} from './src/types/research.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '25mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY_MISSING')) {
    return {
      status: 500,
      message: 'ไม่พบ GEMINI_API_KEY บนเซิร์ฟเวอร์ กรุณาตรวจสอบการตั้งค่าใน Settings > Secrets',
    };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'API Key ไม่ถูกต้องหรือไม่มีสิทธิ์เข้าถึง กรุณาตรวจสอบใน Settings > Secrets',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'โควตาการเรียกใช้ Gemini API เต็มชั่วคราว กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 404,
      message: 'ไม่พบรุ่นโมเดลที่ร้องขอ กรุณาลองใหม่อีกครั้ง',
    };
  }
  return {
    status: 500,
    message: `เกิดข้อผิดพลาดระหว่างการตรวจสอบ: ${raw}`,
  };
}

interface DetectRequestBody {
  text?: string;
  file?: {
    name: string;
    mimeType: string;
    dataBase64: string;
  };
  config: AIDetectionConfig;
  inputMode: 'upload' | 'paste' | 'sample';
}

const SENSITIVITY_DESC: Record<string, string> = {
  standard:
    'Balanced forensic calibration: distinguish between polished human academic writing / minor grammar editing and genuinely AI-authored prose or hallucinated data/citations.',
  strict:
    'Strict academic integrity calibration: flag even subtle LLM structural symmetry, AI-paraphrased sections, overly smooth transitional prose, and any missing empirical details.',
  lenient:
    'Conservative calibration: avoid false positives on ESL/EFL academic prose or standard Thai thesis templates; flag high AI probability only when clear structural, cliché, or fabrication signals converge.',
};

const FIELD_LABELS: Record<string, string> = {
  education_social: 'Education & Social Sciences',
  science_engineering: 'Science, Computing & Engineering',
  health_medical: 'Health & Medical Sciences',
  business_management: 'Business, Economics & Management',
  humanities: 'Humanities & Law',
};

app.post('/api/detect/analyze', async (req, res) => {
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  let streamStarted = false;

  const sendEvent = (obj: Record<string, unknown>) => {
    if (!res.writableEnded) {
      res.write(`${JSON.stringify(obj)}\n`);
    }
  };

  try {
    const body = req.body as DetectRequestBody;
    if (!body || !body.config) {
      res.status(400).json({ error: 'ข้อมูลคำขอไม่ครบถ้วน กรุณาระบุการตั้งค่าการตรวจจับ' });
      return;
    }

    const { text, file, config, inputMode } = body;
    const ai = getGeminiClient();

    let extractedText = (text ?? '').trim();
    let pdfPart: { inlineData: { mimeType: string; data: string } } | null = null;

    if (file && file.dataBase64) {
      const lowerName = file.name.toLowerCase();
      const cleanBase64 = file.dataBase64.includes(',')
        ? file.dataBase64.split(',')[1]
        : file.dataBase64;
      const buffer = Buffer.from(cleanBase64, 'base64');

      if (file.mimeType === 'application/pdf' || lowerName.endsWith('.pdf')) {
        pdfPart = {
          inlineData: {
            mimeType: 'application/pdf',
            data: cleanBase64,
          },
        };
      } else if (
        file.mimeType ===
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        lowerName.endsWith('.docx')
      ) {
        const result = await mammoth.extractRawText({ buffer });
        extractedText = result.value.trim();
        if (!extractedText) {
          res.status(400).json({
            error: 'ไม่สามารถดึงข้อความจากไฟล์ DOCX นี้ได้ กรุณาตรวจสอบว่าไฟล์ไม่ว่างเปล่าหรือไม่ได้ใส่รหัสผ่าน',
          });
          return;
        }
      } else if (
        file.mimeType.startsWith('text/') ||
        lowerName.endsWith('.txt') ||
        lowerName.endsWith('.md')
      ) {
        extractedText = buffer.toString('utf-8').trim();
      } else {
        res.status(400).json({
          error: 'รองรับเฉพาะไฟล์ PDF, DOCX, TXT และ Markdown เท่านั้น',
        });
        return;
      }
    }

    if (!pdfPart && extractedText.length < 80) {
      res.status(400).json({
        error: 'เนื้อหางานวิจัยสั้นเกินไป (ควรมีความยาวอย่างน้อย 80 ตัวอักษร) กรุณาวางข้อความเพิ่มเติมหรืออัปโหลดไฟล์เอกสาร',
      });
      return;
    }

    const stylometrics = computeStylometricStats(extractedText);

    const outputLangInstruction =
      config.reportLanguage === 'th'
        ? 'Write ALL summaries, signal evidence, passage explanations, humanization guidance, and oral-defense questions in clear, objective Thai academic prose (ภาษาไทยที่ชัดเจน เป็นกลาง และไม่กล่าวหาเกินหลักฐาน).'
        : 'Write ALL summaries, signal evidence, passage explanations, humanization guidance, and oral-defense questions in clear, objective academic English.';

    const stylometricContext = !pdfPart
      ? `Pre-computed Deterministic Stylometric Telemetry on this manuscript:
- Estimated Word Count: ${stylometrics.wordCount}
- Segment/Sentence Count: ${stylometrics.sentenceCount}
- Average Segment Length: ${stylometrics.avgSentenceLength} words (StdDev: ${stylometrics.sentenceLengthStdDev})
- Burstiness Index (0-100, lower = overly uniform sentence cadence): ${stylometrics.burstinessScore}/100
- Lexical Diversity (TTR): ${stylometrics.lexicalDiversityTTR}%
- Matched AI Cliché / Translationese Regex Hits: ${
          stylometrics.aiPhraseHits.length > 0
            ? stylometrics.aiPhraseHits.join(', ')
            : 'None matched via regex'
        }`
      : 'Note: The document was uploaded as a PDF binary; estimate word count carefully from the document content.';

    const systemInstruction = `You are a specialist in **Academic AI-Content Forensics & Research Authenticity Verification**.
Your task is NOT general peer review grading—your specific job is to analyze whether the submitted research manuscript was generated or heavily rewritten by Large Language Models (such as ChatGPT, Claude, Gemini, etc.) vs. authored authentically by a human researcher, or a hybrid of both.

Inspection Context:
- Academic Discipline: ${FIELD_LABELS[config.field] ?? config.field}
- Sensitivity Mode: ${SENSITIVITY_DESC[config.sensitivity] ?? SENSITIVITY_DESC.standard}
${config.customContext ? `- Additional Context from Reviewer: ${config.customContext}` : ''}

${stylometricContext}

Forensic Analysis Protocol (Inspect 4 Pillars):
1. **Stylistic Uniformity & Burstiness ("stylistic_uniformity")**:
   Look for overly symmetrical paragraph templates (topic sentence -> balanced "not only... but also..." -> tidy wrap-up), monotonous clause lengths, and robotic transition chains.
2. **AI Phrasing & Translationese Density ("ai_phrasing_density")**:
   In Thai, watch for literal English-to-Thai LLM phrasing ("ในยุคดิจิทัลที่พัฒนาอย่างไม่หยุดยั้ง", "บทบาทสำคัญอย่างยิ่งยวด", "การเปลี่ยนแปลงกระบวนทัศน์", "ภูมิทัศน์ที่เปลี่ยนแปลงอย่างรวดเร็ว", "กรอบแนวคิดที่ครอบคลุม", "เปิดประตูสู่โอกาสใหม่ๆ", "ก้าวข้ามขีดจำกัด", "ปูทางไปสู่", "กล่าวโดยสรุปคือ"). In English, watch for "delve into", "underscores the importance", "multifaceted", "pivotal role", "comprehensive framework", "rapidly evolving landscape".
3. **Empirical Specificity Deficit ("empirical_specificity_deficit")**:
   Compare authentic human field messiness (exact hardware/instrument models, factory tolerance, dropped subjects/attrition counts, uneven p-values, IRB numbers, unexpected non-significant findings, specific site limitations) against AI hallmarks (suspiciously clean round numbers like 60.00 -> 90.00, generic "mixed methods with 200 participants" lacking instrument validity/reliability provenance, sweeping claims with zero limitations).
4. **Citation & DOI Anomaly ("citation_anomaly")**:
   Inspect all in-text citations and bibliography entries for hallmarks of LLM hallucination: suspiciously generic journal names ("Journal of Future Pedagogical Transformations"), placeholder/fake DOI patterns (e.g., 10.9999/...), mismatched years/authors between text and reference list, or missing bibliographic grounding.

Crucial Fairness & Precision Rules:
- Be segment-aware! A paper may have an AI-polished Introduction/Conclusion wrapped around genuine human Methodology/Results ("mixed_ai_assisted"). Reflect this accurately in both the overall verdict and the passage-by-passage breakdown.
- Estimate "aiLikelihoodPercent" (0-100) as the proportion of the manuscript generated or heavily rewritten by AI (so 100 - aiLikelihoodPercent represents human authorship), and keep it mathematically consistent with the passage-level aiProbability estimates across the sections.
- Keep "passages" focused on the 4–7 most representative sections/passages (concise excerpts up to 280 chars) and keep "manuscriptDigest" concise (150–250 words) for fast, responsive evaluation.
- Quote exact verbatim excerpts from the manuscript in every passage item.
- Generate 4 sharp, practical **Oral Defense Verification Questions** that an advisor/committee member can ask the author in person to verify genuine authorship of the flagged sections.
- ${outputLangInstruction}`;

    const promptText = pdfPart
      ? `Analyze the attached PDF research manuscript for signs of AI generation, AI-assisted paraphrasing, empirical vagueness, or fabricated citations. Return the structured JSON forensic report.`
      : `Analyze the following research manuscript for signs of AI generation, AI-assisted paraphrasing, empirical vagueness, or fabricated citations. Return the structured JSON forensic report.\n\n--- MANUSCRIPT START ---\n${extractedText.slice(0, 90000)}\n--- MANUSCRIPT END ---`;

    const contents = pdfPart ? { parts: [pdfPart, { text: promptText }] } : promptText;

    // Start NDJSON stream with periodic heartbeats so reverse proxies never timeout
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    streamStarted = true;

    sendEvent({ type: 'progress', stage: 'กำลังวิเคราะห์โครงสร้างภาษาและสัญญาณ AI...' });
    heartbeatTimer = setInterval(() => {
      sendEvent({ type: 'heartbeat' });
    }, 4000);

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            authors: { type: Type.STRING },
            estimatedPdfWordCount: { type: Type.INTEGER },
            classification: {
              type: Type.STRING,
              enum: ['likely_human', 'mixed_ai_assisted', 'likely_ai_generated'],
            },
            verdictLabel: { type: Type.STRING },
            aiLikelihoodPercent: { type: Type.INTEGER },
            confidenceLevel: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
            confidenceLabel: { type: Type.STRING },
            verdictSummary: { type: Type.STRING },
            forensicSignals: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  key: {
                    type: Type.STRING,
                    enum: [
                      'stylistic_uniformity',
                      'ai_phrasing_density',
                      'empirical_specificity_deficit',
                      'citation_anomaly',
                    ],
                  },
                  label: { type: Type.STRING },
                  riskScore: { type: Type.INTEGER },
                  status: { type: Type.STRING, enum: ['low', 'moderate', 'high'] },
                  evidenceSummary: { type: Type.STRING },
                },
                required: ['key', 'label', 'riskScore', 'status', 'evidenceSummary'],
              },
            },
            passages: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  section: { type: Type.STRING },
                  classification: {
                    type: Type.STRING,
                    enum: ['high_ai', 'mixed_ai', 'human'],
                  },
                  aiProbability: { type: Type.INTEGER },
                  excerpt: { type: Type.STRING },
                  forensicTriggers: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  explanation: { type: Type.STRING },
                  humanizationSuggestion: { type: Type.STRING },
                },
                required: [
                  'section',
                  'classification',
                  'aiProbability',
                  'excerpt',
                  'forensicTriggers',
                  'explanation',
                  'humanizationSuggestion',
                ],
              },
            },
            extractedCitations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  citationText: { type: Type.STRING },
                  inTextMarker: { type: Type.STRING },
                  initialAssessment: {
                    type: Type.STRING,
                    enum: ['plausible', 'suspicious_formatting', 'potentially_fabricated'],
                  },
                  reason: { type: Type.STRING },
                },
                required: ['citationText', 'inTextMarker', 'initialAssessment', 'reason'],
              },
            },
            oralDefenseQuestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  targetSection: { type: Type.STRING },
                  question: { type: Type.STRING },
                  whatToLookFor: { type: Type.STRING },
                },
                required: ['targetSection', 'question', 'whatToLookFor'],
              },
            },
            humanIndicators: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            aiIndicators: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            manuscriptDigest: { type: Type.STRING },
          },
          required: [
            'title',
            'authors',
            'estimatedPdfWordCount',
            'classification',
            'verdictLabel',
            'aiLikelihoodPercent',
            'confidenceLevel',
            'confidenceLabel',
            'verdictSummary',
            'forensicSignals',
            'passages',
            'extractedCitations',
            'oralDefenseQuestions',
            'humanIndicators',
            'aiIndicators',
            'manuscriptDigest',
          ],
        },
      },
    });

    const rawJson = (response.text ?? '').trim();
    if (!rawJson) {
      throw new Error('โมเดลไม่ส่งข้อมูลผลการตรวจกลับมา กรุณาลองใหม่อีกครั้ง');
    }

    const parsed = JSON.parse(rawJson);

    const signalKeys = [
      'stylistic_uniformity',
      'ai_phrasing_density',
      'empirical_specificity_deficit',
      'citation_anomaly',
    ] as const;

    const normalizedSignals = signalKeys.map((key) => {
      const found = (parsed.forensicSignals ?? []).find(
        (s: { key: string }) => s.key === key
      );
      const riskScore = Math.max(0, Math.min(100, Math.round(Number(found?.riskScore ?? 40))));
      return {
        key,
        label: found?.label ?? key,
        riskScore,
        status: found?.status ?? (riskScore >= 65 ? 'high' : riskScore >= 35 ? 'moderate' : 'low'),
        evidenceSummary: found?.evidenceSummary ?? '',
      };
    });

    const clampedAiPercent = Math.max(
      0,
      Math.min(100, Math.round(Number(parsed.aiLikelihoodPercent ?? 50)))
    );
    const clampedHumanPercent = 100 - clampedAiPercent;

    const finalStylometrics = pdfPart
      ? {
          ...stylometrics,
          wordCount: Number(parsed.estimatedPdfWordCount) || 0,
          isEstimatedFromPdf: true,
        }
      : stylometrics;

    const report: AIDetectionReport = {
      id: `det_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      title: parsed.title || file?.name || 'เอกสารงานวิจัยไม่มีชื่อ',
      authors: parsed.authors || 'ไม่ระบุผู้แต่ง',
      field: config.field,
      sensitivity: config.sensitivity,
      reportLanguage: config.reportLanguage,
      sourceMeta: {
        fileName: file?.name,
        inputMode,
      },
      verdict: {
        classification: parsed.classification || 'mixed_ai_assisted',
        label: parsed.verdictLabel || 'ตรวจพบร่องรอยการใช้ AI บางส่วน',
        aiLikelihoodPercent: clampedAiPercent,
        humanLikelihoodPercent: clampedHumanPercent,
        confidenceLevel: parsed.confidenceLevel || 'medium',
        confidenceLabel: parsed.confidenceLabel || 'ความเชื่อมั่นระดับกลาง',
        summary: parsed.verdictSummary || '',
      },
      stylometrics: finalStylometrics,
      forensicSignals: normalizedSignals,
      passages: Array.isArray(parsed.passages)
        ? parsed.passages.map((p: Record<string, unknown>, idx: number) => ({
            id: `pas_${idx + 1}`,
            section: String(p.section || 'ทั่วไป'),
            classification:
              (p.classification as AIDetectionReport['passages'][0]['classification']) ||
              'mixed_ai',
            aiProbability: Math.max(
              0,
              Math.min(100, Math.round(Number(p.aiProbability ?? 50)))
            ),
            excerpt: String(p.excerpt || ''),
            forensicTriggers: Array.isArray(p.forensicTriggers)
              ? p.forensicTriggers.map(String)
              : [],
            explanation: String(p.explanation || ''),
            humanizationSuggestion: String(p.humanizationSuggestion || ''),
          }))
        : [],
      extractedCitations: Array.isArray(parsed.extractedCitations)
        ? parsed.extractedCitations
        : [],
      oralDefenseQuestions: Array.isArray(parsed.oralDefenseQuestions)
        ? parsed.oralDefenseQuestions
        : [],
      humanIndicators: Array.isArray(parsed.humanIndicators) ? parsed.humanIndicators : [],
      aiIndicators: Array.isArray(parsed.aiIndicators) ? parsed.aiIndicators : [],
      manuscriptDigest: parsed.manuscriptDigest || extractedText.slice(0, 4000),
    };

    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }

    sendEvent({ type: 'result', report });
    res.end();
  } catch (err) {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    const formatted = formatGeminiError(err);
    if (streamStarted) {
      sendEvent({ type: 'error', error: formatted.message });
      res.end();
    } else {
      res.status(formatted.status).json({ error: formatted.message });
    }
  }
});

app.post('/api/detect/verify-citations', async (req, res) => {
  try {
    const { citations, reportLanguage } = req.body as {
      citations: ExtractedCitationItem[];
      reportLanguage?: 'th' | 'en';
    };

    if (!Array.isArray(citations) || citations.length === 0) {
      res.status(400).json({ error: 'ไม่พบรายการอ้างอิงสำหรับตรวจค้นออนไลน์' });
      return;
    }

    const ai = getGeminiClient();
    const citationListText = citations
      .slice(0, 12)
      .map((c, idx) => `${idx + 1}. ${c.citationText}`)
      .join('\n');

    const langNote =
      reportLanguage === 'en'
        ? 'Write the verification findings clearly in English.'
        : 'เขียนสรุปผลการตรวจค้นยืนยันแต่ละรายการเป็นภาษาไทยที่ชัดเจน (ระบุว่าพบจริงบนฐานข้อมูล/เว็บ หรือไม่พบ/น่าสงสัยว่าแต่งขึ้น)';

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Verify whether each of the following academic citations/DOIs actually exists in real scholarly literature using Google Search.
For each item, clearly state:
- Whether the paper title, authors, journal, year, and DOI (if given) match real published records or appear non-existent / fabricated / mismatched.
- Any real matching paper URL or DOI found.

Citations to verify:
${citationListText}

${langNote}`,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const summaryMarkdown = (response.text ?? '').trim();
    const rawChunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];

    const sources: GroundingWebSource[] = [];
    const seen = new Set<string>();
    for (const chunk of rawChunks) {
      const uri = chunk.web?.uri;
      const title = chunk.web?.title || uri;
      if (uri && !seen.has(uri)) {
        seen.add(uri);
        sources.push({ title: String(title), uri });
      }
    }

    res.json({
      verification: {
        summaryMarkdown,
        sources,
        verifiedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/detect/followup', async (req, res) => {
  try {
    const { report, history, question } = req.body as {
      report: AIDetectionReport;
      history: FollowupMessage[];
      question: string;
    };

    if (!report || !question?.trim()) {
      res.status(400).json({ error: 'กรุณาระบุคำถามที่ต้องการสอบถาม' });
      return;
    }

    const ai = getGeminiClient();
    const langInstruction =
      report.reportLanguage === 'th'
        ? 'Respond in objective, constructive Thai academic prose.'
        : 'Respond in objective, constructive academic English.';

    const conversationContext = (history ?? [])
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Reviewer' : 'Forensic Analyst'}: ${m.content}`)
      .join('\n\n');

    const prompt = `Context of AI Authorship Inspection:
Title: ${report.title}
Overall AI Likelihood: ${report.verdict.aiLikelihoodPercent}% (${report.verdict.label})
Burstiness Index: ${report.stylometrics.burstinessScore}/100 | Lexical Diversity: ${report.stylometrics.lexicalDiversityTTR}%
Manuscript Digest:
${report.manuscriptDigest}

Flagged Passages:
${report.passages
  .filter((p) => p.classification !== 'human')
  .map(
    (p, idx) =>
      `${idx + 1}. [${p.section} - ${p.aiProbability}% AI] "${p.excerpt.slice(0, 180)}..." -> ${p.explanation}`
  )
  .join('\n')}

Previous Conversation:
${conversationContext || '(None)'}

New Question:
${question}

${langInstruction}
Be transparent about uncertainty: linguistic forensics provides strong indicators rather than absolute proof, so pair linguistic analysis with factual/citation verification and oral questioning when helpful.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'You are an academic integrity and linguistic forensics specialist helping faculty, reviewers, and researchers analyze AI usage signals fairly and accurately.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const answer = (response.text ?? '').trim();
    if (!answer) {
      throw new Error('ไม่ได้รับคำตอบจากโมเดล');
    }

    res.json({ answer });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.use(
  (
    err: Error & { type?: string; status?: number },
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    if (err.type === 'entity.too.large' || err.status === 413) {
      res.status(413).json({ error: 'ขนาดไฟล์หรือเนื้อหาใหญ่เกินขีดจำกัด (แนะนำไม่เกิน 10 MB)' });
      return;
    }
    res.status(err.status || 500).json({ error: err.message || 'เกิดข้อผิดพลาดบนเซิร์ฟเวอร์' });
  }
);

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ResearchLens AI Forensics server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
