# AgriConnect

AgriConnect connects a farm consultant with the farmers they advise. The consultant records farm visits in a web panel and writes which spray or drip fertilizer to give on which day. Each farmer sees that advice in a mobile app, in Marathi, Hindi or English, with the right amounts for their own plot, the weather at their village and the best time to spray. On a farm, where there is no computer, the consultant logs in to the same app and records the visit there.

![The farmer app: home, spray calendar, a visit, the weather and the stages of the vine](docs/farmer-app.webp)

![The consultant panel: dashboard](docs/consultant-panel.webp)

The names and numbers in the pictures are invented.

**Contents:** [Features](#features) · [Technology](#technology) · [Project folders](#project-folders) · [Set up and run](#set-up-and-run) · [Settings](#settings) · [Tests](#tests) · [API](#api) · [Rules and limits](#rules-and-limits) · [How it works](#how-it-works) · [Going online](#going-online) · [Problems and answers](#problems-and-answers) · [Credits and licences](#credits-and-licences)

## Features

### Consultant panel (web)

- **Dashboard:** farmers, acres, villages, crops, visits that are due or late, and the money received in a month, season, year or between any dates.
- **Farmers:** register a farmer with village, plots, yearly fee, first payment and first password. Search by name or number, reset a password, or make a farmer inactive.
- **Farmers from Excel:** download the sheet, fill it in, and choose the file. Every mistake is shown with its row number before anything is saved.
- **Plots:** crop, variety, acres, an own name, and the pruning or planting date from which the days are counted. Yearly fee agreements can be corrected, renewed and cancelled.
- **Visits:** crop stage, farm condition, problems and observations, with a day-by-day plan of sprays and drip fertilizer. Product names can also be spoken.
- **Spray diary:** everything a farmer was told to give, and what the farmer marked as given. Each entry can be corrected.
- **Next visits:** plan a day, and a time if needed, for one farmer, chosen farmers or a whole village. A visit can be saved without a next day; the farmer is then listed under No date yet.
- **Payments:** instalments by cash, UPI and other ways, with a photo of the receipt, and what is paid and still open for every farmer and crop. A wrong payment is cancelled with a reason, never erased.
- **Feedback:** the average rating and the comments of the farmers.
- **Villages, crops and fees, products:** the consultant's own lists. The Villages page shows which villages have their own weather.

### Farmer app (Android, with Expo)

- **Home:** today's spray and drip fertilizer for all plots, new advice, the weather now, a card for every plot, and buttons to call, write, and open the visits and the weather.
- **Messages:** a pop-up when the consultant saves a visit, changes the advice or plans the next visit. The bell on Home shows how many are new and opens the list.
- **Sprays:** a month calendar, separate lists for spray and drip fertilizer, and a **Given** button that the consultant sees in the panel.
- **Mix the tank:** how much of each product goes into each pump, drum or tractor tank.
- **Weather and best time to spray:** now, each hour, and three days, with wind and rain, and a plain answer such as "Good time now, until 12 noon".
- **Visits:** what the consultant saw, what to use, and when the next visit is, once it is planned.
- **Fees:** the total, what is paid and what is left.
- **Your vine now:** the stage of the grapes by days after pruning, with photos.
- **Call or WhatsApp** the consultant with one tap.
- **Reminders** the evening before and on the morning of a spray.
- **Works without internet:** the last advice stays on the phone, and a spray marked as given is sent later.
- **Listen:** the advice is read aloud.
- **Three languages:** Marathi, Hindi and English.

### The same app for the consultant

Logging in with the consultant's number opens other screens, in English like the panel:

- **Today:** whose visit is due or late, with a button to call and a button to record the visit.
- **Farmers:** choose the village, then the farmer, or search by name or number. The farmer's page has the plots, the next visit, the spray and drip plan, past visits and what is left to pay.
- **Record a visit** in two steps: the farm, then a spray, a drip fertilizer, both or nothing. The day of the plot, counted from the pruning date, shows with every spray. Products come from the same list as in the panel, and the total for the plot's water is worked out. Saved visits can be corrected or deleted.
- **Next visits:** give one or several farmers a new day, and a time if needed. Farmers without a planned day are under No date yet.
- **Without internet:** a visit is saved on the phone and sent by itself later. A visit that is not finished stays on the phone for 7 days.

Registering farmers, plots, fees, payments, feedback and the lists stay in the web panel.

## Technology

| Part | Built with |
| --- | --- |
| Backend | Java 21, Spring Boot 4, Spring Security with JWT, Spring Data JPA, Flyway, Maven |
| Database | PostgreSQL |
| Consultant panel | React 19, Vite 8, Tailwind CSS 4, TanStack Query, React Router |
| Farmer app | React Native 0.88, Expo SDK 58, Expo Router, Reanimated, TanStack Query |
| Weather | WeatherAPI.com (free plan) |

## Project folders

```
AgriConnect/
├── backend/        REST API, database tables and rules
│   ├── src/main/java/com/agriconnect/      one package for each subject: farmer, visit, payment, weather ...
│   ├── src/main/resources/db/migration/    database changes, run by Flyway
│   ├── src/main/resources/places/          list of villages for the weather
│   └── tools/                              script that makes the list of villages
├── admin-panel/    consultant panel
│   └── src/        pages, components and lib
├── farmer-app/     mobile app for farmers
│   └── src/        app (screens), components and lib
└── docs/           pictures for this file
```

## Set up and run

### What you need

- Java 21 or newer
- PostgreSQL. It is used and tested with version 18.
- Node.js 22.13 or newer in version 22, or version 24.3 or newer in version 24
- For a phone: the Expo Go app
- Maven is not needed, because the project brings its own.

The commands below are for Windows PowerShell. On Linux or macOS write `./mvnw` instead of `.\mvnw.cmd`.

### 1. Backend

1. Create an empty PostgreSQL database named `agriconnect`.
2. Copy `backend/.env.example` to `backend/.env` and fill in the values. See [Settings](#settings).
3. Start it:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

The first start creates the tables and the consultant's login. Later starts add new tables and keep the data. The API runs on http://localhost:8080.

### 2. Consultant panel

Keep the backend running, and open a second terminal:

```powershell
cd admin-panel
npm install
npm run dev
```

Open http://localhost:5173 and log in with the consultant's mobile number and password from `backend/.env`. `npm install` is needed only the first time and when packages change.

Then add villages, crops with their fee, and products. After that you can register the first farmer.

### 3. Farmer app

Keep the backend running, and open a third terminal:

```powershell
cd farmer-app
npm install --legacy-peer-deps
npm start
```

1. Connect the phone to the same Wi-Fi as the computer.
2. Scan the QR code with Expo Go.
3. Log in with the farmer's mobile number and first password from the panel.

`npm run web` shows a preview of the app in the browser at http://localhost:8081.

## Settings

### Backend, in `backend/.env`

This file holds passwords. It is left out of Git and must stay that way.

| Name | Meaning | Needed |
| --- | --- | --- |
| `DB_URL` | Address of the database, for example `jdbc:postgresql://localhost:5432/agriconnect` | Yes |
| `DB_USERNAME`, `DB_PASSWORD` | Login of the database | Yes |
| `JWT_SECRET` | Random text of at least 32 characters that signs the logins | Yes |
| `CONSULTANT_NAME`, `CONSULTANT_MOBILE`, `CONSULTANT_PASSWORD` | First consultant login, created once when there is none | First start |
| `WEATHER_KEY` | Free key from [weatherapi.com/signup](https://www.weatherapi.com/signup). Without it the app works but shows no weather. | No |
| `JWT_TTL`, `JWT_FARMER_TTL` | How long a login lasts: 7 days for the consultant, 90 days for farmers | No |
| `SERVER_PORT` | Port of the API, 8080 when empty | No |
| `CORS_ALLOWED_ORIGINS` | Web addresses that may use the API, separated by commas | When the panel has its own address |

### Panel and app, set before starting or building

| Name | Meaning |
| --- | --- |
| `VITE_API_URL` | Address of the API for a panel that is hosted elsewhere |
| `BACKEND_URL` | Address of the backend for `npm run dev`, when it is not `http://localhost:8080` |
| `EXPO_PUBLIC_API_URL` | Address of the API for the farmer app. During development the app finds the computer that runs `npm start`. |

## Tests

| Part | Folder | Command |
| --- | --- | --- |
| Backend | `backend` | `.\mvnw.cmd test` |
| Consultant panel | `admin-panel` | `npm test` and `npm run lint` |
| Farmer app | `farmer-app` | `npm test` and `npm run lint` |

The backend tests start their own temporary PostgreSQL and never use your database. They cover money, visits, permissions, the weather, database changes, strange input and two people working at the same moment.

### Automatic tests on GitHub

GitHub runs all of these by itself after every push, on every branch, and also builds the three parts (`.github/workflows/tests.yml`). The result is on the **Actions** page of the repository and on the pull request. Merge only when all three checks are green. No passwords or keys are needed for it.

## API

Log in with `POST /api/auth/login` and send the token with every other request: `Authorization: Bearer <token>`. Errors come as JSON with a `detail` that can be shown to the user.

**Everyone**

| Method and path | What it does |
| --- | --- |
| `POST /api/auth/login` | Log in with mobile number and password |
| `GET /api/auth/me` | Who is logged in |
| `POST /api/auth/change-password` | Change the own password. Other devices are logged out. |

**Consultant**

| Method and path | What it does |
| --- | --- |
| `GET /api/dashboard` | All numbers, with `from` and `to` for payments |
| `GET, POST /api/farmers` | List and search, register |
| `POST /api/farmers/registered` | Which mobile numbers are registered already |
| `GET, PUT /api/farmers/{id}` | One farmer |
| `POST /api/farmers/{id}/reset-password` | New first password |
| `POST /api/farmers/{id}/plots` | Add a plot |
| `PUT, DELETE /api/farmers/{id}/plots/{plotId}` | Correct or remove a plot |
| `POST /api/farmers/{id}/plots/{plotId}/renew` | Next yearly agreement |
| `GET /api/accounts` | Fees and payments of all farmers |
| `GET /api/farmers/{id}/account` | Agreements, payments and balance of one farmer |
| `POST /api/farmers/{id}/payments` | Add a payment |
| `POST /api/farmers/{id}/payments/{paymentId}/void` | Cancel a payment |
| `GET /api/farmers/{id}/payments/{paymentId}/photo` | Photo of a payment |
| `GET, POST /api/visits` | List and record visits |
| `GET, PUT, DELETE /api/visits/{id}` | One visit |
| `GET /api/farmers/{id}/sprays` | Spray diary |
| `PUT /api/sprays/{id}` | Correct one spray |
| `GET, POST /api/schedule` | Next visits: see and plan |
| `GET, POST /api/villages` and `PUT, DELETE /api/villages/{id}` | Villages |
| `GET /api/villages/similar` | Village names that are almost the same |
| `GET, POST /api/crops` and `PUT /api/crops/{id}` | Crops, varieties and fees |
| `GET, POST /api/products` and `PUT /api/products/{id}` | Products |
| `GET /api/feedback` and `GET /api/feedback/summary` | Feedback |
| `GET, PUT /api/contact` | Number that farmers can call |

**Farmer**, only for their own farm

| Method and path | What it does |
| --- | --- |
| `GET /api/me/profile` | Farmer, plots and next visit |
| `GET /api/me/visits` and `GET /api/me/visits/{id}` | Visits |
| `GET /api/me/sprays` | All sprays and drip fertilizer |
| `PUT /api/me/sprays/{id}/done` | Mark as given or not given |
| `GET /api/me/account` | Fees and payments |
| `GET /api/me/weather` | Forecast for the village, or for `lat` and `lon` |
| `GET /api/me/messages` | The newest 30 messages |
| `PUT /api/me/messages/read` | Mark messages as read |
| `GET /api/me/contact` | Number of the consultant |
| `GET, POST /api/me/feedback` | Feedback |

## Rules and limits

**Advice**

- The pruning or planting day is day 1, so a plot pruned on 1 December is at day 32 on 1 January.
- Doses are written for 200 litres unless another amount is given, and the total for the plot's water is worked out. `ppm` is a strength, so it stays the same for any amount of water.
- For drip fertilizer without water, the full amount for the plot is written.
- A spray cannot be before its visit, and a farmer can mark it as given only on its day or later.

**Money**

- The fee is acres multiplied by the fee per acre, for one year. A new crop fee counts only for new agreements.
- A payment cannot be more than what is still open, and not be dated in the future.
- The same payment or visit sent twice within 10 minutes is saved once. If a farmer really pays the same amount again, write that in the note.

**Safety**

- Passwords are stored only as a hash. After 5 wrong tries a number is locked for 15 minutes.
- A farmer sees only their own farm, and a consultant only their own farmers.
- A new password, or making a farmer inactive, ends the login at once.
- Dates more than 10 years back or 3 years ahead are refused, to catch a wrongly typed year. A farmer can have at most 99 plots of one crop.

**Not there yet**

- Messages to a phone while the app is closed
- A photo of a problem, sent by the farmer
- PDF reports and receipts
- An installable app file (APK) and an online server

## How it works

### Farmer app

- **Offline** (`src/lib/kept.js`, `src/lib/useMarks.js`): the app keeps the last answers of the server in a file only it can read, and says from when they are. A spray marked as given waits on the phone with its date until the server can be reached. A forecast older than 12 hours is not shown. Logging in, feedback and changing the password need internet. In Expo Go the app itself comes from the computer, so opening it with no connection at all works only in an installed app.
- **Reminders** (`src/lib/reminders.js`): at 7 pm the evening before and at 6 am on the day, for what is not marked as given. The phone keeps them itself. A change by the consultant reaches them the next time the app is opened with internet. Android may show them some minutes late to save the battery.
- **Look** (`src/lib/theme.js`, `src/components/ui.jsx`): all text has one of six sizes with a name, and `Page` gives every screen its head, its top bar and the way back. A new screen uses these instead of sizes of its own.
- **Consultant's side** (`src/app/doctor`, `src/components/doctor`): the role in the answer of the login decides which screens open. The rules of the visit form are in `src/lib/visitForm.js` and must stay the same as in the panel and the backend.
- **Visits without internet** (`src/lib/useOutbox.js`): a saved visit stays on the phone until the server has it, also after a logout, and only its own consultant sends it. When an answer got lost, the app first looks whether the visit has arrived, so it is not saved twice. A visit the server refuses stays under Today with the reason. The app keeps the lists of farmers and products, and all about up to 30 farmers who are late or due within 3 days. For others, open their page once with internet. Planning on the Next visits page and adding a new product need internet.
- **Best time to spray** (`src/lib/weather.js`): an hour is bad with rain in it or in the next three hours (60% chance), wind over 15 km/h, or air so hot and dry that drops dry up (Delta T over 10).
- **Grape stages** (`src/lib/season.js`): the days after the fruit pruning, August to December, follow the [Indian Government guidelines for grapes](https://plantauthority.gov.in/sites/default/files/dgrapes_1.pdf) for Thompson Seedless at Pune. The consultant should confirm them.
- **Messages** (`src/lib/useMessages.js`, `src/components/Popup.jsx`): the app asks for them every half minute while it is open. While it is closed nothing arrives, and the pop-up comes when it is opened again. The backend writes them in `MessageService` together with the change they are about. Saving without a real change, and putting old visits on record, makes none. A message that is not read yet is replaced by a newer one about the same thing.
- **New advice** (`src/lib/useSeen.js`): which visits were opened is kept on that phone only. A visit that is changed after it was opened does not come back in this card, but there is a message about it.
- **Listen** uses the voices on the phone. When there is no Marathi voice, the Hindi one reads the Marathi text.
- **Look:** colours and fonts are in `src/lib/theme.js`, movement in `src/components/motion.jsx`, and cards and the page head in `src/components/ui.jsx`. Things that move stand still when the phone is set to less motion.
- **Crop photos:** The app picks the picture from the crop's name and variety (`src/lib/crops.js`); an unknown crop gets the green field. To use your own, replace the file and keep its name. The panel has small copies in `admin-panel/public/crops`.
- **Shopping list:** built but hidden for now, so no screen leads to it (`src/lib/shopping.js`).

### Consultant panel

- **Excel import** (`src/pages/ImportFarmers.jsx`, `src/lib/farmersFile.js`): the file is read in the browser and never sent. The farmers go through the same `POST /api/farmers` as the form. Farmers who are registered already are left out, so a corrected file can be used again. The first passwords are in a list that is downloaded at the end and cannot be seen again later.
- **Payment photos** are made smaller in the browser and kept in the database.
- **Speaking product names** needs Chrome or Edge, internet and permission for the microphone. Browsers allow that only on `localhost` or an `https` address.
- **Look:** the colours are in `src/index.css`.

### Weather

The backend asks [WeatherAPI.com](https://www.weatherapi.com/). Its [free plan](https://www.weatherapi.com/pricing) allows business use and gives 3 days and 100,000 questions a month. Farmers near one place share an answer for 50 minutes, and only the place is sent, nothing about the farmer. When the farmer allows it, the app uses the place of the phone, rounded to about 5 km. The best time to spray always uses the village, because the plots are there. Villages close to each other often get the same numbers.

WeatherAPI.com does not know many villages, so the backend finds the place in its own list: 90,000 villages and hamlets of Maharashtra, and the talukas and districts of all India (`backend/src/main/resources/places/india.tsv`, made by `backend/tools/make_places.py`). Other ways to write a name are understood when only one village in the taluka fits. A village that is not in the list gets the weather of its taluka, or else of its district. Write the taluka and district of every village, because many villages share a name.

### Database

Flyway runs the files in `backend/src/main/resources/db/migration` in order. Never change a file that has already run. Add a new one with the next number instead.

## Going online

The project is not online yet. A server needs PostgreSQL, Java 21, an `https` address and a daily backup of the database.

- **Backend:** `.\mvnw.cmd package` creates the program in `backend/target/`. Start it with `java -jar`, from the folder that holds `.env`. Use a new `JWT_SECRET` and strong passwords.
- **Panel:** `npm run build` creates the files to host in `admin-panel/dist/`. When the API has another address, set `VITE_API_URL` for the build and `CORS_ALLOWED_ORIGINS` in the backend.
- **App:** set `EXPO_PUBLIC_API_URL` to the `https` address of the API when the app is built.

## Problems and answers

| Problem | Answer |
| --- | --- |
| Port 8080 is already in use | The backend is already running in another terminal. Stop it there with `Ctrl + C`. |
| The backend does not start and names the database | Check that PostgreSQL runs, that the database exists, and the three `DB_` values in `.env`. Write a backslash as `\\`. |
| "No consultant exists yet" in the backend | Fill in the three `CONSULTANT_` values and restart. |
| A page of the panel does not open after an update | Restart the backend, then load the page again. |
| The phone does not load the app | Phone and computer must be on the same Wi-Fi. Allow ports 8080 and 8081 in the computer's firewall for private networks. |
| `npm install` fails in `farmer-app` | Use `npm install --legacy-peer-deps`. |
| The app shows no weather | Set `WEATHER_KEY` and restart the backend. Check the taluka and district of the village in the panel. |
| "Too many wrong attempts" at login | Wait 15 minutes. |

## Credits and licences

**Weather:** forecasts are from [WeatherAPI.com](https://www.weatherapi.com/). Their [terms](https://www.weatherapi.com/terms.aspx) ask that the app names them, says that a forecast can be wrong (`WeatherSource.jsx`), and uses one key for one app only.

**Villages:** the list is from [GeoNames](https://www.geonames.org/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) and from the [PMGSY Rural Connectivity Datasets](https://geosadak-pmgsy.nic.in/opendata/) 2022 of the Ministry of Rural Development, published under the [Government Open Data License - India](https://data.gov.in/government-open-data-license-india).

**Photos:** The pictures in `farmer-app/assets/photos` and `season` are free to use under the [Pexels licence](https://www.pexels.com/license/). Three photos are not from there but were given for this project: `farm/vineyard.webp`, on the home and the login screen of the app (made larger from 580 x 344), `farm/spraying.webp`, on the Sprays tab (a part of a picture of 1000 x 901, with a Kubota tractor), and `admin-panel/public/farm.webp`, on the panel's login page (made larger from 738 x 414). If they are not your own, ask their photographers before the project is published. `photos` holds the crops: [green grapes](https://www.pexels.com/photo/3987401/), [black grapes](https://www.pexels.com/photo/8627567/), [onion](https://www.pexels.com/photo/13982569/), [tomato](https://www.pexels.com/photo/11229095/), [chilli](https://www.pexels.com/photo/5505092/), [pomegranate](https://www.pexels.com/photo/7156059/), [mango](https://www.pexels.com/photo/7156058/), [citrus](https://www.pexels.com/photo/51958/), [banana](https://www.pexels.com/photo/5945846/), [corn](https://www.pexels.com/photo/5678107/), [cotton](https://www.pexels.com/photo/7784598/), [grain](https://www.pexels.com/photo/6054505/), [cane](https://www.pexels.com/photo/7457175/), [field](https://www.pexels.com/photo/31908568/) by Jonathan David. `season` holds the grape stages: [buds](https://www.pexels.com/photo/22845558/), [shoots](https://www.pexels.com/photo/4423759/), [flowers](https://www.pexels.com/photo/16254818/), [small berries](https://www.pexels.com/photo/38277675/), [green berries](https://www.pexels.com/photo/6489360/), [soft berries](https://www.pexels.com/photo/10613867/), [ripe berries](https://www.pexels.com/photo/39367396/), [berries taking colour](https://www.pexels.com/photo/37773071/), [black grapes](https://www.pexels.com/photo/39351/).

**This project:** no licence has been chosen yet, so all rights stay with its owner.
