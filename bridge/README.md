# Forbind din ring og dit Garmin-armbånd

Garmin og Ultrahuman svarer ikke en webapp direkte. Derfor skal appen bruge en lille mellemstation, "broen", som er din egen. Den holder dine to nøgler og sender kun tallene videre til din telefon. Den gemmer ingenting.

Regn med 10-15 minutter, én gang. Det er nemmest på en computer. Cloudflares gratis plan er nok.

## 1. Lav dine to nøgler

- **Garmin:** log ind på <https://connect.garmin.com/app/settings/personalApiToken> og lav en nøgle. Kopiér den med det samme, for den vises kun én gang. Vælg den længste udløbstid. Når den udløber, siger appen det, og du laver bare en ny.
- **Ultrahuman:** log ind på <https://vision.ultrahuman.com/developer> og lav et Personal API token.

Nøglerne giver adgang til dine helbredstal. Del dem ikke, og læg dem ikke i appens mappe eller på GitHub.

## 2. Lav broen

1. Opret en gratis konto på <https://dash.cloudflare.com>.
2. Vælg **Workers & Pages**, og opret en ny Worker ("Hello World"). Kald den for eksempel `gains`, og tryk **Deploy**.
3. Tryk **Edit code**. Slet det, der står, sæt hele indholdet af `bridge/worker.js` ind, og tryk **Deploy**.
4. Gå til **Settings → Variables and Secrets**, og tilføj tre linjer af typen **Secret**:

| Navn | Værdi |
|---|---|
| `PASSCODE` | adgangskoden fra appen (Settings → Devices → Copy passcode) |
| `GARMIN_KEY` | din Garmin-nøgle |
| `ULTRAHUMAN_TOKEN` | dit Ultrahuman-token |

Har du kun den ene enhed, så spring den anden over.

## 3. Forbind appen

Åbn appen, og gå til **Settings → Devices**. Sæt broens adresse ind (den ender på `.workers.dev`), og tryk **Connect**. Første gang henter den 90 dage fra Garmin og 60 fra ringen. Derefter henter den selv, når du åbner appen.

## Uden Cloudflare

**Mac-script:** kør dette i projektmappen, og indtast nøglerne, når den spørger. De bliver hverken vist eller gemt.

```
node bridge/local.mjs 30
```

Tallene ligger nu på udklipsholderen. Er iPhone og Mac på samme Apple-konto, kan du trykke **Paste** under Devices på telefonen.

**iPhone-genvej:** under **How** i Devices står, hvordan du laver en genvej, der kopierer dagens tal fra Apple Health. Ringens og Garmins egne scorer findes ikke dér.

## Puls for hvert sæt

Når broen er sat op, kan rapporten efter en træning hente pulskurven fra dit armbånd (**Get it** under *Pulse for each set*). Har du sat broen op før den 26. december 2026, så sæt den nye `bridge/worker.js` ind én gang til. Uden broen kan du vælge en `.fit`-, `.tcx`- eller `.zip`-fil, som du har hentet fra Garmin Connect. Kurven bliver kun på telefonen.

## Hvis noget driller

| Appen siger | Gør dette |
|---|---|
| The passcode is not the one in the bridge | Kopiér adgangskoden fra appen igen, og gem den som `PASSCODE` |
| Garmin refused the key | Nøglen er udløbet. Lav en ny, og erstat `GARMIN_KEY` |
| The bridge answers, but it holds no keys yet | Secrets mangler, eller navnene er stavet anderledes |
| No answer from the bridge | Tjek adressen og din forbindelse |

Vil du stoppe helt: tryk **Disconnect** i appen, slet Workeren hos Cloudflare, og træk nøglerne tilbage hos Garmin og Ultrahuman.
