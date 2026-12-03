import type { ResearchField } from '../types/research.ts';

export const RESEARCH_FIELDS: Array<{ id: ResearchField; label: string; desc: string }> = [
  { id: 'education_social', label: 'ศึกษาศาสตร์และสังคมศาสตร์', desc: 'ครุศาสตร์ จิตวิทยา สังคม' },
  { id: 'science_engineering', label: 'วิทยาศาสตร์และวิศวกรรม', desc: 'STEM คอมพิวเตอร์ เทคโนโลยี' },
  { id: 'health_medical', label: 'วิทยาศาสตร์สุขภาพและการแพทย์', desc: 'พยาบาล สาธารณสุข คลินิก' },
  { id: 'business_management', label: 'บริหารธุรกิจและเศรษฐศาสตร์', desc: 'การจัดการ การตลาด การเงิน' },
  { id: 'humanities', label: 'มนุษยศาสตร์และนิติศาสตร์', desc: 'ภาษา ปรัชญา กฎหมาย' },
];

export interface DetectionSample {
  id: string;
  categoryLabel: string;
  title: string;
  subtitle: string;
  field: ResearchField;
  language: 'th' | 'en';
  wordEstimate: string;
  content: string;
}

export const DETECTION_SAMPLES: DetectionSample[] = [
  {
    id: 'sample-ai-th',
    categoryLabel: 'ตัวอย่างร่างที่สร้างด้วย AI (ภาษาไทย)',
    title: 'การเปลี่ยนแปลงกระบวนทัศน์การเรียนรู้ด้วยปัญญาประดิษฐ์เชิงรู้สร้างในระดับอุดมศึกษา',
    subtitle: 'มีโครงสร้างสมมาตรแบบ LLM ใช้สำนวนแปลซ้ำๆ ตัวเลขสถิติกลมเกินจริง และแฝงบรรณานุกรมที่แต่งขึ้น',
    field: 'education_social',
    language: 'th',
    wordEstimate: '~460 คำ',
    content: `ชื่อเรื่อง: การเปลี่ยนแปลงกระบวนทัศน์การเรียนรู้ด้วยปัญญาประดิษฐ์เชิงรู้สร้างในระดับอุดมศึกษา: กรอบแนวคิดที่ครอบคลุมสำหรับศตวรรษที่ 21

บทคัดย่อ
ในยุคดิจิทัลที่พัฒนาอย่างไม่หยุดยั้ง ปัญญาประดิษฐ์เชิงรู้สร้างมีบทบาทสำคัญอย่างยิ่งยวดในการเปลี่ยนแปลงภูมิทัศน์ทางการศึกษา การวิจัยครั้งนี้มีวัตถุประสงค์เพื่อสำรวจผลกระทบของการบูรณาการอย่างมีประสิทธิภาพของเครื่องมืออัจฉริยะต่อผลสัมฤทธิ์ทางการเรียน กลุ่มตัวอย่างประกอบด้วยนักศึกษาระดับปริญญาตรีจำนวน 200 คน ผลการวิจัยพบว่าผู้เรียนมีทักษะการคิดวิเคราะห์เพิ่มขึ้นอย่างมีนัยสำคัญ และมีความพึงพอใจในระดับสูงมาก ข้อค้นพบนี้เปิดประตูสู่โอกาสใหม่ๆ และปูทางไปสู่การพัฒนานโยบายการศึกษาในอนาคต

1. บทนำ
ในภูมิทัศน์ทางการศึกษาที่เปลี่ยนแปลงอย่างรวดเร็ว สถาบันอุดมศึกษาเผชิญกับความท้าทายหลากหลายมิติในการเตรียมความพร้อมผู้เรียน การนำปัญญาประดิษฐ์มาประยุกต์ใช้ไม่เพียงแต่ช่วยเพิ่มประสิทธิภาพในการจัดการเรียนรู้เท่านั้น แต่ยังเป็นการก้าวข้ามขีดจำกัดแบบดั้งเดิมอีกด้วย นอกจากนี้ ยังเป็นที่น่าสังเกตว่า การสร้างสมดุลระหว่างเทคโนโลยีและจริยธรรมทางวิชาการถือเป็นหัวใจสำคัญของการพัฒนาอย่างยั่งยืน (Somchai & Patel, 2024)

2. ระเบียบวิธีวิจัย
การศึกษานี้ใช้ระเบียบวิธีวิจัยแบบผสมผสาน (Mixed Methods) โดยเก็บรวบรวมข้อมูลจากกลุ่มตัวอย่างจำนวน 200 คนผ่านแบบสอบถามออนไลน์และแบบสัมภาษณ์กึ่งโครงสร้าง ข้อมูลเชิงปริมาณได้รับการวิเคราะห์ด้วยสถิติเชิงพรรณนาและสถิติเชิงอนุมานเพื่อให้ได้ภาพรวมที่รอบด้านและแม่นยำ

3. ผลการวิจัยและอภิปรายผล
ผลการวิเคราะห์แสดงให้เห็นว่าคะแนนเฉลี่ยหลังการใช้เครื่องมือเพิ่มขึ้นจาก 60.00 เป็น 90.00 อย่างสม่ำเสมอในทุกกลุ่มทดลอง (p < .001) โดยสรุปแล้ว การบูรณาการปัญญาประดิษฐ์ช่วยผลักดันขีดความสามารถของผู้เรียนได้อย่างรอบด้าน สอดคล้องกับงานวิจัยของ Anderson (2023) ที่ยืนยันว่าเทคโนโลยีอัจฉริยะช่วยยกระดับการศึกษาได้ในทุกบริบท

บรรณานุกรม
Anderson, M. K. (2023). Generative AI paradigms in higher education ecosystems: A global synthesis. Journal of Future Pedagogical Transformations, 48(7), 112-135. https://doi.org/10.9999/jfpt.2023.88421
Somchai, T., & Patel, R. (2024). Algorithmic learning pathways and cognitive augmentation in ASEAN universities. International Review of Digital Pedagogy, 19(4), 1-24.`,
  },
  {
    id: 'sample-human-en',
    categoryLabel: 'ตัวอย่างงานวิจัยภาคสนามโดยมนุษย์ (English)',
    title: 'Evaluating Urban Microclimate Cooling Effects of Vertical Green Facades in High-Density Tropical Districts',
    subtitle: 'มีรายละเอียดอุปกรณ์จริง รหัสเซ็นเซอร์ ค่าความคลาดเคลื่อน ข้อจำกัดหน้างานที่ชัดเจน และอ้างอิงเอกสารจริงที่ตรวจสอบได้',
    field: 'science_engineering',
    language: 'en',
    wordEstimate: '~430 words',
    content: `Title: Evaluating Urban Microclimate Cooling Effects of Vertical Green Facades in High-Density Tropical Districts

Abstract
This study investigates the microclimate cooling performance of modular vertical green facades (VGFs) installed on three mid-rise commercial buildings in Pathum Wan district, Bangkok, during the hot-dry season (March–April 2025). Ambient air temperature, surface temperature, and relative humidity were logged at 15-minute intervals across vegetated facades and adjacent bare concrete control walls. Bare concrete surfaces reached a mean of 46.2°C during peak solar irradiance (13:00–15:00), whereas vegetated facade surfaces behind the Epipremnum aureum canopy averaged 37.8°C (mean reduction 8.4°C, SD = 1.6°C, t = 18.4, p < 0.001). Ambient air temperature at 0.5 m from the foliage layer showed a localized cooling effect of 1.2°C (p = 0.012), though differences at 2.5 m were statistically non-significant (0.2°C, p = 0.34).

Methodology and Field Limitations
Three south-facing facades were instrumented with calibrated HOBO UX100-011A temperature/humidity data loggers (factory accuracy ±0.21°C) and Type-T surface thermocouples shielded from direct beam radiation using ventilated PVC caps. Each vegetated test zone (4 m × 6 m) was paired with an unshaded bare concrete control zone on the same wall. Eleven hours of logging on Day 19 were excluded due to battery depletion in Logger #B2 following a power brownout at the building maintenance room. Solar irradiance was not measured directly at the wall plane; instead, hourly global horizontal irradiance records from the Thai Meteorological Department station 6.5 km away were used as a covariate, which introduces uncertainty during afternoon convective cloud cover.

References
[1] T. R. Oke, "The energetic basis of the urban heat island," Quarterly Journal of the Royal Meteorological Society, vol. 108, no. 455, pp. 1–24, 1982.
[2] N. H. Wong, A. Y. K. Tan, Y. Chen, K. Sekar, P. Y. Tan, D. Chan, K. Chiang, and N. C. Wong, "Thermal evaluation of vertical greenery systems for building walls," Building and Environment, vol. 45, no. 3, pp. 663–672, 2010.
[3] M. Santamouris, "Cooling the cities – A review of reflective and green roof mitigation technologies to fight heat island and improve comfort in urban environments," Solar Energy, vol. 103, pp. 682–703, 2014.`,
  },
  {
    id: 'sample-mixed-th',
    categoryLabel: 'ตัวอย่างงานผสม (ข้อมูลจริง + บทนำ/สรุปเรียบเรียงด้วย AI)',
    title: 'ปัจจัยที่ส่งผลต่อพฤติกรรมการออมของพนักงานบริษัทเอกชนในเขตกรุงเทพมหานคร',
    subtitle: 'ส่วนวิธีวิจัยและสถิติมีตัวเลขจริงเฉพาะเจาะจง แต่บทนำและบทสรุปใช้โครงสร้างภาษาและสำนวนแบบ AI',
    field: 'business_management',
    language: 'th',
    wordEstimate: '~410 คำ',
    content: `ชื่อเรื่อง: ปัจจัยที่ส่งผลต่อพฤติกรรมการออมของพนักงานบริษัทเอกชนในเขตกรุงเทพมหานคร

1. บทนำ
ในภูมิทัศน์ทางเศรษฐกิจที่เปลี่ยนแปลงอย่างรวดเร็ว ความมั่นคงทางการเงินส่วนบุคคลมีบทบาทสำคัญอย่างยิ่งยวดต่อคุณภาพชีวิตของคนวัยทำงาน การวางแผนการออมอย่างเป็นระบบไม่เพียงแต่ช่วยสร้างเกราะป้องกันความเสี่ยงในระยะยาวเท่านั้น แต่ยังเป็นการเปิดประตูสู่โอกาสในการลงทุนที่ยั่งยืนอีกด้วย นอกจากนี้ ยังเป็นที่น่าสังเกตว่า ความรอบรู้ทางการเงินเป็นปัจจัยสำคัญในการผลักดันขีดความสามารถในการบริหารจัดการรายได้ของครัวเรือนยุคใหม่

2. วิธีดำเนินการวิจัยและผลการวิเคราะห์
ผู้วิจัยเก็บข้อมูลจากพนักงานบริษัทเอกชนย่านสีลมและสาทร จำนวน 384 คน (คำนวณขนาดตัวอย่างจากสูตร Cochran ที่ระดับความเชื่อมั่น 95% ความคลาดเคลื่อน ±5%) โดยพบว่ามีแบบสอบถามที่ตอบไม่ครบถ้วนจำนวน 17 ชุด จึงคงเหลือชุดข้อมูลที่สมบูรณ์จำนวน 367 ชุด (อัตราการตอบกลับสมบูรณ์ร้อยละ 95.57) เครื่องมือมีค่าความเชื่อมั่น Cronbach's alpha ด้านความรู้ทางการเงินเท่ากับ 0.81 และด้านวินัยการใช้จ่ายเท่ากับ 0.78 ผลการวิเคราะห์การถดถอยพหุคูณ (Multiple Regression) พบว่า วินัยการใช้จ่าย (Beta = 0.412, t = 8.19, p < .001) และสัดส่วนภาระหนี้สินต่อรายได้ (Beta = -0.284, t = -5.42, p < .001) สามารถร่วมกันพยากรณ์พฤติกรรมการออมได้ร้อยละ 36.4 (Adjusted R² = 0.364, F = 69.81, p < .001)

3. สรุปและข้อเสนอแนะ
กล่าวโดยสรุปคือ การเสริมสร้างความรอบรู้ทางการเงินควบคู่กับวินัยการออมถือเป็นหัวใจสำคัญของการพัฒนาคุณภาพชีวิตอย่างยั่งยืน การบูรณาการโปรแกรมฝึกอบรมทางการเงินในองค์กรอย่างมีประสิทธิภาพจะช่วยก้าวข้ามขีดจำกัดเดิมและปูทางไปสู่ความมั่นคงทางการเงินของแรงงานไทยในอนาคต

บรรณานุกรม
Lusardi, A., & Mitchell, O. S. (2014). The economic importance of financial literacy: Theory and evidence. Journal of Economic Literature, 52(1), 5-44.`,
  },
];
