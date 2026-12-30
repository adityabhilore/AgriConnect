import { X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'

const cx = (...classes) => classes.filter(Boolean).join(' ')

const buttonStyles = {
  main: 'bg-vine text-white hover:bg-vine-deep',
  quiet: 'border border-line bg-white text-ink hover:border-vine',
  bright: 'bg-lime text-vine font-semibold hover:brightness-95 focus-visible:outline-white',
  outline: 'border-2 border-white/60 text-white hover:border-white focus-visible:outline-white',
  danger: 'bg-pomegranate text-white hover:brightness-90',
  text: 'text-vine underline decoration-vine/40 underline-offset-4 hover:decoration-vine',
}

function buttonClass(look, className) {
  return cx(
    'inline-flex min-h-11 items-center justify-center gap-2 font-medium disabled:opacity-50',
    look === 'text' ? 'rounded-lg' : 'leafy-sm px-4',
    buttonStyles[look],
    className,
  )
}

export function Button({ look = 'main', className, busy, disabled, children, type = 'button', ...props }) {
  return (
    <button type={type} disabled={disabled || busy} className={buttonClass(look, className)} {...props}>
      {busy ? 'Saving…' : children}
    </button>
  )
}

export function LinkButton({ look = 'main', className, ...props }) {
  return <Link className={buttonClass(look, className)} {...props} />
}

export function IconButton({ label, className, children, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx('inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-soft hover:bg-field hover:text-ink', className)}
      {...props}
    >
      {children}
    </button>
  )
}

export const inputClass = (error) =>
  cx(
    'block min-h-11 w-full leafy-sm border bg-white px-3 py-2 placeholder:text-soft/70',
    error ? 'border-pomegranate' : 'border-[#8d9489]',
  )

function Field({ label, hint, error, optional, id, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
        {optional && <span className="text-soft font-normal"> (optional)</span>}
      </label>
      {children}
      {hint && !error && <p className="text-soft mt-1 text-[0.95rem]">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="text-pomegranate mt-1 text-[0.95rem]">
          {error}
        </p>
      )}
    </div>
  )
}

