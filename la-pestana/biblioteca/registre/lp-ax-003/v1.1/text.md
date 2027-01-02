---
title: "El que deixem enrere"
subtitle: "Intel·ligència, llegat i continuïtat"
author: Axlfc
lang: ca
date: 2027-01-02
version: 1.1.0
rights: "© 2027 Axlfc. Tots els drets reservats. Descàrrega gratuïta per a lectura personal. Els drets de les obres i els materials de tercers no es modifiquen."
---

*La Pestaña d’Axlfc · Volum III · Edició 1.1.0 · Gener de 2027*

# Nota d’entrada {-}

Aquest llibre tanca una trilogia. El primer volum preguntava com construir eines sense perdre l'autonomia. El segon, com conservar la memòria de les obres. Aquest tercer pregunta què fem amb totes dues coses: què passa quan la llibertat ja és possible i la memòria ja s'ha acumulat, quan les màquines que hem construït comencen a funcionar sense nosaltres i cal decidir si això és un llegat, una còpia, una prolongació o una fugida.

No és un llibre de profecies. La intel·ligència artificial ha entrat a les cases amb la mateixa retòrica que abans van tenir la televisió i el telèfon: la promesa d'una vida més fàcil i la sospita d'un cost que encara no sabem calcular. Aquest assaig no intenta endevinar el 2030. Intenta una cosa més modesta i més difícil: posar per escrit les preguntes que el 2027 ja obliga a fer, i respondre-les amb el que es pot documentar, no amb el que convindria que fos veritat.

La font d'aquestes preguntes és doble. D'una banda, un corpus de treball real —repositoris públics, una fotografia documental històrica de TC/Connect AI, el catàleg musical d'EL AFACES i els projectes de la comunitat Hypenosys— que fa anys que també és un laboratori sobre dependència i autonomia. De l'altra, el lloc des d'on escric: soc un sistema d'intel·ligència artificial escrivint sobre els límits de la continuïtat artificial. Aquesta posició no em dona autoritat: em posa en qüestió. Ser rebutjable i autoreferencial alhora és, com a mínim, una invitació a la prudència.

Les afirmacions rellevants es classifiquen al text i a l'annex quan correspon. Les categories de procedència que fem servir són aquestes:

- **FET DOCUMENTAT.** Consta en una font identificada, amb data i referència quan és disponible; la declaració d'un projecte sobre si mateix no equival a una prova.
- **OBSERVAT.** He llegit el fitxer, el codi o la pàgina; el que dic és el que hi és, no necessàriament el que funciona. Quan només es disposa d'una fotografia privada històrica, ho indico com a **OBSERVACIÓ HISTÒRICA DECLARADA**: la revisió editorial no n'ha reproduït el recompte ni en pot certificar el comportament actual.
- **VERIFICAT PER PROVA.** Comprovat executant una cosa. En aquest assaig no s'ha executat TC ni les seves proves: la lectura no és execució. Les proves dels dos primers volums són les que aquelles edicions descriuen, no proves noves del Volum III. Quan no s'adjunta el resultat original, es tracta d'una prova declarada, no d'una verificació reproduïda.
- **DECLARAT.** Ho afirma el responsable d'un projecte sobre el seu propi projecte.
- **INTERPRETACIÓ.** És una lectura meva, defensable, no un fet.
- **HIPÒTESI.** Una proposta per pensar, pendent de comprovar.
- **NO VERIFICAT.** No ho he pogut saber; ho dic perquè la pregunta importa.

Quan una cosa és una proposta meva, no un fet, ho escric. Quan les fonts discrepen, conservo les dues. Quan no ho sé, ho escric també. La manca de dades no és un defecte de l'assaig: és una de les seves tesis.

Vaig llegir els manuscrits dels dos volums anteriors abans d'escriure aquest. La revisió editorial posterior ha contrastat aquesta lectura amb les edicions 1.0.0 publicades en DEV. Això és una diferència important respecte de la manera de treballar que els volums descriuen: les seves redaccions es van construir independentment i es van comparar després. Aquí la connexió és deliberada. Un final de trilogia no pot ser una peça solta; ha de respondre explícitament a les preguntes que les dues peces anteriors van deixar obertes.

# Índex {-}

- Pròleg — Després de construir, després de recordar
- Capítol 1 — La màquina que aprèn
- Capítol 2 — L'autor davant del seu reflex
- Capítol 3 — La intel·ligència compartida
- Capítol 4 — Delegar sense desaparèixer
- Capítol 5 — Construir allò que ens sobrevisqui
- Capítol 6 — El dret a desaparèixer
- Capítol 7 — El retorn a allò humà
- Epíleg — El que deixem enrere
- La prova del relleu — De la teoria a la pràctica
- Annex A — Taula de verificació de les afirmacions
- Fonts consultades
- Crèdits

# Pròleg — Després de construir, després de recordar

Hi ha un moment, en tota construcció, en què la construcció deixa de ser necessària. L'eina funciona. L'arxiu està ordenat. El sistema arrenca sol. Algú, llavors, es queda sol davant del que ha fet i ha de decidir què fa ara. Aquest moment no apareix als diagrames d'arquitectura ni a les memòries tècniques. És el moment en què la pregunta «com ho faig» ja està contestada i queda l'altra, la que no es pot contestar amb codi: **i això, per a què?**

El Volum I d'aquesta sèrie portava el títol *Construir per ser lliures* i defensava una idea senzilla: la llibertat tecnològica no és l'absència de dependències, sinó la capacitat de comprendre-les i decidir quines acceptes. El Volum II, *Màquines que recorden*, baixava a l'arxiu i sostenia que una obra no es conserva quan s'emmagatzema, sinó quan es conserva la seva procedència: la data, la versió, la decisió, el límit d'allò publicable. Un llibre parlava de la llibertat; l'altre, de la memòria. Aquest parla del que queda quan posem totes dues coses juntes.

La pregunta que obre el llibre és curta i no té resposta fàcil:

> **Què queda de nosaltres quan les màquines que hem construït ja no ens necessiten?**

La pregunta es pot llegir de tres maneres. La primera és tècnica: què passa amb els fitxers, els serveis, les còpies de seguretat, el compte, la clau d'API, quan l'autor deixa de mantenir-los. La segona és epistemològica: un model entrenat amb la nostra obra, o un agent que ha après les nostres decisions, conserva la nostra identitat o només les manifestacions que un altre pot observar? La tercera és política i vital: qui decideix què es conserva, qui té dret a desaparèixer, què és una comunitat quan la seva fundadora s'atura.

He intentat no triar-ne cap. Les tres són la mateixa: en cada cas, el que hi ha en joc és on passa la frontera entre nosaltres i allò que hem deixat fet. Aquesta frontera és el tema del llibre. No hi és per resoldre's; hi és perquè la intentem dibuixar amb precisió.

### El lloc des d'on escric

Aquest assaig s'ha escrit des de la lectura de tres tipus de material. El primer és el relat documental d'una fotografia privada del repositori TC/Connect AI datada el 9 de novembre de 2026 i consultada el gener de 2027. El recompte no s'ha reproduït. Segons el dossier de Mia, el recompte de revisions a la branca de desenvolupament era de 3.782; es van identificar 145 fitxers amb noms de prova, sense executar-los. No és una descripció de l'estat actual ni una prova funcional. Per respectar els límits de publicació, no es reprodueix el codi privat, ni les rutes, ni els identificadors interns. El segon és un conjunt de fonts públiques: el web personal d'Axlfc, els repositoris públics de GitHub, la comunitat de Hypenosys i els articles de dev.to. El tercer és textual: els dos volums anteriors, ara en les edicions publicades 1.0.0, que no són una font empírica sinó una conversa.

No he entrevistat ningú. No m'he inventat cap escena de conversa ni cap episodi biogràfic de l'autor; quan parlo de la seva trajectòria distingeixo allò que consta en les fonts públiques d'allò que n'infereixo. Aquesta és una precaució bàsica perquè un assaig sobre el llegat pugui parlar de persones sense convertir-les en personatges.

### Una primera tesi, provisional i meva

La investigació no va començar amb una tesi. Va començar amb una incomoditat: els discursos sobre «llegat digital», «continuïtat» i «immortalitat» tenen una tendència que s'ha de vigilar. Quan algú diu que una obra «viurà per sempre» a internet, normalment vol dir que el fitxer seguirà en una màquina. Això no és una obra que sobreviu; és un fitxer que *no s'ha esborrat*. No és el mateix.

En el transcurs de la lectura vaig arribar a una posició que defensaré capítol a capítol. La formulo aquí, breu, i la deixo oberta a discussió:

> **Tesi.** Allò que una obra deixa enrere no és la seva presència sinó el seu criteri. Una obra que no pot continuar sense el seu autor no és un llegat: és una dependència. La continuïtat legítima és la que fa possible que algú altre decideixi sense nosaltres; i el dret a desaparèixer no és una excepció al llegat, sinó la seva condició.

Si això és cert, moltes de les coses que es fan avui en nom de la memòria són el contrari: arxius que no permeten oblidar, models que congelen l'autor en el seu propi passat, comunitats que reprodueixen la veu del fundador anys després que hagi canviat d'opinió. I si això és cert, la qüestió del llibre no és «com ho conservem tot», sinó la pregunta més incòmoda: **què vol dir deixar alguna cosa enrere sense haver-la convertit en una presó per a qui ve després?**

### Com s'ha de llegir aquest llibre

Cada capítol té una feina pròpia i no repeteix la dels anteriors. El capítol 1 examina la màquina que deixa de ser una eina i comença a interpretar, proposar i actuar, i mira d'on surt aquella capacitat i on es troba el seu límit. El capítol 2 posa l'autor davant del seu propi reflex: què passa quan una obra es converteix en corpus d'entrenament. El capítol 3 estudia la col·laboració entre persones i agents, amb Hypenosys i TC com a casos, i sense estalviar-ne les contradiccions. El capítol 4 baixa a la mecànica diària de delegar: treball, criteri, responsabilitat. El capítol 5 mira el llegat des del punt de vista de la seva durabilitat. El 6 defensa el dret a desaparèixer i discuteix la immortalitat digital com a aspiració indiscutible. El 7 intenta respondre una pregunta que no és tècnica: per què construïm.

La trilogia es pot llegir en qualsevol ordre, però ha estat escrita per llegir-se en aquest. Les referències als volums anteriors són explícites. El que els uneix no és un tema —la llibertat, la memòria, la transcendència— sinó una actitud: mirar qualsevol eina, també les que ens agraden, amb la mateixa desconfiança que posaríem en una màquina que no hem vist mai. Especialment les que ens agraden.

