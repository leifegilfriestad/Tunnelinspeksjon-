Mobilapp – Tunnelinspeksjon
En offline-app (PWA) for å registrere funn på telefonen under inspeksjonen.
Funn og bilder lagres bare på telefonen og virker uten dekning, også bak hvelv.
Når du er ferdig, eksporterer du en zip-fil som du importerer i generatoren på PC-en.
Legg appen på nett (én gang): GitHub Pages
Appen må ligge på en nettside med https for at Android skal kunne installere den og
kjøre den uten nett.
Logg inn på github.com og velg New repository. Gi det et navn, for eksempel `tunnelinspeksjon`.
Velg Public (GitHub Pages er gratis for offentlige repo).
Velg uploading an existing file og dra inn alle filene i denne mappen
(`index.html`, `app.js`, `zip.js`, `kodeverk.js`, `sw.js`, `manifest.webmanifest`
og ikonene). Velg Commit changes.
Gå til Settings → Pages. Under Branch velger du `main` og `/ (root)`, og så Save.
Etter et par minutter ligger appen på `https://<brukernavn>.github.io/tunnelinspeksjon/`.
Appen inneholder ingen registreringer. Disse ligger bare på telefonen og blir aldri
lastet opp til GitHub.
Installer på Android
Åpne adressen i Chrome på telefonen, mens du har dekning.
Velg menyen ⋮ → Installer app (eller Legg til på startskjermen).
Åpne appen fra startskjermen én gang mens du har nett. Etter det virker den uten dekning.
I felt
+ Ny inspeksjon: tunnelnavn, profilnummer, retning for stigende profilnummer og deg selv
som deltaker (rolle ingeniørgeolog eller bergteknisk).
+ Nytt funn:
Profilnummer: skriv inn, eller juster med −10 / −1 / +1 / +10.
Sone: trykk på tunnelprofilet (VV, VH, HH, HV).
Skadekode: trykk på kodene. B1 viser rustgrad A–E.
Tilstandsgrad: de fire store knappene. TG 3 ber deg bekrefte at oppdragsgiver er varslet.
Foto: «Ta bilde» åpner kameraet. Bildene skaleres ned og lagres i appen.
Beskrivelse: bruk mikrofonen på tastaturet for å diktere.
Under «Flere detaljer» finner du mål, tiltak, frist og prøvetaking.
Lagre + nytt lagrer funnet og åpner et nytt med samme profilnummer, så du kan gå videre langs tunnelen.
Tilbakeknappen på telefonen fungerer som normalt. Spør appen om du vil lagre, har du ulagrede endringer.
Strekninger: bart berg, sikret berg, hvelv, og strekninger som ikke kunne inspiseres.
Info: tunnel, deltakere og HMS-sjekkliste (SJA osv.).
Send til PC
Velg Eksport → Lag og del eksportfil. Telefonen lager en zip-fil (`inspeksjon.json` + `bilder/`)
og åpner delingsmenyen, der du kan velge e-post, Teams, OneDrive osv.
På PC-en importerer du den på én av disse måtene:
i generatoren: knappen ⇩ Importer fra mobil øverst, eller
på kommandolinjen: `py -3.12 -m tunnelinspeksjon --importer "Testtunnelen 2026 mobil 2026-12-10.zip"`
Finnes prosjektet fra før på PC-en (samme navn), slås dataene sammen. Funn og strekninger
fra mobilen legges til eller oppdateres, og felt som er utfylt på PC-en beholdes.
Du kan også åpne en eksportfil eller `inspeksjon.json` på telefonen (Importer fra PC
på startsiden), for eksempel for å ha med forrige inspeksjon.
Viktig
Data ligger bare på telefonen. Eksporter jevnlig. Sletter du nettleserdata for siden,
eller avinstallerer appen, forsvinner registreringene.
Har du endret kodeverket i `tunnelinspeksjon/kodeverk.py`? Kjør
`py -3.12 -m tunnelinspeksjon.mobil` for å lage `kodeverk.js` på nytt. Øk deretter `VERSJON`
i `sw.js` og last opp filene på nytt. Telefonen tilbyr da oppdatering.
Du kan forhåndsvise appen på PC-en: start generatoren og åpne http://127.0.0.1:5057/mobil/
