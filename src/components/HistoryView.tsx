import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Trash2,
  ArrowRight,
  FileSearch,
} from 'lucide-react';
import type { AIDetectionReport } from '../types/research.ts';

interface HistoryViewProps {
  history: AIDetectionReport[];
  onOpenReport: (report: AIDetectionReport) => void;
  onDeleteReport: (id: string) => void;
  onStartNew: () => void;
}

const SENSITIVITY_TH: Record<string, string> = {
  standard: 'มาตรฐาน',
  strict: 'เข้มงวด',
  lenient: 'ยืดหยุ่น',
};

function VerdictStatusInline({
  classification,
  label,
}: {
  classification: AIDetectionReport['verdict']['classification'];
  label: string;
}) {
  if (classification === 'likely_human') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }
  if (classification === 'mixed_ai_assisted') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
      <XCircle className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function HistoryView({
  history,
  onOpenReport,
  onDeleteReport,
  onStartNew,
}: HistoryViewProps) {
  if (history.length === 0) {
    return (
      <div className="max-w-2xl mx-auto mt-12 bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
        <div className="w-11 h-11 mx-auto rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
          <FileSearch className="w-5 h-5" />
        </div>
        <h1 className="text-xl font-semibold text-slate-900">
          ยังไม่มีประวัติการตรวจจับ AI ในงานวิจัย
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
          ผลการตรวจวิเคราะห์งานวิจัยที่เสร็จสิ้นแล้วจะถูกจัดเก็บไว้ในเบราว์เซอร์ของคุณโดยอัตโนมัติ เพื่อให้กลับมาเปิดดูหรือส่งออกรายงานภายหลังได้
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={onStartNew}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            เริ่มตรวจเอกสารแรก
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            ประวัติการตรวจจับการใช้ AI ในงานวิจัย
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            เอกสารที่ตรวจสอบแล้วทั้งหมด{' '}
            <span className="font-mono tabular-nums font-medium">{history.length}</span> ฉบับ
          </p>
        </div>
        <button
          type="button"
          onClick={onStartNew}
          className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          ตรวจเอกสารใหม่
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">ชื่องานวิจัย / เอกสาร</th>
                <th className="py-3 px-4 whitespace-nowrap">ความไว</th>
                <th className="py-3 px-4 whitespace-nowrap">ผลการประเมิน</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">สัดส่วน AI / คน</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">วันที่ตรวจ</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {history.map((item) => {
                const dateLabel = new Date(item.createdAt).toLocaleDateString('th-TH', {
                  day: 'numeric',
                  month: 'short',
                  year: '2-digit',
                });
                const aiPct = item.verdict.aiLikelihoodPercent;
                const humanPct = item.verdict.humanLikelihoodPercent ?? Math.max(0, 100 - aiPct);
                return (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 max-w-md">
                      <button
                        type="button"
                        onClick={() => onOpenReport(item)}
                        className="text-left font-medium text-slate-900 hover:text-blue-700 transition-colors line-clamp-2 cursor-pointer"
                      >
                        {item.title}
                      </button>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {item.passages.length} ส่วนที่วิเคราะห์ · Burstiness{' '}
                        {item.stylometrics.burstinessScore}/100
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {SENSITIVITY_TH[item.sensitivity] ?? item.sensitivity}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <VerdictStatusInline
                        classification={item.verdict.classification}
                        label={item.verdict.label}
                      />
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                      <span className="text-red-700">AI {aiPct}%</span>
                      <span aria-hidden="true" className="text-slate-300 mx-1">/</span>
                      <span className="text-emerald-700">คน {humanPct}%</span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {dateLabel}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenReport(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          เปิดดู
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteReport(item.id)}
                          aria-label={`ลบรายงาน ${item.title}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
