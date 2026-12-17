# Speech2Text Editor

Neem spraak op in je browser of kies een audiobestand. De editor maakt een transcriptie met OpenAI en bewaart de tekst en opname in je eigen Supabase-project. Je kunt Nederlands, Duits, Engels of automatische taalherkenning kiezen.

## Voor wie

Deze app is bedoeld voor één gebruiker. Iedereen die het wachtwoord kent, heeft dezelfde toegang tot de opnames en kan betaalde transcripties starten. Gebruik voor een openbare installatie HTTPS, een lang willekeurig wachtwoord en een limiet voor aanmeldpogingen en API-verzoeken bij je hostingprovider.

## Installatie

1. Gebruik Node.js 22 of nieuwer. Installeer de pakketten met `npm ci`.
2. Maak een leeg Supabase-project. Voer `supabase/schema.sql` één keer uit in de SQL Editor.
3. Maak onder Storage een **privébucket** met de naam `audio`. Geef bezoekers geen directe toegang tot de bucket of de tabel.
4. Stel de vier onderstaande variabelen in op de server. Zet geen waarden in Git.
5. Start lokaal met `npm run dev` en open [localhost](http://localhost:3000). Voor productie gebruik je `npm run build` en `npm start` of een Next.js-host.

| Variabele | Waarde |
| --- | --- |
| `SUPABASE_URL` | De URL van je eigen Supabase-project |
| `SUPABASE_SERVICE_ROLE_KEY` | Geheime serversleutel van dat project |
| `APP_PASSWORD` | Een uniek, willekeurig wachtwoord |
| `OPENAI_API_KEY` | Een eigen OpenAI API-sleutel |

## Gebruik en privacy

Log in, neem audio op of selecteer een bestand en klik op **Transcriberen**. Kopieer de tekst of open de geschiedenis met de laatste 50 opnames. De app accepteert maximaal 25 MB. Je hostingprovider kan een lagere limiet hanteren.

Audio gaat voor transcriptie naar OpenAI. Hiervoor kunnen kosten gelden. De app bewaart opnames en transcripties in Supabase tot je ze zelf verwijdert. Afspeellinks zijn één uur geldig. Iedereen met zo'n link kan de opname binnen die tijd beluisteren. Deel alleen opnames waarvoor je toestemming hebt.

De sessie verloopt na acht uur. Bij het uitloggen verwijdert de browser de sessiecookie. De repository bevat alleen broncode en het lege databaseschema.

## Licentie

MIT
