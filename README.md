# Dashboard Casa Diana

Dashboard per Home Assistant della casa di Diana e Lorenzo: Taverna, Piano terra, Piano sopra, Giardino e Clima, con il cancello e lo spegnimento di tutte le luci sempre a portata di mano.

## Installazione (add-on di Home Assistant)

1. In Home Assistant apri **Impostazioni → Componenti aggiuntivi → Store dei componenti aggiuntivi**.
2. Menu **⋮** in alto a destra → **Repository** → aggiungi:

   ```
   https://github.com/AymanNass/home-assistant-diana
   ```

3. Installa **Dashboard Casa Diana**, avviala e attiva **Mostra nella barra laterale**.
4. Alla prima apertura da ogni dispositivo inserisci un **token di accesso a lunga durata**: Profilo → Sicurezza → Token di accesso a lunga durata. Il token resta salvato su quel dispositivo e non finisce mai in questa repository.

## Aggiornamenti

Quando esce una nuova versione, Home Assistant mostra l'aggiornamento nell'add-on. Si pubblica con:

```
node scripts/release.mjs <versione>
git commit -am "Release <versione>"
git tag v<versione>
git push && git push origin v<versione>
```

## Sviluppo in locale

```
cp .env.example .env     # inserisci URL e token del tuo Home Assistant
npm install
npm run dev              # http://localhost:3000
```

Le aree, le luci e i sensori si cambiano in `src/config.ts`.

## Crediti e licenza

Basata su [Dynamic HA Dashboard](https://github.com/jvenuto80/Dynamic-HA-Dashboard) di Jeff Venuto. Questa versione è stata modificata: nuova pagina Casa con card per area, tessere quadrate, pagine di dettaglio per piano, pagina Clima, meteo in italiano e configurazione della casa di Diana.

Distribuita con la stessa licenza dell'originale (vedi `LICENSE`): uso libero e non commerciale, con attribuzione all'autore.
