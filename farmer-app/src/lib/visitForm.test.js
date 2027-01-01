import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addDays, dayNumber, today } from './format'
import { copySpray, dateOfDay, editVisit, emptyVisit, findFarmers, firstProblem, isBlank, isSameVisit, likelyNow, nextSpray, saveText, startFrom, startLabel, startName, stillPlanned, tidy, titleOf, totalOf, typed, visitBody, withProducts } from './visitForm'

const kept = vi.hoisted(() => ({}))
const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn() }))
vi.mock('./files', () => ({ files: { read: async (name) => (kept[name] ? JSON.parse(kept[name]) : null), write: async (name, value) => void (kept[name] = JSON.stringify(value)) } }))
vi.mock('./api', () => ({ api }))
const { dropVisit, inOutbox, loadOutbox, saveVisit, sendVisits } = await import('./useOutbox')
const { draftOf, dropDraft, keepDraft } = await import('./useDrafts')

const grapes = { id: 7, cropName: 'Grapes', cycleStart: addDays(today(), -25) }
const farmer = { id: 3, plots: [grapes], visitIntervalDays: 15 }
const calcium = { id: 11, name: 'Calcium Nitrate', defaultUnit: 'GRAM' }
const filled = (form = emptyVisit(farmer), dose = '500') => {
  const spray = { ...nextSpray(form, false), waterLitres: '600' }
  const [product] = withProducts(spray, [calcium]).products
  return { ...form, sprays: [{ ...spray, products: [{ ...product, dose }] }] }
}

