# Start her – Deskline

## 1. Slik starter du på PC-en din (Windows)

1. Pakk ut ZIP-filen på skrivebordet.
2. Installer .NET SDK 10 og Node.js 24 hvis de ikke allerede er installert. Sjekk i CMD:
   ```cmd
   dotnet --version
   node --version
   npm --version
   ```
3. Åpne Deskline-mappen i Filutforsker. Dobbeltklikk `start-api.cmd`.
4. Vent til API-et viser at det lytter på http://localhost:5090.
5. Åpne `start-client.cmd`. Første gang installeres avhengigheter.
6. Åpne http://localhost:5173 i nettleseren. Velg Administrator for å teste hele systemet.
7. Prøv å opprette en sak, tildele den til Jamie Reed, endre status og skrive kommentar. Logg ut og logg inn som Requester for å se forskjellen.

Database: SQLite opprettes automatisk. For PostgreSQL og Docker, se README.md.

## 2. Last opp til GitHub

Opprett et nytt repository på https://github.com/new med navnet `Deskline-IT-Helpdesk`. Bruk Private først. Ikke legg til README eller .gitignore på GitHub; de følger allerede med prosjektet.

Åpne CMD i den utpakkede Deskline-mappen (skriv cmd i adressefeltet i Filutforsker).

```cmd
git init
git branch -M main
git add .
git status
git commit -m "Initial Deskline helpdesk portfolio project"
git remote add origin https://github.com/muneer273/Deskline-IT-Helpdesk.git
git push -u origin main
```

Kontroller at .env, databasefilene, node_modules, bin og obj ikke er med. Husk at prosjektet inneholder demo-kontoer og må ikke brukes som et offentlig produksjonssystem. Når du har gjennomgått koden, testet den selv og sjekket at alt kan publiseres, kan du gjøre repository Public og feste det på GitHub-profilen.

## 3. Hvordan bruke prosjektet i CV-en

Når du har kjørt, forstått og jobbet videre med prosjektet, kan du bruke en formulering som:

**Deskline – IT Helpdesk Management System (porteføljeprosjekt)**  
Fullstack-applikasjon for registrering, tildeling og oppfølging av IT-supportsaker, med rollebasert tilgang, REST API, relasjonsdatabase og automatiserte tester. Utviklet og videreutviklet med AI-assistanse.  
**Teknologier:** C#, ASP.NET Core, React, TypeScript, EF Core, SQLite/PostgreSQL, JWT, xUnit, Playwright, Docker og GitHub Actions.

Legg til din faktiske GitHub-lenke etter opplasting, og beskriv dine egne endringer og bidrag ærlig.

## 4. Forbered deg til intervju

- Forklar forskjellen mellom frontend og backend.
- Forklar hvordan en POST-forespørsel oppretter en sak i databasen.
- Vis relasjonen mellom DeskUser, Ticket og TicketComment.
- Forklar hva JWT er og hvorfor tilgang må sjekkes på serveren.
- Vis en xUnit-test og en Playwright-test.
- Beskriv hva du selv har endret, hva du har lært, og hva du ville forbedret for et produksjonssystem.

En god egen forbedring er å legge til SLA-frister, manuell bekreftelse av e-post eller statistikk for gjennomsnittlig løsningstid. Start med å forstå dagens kode før du legger til nye funksjoner.