function useField({ label, hint, error, optional }) {
  const id = useId()
  return {
    field: { label, hint, error, optional, id },
    control: { id, 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${id}-error` : undefined },
  }
}

export function Input({ label, hint, error, optional, prefix, className, ...props }) {
  const { field, control } = useField({ label, hint, error, optional })
  return (
    <Field {...field}>
      <div className="relative">
        {prefix && <span className="text-soft absolute inset-y-0 left-3 flex items-center">{prefix}</span>}
        <input
          required={!optional}
          autoComplete="off"
          {...control}
          {...props}
          className={cx(inputClass(error), prefix && 'pl-8', className)}
        />
      </div>
    </Field>
  )
}

export function Textarea({ label, hint, error, optional, ...props }) {
  const { field, control } = useField({ label, hint, error, optional })
  return (
    <Field {...field}>
      <textarea rows={3} required={!optional} {...control} {...props} className={inputClass(error)} />
    </Field>
  )
}

/** `options` is a { value: label } object or a list of [value, label]. `empty` is the first, blank choice. */
export function Select({ label, hint, error, optional, options, empty, ...props }) {
  const { field, control } = useField({ label, hint, error, optional })
  const list = Array.isArray(options) ? options : Object.entries(options)
  return (
    <Field {...field}>
      <select required={!optional} {...control} {...props} className={inputClass(error)}>
        {empty !== undefined && <option value="">{empty}</option>}
        {list.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </Field>
  )
}

/** A row of choices where exactly one is on. With `slide` it stays one row on phones and moves sideways. */
export function Choices({ label, options, value, onChange, hideLabel, slide }) {
  const name = useId()
  return (
    <fieldset className="min-w-0">
      <legend className={hideLabel ? 'sr-only' : 'mb-1 font-medium'}>{label}</legend>
      <div className={cx('flex gap-2', slide ? '-mx-1 overflow-x-auto p-1 max-sm:*:shrink-0 sm:flex-wrap' : 'flex-wrap')}>
        {options.map(([key, text]) => (
          <label
            key={key}
            className={cx(
              'has-focus-visible:outline-vine flex min-h-11 cursor-pointer items-center leafy-sm border px-4 has-focus-visible:outline-3 has-focus-visible:outline-offset-2',
              value === key ? 'border-vine bg-vine font-medium text-white' : 'border-line bg-white hover:border-vine',
            )}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === key}
              onChange={() => onChange(key)}
            />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

const toneStyles = {
  leaf: 'bg-leaf-tint text-leaf',
  turmeric: 'bg-turmeric-tint text-[#6b4a00]',
  pomegranate: 'bg-pomegranate-tint text-pomegranate',
  plain: 'bg-field text-soft',
}

export function Tag({ tone = 'plain', children }) {
  return (
    <span className={cx('inline-block rounded px-2 py-0.5 text-[0.95rem] font-medium whitespace-nowrap', toneStyles[tone])}>
      {children}
    </span>
  )
}

/** A white sheet on the page. Lists inside go edge to edge. */
export function Sheet({ as: Box = 'section', className, children, ...props }) {
  return (
    <Box className={cx('border-line leafy raised border bg-white', className)} {...props}>
      {children}
    </Box>
  )
}

export function PageHeader({ title, children, back }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <title>{`${title} | AgriConnect`}</title>
      <div>
        {back && (
          <Link to={back.to} className="text-vine mb-1 inline-block underline-offset-4 hover:underline">
            Back to {back.label}
          </Link>
        )}
        <h1>{title}</h1>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  )
}

export function Empty({ title, children }) {
  return (
    <div className="px-5 py-10">
      <p className="text-lg font-semibold">{title}</p>
      {children && <div className="text-soft mt-1 max-w-prose space-y-4">{children}</div>}
    </div>
  )
}

export function ErrorNote({ children, onRetry }) {
  if (!children) return null
  return (
    <div role="alert" className="bg-pomegranate-tint text-pomegranate flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg px-4 py-3 font-medium">
      <span>{children}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="underline underline-offset-4">
          Try again
        </button>
      )}
    </div>
  )
}

/** Shows loading and error states of one or more queries, then the content. */
export function Loaded({ queries, children }) {
  const list = [queries].flat()
  const failed = list.find((q) => q.isError && q.data === undefined)
  if (failed) {
    return <ErrorNote onRetry={() => list.forEach((q) => q.isError && q.refetch())}>{failed.error.message}</ErrorNote>
  }
  if (list.some((q) => q.data === undefined)) {
    return (
      <p role="status" className="text-soft py-8">
        Loading…
      </p>
    )
  }
  return children(...list.map((q) => q.data))
}

export function Pager({ page, totalPages, onChange }) {
  if (totalPages < 2) return null
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-4">
      <Button look="quiet" disabled={page === 0} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <span>
        Page {page + 1} of {totalPages}
      </span>
      <Button look="quiet" disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </nav>
  )
}

/** Mount it to open it. */
export function Dialog({ title, onClose, wide, children }) {
  const ref = useRef(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  // In the page body, because a dialog may be opened from inside another form
  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className={cx('text-ink m-auto max-h-[92dvh] overflow-y-auto leafy bg-white p-5 sm:p-6', wide ? 'w-[min(50rem,calc(100vw-1.5rem))]' : 'w-[min(34rem,calc(100vw-1.5rem))]')}
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 id={id} className="pt-2">
          {title}
        </h2>
        <IconButton label="Close" onClick={onClose}>
          <X aria-hidden />
        </IconButton>
      </div>
      {children}
    </dialog>,
    document.body,
  )
}

/** A dialog holding one form. `form` comes from useForm. */
export function FormDialog({ title, form, onClose, action, look = 'main', wide, children }) {
  return (
    <Dialog title={title} onClose={onClose} wide={wide}>
      <form onSubmit={form.submit} className="space-y-4">
        {children}
        <ErrorNote>{form.error}</ErrorNote>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button type="submit" look={look} busy={form.saving}>
            {action}
          </Button>
          <Button look="quiet" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

const ToastContext = createContext(() => {})
/** Returns a function that shows a short confirmation. */
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }) {
  const [message, setMessage] = useState(null)
  const show = useCallback((text) => setMessage({ text }), [])
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), 3500)
    return () => clearTimeout(timer)
  }, [message])
  return (
    <ToastContext value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4 lg:top-auto lg:bottom-8">
        {message && <p className="bg-ink leafy-sm px-5 py-3 font-medium text-white">{message.text}</p>}
      </div>
    </ToastContext>
  )
}