describe('visit form', () => {
  it('starts with the only plot, and asks when there are several', () => {
    expect(emptyVisit(farmer)).toMatchObject({ plotId: 7, cycleStart: grapes.cycleStart, nextVisitDate: null })
    expect(emptyVisit({ ...farmer, plots: [grapes, { id: 8 }] }).plotId).toBeUndefined()
    expect(emptyVisit({ ...farmer, plots: [] }).plotId).toBeNull()
  })
  it('reads numbers as they are typed in India', () => {
    expect(['500', ' 1.5 ', '1,5', '1,500', '1,00,000', '०.५', '१२०', '.5', '5.'].map(typed)).toEqual([500, 1.5, 1.5, 1500, 100000, 0.5, 120, 0.5, 5])
    expect(['', null, 'abc', '1.2.3', '-5', '0,5,5'].map((t) => Number.isNaN(typed(t)))).toEqual(Array(6).fill(true))
  })
  it('works out the total, but not for a strength', () => {
    const spray = { waterLitres: '600', doseLitres: 200 }
    expect(totalOf({ dose: '500', unit: 'GRAM' }, spray)).toBe(1500)
    expect(totalOf({ dose: '500', unit: 'PPM' }, spray)).toBe(500)
    expect(totalOf({ dose: '5', unit: 'KG' }, { waterLitres: '', doseLitres: 200 })).toBe(5)
    expect(totalOf({ dose: '', unit: 'KG' }, spray)).toBeNull()
    expect(totalOf({ dose: '5', unit: '' }, spray)).toBeNull()
  })
  it('starts with the day of the visit, and asks the day of another one', () => {
    const form = filled()
    expect(nextSpray(form, false)).toMatchObject({ date: '', waterLitres: '600', applicationMethod: 'SPRAY' })
    expect(nextSpray(form, true)).toMatchObject({ date: today(), waterLitres: '', applicationMethod: 'DRIP' })
    const copy = copySpray({ ...form.sprays[0], id: 5 })
    expect(copy).toMatchObject({ id: null, date: '' })
    expect(copy.key).not.toBe(form.sprays[0].key)
    expect(firstProblem({ ...form, sprays: [...form.sprays, copy] })).toEqual({ step: 1, text: 'Spray 2: choose the day to give it', spray: copy.key })
  })
  it('can be saved with a spray alone, a drip fertilizer alone, both or nothing', () => {
    const empty = emptyVisit(farmer)
    const [spray] = filled().sprays
    const drip = { ...spray, key: 'd', applicationMethod: 'DRIP' }
    const text = (...sprays) => [saveText({ ...empty, sprays }), firstProblem({ ...empty, sprays })]
    expect(text()).toEqual(['Save visit', null])
    expect(text(spray)).toEqual(['Save spray', null])
    expect(text(drip)).toEqual(['Save drip fertilizer', null])
    expect(text(spray, drip)).toEqual(['Save spray and drip', null])
    expect(text(spray, { ...spray, key: 's' })).toEqual(['Save 2 sprays', null])
    expect(saveText({ ...empty, sprays: [nextSpray(empty, true)] })).toBe('Save visit')
  })
  it('numbers each kind on its own', () => {
    const list = ['SPRAY', 'DRIP', 'PASTE', 'DRIP'].map((applicationMethod) => ({ applicationMethod }))
    expect(list.map((s) => titleOf(list, s))).toEqual(['Spray 1', 'Drip fertilizer 1', 'Spray 2', 'Drip fertilizer 2'])
  })
  it('counts days from pruning or planting', () => {
    expect(dayNumber('2026-12-01', '2027-01-01')).toBe(32) // as growers say it: the day of the cut is day 1
    expect(dayNumber(today(), today())).toBe(1)
    expect([dayNumber(today(), addDays(today(), -1)), dayNumber('', today()), dayNumber(null, today())]).toEqual([null, null, null])
    expect([dateOfDay('2026-12-01', 32), startFrom('2027-01-01', 32)]).toEqual(['2027-01-01', '2026-12-01'])
    expect([startLabel('Grapes'), startLabel('Onion')]).toEqual(['Pruning (chatani) date', 'Planting date'])
    expect([startName('Grapes'), startName('Onion')]).toEqual(['chatani', 'planting'])
  })
  it('leaves out a spray that was added by a tap too many', () => {
    const form = filled()
    const blank = nextSpray(form, false)
    const noted = { ...blank, key: 'n', date: today(), instructions: 'Stop if it rains' }
    const emptied = { ...blank, key: 'e', id: 8 }
    expect([isBlank(form.sprays[0]), isBlank(blank), isBlank(noted), isBlank(emptied)]).toEqual([false, true, false, false])
    expect(tidy({ ...form, sprays: [...form.sprays, blank] }).sprays).toEqual(form.sprays)
    expect(firstProblem(tidy({ ...form, sprays: [...form.sprays, noted] })).text).toMatch(/^Spray 2: add products/)
  })
  it('opens what an older version kept, without the next visit that nobody chose', () => {
    const old = { ...filled(), nextVisitDate: addDays(today(), 15) }
    expect(tidy({ ...old, nextChosen: false }).nextVisitDate).toBeNull()
    expect(tidy({ ...old, nextChosen: true }).nextVisitDate).toBe(old.nextVisitDate)
    expect(tidy(old)).toEqual(old)
  })
  it('says what is missing, and where', () => {
    const form = filled()
    const key = form.sprays[0].key
    const spray = (update) => ({ ...form, sprays: [{ ...form.sprays[0], ...update }] })
    expect(firstProblem(form)).toBeNull()
    expect(firstProblem({ ...form, plotId: undefined })).toMatchObject({ step: 0 })
    expect(firstProblem({ ...form, visitDate: addDays(today(), 1) })).toMatchObject({ step: 0 })
    expect(firstProblem(spray({ products: [] }))).toEqual({ step: 1, spray: key, text: 'Spray 1: add products, or remove it' })
    expect(firstProblem(spray({ products: [], applicationMethod: 'DRIP' }))).toMatchObject({ step: 1, text: 'Drip fertilizer 1: add products, or remove it' })
    expect(firstProblem(filled(undefined, '0')).text).toBe('Spray 1: write the dose of Calcium Nitrate')
    expect(firstProblem(spray({ products: [{ ...form.sprays[0].products[0], unit: '' }] })).text).toMatch(/unit/)
    expect(firstProblem(spray({ waterLitres: 'x' })).text).toMatch(/water/)
    expect(firstProblem(spray({ date: addDays(today(), -1) })).text).toMatch(/before the visit/)
  })
  it('sends what the server wants', () => {
    const body = visitBody({ ...filled(), stopped: [1, 2] }, 3, [{ id: 2 }])
    expect(body).toMatchObject({ farmerId: 3, plotId: 7, cycleStart: grapes.cycleStart, nextVisitDate: null, nextVisitFrom: null, nextVisitTo: null, stopSprayIds: [2] })
    expect(body.sprays[0]).toMatchObject({ id: null, waterLitres: 600, doseLitres: 200, products: [{ productId: 11, dose: 500, unit: 'GRAM' }] })
    expect(visitBody({ ...emptyVisit(farmer), plotId: null }, 3, []).cycleStart).toBeNull()
  })
  it('opens a saved visit and sends the same back', () => {
    const saved = { id: 9, plotId: 7, visitDate: today(), cycleStart: null, farmCondition: 'POOR', problems: 'Mites', nextVisitDate: addDays(today(), 9), nextVisitFrom: '16:00:00', nextVisitTo: null, sprays: [{ id: 4, date: today(), waterLitres: null, doseLitres: null, applicationMethod: 'DRIP', products: [{ productId: 11, productName: 'Calcium Nitrate', dose: 2.5, unit: 'KG' }] }] }
    const form = editVisit(saved, [{ id: 1, stoppedByVisitId: 9 }, { id: 2, stoppedByVisitId: null }])
    expect(form).toMatchObject({ from: '16:00', to: '', stopped: [1] })
    expect(visitBody(form, 3, [{ id: 1 }])).toMatchObject({ problems: 'Mites', nextVisitDate: addDays(today(), 9), nextVisitFrom: '16:00', stopSprayIds: [1], sprays: [{ id: 4, waterLitres: null, products: [{ dose: 2.5 }] }] })
    // Moved to after its own next visit: that plan has no meaning any more
    expect(visitBody({ ...form, visitDate: addDays(today(), 9) }, 3, [])).toMatchObject({ nextVisitDate: null, nextVisitFrom: null })
    expect(editVisit({ ...saved, nextVisitDate: null, nextVisitFrom: null }, []).nextVisitDate).toBeNull()
  })
  it('knows what is still planned for the plot', () => {
    const base = { visitId: 1, plotId: 7, date: today(), doneOn: null, stoppedByVisitId: null }
    const all = [base, { ...base, plotId: 8 }, { ...base, doneOn: today() }, { ...base, date: addDays(today(), -1) }, { ...base, stoppedByVisitId: 5 }, { ...base, visitId: 5 }]
    expect(stillPlanned(all, emptyVisit(farmer))).toEqual([base, { ...base, visitId: 5 }])
    expect(stillPlanned(all, emptyVisit(farmer), 5)).toEqual([base, { ...base, stoppedByVisitId: 5 }])
  })
  it('finds farmers by village, name and number', () => {
    const all = [
      { id: 1, fullName: 'Om Shinde', mobile: '9876543210', villageId: 1, villageName: 'Vansagaon' },
      { id: 2, fullName: 'Ramesh Patil', mobile: '9123456780', villageId: 2, villageName: 'Ozar' },
    ]
    const ids = (...args) => findFarmers(all, ...args).map((f) => f.id)
    expect([ids('', null), ids('', 2), ids('shin om', null), ids('91234', null), ids('ozar', null), ids('om', 2)]).toEqual([[1, 2], [2], [1], [2], [2], []])
  })
  it('fetches the farmers who are due first', () => {
    const at = (farmerId, days) => ({ farmerId, nextVisitDate: addDays(today(), days) })
    expect(likelyNow([at(1, -40), at(2, 0), at(3, 2), at(4, 9), { farmerId: 5, nextVisitDate: null }])).toEqual([2, 3, 1])
  })
})

