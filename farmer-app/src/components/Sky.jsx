import { Cloud, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSun, Moon, Sun } from 'lucide-react-native'
import { skySign } from '../lib/weather'

const signs = { sun: Sun, moon: Moon, cloudSun: CloudSun, cloudMoon: CloudMoon, cloud: Cloud, fog: CloudFog, rain: CloudRain, storm: CloudLightning }

/** The picture for a weather code at this hour. Before there is weather it is a cloud. */
export function Sky({ code = 3, hour = 12, ...look }) {
  const Icon = signs[skySign(code, hour)]
  return <Icon strokeWidth={2} {...look} />
}
