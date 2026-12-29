export const productTypes = {
  FERTILIZER: 'Fertilizer',
  PESTICIDE: 'Pesticide',
  FUNGICIDE: 'Fungicide',
  HERBICIDE: 'Herbicide',
  GROWTH_REGULATOR: 'Growth regulator',
  MICRONUTRIENT: 'Micronutrient',
  BIO_PRODUCT: 'Bio product',
  OTHER: 'Other',
}
/** A category the consultant typed is shown as it is. */
export const typeLabel = (type) => productTypes[type] ?? type

export const units = {
  KG: 'kg',
  GRAM: 'g',
  LITRE: 'litre',
  ML: 'ml',
  PACKET: 'packet',
  BOTTLE: 'bottle',
  BAG: 'bag',
  PIECE: 'piece',
  PPM: 'ppm',
}

export const applicationMethods = {
  SPRAY: 'Spray',
  PASTE: 'Paste',
  DRIP: 'Drip',
  DRENCHING: 'Drenching',
  SOIL_APPLICATION: 'Soil application',
  BROADCASTING: 'Broadcasting',
  SEED_TREATMENT: 'Seed treatment',
  OTHER: 'Other',
}

export const farmConditions = {
  EXCELLENT: { label: 'Excellent', tone: 'leaf' },
  GOOD: { label: 'Good', tone: 'leaf' },
  AVERAGE: { label: 'Average', tone: 'turmeric' },
  POOR: { label: 'Poor', tone: 'pomegranate' },
  CRITICAL: { label: 'Critical', tone: 'pomegranate' },
}

export const paymentMethods = {
  CASH: 'Cash',
  UPI: 'UPI',
  BANK_TRANSFER: 'Bank transfer',
  CHEQUE: 'Cheque',
  OTHER: 'Other',
}

export const balanceStatuses = {
  PENDING: { label: 'Not paid', tone: 'pomegranate' },
  PARTIAL: { label: 'Partly paid', tone: 'turmeric' },
  PAID: { label: 'Paid', tone: 'leaf' },
  NO_FEE: { label: 'No fee', tone: 'plain' },
}
