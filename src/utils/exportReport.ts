import type { AIDetectionReport } from '../types/research.ts';

export function formatDetectionReportAsMarkdown(report: AIDetectionReport): string {
  const dateStr = new Date(report.createdAt).toLocaleString('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const aiPct = report.verdict.aiLikelihoodPercent;
  const humanPct = report.verdict.humanLikelihoodPercent ?? 100 - aiPct;

  const lines: string[] = [
    `# รายงานผลการวิเคราะห์สัดส่วน AI vs มนุษย์ ในงานวิจัย`,
    ``,
    `- **ชื่อเรื่อง:** ${report.title}`,
    `- **ผู้วิจัย (ตามเอกสาร):** ${report.authors}`,
    `- **วันที่ตรวจ:** ${dateStr}`,
    `- **ระดับความไวในการตรวจ:** ${report.sensitivity}`,
    `- **สัดส่วนโดยรวม:** AI สร้าง ${aiPct}% · คนเขียน ${humanPct}% (${report.verdict.label} · ${report.verdict.confidenceLabel})`,
    ``,
    `## บทสรุปเชิงนิติภาษาศาสตร์`,
    report.verdict.summary,
    ``,
    `## ตัวชี้วัดเชิงปริมาณ (Stylometrics)`,
    `- **จำนวนคำโดยประมาณ:** ${report.stylometrics.wordCount.toLocaleString()} คำ`,
    `- **ความยาวประโยค/วรรคเฉลี่ย:** ${report.stylometrics.avgSentenceLength} คำ (ส่วนเบี่ยงเบนมาตรฐาน ${report.stylometrics.sentenceLengthStdDev})`,
    `- **ดัชนีความแปรผันจังหวะประโยค (Burstiness):** ${report.stylometrics.burstinessScore}/100`,
    `- **ความหลากหลายของคำศัพท์ (Lexical Diversity TTR):** ${report.stylometrics.lexicalDiversityTTR}%`,
    `- **สำนวนซ้ำแบบ AI ที่ตรวจพบ:** ${report.stylometrics.aiPhraseHits.length > 0 ? report.stylometrics.aiPhraseHits.join(', ') : 'ไม่พบตามรูปแบบมาตรฐาน'}`,
    ``,
    `## สัญญาณความเสี่ยง 4 ด้าน`,
    ...report.forensicSignals.map(
      (s) => `- **${s.label} (${s.riskScore}/100 - ${s.status}):** ${s.evidenceSummary}`
    ),
    ``,
    `## การวิเคราะห์รายย่อหน้า / ส่วนของเอกสาร (${report.passages.length} ส่วน)`,
    ...report.passages.map(
      (p, idx) =>
        `### ${idx + 1}. ${p.section} — [AI ${p.aiProbability}% · คน ${100 - p.aiProbability}%]\n` +
        `> "${p.excerpt}"\n\n` +
        `- **ตัวกระตุ้น:** ${p.forensicTriggers.join(', ')}\n` +
        `- **เหตุผลประกอบ:** ${p.explanation}\n` +
        `- **แนวทางปรับแก้ให้เป็นธรรมชาติ / ตรวจสอบ:** ${p.humanizationSuggestion}\n`
    ),
    ``,
    `## คำถามสอบทานผู้เขียน (Oral Defense Verification)`,
    ...report.oralDefenseQuestions.map(
      (q, idx) =>
        `${idx + 1}. **[${q.targetSection}]** ${q.question}\n   - *สิ่งที่ควรมองหาในคำตอบ:* ${q.whatToLookFor}`
    ),
  ];

  if (report.citationVerification) {
    lines.push(
      ``,
      `## ผลตรวจยืนยันแหล่งอ้างอิงออนไลน์ (Google Search Grounding)`,
      report.citationVerification.summaryMarkdown
    );
  }

  return lines.join('\n');
}

export function downloadDetectionReport(report: AIDetectionReport): void {
  const markdown = formatDetectionReportAsMarkdown(report);
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeName =
    report.title
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .trim()
      .slice(0, 48) || 'ai-detection-report';
  anchor.href = url;
  anchor.download = `${safeName}-ai-forensics.md`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
