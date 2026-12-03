import { useMemo, useRef, useState } from 'react';
import {
  Upload,
  FileText,
  X,
  AlertCircle,
  ArrowRight,
  Loader2,
  BookOpen,
} from 'lucide-react';
import type {
  AIDetectionConfig,
  DetectionSensitivity,
  ReportLanguage,
} from '../types/research.ts';
import { DETECTION_SAMPLES, RESEARCH_FIELDS } from '../data/samplesAndCriteria.ts';
import { computeStylometricStats } from '../utils/stylometrics.ts';

interface SelectedFileState {
  name: string;
  sizeBytes: number;
  mimeType: string;
  dataBase64: string;
}

interface DetectionStudioProps {
  textInput: string;
  onChangeTextInput: (val: string) => void;
  inputMode: 'upload' | 'paste' | 'sample';
  onChangeInputMode: (mode: 'upload' | 'paste' | 'sample') => void;
  selectedFile: SelectedFileState | null;
  onChangeSelectedFile: (file: SelectedFileState | null) => void;
  config: AIDetectionConfig;
  onChangeConfig: (next: AIDetectionConfig) => void;
  onOpenMethodology: () => void;
  onRunDetection: () => void;
  isAnalyzing: boolean;
  errorMessage: string | null;
}

const SENSITIVITY_OPTIONS: Array<{
  id: DetectionSensitivity;
  label: string;
  desc: string;
}> = [
  {
    id: 'standard',
    label: 'มาตรฐาน (แนะนำ)',
    desc: 'แยกความต่างระหว่างการเกลาภาษาทั่วไปกับการให้ AI เขียนทั้งส่วน',
  },
  {
    id: 'strict',
    label: 'เข้มงวด (Strict)',
    desc: 'จับสำนวน AI-Paraphrase โครงสร้างย่อหน้าสมมาตร และความคลุมเครือเชิงประจักษ์',
  },
  {
    id: 'lenient',
    label: 'ระมัดระวังผลบวกลวง (Lenient)',
    desc: 'ลดโอกาสเตือนผิดพลาดในงานภาษาอังกฤษของผู้เขียนไทยหรือรูปแบบวิทยานิพนธ์มาตรฐาน',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DetectionStudio({
  textInput,
  onChangeTextInput,
  inputMode,
  onChangeInputMode,
  selectedFile,
  onChangeSelectedFile,
  config,
  onChangeConfig,
  onOpenMethodology,
  onRunDetection,
  isAnalyzing,
  errorMessage,
}: DetectionStudioProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const liveStylometrics = useMemo(() => {
    if (inputMode === 'upload' || textInput.trim().length < 40) return null;
    return computeStylometricStats(textInput);
  }, [textInput, inputMode]);

  const handleFilePicked = (file: File) => {
    setFileError(null);
    const lower = file.name.toLowerCase();
    const isAllowed =
      file.type === 'application/pdf' ||
      file.type ===
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      file.type.startsWith('text/') ||
      lower.endsWith('.pdf') ||
      lower.endsWith('.docx') ||
      lower.endsWith('.txt') ||
      lower.endsWith('.md');

    if (!isAllowed) {
      setFileError('รองรับเฉพาะไฟล์ PDF, DOCX, TXT และ Markdown เท่านั้น');
      return;
    }

    if (file.size > 16 * 1024 * 1024) {
      setFileError('ขนาดไฟล์ต้องไม่เกิน 16 MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      onChangeSelectedFile({
        name: file.name,
        sizeBytes: file.size,
        mimeType: file.type || 'application/octet-stream',
        dataBase64: result,
      });
      onChangeInputMode('upload');
    };
    reader.readAsDataURL(file);
  };

  const canSubmit =
    !isAnalyzing &&
    ((inputMode === 'upload' && selectedFile !== null) ||
      (inputMode !== 'upload' && textInput.trim().length >= 80));

  return (
    <div className="max-w-[1280px] mx-auto space-y-8">
      {/* Studio Heading */}
      <div className="border-b border-slate-200 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight [text-wrap:balance]">
            วิเคราะห์งานวิจัยว่า AI สร้างกี่เปอร์เซ็นต์ และคนเขียนกี่เปอร์เซ็นต์
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            ประเมินสัดส่วนการใช้ AI เทียบกับงานเขียนมนุษย์ทั้งภาพรวมและรายย่อหน้า ผ่านจังหวะประโยค (Burstiness) สำนวนแปลแบบ LLM ความสมจริงของข้อมูลภาคสนาม และการตรวจอ้างอิงจริงผ่าน Google Search
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenMethodology}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5" />
          ดูเกณฑ์การตรวจจับทางนิติภาษาศาสตร์
        </button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800"
        >
          <AlertCircle className="w-4 h-4 text-red-700 mt-0.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {isAnalyzing && (
        <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-5">
          <div className="flex items-center gap-3 text-slate-900 font-semibold text-base">
            <Loader2 className="w-5 h-5 text-blue-700 animate-spin shrink-0" />
            <span>กำลังสแกนและวิเคราะห์ร่องรอยการใช้ AI ในงานวิจัย...</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs text-slate-600">
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
              01. วัดความแปรผันประโยคและคำศัพท์ (Stylometrics)
            </div>
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
              02. สแกนสำนวนซ้ำและโครงสร้างย่อหน้าแบบ LLM
            </div>
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
              03. ตรวจความจำเพาะของข้อมูลสถิติและเครื่องมือวิจัย
            </div>
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
              04. สกัดรายการอ้างอิงและสร้างคำถามสอบทานผู้เขียน
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.95fr] gap-8 items-start">
        {/* Left: Input Canvas */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => onChangeInputMode('paste')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  inputMode !== 'upload'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                วางเนื้อหางานวิจัย
              </button>
              <button
                type="button"
                onClick={() => onChangeInputMode('upload')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  inputMode === 'upload'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                อัปโหลดไฟล์ PDF / DOCX
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-500">โหลดตัวอย่าง:</span>
              {DETECTION_SAMPLES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onChangeTextInput(s.content);
                    onChangeSelectedFile(null);
                    onChangeInputMode('sample');
                    onChangeConfig({
                      ...config,
                      field: s.field,
                      reportLanguage: s.language,
                    });
                  }}
                  className="px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {idx === 0 ? 'งานเขียน AI' : idx === 1 ? 'งานเขียนมนุษย์' : 'งานผสม'}
                </button>
              ))}
            </div>
          </div>

          {inputMode === 'upload' ? (
            <div className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFilePicked(file);
                }}
                className="hidden"
              />

              {!selectedFile ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleFilePicked(file);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`border-2 border-dashed rounded-xl p-12 text-center space-y-3 cursor-pointer transition-colors ${
                    isDragging
                      ? 'border-blue-600 bg-blue-50/50'
                      : 'border-slate-300 hover:border-slate-400 bg-slate-50/60'
                  }`}
                >
                  <div className="w-11 h-11 mx-auto rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">
                      ลากไฟล์งานวิจัยมาวางที่นี่ หรือคลิกเพื่อเลือกไฟล์
                    </p>
                    <p className="text-xs text-slate-500">
                      รองรับ .PDF, .DOCX, .TXT และ .MD (ขนาดไม่เกิน 16 MB)
                    </p>
                  </div>
                </div>
              ) : (
                <div className="border border-slate-200 bg-slate-50 rounded-xl p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-blue-700 shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        {formatBytes(selectedFile.sizeBytes)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeSelectedFile(null)}
                    aria-label="ลบไฟล์ที่เลือก"
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {fileError && (
                <p className="text-xs text-red-700 font-medium">{fileError}</p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <textarea
                value={textInput}
                onChange={(e) => {
                  onChangeTextInput(e.target.value);
                  if (inputMode === 'sample') {
                    onChangeInputMode('paste');
                  }
                }}
                rows={16}
                placeholder="วางเนื้อหางานวิจัยที่ต้องการตรวจสอบว่าใช้ AI เขียนหรือไม่ (เช่น บทคัดย่อ บทนำ ระเบียบวิธีวิจัย ผลการวิจัย และบรรณานุกรม)..."
                className="w-full p-4 text-sm text-slate-800 bg-slate-50/70 border border-slate-200 rounded-xl leading-relaxed placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white resize-y"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                  <span>{textInput.length.toLocaleString()} ตัวอักษร</span>
                  {liveStylometrics && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>~{liveStylometrics.wordCount.toLocaleString()} คำ</span>
                      <span aria-hidden="true">·</span>
                      <span>Burstiness {liveStylometrics.burstinessScore}/100</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          liveStylometrics.aiPhraseHits.length > 0
                            ? 'text-amber-700 font-semibold'
                            : ''
                        }
                      >
                        พบสำนวน AI {liveStylometrics.aiPhraseHits.length} รูปแบบ
                      </span>
                    </>
                  )}
                </div>

                {textInput.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onChangeTextInput('')}
                    className="text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    ล้างข้อความ
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Right: Calibration Parameters & Run */}
        <aside className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          <div className="p-6 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">1. สาขาวิชาของงานวิจัย</h2>
            <select
              value={config.field}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  field: e.target.value as AIDetectionConfig['field'],
                })
              }
              aria-label="สาขาวิชาของงานวิจัย"
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            >
              {RESEARCH_FIELDS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label} ({f.desc})
                </option>
              ))}
            </select>
          </div>

          <div className="p-6 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">2. ระดับความไวในการตรวจจับ</h2>
            <div className="space-y-2">
              {SENSITIVITY_OPTIONS.map((opt) => {
                const active = config.sensitivity === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeConfig({ ...config, sensitivity: opt.id })}
                    className={`w-full p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-700 bg-blue-50/60'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-900">{opt.label}</div>
                    <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-slate-900">3. ภาษารายงานผล</span>
              <div className="inline-flex p-0.5 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: 'th', label: 'ภาษาไทย' },
                    { id: 'en', label: 'English' },
                  ] as Array<{ id: ReportLanguage; label: string }>
                ).map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => onChangeConfig({ ...config, reportLanguage: lang.id })}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      config.reportLanguage === lang.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="detect-context-note"
                className="block text-xs font-medium text-slate-600"
              >
                บริบทเพิ่มเติมสำหรับผู้ตรวจ (ไม่บังคับ)
              </label>
              <input
                id="detect-context-note"
                type="text"
                value={config.customContext ?? ''}
                onChange={(e) =>
                  onChangeConfig({ ...config, customContext: e.target.value })
                }
                placeholder="เช่น สงสัยว่าผู้เขียนใช้ AI แปลและเรียบเรียงบทที่ 2 หรือแต่งตัวเลข"
                className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
              />
            </div>
          </div>

          <div className="p-6 space-y-3 bg-slate-50/50 rounded-b-xl">
            <button
              type="button"
              onClick={onRunDetection}
              disabled={!canSubmit}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  กำลังคำนวณสัดส่วน AI / คนเขียน...
                </>
              ) : (
                <>
                  วิเคราะห์สัดส่วน AI / คนเขียน
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
            <p className="text-[11px] text-slate-500 leading-relaxed text-center">
              ควรใช้ผลวิเคราะห์ควบคู่กับการตรวจแหล่งอ้างอิงจริงและการซักถามผู้วิจัย
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
