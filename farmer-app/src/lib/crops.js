/**
 * Which photo fits a crop. Names are typed by the consultant, in any of the three languages.
 * A crop without its own photo is shown as a green field, never as another crop.
 */
const kinds = [
  ['grape', /grape|vine|द्राक्ष|अंगूर/i],
  ['onion', /onion|कांदा|प्याज/i],
  ['tomato', /tomato|टोमॅटो|टमाटर/i],
  ['chilli', /chil+i|chil+y|mirchi|मिरची|मिर्च/i],
  ['pomegranate', /pomegranate|डाळिंब|अनार/i],
  ['mango', /mango|आंबा|आंबे|आम(?![\u0900-\u097f])/i],
  ['citrus', /orange|mosambi|संत्र|संतर|मोसंबी|मौसमी/i],
  ['banana', /banana|केळ|केल/i],
  ['corn', /maize|corn|मका|मक्का/i],
  ['cane', /sugar ?cane|ऊस|गन्ना/i],
  ['grain', /wheat|गहू|गेहू/i],
  ['cotton', /cotton|कापूस|कपास/i],
]
/** Grape varieties with black berries */
const dark = /sharad|jumbo|sarita|krishna|nana ?saheb|black|शरद|जंबो|सरिता|कृष्णा|नानासाहेब|काळ|काल/i

export function cropKind(name, variety) {
  const kind = kinds.find(([, pattern]) => pattern.test(name ?? ''))?.[0] ?? 'field'
  return kind === 'grape' && dark.test(variety ?? '') ? 'darkgrape' : kind
}
