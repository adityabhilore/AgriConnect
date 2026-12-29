import { Input } from './ui'

/** The time of a visit, optional; an end needs a start. `value` is { from, to } as "11:00". `name` tells several of them apart when read aloud. */
export default function TimeFields({ value, onChange, name = '' }) {
  const bind = (key) => ({ type: 'time', value: value[key], onChange: (e) => onChange({ ...value, [key]: e.target.value }) })
  const label = (text) => (
    <span className="text-soft font-normal">
      <span className="sr-only">Time </span>
      {text}
      <span className="sr-only"> {name}</span>
    </span>
  )
  return (
    <div role="group" aria-label="Time of the visit">
      <p className="font-medium">
        Time <span className="text-soft font-normal">(optional)</span>
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Input label={label('From')} required={Boolean(value.to)} {...bind('from')} />
        <Input label={label('To')} required={false} {...bind('to')} />
      </div>
    </div>
  )
}
