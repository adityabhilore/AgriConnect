# AgriConnect

Digital farm consultancy management: a consultant panel and a farmer app on one REST API.

| Folder | What | Status |
| --- | --- | --- |
| `backend/` | Java 21, Spring Boot, PostgreSQL, JWT | Ready |
| `admin-panel/` | React + Tailwind CSS, for the consultant | Ready |
| `farmer-app/` | React Native (Expo), for farmers | Ready |

## Run the backend

1. Create an empty PostgreSQL database named `agriconnect`.
2. Copy `backend/.env.example` to `backend/.env` and fill in the values.
3. From the `backend` folder run `.\mvnw.cmd spring-boot:run`.

The tables and the first consultant login are created on the first start. When the code brings new tables, restarting the backend adds them and keeps your data. The API runs on http://localhost:8080.

## Run the consultant panel

Keep the backend running, then from the `admin-panel` folder:

1. `npm install` (first time only)
2. `npm run dev`

Open http://localhost:5173 and log in with the consultant's mobile number and password.

What the panel does:

- **Dashboard**: farmers (all, active, inactive), acres, villages, crops, visits, and payments for a month, season, year or any dates. Kharif is June to October, Rabi November to March, Summer April and May.
- **Farmers**: register with village, plots (crop, variety, plot number, acres, pruning or planting date), fee, first payment and a photo of it. Several plots of one crop are shown as Grapes 1, Grapes 2.
- **Record visit**: choose the plot and its day, note the condition, and add a spray for each coming day. Doses are written for 200 litres; the total for the plot's water is worked out. The pruning or planting day is day 0.
- **Next visits**: plan a day for a village or chosen farmers, see who is covered, and move the others.
- **Villages, Crops and fees, Products**: the lists to choose from. A product category or grape variety can also be typed.

Payment photos are made smaller in the browser and kept in the database.

Voice entry for product names needs Chrome or Edge, an internet connection and permission to use the microphone.
Browsers allow the microphone only on `localhost` or an `https` address.

Check the panel with `npm test` and `npm run lint`. `npm run build` creates the files to host in `dist/`;
when the API is on another address, set `VITE_API_URL` for the build and `CORS_ALLOWED_ORIGINS` in the backend.

## Run the farmer app

Keep the backend running, then from the `farmer-app` folder:

1. `npm install --legacy-peer-deps` (first time only)
2. `npm run web` to see it in the browser at http://localhost:8081, or `npm start` to open it on a phone

A farmer logs in with the mobile number and first password the consultant entered in the panel, then chooses their own password.

On a phone:

1. Install Expo Go, and connect the phone to the same Wi-Fi as the computer.
2. Scan the QR code that `npm start` shows.
3. If it does not load, the computer's firewall is blocking it. Ports 8080 (backend) and 8081 (app) must be allowed on your private network.

The app has one green theme, from the dark of a vine leaf to the lime of a green grape. Lime marks the one thing to do next, amber means today or careful, red means missed. The letters are Anek Devanagari, drawn for Marathi, Hindi and English together. Colours and fonts are in `src/lib/theme.js`, movement in `src/components/motion.jsx`, cards and the page head in `src/components/ui.jsx`. The drawings in `src/components/Geometry.jsx` are made from numbers, not pictures: fields with their crop rows, the dial of the season and the arc of the sun.

The home screen opens on real grape farms (`src/components/Farm.jsx`; a swipe shows the grapes). Under them are the day of the plot on its season dial, today's spray or the next one, the best hours to spray, and a bunch where every spray that is given colours one berry (`src/components/Bunch.jsx`). Things move once and then stand still, and not at all when the phone is set to less motion. The Sprays tab is a month calendar with the sprays as tickets. The farmer can mark a spray as given, and the consultant sees that in the panel.

