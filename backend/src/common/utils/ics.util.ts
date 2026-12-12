export interface CoachingIcsInput {
  orderCode: string;
  gameName: string;
  coachingLabel: string;
  startAt: Date;
  durationMinutes: number;
  discordId?: string;
  discordInviteUrl?: string;
  orderUrl: string;
}

function formatIcsDateUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    date.getUTCFullYear().toString() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    'T' +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z'
  );
}

function escapeIcsText(text: string): string {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/**
 * Tạo nội dung file lịch chuẩn RFC 5545 (.ics) kèm 2 mức báo thức (30 phút & 10 phút)
 * để Google Calendar / Apple Calendar tự động nhắc học viên và Coach.
 */
export function buildCoachingIcsContent(input: CoachingIcsInput): string {
  const start = new Date(input.startAt);
  const end = new Date(start.getTime() + Math.max(30, input.durationMinutes) * 60 * 1000);
  const now = new Date();
  const uid = `leorank-coaching-${input.orderCode}-${start.getTime()}@leorankgg.vn`;

  const summary = `[LEORANK] Coaching 1-1 ${input.gameName} - #${input.orderCode}`;
  const description = [
    `Hình thức: ${input.coachingLabel}`,
    input.discordId ? `Discord ID: ${input.discordId}` : '',
    input.discordInviteUrl ? `Phòng Voice Discord: ${input.discordInviteUrl}` : '',
    `Chi tiết đơn hàng: ${input.orderUrl}`,
    `Lưu ý: Bấm thẳng vào link Phòng Voice Discord phía trên khi đến giờ học để Bot tự động ghi nhận thời lượng.`,
  ]
    .filter(Boolean)
    .join('\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LEORANK//Coaching Scheduler//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatIcsDateUtc(now)}`,
    `DTSTART:${formatIcsDateUtc(start)}`,
    `DTEND:${formatIcsDateUtc(end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    ...(input.discordInviteUrl ? [`LOCATION:${escapeIcsText(input.discordInviteUrl)}`] : []),
    `DESCRIPTION:${escapeIcsText(description)}`,
    `URL:${input.discordInviteUrl || input.orderUrl}`,
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Buổi Coaching #${input.orderCode} bắt đầu sau 30 phút!`)}`,
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:-PT10M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Buổi Coaching #${input.orderCode} bắt đầu sau 10 phút! Hãy vào điểm danh ngay.`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.join('\r\n');
}
