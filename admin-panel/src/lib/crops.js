/** Which photo fits a crop, as in the farmer app. An unknown crop gets a green field, never another crop's photo. */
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

export const cropPhoto = (name) => `/crops/${kinds.find(([, pattern]) => pattern.test(name ?? ''))?.[0] ?? 'field'}.webp`
