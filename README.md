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
- **Farmers**: register with village, plots (crop, variety, plot number, acres, pruning or planting date), fee, first payment and a photo of it. Several plots of one crop are shown as Grapes 1, Grapes 2. A plot can have a name of its own, which the farmer sees in the app.
- **Add farmers from Excel**: download the sheet, fill one row for each plot, and choose the file (`admin-panel/src/pages/ImportFarmers.jsx`). Every mistake is shown with its row number before anything is saved, new villages are listed, and a missing crop can be added there. Farmers who are registered already are left out, so a corrected file can be used again. Each farmer gets a first password, in a list that is downloaded at the end; it cannot be seen again later. The file is read in the browser (`src/lib/farmersFile.js`, `src/lib/excel.js`) and never sent; the farmers go through the same `POST /api/farmers` as the form.
- **Record visit**: choose the plot and its day, note the condition, and add a spray or a drip fertilizer for each coming day, each with a note for the farmer. Doses are written for 200 litres; the total for the plot's water is worked out. Drip fertilizer starts without water: write the full amount for the plot. The unit `ppm` is a strength, not an amount: it stays the same for any amount of water, and nothing works out the grams from it. The pruning or planting day is day 0.
- **Past visits and spray diary**: every visit is a card with the farmer, the date, plot, day, condition and next visit. In a farmer's spray diary each product stands beside its quantity, and **Edit** corrects one spray or drip fertilizer, also of a day that has passed (`PUT /api/sprays/{id}`). The farmer's mark that it was given stays, and the app shows the change. A spray cannot be moved to before its visit, and a stopped one cannot be edited in the panel.
- **My account**: choose the number farmers can call or write to on WhatsApp. Farmers see no number until one is saved here.
- **Next visits**: plan a day for a village or chosen farmers, see who is covered, and move the others. Each visit can also have a time, for example 11 to 11:30 am. The farmer sees it in the app.
- **Payments**: the farmers of each crop, and for every farmer the total fee, what is paid and what is left. A farmer with two crops counts in both, but the money is counted once.
- **Feedback**: the average rating, how often each rating was given, and the comments.
- **Villages, Crops and fees, Products**: the lists to choose from. A product category or grape variety can also be typed. The crop photos in `admin-panel/public/crops` are small copies of those in the farmer app.

Payment photos are made smaller in the browser and kept in the database.

The panel has the same green look as the farmer app. The colours are in `src/index.css`, the drawn vineyard rows in `src/components/Vineyard.jsx`. In every new browser tab it opens with the jumping bunch (`src/components/Opening.jsx`), as the farmer app does; a click ends it.

Voice entry for product names needs Chrome or Edge, an internet connection and permission to use the microphone.
Browsers allow the microphone only on `localhost` or an `https` address.

Check the panel with `npm test` and `npm run lint`. `npm run build` creates the files to host in `dist/`;
when the API is on another address, set `VITE_API_URL` for the build and `CORS_ALLOWED_ORIGINS` in the backend.

## Run the farmer app

Keep the backend running, then from the `farmer-app` folder:

1. `npm install --legacy-peer-deps` (first time only)
2. `npm run web` to see it in the browser at http://localhost:8081, or `npm start` to open it on a phone

A farmer logs in with the mobile number and first password the consultant entered in the panel, then chooses their own password. A farmer stays logged in for 90 days, the consultant in the panel for 7 (`JWT_FARMER_TTL` and `JWT_TTL` in `backend/.env`, for example `60d`). A new password from the consultant, or making the farmer inactive, ends the login at once.

On a phone:

1. Install Expo Go, and connect the phone to the same Wi-Fi as the computer.
2. Scan the QR code that `npm start` shows.
3. If it does not load, the computer's firewall is blocking it. Ports 8080 (backend) and 8081 (app) must be allowed on your private network.

The app has one green theme, from the dark of a vine leaf to the lime of a green grape. Lime marks the one thing to do next, amber means today or careful, red means missed. The letters are Anek Devanagari, drawn for Marathi, Hindi and English together. Colours and fonts are in `src/lib/theme.js`, movement in `src/components/motion.jsx`, cards and the page head in `src/components/ui.jsx`. The drawings in `src/components/Geometry.jsx` are made from numbers, not pictures: fields with their crop rows and the hours of a day.

