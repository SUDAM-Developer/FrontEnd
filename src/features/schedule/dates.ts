export function todayInSeoul() {
  const parts = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Seoul',
  }).formatToParts(new Date());
  const value = (kind: string) => parts.find((part) => part.type === kind)!.value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}
export function monthDays(month: string) {
  const [year, number] = month.split('-').map(Number);
  const offset = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, index) => {
    const day = index - offset + 1;
    return day > 0 && day <= count ? `${month}-${String(day).padStart(2, '0')}` : null;
  });
}
export function moveMonth(month: string, delta: number) {
  const [year, number] = month.split('-').map(Number);
  const next = new Date(Date.UTC(year, number - 1 + delta, 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}`;
}
export function dateLabel(date: string, short = false) {
  const [year, month, day] = date.split('-').map(Number);
  const weekday = ['일', '월', '화', '수', '목', '금', '토'][
    new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  ];
  return short ? `${month}/${day} ${weekday}` : `${month}월 ${day}일 (${weekday})`;
}
export const studentColors = ['#00D5BE', '#6956FF', '#00B6D8', '#FF9A60', '#E475C7', '#638AD9'];
