# Vraagkwaliteit — modules 05–08

**Bereik:** alle 121 single/multi-oefenvragen, 38 checkpointvragen en 32 aanvullende lesactiviteiten uit de onveranderde `course-before.json` zijn beoordeeld (191 items). Numerieke invoervragen, proefexamens en andere modules vallen buiten dit deelwerk.

**Wijzigingen:** 173 volledige itemvervangingen in `m05-m08-patch.json`. Elk pad bevat het exacte oude en nieuwe object. Antwoordindices, optieaantal/-volgorde, juistheidsmarkeringen, IDs, families, leskoppeling, toetstermen en bron-IDs zijn behouden. Het gedeelde cursusbestand is niet aangepast.

## Beoordelingsprincipes

De onjuiste opties zijn gebaseerd op nabije verwarringen: toetsinkomen versus woningwaarde, rente versus aflossing, verzekerde som versus schade, AVB versus BAV, WGA versus IVA, grondslag versus uitkeringsbedrag, acceptatie versus ontvangst, schuld/risicoaansprakelijkheid en een juiste handeling op het verkeerde moment. Alle alternatieven beantwoorden dezelfde vraag. Gedeelde voorwaarden staan zo veel mogelijk in de vraag. Feedback benoemt het feit dat de keuze beslist en de denkfout in afleiders. Langste en kortste antwoord zijn diagnostieken; teksten zijn niet met irrelevante woorden op lengte gebracht.

## Inhoudelijke verduidelijking

