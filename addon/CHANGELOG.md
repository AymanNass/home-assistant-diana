# Changelog

## 1.0.1

**Correzione dell'installazione**

- Corretto `addon/config.yaml`: il testo della porta conteneva dei due punti non validi in YAML, quindi Home Assistant non vedeva l'app nello store.

## 1.0.0

**Prima versione per la casa di Diana e Lorenzo**

- Pagina **Casa** con una card per ogni area: Ingresso (cancello e "Spegni luci"), Taverna, Piano terra, Piano sopra, Giardino e Clima. Le tessere sono quadrate e della stessa misura; quelle accese si illuminano.
- **Spegni luci** spegne tutte le luci della casa e mostra per qualche secondo "Annulla" per riaccendere le stesse.
- Ogni area ha un interruttore **Tutte le luci** e una pagina di dettaglio (luci, irrigazione, sensori del giardino, frigorifero).
- **Clima**: temperatura in casa, temperatura desiderata regolabile, modalità del termostato, acqua calda e temperatura esterna. La pagina **Caldaia** mostra il dettaglio completo.
- **Frigorifero**: temperature frigo e freezer, porta, Express cool ed Express mode.
- Meteo in italiano. Nessuna foto: i colori e le icone indicano l'area.
- Basata su [Dynamic HA Dashboard](https://github.com/jvenuto80/Dynamic-HA-Dashboard) di Jeff Venuto, modificata per questa casa.
