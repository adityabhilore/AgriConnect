import { ChevronRight, Delete, X } from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import { Keyboard, Modal, Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useLang } from '../../lib/lang'
import { colors, fonts, MAX_WIDTH } from '../../lib/theme'
import { Tap } from '../motion'
import { Button, Row, T } from '../ui'

/*
 * Pages over the whole screen for everything that is typed. What is typed, and what comes of it, is at the top,
 * so the keyboard of the phone can never lie over it. Numbers have keys of their own and need no keyboard.
 */

/** How much of the screen the keyboard takes */
function useKeyboard() {
  const [height, setHeight] = useState(0)
  useEffect(() => {
    const on = [Keyboard.addListener('keyboardDidShow', (e) => setHeight(e.endCoordinates.height)), Keyboard.addListener('keyboardDidHide', () => setHeight(0))]
    return () => on.forEach((l) => l.remove())
  }, [])
  return height
}

export const Full = ({ onClose, children }) => (
  <Modal animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
    {children}
  </Modal>
)

/** The inside of a full page. `action` is [text, onPress, off], next to the title and so always in view. `still` has no scrolling of its own. */
export function FullPage({ title, detail, onClose, action, top, foot, still, children }) {
  const { w } = useLang()
  const insets = useSafeAreaInsets()
  const keyboard = useKeyboard()
  const [text, press, off] = action ?? []
  const width = { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' }
  return (
    <View accessibilityViewIsModal style={{ flex: 1, backgroundColor: colors.white }}>
      <View style={{ backgroundColor: colors.vine, paddingTop: insets.top + 6, paddingBottom: 10 }}>
        <Row style={[width, { gap: 6, paddingLeft: 6, paddingRight: 14 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={w.close} onPress={onClose} style={{ width: 50, height: 52, alignItems: 'center', justifyContent: 'center' }}>
            <X size={27} color={colors.white} strokeWidth={2.4} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <T size={21} weight="bold" color={colors.white} numberOfLines={2} accessibilityRole="header" style={{ lineHeight: 27 }}>
              {title}
            </T>
            {detail && (
              <T size={16} color={colors.white} numberOfLines={1} style={{ lineHeight: 21 }}>
                {detail}
              </T>
            )}
          </View>
          {action && (
            <Tap disabled={off} accessibilityState={{ disabled: off }} onPress={press} style={{ minHeight: 50, justifyContent: 'center', borderRadius: 16, borderTopRightRadius: 5, paddingHorizontal: 18, backgroundColor: off ? 'rgba(255, 255, 255, 0.16)' : colors.lime }}>
              <T size={19} weight="bold" color={off ? colors.white : colors.ink}>
                {text}
              </T>
            </Tap>
          )}
        </Row>
      </View>
      {top && <View style={[width, { paddingHorizontal: 16, paddingTop: 14, gap: 10 }]}>{top}</View>}
      {still ? (
        <View style={[width, { flex: 1, padding: 16, paddingBottom: Math.max(keyboard, insets.bottom) + 16 }]}>{children}</View>
      ) : (
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" style={{ flex: 1 }} contentContainerStyle={[width, { padding: 16, gap: 16, paddingBottom: (foot ? 0 : Math.max(keyboard, insets.bottom)) + 20 }]}>
          {children}
        </ScrollView>
      )}
      {foot && <View style={[width, { paddingHorizontal: 16, paddingTop: 10, paddingBottom: insets.bottom + 14, gap: 10 }]}>{foot}</View>}
    </View>
  )
}

/** Looks like a field and opens a page. `text` is what was written, `empty` what to do when there is nothing yet. */
export const Field = ({ label, text, empty, open, onPress, lines = 4, strong, style }) => (
  <Tap accessibilityLabel={`${label}: ${text || empty}`} accessibilityState={{ expanded: Boolean(open) }} onPress={onPress} style={[{ minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, borderTopRightRadius: 5, borderWidth: 1.5, borderColor: text ? colors.edge : colors.line, backgroundColor: text ? colors.white : colors.page, paddingLeft: 16, paddingRight: 10, paddingVertical: 10 }, style]}>
    <T size={strong && text ? 21 : 19} weight={strong && text ? 'bold' : 'normal'} color={text ? colors.ink : colors.soft} numberOfLines={lines} style={{ flex: 1, lineHeight: 27 }}>
      {text || empty}
    </T>
    <ChevronRight size={22} color={colors.edge} strokeWidth={2.4} />
  </Tap>
)

/** Words to write, on a page of their own */
export function NoteField({ label, optional, title = label, empty = 'Tap to write', value, onChange, maxLength, line, choices }) {
  const [open, setOpen] = useState(false)
  return (
    <View style={{ gap: 8 }}>
      <T weight="medium">
        {label}
        {optional && <T color={colors.soft}> (optional)</T>}
      </T>
      <Field label={label} text={value.trim()} empty={empty} open={open} onPress={() => setOpen(true)} />
      {open && (
        <Full onClose={() => setOpen(false)}>
          <NotePage title={title} value={value} onChange={onChange} maxLength={maxLength} line={line} choices={choices} onClose={() => setOpen(false)} />
        </Full>
      )}
    </View>
  )
}

export function NotePage({ title, detail, value, onChange, maxLength, line, choices = [], onClose }) {
  const input = useRef(null)
  const [focused, setFocused] = useState(false)
  // The keyboard of some phones stays away when it is asked before the page has come up
  useEffect(() => {
    const timer = setTimeout(() => input.current?.focus(), 320)
    return () => clearTimeout(timer)
  }, [])
  return (
    <FullPage still title={title} detail={detail} onClose={onClose} action={['Done', onClose]}>
      <TextInput
        ref={input}
        accessibilityLabel={title}
        multiline={!line}
        maxLength={maxLength}
        value={value}
        onChangeText={onChange}
        onSubmitEditing={line ? onClose : undefined}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder="Write here"
        placeholderTextColor={colors.soft}
        style={[{ borderRadius: 18, borderTopRightRadius: 5, borderWidth: 2, borderColor: focused ? colors.vine : colors.edge, paddingHorizontal: 16, paddingVertical: 14, fontFamily: fonts.normal, fontSize: 22, lineHeight: line ? undefined : 31, color: colors.ink, textAlignVertical: 'top', outlineStyle: 'none' }, line ? { minHeight: 60 } : { flex: 1, maxHeight: 340 }]}
      />
      {choices.length > 0 && (
        <ScrollView keyboardShouldPersistTaps="handled" style={{ marginTop: 10 }}>
          {choices.map((choice) => (
            <Tap
              key={choice}
              onPress={() => {
                onChange(choice)
                onClose()
              }}
              style={{ minHeight: 54, justifyContent: 'center', borderBottomWidth: 1, borderColor: colors.line, paddingHorizontal: 6 }}
            >
              <T size={20} weight={choice === value ? 'bold' : 'medium'} color={choice === value ? colors.leaf : colors.ink}>
                {choice}
              </T>
            </Tap>
          ))}
        </ScrollView>
      )}
    </FullPage>
  )
}

const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back']
const LONGEST = 9

/** A number with large keys of its own. `unit` stands next to it, `children` go between the number and the keys, `next` is [text, onPress, off]. */
export function NumberPage({ title, detail, about, value, onChange, unit, whole, next, onClose, children }) {
  const [fresh, setFresh] = useState(true) // the first key writes over what was there
  const small = useWindowDimensions().height < 700
  const press = (key) => {
    const old = fresh && key !== 'back' ? '' : value
    setFresh(false)
    if (key === 'back') return onChange(old.slice(0, -1))
    if (key === '.' && (whole || old.includes('.'))) return
    const text = key === '.' && !old ? '0.' : old === '0' && key !== '.' ? key : old + key
    if (text.length <= LONGEST) onChange(text)
  }
  return (
    <FullPage
      title={title}
      detail={detail}
      onClose={onClose}
      foot={
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>
            {keys.map((key) => {
              const off = key === '.' && whole
              return (
                <View key={key} style={{ width: '33.33%', padding: 4 }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={key === 'back' ? 'Delete the last digit' : key === '.' ? 'Point' : key}
                    disabled={off}
                    onPress={() => press(key)}
                    onLongPress={key === 'back' ? () => onChange('') : undefined}
                    style={({ pressed }) => ({ height: small ? 45 : 54, borderRadius: 16, borderTopRightRadius: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.lime : colors.mint, opacity: off ? 0 : 1 })}
                  >
                    {key === 'back' ? <Delete size={27} color={colors.vine} strokeWidth={2.2} /> : <T size={27} weight="bold" color={colors.vine} style={{ lineHeight: 35 }}>{key}</T>}
                  </Pressable>
                </View>
              )
            })}
          </View>
          <Button disabled={next[2]} quiet={next[2]} onPress={next[1]}>
            {next[0]}
          </Button>
        </>
      }
    >
      <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${value || 'No number'} ${unit ?? ''}`} style={{ borderBottomWidth: 3, borderColor: colors.vine, paddingBottom: 4 }}>
        <Row style={{ gap: 10, alignItems: 'baseline' }}>
          <T size={46} weight="big" color={value ? colors.ink : colors.edge} style={{ lineHeight: 58, backgroundColor: value && fresh ? colors.mint : undefined }}>
            {value || '0'}
          </T>
          {unit && (
            <T size={25} weight="bold" color={colors.leaf} style={{ lineHeight: 34 }}>
              {unit}
            </T>
          )}
        </Row>
        {about && (
          <T size={18} color={colors.soft} style={{ lineHeight: 25 }}>
            {about}
          </T>
        )}
      </View>
      {children}
    </FullPage>
  )
}
