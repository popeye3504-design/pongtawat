import { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Download,
  Printer,
  Copy,
  Check,
  Search,
  Send,
  ArrowLeft,
  Globe,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import type {
  AIDetectionReport,
  FollowupMessage,
  PassageRiskLevel,
} from '../types/research.ts';
import {
  downloadDetectionReport,
  formatDetectionReportAsMarkdown,
} from '../utils/exportReport.ts';

interface DetectionReportViewerProps {
  report: AIDetectionReport;
  onUpdateReport: (updated: AIDetectionReport) => void;
  onStartNew: () => void;
}

type ReportTab = 'signals' | 'passages' | 'citations' | 'defense' | 'followup';
type PassageFilter = 'all' | PassageRiskLevel;

const FIELD_TH: Record<string, string> = {
  education_social: 'ศึกษาศาสตร์และสังคมศาสตร์',
  science_engineering: 'วิทยาศาสตร์และวิศวกรรม',
  health_medical: 'วิทยาศาสตร์สุขภาพและการแพทย์',
  business_management: 'บริหารธุรกิจและเศรษฐศาสตร์',
  humanities: 'มนุษยศาสตร์และนิติศาสตร์',
};

const SENSITIVITY_TH: Record<string, string> = {
  standard: 'ความไวมาตรฐาน',
  strict: 'ความไวเข้มงวด',
  lenient: 'ความไวระมัดระวังผลบวกลวง',
};

function PassageClassIndicator({
  classification,
  probability,
}: {
  classification: PassageRiskLevel;
  probability: number;
}) {
  const humanProb = Math.max(0, 100 - probability);
  if (classification === 'high_ai') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap shrink-0">
        <XCircle className="w-3.5 h-3.5" />
        <span className="font-mono tabular-nums">
          AI {probability}% · คน {humanProb}%
        </span>
      </span>
    );
  }
  if (classification === 'mixed_ai') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3.5 h-3.5" />
        <span className="font-mono tabular-nums">
          AI {probability}% · คน {humanProb}%
        </span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
      <CheckCircle2 className="w-3.5 h-3.5" />
      <span className="font-mono tabular-nums">
        AI {probability}% · คน {humanProb}%
      </span>
    </span>
  );
}