The app starts with a short opening (`src/components/Opening.jsx`): the bunch of the app icon jumps, lands on the hill, the sun comes up and the rows of the vineyard run out. It takes 2.5 seconds, a tap ends it, and it is left out when the phone is set to less motion. It begins as the same picture as the splash screen in `app.json`; Expo Go shows its own screen before it.

The home screen opens on a real grape farm (`src/components/Farm.jsx`), the same for every crop. On it are the farmer's name, the time and date, and the temperature and wind at the village now (`src/components/Greeting.jsx`). Under it are today's sprays and drip fertilizer of all plots, or the next one, the best time to spray, a card for every plot, and the farmer's details. A plot opens on its own page (`src/app/plot/[id].jsx`) with two lists, Spray and Drip fertilizer: today, the coming days and the days before. For grapes, every spray that is given colours one berry of a bunch (`src/components/Bunch.jsx`). The top of My farm is drawn and moves (`src/components/FarmScene.jsx`): the farmer waves while a tractor sprays the vines, only while that screen is open. Everywhere else things move once and then stand still, and not at all when the phone is set to less motion. The Sprays tab has a month calendar for sprays (green) and one for drip fertilizer (blue), with a switch between them. A yellow dot on the switch means there is something to give today. Visits starts with the date of the next visit, then all visits by month. A visit shows first what the consultant saw, then what to use. The farmer can mark a spray as given, on its page, on Home, or with the Given button in every list (only for today and the days before), and the consultant sees that in the panel. After a tap in a list a bar says what was marked and takes it back for 8 seconds (`src/components/Undo.jsx`).