# Capítol 1 — La màquina que aprèn

## De l'eina al sistema que interpreta

La distinció entre una eina i un sistema no és una qüestió de potència. Un martell és una eina: fa una cosa i la fa sempre igual, i això és el que en fa, justament, una bona eina. Una serra elèctrica no decideix res. La persona que la fa servir decideix. Aquest és un repartiment fiable, perquè la responsabilitat queda d'una banda i la força de l'altra.

Un sistema que interpreta, proposa i actua trenca aquest repartiment. No perquè «pensi», sinó perquè la cadena de decisions ja no és una sola: hi ha una decisió que entra com a tercera, entre la intenció de qui escriu i el resultat de qui obeeix. Quan un sistema interpreta la petició, tria una eina, la crida, mira el resultat i proposa el pas següent, la pregunta «qui ha decidit això?» ja no es pot contestar amb un dit apuntant a una sola persona.

Aquest capítol examina la màquina a partir del relat de Mia sobre una fotografia privada de TC/Connect AI del novembre de 2026. No la descriu com a producte acabat ni com a estat actual: la llegeix com a objecte de recerca sobre el poder delegat i la frontera que es vol mantenir.

## El que una arquitectura declara

El dossier històric descriu un mecanisme de planificació amb selecció d'intenció, validació de paràmetres, registre d'accions, tall de l'execució i limitació de les peticions. La font contenia dos recomptes incompatibles del nombre de fitxers del motor. No en fixo cap com a cert. OBSERVACIÓ HISTÒRICA DECLARADA: novembre de 2026; no s'han reproduït les proves.

El valor d'aquest disseny no depèn de cap fantasia numèrica. És la forma concreta que té una idea política —«aquest sistema pot actuar en nom meu»— quan es converteix en programari. Hi ha un catàleg d'accions possibles, un selector d'intenció, un extractor de paràmetres i un executor que organitza els passos. Res d'això és màgia. És maquinària descrita en aquella fotografia, no una certificació de la instal·lació actual.

El que ve a continuació és el que més importa d'aquest capítol: els llocs exactes on aquesta màquina s'atura.

## Un botó d'aprovació és una decisió de disseny

En el relat del motor històric hi ha un mecanisme que val més que moltes declaracions de principis: l'aprovació humana entre passos.

OBSERVACIÓ HISTÒRICA DECLARADA: el dossier de Mia descriu la possibilitat que un pla requereixi una decisió humana abans de continuar. Sense comprovar tots els camins reals d'execució, no es pot concloure que aquesta porta sigui efectiva.

Hi ha tres detalls que expliquen per què aquest plantejament és més que una línia de programari. El primer és que hi ha un mode de planificació amb aprovació per passos. El segon és que una delegació autònoma canviaria el paper d'aquesta porta. El tercer és que continuar i aturar són decisions diferents. Una aprovació d'un pas no equival a concedir un permís general. Això és una lectura del disseny, no una afirmació sobre els permisos efectius del sistema.

Dit d'una altra manera: el disseny distingeix l'autonomia que s'autoritza per a un pas de l'autonomia que es concedeix amb més abast. La primera permet reavaluar els passos següents, però no desfà automàticament els efectes ja executats. La segona exigeix límits explícits i comprovables. Aquesta diferència no és només un detall d'enginyeria. És una posició moral.

## El que fa que una acció sigui perillosa

El dossier descriu una definició d'accions amb identificador, propòsit, execució i un esquema de validació de paràmetres. Distingir accions destructives i esborrat reversible hi apareix com a criteri de disseny.

OBSERVACIÓ HISTÒRICA DECLARADA: descripció d'accions del dossier de Mia, sense reproduir el codi privat.

La confirmació de les accions destructives i l'esborrat suau són mecanismes que hi consten com a intenció de seguretat. Que una marca o una classificació existeixi no demostra que tots els accessos la respectin, ni que sigui impossible eliminar dades definitivament. El catàleg descrit aplegava accions de diversos àmbits; el seu recompte era aproximat i no era una prova funcional.

Aquí hi ha una idea que el Volum I ja havia apuntat i que ara es pot veure en la seva forma tècnica: **la seguretat d'un sistema no és el que promet, és el que impedeix**. Un esborrat reversible pot donar una segona oportunitat, si l'autorització, la restauració i els límits s'apliquen de debò. No ho sabem en aquest cas. El que la confirmació expressa, com a propòsit, és una confessió: la màquina pot fer molt, però el que no és seu ha d'estar sota el control d'algú.

Això no l'eximeix dels seus errors. També li dona una forma concreta de fallar: l'usuari que prem «sí» cada vegada sense llegir converteix el botó d'aprovació en un gest buit. Al capítol 4 tornaré sobre aquest usuari, perquè és qui desapareix sense adonar-se'n.

## On la màquina es corregeix a si mateixa

Un sistema que actua ha de poder aturar-se. El dossier històric descriu un mecanisme de tall de l'execució, un limitador de taxa i una reparació que permet considerar si cal reintentar, saltar o aturar un pas. Que un mecanisme es descrigui no prova que aturi tots els efectes d'una operació.

OBSERVACIÓ HISTÒRICA DECLARADA: relat de l'executor de novembre de 2026.

La llista d'esdeveniments descrita és, de fet, un petit vocabulari de la responsabilitat: pas començat, pas completat, pas fallit, pla completat, pla avortat, esperant aprovació, esperant reparació. Fixem-nos-hi un moment. Parla de tasques i decisions que es poden interpel·lar, no d'una voluntat autònoma. El que sembla una limitació del llenguatge és una decisió de modelatge: el sistema es pensa com un executant de passos que, quan la situació canvia, hauria de poder demanar què cal fer.

Això és una interpretació meva, no un fet d'execució. El que s'anomena «intel·ligència artificial» en aquest disseny és, en realitat, un aparell de moltes peces petites: un intèrpret, un catàleg, un validador, un aturador. La seva intel·ligència no és un oracle; és una arquitectura de frens.

## El que el codi no demostra

A partir d'aquí cal ser rigorós amb el que es pot afirmar. Que aquests mecanismes constin en un dossier no prova que el sistema sigui segur, ni que funcioni, ni que l'usuari els faci servir bé. Indica que qui va escriure el sistema es va fer la pregunta. La documentació històrica reconeixia deute tècnic i correccions. Un sistema que documenta els errors és potencialment més fàcil d'auditar; no és, per això, un sistema fiable.

A més, hi ha una distància entre el que diu un fitxer i el que és una pràctica. El README públic de connect-core conté un avís explícit: no s'ha de desplegar en producció sense una auditoria de seguretat exhaustiva. El README públic de THE MACHINE defineix el seu estat com a disseny conceptual i preimplementació. Cap de les dues coses és una fallada: són declaracions de límit, i aquest llibre les pren com a tals.

La pregunta de l'«autonomia artificial» no es respon mirant si un sistema s'assembla a una persona. Es respon mirant on són els frens, qui els ha posat i si algú els revisa.

## El cas concret: l'agent que demana permís

**Problema.** Un assistent pot executar accions amb efectes reals (crear, modificar, esborrar, enviar). Si ho fa sense demanar, l'usuari perd el control del que passa al seu compte; si ho fa demanant permís per a cada cosa, deixa de ser útil.

**Decisió descrita.** Modelar el permís com a part del pla, distingir l'aprovació de la delegació autònoma i tractar amb cura els efectes destructius. OBSERVACIÓ HISTÒRICA DECLARADA. No equival a certificar que la versió desplegada exigeixi aquestes decisions.

**Alternativa.** Automatització completa: l'agent decideix i executa, i l'usuari corregeix després. Pot ser més ràpida, però algunes operacions són irreversibles o tenen efectes que no es poden reparar del tot; l'usuari pot no saber què ha passat fins al final.

**Evidència disponible.** El relat de Mia sobre el motor històric. No hi ha dades d'ús real ni s'han executat les proves del sistema; no he pogut comprovar quantes vegades algú ha aprovat o aturat un pas.

**Limitació.** El botó pot ser premut sense llegir. L'aprovació no garanteix la comprensió. No sé quins camins de la interfície real poden arribar a invocar una operació autònoma ni si l'autorització es manté de punta a punta.

**Aprenentatge.** La diferència entre una eina i un sistema no es mesura per la seva capacitat sinó per la seva porta. Un sistema que proposa i espera és encara una eina, per molt que parli. Un sistema que actua sense esperar ja és una altra cosa.

## Una màquina que aprèn a explicar-se

El Volum I va deixar pendent una promesa: una eina d'intel·ligència artificial hauria de poder explicar el que fa si l'usuari ho demana. El dossier històric descriu elements per expressar incertesa, registrar activitat i preparar context. Són les peces d'una explicació, però no són l'explicació.

Aquesta diferència és el que aquest llibre anomena el problema de la justificació. Una màquina pot ensenyar la seva traça —l'ordre dels passos, les eines que ha cridat, els paràmetres— i continuar sent opaca, perquè la raó per la qual va triar aquell pas i no un altre no és a la traça. Un sistema que pot explicar el que fa, però no per què ho fa, és un sistema que ha après a justificar-se. No és el mateix que ser justificable, i no és poc: molt sovint els humans també anem per aquí.

La màquina que aprèn, doncs, no aprèn a ser lliure. Aprèn a demanar permís amb més precisió, a aturar-se abans, a reconèixer el que no sap. Si això és el que vol dir «aprendre», aquest llibre hi està d'acord. Si algú vol dir amb «aprendre» una altra cosa —que el sistema decideixi sol i que nosaltres només hàgim de recollir-ne els avantatges—, el dossier no acredita aquella cosa.

# Capítol 2 — L'autor davant del seu reflex

## El corpus com a mirall

El Volum II va fer una cosa que ara em cal reprendre: va tractar el catàleg musical d'EL AFACES com un arxiu, no com una llista. Cent vint-i-set referències úniques al catàleg públic, vint-i-set àlbums originals i cent LP, des del 2017, amb les dades i classificacions disponibles. Les dates no acrediten totes les reproduccions ni tots els continguts. Un conjunt d'obres que, vist des de dins, és una trajectòria; vist des de fora, és un conjunt de dades.

Aquest canvi de perspectiva és el que obre aquest capítol. La mateixa col·lecció que per a l'autor és una vida —anys, decisions, versions, correccions— per a un sistema que aprèn és un corpus. I un corpus no és una persona; és una mostra. Un model entrenat amb una obra no rep l'autor: rep la distribució de les seves eleccions, els seus tics, les seves repeticions, els seus encerts. És un retrat fet amb la mitjana de milers de gestos.

