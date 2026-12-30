import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

/**
 * Form values, the errors for each field, and saving.
 * `save` receives the values; server errors land on the matching fields.
 */
export function useForm(initial, save) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState(initial)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  const set = (name, value) => setValues((old) => ({ ...old, [name]: value }))

  return {
    values,
    set,
    setValues,
    saving,
    error: error?.message,
    fieldError: (name) => error?.fields?.[name],
    /** Props for an input, select or textarea */
    bind: (name) => ({
      value: values[name] ?? '',
      onChange: (event) => set(name, event.target.value),
      error: error?.fields?.[name],
    }),
    submit: async (event) => {
      event?.preventDefault()
      event?.stopPropagation() // a dialog's form may sit inside another form
      if (saving) return
      setSaving(true)
      setError(null)
      try {
        await save(values)
      } catch (e) {
        setError(e)
        // The answer got lost, or it was there already: the page behind shows what is really saved
        if (e.status === 0 || e.status === 409) queryClient.invalidateQueries()
      } finally {
        setSaving(false)
      }
    },
  }
}
