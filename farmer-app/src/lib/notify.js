import { files } from './files'

/** The web preview cannot remind anybody. It only writes down what a phone would show; `notify.native.js` is for phones. */
export const notify = {
  allowed: async () => true,
  ask: async () => true,
  plan: (list) => files.write('planned', list),
  show: async () => {},
}
export const useTapped = () => {}