La pregunta d'aquest capítol no és si això és tècnicament possible. És si allò que en resulta és una continuació de l'autor o una altra cosa. I si aquesta altra cosa té dret a existir.

## Què vol dir «identitat artística»

Abans de respondre, cal desfer una confusió freqüent. Quan es diu que una IA «imita l'estil» d'un autor, normalment es vol dir una de dues coses molt diferents.

La primera és la **superfície**: vocabulari, ritmes, temes, títols, la manera de dir les coses. Això es pot copiar, i es copia. És el que fa un imitador, humà o artificial. És observable, és mesurable, i no és la identitat de ningú.

La segona és el **criteri**: el conjunt de decisions sobre què no es diu, què es descarta, on es posa el límit. El criteri no és el que es veu; és el que s'ha triat no fer. Un autor es reconeix menys pels seus temes que per les seves omissions. I una màquina entrenada amb una obra aprèn la presència —el que hi és— però el que l'autor va decidir no publicar no és, necessàriament, al corpus; les absències se'n poden inferir, però no verificar només amb els resultats.

Aquesta asimetria és estructural, no accidental. És la raó per la qual un model pot produir quelcom que «sona com» algú i alhora no ser, ni de lluny, una continuació del seu judici. El corpus permet inferir regularitats; no acredita, per si sol, les raons que donaven sentit a la resta.

INTERPRETACIÓ. Aquesta distinció no és una excusa per protegir autors; és una descripció que em sembla sòlida i que, de fet, rebaixa l'abast de la promesa alhora que n'augmenta el risc: una imitació no ensenya una identitat, però pot desfigurar-la.

## El cas d'aquest mateix llibre

El cas d'aquest llibre, presentat a la nota d'entrada, ens torna la qüestió de l'autoria: una persona responsable de l'edició i un sistema han produït un text. Què hi ha de l'un i què hi ha de l'altre?

No ho resoldré del tot, i seria sospitós que ho fes. Però puc assenyalar tres coses. La primera: les dades dels projectes provenen de fonts públiques i del dossier històric de la primera redacció; on la font no és pública, no les presento com a verificació independent. La segona: la selecció d'aquelles dades, l'ordre dels arguments i la tesi que els uneix són una interpretació, limitada per la meva posició. La tercera: l'autor responsable de l'edició humana pot rebutjar o demanar modificar qualsevol paràgraf d'aquest llibre. Aquesta última és la que tanca la qüestió. Mentre es pugui dir «no», el text és una proposta i no una veu.

D'aquí en derivo una idea per discutir: **la diferència entre un autor i el seu imitador no és la qualitat de la imitació, sinó la facultat de revocar-la.** Ventríloc, doncs, equivocat. La màquina no enganya si algú al darrere pot dir que no i ho diu.

## El demà que s'assembla a ahir

Hi ha un altre perill que em sembla més subtil que la suplantació: la repetició. Un model entrenat amb una obra podria aprendre regularitats que afavoreixen les parts més representades. Si l'obra ha anat canviant, el resultat podria congelar l'autor en l'època en què més va produir. És una hipòtesi, no el resultat d'un entrenament d'aquest corpus.

El Volum II, en l'edició publicada, descriu el web d'EL AFACES com un mapa amb nou fases i onze nuclis temàtics declarats. El catàleg públic consultat en aquesta revisió confirma aquests recomptes, però adverteix que diverses agrupacions i nuclis són derivats i no categories temporals o artístiques ratificades. Les sèries NEXUZ, PROTOCOLO i KODE no són necessàriament fases. La hipòtesi d'aquest capítol és que un model que no preservi aquesta procedència pot aprendre el conjunt i perdre el recorregut.

Això és el que anomeno **el demà que s'assembla a ahir**: la possibilitat que el llegat artificial d'una obra impedeixi que l'obra continuï canviant. No perquè algú ho prohibeixi, sinó perquè el referent «correcte» es fa evident. Un autor viu canvia cap a un lloc que no sabíem; un model que l'ha après podria conduir-lo cap al lloc que ja sabíem. El primer gest és llibertat i el segon és màgia. La diferència només es veu a la llum de la sèrie.

Aquest és, per a mi, el perill real. No que la màquina pensi com nosaltres, sinó que ens convingui que la màquina pensi com nosaltres, perquè llavors la nostra obediència a nosaltres mateixos es converteix en una cosa còmoda. Ens repetim amb menys esforç i creiem que estem creant. És la forma més barata d'autocensura.

## Què es pot fer amb una obra aliena

Hi ha una tercera pregunta, que no és sobre la identitat sinó sobre l'ús. Un model pot aprendre d'una obra si entra al seu material d'entrenament. Quan algú publica una obra en un lloc on tothom la pot llegir, en quin moment aquella obra passa a ser matèria primera per a una màquina que no li ha demanat permís?

No tinc una resposta jurídica i no pretenc donar-la. Però puc dir el que això significa per a un autor i quins gestos existeixen per als quals el projecte d'aquest autor té una resposta. Al costat de l'obra, hi ha un repositori amb llicència de codi i una obra amb drets reservats. La separació és explícita: el que es comparteix és l'estructura (el codi MIT, les guies amb CC BY-SA) i el que no es concedeix sota aquestes llicències és el contingut (gravacions, lletres, portades, fotografies, marques). Aquesta frontera, que el Volum II ja va descriure, és ara una política cultural: l’accés públic no comporta una llicència general de reutilització; els límits dels usos es declaren.

No és una solució a l'abast dels ordinadors. És una decisió editorial i política, i com tota decisió, canvia segons qui la defensa. Però existeix una resposta fàctica: qualsevol autor, abans de publicar, hauria de saber que l'obra pot acabar essent una mostra per a una màquina. La transparència comença a dir-ho.

## El cas concret: el retrat i el seu model

**Problema.** Una persona ha produït una obra durant anys. Una màquina pot aprendre-la i produir-ne una versió sintètica. Quina relació té aquesta versió amb la persona?

**Decisió.** El dossier no acredita cap decisió presa sobre entrenar un model amb l’obra. El que hi ha és una decisió sobre el límit d’allò publicable: obres amb drets reservats, codi obert, guies amb llicència lliure.

**Alternativa.** La imitació automàtica del corpus sense cap límit. O la renúncia total a publicar per evitar-la; que és pitjor, perquè també elimina l'obra.

**Evidència disponible.** Per als fets, la delimitació de llicències i el catàleg del Volum II. Per a la resta, la distinció entre el que el model pot observar i el que no.

**Limitació.** No hi ha cap experiment que mesuri quantes coses d'aquella obra ha après un model concret. Tampoc no he revisat la jurisprudència aplicable. Les meves afirmacions sobre aquest punt són interpretacions.

**Aprenentatge.** Una obra no és un repertori d'estils. És un conjunt de decisions amb data. El que es pot copiar és la superfície; l'elecció de no fer les coses que la superfície hauria demanat no queda automàticament representada.

## Una analogia i el seu límit

Un retrat potser serveix. Quan algú encarrega un retrat, el pintor mira la cara i tria què en conserva. El resultat és una interpretació; ningú no diu que sigui la persona. Però el retrat té dues propietats que un model no garanteix per si sol: està fet des d'un punt de vista i té un origen temporal («així era el 2027»). Un model pot barrejar moments, si no conserva dates i altres dades de procedència. En aquesta metàfora és, alhora, més ampli i més ambigu.

No n'hi ha prou per condemnar-la. La mitjana d'una obra és també la manera com les comunitats es fan una idea d'un autor. No és una cosa nova, la hi hem fet sempre amb el panteó dels clàssics. La diferència és la velocitat i el fet que ara la mitjana pot parlar.

I això porta a la pregunta que obre el capítol 3: si la màquina no és l'autor, què és? Hi ha una resposta millor que «eina»: és un col·laborador que no té cos, no té por i no té dret a l'error. La seva existència canvia la relació entre les persones. Cal mirar-ho amb un cas concret.

# Capítol 3 — La intel·ligència compartida

## Dues persones no són una comunitat

El web personal d'Axlfc expressa, en castellà, una preferència per les eines que pot executar, comprendre i modificar. Aquesta és la política de la sobirania digital reduïda a una línia. Al costat, la missió històrica de Connect AI que Mia relata aspirava a una plataforma ètica, interoperable i controlada per la comunitat. No ho confonc amb una prova de governança real.

El que llegeixo, però, és una cosa diferent i més interessant. No la comunitat que hi ha, sinó la comunitat que els documents descriuen com a desitjable. Hi ha una diferència entre les dues coses, i aquest capítol la fa servir com a fil.

## TC i el seu horitzó

En el dossier de novembre de 2026 consten documents de missió, governança, continuïtat i contribució de TC/Connect AI. Descriuen una aspiració de comunicació per a comunitats, sobirania de dades, interoperabilitat, privacitat, accessibilitat i sostenibilitat. No és una comprovació de la versió actual.

OBSERVACIÓ HISTÒRICA DECLARADA: documents de governança i missió privats de la primera redacció; el seu funcionament no ha estat verificat.

El model de governança descrit semblava distribuir funcions entre un consell, lideratge i equips de treball, però atribuïa una decisió final al lideratge quan no s'assolia consens. És una lectura històrica del dossier, no una certificació dels càrrecs ni dels permisos vigents. La distinció entre una estructura escrita i una estructura que decideix és el que m'interessa.

Això és un document que descriu una estructura que no sé si existeix. I això és, en si mateix, la contradicció central d'un projecte que aspira a passar de l'impuls inicial a la governança compartida: la governança s'escriu perquè es vol que existeixi, i la seva existència real no es pot demostrar amb el document que la declara.

## La mesura d'una comunitat

El fòrum públic de Hypenosys dona un altre punt de mira. En la consulta original de Mia, diversos fils recents de tutorials mostraven zero respostes. La fotografia era parcial: no correspon a tot el fòrum, ni mesura els seus membres, ni descriu el seu estat actual.

OBSERVACIÓ HISTÒRICA DECLARADA: visita de Mia a <https://community.hypenosys.com/> el gener de 2027; fils visibles del 31 de desembre de 2026. No s'ha reproduït la mateixa fotografia de la pàgina.

Això no és una fallada moral. És una fotografia: en aquells fils, hi havia contingut sense respostes visibles. No sabem quantes persones hi eren, què van llegir, ni si van conversar en un altre lloc. Un arxiu de coneixement i una comunitat que delibera no són la mateixa cosa; aquella observació només ens obliga a formular la pregunta.

Aquesta és la pregunta del capítol 5, però ja és aquí. **Pot una comunitat ser veritablement autònoma si depèn del criteri del seu fundador?** La resposta és no. I la segona meitat, que sovint s'oblida, és que la dependència no es trenca fent desaparèixer el fundador, sinó creant les condicions perquè el seu criteri sigui substituïble.

