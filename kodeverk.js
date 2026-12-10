// Generert fra tunnelinspeksjon/kodeverk.py – ikke rediger her
const KV = {
 "skadegrupper": {
  "F": "Berg",
  "S": "Sprøytebetong",
  "B": "Bolter",
  "M": "Mangler / hvelv"
 },
 "skadekoder": {
  "F1": "Nedfall av berg, volum < 0,3 m³",
  "F2": "Nedfall av berg, volum > 0,3 m³",
  "F3": "Avløste blokker",
  "F4": "Bom (hult) berg",
  "F5": "Avskalling / bergslag",
  "F6": "Utpressing (svelleleire, alunskifer, bergspenninger)",
  "F7": "Vanndrypp, fukt, vanninntrengning (berg)",
  "F8": "Iskjøving (berg)",
  "S1": "Nedfall av sprøytebetong",
  "S2": "Riss i sprøytebetong",
  "S3": "Gjennomgående sprekker i sprøytebetong",
  "S4": "Bom sprøytebetong",
  "S5": "Avskalling av sprøytebetong",
  "S6": "Utpressing av sprøytebetong",
  "S7": "Vanndrypp, fukt, vanninntrengning (sprøytebetong)",
  "S8": "Iskjøving (sprøytebetong)",
  "S9": "Nedbrytning av sprøytebetong (vannkjemi, bakterier)",
  "B1": "Korrosjon på bolt (angi rustgrad A–E)",
  "B2": "Vrakbolt",
  "B3": "Utpressing av bolt",
  "B4": "Deformasjon av skive, mutter eller halvkule",
  "M1": "Manglende / ikke utført bergsikring",
  "M2": "Mangler ved utført sikring / utførelsesfeil",
  "M3": "Manglende vedlikeholdsrensk",
  "M4": "Skader på vann- og frostsikringshvelv eller sikringsstøp"
 },
 "rustgrader": {
  "A": "Misfarging uten korrosjonsprodukter",
  "B": "Delvis overflatekorrosjon, vabler i pulverlakk",
  "C": "Dekkende overflatekorrosjon, lite beskyttelse igjen",
  "D": "Dyptgående korrosjon, styrke betydelig redusert eller tapt",
  "E": "Groptæring"
 },
 "tilstandsgrader": {
  "0": {
   "navn": "Ingen skader eller endringer",
   "oppfolging": "Ingen tiltak.",
   "farge": "#2e7d32"
  },
  "1": {
   "navn": "Svake skader / endringer",
   "oppfolging": "Kontrolleres ved neste hovedinspeksjon (5 år). Krever ikke ingeniørgeolog.",
   "farge": "#f9a825"
  },
  "2": {
   "navn": "Middels kraftige skader / endringer",
   "oppfolging": "Følges opp. Ingeniørgeolog fastsetter intervall og behov for spesialinspeksjon.",
   "farge": "#ef6c00"
  },
  "3": {
   "navn": "Kraftige skader, inkl. sammenbrudd og funksjonssvikt",
   "oppfolging": "Tiltak igangsettes snarest.",
   "farge": "#c62828"
  }
 },
 "oppfolging": {
  "hurtig": "Anbefalt hurtig tiltak eller spesialinspeksjon",
  "1-5ar": "Bør følges opp (1–5 år)",
  "neste": "Kontrolleres ved neste hovedinspeksjon",
  "ingen": "Ingen tiltak"
 },
 "tiltakstyper": [
  "Rensk",
  "Bolting / ettersikring",
  "Sprøytebetong (ny / reparasjon)",
  "Utskifting av bolt",
  "Reparasjon av hvelv",
  "Lokal rivning av hvelv for inspeksjon",
  "Overvåking (gips, konvergens, kamera)",
  "Økt inspeksjonsfrekvens",
  "Spesialinspeksjon",
  "Prøvetaking (svelletest / ødometer)",
  "Vannhåndtering / drenering",
  "Isrensk / frostsikring",
  "Annet"
 ],
 "soner": {
  "VV": "Venstre vegg",
  "VH": "Venstre heng / vederlag",
  "HH": "Høyre heng / vederlag",
  "HV": "Høyre vegg"
 },
 "strekningstyper": {
  "bart": "Bart berg",
  "sikret": "Sikret berg (bolter / sprøytebetong)",
  "hvelv": "Vann- og frostsikringshvelv",
  "stop": "Full utstøping / sikringsstøp",
  "portal": "Portal / betongutstøping ved påhugg"
 },
 "hvelvtyper": [
  "Betongelementer",
  "PE-skum med fiberarmert sprøytebetong",
  "PE-skum med nettarmert sprøytebetong",
  "Sprøytebetong på membran",
  "Støp (plasstøpt)",
  "Lett hvelv – platehvelv",
  "Lett hvelv – tunnelduk",
  "Lett hvelv – sandwichplast",
  "Kombinert hvelv",
  "Annet / ukjent"
 ],
 "hvelvmontasje": {
  "knol": "Montert på knøl (inspiseres fra trafikkrommet)",
  "profil": "Montert i profil (inspiseres bak hvelv)",
  "": "Ikke relevant"
 },
 "metoder": [
  "Visuelt fra trafikkrommet (lift/korg)",
  "Visuelt bak hvelv",
  "Rensk / bank med hammer",
  "Teleskopstang med kamera",
  "Fjernstyrt robot med kamera",
  "Laserskanning",
  "Foto / video"
 ],
 "inspeksjonstyper": {
  "hovedinspeksjon": "Hovedinspeksjon (minst hvert 5. år)",
  "forste": "Første inspeksjon / kartlegging av udokumentert tunnel",
  "spesial": "Spesialinspeksjon",
  "arlig": "Årlig inspeksjon (der registrering/vurdering mangler)",
  "akutt": "Akutt inspeksjon"
 },
 "roller": {
  "ingeniorgeolog": "Ingeniørgeolog",
  "bergteknisk": "Person med bergteknisk kompetanse",
  "annet": "Annet personell"
 },
 "grunnlag": [
  "Teknisk sluttrapport / geologisk sluttrapport",
  "Tidligere inspeksjonsrapporter (inkl. adkomst bak hvelv)",
  "Dokumentasjon av reparasjoner og utbedringer",
  "Foto eller laserskanning av vegger og heng",
  "Oversikt over berg, sikret berg og hvelvtype med stedsangivelse",
  "Antall og plassering av inspeksjonsluker",
  "Registreringer i Novapoint Tunnel",
  "Data fra PLANIA"
 ],
 "hms": [
  "Sikker jobb-analyse (SJA) utført og signert av alle før oppstart",
  "Tunnelvask vurdert før inspeksjon",
  "Bekreftet at elektrisk anlegg er uten berøringsfare",
  "Fallsikring ved stigebruk over 2 m",
  "Minst to personer i tunnel (bak hvelv: minst tre inne og én vakt ute)",
  "Samband vurdert (mobiltelefon ikke tilstrekkelig bak hvelv)",
  "Bærbar gassmåler bak hvelv / radon vurdert",
  "Tunnel stengt ved inspeksjon bak hvelv",
  "Ingen klatring på lette hvelv",
  "Beredskap for funn av sprengstoffrester",
  "Tilkomstutstyr kontrollert (årlig kontroll)"
 ]
};
