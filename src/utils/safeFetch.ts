export async function safeFetchJson<T>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(input, init);
  const rawText = await res.text();
  const contentType = res.headers.get('content-type') || '';

  if (!contentType.includes('application/json')) {
    if (res.status === 413) {
      throw new Error('ไฟล์หรือข้อความมีขนาดใหญ่เกินไป (แนะนำไม่เกิน 10 MB)');
    }
    if (res.status === 502 || res.status === 504 || rawText.startsWith('The page')) {
      throw new Error(
        'การเชื่อมต่อกับเซิร์ฟเวอร์หมดเวลาก่อนประมวลผลเสร็จ กรุณาลองใหม่อีกครั้งหรือลดขนาดเอกสาร'
      );
    }
    throw new Error(
      `เซิร์ฟเวอร์ตอบกลับผิดรูปแบบ (HTTP ${res.status}): ${rawText.slice(0, 120)}`
    );
  }

  let data: unknown;
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new Error('ไม่สามารถอ่านข้อมูลผลลัพธ์จากเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
  }

  if (!res.ok) {
    const errMsg =
      typeof data === 'object' &&
      data !== null &&
      'error' in data &&
      typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `เกิดข้อผิดพลาด (HTTP ${res.status})`;
    throw new Error(errMsg);
  }

  return data as T;
}

export async function fetchNdjsonStream<T>(
  input: RequestInfo | URL,
  init: RequestInit,
  onProgress?: (stage: string) => void
): Promise<T> {
  const res = await fetch(input, init);
  const contentType = res.headers.get('content-type') || '';

  // Handle standard JSON error responses (e.g., 400 validation errors before stream starts)
  if (contentType.includes('application/json')) {
    const raw = await res.text();
    let parsed: { error?: string } = {};
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error('เกิดข้อผิดพลาดในการอ่านคำตอบจากเซิร์ฟเวอร์');
    }
    if (!res.ok) {
      throw new Error(parsed.error || `เกิดข้อผิดพลาด (HTTP ${res.status})`);
    }
    return parsed as unknown as T;
  }

  if (!res.ok || !res.body) {
    const fallbackText = await res.text().catch(() => '');
    if (res.status === 413) {
      throw new Error('ไฟล์หรือข้อความมีขนาดใหญ่เกินไป (แนะนำไม่เกิน 10 MB)');
    }
    if (res.status === 502 || res.status === 504 || fallbackText.startsWith('The page')) {
      throw new Error(
        'การเชื่อมต่อหมดเวลาระหว่างประมวลผล กรุณาลองใหม่อีกครั้งหรือแบ่งตรวจทีละส่วน'
      );
    }
    throw new Error(
      `เซิร์ฟเวอร์ไม่พร้อมให้บริการ (HTTP ${res.status})${fallbackText ? `: ${fallbackText.slice(0, 100)}` : ''}`
    );
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalResult: T | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      let event: { type?: string; stage?: string; error?: string; report?: T };
      try {
        event = JSON.parse(trimmed);
      } catch {
        continue;
      }
      if (event.type === 'progress' && event.stage && onProgress) {
        onProgress(event.stage);
      } else if (event.type === 'error') {
        throw new Error(event.error || 'เกิดข้อผิดพลาดระหว่างการวิเคราะห์');
      } else if (event.type === 'result' && event.report) {
        finalResult = event.report;
      }
    }
  }

  if (buffer.trim()) {
    try {
      const event = JSON.parse(buffer.trim()) as {
        type?: string;
        error?: string;
        report?: T;
      };
      if (event.type === 'error') {
        throw new Error(event.error || 'เกิดข้อผิดพลาดระหว่างการวิเคราะห์');
      }
      if (event.type === 'result' && event.report) {
        finalResult = event.report;
      }
    } catch (e) {
      if (e instanceof Error && e.message && !e.message.includes('JSON')) {
        throw e;
      }
    }
  }

  if (!finalResult) {
    throw new Error('ไม่ได้รับผลลัพธ์ฉบับสมบูรณ์จากเซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง');
  }

  return finalResult;
}
