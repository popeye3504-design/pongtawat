import { useEffect, useState } from 'react';
import { TopBar, type ActiveTab } from './components/TopBar.tsx';
import { DetectionStudio } from './components/DetectionStudio.tsx';
import { DetectionReportViewer } from './components/DetectionReportViewer.tsx';
import { MethodologyGuideView } from './components/MethodologyGuideView.tsx';
import { SamplesView } from './components/SamplesView.tsx';
import { HistoryView } from './components/HistoryView.tsx';
import type { DetectionSample } from './data/samplesAndCriteria.ts';
import type { AIDetectionConfig, AIDetectionReport } from './types/research.ts';

const HISTORY_STORAGE_KEY = 'researchlens_ai_detect_history_v1';

interface SelectedFileState {
  name: string;
  sizeBytes: number;
  mimeType: string;
  dataBase64: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('detect');
  const [textInput, setTextInput] = useState<string>('');
  const [inputMode, setInputMode] = useState<'upload' | 'paste' | 'sample'>('paste');
  const [selectedFile, setSelectedFile] = useState<SelectedFileState | null>(null);

  const [config, setConfig] = useState<AIDetectionConfig>({
    field: 'education_social',
    sensitivity: 'standard',
    reportLanguage: 'th',
    customContext: '',
  });

  const [history, setHistory] = useState<AIDetectionReport[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved) as AIDetectionReport[];
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [activeReport, setActiveReport] = useState<AIDetectionReport | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // ignore storage quota errors
    }
  }, [history]);

  const executeDetection = async (
    overrideText?: string,
    overrideConfig?: AIDetectionConfig,
    overrideMode?: 'upload' | 'paste' | 'sample'
  ) => {
    const usedMode = overrideMode ?? inputMode;
    const usedText = overrideText ?? textInput;
    const usedConfig = overrideConfig ?? config;

    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const payload =
        usedMode === 'upload' && selectedFile
          ? {
              file: {
                name: selectedFile.name,
                mimeType: selectedFile.mimeType,
                dataBase64: selectedFile.dataBase64,
              },
              config: usedConfig,
              inputMode: 'upload' as const,
            }
          : {
              text: usedText,
              config: usedConfig,
              inputMode: usedMode,
            };

      const res = await fetch('/api/detect/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'เกิดข้อผิดพลาดระหว่างการตรวจจับ AI');
      }

      const report = data.report as AIDetectionReport;
      setHistory((prev) => [report, ...prev.filter((r) => r.id !== report.id)].slice(0, 30));
      setActiveReport(report);
      setActiveTab('detect');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ตรวจจับ AI ได้'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLoadSample = (sample: DetectionSample, runImmediately: boolean) => {
    const nextConfig: AIDetectionConfig = {
      ...config,
      field: sample.field,
      reportLanguage: sample.language,
    };
    setTextInput(sample.content);
    setSelectedFile(null);
    setInputMode('sample');
    setConfig(nextConfig);
    setActiveReport(null);
    setErrorMessage(null);
    setActiveTab('detect');

    if (runImmediately) {
      void executeDetection(sample.content, nextConfig, 'sample');
    }
  };

  const handleUpdateReport = (updated: AIDetectionReport) => {
    setActiveReport(updated);
    setHistory((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  const handleNewScan = () => {
    setActiveReport(null);
    setErrorMessage(null);
    setActiveTab('detect');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onNewScan={handleNewScan}
        historyCount={history.length}
      />

      <main className="flex-1 w-full px-6 py-8">
        {activeTab === 'detect' &&
          (activeReport ? (
            <DetectionReportViewer
              report={activeReport}
              onUpdateReport={handleUpdateReport}
              onStartNew={handleNewScan}
            />
          ) : (
            <DetectionStudio
              textInput={textInput}
              onChangeTextInput={setTextInput}
              inputMode={inputMode}
              onChangeInputMode={setInputMode}
              selectedFile={selectedFile}
              onChangeSelectedFile={setSelectedFile}
              config={config}
              onChangeConfig={setConfig}
              onOpenMethodology={() => setActiveTab('methodology')}
              onRunDetection={() => void executeDetection()}
              isAnalyzing={isAnalyzing}
              errorMessage={errorMessage}
            />
          ))}

        {activeTab === 'methodology' && (
          <MethodologyGuideView onBackToDetect={() => setActiveTab('detect')} />
        )}

        {activeTab === 'samples' && <SamplesView onLoadSample={handleLoadSample} />}

        {activeTab === 'history' && (
          <HistoryView
            history={history}
            onOpenReport={(report) => {
              setActiveReport(report);
              setActiveTab('detect');
            }}
            onDeleteReport={(id) => {
              setHistory((prev) => prev.filter((item) => item.id !== id));
              if (activeReport?.id === id) {
                setActiveReport(null);
              }
            }}
            onStartNew={handleNewScan}
          />
        )}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white py-5 px-6 mt-12">
        <div className="max-w-[1360px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>ResearchLens · ระบบตรวจจับการใช้ AI และตรวจสอบความถูกต้องของแหล่งอ้างอิงในงานวิจัย</span>
          <span>ผลวิเคราะห์เชิงภาษาศาสตร์ควรใช้ประกอบการตรวจอ้างอิงจริงและการสอบทานผู้วิจัย</span>
        </div>
      </footer>
    </div>
  );
}