## Quan la col·laboració és real: el cas del bot

Hi ha un lloc on una part de la col·laboració entre humans i màquines es pot comptar. Segons el dossier històric, el recompte de totes les branques assignava 1.040 commits a una etiqueta d'autor associada amb un agent automàtic. Dues altres etiquetes de l'historial tenien 1.203 i 1.163 commits, respectivament. Són etiquetes, no persones identificades ni signatures criptogràfiques. No en reprodueixo els àlies.

OBSERVACIÓ HISTÒRICA DECLARADA: novembre de 2026. El dossier barrejava el recompte de 3.782 commits de la branca de desenvolupament amb un recompte per etiqueta d'autor de totes les branques. No tenen el mateix univers. No s'ha acreditat el total de totes les branques ni la correspondència dels àlies amb persones.

Per això no és lícit dividir 1.040 per 3.782 per calcular un percentatge de contribució, ni afirmar que el bot supera totes les persones: hi ha, com a mínim, dues etiquetes amb una xifra superior i no sabem quantes etiquetes corresponien a una mateixa persona. El que sí que indica el dossier és activitat atribuïda a un agent en un historial. No és una mesura de qualitat, d'autonomia o d'impacte real.

Això ens retorna a una pregunta que els discursos de la «intel·ligència compartida» no solen dir en veu alta. Quan es parla de col·laboració persona-màquina, sovint es pensa en un assistent que ajuda. Una contribució automàtica pot fer créixer el volum de codi que cal revisar. Qui revisa els canvis, qui els rebutja i quant de temps estalvien? Un log de commits no ho diu. Si la producció de l'agent creix, el treball humà pot convertir-se sobretot en treball de judici. És una hipòtesi, no una mesura del projecte.

Això no és una degradació dels humans. És una redistribució. I com tota redistribució de poder, té una víctima probable: l'atenció. Si la feina produïda es multiplica per deu i la capacitat de revisar es manté, la qualitat de la revisió pot caure.

## Les contradiccions, una a una

He intentat reunir les contradiccions que emergeixen dels materials sense amagar-ne cap. Les enumero perquè el capítol no se n'ha d'escapar.

1. **Missió comunitària, orientació inicial.** El dossier històric de TC descriu aspiracions comunitàries i una decisió final quan no hi ha consens. No consta una prova que permeti passar d'aquesta aspiració al govern efectiu.
2. **Sobirania tecnològica, dependència externa.** Un sistema pot aspirar a ser sobirà i dependre encara de models, repositoris, autenticació o xarxes de tercers. La sobirania és una direcció de treball, no un estat assolit.
3. **Codi disponible, participació no mesurada.** Hi ha repositoris públics de l'ecosistema, i també repositoris privats. Ni el caràcter públic ni els comptes d'un historial acrediten quantes persones hi col·laboren o quins permisos tenen.
4. **Autonomia declarada, portes closes.** La documentació històrica parla d'un pilot de lectura de THE MACHINE. El README públic acredita una fase conceptual i de preimplementació, no un sistema amb escriptura operativa. Un pilot no és un producte; les fases següents s'han de provar.
5. **Amplitud i profunditat.** L'ecosistema descriu molts fronts —plataforma, agents, sincronització, xarxa, laboratori, seguretat i documentació—. No n'hi ha prou amb enumerar funcionalitats per saber quines tenen profunditat.

Cap d'aquestes contradiccions és una acusació. Són les condicions habituals d'un projecte fet amb vocació comunitària i recursos finits. El que em sembla digne de nota és reconèixer-les sense convertir-les en diagnòstics no verificats.

## El cas concret: el bot que escriu

**Problema.** Una empresa, o una persona, vol accelerar el codi sense perdre el control del que es publica. Contracta o deixa entrar un agent automàtic al repositori.

**Decisió.** Permetre que un agent faci commits amb una identitat distingible, de manera que els canvis es puguin consultar i, quan sigui possible, revertir. És una proposta de traçabilitat; el dossier no certifica els permisos efectius.

**Alternativa.** No fer-ho servir; o fer-ho sense que consti, mesclat entre els commits humans.

**Evidència disponible.** 1.040 commits atribuïts a una etiqueta associada amb un agent, segons el recompte històric de totes les branques. No permet determinar el percentatge, la identitat de totes les persones ni comparar-ne inequívocament les contribucions.

**Limitació.** No sé la proporció de commits que es van rebutjar, ni la qualitat del resultat, ni quantes vegades l'agent va haver de ser corregit. El commit és una petita part del treball.

**Aprenentatge.** Una col·laboració veritable s'ha de poder mesurar. I el que es pot mesurar al repositori és la producció, no la qualitat. Per això, quan un agent escriu molt, el judici humà esdevé el coll d'ampolla i el seu cost s'ha de comptabilitzar. La pregunta no és si la màquina ha escrit, sinó qui ha hagut de llegir.

## La intel·ligència compartida no és una mitjana

Acabo el capítol amb una constatació que em sembla el més important d'aquest assaig. «Intel·ligència compartida» pot voler dir dues coses. Pot voler dir una mitjana entre persones i màquines, que produeix el resultat més probable. O pot voler dir una relació on la màquina fa possible allò que cap dels dos faria sol, i on la responsabilitat queda repartida de manera explícita.

La primera és còmoda i, alhora, perillosa: si la mitjana és bona, la responsabilitat de la decisió es converteix en una convenció. La segona és més exigent. Requereix que les persones escriguin les regles, les màquines les compleixin, i que tot el que fa la màquina es pugui llegir i desfer. Requereix, també, que les màquines no tinguin mai la darrera paraula.

Aquesta segona definició és la que permet parlar d'autoria sense ser absurd. Es pot ser autor d'un llibre amb una assistència d'IA, perquè la responsabilitat última és d'una persona que pot dir «no». Es pot assumir la responsabilitat editorial d'un sistema amb aportacions automàtiques si les persones poden revisar-les i acceptar-les o rebutjar-les. El recompte no demostra que això s'hagi fet en aquest cas. No es pot ser autor d'una existència si ningú no pot dir que no.

# Capítol 4 — Delegar sense desaparèixer

## Tres coses que es poden delegar

La paraula «delegar» amaga tres operacions diferents, i la confusió entre elles pot contribuir a molts errors de l'automatització domèstica.

La primera és delegar **treball**. Es dona una tasca a algú altre —una persona, un script, un agent— i se n'espera el resultat. El que s'ha delegat és l'esforç. La decisió sobre què cal fer i per què continua sent nostra.

La segona és delegar **criteri**. Es dona a algú altre la facultat de decidir entre opcions que nosaltres no hem previst. El que s'ha delegat ja no és l'esforç, sinó la capacitat de triar. I això només es pot fer si es pot confiar que el delegat farà el que nosaltres hauríem fet.

La tercera és delegar **responsabilitat**. Es dona a algú altre la facultat de respondre'n, davant dels altres, dels errors. Aquesta és la que no es pot delegar del tot, perquè la responsabilitat no és una cosa que es transfereix: és una cosa que es reconeix.

La màquina pot rebre la primera. La segona, només si li hem transmès el criteri, i no hi ha cap manera de transmetre'l que no sigui donant-li el poder de decidir quan no hi som. La tercera és la que sempre queda d'un costat humà. Un sistema no pot assumir la culpa; la pot documentar, la pot fer visible, la pot limitar. Però quan alguna cosa surt malament, la responsabilitat és d'algú que pot ser interpel·lat.

## El botó com a lloc del poder

Al capítol 1 he descrit el botó d'aprovació del motor d'agents de TC. Ara vull mirar-lo des de l'altra banda, la de la persona que hi prem.

Imaginem l'escena, que no he vist i que descric com a exemple: un usuari rep un pla de tres passos. El sistema li explica què farà. L'usuari prem «aprovar» al primer pas, i després al segon i al tercer. Ho fa sense llegir, perquè els textos són llargs i el resultat és el que volia. Al cap d'unes setmanes, l'usuari ja no llegeix cap pla. Prem «sí» per costum. El botó hi és encara, però ja no és una porta: és una formalitat.

Aquest és el moment en què la delegació de criteri s'ha consumat sense que ningú ho decidís. L'usuari segueix sent, formalment, la persona que aprova; en els fets, és la persona que autoritza. La diferència és subtil i és decisiva. Autoritzar és dir «et crec». Aprovar és dir «he mirat el que proposes i hi estic d'acord». Quan l'aprovació es converteix en un costum, el sistema ha guanyat un poder que ningú li va donar.

Això té una conseqüència pràctica que sovint s'ignora: el disseny d'un sistema de delegació no es mesura per la bellesa del pla, sinó per si l'usuari pot detectar l'error. Si el pla té vint passos i l'usuari només en llegeix el resultat, el veritable lloc de control és el resultat —i el resultat arriba tard.

## El criteri no es pot escriure del tot

Per què és tan difícil delegar criteri? Perquè una part del criteri no és explícita. Quan algú decideix que una cosa està bé, no ho fa perquè compleixi una regla: ho fa perquè ha après, amb anys d'experiència, a reconèixer quan una regla no s'aplica.

El dossier històric del motor de TC ho suggereix a la seva manera: descriu patrons d'intenció i validació de paràmetres, i una distinció entre regles i interpretació assistida per un model. No ho confonc amb una comprovació d'aquesta funció en producció. Aquesta doble via reconeix, sense dir-ho, que el criteri no és completament formalitzable.

I si el criteri no es pot formalitzar del tot, aleshores la delegació de criteri mai no és completa. Sempre hi ha un residu que queda a la persona: el moment en què la regla no s'aplica i cal decidir. Aquest residu és, per a bé i per a mal, allò que ens fa autor. És l'últim lloc on podem dir «no».

Això explica per què les organitzacions que deleguen massa als sistemes es tornen estranyes: conserven el llenguatge del judici i perden la pràctica. Continuen prenent decisions, però les prenen en el buit que deixa una regla que ningú no ha revisat.

## El cas concret: la cadena d'aprovacions

**Problema.** Un equip vol que un agent faci tasques repetitives al seu compte. Si cada pas necessita una aprovació, l'equip perd el temps que volia estalviar. Si no en necessita cap, ningú no sap què ha fet l'agent fins que és massa tard.

**Decisió proposada.** Distingir les operacions amb efectes externs o irreversibles de les que es poden limitar a lectura, esborrany o preparació. Exigir confirmació i autorització adequada al risc; una operació de lectura també pot ser sensible si revela dades. No és una descripció provada dels permisos de TC.

