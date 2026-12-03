import { ArrowUpRight, FileText } from 'lucide-react';
import { DETECTION_SAMPLES, type DetectionSample } from '../data/samplesAndCriteria.ts';

interface SamplesViewProps {
  onLoadSample: (sample: DetectionSample, runImmediately: boolean) => void;
}

export function SamplesView({ onLoadSample }: SamplesViewProps) {
  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight [text-wrap:balance]">
          คลังตัวอย่างสำหรับทดสอบการตรวจจับ AI ในงานวิจัย
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
          ทดสอบระบบด้วยต้นฉบับ 3 รูปแบบ: งานที่สร้างโดย AI (ภาษาไทย), งานวิจัยภาคสนามที่เขียนโดยมนุษย์ (ภาษาอังกฤษ) และงานแบบผสมที่นำข้อมูลจริงมาเรียบเรียงบทนำและสรุปด้วย AI
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {DETECTION_SAMPLES.map((sample) => (
          <article
            key={sample.id}
            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-6"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-medium text-slate-700">{sample.categoryLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{sample.wordEstimate}</span>
              </div>

              <h2 className="text-base font-semibold text-slate-900 leading-snug">
                {sample.title}
              </h2>

              <p className="text-xs text-slate-600 leading-relaxed">{sample.subtitle}</p>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-600 leading-relaxed line-clamp-5">
                {sample.content}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onLoadSample(sample, false)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                เปิดในหน้าตรวจ
              </button>

              <button
                type="button"
                onClick={() => onLoadSample(sample, true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                ทดสอบตรวจจับทันที
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
