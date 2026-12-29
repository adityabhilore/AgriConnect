/*
 * "Given" and "Not given" as the farmer tapped them, until the server has them: { id, done, on, who, waiting }.
 * `on` is the day of the tap, `who` the farmer, and `waiting` is true once sending has failed.
 */

/** Adds a tap. Only the last one for a spray counts. */
export const withMark = (marks, mark) => [...marks.filter((m) => m.id !== mark.id), mark]

/** The sprays as the farmer left them, also when the server does not know yet */
export const marked = (sprays, marks) =>
  sprays.map((s) => {
    const mark = marks.find((m) => m.id === s.id)
    return mark ? { ...s, doneOn: mark.done ? (s.doneOn ?? mark.on) : null, waiting: Boolean(mark.waiting) } : s
  })

/** Whether it is worth sending again later. Any other answer is final, for example when a new visit has replaced the spray. */
export const tryLater = (error) => [0, 401, 429].includes(error.status) || error.status >= 500