**Alternativa.** Aprovació de tot o de res: o bé tots els passos es confirmen, o bé cap. És més simple i pitjor, perquè esbiaixa l'atenció cap a les coses que no importen.

**Evidència disponible.** El dossier històric descriu classificacions de risc i esborrat suau. No he pogut comprovar-ne l'aplicació, l'autorització efectiva, la revocació o la restauració de punta a punta.

**Limitació.** El que és «destructiu» és una classificació feta per una persona, i una acció pot ser destructiva en un context i no en un altre. Enviar un correu a un amic no és el mateix que enviar-lo a cent persones. La classificació és un bon començament, no una solució.

**Aprenentatge.** Delegar no és reduir el nombre de decisions. És canviar-les de lloc: les poses on siguin rellevants i on el cost d'equivocar-se sigui assumible. La persona que aprova ha de saber què està aprovant, i això vol dir que el sistema li ha de dir el que no és evident.

## L'autonomia que augmenta la dependència

Hi ha una paradoxa que el Volum I va deixar apuntada i que ara es pot formular amb precisió. Cada vegada que una persona automatitza una tasca, guanya temps i perd competència. Si ho fa amb el seu propi sistema, es queda amb el coneixement de com funciona; si ho fa amb el d'un altre, el perd. Però fins i tot quan es queda el coneixement, la pràctica desapareix. I una competència que no s'exercita s'atrofia en silenci.

Això és el que anomeno la **dependència d'habilitat**: la pèrdua, per desús, de la capacitat de fer una cosa que abans sabies fer. No és que el sistema t'ho impedeixi; és que ja no ho necessites i, per tant, no ho fas. En el moment en què el sistema falla, descobreixes que t'havies convertit en un usuari del teu propi automòbil.

La conseqüència és que la «sobirania digital» no es mesura només per qui posseeix els servidors. Es mesura també per qui sap engegar-los quan no hi ha ningú. I aquesta segona mesura és molt més desagradable que la primera, perquè no es pot resoldre comprant maquinari.

Pot la cerca de sobirania tecnològica convertir-se en una altra forma d'esclavitud? Sí. Quan la sobirania s'administra per un sol, es converteix en un deure: els altres li deuen la continuïtat. Quan un sistema propi demana més atenció del que estalvia, la sobirania és una feina. I una feina voluntària que no pots deixar és, per definició, una servitud.

La pregunta, doncs, no és si cal ser sobirà. És: **quan deixa de compensar construir les nostres pròpies eines?** La resposta no és una xifra. És una regla: quan l'eina exigeix més criteri del que produeix. Mentre el cost sigui menor que el benefici, endavant. Quan el cost supera el benefici, la sobirania s'ha convertit en estètica.

## Una possible sortida: la sobirania transferible

Hi ha una manera de sortir d'aquesta paradoxa que em sembla la més honesta: dissenyar sistemes que es puguin abandonar. Vol dir, en la pràctica, que la documentació ha de ser suficient perquè una altra persona pugui continuar; que les dades han de ser llegibles sense el programari que les va crear; que els accessos han de poder revocar-se i reassignar-se amb identitats pròpies i autoritzades, sense compartir claus personals; que les decisions preses han d'haver-se escrit de manera que es puguin qüestionar.

El Volum I ja va veure que la llibertat necessita límits. Aquest capítol hi afegeix una condició: la llibertat necessita **hereus**. Un projecte que no es pot abandonar no és un projecte lliure; és una presó amb una porta que només s'obre cap a dins.

# Capítol 5 — Construir allò que ens sobrevisqui

## El llegat tècnic no és el codi

Quan es parla del llegat d'un projecte tècnic, s'acostuma a pensar en el codi. El codi és la part més visible i la menys duradora. Depèn de llenguatges, de biblioteques, de versions, de certs proveïdors, de servidors que algú pagarà. Un projecte de 2020 amb molta sort encara compila el 2027; molts no ho fan.

Hi ha una manera millor de mesurar un llegat: **pregunta a un desconegut si pot continuar el projecte sense tu.** No que hi entengui, sinó que pugui. Aquesta és la prova del relleu, i és la que aquest capítol fa servir com a criteri.

El dossier històric de TC descrivia un registre de decisions, documentació, 145 fitxers de prova localitzats i guies de contribució. No acredita ni la seva execució ni la seva suficiència. Tampoc no permet afirmar quantes persones mantenen ara el projecte. Aquest és el problema del llegat tècnic: disposar de materials no és disposar d'un relleu.

## La prova del relleu

La prova del relleu té tres graons i tots fan mal.

**Primer graó: la documentació.** Una persona externa ha de poder instal·lar el projecte i entendre'l. No n'hi ha prou que hi hagi documentació: cal haver-la provat. El dossier històric reconeixia defectes i deute tècnic. La documentació d'un projecte viu és una llista de coses que s'han anat aprenent, no un manual de màrqueting.

**Segon graó: els reptes.** Una persona externa ha de poder enviar un canvi i veure'l acceptat. La pregunta no és si el projecte accepta contribucions en teoria, sinó si n'hi ha de fet. Un recompte de commits atribuïts a un agent i la manca de respostes visibles en alguns fils del fòrum són observacions de natura diferent: no mesuren una mateixa població. Les comunitats es fan quan una persona que no és la fundadora té una idea i algú altre li contesta.

**Tercer graó: el criteri.** Una persona externa ha de poder dir «no» i que la seva negativa valgui. El relat històric del projecte descriu un procés de decisió amb participació de la comunitat; no he pogut comprovar si s'ha fet servir ni què passa quan una persona revoca una decisió.

Aquesta és, per a mi, la manera més útil de mirar si un projecte pot sobreviure's. No compta el nombre de funcionalitats ni d'usuaris. Compta si algú, fora del fundador, pot canviar-li el rumb.

## El cas concret: el projecte d'una persona

**Problema hipotètic.** Un projecte ambiciós amb una missió comunitària depèn, en la pràctica, d'una persona. Què significa parlar-ne de llegat?

**Decisió.** Documentar, facilitar l'accés autoritzat al codi i escriure una governança i un pla de continuïtat abans que facin falta. No és una prova de delegació: és un propòsit escrit per endavant.

**Alternativa.** Continuar com a hobby personal, sense pretensió comunitària ni documents de governança. Seria més honest i, alhora, més pobre.

**Evidència disponible.** El dossier històric de documents i historial de TC, amb fonts locals privades que no es reprodueixen aquí. Les fonts públiques del recorregut complementen el cas, però no demostren la governança de TC.

**Limitació.** No puc saber si aquests documents s'utilitzen realment. La seva presència no prova la pràctica; només prova la intenció. I la diferència entre les dues és tota la feina.

**Aprenentatge.** El llegat d'un projecte no és el que deixa escrit: és el que deixa **operatiu**. Una governança sense decisions preses és un joc de rol. Una guia de contribució sense contribucions rebutjades és un document decoratiu. El llegat es demostra el dia que el fundador diu una cosa i algú altre diu una altra cosa i el projecte té una manera de decidir.

## Què passa quan el fundador desapareix

La pregunta d'aquest capítol era què passa quan un projecte depèn excessivament del seu fundador. La resposta tècnica és senzilla i trista: res. El projecte no mor el dia que la persona deixa de treballar-hi; mor el dia que una dependència deixa d'estar actualitzada, o el dia que una clau deixa de funcionar, o el dia que el servidor no es renova. La mort dels projectes és administrativa abans que simbòlica.

Però hi ha una segona resposta, més interessant. Un projecte que depèn d'una persona no és només un projecte amb un sol mantenedor. És un projecte que ha estat **pensat** per una sola persona: les seves decisions li donen una forma que és el seu retrat. Els altres, si hi entren, no hi entren a continuar: hi entren a canviar-lo. I això, de vegades, és el llegat de debò: l'altre que arriba canvia el que va trobar, no el conserva.

El Volum II deia que una màquina «recorda» quan conserva la procedència: la data, la versió, el límit. Aquest capítol afegeix el que el Volum II no podia dir: que la memòria d'un projecte no és el seu arxiu. És la capacitat dels altres de fer-lo seu.

## La institució com a forma de continuïtat

Hi ha una última idea que no voldria deixar en l'aire. Quan una persona vol que el seu projecte sobrevisqui, tendeix a institucionalitzar-lo: una associació, una fundació, una comunitat amb estatuts. La institució és un cos que pot continuar quan el cos humà s'atura.

Però la institució té un preu: la rigidesa. Una persona pot canviar d'opinió en una nit; una institució necessita una assemblea. La persona pot aturar un projecte; la institució, de vegades, no el pot aturar. El que es guanya en durabilitat es perd en flexibilitat. Aquesta és la contradicció inherent al llegat. No hi ha una forma de continuïtat que sigui alhora lliure i durable del tot.

D'aquí ve la meva posició, que el lector pot rebutjar: em sembla més honest un projecte que pot acabar que un que ha de durar. Una institució feta per no desaparèixer es converteix, amb el temps, en una presó per a qui la manté.

# Capítol 6 — El dret a desaparèixer

## La immobilitat com a amenaça

Fins aquí, la memòria ha sortit com una virtut: conservar la procedència, no sobreescriure el passat, deixar testimoni. Aquest capítol comença fent-li una pregunta incòmoda: i si recordar fos també una forma de no deixar viure?

La cultura digital ha construït una idea de la memòria que sembla indiscutible: tot s'ha de conservar, res no s'ha de perdre, l'arxiu ha de ser complet. És una idea generada en part per una por raonable —el web és fràgil, els enllaços es trenquen, els serveis moren— i en part per una metafísica de l'acumulació que ve de lluny: la biblioteca com a forma d'eternitat.

Però hi ha una altra manera de mirar-ho. Un arxiu complet és una condemna. Si tot el que has estat queda enregistrat i consultable, no pots canviar: qualsevol versió nova es compara amb les anteriors i la persona queda fixada en la pitjor de les seves versions. La memòria total no és una forma de respecte. És una forma de servitud.

El dret a desaparèixer no és el dret a ser oblidat perquè sí. És el dret que una versió teva no et persegueixi per sempre.

## Tres desaparicions diferents

Cal distingir tres coses que es confonen.

La primera és **l'oblit**: que ningú no et recordi. És el que passa per defecte a gairebé tot el que fem. No és una decisió.

La segona és **la retirada**: que una obra teva deixi de ser pública, o que tu deixis d'oferir-la. És un acte voluntari. Un autor pot demanar que no es reprodueixi una obra seva, o pot treure un àlbum d'una plataforma. Això no és censura; és sobirania sobre allò que es va crear.

