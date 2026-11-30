# GLOBAL AI — Global Pollution Monitoring System

A responsive dashboard for exploring modelled air-quality data worldwide.

## Features
- Worldwide city search with Open-Meteo Geocoding.
- Interactive Leaflet / OpenStreetMap map.
- US AQI, PM2.5, PM10, NO2, SO2, Ozone and CO where available.
- 24-hour AQI outlook chart and two-city comparison.
- AI analysis and chatbot through a secure Cloudflare Worker + Gemini API proxy.
- Responsive layout.

## Data note
Air-quality values come from Open-Meteo / CAMS atmospheric-composition model data. They are model estimates, not direct readings from a ground sensor in every city. Coverage, resolution and update frequency vary. This student project is informational, not a medical or emergency decision system.

## Publish with GitHub Pages
Open repository Settings, then Pages. Set Build and deployment source to GitHub Actions. The workflow in .github/workflows/deploy.yml deploys the site on pushes to main. Check the Actions tab for completion.

Expected site URL: https://Kumaisha-cyber.github.io/GLOBAL-AI-ENVIRONMENT-MONITORING-SYSTEM/

## Run locally
Clone or download this repository and open index.html in a browser. VS Code Live Server is recommended. Public Open-Meteo endpoints do not need an API key.

## Enable AI features securely
1. Create a Cloudflare account and install Wrangler using npm install -g wrangler.
2. Open the worker directory, run wrangler login, then wrangler deploy.
3. Add your Gemini key with wrangler secret put GEMINI_API_KEY. Enter it only at the secure terminal prompt.
4. Keep ALLOWED_ORIGIN in worker/wrangler.toml set to https://Kumaisha-cyber.github.io and deploy again.
5. Copy the deployed Worker URL into the WORKER_URL constant near the top of app.js and push the change.
6. Never place the Gemini API key in HTML, JavaScript, GitHub, or screenshots.

Gemini documentation: https://ai.google.dev/gemini-api/docs
Cloudflare Workers: https://developers.cloudflare.com/workers/

## Sources
Open-Meteo Air Quality: https://open-meteo.com/en/docs/air-quality-api
Open-Meteo Geocoding: https://open-meteo.com/en/docs/geocoding-api
OpenStreetMap copyright: https://www.openstreetmap.org/copyright
Leaflet: https://leafletjs.com/ · Chart.js: https://www.chartjs.org/