Bij `m07-l4-q2` en `m07-l4-uitkering-sort` is “herstel is nog mogelijk” vervangen door een expliciet niet-duurzame UWV-beoordeling. Een geringe herstelkans sluit duurzaamheid niet op zichzelf uit. De bestaande WGA-sleutel blijft hierdoor juist. [UWV — IVA](https://www.uwv.nl/nl/wia/iva) noemt dat de geringe resterende verdiencapaciteit in de toekomst bijna zeker zo moet blijven; de juridische duurzaamheidseis is niet hetzelfde als iedere herstelmogelijkheid uitsluiten. De referentiedatum van de cursus blijft 1 januari 2026.

De uitleg in `m07-l4` zelf valt buiten deze itempatch. Root heeft de hoofdtekst en het voorbeeld tegen UWV gecontroleerd en neemt dezelfde expliciete niet-duurzame beoordeling mee in de afzonderlijke `lessons-patch.json`. Overige jaarbedragen, fiscale grenzen, dagen-/maandtermijnen en numerieke sleutels zijn niet herzien.

## Lengtesignalen

Bij gelijke lengte wordt de trefkans gelijk verdeeld over de gelijke opties. Bij multi-select wordt gekeken naar de kans om precies de juiste set te krijgen door de k langste/k kortste te kiezen, met willekeurige keuze binnen een grens-tie. Dit is een controle op taalpatronen, geen inhoudelijke kwaliteitsmaat.

| Groep | n | Willekeurige keuze | Langst tekens vóór → na | Kortst tekens vóór → na | Langst woorden vóór → na | Kortst woorden vóór → na |
| --- | ---: | ---: | --- | --- | --- | --- |
| practice single | 78 | 26.9% | 66.7% → 35.4% | 10.3% → 13.1% | 55.4% → 24.3% | 14.2% → 21.3% |
| checkpoint | 38 | 27.2% | 75.9% → 28.3% | 11.8% → 11.2% | 65.1% → 25.2% | 13.4% → 28.3% |
| practice multi | 43 | 17.7% | 22.1% → 25.6% | 9.3% → 7.0% | 27.9% → 17.8% | 15.5% → 12.4% |
| dilemma | 9 | 33.3% | 100.0% → 33.3% | 0.0% → 22.2% | 100.0% → 22.2% | 0.0% → 27.8% |

De definitieve deelset is tevens doorgerekend met het gedeelde `scripts/audit-wft-questions.mjs`: **nul groepssignalen** bij n ≥ 20 en meer dan 10 procentpunten voordeel boven willekeurig kiezen. Het afzonderlijke auditresultaat staat in `m05-m08-audit.json`. De resterende lengte-uitbijter is `m07-cp-q2`: CIZ is een kortere instantienaam dan zorgkantoor, gemeente en zorgverzekeraar. Die namen zijn niet kunstmatig opgevuld.

De negen dilemma’s hebben vanuit het bronbestand allemaal B als goede optie. Dit bestaande positiepatroon is behouden vanwege de instructie om optievolgorde en beoordelingssleutels ongewijzigd te laten; de lengtecontrole lost dat afzonderlijke patroon niet op.

## Volledige itemcontrole

| Item | Resultaat | Concrete begripsverwarring / beoordeling |
| --- | --- | --- |
| `m05-l1-q1` | Gewijzigd | Alle alternatieven combineren dezelfde twee juridische rollen; verwisseling van zekerheidsrecht en geldstroom vervangt de ongerelateerde notaris/eigendomsafleiders. |
| `m05-l1-q2` | Gewijzigd | Parallelle alternatieven over rechtsgevolg, document en moment; veelvoorkomende verwarring tussen contract en goederenrechtelijke levering blijft inhoudelijk toetsbaar. |
| `m05-l1-q3` | Gewijzigd | Afleiders betreffen juridische hypotheekbegrippen en onderscheiden kredietfunctie, gedekte vorderingen en rang; aflosvorm en ontbrekend zekerheidsrecht verwijderd. |
| `m05-l1-r1` | Behouden | Behouden: fiets-/kentekenregistratie tegenover goederenrechtelijke inschrijving zijn reële begripsverwarringen; twee korte juiste en twee langere onjuiste voorbeelden zonder antwoord-only voorbehoud. |
| `m05-l2-q2` | Gewijzigd | Alle antwoorden berekenen nu hetzelfde gevraagde waarde-effect; aannames over kredietacceptatie en onmiddellijke uitvoering verwijderd. |
| `m05-l2-r2` | Gewijzigd | Plausibele bewijs- en waarderingsfouten vervangen “hoogste bedrag kiezen”; alle opties zijn concrete dossierstappen. |
| `m05-l3-q2` | Gewijzigd | De keuzes verschillen in timing en methode van dezelfde inkomenstoets, niet in absurde ontkenningen van kredietregels. |
| `m05-l3-q3` | Gewijzigd | Alle opties geven even concrete toetsuitleg; netto/bruto, bedrag/lasten en register/declaratie zijn de misvattingen. |
| `m05-l3-r2` | Gewijzigd | Alle alternatieven zijn conclusies uit dezelfde twee grensbedragen; afleider A blijft als voldoende-voorwaarde fout door aangescherpte vraag. |
| `m05-l4-q2` | Gewijzigd | Homogene bedragen toetsen termijn versus rente versus aflossing; inhoudelijk plausibele halve-termijnfout vervangt “schuld blijft gelijk”. |
| `m05-l4-q3` | Gewijzigd | Absoluut “nooit aftrek” vervangen door verwarring tussen renteherziening en verlies van overgangsrecht; alle opties behandelen aflossing of fiscale gevolgen. |
| `m05-l4-r2` | Gewijzigd | Alle antwoorden gaan over dezelfde schuld, beleggingswaarde en timing; onrealistische zekerheidsgarantie naar concretere verwarring over huidige en eindwaarde. |
| `m05-l5-q2` | Gewijzigd | Dezelfde tarief-/zekerheidsafweging in alle opties; de gezamenlijke marktkwalificatie staat in de vraag zodat een voorbehoud de sleutel niet verraadt. |
| `m05-l5-q3` | Gewijzigd | Kleur/merk en gegarandeerde voorspelling vervangen door relevante maar verkeerd gebruikte financiële grootheden. |
| `m05-l5-r2` | Gewijzigd | Vier servicegerichte handelingen; fout zit in te vroeg aanbevelen of eigen adviesrol aannemen, niet in klant afwijzen. |
| `m05-l6-q2` | Gewijzigd | De afleiders verwarren ieder één relevant gegeven met een toereikende grond of een beslisbevoegde partij. |
| `m05-l6-q3` | Gewijzigd | Energie-bestedingsvoorwaarde en samenloop met inkomenstoets vervangen karikaturale vrijstellingen; grenzen zelf blijven ongewijzigd. |
| `m05-l6-r2` | Gewijzigd | Alle alternatieven gebruiken echte bedragen uit de casus met verschillende toetslogica; administratieve vervalsing verwijderd. |
| `m06-l1-q1` | Gewijzigd | Onderscheid tussen verzekerde onzekerheid over uitkeringsmoment/premieduur, koopkrachtrisico van een vaste som en insolventierisico van de verzekeraar. |
| `m06-l1-q2` | Gewijzigd | Alle koppelingen zijn vergelijkbaar geformuleerd; onjuiste financiële functie van rechtsbijstand blijft een concrete misvatting zonder “automatisch”. |
| `m06-l1-r1` | Gewijzigd | Afleiders gebruiken echte risicogrootheden maar verwarren verwachting met maximale last of zetten de beoordeling in de verkeerde volgorde. |
| `m06-l1-r2` | Gewijzigd | Parallelle kenmerken; de afleider toetst verwarring met individueel sparen in plaats van een absurde premieterugbetalingsplicht. |
| `m06-l2-q1` | Gewijzigd | Drie uitkomsten van dezelfde schadeberekening; ongerelateerde optelling van historische premies verwijderd. |
| `m06-l2-q2` | Gewijzigd | Alle alternatieven zijn waardedefinities; “markt minus grond” is een realistische verfijning van de foutieve gelijkstelling aan verkoopwaarde. |
| `m06-l2-r1` | Gewijzigd | Alle afleiders betreffen gevolgen van een echte voortaxatie, niet de onwaarschijnlijke stelling dat een willekeurig bedrag een deskundigentaxatie is. |
| `m06-l2-r2` | Gewijzigd | Ongelijke formulering “is juist/nuttige correctie” weggehaald; alle vier zijn inhoudelijke polisregels met natura- en waarderingsmisvattingen. |
| `m06-l3-q1` | Gewijzigd | Plausibele maar onvolledige inventarisaties tegenover een controle van de drie belangen; automatische dubbele verzekering verwijderd. |
| `m06-l3-q2` | Gewijzigd | Alle alternatieven zijn concrete beoordelingsvragen; de afleider maakt een specifieke allrisk/slijtagefout. |
| `m06-l3-r1` | Gewijzigd | Eigendoms-/bevestigingsheuristieken vervangen ongerelateerde afleiders; de juiste route blijft onderzoek van huurdersbelang. |
| `m06-l3-r2` | Gewijzigd | Werkelijke actualiseringsmethoden worden vergeleken; de fout betreft gebruik van index/marktwaarde voor gewijzigde verzekerde belangen. |
| `m06-l4-q1` | Gewijzigd | Drie nauw verwante voertuigdekkingkeuzes in plaats van AVP en annulering; onderscheid casco-omvang en WA-limiet. |
| `m06-l4-q2` | Gewijzigd | De caravan-afleider is een specifieke afbakeningsfout; alle alternatieven beschrijven vergelijkbare controlehandelingen. |
| `m06-l4-r1` | Gewijzigd | Drie relevante reisverzekeringsfuncties vervangen inboedel en veranderde reiszin. |
| `m06-l4-r2` | Gewijzigd | Geloofwaardige verwarring tussen rubrieken, hulp en vervanging vervangt wereldwijde onbeperkte dekking. |
| `m06-l5-q1` | Gewijzigd | Drie verwante aansprakelijkheidsvormen, alle op hetzelfde abstractieniveau. |
| `m06-l5-q2` | Gewijzigd | De onjuiste koppeling tussen claimafhandeling en juridische aansprakelijkheid is concreter dan elke ontvangen rekening als bewijs zien. |
| `m06-l5-q3` | Gewijzigd | Alle alternatieven verdelen aansprakelijkheid tussen dezelfde personen; leeftijdsgrens en schuld-/risicoaansprakelijkheid zijn de echte verwarringen. |
| `m06-l5-r1` | Gewijzigd | Drie zakelijke productfuncties met reële verwarringskans; privé-inboedel en WAM verwijderd. |
| `m06-l5-r2` | Gewijzigd | Leeftijdsregime, disculpatie en verzekeringsplicht zijn nu de concrete keuzen, in vergelijkbare formulering. |
| `m06-l6-q1` | Gewijzigd | Drie geloofwaardige ingangsdata voor dezelfde verplichting; geen algemeen vrijstellingspraatje. |
| `m06-l6-q2` | Gewijzigd | Alle uitspraken beschrijven reikwijdte van WAM en eigen schade; de onjuiste optie bevat geen “altijd volledig”-cue. |
| `m06-l6-q3` | Gewijzigd | Drie verschillende rechtsgevolgen van dezelfde naregeling; onbeperkte casco/pechhulp-afleider verwijderd. |
| `m06-l6-r1` | Gewijzigd | Alle opties betreffen onderbouwing van dezelfde claim; verkeerde bewijsfunctie vervangt fietsers en gegarandeerde krasdekking. |
| `m06-l6-r2` | Gewijzigd | De fout is het samenvoegen van twee juridische verhoudingen; geen absurde “iedere betaling altijd” formulering. |
| `m06-l7-q1` | Gewijzigd | Hoedanigheid en productfunctie vormen de afleiders; motorrijtuigenrecht verwijderd. |
| `m06-l7-q2` | Gewijzigd | Een concrete tijdlijnfout vervangt de irreële garantie dat iedere rechtszaak wordt gewonnen. |
| `m06-l7-r1` | Gewijzigd | Plausibele verkeerde hoedanigheid en onjuiste volgorde vervangen de betaling uit AVP. |
| `m06-l7-r2` | Gewijzigd | Vier opties behandelen dezelfde drempel/keuze-samenloop zonder het juiste antwoord met exclusieve caveats op te blazen. |
| `m06-l8-q2` | Gewijzigd | Verwarring tussen portefeuillegrootte, correlatie en individuele schade vervangt exacte jaargarantie en volledig onafhankelijke buurgebouwen. |
| `m06-l8-q3` | Gewijzigd | Drie inhoudelijk verwante balansfuncties in plaats van vrije winst en overbodige informatie. |
| `m06-l8-r1` | Gewijzigd | Alternatieven verwarren echt bestaande beschermingsinstrumenten en hun boekhoudkundige functie, zonder winstkarikatuur. |
| `m06-l8-r2` | Gewijzigd | Uitvoering van aanvullend pensioen onderscheiden van uitvoering van de wettelijke AOW door de SVB; administreren, beleggen en uitkeren als samenhangende fondstaken. |
| `m07-l1-q1` | Gewijzigd | Alle alternatieven behandelen voortzetting van dezelfde verzekering; nationaliteit en onmiddellijke AOW-uitkering vervangen door arbeids-/woonkringverwarring. |
| `m07-l1-q2` | Gewijzigd | Vier homogene stelselindelingen met herkenbare kring-/financieringsverwarring. |
| `m07-l1-q3` | Gewijzigd | Professioneel denkbare maar verkeerde instanties/volgordes vervangen de extreme volledige vrijstelling en WAM-beloften. |
| `m07-l1-r1` | Gewijzigd | Alle opties zijn werkelijke sociale verzekeringen; het onderscheid volks-/werknemersverzekering wordt inhoudelijk getoetst. |
| `m07-l1-r2` | Gewijzigd | Vier parallelle stelselclassificaties met financiering als verkeerde afleidingsregel. |
| `m07-l2-q1` | Gewijzigd | Vier echte zorgloketten vervangen UWV, pensioenfonds en AOW. |
| `m07-l2-q2` | Gewijzigd | Alle alternatieven zijn bevoegde zorginstanties met een andere taak; geen adviseur of werkgever als absurde beslisser. |
| `m07-l2-q3` | Gewijzigd | Werkelijke leeftijd-/locatieheuristieken vervangen de aanvullende-polisafleider en absolute Wlz-uitsluiting. |
| `m07-l2-r1` | Gewijzigd | Vier plausibele dossierconversieroutes; nieuwe AWBZ-polis en pensioenfonds verwijderd. |
| `m07-l2-r2` | Gewijzigd | Alle opties verklaren samenloop van dezelfde zorgvragen; ongerelateerde ziekenhuis/particuliere claims verwijderd. |
| `m07-l3-q1` | Gewijzigd | Vier combinaties van basis/aanvullende acceptatie zonder leeftijds- of overbodige-basispolisafleider. |
| `m07-l3-q3` | Gewijzigd | De financierings- en verwijzingsmisvattingen blijven concreet, zonder “precies hetzelfde bedrag” of “alle vervolgzorg”. |
| `m07-l3-r2` | Gewijzigd | Vier relevante dekkingscontroles met verkeerde beslisregels; afstand en ongevallenverzekering verwijderd. |
| `m07-l4-q2` | Gewijzigd | Vier werkelijke arbeidsongeschiktheidsregelingen; de duurzaamheid is in de casus expliciet gemaakt omdat een geringe herstelkans op zichzelf IVA niet uitsluit. |
| `m07-l4-q3` | Gewijzigd | Dekking van omzet en verloop van echte WW-percentages zijn de afleiders; geen 100%-loonbelofte. |
| `m07-l4-r2` | Gewijzigd | Vier geloofwaardige stelsels van aanvulling; nul loon, volledige betaling en zorgverzekeraar verwijderd. |
| `m07-l5-q1` | Gewijzigd | Vier inhoudelijk belangrijke AOV-kenmerken; digitale polis, incassodatum en merknaam verwijderd. |
| `m07-l5-q2` | Gewijzigd | Onderwerp versus uitkeringsgrondslag is in alle alternatieven het onderscheid; absoluut kapitaal ineens verwijderd. |
| `m07-l5-r1` | Gewijzigd | Vier nabije inkomens-/invaliditeitsdekkingen; zorg en inboedel vervangen door reële WIA-aanvullingen. |
| `m07-l6-q2` | Gewijzigd | Vier verklaringen van risicoverdeling bij een termijnuitkering; geen verdwijning van levensuitgaven. |
| `m07-l6-q3` | Gewijzigd | Productstatus versus persoonlijke fiscale ruimte en beheer versus risico-overdracht zijn de concrete afleiders. |
| `m07-l6-r2` | Gewijzigd | Vier mogelijke betalingsconstructies rond hetzelfde kapitaal; automatische verdubbeling en juridische onmogelijkheid verwijderd. |
| `m07-l7-q1` | Gewijzigd | Alle opties toetsen echte Anw-voorwaarden en hun samenhang; AOW en ORV-omzetting verwijderd. |
| `m07-l7-q3` | Gewijzigd | Risicodekking versus opbouw en uitvaartkosten versus inkomensgat vervangen onbeperkte automatische voortzetting. |
| `m07-l7-r1` | Gewijzigd | Vier verwarringen over duur, bedrag en afloopprestatie; onmogelijke einddatum en alle premie terug verwijderd. |
| `m07-l7-r2` | Gewijzigd | Alle vragen zijn financiële inventarisatievragen; het onderscheid is welke grootheid de genoemde inkomensbehoefte verheldert. |
| `m07-l8-q1` | Gewijzigd | Vier pensioengrondslagen vervangen ORV, bankspaarrekening en WAO. |
| `m07-l8-q3` | Gewijzigd | Vergelijkbare uitspraken over echte kenmerken; het juiste antwoord is niet het enige met een product- en risicovoorbehoud. |
| `m07-l8-r2` | Gewijzigd | Drie plausibele maar onjuiste omzettingsregels vervangen vervallen pensioen, 2040 en vrije opname. |
| `m07-l9-q1` | Gewijzigd | Vier pensioenfondstypen, in plaats van SVB en zorgverzekeraar. |
| `m07-l9-q2` | Gewijzigd | De onjuiste opties verwarren bestuurlijke/administratieve bundeling met vermogensgemeenschap; geen automatische verliesgarantie. |
| `m07-l9-q3` | Gewijzigd | Vier professionele uitvoeringsmodellen; vrij opneembare rekening en AOW-afleider verwijderd. |
| `m07-l9-r1` | Gewijzigd | Vergelijkbare toelatings-/vrijstellingsregels; “mailtje beëindigt verplichting” en één-onderneming-afleider verwijderd. |
| `m07-l9-r2` | Gewijzigd | Drie relevante garantie-/inflatiemishandelingen in plaats van leeftijd en algemene instemming. |
| `m08-l1-q1` | Gewijzigd | Parallelle rolcombinaties voor dezelfde personen; losse en evident onvolledige beschrijvingen verwijderd. |
| `m08-l1-q2` | Gewijzigd | Vijf parallelle documentfuncties; het onderscheid betreft afzender en rechtsgevolg, zonder garanties of “automatisch”. |
| `m08-l1-q3` | Gewijzigd | Alle opties zijn werkelijke dossiercontroles maar alleen één controleert instemming met het gewijzigde aanbod. |
| `m08-l1-r1` | Gewijzigd | Vier gevolgen voor de contractuele bevoegdheid; ongerelateerde wijziging van de verzekerde verwijderd. |
| `m08-l1-r2` | Gewijzigd | Alle antwoorden zijn vergelijkbare data; verklarende cues bij twee afleiders en de ongerelateerde schademeldingsdatum verwijderd. |
| `m08-l2-q1` | Gewijzigd | Alle alternatieven behandelen scope, periode en status van dezelfde voorlopige toezegging. |
| `m08-l2-q2` | Gewijzigd | Reële verwarring tussen bevoegdheden/documentstatus vervangt “iedere bemiddelaar elke verzekeraar” en online nooit uitstel. |
| `m08-l2-q3` | Gewijzigd | Vier professioneel gebruikelijke dossierstatussen; afwijzing en onbeperkte dekking vervangen. |
| `m08-l2-r1` | Gewijzigd | Plausibele dossier-/timingkeuzes met te vroege aanname of te late actie; vervalsing van ingangsdatum verwijderd. |
| `m08-l2-r2` | Gewijzigd | Alle opties lijken op gebruikelijke administratieve routes; fout zit in bevoegdheid en volgorde in plaats van vervalste stukken. |
| `m08-l3-q1` | Gewijzigd | Vier concrete interpretaties van de aanvraagvraag; open plek en verwijderen van verzekeraar vervangen. |
| `m08-l3-q3` | Gewijzigd | Alle opties betreffen taak of gevolg van registratie; de fout is bewijskracht of beslisbevoegdheid, niet bindende universele premie. |
| `m08-l3-r1` | Gewijzigd | Werkelijke gevolgen van mededelingsplichtschending worden onderscheiden; willekeurige 50% en alle-premies-als-schade-afleiders verwijderd. |
| `m08-l3-r2` | Gewijzigd | Het evidente privacyverzoek is naar gedeelde context verplaatst; de antwoorden toetsen nu de werkelijke correctieprocedure. |
| `m08-l4-q1` | Gewijzigd | Vier afbakeningsmethoden binnen hetzelfde causaal verband; irrelevante factuurdatum en absolute eigen-gebrekregel verwijderd. |
| `m08-l4-q2` | Gewijzigd | Alle alternatieven leggen een juridische maatstaf uit; onderzoek overslaan en iedere handeling-absolute vervangen door concrete kwalificatiefouten. |
| `m08-l4-r1` | Gewijzigd | Identiteit, strafrecht, aansprakelijkheid en eigen polis zijn nabije juridische routes; merkauto en aantal verzekeringen verwijderd. |
| `m08-l4-r2` | Gewijzigd | Vier serieuze causaliteitsmethoden; de fouten zijn temporeel verband, ouderdom als bewijs en ongefundeerde verdeling. |
| `m08-l5-q2` | Gewijzigd | Plausibele maar onjuiste verdeel-/volgorderegels vervangen verzwijgen voor dubbele betaling en vervallen van alle dekking. |
| `m08-l5-q3` | Gewijzigd | Vier rekenuitkomsten met som/schade en omgekeerde onderverzekeringslogica; winstbonus en volledige afwijzing verwijderd. |
| `m08-l6-q2` | Gewijzigd | Een plausibele fiscale-identificatiefout vervangt de medische voorgeschiedenis; de juiste gegevens zijn vergelijkbaar compact geformuleerd. |
| `m08-l6-q3` | Gewijzigd | Homogene bedragen toetsen het scheiden van risico, kosten en opbouw; belasting en verplichte opbouw bij alle polissen verwijderd. |
| `m08-l7-q1` | Gewijzigd | Vier nabijgelegen telmomenten; de absurde vaste 30-aprildatum is vervangen. |
| `m08-l7-q2` | Gewijzigd | De ene afleider is nu de veelvoorkomende verzending/ontvangstfout; alle controles zijn relevant en parallel. |
| `m08-l7-q3` | Gewijzigd | Vier reële ingangsmodellen; de verkeerde toepassing van vervolgpremieregels is de centrale afleider. |
| `m08-l7-r1` | Gewijzigd | Homogene termijnen toetsen juist het relevante kalender-/productverschil. |
| `m08-l7-r2` | Gewijzigd | Vier interpretaties van betaling en herstel; datumvervalsing en nooit-herleven verwijderd. |
| `m08-l8-q1` | Gewijzigd | Alle alternatieven zijn specifieke reacties op het gewijzigde risico; maandbetaling en eerste-ziekteverval verwijderd. |
| `m08-l8-q2` | Gewijzigd | De afleiders zijn concrete onjuiste conclusies uit een echte clausule of maandpremie, zonder zonder-reden/iedere-claim-absolute. |
| `m08-l8-r1` | Gewijzigd | Alle opties zijn korte juridische restitutiesituaties; de juiste antwoorden dragen niet als enige uitvoerige voorbehouden. |
| `m08-l8-r2` | Gewijzigd | Alle alternatieven beschrijven afbakening tussen dezelfde twee polissen; stoppen met premie betalen en universele directe opzegging verwijderd. |
| `m08-l9-q1` | Gewijzigd | Een plausibele maar te vroege uitkeringsindicatie vervangt een volledige ongecontroleerde uitkeringsbelofte. |
| `m08-l9-q3` | Gewijzigd | Een herleidbaar correctiespoor onderscheiden van overschrijven, een losse notitie zonder actuele status en verwijderen van de oorspronkelijke melding na beoordelaarsgoedkeuring. |
| `m08-l9-r1` | Gewijzigd | Vier herkenbare mutatie-/instemmingsroutes; willekeurige nieuwe naam en algemeen ongeldige verzekeringen verwijderd. |
| `m08-l9-r2` | Gewijzigd | Premiebetaler, erfgenaam en begunstigde zijn plausibele naburige rollen; eerste beller en alle rekeningen sluiten verwijderd. |
| `m05-cp-q1` | Gewijzigd | Alle opties betreffen de verhouding tussen krediet en zekerheid; rente/eigendoms-onzin vervangen door heropname, royement en aanvullende inschrijving. |
| `m05-cp-q2` | Gewijzigd | Vier echte transactiemomenten; allemaal plausibele verwarringen rond eigendomsoverdracht. |
| `m05-cp-q3` | Gewijzigd | De nulafleider vervangen door een foutieve gewogen combinatie; alle antwoorden blijven realistische middelenverschillen. |
| `m05-cp-q4` | Gewijzigd | Jaareenheid- en volgordefouten leveren plausibele maandbedragen op; extreme bedragen uit onvergelijkbare perioden verwijderd. |
| `m05-cp-q5` | Gewijzigd | Alle opties beschrijven exact dezelfde twee componenten, met lineair/annuïtair en gelijke-termijnverwarring als afleiders. |
| `m05-cp-q6` | Gewijzigd | Voorbehoud voor marktverschillen geldt vooraf voor alle opties; alternatieven verschillen in prijs, renterisico en looptijd. |
| `m05-cp-q7` | Gewijzigd | Parallelle combinaties van grondslag, frequentie en grens vervangen ongerelateerde NHG-beloften. |
| `m05-cp-q8` | Gewijzigd | Vier professioneel herkenbare vervolgstappen; toets gaat nu over volgorde en regie, niet over grove onzorgvuldigheid. |
| `m05-l1-zekerheid-sort` | Behouden | Behouden: categorieën betreffen allemaal de omvang van hypotheekzekerheid; concrete lening, heropneembare kredietruimte en toekomstige vorderingen onderscheiden. |
| `m05-l2-waarde-fouten` | Gewijzigd | Onjuiste regels berusten op twee reële rekenfouten: kosten gelijkstellen aan waarde en doelgebonden verruiming gebruiken voor algemene aankoopkosten. |
| `m05-l3-inkomen-stappen` | Gewijzigd | De voorgeschreven jaar-naar-maandroute is nu expliciet; een wiskundig gelijkwaardige alternatieve volgorde wordt niet onbedoeld als algemeen onjuist voorgesteld. |
| `m05-l4-aflossing-sort` | Behouden | Behouden: alle categorieën zijn aflosvormen, uitgangspunten zijn gezamenlijk gegeven; toetst vaste aflossing versus vaste bruto termijn versus eindschuld. |
| `m05-l5-rente-dilemma` | Gewijzigd | Alternatieven tonen begrijpelijke servicekeuzes met te vroege aanbeveling of onvoldoende overdracht; geen absurde “voor iedereen beter”-optie. |
| `m05-l6-nhg-dilemma` | Gewijzigd | Afleiders zijn te vroege maatregelen in een herkenbare hulpverleningsroute, in plaats van onvoorwaardelijke uitkering of volledige ontkenning van NHG-hulp. |
| `m06-c1` | Gewijzigd | Diensten/abonnement/onzeker risico zijn de relevante grenzen; onvoorwaardelijke schenking verwijderd. |
| `m06-c2` | Gewijzigd | Schade, som en sparen als drie verwante financiële principes; terugstorten van premie verwijderd. |
| `m06-c3` | Gewijzigd | Drie echte waarderingsredeneringen; de beste optie mist een antwoord-only uitweiding. |
| `m06-c4` | Gewijzigd | Reële afbakeningen van dezelfde drie objecten vervangen alle-inboedel en grondwaarde. |
| `m06-c5` | Gewijzigd | Homogene zakelijke productkeuze in plaats van privédekking en WAM. |
| `m06-c6` | Gewijzigd | De afleiders verwarren juridische aanspraak, aansprakelijkheid en bewijs, op hetzelfde abstractieniveau. |
| `m06-c7` | Gewijzigd | Dezelfde structuur in alle opties met één betekenisvolle fout per afleider; niet drie karikaturale omwisselingen tegelijk. |
| `m06-c8` | Gewijzigd | Rekenfout en betekenisfout zijn afzonderlijk plausibel; geen enorme bedragen of gegarandeerde nulrisico-afleiders. |
| `m06-c9` | Gewijzigd | Drie concrete portefeuilleredeneringen; absoluut onafhankelijke schades en vrije winst verwijderd. |
| `m06-c10` | Gewijzigd | Alternatieven verwarren verschillende pensioenuitvoerders, zonder auto- of gegarandeerde-rendementsafleiders. |
| `m06-l1-activity` | Behouden | Behouden: herkenbare financiële gevolgen uit bezit, vermogen en personen; de stem voorkomt dat één gebeurtenis ten onrechte slechts één risicotype zou kunnen hebben. |
| `m06-l2-activity` | Behouden | Behouden: aanschaf nieuw, gelijkwaardige gebruikte zaak, herbouw en afschrijving zijn vier werkelijke waarderingsgrondslagen met vergelijkbare omschrijvingen. |
| `m06-l3-activity` | Gewijzigd | Alle opties lijken servicegericht; de fouten zitten in classificatie of de volgorde van inventariseren en productaanvraag. |
| `m06-l4-activity` | Behouden | Behouden: categorieën betreffen vier productfuncties; de concrete gebeurtenis bepaalt het financiële belang zonder volledige dekking te suggereren. |
| `m06-l5-activity` | Gewijzigd | Onjuiste regels gebruiken realistische uitzonderingsredeneringen; “automatisch alle betaalde werk” en algemene absolute ontkenning verwijderd. |
| `m06-l6-activity` | Gewijzigd | Drie concrete polis-ingangsstrategieën; twee foutieve tijdsankers vervangen evidente stilstandvrijstelling en casco-belofte. |
| `m06-l7-activity` | Gewijzigd | De beoordelingsroute wordt als voorgeschreven oefenroute benoemd; de onderlinge afhankelijkheid van feiten, poliscontrole en overdracht is expliciet. |
| `m06-l8-activity` | Behouden | Behouden: uitleggende stepper zonder antwoordkeuze; onderscheidt gemiddelde, samenhang, voorziening, kapitaal en herverzekering. Geen lengteheuristiek. |
| `m07-cp-q1` | Gewijzigd | Alle alternatieven gaan over reële vervolgmechanismen van ontheffing; geen algemene vrijwaring van alles. |
| `m07-cp-q2` | Gewijzigd | Vier relevante zorginstanties in identieke grammaticale vorm. |
| `m07-cp-q3` | Behouden | Behouden: €0, €65, €135 en €200 onderscheiden opgebruikt eigen risico, verzekeraarsaandeel, resterend eigen risico en hele rekening. Uniforme bedragen, geen taalcue. |
| `m07-cp-q4` | Gewijzigd | Combinaties van percentage en regeling toetsen dezelfde berekening; geen zorgverzekeraar of automatische IVA enkel door tijd. |
| `m07-cp-q5` | Gewijzigd | Afleiders betreffen schade-/somlogica en samenloop, niet aansprakelijke derden of terugbetaling door zorgverzekeraar. |
| `m07-cp-q6` | Gewijzigd | Gelijke antwoordvorm; het uitlegzinnetje bij 100% is naar feedback verplaatst. |
| `m07-cp-q7` | Gewijzigd | Drempel inclusief/exclusief, cumulatieve/alternatieve voorwaarde en recht/hoogte vormen de afleiders. |
| `m07-cp-q8` | Gewijzigd | Duur, som en premie zijn gekoppeld aan dezelfde terminologie; extreme 10%-regel en juridische eeuwigheid verwijderd. |
| `m07-cp-q9` | Gewijzigd | Vier parallelle uitspraken over dezelfde overgangsdatum en individuele werking; invaren/opname en premie-euro-afleiders verwijderd. |
| `m07-cp-q10` | Gewijzigd | Alle opties behandelen toedeling van hetzelfde tekort; de fout is een verkeerde consequentie van gezamenlijk bestuur, deelnemers of kosten. |
| `m07-l1-vangnet-sort` | Behouden | Behouden: vier relevante stelselcategorieën en echte regelingen; AKW zonder aparte premie is de concrete valkuil, niet antwoordlengte. |
| `m07-l2-zorgloket-cards` | Behouden | Behouden: uitleggende omkeerkaarten zonder keuzedistractoren; relevante Wmo/Wlz/Zvw/Jeugdwet-afbakening en leeftijdsvalkuil. |
| `m07-l3-zorgkosten-spot` | Gewijzigd | Fouten worden nabije begripsverwarringen tussen registratie/premie en eigen risico/contractvergoeding. |
| `m07-l4-uitkering-sort` | Gewijzigd | Verduidelijkt dat niet-duurzaamheid is vastgesteld; “herstel nog mogelijk” sluit een IVA bij slechts geringe herstelkans niet zelfstandig uit. |
| `m07-l5-inkomen-dilemma` | Gewijzigd | Plausibele prijs-/spaarstrategieën vervangen gegarandeerde ZW; het onderscheid zit in dekking vanaf aanvang. |
| `m07-l6-later-sort` | Behouden | Behouden: uitkeringsduur en -vorm onderscheiden vier werkelijk verschillende inkomensbronnen; geen keuzelengtecue. |
| `m07-l7-nabestaanden-spot` | Gewijzigd | Combinatie van deels relevante voorwaarden en verwarring met sparen vervangen “iedereen zonder voorwaarden” en automatische premie-restitutie. |
| `m07-l8-pensioenregeling-sort` | Behouden | Behouden: onderscheidende kenmerken van drie nieuwe premieregelingen; verplichte reserve, beleggingskeuze en eerdere aankoop van vaste uitkering zijn relevant en voldoende specifiek. |
| `m07-l9-uitvoerder-dilemma` | Gewijzigd | Alle opties geven een handelingsroute; het onderscheid is controle van verplichtstelling vóór vervanging of productvergelijking. |
| `m08-check-1` | Gewijzigd | Vier plausibele interpretaties van online aanvraagstatus; ongerelateerde begunstiging verwijderd. |
| `m08-check-2` | Gewijzigd | Scope, gevolg/oorzaak en latere acceptatie zijn de afleiders; dossierverwijdering en ziekte-wordt-ongeval verwijderd. |
| `m08-check-3` | Gewijzigd | Concrete maar te eenvoudige juridische beslisregels vervangen “altijd alles/ nooit gevolgen”. |
| `m08-check-4` | Gewijzigd | Vier interpretatiemethoden op hetzelfde juridische niveau; frauderegister en schade verdubbelen verwijderd. |
| `m08-check-5` | Behouden | Behouden: afleiders €8.000, €10.666,67 en €37.500 toetsen geen korting, omgekeerde verhouding en verzekerde-somverwarring. De rekengegevens en sleutel blijven intact. |
| `m08-check-6` | Gewijzigd | Vier samenloopmethoden; verzwijgen en omzetting naar sommenverzekering verwijderd. |
| `m08-check-7` | Behouden | Behouden: de vier bedragen toetsen geen belasting, kosten buiten belastinggrondslag, juiste grondslag en rekenfout. Geen beschrijvende lengtecues; sleutel €605 intact. |
| `m08-check-8` | Gewijzigd | Vier relevante documenten/handelingen bij premie-incasso; buurman, strafrecht en eigen risico verwijderd. |
| `m08-check-9` | Gewijzigd | Vier verklaringen van de juridische reikwijdte; geen dure-claimvrijbrief of universele verhuisregel. |
| `m08-check-10` | Gewijzigd | Vier verdedigbaar klinkende maar verschillende afrekenmethoden; alle premies terug en claimvoorwaarde verwijderd. |
| `m08-l1-rollen` | Behouden | Behouden: vier relevante verzekeringsrollen, alle omschrijvingen betreffen een concrete contractfunctie; meerdere rollen per persoon is expliciet. |
| `m08-l2-status` | Behouden | Behouden: vier daadwerkelijk verschillende dossierstatussen met voldoende expliciete toezeggingen. Een ontvangstnummer of een nieuwe offerte is geen dekking. |
| `m08-l3-verzwijgen` | Gewijzigd | Reële maar ontoereikende aanvulling of late correctie vervangt directe frauderegistratie. |
| `m08-l4-oorzaken` | Behouden | Behouden: verschillende relevante oorzakencategorieën; de kaart voor mogelijke roekeloosheid houdt feitenonderzoek expliciet open in plaats van de zwaarste kwalificatie te garanderen. |
| `m08-l5-bedragencontrole` | Gewijzigd | Fouten zijn herkenbare claimberekeningsregels; “altijd” en expliciet meer dan schade als winst verwijderd. |
| `m08-l6-notaregels` | Behouden | Behouden: alle posten horen bij de nota; belastbare premie en samenhangende kosten, vrijgestelde persoonsverzekeringen en expliciet btw-belaste losse dienst zijn een relevante fiscale afbakening. Geen onbewezen algemeen btw-advies. |
| `m08-l7-aanmaningcontrole` | Gewijzigd | Onjuiste regels behouden gangbare brief-/respijt-/herstelverwarringen zonder opvallende absolute markeerwoorden. |
| `m08-l8-ziekterisico` | Gewijzigd | Alternatieven zoeken dezelfde onjuiste risicowijziging via een andere datum of clausule, in plaats van administratieve nalatigheid. |
| `m08-l9-schadeklant` | Gewijzigd | Drie professionele servicekeuzes met verschil in onderbouwing en regie; bot afwimpelen verwijderd. |