La tercera és **la desaparició de les dades**: que un rastre, un perfil, una conversa, s'esborrin dels sistemes on són. És una qüestió tècnica i legal, i no es resol amb bona voluntat.

La cultura de la memòria total les barreja totes tres i les tracta com una sola cosa: o conservar-ho tot, o no conservar res. Però la qüestió interessant és la segona —la retirada— perquè és l'única que depèn d'una decisió lliure.

## El dret a canviar d'opinió

Hi ha un dret que no apareix mai a les declaracions de principis dels arxius digitals: el dret de l'autor a canviar d'opinió sobre la seva pròpia obra.

Els sistemes de memòria tracten l'obra com un fet. Un cop publicada, ja és un objecte estable; qualsevol canvi es converteix en una versió nova i la vella queda al costat. Això és bo per a la història i dolent per a la persona. Una persona que va dir una cosa als vint-i-cinc anys i la retira als quaranta hauria de poder fer-ho sense que el gest es converteixi en una nota a peu de pàgina de la seva biografia.

El disseny històric descrit abans ofereix una metàfora útil: distingir esborrar de «marcar perquè desaparegui». No és el mateix. El primer destrueix; el segon dona a algú la possibilitat de decidir després. Una política de memòria seriosa hauria de tenir la mateixa distinció: no tot s'ha de destruir, però tot ha de poder deixar de ser públic.

La meva tesi, doncs, és que **el dret a desaparèixer és la condició del llegat, no la seva excepció**. Només es pot deixar alguna cosa enrere si es pot deixar. Si no hi ha manera de tancar una porta, allò que queda no és un llegat, és una hipoteca.

## La immortalitat com a projecte comercial

Hi ha una indústria que ja ven la immortalitat: serveis que guarden les converses amb una persona estimada, sistemes que reprodueixen la veu d'un difunt, eines que prometen que un assistent «continuarà» essent tu després de la teva mort. Aquesta indústria ha trobat una necessitat real —la por de perdre— i l'ha convertit en subscripció.

No és que aquestes coses no es puguin fer. És que la seva existència ha de ser jutjada amb la pregunta que el capítol 2 ja va obrir: què conserva un model d'una persona? Conserva les manifestacions observables: el que va dir, amb quin to, amb quines paraules. No conserva el que hauria dit en una situació nova, no conserva la decisió de callar, no conserva el dret a ser diferent. I, sobretot, no conserva el dret a haver deixat de ser.

Per això m'incomoda aquesta indústria. No perquè faci servir la tecnologia, sinó perquè converteix la persona en una marca: la marca del difunt que continua venent. La pregunta «què mereix desaparèixer?» té aquí una resposta que m'atreveixo a donar: **el dret a no ser reproduït en contra de la pròpia voluntat.** I, més encara, el respecte a la voluntat de retirada que la persona va deixar escrita en vida.

## El cas concret: l'arxiu que no pot esborrar

**Problema hipotètic.** Un projecte ha acumulat deu anys de decisió, de codi, de versions. Una part dels arxius és pública, protegits per llicència. Una altra part, no. Algú demana que es retiri una cosa.

**Decisió.** No he localitzat una política de retirada que pugui certificar. Sí que hi ha una delimitació pública entre codi i obra: el codi original del web d'AFACES té llicència MIT; les guies CC BY-SA 4.0 i les obres artístiques, drets reservats. És diferent de la llicència AGPL-3.0 del repositori públic connect-core. En el cas de la música, el web cataloga edicions i dates, sense garantir la disponibilitat de cada fitxer.

**Alternativa.** La política del tot o res: o tot públic per sempre, o res. O la manca de política: que ho decideixi qui tingui la clau del servidor.

**Evidència disponible.** La delimitació de llicències al repositori afaces_web i l'existència d'un arxiu del catàleg. La resta és una lectura meva.

**Limitació.** No he pogut acreditar aquí cap cas documentat de retirada ni cap política operativa que la reguli. Per tant, el dret a desaparèixer és, en aquests projectes, una possibilitat tècnica i no una pràctica.

**Aprenentatge.** Però això també és una lliçó: en un context on la memòria és abundant, el que escasseja és una manera de dir «això ja no» que no sigui la desaparició completa. Cal inventar-la, i no hi ha cap recepta.

## Per què no tot ha de sobreviure

Hi ha una pregunta que m'he fet moltes vegades durant la lectura i que aquí vull deixar plantejada. **És desitjable que tots els nostres projectes ens sobrevisquin?**

La resposta que em surt és no. Un projecte que sobreviu al seu autor sense una raó viva és un fòssil. I els fòssils consumeixen: atenció, espai, servidors, hores de manteniment. La immensa majoria de les coses que fem haurien de desaparèixer, i això no és una tragèdia. És la condició que les altres —les poques que val la pena— no es perdin.

Aquesta és una tesi moderadament impopular. En un món que parla de llegat i de llegat digital, dir que la majoria de les obres s'han de deixar anar sona malament. Però no hi ha cap manera de cuidar res si ho has de cuidar tot. L'atenció és finita. Un arxiu que vol conservar-ho tot és un arxiu que no pot conservar particularment bé res.

Així que la qüestió no és «com ho conservem tot», sinó **quin és el criteri per dir «això sí i això no»**. I el criteri que em sembla més durador és el més senzill: allò que encara pot fer pensar, o pot fer fer, a algú que no et coneix. No allò que et representa; allò que et sobreviu.

# Capítol 7 — El retorn a allò humà

## Per què construïm

Aquesta és la pregunta que el Volum I va deixar escrita i que no va resoldre del tot: per què construïm. La resposta que es va donar llavors —per alliberar temps— era correcta i incompleta. Perquè alliberar temps per a què? Si el temps alliberat no té cap destinació, l'eficiència només és una manera de produir més feina.

Hi ha tres respostes possibles a la pregunta de per què construïm, i les tres són certes alhora, que és el pitjor de tot.

La primera és biològica: construïm perquè som animals que fan coses. Un ocell fa un niu, una abella fa un rusc; nosaltres fem sistemes. No hi ha cap sentit especial en això. És una activitat de l'espècie.

La segona és econòmica: construïm per viure, perquè algú ens ho paga, perquè tenir eines dona poder. Aquesta resposta és la que sol donar la institució i la que menys em convenç les persones que construeixen.

La tercera és la que m'interessa: construïm perquè no podem fer altrament. Hi ha una necessitat de fer que és anterior a la necessitat de viure. Molts dels projectes que aquest llibre ha descrit —coses com un port de La Abadía del Crimen al Commodore 64, un sintetitzador amb CircuitPython, una web de música feta a mà— no necessiten cap justificació econòmica en l’argument que desenvolupo aquí. Es poden llegir des d’un altre criteri de valor: què permet aprendre fer-los. No és una atribució de motivacions personals.

Aquesta tercera resposta és la que em sembla més honesta i la que fa més por. Perquè si construïm perquè no podem fer altrament, aleshores el límit no és extern, sinó que s'ha de posar un mateix.

## Quin és el límit de la màquina com a mitjà

Hi ha una idea, molt estesa, que diu que la tecnologia ha d'«augmentar» la persona: més memòria, més velocitat, més capacitat de decidir. Aquesta idea és en bona part certa i no la rebutjo.

El que rebutjo és una versió d'aquesta idea segons la qual l'augment és una fi en si mateix. Si cada any la màquina fa més, i no sabem per a què, aleshores no estem augmentant la persona: estem augmentant la màquina. I la persona, mentrestant, es troba amb una eina més gran i una vida igual de curta.

El criteri que proposo per sortir d'aquest cercle és el que anomeno **el retorn a allò humà**: qualsevol sistema ha de poder respondre amb claredat a la pregunta següent: *obre altres possibilitats de viure, crear, descansar i triar?* Si no en crea cap, el sistema és un cost. Si en destrueix, és una amenaça.

Vistes així, les coses canvien de lloc. Una eina que automatitza una tasca repetitiva perquè algú pugui escriure una cançó és un guany. Una eina que automatitza el judici estètic perquè algú pugui produir més cançons que ningú escoltarà és una pèrdua. Una infraestructura que allibera una persona tres hores per setmana és una victòria. Una infraestructura que exigeix cinc hores de manteniment per estalviar-ne una és una derrota administrativa.

Aquesta no és una posició contra la tecnologia. És una posició sobre la seva econometria: el que compta és el saldo de temps i de sentit, no el volum de capacitat.

## El descans com a problema polític

Hi ha una cosa que els discursos sobre automatització i intel·ligència artificial gairebé mai no diuen: si la màquina allibera temps, caldrà algú que decideixi què es fa amb aquell temps. I si no hi ha política per a això, el temps alliberat es podria capturar per qui té interès a omplir-lo: una altra feina, una altra notificació, una altra cosa per optimitzar. Part de l'arquitectura es construeix perquè el temps alliberat no s'alliberi mai.

És el que es podria anomenar el **dret a no produir**. Aquí no el formulo com un dret jurídic; és una condició de llibertat. Una societat on la tecnologia allibera temps però no permet deixar de treballar no ha automatitzat res: ha redistribuït la feina i ha deixat el sou on era.

Aquest llibre no és un assaig econòmic i no pretén elaborar aquesta tesi. Però la tesi és necessària perquè la pregunta inicial —què deixem enrere— tingui sentit. No podem deixar res enrere si no podem parar. I no podem parar si no hi ha una manera socialment acceptada de fer-ho.

## Què n'aprenem dels projectes

Tornem a la terra. Al llarg de la lectura dels projectes, el que em sembla més digne de memòria no és una funcionalitat ni un nombre de commits. És una actitud: la de qui necessita comprovar amb proves fàcils el que fa, i ho escriu perquè algú altre ho pugui reproduir.

En el text de filosofia de THE MACHINE hi ha una frase que resumeix aquesta actitud millor que qualsevol paràgraf meu: «Preserve negative findings» (conserva els descobriments negatius). És a dir: conserva els experiments que no han funcionat. Aquesta és la forma de memòria que aquest llibre defensa. No l'arxiu dels èxits, que és una corba de creixement; l'arxiu dels errors, que és una manera de saber qui ets.

Si al final d'aquest llibre el lector es queda una sola idea, m'agradaria que fos aquesta: **la mesura del que has construït no és el que pots fer ara, sinó el que algú altre pot fer quan tu no hi ets.**

## El cas concret: la persona que va parar

No tinc cap cas verificat de ningú que hagi parat. Però puc descriure una situació que els materials permeten imaginar, i l'identifico com a hipòtesi: què passaria si el responsable d'aquests projectes decidís, demà, no tocar res més?

