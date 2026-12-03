import { CheckCircle2, AlertTriangle, Search, MessageSquareWarning } from 'lucide-react';

interface MethodologyGuideViewProps {
  onBackToDetect: () => void;
}

export function MethodologyGuideView({ onBackToDetect }: MethodologyGuideViewProps) {
  const pillars = [
    {
      index: '01',
      title: 'ความสม่ำเสมอของจังหวะประโยค (Stylistic Uniformity & Burstiness)',
      summary:
        'มนุษย์มักเขียนประโยคสั้นสลับยาวตามจังหวะความคิดและข้อมูลที่ต้องการเน้น ขณะที่โมเดลภาษาขนาดใหญ่ (LLM) มักสร้างย่อหน้าแบบสมมาตร (ประโยคเปิดกว้าง + ตัวอย่างคู่ + ประโยคสรุปสวยหรู) และมีความแปรปรวนของความยาวประโยคต่ำ',
      detail:
        'ระบบคำนวณค่าส่วนเบี่ยงเบนมาตรฐานของความยาวประโยค/วรรค (Burstiness Index 0–100) ร่วมกับการวิเคราะห์รูปแบบโครงสร้างย่อหน้า',
    },
    {
      index: '02',
      title: 'ความหนาแน่นของสำนวน AI และสำนวนแปลภาษา (AI Phrasing & Translationese)',
      summary:
        'งานวิจัยที่ให้ AI ร่างหรือแปลตรงมักปรากฏกลุ่มคำซ้ำๆ เช่น "ในยุคดิจิทัลที่พัฒนาอย่างไม่หยุดยั้ง", "บทบาทสำคัญอย่างยิ่งยวด", "การเปลี่ยนแปลงกระบวนทัศน์", "เปิดประตูสู่โอกาสใหม่ๆ" หรือในภาษาอังกฤษ เช่น "delve into", "underscores the importance", "multifaceted"',
      detail:
        'ระบบสแกนคำต้องสงสัยด้วย Regex เชิงกำหนดก่อนส่งตรวจเชิงบริบท เพื่อแยกความต่างระหว่างศัพท์วิชาการมาตรฐานกับสำนวนฟุ่มเฟือยของ LLM',
    },
    {
      index: '03',
      title: 'ความจำเพาะของข้อมูลเชิงประจักษ์ (Empirical Specificity vs. Generic Claims)',
      summary:
        'งานวิจัยที่ทำจริงมักมีร่องรอยความไม่สมบูรณ์แบบของภาคสนาม เช่น รุ่นเครื่องมือวัดเฉพาะทาง ค่าความคลาดเคลื่อน จำนวนตัวอย่างที่ถูกคัดออก ปัญหาหน้างาน หรือค่า p-value ที่ไม่ลงตัว ส่วนงานที่ AI แต่งขึ้นมักมีตัวเลขกลมเกินจริงและขาดข้อจำกัดเฉพาะบริบท',
      detail:
        'ระบบตรวจสอบความเชื่อมโยงของตัวเลขสถิติ ขนาดตัวอย่าง เครื่องมือวัด และข้อจำกัดที่ระบุในบทวิธีวิจัยและผลการวิจัย',
    },
    {
      index: '04',
      title: 'การตรวจสอบการแต่งบรรณานุกรมและ DOI ปลอม (Citation Hallucination Check)',
      summary:
        'หนึ่งในหลักฐานที่ชัดเจนที่สุดของงานวิจัยที่สร้างด้วย AI คือการแต่งชื่อวารสาร เลขปีที่/ฉบับที่ หรือหมายเลข DOI ที่ไม่มีอยู่จริงในฐานข้อมูลวิชาการ',
      detail:
        'ResearchLens สกัดรายการอ้างอิงสำคัญและเปิดให้กดตรวจยืนยันกับ Google Search Grounding แบบเรียลไทม์พร้อมแนบลิงก์แหล่งอ้างอิงจริงให้ตรวจสอบ',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight [text-wrap:balance]">
            หลักเกณฑ์ทางนิติภาษาศาสตร์ในการตรวจจับ AI ในงานวิจัย
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
            ทำความเข้าใจ 4 สัญญาณหลักที่ระบบใช้ประเมิน และแนวปฏิบัติที่ยุติธรรมในการตรวจสอบความแท้จริงทางวิชาการ
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToDetect}
          className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          กลับไปหน้าตรวจจับ AI
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        {pillars.map((p) => (
          <section key={p.index} className="p-6 space-y-2.5">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                {p.index}.
              </span>
              <h2 className="text-base font-semibold text-slate-900">{p.title}</h2>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed pl-7">{p.summary}</p>
            <p className="text-xs text-slate-500 leading-relaxed pl-7">
              กลไกตรวจวัด: {p.detail}
            </p>
          </section>
        ))}
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          ข้อควรปฏิบัติเพื่อความเป็นธรรมทางวิชาการ (Academic Fairness)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-sm">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
              <AlertTriangle className="w-3.5 h-3.5" />
              ไม่ตัดสินจากตัวเลข % เพียงอย่างเดียว
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              ไม่มีเครื่องมือตรวจจับ AI ใดในโลกที่แม่นยำ 100% โดยเฉพาะกับผู้เขียนที่ใช้ AI ช่วยตรวจไวยากรณ์หรือแปลภาษาจากต้นฉบับที่ตนเองวิจัยจริง
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
              <Search className="w-3.5 h-3.5" />
              ตรวจเอกสารอ้างอิงจริงเสมอ
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              ใช้ปุ่มตรวจอ้างอิงผ่าน Google Search เพื่อเช็กว่าบทความและ DOI ที่อ้างถึงมีอยู่จริงหรือไม่ ซึ่งเป็นหลักฐานเชิงประจักษ์ที่ตรวจสอบซ้ำได้
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <MessageSquareWarning className="w-3.5 h-3.5" />
              ใช้คำถามสอบทานปากเปล่า
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              ให้นำชุดคำถามสอบทานที่ระบบสร้างขึ้นไปสอบถามผู้วิจัยเกี่ยวกับที่มาของชุดข้อมูล ไฟล์ดิบ หรือเหตุผลเชิงสถิติเพื่อยืนยันความเข้าใจจริง
            </p>
          </div>
        </div>
        <div className="pt-2 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
          <span>เหมาะสำหรับอาจารย์ที่ปรึกษา กองบรรณาธิการวารสาร และนักวิจัยที่ต้องการตรวจสอบงานก่อนส่งตีพิมพ์</span>
        </div>
      </section>
    </div>
  );
}