export function DetectionReportViewer({
  report,
  onUpdateReport,
  onStartNew,
}: DetectionReportViewerProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>('signals');
  const [passageFilter, setPassageFilter] = useState<PassageFilter>('all');
  const [passageQuery, setPassageQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);

  const [verifyingCitations, setVerifyingCitations] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const [followupMessages, setFollowupMessages] = useState<FollowupMessage[]>([]);
  const [followupInput, setFollowupInput] = useState('');
  const [followupLoading, setFollowupLoading] = useState(false);
  const [followupError, setFollowupError] = useState<string | null>(null);

  const highAiCount = report.passages.filter((p) => p.classification === 'high_ai').length;
  const mixedAiCount = report.passages.filter((p) => p.classification === 'mixed_ai').length;
  const humanCount = report.passages.filter((p) => p.classification === 'human').length;

  const filteredPassages = report.passages.filter((p) => {
    const matchesClass = passageFilter === 'all' || p.classification === passageFilter;
    const q = passageQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      p.section.toLowerCase().includes(q) ||
      p.excerpt.toLowerCase().includes(q) ||
      p.explanation.toLowerCase().includes(q);
    return matchesClass && matchesQuery;
  });

  const handleCopyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyFullReport = async () => {
    try {
      await navigator.clipboard.writeText(formatDetectionReportAsMarkdown(report));
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleVerifyCitationsOnline = async () => {
    if (verifyingCitations || report.extractedCitations.length === 0) return;
    setVerifyingCitations(true);
    setVerifyError(null);

    try {
      const res = await fetch('/api/detect/verify-citations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          citations: report.extractedCitations,
          reportLanguage: report.reportLanguage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'ไม่สามารถตรวจค้นแหล่งอ้างอิงได้');
      }
      onUpdateReport({
        ...report,
        citationVerification: data.verification,
      });
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดระหว่างการตรวจค้น');
    } finally {
      setVerifyingCitations(false);
    }
  };

  const handleSendFollowup = async (questionText: string) => {
    const q = questionText.trim();
    if (!q || followupLoading) return;

    const userMsg: FollowupMessage = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: q,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...followupMessages, userMsg];
    setFollowupMessages(nextHistory);
    setFollowupInput('');
    setFollowupLoading(true);
    setFollowupError(null);

    try {
      const res = await fetch('/api/detect/followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          report,
          history: nextHistory,
          question: q,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'ไม่สามารถส่งคำถามได้');
      }
      const assistantMsg: FollowupMessage = {
        id: `msg_${Date.now()}_a`,
        role: 'assistant',
        content: data.answer,
        createdAt: new Date().toISOString(),
      };
      setFollowupMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setFollowupError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setFollowupLoading(false);
    }
  };

  const dateFormatted = new Date(report.createdAt).toLocaleString('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const VerdictIcon =
    report.verdict.classification === 'likely_human'
      ? CheckCircle2
      : report.verdict.classification === 'mixed_ai_assisted'
      ? AlertTriangle
      : XCircle;

  const verdictTone =
    report.verdict.classification === 'likely_human'
      ? 'text-emerald-700'
      : report.verdict.classification === 'mixed_ai_assisted'
      ? 'text-amber-700'
      : 'text-red-700';

  const aiPercent = report.verdict.aiLikelihoodPercent;
  const humanPercent = report.verdict.humanLikelihoodPercent ?? Math.max(0, 100 - aiPercent);

  const aiBarTone =
    aiPercent >= 65
      ? 'bg-red-600'
      : aiPercent >= 35
      ? 'bg-amber-500'
      : 'bg-slate-400';

  const quickPrompts = [
    'ส่วนใดของงานวิจัยนี้มีสัญญาณ AI ชัดเจนที่สุด และควรให้ผู้เขียนพิสูจน์อย่างไร',
    'ช่วยเปรียบเทียบว่าสำนวนที่พบเกิดจากการให้ AI แปลภาษาหรือให้ AI แต่งเนื้อหาทั้งหมด',
    'ช่วยร่างตัวอย่างการปรับย่อหน้าที่ถูกตีตราเป็น AI ให้เป็นภาษาวิชาการที่เขียนโดยมนุษย์',
  ];

  return (
    <div className="max-w-[1280px] mx-auto space-y-6">
      {/* Header & Export Actions */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-6 border-b border-slate-200">
        <div className="space-y-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <button
              type="button"
              onClick={onStartNew}
              className="no-print inline-flex items-center gap-1 text-slate-700 hover:text-slate-900 font-medium mr-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              กลับหน้าตรวจจับ
            </button>
            <span aria-hidden="true" className="no-print text-slate-300">|</span>
            <span>{FIELD_TH[report.field] ?? report.field}</span>
            <span aria-hidden="true">·</span>
            <span>{SENSITIVITY_TH[report.sensitivity] ?? report.sensitivity}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              ~{report.stylometrics.wordCount.toLocaleString()} คำ
            </span>
            <span aria-hidden="true">·</span>
            <span>ตรวจเมื่อ {dateFormatted}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 leading-snug tracking-tight [text-wrap:balance]">
            {report.title}
          </h1>
          <p className="text-sm text-slate-600">ผู้วิจัย (ตามเอกสาร): {report.authors}</p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyFullReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedReport ? (
              <Check className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copiedReport ? 'คัดลอกรายงานแล้ว' : 'คัดลอกรายงาน'}
          </button>
          <button
            type="button"
            onClick={() => downloadDetectionReport(report)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            ดาวน์โหลด .md
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            พิมพ์ / PDF
          </button>
        </div>
      </div>

      {/* Verdict Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-8 items-center">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <div className={`inline-flex items-center gap-2 text-sm font-semibold ${verdictTone}`}>
              <VerdictIcon className="w-4 h-4 shrink-0" />
              <span>{report.verdict.label}</span>
            </div>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-xs text-slate-500">{report.verdict.confidenceLabel}</span>
          </div>
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
            {report.verdict.summary}
          </p>
        </div>

        <div className="lg:border-l lg:border-slate-200 lg:pl-8 flex flex-col justify-center gap-3.5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-medium text-slate-500">AI สร้าง / เรียบเรียง</div>
              <div
                className={`font-mono text-3xl font-bold tabular-nums mt-0.5 ${
                  aiPercent >= 65
                    ? 'text-red-700'
                    : aiPercent >= 35
                    ? 'text-amber-700'
                    : 'text-slate-700'
                }`}
              >
                {aiPercent}%
              </div>
            </div>

            <div className="text-right">
              <div className="text-xs font-medium text-slate-500">คนเขียนเอง</div>
              <div className="font-mono text-3xl font-bold text-emerald-700 tabular-nums mt-0.5">
                {humanPercent}%
              </div>
            </div>
          </div>

          <div
            className="w-full h-2.5 bg-emerald-600 rounded-full overflow-hidden flex"
            role="img"
            aria-label={`สัดส่วน AI ${aiPercent}% และคนเขียน ${humanPercent}%`}
          >
            <div
              className={`h-full transition-all duration-300 ${aiBarTone}`}
              style={{ width: `${aiPercent}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 font-mono tabular-nums">
            <span>AI สูง {highAiCount} ส่วน</span>
            <span aria-hidden="true">·</span>
            <span>ผสม {mixedAiCount} ส่วน</span>
            <span aria-hidden="true">·</span>
            <span>มนุษย์ {humanCount} ส่วน</span>
          </div>
        </div>
      </section>

      {/* Sub-navigation tabs */}
      <div className="no-print flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
        {(
          [
            { id: 'signals', label: 'สัญญาณ 4 ด้านและสถิติภาษา' },
            { id: 'passages', label: `ตรวจรายย่อหน้า (${report.passages.length})` },
            {
              id: 'citations',
              label: `ตรวจอ้างอิงปลอม (${report.extractedCitations.length})`,
            },
            {
              id: 'defense',
              label: `คำถามสอบทาน (${report.oralDefenseQuestions.length})`,
            },
            { id: 'followup', label: 'ปรึกษาเพิ่มเติม' },
          ] as Array<{ id: ReportTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Forensic Signals & Stylometrics */}
      {activeTab === 'signals' && (
        <div className="space-y-8">
          {report.passages.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-slate-900">
                  สัดส่วน AI vs คนเขียน แยกตามส่วนของเอกสาร
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('passages')}
                  className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  ดูรายละเอียดรายย่อหน้า
                </button>
              </div>
              <div className="divide-y divide-slate-200">
                {report.passages.map((p) => {
                  const pHuman = Math.max(0, 100 - p.aiProbability);
                  return (
                    <div
                      key={p.id}
                      className="px-6 py-3.5 grid grid-cols-1 md:grid-cols-[220px_1fr_180px] gap-4 items-center"
                    >
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {p.section}
                      </div>
                      <div className="w-full h-2 bg-emerald-600 rounded-full overflow-hidden flex">
                        <div
                          className={`h-full ${
                            p.aiProbability >= 65
                              ? 'bg-red-600'
                              : p.aiProbability >= 35
                              ? 'bg-amber-500'
                              : 'bg-slate-400'
                          }`}
                          style={{ width: `${p.aiProbability}%` }}
                        />
                      </div>
                      <div className="text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                        <span className="text-red-700">AI {p.aiProbability}%</span>
                        <span aria-hidden="true" className="text-slate-300 mx-1.5">·</span>
                        <span className="text-emerald-700">คน {pHuman}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <h2 className="text-base font-semibold text-slate-900">
                ผลการวิเคราะห์ 4 เสาหลักทางนิติภาษาศาสตร์
              </h2>
              <span className="text-xs text-slate-500">
                ค่าความเสี่ยงสูง = พบร่องรอยแบบโมเดลภาษามาก
              </span>
            </div>

            <div className="divide-y divide-slate-200">
              {report.forensicSignals.map((sig) => (
                <div
                  key={sig.key}
                  className="p-6 grid grid-cols-1 lg:grid-cols-[260px_150px_1fr] gap-5 items-start"
                >
                  <div className="text-sm font-semibold text-slate-900">{sig.label}</div>

                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                        {sig.riskScore}
                        <span className="text-xs font-normal text-slate-400">/100</span>
                      </span>
                      {sig.status === 'high' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700">
                          <XCircle className="w-3.5 h-3.5" />
                          เสี่ยงสูง
                        </span>
                      ) : sig.status === 'moderate' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          ปานกลาง
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          ต่ำ
                        </span>
                      )}
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          sig.status === 'high'
                            ? 'bg-red-600'
                            : sig.status === 'moderate'
                            ? 'bg-amber-600'
                            : 'bg-emerald-600'
                        }`}
                        style={{ width: `${sig.riskScore}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed">
                    {sig.evidenceSummary}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Deterministic Stylometric Telemetry */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
              <h2 className="text-base font-semibold text-slate-900">
                ตัวชี้วัดเชิงสถิติของข้อความ (Stylometric Telemetry)
              </h2>
              {report.stylometrics.isEstimatedFromPdf && (
                <span className="text-xs text-slate-500">
                  เอกสาร PDF ประมาณการความยาวจากโครงสร้างไฟล์โดยตรง
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="space-y-1">
                <div className="text-xs text-slate-500">จำนวนคำโดยประมาณ</div>
                <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {report.stylometrics.wordCount.toLocaleString()}
                </div>
                <div className="text-xs text-slate-500 font-mono tabular-nums">
                  {report.stylometrics.sentenceCount > 0
                    ? `${report.stylometrics.sentenceCount} ประโยค/วรรค`
                    : 'PDF Binary Input'}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs text-slate-500">ความแปรผันจังหวะ (Burstiness)</div>
                <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {report.stylometrics.burstinessScore}
                  <span className="text-sm font-normal text-slate-400">/100</span>
                </div>
                <div className="text-xs text-slate-500">
                  ค่าต่ำ (&lt;35) บ่งชี้ประโยคสม่ำเสมอผิดปกติแบบ AI
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs text-slate-500">ความหลากหลายคำศัพท์ (TTR)</div>
                <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {report.stylometrics.lexicalDiversityTTR}%
                </div>
                <div className="text-xs text-slate-500 font-mono tabular-nums">
                  เฉลี่ย {report.stylometrics.avgSentenceLength} คำ/วรรค
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs text-slate-500">สำนวน AI ที่ตรวจจับได้ตรงตัว</div>
                <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {report.stylometrics.aiPhraseHits.length}
                  <span className="text-sm font-normal text-slate-400 ml-1">รูปแบบ</span>
                </div>
                <div className="text-xs text-slate-500 truncate">
                  {report.stylometrics.aiPhraseHits.length > 0
                    ? report.stylometrics.aiPhraseHits.slice(0, 2).join(', ')
                    : 'ไม่พบสำนวนสำเร็จรูปยอดนิยม'}
                </div>
              </div>
            </div>

            {report.stylometrics.aiPhraseHits.length > 0 && (
              <div className="pt-4 border-t border-slate-100 text-xs text-slate-600">
                <span className="font-semibold text-slate-800 mr-2">รายการสำนวนที่ตรงเกณฑ์:</span>
                <span>{report.stylometrics.aiPhraseHits.join(' · ')}</span>
              </div>
            )}
          </section>

          {/* AI vs Human Indicators */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-900">
                หลักฐานที่ชี้ว่าอาจใช้ AI ช่วยเขียนหรือสร้าง
              </h2>
              {report.aiIndicators.length === 0 ? (
                <p className="text-sm text-slate-500">ไม่พบหลักฐานการใช้ AI ที่ชัดเจน</p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm text-slate-700">
                  {report.aiIndicators.map((ind, idx) => (
                    <li key={idx} className="py-3 first:pt-0 last:pb-0 flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
                      <span className="leading-relaxed">{ind}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-900">
                หลักฐานที่ชี้ถึงความเป็นงานวิจัยของมนุษย์จริง
              </h2>
              {report.humanIndicators.length === 0 ? (
                <p className="text-sm text-slate-500">
                  ยังไม่พบรายละเอียดเชิงประจักษ์ที่เฉพาะเจาะจงเพียงพอ
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm text-slate-700">
                  {report.humanIndicators.map((ind, idx) => (
                    <li key={idx} className="py-3 first:pt-0 last:pb-0 flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
                      <span className="leading-relaxed">{ind}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {/* Tab 2: Passage-by-Passage Forensic Breakdown */}
      {activeTab === 'passages' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg">
              {(
                [
                  { id: 'all', label: `ทั้งหมด (${report.passages.length})` },
                  { id: 'high_ai', label: `AI สูง (${highAiCount})` },
                  { id: 'mixed_ai', label: `ผสม (${mixedAiCount})` },
                  { id: 'human', label: `มนุษย์ (${humanCount})` },
                ] as Array<{ id: PassageFilter; label: string }>
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPassageFilter(f.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    passageFilter === f.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={passageQuery}
                onChange={(e) => setPassageQuery(e.target.value)}
                placeholder="ค้นหาตามส่วนของเอกสารหรือข้อความ..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
              />
            </div>
          </div>

          {filteredPassages.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              ไม่พบย่อหน้าที่ตรงกับเงื่อนไขการกรอง
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
              {filteredPassages.map((p, idx) => (
                <article key={p.id} className="p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-xs text-slate-400 tabular-nums">
                        #{String(idx + 1).padStart(2, '0')}
                      </span>
                      <PassageClassIndicator
                        classification={p.classification}
                        probability={p.aiProbability}
                      />
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-xs font-medium text-slate-700">{p.section}</span>
                    </div>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5">
                    <div className="text-xs font-medium text-slate-500">ข้อความที่ตรวจสอบ</div>
                    <p className="text-sm text-slate-800 leading-relaxed">“{p.excerpt}”</p>
                  </div>

                  {p.forensicTriggers.length > 0 && (
                    <div className="text-xs text-slate-600">
                      <span className="font-semibold text-slate-800 mr-1.5">จุดสังเกตที่พบ:</span>
                      <span>{p.forensicTriggers.join(' · ')}</span>
                    </div>
                  )}

                  <p className="text-sm text-slate-700 leading-relaxed">{p.explanation}</p>

                  {p.humanizationSuggestion && (
                    <div className="bg-blue-50/50 border border-blue-200/80 rounded-lg p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-blue-900">
                          แนวทางปรับแก้ / จุดที่ผู้ตรวจควรตรวจสอบเพิ่มเติม
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyText(p.humanizationSuggestion, p.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {copiedId === p.id ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              คัดลอกแล้ว
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              คัดลอกคำแนะนำ
                            </>
                          )}
                        </button>
                      </div>
                      <p className="text-sm text-slate-900 leading-relaxed">
                        {p.humanizationSuggestion}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Citation Hallucination & Live Google Search Verification */}
      {activeTab === 'citations' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <h2 className="text-base font-semibold text-slate-900">
                ตรวจสอบเอกสารอ้างอิงและ DOI ปลอม (Hallucinated Citation Audit)
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                AI มักสร้างชื่อวารสาร เลขปีที่ หรือ DOI ที่ดูสมจริงแต่ไม่มีอยู่จริง กดปุ่มด้านขวาเพื่อค้นหาและยืนยันตัวตนของรายการอ้างอิงเหล่านี้ผ่าน Google Search แบบเรียลไทม์
              </p>
            </div>

            <button
              type="button"
              onClick={handleVerifyCitationsOnline}
              disabled={verifyingCitations || report.extractedCitations.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {verifyingCitations ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  กำลังค้นหาและยืนยันอ้างอิง...
                </>
              ) : (
                <>
                  <Globe className="w-4 h-4" />
                  {report.citationVerification
                    ? 'ตรวจค้นยืนยันซ้ำอีกครั้ง'
                    : 'ตรวจค้นยืนยันผ่าน Google Search'}
                </>
              )}
            </button>
          </div>

          {verifyError && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
              {verifyError}
            </div>
          )}

          {report.citationVerification && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  ผลตรวจยืนยันแหล่งอ้างอิงจากฐานข้อมูลออนไลน์
                </h3>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  อัปเดตเมื่อ{' '}
                  {new Date(report.citationVerification.verifiedAt).toLocaleTimeString('th-TH')}
                </span>
              </div>

              <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                {report.citationVerification.summaryMarkdown}
              </div>

              {report.citationVerification.sources.length > 0 && (
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <div className="text-xs font-semibold text-slate-700">
                    แหล่งข้อมูลอ้างอิงที่ค้นพบจากเว็บ:
                  </div>
                  <ul className="space-y-1.5 text-xs">
                    {report.citationVerification.sources.map((src, i) => (
                      <li key={i}>
                        <a
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-blue-700 hover:underline break-all"
                        >
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          <span>{src.title}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="text-base font-semibold text-slate-900">
                รายการอ้างอิงที่สกัดได้จากเอกสาร ({report.extractedCitations.length} รายการ)
              </h3>
            </div>
            {report.extractedCitations.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                ไม่พบรายการบรรณานุกรมหรือการอ้างอิงในข้อความที่ส่งตรวจ
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">อ้างอิงในเนื้อหา</th>
                      <th className="py-3 px-4">รายการบรรณานุกรม</th>
                      <th className="py-3 px-4 whitespace-nowrap">การประเมินเบื้องต้น</th>
                      <th className="py-3 px-4">ข้อสังเกต</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm align-top">
                    {report.extractedCitations.map((c, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                          {c.inTextMarker || '—'}
                        </td>
                        <td className="py-3.5 px-4 text-slate-900 max-w-md">
                          {c.citationText}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {c.initialAssessment === 'plausible' ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              ดูสมเหตุสมผล
                            </span>
                          ) : c.initialAssessment === 'suspicious_formatting' ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              รูปแบบน่าสงสัย
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                              <XCircle className="w-3.5 h-3.5" />
                              เสี่ยงแต่งขึ้นเอง
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 leading-relaxed">
                          {c.reason}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Oral Defense Questions */}
      {activeTab === 'defense' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              ชุดคำถามสอบทานผู้เขียนเพื่อยืนยันความเป็นเจ้าของงานวิจัยจริง
            </h2>
            <p className="text-xs text-slate-500">
              อาจารย์ที่ปรึกษาหรือกรรมการสอบสามารถใช้คำถามเหล่านี้ซักถามผู้วิจัยปากเปล่าเฉพาะจุดที่ตรวจพบร่องรอย AI หรือความคลุมเครือของข้อมูล
            </p>
          </div>

          <div className="divide-y divide-slate-200">
            {report.oralDefenseQuestions.map((q, idx) => (
              <div key={idx} className="p-6 space-y-3">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-700 tabular-nums">
                    Q{idx + 1}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>อ้างอิงส่วน: {q.targetSection}</span>
                </div>
                <p className="text-base font-semibold text-slate-900 leading-relaxed">
                  {q.question}
                </p>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-700 leading-relaxed">
                  <span className="font-semibold text-slate-900">สิ่งที่ควรสังเกตในคำตอบ: </span>
                  {q.whatToLookFor}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 5: Follow-up Advisor */}
      {activeTab === 'followup' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="p-6 border-b border-slate-200 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              ซักถามรายละเอียดการตรวจจับ AI เพิ่มเติมเฉพาะฉบับนี้
            </h2>
            <p className="text-sm text-slate-600">
              สอบถามเหตุผลที่แต่ละย่อหน้าถูกประเมิน หรือขอคำแนะนำในการปรับแก้สำนวนที่ดูเหมือน AI ให้เป็นภาษาวิชาการที่เป็นธรรมชาติมากขึ้น
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {quickPrompts.map((qp, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendFollowup(qp)}
                  disabled={followupLoading}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors text-left cursor-pointer disabled:opacity-50"
                >
                  {qp}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 space-y-4 min-h-[260px] max-h-[520px] overflow-y-auto bg-slate-50/50">
            {followupMessages.length === 0 ? (
              <div className="text-center py-12 text-sm text-slate-500">
                เลือกคำถามแนะนำด้านบน หรือพิมพ์คำถามของคุณด้านล่างเพื่อเริ่มต้น
              </div>
            ) : (
              followupMessages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    m.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-3xl rounded-xl p-4 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-800'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))
            )}

            {followupLoading && (
              <div className="text-xs text-slate-500 py-2">
                กำลังวิเคราะห์คำถามและร่างคำตอบทางนิติภาษาศาสตร์...
              </div>
            )}

            {followupError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                {followupError}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendFollowup(followupInput);
            }}
            className="p-4 border-t border-slate-200 bg-white flex items-center gap-3"
          >
            <input
              type="text"
              value={followupInput}
              onChange={(e) => setFollowupInput(e.target.value)}
              placeholder="พิมพ์คำถามเพิ่มเติม เช่น ทำไมบทที่ 1 ถึงได้คะแนนความเสี่ยงสูง..."
              className="flex-1 px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            />
            <button
              type="submit"
              disabled={!followupInput.trim() || followupLoading}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              ส่งคำถาม
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
