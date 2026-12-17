import {
  dayType,
  mins,
  time,
  type Kind,
  type Pitch,
  type Schedule,
  type Rule,
  type Quote,
} from './domain'
// Chỉ dùng khi API chưa kết nối trong môi trường phát triển.
export const pitches: Pitch[] = ['Sân 5A', 'Sân 5B', 'Sân 5C', 'Sân Lớn (7/9 người)'].map(
  (name, i) => ({
    id: i + 1,
    name,
    pitchType: i === 3 ? 'PITCH_7' : 'PITCH_5',
    status: 'ACTIVE',
    isComposite: i === 3,
  }),
)
export function detail(id: number) {
  return {
    ...pitches[id - 1],
    parentPitches: id === 4 ? [] : [pitches[3]],
    childPitches: id === 4 ? pitches.slice(0, 3) : [],
  }
}
const hours = [300, 900, 1050, 1230, 1380]
export const rules: Rule[] = [
  [200, 300, 500, 350],
  [250, 350, 550, 400],
  [500, 750, 1200, 850],
  [600, 850, 1400, 950],
].flatMap((prices, i) =>
  prices.map((p, j) => ({
    id: i * 4 + j + 1,
    pitchType: i < 2 ? ('PITCH_5' as const) : ('PITCH_7' as const),
    dayType: i % 2 ? ('WEEKEND' as const) : ('WEEKDAY' as const),
    startTime: time(hours[j]) + ':00',
    endTime: time(hours[j + 1]) + ':00',
    pricePerHour: p * 1000,
  })),
)
export function schedule(day: string): Schedule[] {
  const extra = (Number(day.slice(-2)) % 3) * 30
  const taken = [
    [1, 390, 450],
    [2, 600, 690],
    [3, 840, 900],
    [1, 1050, 1140],
    [2, 1170, 1230],
    [3, 990, 1050],
    [4, 1260, 1320],
  ]
  return pitches.map((p) => ({
    pitchId: p.id,
    pitchName: p.name,
    pitchType: p.pitchType,
    status: p.status,
    busySlots: taken
      .filter(([id]) => p.id === 4 || id === 4 || p.id === id)
      .map(([id, a, b]) => ({
        startTime: time(a + extra),
        endTime: time(b + extra),
        reason: id === p.id ? 'BOOKED' : 'BLOCKED_BY_RELATED_PITCH',
        sourcePitchName: pitches[id - 1].name,
      })),
  }))
}
export function calculate(kind: Kind, day: string, start: number, end: number): Quote {
  const breakdown = rules
    .filter(
      (r) =>
        r.pitchType === kind &&
        r.dayType === dayType(day) &&
        mins(r.startTime) < end &&
        mins(r.endTime) > start,
    )
    .map((r) => {
      const a = Math.max(start, mins(r.startTime)),
        b = Math.min(end, mins(r.endTime))
      return {
        fromTime: time(a),
        toTime: time(b),
        subtotal: Math.round(((b - a) * r.pricePerHour) / 60),
      }
    })
  const totalPrice = breakdown.reduce((sum, r) => sum + r.subtotal, 0)
  return { totalPrice, depositAmount: Math.round(totalPrice * 0.3), breakdown }
}