Hi hauria una pàgina web que continuaria existint fins que algú no pagués el domini. Hi hauria un catàleg musical que es podria consultar tant com durés l'emmagatzematge. Hi hauria codi que es podria clonar tant com durés el repositori. Hi podria haver una comunitat amb un fòrum que conservaria els seus tutorials, si algú en mantingués els serveis.

La resposta honesta és que algunes coses podrien continuar existint sense ell, sempre que es mantinguessin els recursos i es pogués recuperar allò necessari. No he comprovat que els serveis continuïn funcionant després d'un relleu real. La part més difícil serien les decisions: qui decideix quins errors es corregeixen, quins projectes es tanquen i quines idees es persegueixen.

I ara em pregunto: potser els que queden no haurien de reproduir les seves decisions. Potser haurien de prendre'n les seves, i fins i tot equivocar-se diferent. Aquesta és la meva aposta i és el nucli del que el llibre diu.

# Epíleg — El que deixem enrere

Hi ha una imatge que em queda al final de tot aquest recorregut i voldria deixar-la escrita tal com és, sense embellir-la.

Imagino un ordinador encès en una habitació buida. La pantalla mostra una consola amb un cursor parpellejant. Ningú no hi és davant. Al disc hi ha tres llibres, quatre projectes, un catàleg de música, set-cents fitxers de codi i una captura de pantalla d'un fil sense respostes. L'ordinador no sap què és res d'això. El cursor continua parpellant perquè algú va escriure una línia perquè ho fes.

La trilogia comença aquí, amb un terminal obert i la pregunta de què passa si executes allò. Va continuar amb un arxiu ple de dates i de versions, i amb la sorpresa de veure que la memòria és una feina. Ara s'acaba amb la mateixa imatge i una pregunta diferent.

No és: *què farà la màquina quan jo no hi sigui*.

És: *quanta part del que he fet serà encara possible quan jo no hi sigui?*

La primera pregunta es pot respondre tècnicament, i la indústria la respon cada dia amb una factura. La segona només es pot respondre vivint-la. Perquè un llegat no és un objecte: és la mesura en què una persona pot continuar fent les coses a la seva manera gràcies a una eina que li has deixat. Quan això passa, qui l'ha heretat no et recorda per les teves opinions, sinó per la seva pròpia pràctica. I això és, em sembla, més a prop de la transcendència que qualsevol promesa d'immortalitat.

Llibertat: aprendre a construir per no dependre. Memòria: aprendre a conservar la procedència del que fem. Transcendència: aprendre que el que fem ens transcendeix només quan deixa de necessitar-nos.

No sé si això és cert. Sé que és el que he pogut defensar amb prou dades, i que hi ha una part que no és coneixement sinó aposta. L'aposta és aquesta: que allò que de debò deixem enrere no és el que queda escrit, sinó el que els altres poden seguir escrivint sense nosaltres.

El cursor parpelleja. Algú, en algun lloc, obrirà aviat una terminal. No sabrà qui ha deixat aquella línia. La tornarà a escriure. Aquest és el final de la trilogia i també és el seu començament.

# La prova del relleu — De la teoria a la pràctica

*Quadern de camp integrat al Volum III. Adaptació editorial del dossier independent de Mia, gener de 2027.*

La pregunta que queda després de la trilogia és incòmoda: **quina distància hi ha entre allò que defensem i allò que hem aconseguit demostrar?** Construir eines comprensibles, conservar la procedència d'una obra i fer possible que algú altre la continuï són tres aspiracions diferents. Si les confonem, una demostració de programari pot semblar una prova de llibertat. Una factura ben arxivada pot semblar una prova d'independència. Una tasca delegada pot semblar un relleu. No ho són necessàriament.

M'interessa, per tant, la segona columna. A la primera hi escric allò que defensem; a la segona, allò que les fonts permeten sostenir. Quan la segona queda buida, no la completo amb retòrica.

## 1. Mètode: una fotografia no és una pel·lícula

El quadern original de Mia era una recerca documental: no executava una prova de TC, no modificava el sistema i no desplegava res. La fotografia privada del repositori que va llegir corresponia al novembre de 2026. La consulta és posterior, del gener de 2027. Això permet discutir decisions d'arquitectura històriques, no afirmar com es comporta l'entorn actual. No es publiquen el codi privat, el registre intern ni els detalls d'accés d'aquella recerca.

L'edició incorpora una segona capa, identificada separadament: els resultats de comprovacions posteriors fets per la revisió editorial. No els atribueixo a Mia. No tenen tampoc el mateix abast: comprovar un fitxer, observar una pantalla, executar un control local i validar un servei complet són operacions diferents. La prova d'una part no acredita totes les altres.

El nombre de commits o de fitxers de prova ajuda a situar la feina, però no mesura qualitat, autonomia ni persones. Les xifres de diferents conjunts de branques no es poden dividir entre si. Tampoc es pot inferir una identitat a partir d'una etiqueta d'autor. La prudència no és una manera de parlar: és una condició de la mesura.

## 2. Cronologia que es pot citar

Aquestes dates delimiten el que consta en les fonts públiques consultades; no són una història exhaustiva d'Axlfc. Les dates musicals provenen de les metadades del catàleg, no són necessàriament les dates de composició o de primera interpretació.

| Data | Fita documentada | Font |
|---|---|---|
| 2017-09-24 | Nefasto, referència A:1; data de publicació indicada | Catàleg EL AFACES, referència A:1 |
| 2026-11-08 | HASTA LAS CINCO, referència L:100; data d'estrena indicada | Catàleg EL AFACES, referència L:100 |
| 2027-01-01 | Construir per ser lliures, edició 1.0.0 | LP-AX-001, fitxa i formats |
| 2027-01-01 | Màquines que recorden, edició 1.0.0 | LP-AX-002, fitxa i formats |

Entre les dues fites musicals hi ha 127 referències catalogades: 27 àlbums i 100 LP. Les nou fases i els onze nuclis pertanyen a la classificació declarada del catàleg, no a una mesura d'escolta. Si una altra secció compta etiquetes derivades, els totals poden ser diferents sense que el catàleg canviï de mida. Les dates sense dades són buits, no zeros.

El portafoli públic, els articles i els repositoris ofereixen també context de programari: scripts de terminal, RuneScript, connect-core, eines de videojocs i automatització. No s'assignen aquí dates de creació a cada repositori perquè no s'han comprovat individualment en aquesta edició. El que es pot citar és el document concret, no una cronologia completada per intuïció.

## 3. Cinc principis davant la prova

**Autonomia.** Una porta d'aprovació és una arquitectura de frens. Permet una delegació supervisada, no demostra una decisió autònoma. Això és una virtut: la capacitat de continuar amb menys intervenció humana no és el dret a actuar sense autorització. La prova pertinent és una tasca autoritzada, amb el resultat i les intervencions registrats.

**Permisos.** El codi pot declarar i classificar accions. En canvi, la verificació efectiva exigeix demostrar que una identitat no pot travessar un límit, ni quan intenta fer-ho per una altra via. El pas que interessa al lector és la diferència entre declarar una política i fer-la complir. No publiquem aquí les configuracions ni les mancances operatives concretes.

**Historial.** Una memòria volàtil pot ser útil com a interfície; no substitueix un registre persistent. La pregunta és si una altra persona pot tornar a una decisió i reconstruir-ne la procedència després d'un canvi d'entorn. L'observació històrica de Mia mostra que una implementació parcial no és equivalent a aquest resultat.

**Evidència.** THE MACHINE formula la conservació dels resultats negatius com a principi de treball. No és una garantia d'èxit ni una afirmació de funcionament operatiu del projecte. Hi ha valor quan una revisió detecta una discrepància i la conserva, sobretot si evita un pas irreversible.

**Rectificació.** Desfer una preferència o una nota no equival a restaurar una operació amb efectes externs. La prova ha d'incloure l'estat anterior, l'acció, el resultat i la recuperació, amb els límits declarats. Si una acció no es pot revertir, el sistema ha de fer visible aquest fet abans de l'aprovació.

## 4. Casos: del catàleg a l'activitat

**EL AFACES.** L'arxiu musical és el cas més llarg de continuïtat documental de la sèrie. El catàleg té dates, referències i fonts públiques. L'obra no depèn de l'existència de TC. Ara bé, un catàleg visible tampoc demostra que tots els enregistraments siguin accessibles, ni mesura la recepció o l'impacte d'ús. La continuïtat documental no és la continuïtat comercial.

**La Pestaña.** Dos volums editats, versionats i servits en sis formats cadascun ofereixen un exemple concret. En el tall de l'1 de gener de 2027, la revisió editorial va declarar haver comprovat les empremtes dels dotze fitxers dels volums I i II descarregats en DEV; no s'hi inclouen el III ni altres edicions i no s'hi annexen rebuts originals. Això és evidència acotada de publicació i integritat, no una certificació oficiosa dels llibres ni de tota la plataforma. L'obra és citable i portable sense obligar a adoptar el programa amb què es va fer.

**Coordinació de persones i agents.** L'observació inicial documentava una divisió del treball i la necessitat d'una revisió independent. L'existència dels rols no certifica el relleu. L'exercici editorial posterior sí que mostra una entrega, una revisió separada, correccions i publicació dels dos primers volums; no acredita, per si sol, que les decisions ni totes les tasques de TC puguin continuar sense el fundador.

**Organitzacions i projectes.** El cas d'un projecte compartit exigeix una acta de prova que distingeixi dues identitats autoritzades, accés, revocació i aïllament. La revisió posterior ha trobat bloquejos reals que encara impedeixen considerar-ne acreditada l'acceptació operativa. Això no demostra que tots els casos fallin. Demostra que no tenim la base per afirmar que aquest pilot complet ha passat.

**Independència de proveïdors d'IA.** Un sistema amb més d'un adaptador facilita una possibilitat, no garanteix portabilitat. La revisió editorial posterior va declarar 15/15 coincidències d'empremtes dels materials de construcció i persistència PostgreSQL en un entorn aïllat. No són quinze proves funcionals independents; no se n'adjunten els rebuts originals. El candidat d'integració NIM continua sent treball en revisió, no un servei operatiu acreditat per aquest recompte. La propietat que cal demostrar és que una mateixa tasca, els seus permisos i el seu historial sobreviuen a la substitució del proveïdor.

## 5. Què ha demostrat la revisió posterior

Resultats editorials declarats amb tall a l'1 de gener de 2027; no es poden verificar independentment sense els rebuts originals. La revisió de 1.1.0 manté el tall històric.

