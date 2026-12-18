# MyGym

Træningsapp (PWA) til iPhone med tre træningsdage på skift og opvarmning i form af udstrækning først.

- Tre dage i fast rækkefølge: bryst & triceps → ryg & biceps → skuldre & ben. Næste dag kommer automatisk efter hver gennemført træning.
- Opvarmning: 3 udstrækninger for dagens muskler skal markeres som udført, før træningen kan starte.
- 5 øvelser pr. dag (3 for den store muskel, 2 for den lille) plus 1 core-øvelse til sidst, med kropsvægt eller håndvægte, 3 sæt hver, med log af gentagelser og kg.
- Animerede teknikfigurer, trin-for-trin instruktioner og muskelkort for hver øvelse.
- Profil: erfaring (antal sæt og lettere varianter), mål (gentagelser og pauser), højde, vægt og bygning (former 3D-kroppen, vægtlog) samt skader. Øvelser der belaster et skadet område, skiftes til en skånsom variant eller springes over.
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
