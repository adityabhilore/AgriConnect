import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { addDays, agoText, cleanMobile, day, daysBetween, dueText, money, timeText, today, visitTime } from './format'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-28T20:00:00Z')) // already 29 December in India
})
afterEach(() => vi.useRealTimers())

it('uses the date in India', () => {
  expect(today()).toBe('2026-12-29')
})

it('counts days across months and years', () => {
  expect(addDays('2026-12-25', 10)).toBe('2027-01-04')
  expect(daysBetween('2026-12-25', '2027-01-04')).toBe(10)
})

it('describes dates in words', () => {
  expect(dueText('2026-12-29')).toBe('today')
  expect(dueText('2026-12-30')).toBe('tomorrow')
  expect(dueText('2026-12-28')).toBe('1 day late')
  expect(dueText('2027-01-04')).toBe('in 6 days')
  expect(agoText('2026-12-28')).toBe('yesterday')
  expect(day('2026-12-05')).toBe('5 Dec')
  expect(day('2027-01-04')).toBe('4 Jan 2027')
})

it('writes the time of a visit the way people say it', () => {
  expect(timeText('11:00:00', '11:30:00')).toBe('11 to 11:30 am')
  expect(timeText('11:30', '12:15')).toBe('11:30 am to 12:15 pm')
  expect(timeText('09:05', null)).toBe('9:05 am')
  expect(timeText('00:00', '12:00')).toBe('12 am to 12 pm')
  expect(timeText(null, null)).toBe('')
  expect(visitTime({ nextVisitFrom: '11:00:00', nextVisitTo: null })).toEqual({ from: '11:00', to: '' })
})

it('formats rupees the Indian way', () => {
  expect(money(1234567)).toBe('₹12,34,567')
  expect(money(7000.5)).toBe('₹7,000.50')
})

it('cleans up mobile numbers', () => {
  expect(cleanMobile('+91 98765 43210')).toBe('9876543210')
  expect(cleanMobile('098765-43210')).toBe('9876543210')
  expect(cleanMobile('98765 43210')).toBe('9876543210')
})
