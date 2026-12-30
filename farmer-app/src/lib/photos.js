import { cropKind } from './crops'

const crops = {
  grape: require('../../assets/photos/grape.webp'),
  darkgrape: require('../../assets/photos/darkgrape.webp'),
  onion: require('../../assets/photos/onion.webp'),
  tomato: require('../../assets/photos/tomato.webp'),
  chilli: require('../../assets/photos/chilli.webp'),
  pomegranate: require('../../assets/photos/pomegranate.webp'),
  mango: require('../../assets/photos/mango.webp'),
  citrus: require('../../assets/photos/citrus.webp'),
  banana: require('../../assets/photos/banana.webp'),
  corn: require('../../assets/photos/corn.webp'),
  grain: require('../../assets/photos/grain.webp'),
  cotton: require('../../assets/photos/cotton.webp'),
  cane: require('../../assets/photos/cane.webp'),
  field: require('../../assets/photos/field.webp'),
}
const stages = {
  buds: require('../../assets/season/buds.webp'),
  shoots: require('../../assets/season/shoots.webp'),
  flowers: require('../../assets/season/flowers.webp'),
  set: require('../../assets/season/set.webp'),
  green: require('../../assets/season/green.webp'),
  soft: require('../../assets/season/soft.webp'),
  ripe: require('../../assets/season/ripe.webp'),
  turning: require('../../assets/season/turning.webp'),
  dark: require('../../assets/season/dark.webp'),
}
/** Black grapes have their own photos once they take colour */
const black = { soft: 'turning', ripe: 'dark' }

/** The grape farm on the home and the login screen */
export const farmPhoto = require('../../assets/farm/vineyard.webp')
/** A tractor that sprays a vineyard, in the head of the Sprays tab */
export const sprayPhoto = require('../../assets/farm/spraying.webp')
export const cropPhoto = (name, variety) => crops[cropKind(name, variety)]
export const stagePhoto = (key, kind) => stages[(kind === 'darkgrape' && black[key]) || key]
export const stageName = (key, kind, w) => (kind === 'darkgrape' && key === 'soft' ? w.stages.turning : w.stages[key])
