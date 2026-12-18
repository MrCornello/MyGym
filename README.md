# MyGym

Træningsapp (PWA) til iPhone: én muskelgruppe om dagen, med opvarmning i form af udstrækning først.

- 6 muskelgrupper i fast rækkefølge: bryst, ryg, ben, skuldre, arme, core. Næste gruppe kommer automatisk efter hver gennemført træning.
- Opvarmning: 3 udstrækninger for dagens muskelgruppe skal markeres som udført, før træningen kan starte.
- 4 øvelser pr. gruppe med kropsvægt eller håndvægte, 3 sæt hver, med log af gentagelser og kg.
- Animerede teknikfigurer, trin-for-trin instruktioner og muskelkort for hver øvelse.
- Streak: dage i træk med en gennemført træning.
- En træning i gang gemmes og kan genoptages, hvis appen lukkes.
- Alle data gemmes lokalt på telefonen.

## Udvikling

```bash
npm install
npm run dev
```

## Udgivelse

Hver push til `main` bygger og udgiver appen på GitHub Pages via `.github/workflows/deploy.yml`.
Første gang: i repoet på GitHub, gå til Settings → Pages og vælg **GitHub Actions** som kilde.

Åbn siden i Safari på iPhone, tryk Del → Føj til hjemmeskærm.

## Øvelsesdata

Øvelser og instruktioner er udvalgt fra [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain, se `src/data/free-exercise-db-LICENSE.txt`). Billederne fra den database bruges ikke, da deres ophavsret er uklar.
Instruktionerne er ikke fagligt kontrolleret. Få en fysioterapeut eller træner til at gennemgå dem.
