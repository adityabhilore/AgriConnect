import { ChevronDown, Clock, Minus, Plus, X } from 'lucide-react-native'
import { useState } from 'react'
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { addDays, day, hoursText, today, weekday } from '../../lib/format'
import { useLang } from '../../lib/lang'
import { colors, fonts, MAX_WIDTH } from '../../lib/theme'
import { dayNumber, typed } from '../../lib/visitForm'
import Month from '../Calendar'
import { Tap } from '../motion'
import { Heading, Input, Row, T } from '../ui'

const LONGEST = 1000 // days from pruning or planting

/** Keeps "5 Jan" or "day 45" together on one line */
export const firm = (text) => text.replace(/ /g, '\u00a0')
/** "Mon, 5 Jan" */
export const dayText = (date, w) => `${w.weekdays[weekday(date)]}, ${firm(day(date))}`

export const Label = ({ children, optional }) => (
  <T weight="medium">
    {children}
    {optional && <T color={colors.soft}> (optional)</T>}
  </T>
)

/** Words to choose one from. `options` are [value, text]. `fills` gives a chosen value its own colour. */
export function Chips({ label, optional, options, value, onChange, small, fills = {} }) {
  return (
    <View style={{ gap: 8 }}>
      {label && <Label optional={optional}>{label}</Label>}
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map(([key, text]) => {
          const chosen = key === value
          return (
            <Pressable
              key={String(key)}
              accessibilityRole="radio"
              accessibilityState={{ checked: chosen }}
              aria-checked={chosen}
              onPress={() => onChange(key)}
              style={{ maxWidth: '100%', minHeight: small ? 44 : 50, justifyContent: 'center', borderRadius: 15, borderTopRightRadius: 4, paddingHorizontal: small ? 13 : 16, paddingVertical: 6, backgroundColor: chosen ? (fills[key] ?? colors.vine) : colors.mint }}
            >
              <T size={small ? 17 : 18} weight="bold" color={chosen ? colors.white : colors.vine} style={{ lineHeight: 25 }}>
                {text}
              </T>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const pill = { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 16, borderTopRightRadius: 4, paddingHorizontal: 14, backgroundColor: colors.mint }

/** A chosen value as a button. A tap shows all choices under it. */
export function Pick({ label, options, value, none, onChange }) {
  const [open, setOpen] = useState(false)
  const text = options.find(([key]) => key === value)?.[1] ?? none
  return (
    <View style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between', gap: 10 }}>
        <Label>{label}</Label>
        <Tap accessibilityLabel={`${label}: ${text}`} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={[pill, { flexShrink: 1 }]}>
          <T weight="bold" color={colors.vine} style={{ flexShrink: 1 }}>
            {text}
          </T>
          <ChevronDown size={20} color={colors.vine} strokeWidth={2.6} style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }} />
        </Tap>
      </Row>
      {open && (
        <Chips
          small
          options={options}
          value={value}
          onChange={(key) => {
            onChange(key)
            setOpen(false)
          }}
        />
      )}
    </View>
  )
}

/** A number inside a line, without a label above it */
export function NumberField({ label, style, ...props }) {
  const [focused, setFocused] = useState(false)
  return (
    <TextInput
      accessibilityLabel={label}
      keyboardType="decimal-pad"
      maxLength={12}
      selectTextOnFocus
      placeholderTextColor={colors.soft}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[{ minHeight: 54, borderRadius: 14, borderWidth: focused ? 2.5 : 1.5, borderColor: focused ? colors.vine : colors.edge, backgroundColor: colors.white, paddingHorizontal: 14, fontFamily: fonts.medium, fontSize: 20, color: colors.ink, outlineStyle: 'none' }, style]}
      {...props}
    />
  )
}

const Step = ({ icon: Icon, label, off, onPress }) => (
  <Tap accessibilityLabel={label} disabled={off} accessibilityState={{ disabled: off }} onPress={onPress} style={{ width: 54, minHeight: 62, borderRadius: 16, borderTopRightRadius: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mint, opacity: off ? 0.4 : 1 }}>
    <Icon size={25} color={colors.vine} strokeWidth={2.8} />
  </Tap>
)

/** The day of the plot as a number to type. It is another way to write a date. */
export function DayInput({ value, onDay, label = 'Day of the plot', hint }) {
  const [text, setText] = useState(null) // what is being typed, null when nobody types
  return (
    <Input
      label={label}
      hint={hint}
      keyboardType="number-pad"
      maxLength={4}
      value={text ?? (value === null ? '' : String(value))}
      onChangeText={(next) => {
        setText(next)
        const n = typed(next)
        if (Number.isInteger(n) && n <= LONGEST) onDay(n)
      }}
      onBlur={() => setText(null)}
    />
  )
}

/**
 * A date with a day back, a day on, and a calendar behind it. With `start` it is also told as the day of the plot,
 * which is what grape growers count in. An empty value is allowed when `none` says what that means.
 */
export function DateField({ label, value, onChange, start, min, max, none }) {
  const { w } = useLang()
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState(null)
  const count = dayNumber(start, value)
  const set = (date) => onChange(min && date < min ? min : max && date > max ? max : date)
  const shown = value || max || today()
  return (
    <View style={{ gap: 8 }}>
      <Label>{label}</Label>
      <Row style={{ gap: 8 }}>
        <Step icon={Minus} label={`${label}: one day earlier`} off={!value || value <= min} onPress={() => set(addDays(value, -1))} />
        <Tap
          accessibilityLabel={`${label}: ${value ? dayText(value, w) : none}`}
          accessibilityState={{ expanded: open }}
          onPress={() => {
            setMonth(null)
            setOpen(!open)
          }}
          style={{ flex: 1, minHeight: 62, borderRadius: 16, borderTopRightRadius: 4, borderWidth: 1.5, borderColor: open ? colors.vine : colors.edge, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', paddingVertical: 5 }}
        >
          <T size={20} weight="bold" color={value ? colors.ink : colors.soft} style={{ lineHeight: 26 }}>
            {value ? dayText(value, w) : none}
          </T>
          {(count !== null || value === today()) && (
            <T size={16} color={colors.leaf} weight="medium" style={{ lineHeight: 21 }}>
              {[value === today() && w.visitIn(0), count !== null && w.plotDay(count)].filter(Boolean).join(', ')}
            </T>
          )}
        </Tap>
        <Step icon={Plus} label={`${label}: one day later`} off={!value || value >= max} onPress={() => set(addDays(value, 1))} />
      </Row>
      {open && (
        <View style={{ gap: 14, borderRadius: 18, backgroundColor: colors.page, padding: 14 }}>
          {start ? <DayInput value={count} onDay={(n) => set(addDays(start, n))} /> : null}
          <Month
            min={min}
            max={max}
            start={start || undefined}
            chosen={value}
            month={month ?? shown.slice(0, 7)}
            onMonth={setMonth}
            onChoose={(date) => {
              onChange(date)
              setOpen(false)
            }}
          />
        </View>
      )}
    </View>
  )
}

const [FIRST, LAST, LONG] = [6, 20, 5]
const hoursFrom = (first, last) => Array.from({ length: last - first + 1 }, (_, i) => first + i)
const two = (n) => String(n).padStart(2, '0')

function Clockwork({ label, hours, value, onChange }) {
  const { w } = useLang()
  const [hour, minute] = value ? value.split(':').map(Number) : [null, 0]
  return (
    <View style={{ gap: 10 }}>
      <Chips small label={label} options={hours.map((h) => [h, w.clock(h).replace(' noon', ' pm')])} value={hour} onChange={(h) => onChange(h === hour ? '' : `${two(h)}:${two(minute)}`)} />
      {hour !== null && <Chips small options={[0, 15, 30, 45].map((m) => [m, `${((hour + 11) % 12) + 1}:${two(m)}`])} value={minute} onChange={(m) => onChange(`${two(hour)}:${two(m)}`)} />}
    </View>
  )
}

/** From when to when the consultant comes. Both can stay empty. */
export function TimeFields({ from, to, onChange, name }) {
  const [open, setOpen] = useState(false)
  const text = hoursText(from, to) || 'Any time of the day'
  return (
    <View style={{ gap: 8 }}>
      <Label optional={!name}>{name ?? 'Time'}</Label>
      <Row style={{ gap: 8 }}>
        <Tap accessibilityLabel={`${name ? `${name}, time` : 'Time'}: ${text}`} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={[pill, { flex: 1, justifyContent: 'flex-start' }]}>
          <Clock size={21} color={colors.vine} strokeWidth={2.3} />
          <T weight="bold" color={colors.vine} style={{ flex: 1 }}>
            {text}
          </T>
        </Tap>
        {from !== '' && <Step icon={X} label={`${name ?? 'Time'}: no time`} onPress={() => onChange({ from: '', to: '' })} />}
      </Row>
      {open && (
        <View style={{ gap: 16, borderRadius: 18, backgroundColor: colors.page, padding: 14 }}>
          <Clockwork label="From" hours={hoursFrom(FIRST, LAST)} value={from} onChange={(time) => onChange({ from: time, to: time ? to : '' })} />
          {from !== '' && <Clockwork label="To, if you like" hours={hoursFrom(Number(from.slice(0, 2)), Number(from.slice(0, 2)) + LONG)} value={to} onChange={(time) => onChange({ from, to: time })} />}
        </View>
      )}
    </View>
  )
}

/** A sheet that comes up from below over the page. `foot` stays in view. */
export function Sheet({ title, onClose, foot, children }) {
  const { w } = useLang()
  const insets = useSafeAreaInsets()
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel={w.close} onPress={onClose} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(8, 30, 18, 0.55)' }} />
        <View accessibilityViewIsModal style={{ maxHeight: '90%', width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colors.white, overflow: 'hidden' }}>
          <Row style={{ paddingLeft: 20, paddingRight: 10, paddingTop: 10 }}>
            <Heading style={{ flex: 1 }}>{title}</Heading>
            <Pressable accessibilityRole="button" accessibilityLabel={w.close} onPress={onClose} style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
              <X size={26} color={colors.soft} strokeWidth={2.4} />
            </Pressable>
          </Row>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, paddingTop: 8, gap: 16 }}>
            {children}
          </ScrollView>
          <View style={{ padding: 18, paddingTop: 12, paddingBottom: insets.bottom + 14, gap: 10, borderTopWidth: 1, borderColor: colors.line }}>{foot}</View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}
