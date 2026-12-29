import { useState } from 'react'
import { Button, Input, Select } from './ui'

const NEW = '__new__'

/** A list to choose from that also takes a new value: varieties, product categories. */
export default function ChooseOrType({ options, value, onChange, empty, newLabel, ...props }) {
  const list = Array.isArray(options) ? options : Object.entries(options)
  const [typing, setTyping] = useState(() => list.length === 0 || Boolean(value && !list.some(([v]) => v === value)))
  if (!typing) {
    return (
      <Select
        empty={empty}
        options={[...list, [NEW, newLabel]]}
        value={value}
        onChange={(e) => {
          const chosen = e.target.value
          setTyping(chosen === NEW)
          onChange(chosen === NEW ? '' : chosen)
        }}
        {...props}
      />
    )
  }
  return (
    <div>
      <Input value={value} onChange={(e) => onChange(e.target.value)} autoFocus={list.length > 0} {...props} />
      {list.length > 0 && (
        <Button
          look="text"
          onClick={() => {
            setTyping(false)
            onChange('')
          }}
        >
          Choose from the list
        </Button>
      )}
    </div>
  )
}
