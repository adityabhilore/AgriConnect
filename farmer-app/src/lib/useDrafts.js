import { box } from './box'

/*
 * Visits that are being filled in: { key, who, farmerId, farmerName, visitId, form, at }. A call, a flat battery or a wrong tap
 * must not cost the consultant what was typed.
 */
const drafts = box('drafts')
const KEEP = 7 * 24 * 60 * 60_000

export const loadDrafts = drafts.load
export const useDrafts = (who) => drafts.use().filter((d) => d.who === who && Date.now() - d.at < KEEP)
export const draftOf = (key, who) => drafts.get().find((d) => d.key === key && d.who === who && Date.now() - d.at < KEEP)
const others = (key) => drafts.get().filter((d) => d.key !== key && Date.now() - d.at < KEEP)
export const keepDraft = (draft) => drafts.setSoon([draft, ...others(draft.key)])
export const dropDraft = (key) => drafts.set(others(key)).catch(() => {})