describe('visits on their way', () => {
  const client = { invalidateQueries: vi.fn() }
  const item = (body = visitBody(filled(), 3, []), key = 'new-3') => ({ key, who: 1, farmerId: 3, farmerName: 'Om', visitId: null, body, form: {}, at: 1 })
  const fail = (status, message, fields) => Object.assign(new Error(message), { status, fields })
  const onServer = (body) => ({ ...body, id: 50, sprays: body.sprays.map((s) => ({ ...s, products: s.products.map((p) => ({ ...p })) })) })
  beforeEach(async () => {
    for (const f of Object.values(api)) f.mockReset()
    client.invalidateQueries.mockClear()
    delete kept.outbox
    await loadOutbox()
  })

  it('leaves the phone once the server has it', async () => {
    api.post.mockResolvedValue({})
    expect(await saveVisit(client, item())).toEqual({ state: 'sent' })
    expect(JSON.parse(kept.outbox)).toEqual([])
    expect(client.invalidateQueries).toHaveBeenCalled()
  })
  it('waits without internet, is there after a restart, and is sent once', async () => {
    api.post.mockRejectedValue(fail(0))
    expect(await saveVisit(client, item())).toEqual({ state: 'waiting' })
    await loadOutbox()
    api.get.mockResolvedValue({ items: [] })
    api.post.mockResolvedValue({})
    expect(await sendVisits(client, 1)).toBe(1)
    expect(api.post).toHaveBeenCalledTimes(2)
    expect(await sendVisits(client, 1)).toBe(0)
  })
  it('is not saved twice when only the answer was lost', async () => {
    api.post.mockRejectedValue(fail(0))
    await saveVisit(client, item())
    api.get.mockResolvedValue({ items: [{ ...onServer(item().body), id: 49, problems: 'Another' }, onServer(item().body)] })
    expect(await sendVisits(client, 1)).toBe(1)
    expect(api.post).toHaveBeenCalledTimes(1)
    expect(api.put).not.toHaveBeenCalled()
  })
  it('corrects the visit that had arrived when it was changed in between', async () => {
    api.post.mockRejectedValue(fail(0))
    await saveVisit(client, item())
    api.get.mockRejectedValue(fail(0))
    const newer = { ...item().body, problems: 'Downy mildew' }
    expect(await saveVisit(client, { ...item(newer), tries: inOutbox('new-3', 1).tries })).toEqual({ state: 'waiting' })
    api.get.mockResolvedValue({ items: [onServer(item().body)] })
    api.put.mockResolvedValue({})
    await sendVisits(client, 1)
    expect(api.put).toHaveBeenCalledWith('/visits/50', newer)
    expect(inOutbox('new-3', 1)).toBeUndefined()
  })
  it('keeps a refused visit with the reason, and sends the others', async () => {
    api.post.mockRejectedValueOnce(fail(0))
    await saveVisit(client, item())
    api.get.mockResolvedValue({ items: [] })
    api.post.mockRejectedValueOnce(fail(400, 'Please check', { visitDate: 'too old' })).mockResolvedValueOnce({})
    expect(await saveVisit(client, item(undefined, 'new-4'))).toEqual({ state: 'sent' })
    expect(inOutbox('new-3', 1).problem).toBe('Please check. too old')
    await dropVisit('new-3')
    expect(inOutbox('new-3', 1)).toBeUndefined()
  })
  it('sends only the visits of the one who is logged in', async () => {
    api.post.mockRejectedValue(fail(0))
    await saveVisit(client, item())
    expect(await sendVisits(client, 2)).toBe(0)
    expect(api.post).toHaveBeenCalledTimes(1)
  })
  it('sends a correction to its own visit', async () => {
    api.put.mockResolvedValue({})
    await saveVisit(client, { ...item(), key: 'visit-8', visitId: 8 })
    expect(api.put).toHaveBeenCalledWith('/visits/8', item().body)
  })
  it('tells two visits of one day apart', () => {
    const body = visitBody(filled(), 3, [])
    expect(isSameVisit(onServer(body), body)).toBe(true)
    expect(isSameVisit({ ...onServer(body), problems: null, cropStage: null }, body)).toBe(true)
    expect(isSameVisit(onServer(visitBody(filled(undefined, '400'), 3, [])), body)).toBe(false)
    const [spray] = filled().sprays
    expect(isSameVisit(onServer(body), visitBody({ ...filled(), sprays: [{ ...spray, applicationMethod: 'DRIP' }] }, 3, []))).toBe(false)
  })
  it('keeps what is being typed, for its own consultant', () => {
    keepDraft({ key: 'new-3', who: 1, at: Date.now(), form: { problems: 'Mi' } })
    keepDraft({ key: 'new-3', who: 1, at: Date.now(), form: { problems: 'Mites' } })
    keepDraft({ key: 'new-9', who: 1, at: Date.now() - 8 * 24 * 60 * 60_000 })
    expect(draftOf('new-3', 1).form.problems).toBe('Mites')
    expect([draftOf('new-3', 2), draftOf('new-9', 1)]).toEqual([undefined, undefined])
    dropDraft('new-3')
    expect(draftOf('new-3', 1)).toBeUndefined()
  })
})