- **Your farm doctor**: buttons to call the consultant or write on WhatsApp, on the home, spray, visit and My farm screens (`src/components/Doctor.jsx`). The phone remembers the number, so it is on the login screen after a logout too.
- **Shopping list** (hidden for now, no screen leads to it; `src/components/ShoppingItem.jsx` brings it back): the products of all sprays still to be given in the next 7 or 15 days or later, added up over the plots (`src/lib/shopping.js`). The farmer ticks what is bought and sends the rest to the shop. The ticks stay on that phone. When the consultant changes an amount, that product has to be ticked again.
- **New advice**: a card at the top of Home for every visit of the last 15 days that the farmer has not opened yet, with the plot and the number of sprays and drip fertilizers (`src/components/NewAdvice.jsx`). It goes away when the visit is opened, and the list of visits marks the same ones as New. Which visits were opened is kept on that phone only (`src/lib/useSeen.js`). It shows when the app is open; it is not a message to a closed app. A visit that is changed after it was opened does not come back.
- **Reminders**: at 7 pm the evening before and at 6 am on the day of a spray or drip fertilizer that is not marked as given (`src/lib/reminders.js`). The phone keeps them itself, so they come without internet. A change of the consultant reaches them the next time the app is opened with internet. One switch in My farm turns them on or off. Android may show them some minutes late to save the battery.
- **Without internet**: the app keeps the last answers of the server in a file only it can read (`src/lib/kept.js`), opens with them, and says from when they are. A spray marked as given waits on the phone with its date and is sent when the server can be reached (`src/lib/useMarks.js`). A forecast older than 12 hours is not shown. Logging in, feedback and changing the password need internet. At logout the kept answers are deleted; marks that wait are not. In Expo Go the app itself comes from the computer, so opening it with no connection at all works only in an installed app.
- **Mix the tank**: the farmer picks the size of the pump, drum or tractor tank, and the app says how much of each product goes into each tank (`src/lib/mix.js`).
- **Weather** (`src/app/weather.jsx`): now, wind with gusts and direction, three days, and each hour. Arrows show where the wind blows to. When the farmer allows it, the weather is from where the phone is, rounded to about 5 km before it leaves the phone; otherwise from the village. The best time to spray always uses the village, because the plots are there.
- **Best time to spray**: from the hourly weather at the village (`src/lib/weather.js`). An hour is bad with rain in it or in the next three hours (60% chance), wind over 15 km/h, or air so hot and dry that drops dry up (Delta T over 10).
- **Your vine now**: photos of the grape stages by days after the fruit pruning, August to December (`src/lib/season.js`). The days follow the [Indian Government guidelines for grapes](https://plantauthority.gov.in/sites/default/files/dgrapes_1.pdf) for Thompson Seedless at Pune; the consultant should confirm them.

The backend gets the weather from [WeatherAPI.com](https://www.weatherapi.com/). Its [free plan](https://www.weatherapi.com/pricing) allows business use, gives 3 days and 100,000 questions a month, and needs a key: make one at [weatherapi.com/signup](https://www.weatherapi.com/signup), put it in `backend/.env` as `WEATHER_KEY`, and restart the backend. Without a key the app works, but shows no weather. Farmers near one place share an answer for 50 minutes, and only the place is sent, nothing about the farmer. Their [terms](https://www.weatherapi.com/terms.aspx) ask that the app names them, says that a forecast can be wrong (`WeatherSource.jsx`), and uses one key for one app only.

Their search does not know many villages, so the backend finds the village itself, by village, taluka and district, in its own list: 90,000 villages and hamlets of Maharashtra, and the talukas and districts of all India (`backend/src/main/resources/places/india.tsv`, made by `backend/tools/make_places.py`). The list is from [GeoNames](https://www.geonames.org/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) and from the [PMGSY Rural Connectivity Datasets](https://geosadak-pmgsy.nic.in/opendata/) 2022 of the Ministry of Rural Development, published under the [Government Open Data License - India](https://data.gov.in/government-open-data-license-india). Other ways to write a name are understood when only one village in the taluka fits: Vansagaon is Vanasgaon. A village that is not in the list gets the weather of its taluka, or else its district; the Villages page of the panel shows which ones, and offers names that are almost the same. Without taluka and district there is no weather for the village, because many villages share a name.

The pictures in `farmer-app/assets/photos` and `season` are free to use under the [Pexels licence](https://www.pexels.com/license/). Three photos are not from there but were given for this project: `farm/vineyard.webp`, on the home and the login screen of the app (made larger from 580 x 344), `farm/spraying.webp`, on the Sprays tab (a part of a picture of 1000 x 901, with a Kubota tractor), and `admin-panel/public/farm.webp`, on the panel's login page (made larger from 738 x 414). Ask their photographers before the project is published, if they are not your own. `photos` holds the crops: [green grapes](https://www.pexels.com/photo/3987401/), [black grapes](https://www.pexels.com/photo/8627567/), [onion](https://www.pexels.com/photo/13982569/), [tomato](https://www.pexels.com/photo/11229095/), [chilli](https://www.pexels.com/photo/5505092/), [pomegranate](https://www.pexels.com/photo/7156059/), [mango](https://www.pexels.com/photo/7156058/), [citrus](https://www.pexels.com/photo/51958/), [banana](https://www.pexels.com/photo/5945846/), [corn](https://www.pexels.com/photo/5678107/), [cotton](https://www.pexels.com/photo/7784598/), [grain](https://www.pexels.com/photo/6054505/), [cane](https://www.pexels.com/photo/7457175/), [field](https://www.pexels.com/photo/31908568/) by Jonathan David. `season` holds the grape stages: [buds](https://www.pexels.com/photo/22845558/), [shoots](https://www.pexels.com/photo/4423759/), [flowers](https://www.pexels.com/photo/16254818/), [small berries](https://www.pexels.com/photo/38277675/), [green berries](https://www.pexels.com/photo/6489360/), [soft berries](https://www.pexels.com/photo/10613867/), [ripe berries](https://www.pexels.com/photo/39367396/), [berries taking colour](https://www.pexels.com/photo/37773071/), [black grapes](https://www.pexels.com/photo/39351/). The app picks the picture from the crop's name and variety (`src/lib/crops.js`); an unknown crop gets the green field. To use your own, replace the file and keep its name.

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
| Consultant | `/api/dashboard`, `/api/villages`, `/api/crops`, `/api/products`, `/api/farmers`, `/api/farmers/{id}/plots`, `/api/farmers/{id}/account`, `/api/farmers/{id}/payments`, `/api/farmers/{id}/sprays`, `/api/accounts`, `/api/visits`, `/api/schedule`, `/api/feedback`, `/api/contact` |
| Farmer | `/api/me/profile`, `/api/me/sprays`, `/api/me/visits`, `/api/me/account`, `/api/me/contact`, `/api/me/feedback` |
