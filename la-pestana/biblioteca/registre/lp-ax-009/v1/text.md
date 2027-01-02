---
title: "El cementiri dels projectes"
subtitle: "Una arqueologia del fracàs"
author: Axlfc
lang: ca
date: 2027-01-02
version: 1.0.0
rights: "© 2027 Axlfc. Tots els drets reservats. Descàrrega gratuïta per a lectura personal. Els drets de les obres i els materials de tercers no es modifiquen."
---

# El cementiri dels projectes

**Una arqueologia del fracàs**

*La Pestaña d'Axlfc — Quaderns / Volum IX*

---

**Autor:** Axel Fernández Curros (Axlfc / AFACES)
**Assistència editorial:** Mia (assistència d'IA, OS3)
**Idioma:** català
**Versió:** 1.0.0 — edició revisada
**Llicència:** © 2027 Axlfc. Tots els drets reservats. Descàrrega gratuïta per a lectura personal. Els drets de les obres i els materials de tercers no es modifiquen.
**Data:** gener de 2027

---

## Nota d'entrada

La pregunta que sosté aquest llibre és curta i té una trampa:

> **Què queda d'una obra que mai no va arribar a existir del tot?**

La trampa és que la pregunta ja ha triat un verb: *quedar*. Implica que queda alguna cosa. Que no és res, que és zero, que és buit. Però pot ser que no quedi res, o que quedi alguna cosa que no s'havia previst, o que el que queda sigui més interessant que el que s'havia prometut. Aquest llibre no comença amb una resposta. Comença amb la sospita que una obra inacabada no és necessàriament una obra perduda, i que tampoc és una promesa que estiguem obligats a complir.

Aquest és un llibre de lectura. No s’han executat experiments ni programes, ni s’han fet entrevistes. Les xifres són atribuïdes a les fonts esmentades; les afirmacions no comprovades es distingeixen de les interpretacions.

La redacció ha estat assistida per IA; el text no acredita proves pròpies. La revisió i responsabilitat editorials corresponen a Axlfc.

Les etiquetes distingeixen la documentació llegida, les afirmacions declarades, les interpretacions i les hipòtesis. OBSERVAT EN DOCUMENTACIÓ descriu un document, no el funcionament del sistema. VERIFICAT MITJANÇANT PROVA queda reservat a comprovacions executades; aquest volum no n’inclou cap.

### Com està organitzat

He evitat el nombre fix de capítols. Cada obra ha de trobar la seva pròpia estructura, i aquest llibre no és una excepció. S'organitza en cinc parts i una coda, sense imposar-hi una simetria que no té.

**Part I — La taxonomia del fracàs.** Com distingir un projecte completat d'un prototip, d'un experiment, d'un projecte suspès, d'un abandonat i d'un d'estat desconegut. L’absència d'activitat pública no demostra l’abandonament. L'existència de codi no demostra el funcionament. Una idea documentada no equival a una implementació.

**Part II — Arqueologia dels projectes d’Axlfc i Hypenosys.** Lectura de documentació i registres històrics de Connect AI / TC i de Hypenosys. Són casos d’estudi quan aporten valor, no per obligació.

**Part III — Els conceptes del cementiri.** Deute tècnic i acumulació d'iniciatives, biaix de supervivència, fal·làcia del cost enfonsat, la diferència entre abandonar, suspendre, fracassar i concloure, la preservació del coneixement generat per experiments fallits, la reutilització d'idees i components, i el dret a deixar de construir.

**Part IV — Casos externs.** Programari que mai va arribar a producció, videojocs inacabats, prototips de maquinari, cançons descartades i projectes comunitaris que van perdre activitat. Fonts públiques i investigació documental per contextualitzar els troballes propis.

**Part V — El cementiri com a paisatge.** Una reflexió sobre el valor de no acabar, sobre quines idees mereixen recuperar-se i quines mereixen mantenir-se enterrades, i sobre com una societat pot viure amb el cementiri dels projectes sense convertir-lo en un mausoleu ni en una vergonya.

La coda respon la pregunta amb les cartes sobre la taula.

---

## Índex

- Nota d'entrada
- **Part I — La taxonomia del fracàs**
  - Capítol 1 — Set estats d'un projecte
  - Capítol 2 — Codi que no funciona, idees que no són implementacions
- **Part II — Arqueologia dels projectes d'Axlfc i Hypenosys**
  - Capítol 3 — Connect AI / TC: un prototip segons el README consultat
  - Capítol 4 — Hypenosys: l’activitat comunitària no verificada
  - Capítol 5 — La cronologia dels commits com a registre de vida i mort
- **Part III — Els conceptes del cementiri**
  - Capítol 6 — Deute tècnic i acumulació d'iniciatives
  - Capítol 7 — Biaix de supervivència i fal·làcia del cost enfonsat
  - Capítol 8 — Abandonar, suspendre, fracassar, concloure
  - Capítol 9 — Preservar el coneixement dels experiments fallits
  - Capítol 10 — Reutilització d'idees i components
  - Capítol 11 — El dret a deixar de construir
- **Part IV — Casos externs**
  - Capítol 12 — Programari experimental que mai va arribar a producció
  - Capítol 13 — Videojocs inconclusos i prototips de maquinari
  - Capítol 14 — Cançons descartades i projectes comunitaris
- **Part V — El cementiri com a paisatge**
  - Capítol 15 — Quines idees mereixen recuperar-se
  - Capítol 16 — Quines mereixen mantenir-se enterrades
- Coda — El que queda
- Annex A — Taula de verificació de les afirmacions
- Fonts consultades
- Crèdits

---

# Part I — La taxonomia del fracàs

# Capítol 1 — Set estats d'un projecte

## La trampa del binari

Quan parlem d'un projecte, tendim a dir que està «actiu» o que està «mort». És una simplificació còmoda, però és falsa. Un projecte pot estar completat i no funcionar. Pot estar inactiu durant anys i tornar a la vida. Pot tenir codi publicat i no tenir cap implementació real. Pot estar suspès per una decisió explícita, o abandonat sense que ningú ho hagi anunciat mai.

Aquest capítol proposa una taxonomia de set estats. No és una classificació tancada, sinó una eina per pensar amb precisió sobre el que passa quan un projecte no arriba a existir del tot.

## 1. Projecte completat

Un projecte està completat quan té una criteris de finalització clars i aquesta s'ha complert. No vol dir que sigui perfecte, ni que sigui útil, ni que vingui a durar. Vol dir que el que es volia fer s'ha fet, i que hi ha una decisió explícita de parar.

**Exemple verificable:** una release numerada, un document publicat amb data, un codi que es pot executar i que fa el que diu que fa, una obra que té un final escrit.

**Límit:** un projecte completat pot deixar de funcionar l'any següent. La finalització és un estat del procés, no una garantia de permanència.

## 2. Projecte funcional però limitat

Un projecte funcional però limitat ofereix només una part del que es proposava. Aquesta etiqueta requereix evidència del funcionament. El terme «prototip», en canvi, descriu la finalitat de l’artefacte, no el seu grau de funcionament.

**Exemple documental:** el README consultat el 2 de gener de 2027 descriu Connect AI / TC com a prototip funcional d’alta fidelitat amb dades simulades, sense backend ni persistència real. No s’ha verificat la vigència de la documentació ni el funcionament del sistema. **DECLARAT**.

## 3. Prototip

Un prototip és una obra construïda per resoldre una pregunta concreta: «es pot fer?», «com es veuria?», «funcionaria aquesta interfície?». No està pensat per durar. El seu valor és la pregunta que respon, no la seva utilitat com a producte.

**Risc:** un prototip pot confondre's amb un projecte actiu si es publica com a tal. L'existència de codi no demostra que el projecte vagi a continuar.

## 4. Experiment

Un experiment és una obra construïda per aprendre alguna cosa, no per entregar alguna cosa. Pot fracassar en els seus propis objectius i, malgrat això, ser un èxit com a experiment perquè ha generat coneixement.

**Diferència clau amb el prototip:** el prototip pregunta si es pot construir alguna cosa; l'experiment pregunta què passa si construïm aquesta cosa d'aquesta manera.

## 5. Projecte suspès

Un projecte està suspès quan hi ha una decisió explícita de parar-lo temporalment, amb la intenció de reprendre'l. La suspensió és un acte de voluntat, no un silenci.

**Prova:** un comunicat, un issue tancat amb l’etiqueta «on hold», una release que diu «pausat», un README que avisa que el projecte està en letargia. Sense aquesta prova, no podem dir que estigui suspès: només podem dir que no tenim activitat pública.

## 6. Projecte abandonat

Un projecte es classifica com a abandonat si hi ha evidència d’una decisió o d’un cessament confirmat. Sense aquesta evidència, l’absència d’activitat pública només deixa l’estat desconegut.

**Indicis:** absència de commits o respostes, web que no carrega, comunitat sense activitat visible. No demostren per si sols l’abandonament ni els motius.

## 7. Estat desconegut

L'estat desconegut és l'estat més honest quan no tenim prou informació. No sabem si el projecte està actiu en privat, si els autors estan treballant-hi sense publicar, si han mort, si han perdut l'interès o si simplement no tenen temps.

**Regla:** quan no sabem, ho diem. NO VERIFICAT no és un defecte del registre: és una de les seves tesis.

## La regla de les tres negacions

Aquest llibre es basa en tres negacions que cal repetir cada vegada que parlem de projectes inacabats:

1. **L’absència d'activitat pública no demostra l’abandonament.** Pot ser suspensió, pot ser treball privat, pot ser silenci estratègic.
2. **L'existència de codi no demostra el funcionament.** Un repositori pot estar ple de codi que mai s'ha executat, o que s'ha executat una vegada i mai més.
3. **Una idea documentada no equival a una implementació.** Documentar que alguna cosa es podria fer no és el mateix que fer-la.

Aquestes tres negacions són l'esquelet d'aquest llibre. Sense elles, l'arqueologia dels projectes es converteix en una col·lecció d'anècdotes.

---

# Capítol 2 — Codi que no funciona, idees que no són implementacions

## El fet observable

Quan llegim un repositori, el que veiem són fitxers. Veiem codi, veiem commits, veiem READMEs, veiem issues. El que no veiem és si el codi compila, si s'executa, si fa el que diu que fa, si algú l'ha utilitzat mai.

Això no és un detall tècnic: és el centre del llibre. Un repositori abandonat pot contenir codi que mai ha funcionat. Un prototip pot tenir milers de línies i no passar d'una demostració. Una idea documentada pot ser brillant i, malgrat això, no existir en cap implementació.

**Exemple documental:** el README consultat afirma que el prototip no té backend ni persistència real i no és segur per a dades sensibles. Aquestes afirmacions descriuen la documentació; l’estat actual i el funcionament de la implementació no s’han verificat. **DECLARAT**.

## El problema de la documentació

La documentació pot descriure una implementació que no existeix. Pot descriure un futur que mai arriba. Pot ser una promesa escrita. En arqueologia digital, la documentació és un artefacte, no una prova de funcionament.

Això no vol dir que la documentació no tingui valor. Té valor com a testimoni de la intenció. Però no és el mateix valor que una implementació verificable.

## La diferència entre prototip i producte

Un prototip és una pregunta materialitzada. Un producte és una resposta materialitzada. La confusió entre els dos és una de les causes principals del cementiri dels projectes: projectes que es presenten com a productes quan són prototips, i prototips que es mantenen en vida massa temps fins que es converteixen en deute tècnic.

---

# Part II — Arqueologia dels projectes d'Axlfc i Hypenosys

# Capítol 3 — Connect AI / TC: un prototip segons el README consultat

## Què és Connect AI

Connect AI (TC, Tarragona Connect) es presenta a si mateix com a «prototip de plataforma de comunicació sobirana». El README consultat descriu la visió d’un entorn integrat de col·laboració, desenvolupament i IA, orientat a sobirania de dades i privacitat. **DECLARAT** — README del projecte consultat el 2 de gener de 2027.

## Què no és Connect AI

El README de la còpia consultada descriu el prototip d’aquesta manera (no és una comprovació del sistema actual):

- No és un producte final llest per a producció.
- No és segur per a dades sensibles (no té autenticació real ni xifratge).
- No està optimitzat per a alt rendiment o molts usuaris simultanis.
- No té backend: l'aplicació no es connecta a cap servidor real.
- No té persistència real: netejar les dades del navegador esborra tota la informació del prototip.

Aquesta és la descripció que consta al document, no una prova de l’estat actual del projecte. **DECLARAT** — README consultat el 2 de gener de 2027.

## Full de ruta

El README presenta un full de ruta amb quatre fases:

| Fase | Estat | Notes |
|:---|:---|:---|
| Prototip (Frontend) | Completat | Totes les funcionalitats simulades i funcionals. |
| Internacionalització (i18n) | En curs | CA / ES / EN / ZH — tots els mòduls i pàgines. |
| Backend + API | Pendent | Migració de localStorage a base de dades real. |
| Versió Alfa | No iniciada | Tests, seguretat i desplegament inicial. |

**DECLARAT** — taula del full de ruta del README consultat el 2 de gener de 2027.

## Arqueologia dels commits

El dossier de lectura descriu activitat històrica en un repositori local de TC entre juny de 2025 i desembre de 2026, especialment a partir de novembre. Informa de canvis de seguretat, fòrums, integracions, historial i agents, sense proves d’execució. El registre original de commits no s’ha incorporat a les fonts publicables. **DECLARAT**.

El dossier també recull una entrada històrica relativa a un experiment tècnic de topologies simulades (novembre de 2026). Un spike és un experiment temporal per respondre una pregunta tècnica. **DECLARAT**; no s’acredita una implementació actual.

## Classificació segons la taxonomia

El README consultat classifica Connect AI / TC com a prototip i descriu fases pendents; no es pot traslladar aquesta classificació documental al sistema actual sense comprovacions.

El dossier informa d’activitat històrica. Això no acredita si avui el projecte està actiu, suspès o completat. La classificació operativa actual queda NO VERIFICADA.

## Què no podem dir

No sabem si les limitacions descrites en el README continuen vigents ni quines decisions expliquen l’evolució del projecte. No s’atribueixen motius personals.

---

# Capítol 4 — Hypenosys: l’activitat comunitària no verificada

## Què és Hypenosys

El dossier descriu documentació de governança, plans d’implementació, investigacions i registres de decisions associats al projecte. **DECLARAT** — dossier de lectura del 2 de gener de 2027; documents originals no incorporats a l’edició pública.

## El registre d'implementació

El dossier recull una matriu d’implementació amb 61 objectes: 33 marcats VERIFIED, 19 PARTIAL, 8 SPECIFIED i 1 DRIFTED. La suma és de 61; els estats són etiquetes del document, no proves pròpies del volum. **DECLARAT**.

## Decisions arquitectòniques

El dossier registra nou decisions arquitectòniques amb estat ACCEPTED. És un estat declarat en documentació; no acredita implementació ni funcionament. **DECLARAT**.

## Activitat comunitària

No s’han consultat mètriques d’activitat del fòrum Hypenosys. No sabem si la comunitat segueix activa o ha perdut activitat. **NO VERIFICAT**.

## Classificació

L’activitat comunitària actual resta desconeguda. La documentació tècnica descrita pel dossier no permet certificar el funcionament ni l’estat de manteniment del projecte.

---

# Capítol 5 — La cronologia dels commits com a registre de vida i mort

## Com llegir un repositori

Un repositori de codi és un registre de canvis. Cada commit té un autor, una data, un missatge i un identificador. Juntos, els commits formen una cronologia que pot dir-nos quan un projecte va néixer, quan va tenir la seva activitat màxima i quan va deixar de tenir activitat pública.

Aquesta cronologia no és una biografia. No ens diu per què els autors van parar. No ens diu si van morir, si van perdre l'interès o si van passar a altres projectes. Només ens diu quan van deixar de publicar canvis.

## Què els commits no demostren

Un commit no demostra que el projecte funcioni. Un commit no demostra que algú hagi utilitzat el codi. Un commit no demostra que el projecte continuï. Un repositori amb milers de commits pot ser un cementiri de codi que mai ha sortit del disc dur de l'autor.

## La data d'últim commit

La data de l'últim commit és una informació útil, però limitada. Un projecte sense commits durant dos anys pot estar abandonat, o pot estar en desenvolupament privat, o pot estar completat i no necessitar canvis. La data de l'últim commit no ens diu res del motiu.

## Arqueologia sense motius

Aquest llibre no inventa motius per explicar per què un projecte s'atura. No diu que l'autor va perdre l'interès, que va quedar sense diners o que hi va haver un conflicte personal. Diu el que es pot verificar: que hi ha commits fins a una data, que després no n'hi ha més, que el README diu això o allò. La resta és silenci.

---

# Part III — Els conceptes del cementiri

# Capítol 6 — Deute tècnic i acumulació d'iniciatives

## La deute tècnic com a metàfora

La deute tècnic és una metàfora útil: és el cost de mantenir codi que s'ha escrit ràpidament, sense la qualitat necessària, o que s'ha deixat d'actualitzar. Un projecte inacabat pot deixar deute tècnic: codi que cal mantenir, documentació que cal actualitzar, dependències que cal revisar.

## L'acumulació d'iniciatives

El problema no és només la deute tècnic d'un projecte. És l'acumulació d'iniciatives: projectes iniciats, deixats a mitges, prototips que es mantenen, experiments que no s'arxien. Cada iniciativa nova consumeix atenció, temps i recursos. Cada iniciativa abandonada deixa un residu.

## El risc de l'acumulació

Quan una persona o una organització té massa projectes inacabats, el cost de manteniment pot superar el valor de qualsevol projecte nou. L'acumulació d'iniciatives és una forma de fracàs silenciós: no és un projecte que es trenca, és un conjunt de projectes que ningú acaba i que ningú tanca.

## Contraargument

No toda la deute tècnic és dolenta. Alguna deute tècnic és una inversió intencionada: se sacrifica qualitat per obtenir velocitat, amb el compromís de pagar-la després. El problema és quan el deute no es paga mai, i quan l'acumulació d'iniciatives impedeix veure quins deutes són necessàries i quines són només residu.

---

# Capítol 7 — Biaix de supervivència i fal·làcia del cost enfonsat

## Biaix de supervivència

El biaix de supervivència és la tendència a estudiar només els projectes que han sobreviscut, i a concloure que les seves característiques són la causa de l'èxit. En el món dels projectes inacabats, el biaix de supervivència ens fa creure que tots els projectes han d’acabar, que la conclusió és l'estat natural, i que els projectes inacabats són excepcions patològiques.

Aquest biaix pot ocultar els projectes inacabats; no se’n coneix la proporció a partir de les fonts consultades.

## Fal·làcia del cost enfonsat

La fal·làcia del cost enfonsat és la tendència a continuar amb un projecte perquè ja hi hem invertit temps, esforç o diners, encara que els costos actuals superin els beneficis. The Decision Lab presenta el Concorde com a exemple del cost enfonsat; aquest volum no acredita els motius de cada decisió. **DECLARAT**.

## Aplicació als projectes inacabats

La fal·làcia del cost enfonsat ens fa mantenir projectes morts perquè «ja hem invertit tant». Ens fa continuar amb codi que no funciona, amb idees que no són implementacions, amb projectes que ningú vol. El dret a deixar de construir és, en part, el dret a rebutjar aquesta fal·làcia.

## Contraargument

No tota la continuïtat és fal·làcia del cost enfonsat. Algunes vegades, un projecte necessita més temps per madurar. Algunes vegades, la inversió passada és un actiu, no una càrrega. La diferència és si el projecte té una criteris de finalització clars i un camí veritable cap a ella.

---

# Capítol 8 — Abandonar, suspendre, fracassar, concloure

## Quatre verbs, quatre estats

Abandonar, suspendre, fracassar i concloure no són sinònims. Tenen significats diferents i implicacions diferents.

### Abandonar

Abandonar és cessar el treball en un projecte. Sense una decisió o evidència de cessament confirmat no es pot distingir l’abandonament d’una pausa, una tasca privada o un estat desconegut.

**Indicis, no prova:** absència de commits, respostes a incidències o actualitzacions.

### Suspendre

Suspendre és una decisió explícita de parar temporalment, amb la intenció de reprendre. És un acte de voluntat.

**Prova:** comunicat, etiqueta «on hold», release que diu «pausat», README que avisa de letargia.

### Fracassar

Fracassar és intentar aconseguir un objectiu i no aconseguir-lo. Pot ser per falta de recursos, per errors tècnics, per manca d'interès o per qualsevol altra causa. El fracàs és un resultat, no un estat de manteniment.

**Contraargument:** no tots els projectes que no s'acaben han fracassat. Alguns s'aturen perquè l'objectiu ha canviat, perquè el context ha canviat o perquè el projecte ha servit el seu propòsit com a experiment.

### Concloure

Concloure és arribar a un final explícit. És dir «això és tot». Un projecte pot concloure sense haver arribat al que es prometia, i malgrat això estar conclòs.

## La diferència importa

Confondre aquests quatre verbs ens porta a errors d'anàlisi. Un projecte suspès no és un abandonat. Un projecte fracassat no és un no conclòs. Un projecte no conclòs no és necessàriament un fracàs.

---

# Capítol 9 — Preservar el coneixement dels experiments fallits

## El valor del fracàs

Alguns errors ensenyen. Altres simplement consumeixen recursos. Algunes idees mereixen recuperar-se; altres mereixen mantenir-se enterrades. La diferència no és òbvia, i no hi ha una regla universal.

## Què es pot preservar

D'un experiment fallit es pot preservar el codi, la documentació, les decisions d'arquitectura, els errors cometuts, les proves que no van funcionar, les idees que es van descartar. Tot això és coneixement, encara que el projecte no hagi arribat a existir.

## El problema de la preservació

Preservar tot és impossible i, en molts casos, no desitjable. Cal triar què es preserva i què es deixa anar. Aquesta tria és una decisió editorial, tècnica i política.

## Contraargument

La preservació del coneixement dels experiments fallits pot ser una forma d’acumulació d'iniciatives. No tot el que s'ha après d'un projecte fallit mereix ser guardat. Algunes vegades, el millor és deixar que el fracàs es digui a si mateix.

---

# Capítol 10 — Reutilització d'idees i components

## El cementiri com a font

Els projectes inacabats no són només residu. Són una font d'idees, de components, de codi que es pot reutilitzar, de decisions que es poden aprendre. El cementiri dels projectes pot ser un arxiu de recursos per a projectes nous.

## Exemple verificable

Les fonts secundàries esmentades descriuen un reinici de Metroid Prime 4 amb Retro Studios el gener de 2019. El comunicat original no figura entre les fonts identificades; la motivació i l’abast del treball descartat no s’han verificat. **NO VERIFICAT**.

## El risc de la reutilització

Reutilitzar codi d'un projecte fallit pot importar els mateixos errors, els mateixos deutes tècniques i les mateixes decisions equivocades. Reutilitzar idees sense entendre per què el projecte original va fallar és repetir el fracàs.

---

# Capítol 11 — El dret a deixar de construir

## La tesi

Un projecte inacabat no és necessàriament una obra perduda. Però tampoc és una promesa que estiguem obligats a complir.

Aquesta és la tesi central d'aquest llibre. No és una celebració del fracàs. És una defensa del dret a no acabar, del dret a deixar que una idea segueixi sent una idea, del dret a tancar un projecte sense culpa.

## Què implica el dret a deixar de construir

Implica que no tots els projectes han d’acabar. Implica que la conclusió no és l'estat natural de totes les iniciatives. Implica que el valor d'un projecte no es mesura només per la seva completació, sinó pel que ha aportat mentre ha existit.

## Contraargument

El dret a deixar de construir pot ser una excusa per no acabar res. Pot ser una justificació per la dispersió, per la falta de compromís, per la versatilitat sense obra. El dret a deixar de construir no és el dret a no començar res, ni el dret a no assumir responsabilitat pel que s'ha iniciat.

## L’equilibri

L'equilibri és entre la llibertat de no acabar i la responsabilitat de què fem amb el que comencem. Un cementiri de projectes no és un problema si sabem què hi ha enterrat i per què. És un problema si no sabem res dels projectes que hi ha enterrat.

---

# Part IV — Casos externs

# Capítol 12 — Programari experimental que mai va arribar a producció

## La natura del programari experimental

El programari experimental és programari construït per provar una idea, no per ser utilitzat. Pot ser brillant, pot ser útil com a prova de concepte, i pot no arribar mai a producció.

## Casos documentats

Hi ha nombrosos casos de programari experimental que mai va arribar a producció. Alguns són prototips que han influït en productes posteriors. Altres són experiments que han generat coneixement sense deixar cap implementació.

El dossier esmenta Titan i Overwatch com a possible cas de reutilització d’idees en videojocs. La referència concreta no està identificada de manera suficient i el vincle no s’ha comprovat. **NO VERIFICAT**.

## La pregunta que no es pot respondre

No sabem quants projectes de programari experimental hi ha que mai han arribat a producció. No sabem quins han influït en productes posteriors. No sabem quins han estat un residu sense valor. L'absència d'aquesta informació no demostra res, excepte que no la tenim.

---

# Capítol 13 — Videojocs inconclusos i prototips de maquinari

## Videojocs inconclusos

Els videojocs inacabats són una de les formes visibles del cementiri dels projectes. El dossier identifica l’arxiu Games That Weren’t com a recurs de preservació de videojocs cancel·lats, prototips i versions inèdites (data de consulta consignada: 20 de desembre de 2025). **DECLARAT**.

Exemples documentats:
- EarthBound 64 apareix a les fonts secundàries com a joc cancel·lat el 2000. L’entrevista original i el percentatge de desenvolupament esmentat en el dossier no s’han comprovat. **NO VERIFICAT**.
- Silent Hills apareix a les fonts secundàries com a joc cancel·lat. La causalitat concreta de la cancel·lació no queda acreditada en les fonts aportades. **DECLARAT**.
- Star Wars: Battlefront III apareix a les fonts secundàries com a joc cancel·lat. Els motius econòmics no han estat contrastats. **DECLARAT**.

## Prototips de maquinari

Els prototips de maquinari són encara més difícils de preservar que el programari. Requereixen components físics, muntatge, proveïdors i infraestructura. Un prototip de maquinari abandonat és un objecte físic que pot desaparèixer sense deixar rastre.

## Arqueologia de videojocs

Les referències periodístiques a Andrew Reinhard situen el problema en l’arqueologia i preservació dels videojocs. No se’n cita una afirmació literal, ja que la formulació exacta no s’ha verificat. **DECLARAT** — Verne EL PAÍS (2019), LA NACION (2021).

## Contraargument

No tots els videojocs inacabats mereixen ser recuperats. Alguns són jocs que no funcionaven, que no eren divertits, que no tenien sentit. Recuperar-los no és necessàriament un valor.

---

# Capítol 14 — Cançons descartades i projectes comunitaris

## Cançons descartades

Les cançons descartades i les obres musicals inèdites són una forma de projecte inacabat que no deixa codi, però deixa registres, maquetes, proves de so i partitures. El seu valor és artístic, no tècnic, i la seva preservació segueix les mateixes preguntes: què queda d'una obra que mai no va arribar a existir del tot?

No s’ha consultat cap catàleg musical específic d’Axlfc o EL AFACES per a aquest volum. És una limitació del mètode. **DECLARAT**.

## Projectes comunitats

Els projectes comunitaris que han perdut activitat són una forma de projecte inacabat que implica persones, no només codi. La comunitat pot haver deixat de reunir-se, el fòrum pot haver deixat de tenir missatges, el projecte pot haver deixat de tenir un propòsit compartit.

L'absència d'activitat pública d'una comunitat no demostra l’abandonament. Pot ser suspensió, pot ser migració a un altre canal, pot ser silenci. No tenim prou informació per classificar cap comunitat específica com a abandonada. **NO VERIFICAT**.

## Contraargument

La preservació de projectes comunitaris no és només una qüestió de codi o de documents. És una qüestió de memòria col·lectiva, de qui decideix què es conserva i què es deixa anar. Aquesta pregunta és més difícil que la pregunta tècnica, i no té resposta simple.

---

# Part V — El cementiri com a paisatge

# Capítol 15 — Quines idees mereixen recuperar-se

## Els criteris de recuperació

No totes les idees dels projectes inacabats mereixen recuperar-se. Alguns criteris possibles:

1. **La idea respon una pregunta que encara no està resolta.**
2. **La idea pot ser reutilitzada en un context diferent.**
3. **La idea ha generat coneixement que és útil per a altres projectes.**
4. **La idea té un valor intrínsec, independentment del seu resultat.**

Aquests criteris no són objectius. Són eines per pensar, no regles per decidir.

## Contraargument

Els criteris de recuperació poden ser una forma de justificar l'acumulació d'iniciatives. No tot el que pot recuperar-se mereix recuperar-se. Algunes vegades, el millor és deixar que una idea segueixi sent una idea.

---

# Capítol 16 — Quines mereixen mantenir-se enterrades

## Els criteris de l'enterrament

Algunes idees mereixen mantenir-se enterrades. Alguns criteris possibles:

1. **La idea ha demostrat no funcionar en múltiples intents.**
2. **La idea consumeix més recursos del que aporta.**
3. **La idea és una repetició d'un fracàs ja documentat.**
4. **La idea no té un propòsit clar.**

Aquests criteris no són objectius. Són eines per pensar, no regles per decidir.

## Contraargument

Enterrar una idea pot ser una forma de censura, de manca d'imaginació o de por al fracàs. No tot el que sembla un fracàs és un fracàs. Algunes vegades, una idea que sembla enterrada pot ressorgir en un context diferent.

## El silenci com a decisió

Mantenir una idea enterrada és una decisió, no una omissió. És dir «això no», és dir «això no és per ara», és dir «això no és per a nosaltres». És una decisió editorial, tècnica i política.

---

# Coda — El que queda

## La pregunta, una vegada més

Què queda d'una obra que mai no va arribar a existir del tot?

La resposta que aquest llibre proposa és doble. D’una banda, pot no quedar res. Pot ser que l’obra hagi estat una idea, un prototip, un experiment, que no ha deixat cap residu, cap codi, cap document. En aquest cas, la resposta és el buit.

Per l'altre costat, pot quedar alguna cosa que no s'havia previst. Pot quedar el coneixement generat durant el procés, les decisions que es van prendre, els errors que es van cometre, les idees que es van descartar. Pot quedar una pregunta nova, una direcció nova, una possibilitat nova.

## La tesi, reformulada

Un projecte inacabat no és necessàriament una obra perduda. Però tampoc és una promesa que estiguem obligats a complir.

Aquesta tesi no és una celebració del fracàs. És una defensa del dret a no acabar, del dret a deixar que una idea segueixi sent una idea, del dret a tancar un projecte sense culpa. I és una advertència: no tots els errors ensenyen, no totes les idees mereixen recuperar-se, no tots els projectes han de tenir un final.

## El cementiri com a paisatge

El cementiri dels projectes no és un lloc vergonós. És un paisatge. És el lloc on s'enterren les idees que no han arribat a existir, on es preserven les que mereixen ser recuperades i on es deixen les que mereixen mantenir-se enterrades.

La pregunta no és com evitar el cementiri. La pregunta és com viure amb ell, com saber què hi ha enterrat i per què, i com no convertir el cementiri en un mausoleu ni en una vergonya.

---

# Annex A — Taula de verificació de les afirmacions

| # | Afirmació | Estat | Font / lloc |
|:---|:---|:---|:---|
| 1 | El README consultat presenta Connect AI com a prototip de plataforma de comunicació sobirana | DECLARAT | Dossier de lectura, 2-1-2027 |
| 2 | El README consultat descriu limitacions de backend i persistència; estat actual no verificat | DECLARAT | Dossier de lectura, 2-1-2027 |
| 3 | El README consultat enumera quatre fases i limitacions | DECLARAT | Dossier de lectura, 2-1-2027 |
| 4 | El dossier informa d’activitat històrica entre 2025 i 2026 | DECLARAT | Dossier de lectura, 2-1-2027 |
| 5 | El dossier esmenta un experiment de topologies simulades (novembre de 2026) | DECLARAT | Dossier de lectura, 2-1-2027 |
| 6 | El dossier descriu documentació de governança i implementació | DECLARAT | Dossier de lectura, 2-1-2027 |
| 7 | Matriu descrita: 61 objectes, 33 VERIFIED, 19 PARTIAL, 8 SPECIFIED, 1 DRIFTED; no equival a proves pròpies | DECLARAT | Dossier de lectura, 2-1-2027 |
| 8 | El dossier registra nou decisions arquitectòniques amb estat ACCEPTED | DECLARAT | Dossier de lectura, 2-1-2027 |
| 9 | L’activitat actual del fòrum Hypenosys | NO VERIFICAT | No s’han consultat mètriques |
| 10 | Percentatge de desenvolupament i motivació de la cancel·lació d’EarthBound 64 | NO VERIFICAT | Entrevista citada sense identificació completa |
| 11 | Les fonts secundàries esmenten la cancel·lació de Silent Hills | DECLARAT | Llistes de videojocs cancel·lats; causalitat no contrastada |
| 12 | Les fonts secundàries esmenten la cancel·lació de Star Wars: Battlefront III | DECLARAT | Llistes de videojocs cancel·lats; causalitat no contrastada |
| 13 | Abast i motius del reinici de Metroid Prime 4 | NO VERIFICAT | Comunicat original no incorporat |
| 14 | Vincle entre Titan i Overwatch | NO VERIFICAT | Referència concreta insuficient |
| 15 | Andrew Reinhard és citat en el context de l’arqueologia de videojocs | DECLARAT | Verne EL PAÍS (2019), LA NACION (2021) |
| 16 | El Concorde es presenta com a exemple del cost enfonsat | DECLARAT | The Decision Lab; motius no contrastats |
| 17 | El biaix de supervivència pot ocultar els projectes inacabats | INTERPRETACIÓ | Aquest assaig, cap. 7 |
| 18 | L’absència d’activitat pública no demostra l’abandonament | INTERPRETACIÓ | Aquest assaig, cap. 1 |
| 19 | L’existència de codi no demostra el funcionament | INTERPRETACIÓ | Aquest assaig, cap. 2 |
| 20 | Una idea documentada no equival a una implementació | INTERPRETACIÓ | Aquest assaig, cap. 2 |
| 21 | Un projecte inacabat no és necessàriament una obra perduda | INTERPRETACIÓ | Tesi de l’assaig |
| 22 | Un projecte inacabat no és una promesa que estiguem obligats a complir | INTERPRETACIÓ | Tesi de l’assaig |
| 23 | No s’han atribuït motius personals no acreditats | DECLARAT | Mètode de l’assaig |
| 24 | No s’ha consultat cap catàleg musical d’Axlfc o EL AFACES per a aquest volum | DECLARAT | Limitació del mètode |

## Recompte per estat

- **DECLARAT:** 14 (files 1–8, 11–12, 15–16, 23–24)
- **NO VERIFICAT:** 4 (files 9–10, 13–14)
- **INTERPRETACIÓ:** 6 (files 17–22)
- **VERIFICAT MITJANÇANT PROVA:** 0

Total: 24 afirmacions. La classificació reflecteix l’evidència aportada a l’edició, no una verificació externa.

---

# Fonts consultades

## 1. Documentació local

El dossier de lectura (2 de gener de 2027) descriu documents de presentació, governança, implementació i decisions, i un historial de canvis del projecte TC / Connect AI. No s’incorporen referències a ubicacions internes; la disponibilitat pública i la vigència de les descripcions no s’han verificat independentment. Les descripcions es tracten com a declarades.

## 2. Fonts públiques esmentades al dossier

| # | Font | Què ha aportat |
|:---|:---|:---|
| 1 | The Decision Lab, «La falacia del coste hundido» | Exemple del Concorde; definició de la falacia |
| 2 | gamesthatwerent.com | Arxiu de jocs cancel·lats i inèdits |
| 3 | TV Tropes, «Canceled Video Games» | Llista de jocs cancel·lats amb detalls |
| 4 | Verne EL PAÍS, «Los videojuegos antiguos también necesitan restauradores» (16-9-2019) | Arqueologia de videojocs; E.T. a Alamogordo; Andrew Reinhard |
| 5 | LA NACION, «El arqueólogo que se adentra en las ruinas de los videojuegos» (5-4-2021) | Andrew Reinhard; preservació de mons virtuals |
| 6 | entertainmentinspain.com, «Gaming's development graveyards» (6-4-2026) | Jocs que mai van veure la llum |
| 7 | levelup.com, «Los juegos que nunca fueron» (24-4-2026) | LMNO, Milo & Kate, This is Vegas, Battlefront III |
| 8 | vix.com, «Los 10 mejores videojuegos que nunca podrás jugar» (24-7-2020) | Jocs cancel·lats: Prey 2, Silent Hills, Titan, etc. |
| 9 | thecommonsjournal.org | Sostenibilitat de projectes de programari lliure i abandonament |

## 3. Referència d’estil i identitat editorial

Quaderns anteriors de La Pestaña d’Axlfc (I–VIII), emprats com a referència editorial segons el dossier. No se n’acredita aquí una comparativa exhaustiva.
Les dates de consulta consten tal com es van registrar al dossier: Games That Weren’t, 20-12-2025; TV Tropes, 17-12-2026; altres referències, 2-1-2027 segons el dossier. No s’han revalidat en aquesta edició.

---

# Crèdits

**Obra:** *El cementiri dels projectes. Una arqueologia del fracàs*
**Sèrie:** La Pestaña d'Axlfc — Quaderns / Volum IX
**Autor:** Axel Fernández Curros (Axlfc / AFACES)
**Assistència editorial i redacció:** Mia (assistència d'IA, OS3)
**Responsabilitat editorial final:** Axel Fernández Curros (Axlfc)
**Idioma:** català
**Data de tancament:** 2 de gener de 2027
**Llicència:** © 2027 Axlfc. Tots els drets reservats. Descàrrega gratuïta per a lectura personal. Els drets de les obres i els materials de tercers no es modifiquen.

## Declaració de mètode i transparència

Aquest volum s’ha escrit amb assistència d’IA sobre fonts documentals, inclosa documentació local del projecte. No s’han executat proves pròpies ni fet entrevistes. La disponibilitat pública d’aquesta documentació local i la vigència de les seves descripcions no s’han verificat.

Revisió editorial assistida per IA (Paco). Edició no sotmesa a revisió per parells. Les afirmacions no acreditades es distingeixen de les interpretacions; l’autoria i la responsabilitat editorial final corresponen a Axlfc.

## Agraïments

A les autores i autors citats, que fan possible la discussió, i a les persones que mantenen obertes les fonts consultades.