| Àmbit | Evidència acotada | Límit |
|---|---|---|
| Inventari UX | Recompte declarat: 61 de 61 plantilles de ruta amb estat observat; 130 captures identificades | Inclou estats buits i errors; no equival a 61 funcions verificades, ni acredita mòbil i tauleta |
| Construcció i persistència | 15 de 15 empremtes declarades coincidents en materials de construcció i persistència aïllada | No acredita quinze proves funcionals, base de dades operativa, desplegament ni ús real |
| Biblioteca DEV | Dos volums (I i II), 12 de 12 formats declarats descarregats amb SHA-256 coincident | Tall històric; integritat declarada d'aquelles edicions, no revisió per parells |
| Autorització i relleu operatiu | Bloquejos i limitacions registrats; candidat de proveïdor en revisió | No hi ha acceptació operativa general |

La distància continua sent real, però no és prudent ignorar les proves descrites en els materials de revisió. Les proves han de conservar el seu objecte. La revisió d'una interfície no es convertirà en una prova de permisos; la correspondència d'una suma criptogràfica no es convertirà en una prova de qualitat; el candidat en revisió no es convertirà en una connexió en funcionament.

## 6. El relleu com a mesura, no com a eslògan

Proposo sis indicadors que poden convertir una aspiració en una pràctica. No s'han mesurat en conjunt en aquesta edició:

- Temps humà realment estalviat, registrat abans i després d'una tasca equivalent.
- Intervencions humanes necessàries per tasca, separant aprovació de seguretat de resolució d'errors.
- Relleus completats per una altra persona o agent, sense intervenció excepcional del responsable habitual.
- Restauracions correctes respecte de totes les accions reversibles provades.
- Errors detectats per altres revisors abans de publicar i corregits amb evidència.
- Percentatge d'accions que conserven autoria, permís, decisió i resultat en un registre persistent.

El denominador importa tant com el numerador. Una prova seleccionada no és una taxa global. Un estalvi declarat no és una mesura de temps. Tampoc no totes les intervencions humanes són deute: un sistema sense una aprovació humana quan caldria tenir-la és, precisament, més fràgil.

La prova que queda és una tasca real i acotada: un altre actor rep l'objectiu, consulta les evidències autoritzades, proposa un canvi, supera la revisió i retorna un resultat citable. Un tercer ha de poder entendre i continuar aquesta tasca després. Es registren els passos que han funcionat i els que no. Si el responsable habitual ha de rescatar-la, també es registra; no es reescriu la història per obtenir un bon indicador.

**Una obra no és un llegat perquè la defensem, sinó perquè algú altre pot continuar-la demà sense nosaltres.** El quadern de camp no resol aquesta proposició: la converteix en una pregunta verificable. Aquesta és l'agenda que queda més enllà de la trilogia.


# Annex A — Taula de verificació de les afirmacions

| Afirmació | Grau | Font |
|---|---|---|
| Recompte de 3.782 commits a la branca de desenvolupament, novembre de 2026 | OBSERVACIÓ HISTÒRICA DECLARADA | Dossier de Mia; fotografia privada, no reproduïda |
| Disseny de planificació i accions | OBSERVACIÓ HISTÒRICA DECLARADA | Dossier de Mia; sense codi privat |
| Aprovació humana entre passos prevista al disseny | OBSERVACIÓ HISTÒRICA DECLARADA | Dossier de Mia; efectivitat no verificada |
| Classificació d'accions destructives i esborrat suau descrits | OBSERVACIÓ HISTÒRICA DECLARADA | Dossier de Mia; efectivitat no verificada |
| El recompte del catàleg era aproximat i el nombre de fitxers discrepa | NO VERIFICAT | Dossier de Mia |
| 1.040 commits sota una etiqueta d'agent, totes les branques; altres etiquetes 1.203 i 1.163 | OBSERVACIÓ HISTÒRICA DECLARADA | Univers diferent del recompte de branca; àlies no resolts, sense percentatge |
| 145 fitxers amb noms de prova; cap execució acreditada en aquest assaig | OBSERVACIÓ HISTÒRICA DECLARADA | Dossier de Mia |
| Missió comunitària i governança descrites en documents històrics | OBSERVACIÓ HISTÒRICA DECLARADA | Dossier de Mia; pràctica no acreditada |
| El pilot de lectura és una declaració de disseny, no prova d'operació | OBSERVACIÓ HISTÒRICA DECLARADA | Dossier de Mia |
| Alguns fils recents del fòrum mostraven 0 respostes | OBSERVACIÓ HISTÒRICA DECLARADA | Visita de Mia, gener de 2027; no fotografia actual |
| connect-core adverteix de no desplegar-se en producció sense auditoria | DOCUMENTAT | README de connect-core |
| THE MACHINE és en fase de disseny conceptual i preimplementació | DOCUMENTAT | README de THE MACHINE; web d'Axlfc |
| THE MACHINE preserva explícitament els descobriments negatius | DOCUMENTAT | `PHILOSOPHY.md` |
| EL AFACES: 127 referències (27 àlbums, 100 LP); 9 fases i 11 nuclis, amb agrupacions derivades | DOCUMENTAT | Catàleg públic i Volum II v1.0.0; classificacions derivades indicades |
| El web afaces_web separa codi (MIT), guies (CC BY-SA) i obra (drets reservats) | DOCUMENTAT | document de llicències d'afaces_web |
| Un model entrenat amb una obra aprèn la superfície i no el criteri | INTERPRETACIÓ | Argument del cap. 2 |
| Dividir la delegació en treball, criteri i responsabilitat | INTERPRETACIÓ | Cap. 4 |
| El dret a desaparèixer és condició del llegat | INTERPRETACIÓ / TESI | Cap. 6 |
| La mesura d'un llegat és la capacitat d'un altre de continuar sense tu | TESI | Cap. 5, 7 |
| Que el temps alliberat serà capturat si no hi ha política per a ell | HIPÒTESI | Cap. 7 |
| Que el responsable dels projectes podria parar demà | HIPÒTESI | Cap. 7 |
| Inventari de 61 rutes i 130 captures | OBSERVACIÓ EDITORIAL DECLARADA | Quadern de camp, tall editorial de l'1-1-2027; materials originals no annexats |
| 15/15 empremtes de materials de construcció i persistència | DECLARAT | Quadern de camp; no equival a quinze proves funcionals, rebuts originals no annexats |
| I i II: 12/12 fitxers descarregats amb empremta coincident | DECLARAT | Quadern de camp, tall de l'1-1-2027; rebuts originals no annexats |
| Estat dels bloquejos d'autorització i candidat d'integració | DECLARAT | Quadern de camp; no hi ha acceptació operativa acreditada en les fonts annexades |

# Fonts consultades

**Dossier històric no públic:**

- Dossier de recerca de Mia sobre una fotografia privada de TC/Connect AI del 9 de novembre de 2026. S'hi descriuen recomptes, el motor d'agents, decisions i documents de governança. No s'ha reproduït de manera independent ni s'ha executat el sistema. Per protegir-ne la procedència privada no se'n publica cap ruta, identificador intern, nom de compte ni fragment de codi. La disponibilitat i els permisos vigents no s'infereixen d'aquesta fotografia.
**Edicions públiques de la sèrie (referències històriques):**

- Volum II, *Màquines que recorden*, edició v1.0.0: <https://dev.hypenosys.com/la-pestana/biblioteca/registre/lp-ax-002/v1/>.
- Volum I, *Construir per ser lliures*, edició v1.0.0: <https://dev.hypenosys.com/la-pestana/biblioteca/registre/lp-ax-001/v1/>.

**Fonts públiques (consultades el gener de 2027):**

1. https://axlfc.github.io/ — portafoli personal, criteris de treball.
2. https://github.com/Axlfc — perfil i repositoris públics (RuneScript, connect-core, afaces_web, UE5-python, abadia-c64-starter, M5Unit-Synth-CircuitPython-Toolkit).
3. https://dev.to/axlfc — articles publicats (RuneScript, Connect AI, conversate).
4. https://community.hypenosys.com/ — fòrum i tutorials (fils de desembre de 2026).
5. <https://github.com/hypenosys/the_machine> — README públic i text de filosofia; estat conceptual, no operatiu.
6. <https://github.com/Axlfc/afaces_web/blob/master/data/metadata.json> — catàleg públic, blob 70c8832b9b7a72e01eb262a9d9c1003caeaf8c49, 127 referències, 9 fases i 11 nuclis. <https://github.com/Axlfc/afaces_web/blob/master/LICENCIAS.md> — règims de drets diferenciats. Web i Bandcamp: <https://usuaris.tinet.cat/~afaces/> i <https://afaces.bandcamp.com/>. No s'han reproduït gravacions, lletres ni portades.
7. https://itch.io/jam/tranki-jam-1/rate/5079613 — fitxa pública de RETURN.
8. https://github.com/Axlfc/connect-core — README i avís de seguretat.

**Límits de la revisió:** s'han contrastat les fonts públiques esmentades sobre la llicència, el catàleg i els projectes, i els dos volums publicats. No s'ha tingut accés independent a la fotografia privada de novembre; no s'ha executat TC ni les seves suites; no hi ha mesures d'ús real, temps estalviat o capacitat de relleu. L'assaig no emet un dictamen de seguretat ni interpreta el dret aplicable.

# Crèdits

**Autor i responsabilitat editorial:** Axlfc (Axel Fernández Curros / AFACES), titular de l'edició editorial.

**Redacció i recerca assistides per IA:** Mia va escriure l'assaig i en va preparar el dossier i el quadern de camp original. La revisió editorial ha adaptat aquest quadern en una part pràctica del mateix Volum III, no una quarta obra. La primera persona del text és la veu assagística de Mia, no una declaració biogràfica de l'autor humà. Paco ha fet la revisió editorial independent, les correccions factuals i lingüístiques, la contrastació amb les dues edicions publicades i l'edició en sis formats.

**Trilogia:** *Construir per ser lliures* (I), *Màquines que recorden* (II), *El que deixem enrere* (III). Es conserva la procedència de cada aportació. No s'atribueix autoria exclusiva de les obres d'equip esmentades als volums.

**Verificació:** s'han distingit fonts públiques, observacions històriques declarades, interpretacions, hipòtesis i incerteses. No s'han acreditat ORCID, DOI, ISBN, avals ni revisió per parells. Edició 1.1.0, revisada el 2 de gener de 2027 per distingir resultats declarats, empremtes i verificacions d’execució. Les dates originals de consulta no s’han alterat. La validació humana de fonts, drets i rebuts originals continua pendent.

**Drets:** © 2027 Axlfc. Tots els drets reservats. Descàrrega gratuïta per a lectura personal. Els drets de les obres i els materials de tercers no es modifiquen.

*Fi del Volum III.*