- **Mix the tank**: the farmer picks the size of the pump, drum or tractor tank, and the app says how much of each product goes into each tank (`src/lib/mix.js`).
- **Best time to spray**: from the hourly weather at the village (`src/lib/weather.js`). An hour is bad with rain in it or in the next three hours (60% chance), wind over 15 km/h, or air so hot and dry that drops dry up (Delta T over 10).
- **Your vine now**: photos of the grape stages by days after the fruit pruning, August to December (`src/lib/season.js`). The days follow the [Indian Government guidelines for grapes](https://plantauthority.gov.in/sites/default/files/dgrapes_1.pdf) for Thompson Seedless at Pune; the consultant should confirm them.

The backend gets the weather from [Open-Meteo](https://open-meteo.com/) and sends it only the name and position of the village. The free service is for non-commercial use; a business needs their paid plan, see `.env.example`.

The pictures in `farmer-app/assets` are free to use under the [Pexels licence](https://www.pexels.com/license/). `farm` holds the home screen: `farm.webp` is a grape farm in Kerala, [Grape Garden](https://commons.wikimedia.org/wiki/File:Grape_Garden.JPG) by Ashlyak, cropped and made brighter, under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0). This one is not from Pexels: its credit at the bottom of the My farm tab has to stay as long as the photo is used. `grapes.webp` shows [green grapes at Bengaluru](https://www.pexels.com/photo/4186544/) by Sharath G. and `dark.webp` a [farm with black grapes](https://www.pexels.com/photo/6408522/) by Loifotos. `photos` holds the crops: [green grapes](https://www.pexels.com/photo/3987401/), [black grapes](https://www.pexels.com/photo/8627567/), [onion](https://www.pexels.com/photo/13982569/), [tomato](https://www.pexels.com/photo/11229095/), [chilli](https://www.pexels.com/photo/5505092/), [pomegranate](https://www.pexels.com/photo/7156059/), [mango](https://www.pexels.com/photo/7156058/), [citrus](https://www.pexels.com/photo/51958/), [banana](https://www.pexels.com/photo/5945846/), [corn](https://www.pexels.com/photo/5678107/), [cotton](https://www.pexels.com/photo/7784598/), [grain](https://www.pexels.com/photo/6054505/), [cane](https://www.pexels.com/photo/7457175/), [field](https://www.pexels.com/photo/31908568/) by Jonathan David and [tractor](https://www.pexels.com/photo/41098872/) by Arghadeep Chinya. `season` holds the grape stages: [buds](https://www.pexels.com/photo/22845558/), [shoots](https://www.pexels.com/photo/4423759/), [flowers](https://www.pexels.com/photo/16254818/), [small berries](https://www.pexels.com/photo/38277675/), [green berries](https://www.pexels.com/photo/6489360/), [soft berries](https://www.pexels.com/photo/10613867/), [ripe berries](https://www.pexels.com/photo/39367396/), [berries taking colour](https://www.pexels.com/photo/37773071/), [black grapes](https://www.pexels.com/photo/39351/). The app picks the picture from the crop's name and variety (`src/lib/crops.js`); an unknown crop gets the green field. To use your own, replace the file and keep its name.

The app finds the backend on the computer that runs `npm start`. For another address, set `EXPO_PUBLIC_API_URL` before starting.
The Listen button uses the voices installed on the phone. When there is no Marathi voice, the Hindi one reads the Marathi text.

Check the app with `npm test` and `npm run lint`.

## Test the backend

From the `backend` folder run `.\mvnw.cmd test`. Tests start their own temporary PostgreSQL and never use your database.

## API

Log in with `POST /api/auth/login`, then send `Authorization: Bearer <token>`.

| Who | Paths |
| --- | --- |
| Everyone | `/api/auth/login`, `/api/auth/me`, `/api/auth/change-password` |
| Consultant | `/api/dashboard`, `/api/villages`, `/api/crops`, `/api/products`, `/api/farmers`, `/api/farmers/{id}/plots`, `/api/farmers/{id}/account`, `/api/farmers/{id}/payments`, `/api/farmers/{id}/sprays`, `/api/accounts`, `/api/visits`, `/api/schedule`, `/api/feedback` |
| Farmer | `/api/me/profile`, `/api/me/sprays`, `/api/me/visits`, `/api/me/account`, `/api/me/feedback` |
