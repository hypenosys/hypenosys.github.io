---
title: "Construir per ser lliures"
subtitle: "Del terminal a la sobirania digital"
author: Axlfc
lang: ca
date: 2027-01-02
version: 1.1.0
rights: "© 2027 Axlfc. Tots els drets reservats. Descàrrega gratuïta per a lectura personal. Els drets de les obres i els materials de tercers no es modifiquen."
---

*La Pestaña d’Axlfc · Volum I · Edició 1.1.0 · Gener de 2027*

\newpage

# Resum {-}

Aquest és un assaig sobre les eines amb què treballem i sobre la diferència entre fer-les servir i poder respondre’n. Parteix d’un recorregut concret, el d’Axlfc, visible en repositoris i articles públics: uns quants scripts per parlar amb un model de llenguatge des del terminal, un editor que volia reunir massa coses, una pila de serveis en contenidors i uns agents que escriuen codi. Cap d’aquests projectes no es presenta aquí com una història d’èxit. Interessen perquè deixen rastre: es pot llegir el codi, veure quan va canviar i comprovar on la descripció i el comportament no coincideixen.

La tesi és senzilla. L’autonomia tecnològica comença quan comprens allò que utilitzes. Es consolida quan pots substituir-ho, recuperar-ho i verificar-ho.

# Abans de començar {-}

No cal saber qui és Axlfc, ni què és Hypenosys, l’estudi independent amb què col·labora en part d’aquests projectes. Tampoc cal programar, tot i que hi ha uns quants fragments de codi. Tots són curts i tots s’expliquen.

El llibre fa servir etiquetes per dir quina força té cada afirmació tècnica:

- **Documentat:** consta en un document, un article o un README. Si el document només afirma un resultat propi, aquest resultat és **declarat**.
- **Observat:** s’ha llegit al codi o a l’historial.
- **Verificat amb prova:** s’ha executat en condicions descrites i se’n conserva el resultat. Quan només es disposa del relat d’una execució anterior, es marca **prova declarada**.
- **Proposat:** és un disseny o una intenció.
- **No verificat:** no s’ha pogut comprovar.

Les etiquetes no són una jerarquia de mèrit. Un disseny pot ser excel·lent i no estar provat. Una prova pot ser impecable i demostrar molt poca cosa. Cada descripció porta, a més, la data o la revisió del codi a què correspon, perquè el programari es mou i els llibres no.[^1]

# Índex {-}

1. El terminal com a escola
2. De l’script a l’eina
3. La intel·ligència abans de la màgia
4. Infraestructura pròpia i dependència
5. La memòria de les màquines
6. La llibertat necessita límits
7. Construir per alliberar temps

Conclusió · Registre de verificació · Notes · Bibliografia · Crèdits

\newpage

# 1. El terminal com a escola

## Una finestra que no fa res

Un terminal acabat d’obrir és una pantalla gairebé buida i un cursor que espera. No hi ha botons que suggereixin què es pot fer ni dibuixos que expliquin per on començar. Per a molta gent, aquest buit és hostil. I té raó: una interfície que obliga a recordar ordres exclou qui no les recorda.

Però el mateix buit té una virtut. El que hi escrius és exactament el que demanes. L’ordre es pot copiar, guardar, repetir demà, enviar a una altra persona i posar dins d’un fitxer. En el moment que la poses dins d’un fitxer, has fet un script: una decisió que ja no depèn de la teva memòria.

Aquesta és la primera escola. No ensenya informàtica en abstracte. Ensenya que una cosa que fas cada dia es pot descriure, i que descriure-la obliga a saber què fas. Quin fitxer llegeixes. Des de quina carpeta. Què passa si no hi és. Qui té la clau del servei que crides. La interfície gràfica sovint respon aquestes preguntes per tu. El terminal te les torna.

## Desembre de 2022

A finals de novembre de 2022, OpenAI va obrir al públic ChatGPT. Pocs dies després, el 3 de desembre, Axlfc publicava un article breu en anglès amb un títol que ho deia tot: com conversar, per text o de veu, amb ChatGPT al teu propi terminal.[^2] La data exacta de llançament no queda acreditada en les fonts annexades.

La recepta era curta. Clonar un repositori anomenat UE5-python, entrar a la carpeta del *chatbot*, demanar una clau d’API, escriure-la en un fitxer de configuració i executar un script. Qui volgués podia afegir una funció a la configuració de l’intèrpret i, a partir d’aleshores, escriure només `chat`. L’article mostrava el resultat en un telèfon Android, dins l’aplicació Termux. Una variant de la mateixa guia oferia una instal·lació automatitzada a través de Linux-Auto-Customizer, un projecte d’una altra persona, AleixMT.[^3]

Aquell text s’ha de llegir com un document històric. Les biblioteques, els noms dels models i la manera de cridar-los han canviat. Seguir-lo avui com si fos una guia seria un error.

Com a document, en canvi, és molt bo, perquè permet fer una cosa que poques vegades es fa: comparar el títol amb el codi. La primera redacció va situar la revisió consultada el 4 de desembre de 2022. El mòdul que enviava les preguntes no cridava cap servei anomenat ChatGPT: cridava la interfície de compleció de textos amb un model concret, `text-davinci-003`.[^4] L’essència era aquesta, reescrita aquí de manera abreujada:

```python
resposta = openai.Completion.create(
    engine="text-davinci-003",
    prompt=pregunta,
    max_tokens=1024,
    temperature=0.5,
)
```

L’accés mitjançant l’API al model de ChatGPT, `gpt-3.5-turbo`, no va arribar fins a l’1 de març de 2023.[^5] El que l’script oferia el desembre anterior era un model proper, de la mateixa casa, però no el producte del títol.

Això no és una enxampada. El desembre de 2022 molta gent anomenava «ChatGPT» qualsevol conversa amb un model d’OpenAI, i l’script feia el que prometia en un sentit pràctic: preguntaves i et responia. La diferència importa per una altra raó. El nom amb què parlem d’una eina i la peça que realment s’executa poden ser coses diferents, i només el codi ho aclareix.

Hi ha un segon detall. La funció rebia una sola cadena de text, la pregunta del moment. No hi enviava les anteriors. Hi havia, doncs, un bucle que permetia preguntar moltes vegades, però el model no rebia el fil de la conversa. Allò que semblava memòria a la pantalla (les frases anteriors, encara visibles) només era memòria per a la persona.

```text
 PERSONA              SCRIPT               SERVEI EXTERN
 pregunta 1  ──────►  envia "1"   ──────►  respon a "1"
 pregunta 2  ──────►  envia "2"   ──────►  respon a "2"
                                           (no ha rebut "1")
```

## El que l’script resol i el que no

La necessitat era real. Obrir el navegador, anar a una pàgina, esperar que carregués, escriure, copiar la resposta i tornar a la feina són uns quants passos. Si ja tens el terminal obert, una paraula els substitueix. L’automatització no fa el model més llest. Redueix la distància entre la pregunta i la resposta.

La dependència, en canvi, quedava intacta. L’script era local, i la capacitat era remota. Calia connexió, un compte, una clau, un servei disponible i un model que continués existint amb aquell nom. Canviar qualsevol d’aquestes coses podia deixar l’ordre `chat` muda sense que ningú hagués tocat ni una línia. Els noms de model es retiren, les biblioteques trenquen compatibilitat, els preus canvien.

Aquí hi ha la distinció que travessa tot el llibre. Tenir el codi d’un client no és tenir la capacitat a què el client accedeix. És com tenir les claus d’un cotxe de lloguer.

Tot i així, el client propi aporta alguna cosa que la pàgina web no donava. Es pot llegir. Es pot veure què s’envia i on. Es pot desar cada conversa en fitxers propis, cosa que versions posteriors del mateix projecte feien, amb una carpeta per dia. I es pot canviar la peça de darrere. El repositori va anar sumant altres models, alguns d’executables en local. No és sobirania completa. És la primera porta que es pot obrir per dins.

## Un número dins d’un script

Entre els fitxers d’aquell *chatbot* hi ha una línia que val una lliçó sencera. Per trobar la carpeta on desar les converses, el codi agafava la ruta del mateix fitxer i en retallava els últims catorze caràcters:

```python
os.path.abspath(__file__)[:-14]
```

Catorze és el que mesura `conversate.py` més la barra que el precedeix. Funciona. Deixa de funcionar el dia que algú canvia el nom del fitxer, i no avisa: simplement escriu en un altre lloc o falla amb un missatge que no parla de noms.

La biblioteca estàndard de Python té una funció per demanar la carpeta d’un fitxer, `os.path.dirname`. La diferència entre les dues solucions no és d’elegància. Una diu què vol («la carpeta») i l’altra depèn d’una coincidència («catorze»). Gran part de l’aprenentatge al terminal consisteix a convertir coincidències en intencions explícites, normalment després que una coincidència deixi de complir-se.

## Per endur

Un script és una decisió escrita. Et deixa repetir-la, llegir-la i corregir-la. No et fa propietari de tot allò que la decisió invoca: abans de dir «això és meu», dibuixa què passa quan desapareix la peça de fora.

\newpage

# 2. De l’script a l’eina

## El cost de sortir

Imagina una correcció petita. Edites un script a l’editor. Vas al terminal per executar-lo. Falla. Copies l’error, obres el navegador, hi preguntes, tornes, modifiques, executes, obres un client de Git, mires què ha canviat, escrius el missatge. Cap pas és difícil. El que cansa és reconstruir cada vegada on eres.

No cal una xifra per reconèixer-ho, i aquest llibre no n’inventarà cap. N’hi ha prou amb observar què s’ha de portar al cap d’una finestra a l’altra: la carpeta, la versió del fitxer, l’argument que has fet servir, la hipòtesi que estaves provant.

RuneScript neix en aquest espai. És un editor escrit en Python, publicat sota llicència GPL-2.0, que vol reunir en una sola finestra l’escriptura de scripts, la seva execució, Git i l’assistència d’un model. El repositori públic mostra activitat des de juny de 2023, i la revisió consultada per a aquest llibre és del 7 de gener de 2026. La seva branca principal s’anomena `ancient`.[^6]

## El que el README diu

El README descriu un editor amb execució de scripts, arguments, temps límit i preparació de l’entorn; programació de tasques amb les eines del sistema; gestió de repositoris; un assistent que pot fer servir models locals o serveis externs; generació d’imatge i d’àudio; un tauler de tasques i un monitor del sistema. En una altra secció, separada, enumera coses previstes: desplegament amb un clic, coedició en temps real, un mercat de connectors.[^7]

La separació entre «fa» i «farà» és un bon costum. No n’hi ha prou. Una llista de funcions és una declaració. Per saber què passa quan es prem el botó cal, com a mínim, llegir el codi, i idealment executar-lo.

L’historial ajuda a situar les coses. El 20 d’agost de 2023 hi consta l’execució programada de scripts. Al llarg de 2024 s’hi veu créixer una consola de Git: primer proves, després la llista de branques, l’historial amb colors, les diferències entre versions. Molts missatges de commit contenen la paraula *testing*. És l’empremta d’algú que construeix provant, i també un recordatori: *testing* en un missatge no és una prova automatitzada.

## Un botó, tres preguntes

Prenguem la funció que executa l’script obert. En la revisió consultada, llegir-la mostra tres coses.[^8]

Primera: el comentari inicial diu que executa el text present a l’editor. El codi, en canvi, llança `bash` sobre el fitxer desat al disc. El text de l’editor es recull en una variable que després no s’utilitza. Si has modificat sense desar, el que veus i el que s’executa poden no coincidir.

Segona: quan el procés acaba, la funció mostra un missatge d’execució correcta sense mirar el codi de sortida. Un script que falla i retorna un error arriba al mateix missatge que un que funciona.

Tercera: hi ha una variant amb temps límit. La seva lògica és aquesta:

```python
proces = subprocess.Popen(["bash", script], ...)
sleep(limit_en_segons)
sortida, errors = proces.communicate()
```

Llegida de pressa, sembla un temps límit. No ho és. `sleep` fa esperar el programa, i `communicate` continua esperant fins que l’script acaba. Res no l’atura.

Per no quedar-se en la lectura, la primera redacció declara haver reproduït aquesta lògica fora de l’editor, amb un script de prova que dormia tres segons, retornava error i tenia un límit d’un segon. El resultat declarat fou de 3,0 segons i codi 1; amb el paràmetre de temps límit de la biblioteca estàndard, es declara que el procés es va interrompre amb l’excepció corresponent.[^9] No s’adjunta el registre original de l’execució.

L’abast de la prova declarada és estret. No s’ha executat la interfície gràfica de RuneScript, ni s’ha comprovat cada camí que porta a executar un script. La lectura de la seqüència de crides i l’exemple declarat indiquen que aquesta seqüència no imposa el límit que anuncia el README. No es tracta d’una verificació independent de tot l’editor.

Una versió corregida, original d’aquest llibre i no incorporada al repositori, seria:

```python
def executa(ruta, args, limit):
    try:
        r = subprocess.run(
            ["bash", ruta, *args],
            capture_output=True, text=True,
            timeout=limit,
        )
    except subprocess.TimeoutExpired:
        return "interromput", None
    estat = "correcte" if r.returncode == 0 else "error"
    return estat, r
```

Distingeix tres finals: ha anat bé, ha anat malament, s’ha aturat. Encara deixa problemes oberts. Si l’script engega altres processos, caldrà pensar com aturar-los. I mentre espera, una interfície gràfica quedarà bloquejada si la crida es fa al seu fil principal.

## El cicle

Aquest exemple dibuixa el cicle que converteix un script en una eina:

```text
 PROBLEMA      "vull que no es quedi penjat"
     │
 HIPÒTESI      "si hi poso un límit, s’aturarà"
     │
 IMPLEMENTACIÓ  sleep + communicate
     │
 PROVA         script de 3 s, límit d’1 s  → dura 3 s
     │
 CORRECCIÓ     timeout real, i tornar a provar
     └──────────────► si falla, nova hipòtesi
```

El pas que més sovint falta és el quart, i en concret una prova que pugui fallar. Executar un script ràpid amb un límit generós hauria «funcionat» sempre. La prova útil és la que crea la situació que es vol controlar.

## Git no és un botó de desfer

Integrar Git dins l’editor redueix viatges. També pot amagar el que passa. Un commit és una fotografia del contingut preparat, amb un autor, una data, un missatge i un enllaç al commit anterior.[^10] No demostra que allò funcionés. Demostra què hi havia.

Una bona interfície de Git dins d’un editor hauria d’ensenyar tres coses abans de desar: quins fitxers entren, quines línies canvien i quins queden fora. Si l’eina estalvia temps ocultant aquestes respostes, el temps es pagarà més tard.

I hi ha el risc de l’eina que ho vol ser tot. Editor, consola, assistent, imatge, àudio, tauler, monitor: cada peça afegida evita un canvi de finestra i suma dependències, configuració i llocs on trencar-se. El context que abans es perdia entre aplicacions pot acabar perdent-se entre menús. Una eina pròpia també necessita saber dir que no.

## Per endur

Una funció no existeix perquè tingui un botó ni perquè surti al README. Escriu la prova que la faria quedar malament, i executa-la.

\newpage

# 3. La intel·ligència abans de la màgia

## El mateix resultat, cada vegada

Una acció determinista és aquella que, amb la mateixa entrada i el mateix estat, fa el mateix. Canviar l’extensió d’uns fitxers, sumar una columna, comprovar si un enllaç respon, crear una carpeta amb la data del dia. La xarxa o el disc poden fallar, però el que s’ha decidit fer no varia segons com es formuli la petició.

La paraula «determinista» no vol dir «correcta». Un programa pot equivocar-se sempre de la mateixa manera. Justament per això es pot depurar: reprodueixes l’error, canvies una cosa i tornes a mirar.

Quan un problema admet aquesta forma, fer-hi intervenir un model de llenguatge sol ser un mal negoci. Afegeix latència, consum, dependències i una font de variació, a canvi d’una flexibilitat que ningú no ha demanat.

## El motor de regles

Entre l’ordre fixa i el model hi ha un territori ampli, el de les regles. Un motor de regles és, en essència, una llista de condicions i accions que es pot llegir:

```text
si l’ordre pot destruir dades del sistema → denega
si l’ordre és delicada                    → demana aprovació
si el projecte no és de confiança         → demana aprovació
altrament                                 → permet
```

No és un exemple inventat del tot. El repositori `connect-core`, del qual parlarem més endavant, conté una política d’execució amb tres veredictes d’aquesta mena per a les ordres que un agent vol llançar. Carregant només aquest mòdul, en la revisió `2fd575f` (12 de novembre de 2026), la primera redacció declara haver provat quatre casos: tornar enrere de manera forçada un repositori de confiança demana aprovació; llistar fitxers en un projecte sense confiança, també; un esborrat complet amb privilegis d’administrador es denega; i llistar fitxers en un projecte de confiança es permet.[^11] No s’adjunten els registres originals de l’execució.

Quatre casos, fins i tot si passen la prova, no demostren que la llista de patrons perillosos sigui completa, ni que tots els camins de l’agent passin per la política. El valor de les regles és un altre: quan fallen, es pot assenyalar quina ha fallat.

## Què hi aporta un model

Un model de llenguatge és útil quan l’entrada és oberta i ambigua. «Troba on es tracta l’error de connexió.» «Resumeix què ha canviat.» «Escriu un primer esborrany del test.» No hi ha una llista de regles raonable que cobreixi totes les maneres de demanar aquestes coses.

A canvi, la sortida s’ha de tractar com una proposta. El model pot produir un nom de funció que no existeix, una explicació fluïda i falsa o un codi que passa la vista i no passa la prova. La fluïdesa no és evidència.

El mateix *chatbot* del 2022 ofereix, en una versió posterior, una lliçó sobre on acaba el model i on comença el programa. Per extreure el text de la resposta, el codi convertia l’objecte rebut en una cadena i la tallava buscant-hi les paraules `content` i `role`.[^12] Si la resposta contenia una d’aquelles paraules, o si la biblioteca canviava la manera d’imprimir l’objecte, el resultat es podia malmetre. La biblioteca ja oferia el camp amb el text. El problema no era d’intel·ligència artificial. Era de tractar una estructura com si fos prosa.

Val la pena retenir-ho: al voltant de cada model hi ha una quantitat considerable de programa ordinari, i allà les virtuts són les de sempre.

## Una manera de decidir

Davant d’una tasca, quatre preguntes en ordre:

1. Es pot escriure la regla completa? Llavors, codi.
2. La variació és limitada i les decisions s’han de poder explicar? Llavors, regles.
3. L’entrada és llenguatge obert i un error es pot detectar abans de fer mal? Llavors, model amb comprovació.
4. Un error no es pot detectar ni desfer? Llavors, la decisió és d’una persona, amb l’ajuda que calgui.

Les categories es combinen. Un model pot triar quina eina cridar, una regla decidir si aquella crida està permesa, un codi determinista executar-la i una persona aprovar el que no es pot desfer.

```text
 petició ─► MODEL ─► proposta ─► REGLES ─► CODI ─► resultat
           (interpreta)          │ (actua)
                                 └─► PERSONA (si cal)
```

## El truc i com es fa

Hi ha eines que volen semblar màgiques. Dius una cosa, passa una altra, i el mecanisme queda amagat. És agradable mentre encerta. Quan no encerta, l’usuari no té per on agafar-se.

Aquí hi proposem un altre ideal: **una interfície que faci el truc i que el pugui ensenyar quan se li demana**. Per defecte, discreta. No cal que cada acció vingui amb un informe. Però darrere d’un gest s’hauria de poder obtenir:

- què ha entès que volies;
- quina ordre o quina crida ha preparat;
- quines dades han sortit de la màquina, i cap a on;
- què ha canviat, i com es desfà.

Fixa’t que no demanem al model que «expliqui el seu raonament». Un text generat sobre per què s’ha fet una cosa és una altra sortida del model, i pot no correspondre al que ha passat. El que cal ensenyar és el registre de l’acció: l’ordre literal, els fitxers tocats, la resposta del sistema. Fets, no relat.

Aquesta idea, aplicada a operacions reals de plataforma, continua sent **proposada**. Una demostració de desenvolupament n'ensenya una versió acotada.

## Un truc que es pot obrir

El primer dia de 2027, una versió de desenvolupament de La Pestaña va provar aquesta idea en petit, segons el relat de la revisió editorial. A la portada consultada hi havia un assistent que no genera text ni necessita un model de llenguatge. Acceptava un conjunt finit de peticions en català, entre elles obrir una secció del web i canviar una preferència de demostració. Les respostes es produïen mitjançant regles i l'estat pertanyia només a la pàgina.[^28]

En una comprovació manual de la versió publicada de desenvolupament es va demanar que desactivés les notificacions del correu. L'interruptor local va passar d'actiu a desactivat. En prémer «Ensenya'm el truc», la pàgina va mostrar la intenció reconeguda, la regla que havia aplicat i els dos estats. L'ordre de desfer va tornar-lo a actiu. Tot plegat es va fer sobre una simulació, no sobre un compte de correu o una instal·lació real de TC.

Aquesta restricció és la part més important de la prova. Una demostració honesta no ofereix permisos ficticis com si fossin reals. Si el gest es porta a un sistema compartit caldrà afegir una identitat comprovada, una política d'accés, una operació duradora i un registre que pugui consultar qui tingui permís. La confirmació d'una acció no es pot limitar a un text agradable. Si l'operació falla, ha de dir que ha fallat.

Hi ha també un avantatge per a qui vol aprendre. La persona que pregunta no ha de conèixer les paraules «expressió regular» o «intèrpret d'intencions». Però quan vol saber què havia fet la màquina, pot llegir la regla. Això permet triar el grau de detall, sense convertir cada pregunta quotidiana en una classe d'informàtica ni cada resposta en un acte de confiança cega.

## Per endur

Fes servir la peça menys misteriosa que resolgui el problema. Quan n’hi posis una de misteriosa, envolta-la de coses que es puguin llegir.

\newpage

# 4. Infraestructura pròpia i dependència

## Del meu ordinador als meus serveis

Arriba un moment en què els scripts volen estar sempre disponibles. Un flux automàtic que s’executa de nit. Un model que respon des del telèfon. Un lloc on guardar missatges. Llavors l’eina deixa de ser un programa i passa a ser un servei, i un servei necessita algú que el cuidi.

`connect-core` és el repositori on Axlfc, juntament amb altres comptes col·laboradors i amb commits signats per Jules, un agent de programació de Google, explora aquest territori. El mateix repositori el presenta també com a *cognito-stack*. El README el descriu com una pila en contenidors que connecta n8n (automatització de fluxos), Ollama (execució de models), ComfyUI (generació d’imatge), Matrix (missatgeria) i Qdrant (cerca per similitud), amb perfils per a processador sol o targetes gràfiques. La llicència és AGPL-3.0. I el mateix document adverteix que està en desenvolupament actiu i que no s’ha de posar en producció sense una auditoria de seguretat exhaustiva.[^13]

Tot això és **documentat**. Per a aquest llibre no s’ha arrencat la pila ni s’han provat els serveis.

## Què vol dir un contenidor

Un contenidor és un procés empaquetat amb allò que necessita per córrer i separat, en bona part, de la resta de la màquina. Un fitxer de composició descriu quins contenidors hi ha, com es parlen i on guarden les dades.[^14]

L’analogia útil és la d’una recepta amb els ingredients pesats. Permet tornar a cuinar el plat en una altra cuina. No garanteix que el forn escalfi igual, que el mercat continuï venent aquella farina ni que algú hagi tastat el resultat.

Tres precisions eviten molts malentesos. El contenidor no és una màquina virtual: comparteix el nucli del sistema amb l’amfitrió, i una mala configuració pot obrir-li més del que es pretenia. La imatge d’un contenidor és programari d’algú altre, que s’ha d’actualitzar i de què cal saber l’origen. I les dades no viuen dins el contenidor, o no hi haurien de viure: viuen en volums, que són el que de debò no es pot perdre.

## Les capes que no controles

```text
 ┌───────────────────────────────────────┐
 │ Els teus fluxos i les teves dades     │  teu
 ├───────────────────────────────────────┤
 │ Aplicacions, imatges, models          │  d’altres
 ├───────────────────────────────────────┤
 │ Sistema operatiu, controladors        │  d’altres
 ├───────────────────────────────────────┤
 │ Maquinari, electricitat, xarxa        │  compra o lloguer
 ├───────────────────────────────────────┤
 │ Dominis, certificats, registres       │  concedit
 └───────────────────────────────────────┘
```

Tenir un servidor a casa canvia quines dependències tens. No les elimina. El domini es renova pagant un registrador. El certificat l’emet una autoritat. Les imatges es descarreguen d’un registre. Els models tenen llicències pròpies, que no sempre permeten qualsevol ús, i descarregar-ne els pesos no vol dir disposar de les dades ni del procés amb què es van entrenar.[^15] La targeta gràfica depèn dels controladors del fabricant. I la llum se’n pot anar.

Per això «sobirania» no vol dir autarquia. Vol dir poder contestar, per a cada peça: què faig si demà no hi és? De vegades la resposta és «hi tinc una alternativa». De vegades, «m’espero». De vegades, «perdo les dades». Les tres són respostes. L’única mala és no saber quina toca.

## Interoperar

La capacitat de substituir depèn menys de qui és l’amo de la màquina que de la forma de les dades. Si els missatges viatgen amb un protocol obert i documentat, com Matrix, es pot canviar de client o de servidor sense començar de zero, encara que la migració tingui feina.[^16] Si les notes són fitxers de text, qualsevol editor les obre. Si la base de dades admet un bolcat estàndard, es pot moure.

Cal mirar-ho sense ingenuïtat. Exportar no és el mateix que importar. Un conjunt de vectors generats per un model no serveix tal qual per a un altre. Un flux dissenyat amb els nodes d’una eina no s’executa en una altra només perquè el fitxer sigui llegible. La prova d’interoperabilitat és fer el viatge: exportar, carregar en un lloc net i comprovar què falta.

## El núvol dins de casa

Els motius per autoallotjar són bons. Les dades sensibles poden no sortir de la xarxa. El cost d’un ús intens pot ser previsible. Es pot aprendre com funciona allò que abans era una caixa tancada. Es pot reaprofitar maquinari.

Els costos també són reals. Hi ha actualitzacions que trenquen coses, discos que fallen, contrasenyes que caduquen, serveis exposats per error, consum elèctric i vespres sencers dedicats a un certificat. Hi ha, sobretot, la persona única que sap com va tot plegat. Un sistema que només pot recuperar qui el va muntar ha canviat la dependència d’una empresa per la dependència d’un individu.

I un servei local no és privat per naturalesa. Pot enviar telemetria, consultar una API externa dins d’un flux, deixar registres amb contingut personal o estar obert a internet. «El model corre a casa» respon una pregunta: on es fa el càlcul. No respon on van la resta de les dades.

El README de `connect-core` parla de no dependre d’API externes de pagament i de mantenir models i dades locals. És un objectiu coherent amb l’arquitectura que descriu. Que es compleixi en una instal·lació concreta depèn de com s’hagi configurat i s’ha de comprovar allà.

## Recuperar

El repositori inclou una guia de recuperació basada en Duplicati: com crear la còpia, xifrar-la, triar què s’hi desa i com restaurar-la.[^17] És una bona pàgina per tenir. També és exactament el tipus de document que dona més tranquil·litat de la que justifica.

Una còpia no és una recuperació. La recuperació es demostra restaurant en un entorn net, sense fer servir res de l’original, i obrint les dades. Fins aquell dia, el que hi ha és un procediment **documentat**. En un assaig de restauració convé anotar quant ha trigat, quina clau ha calgut, on era guardada aquella clau i què s’ha hagut de fer a mà perquè la guia no ho deia.

## Per endur

No preguntis si una cosa és teva. Pregunta si la pots perdre i tornar a aixecar. I prova-ho abans que faci falta.

\newpage

# 5. La memòria de les màquines

## Recordar no és acumular

Un projecte de tres anys guarda fitxers, commits, converses, captures, notes, registres i una quantitat de decisions que ningú no va escriure. Quan alguna cosa es trenca, la pregunta no sol ser «què hi ha?», sinó «per què és així?».

La memòria útil té capes, i cada capa contesta una pregunta diferent:

```text
 codi        → què fa ara
 historial   → què ha canviat, quan i qui ho va registrar
 decisió     → per què s’ha triat, i què es va descartar
 prova       → què s’ha comprovat, i en quines condicions
 document    → com es fa servir i com es recupera
```

## El que l’historial sap

Git conserva bé el què i el quan. El perquè només hi és si algú l’hi posa. Un missatge com «actualitzat fitxer» és veritat i no serveix de res sis mesos després.

Tampoc l’autoria és tan simple com sembla. A l’historial de RuneScript la mateixa persona apareix amb diversos noms i adreces. A `connect-core` hi ha commits d’un compte automàtic, el de l’agent Jules. El nombre de commits no mesura el mèrit ni la responsabilitat: un pot moure mil línies generades i un altre, corregir-ne una que evita perdre dades. Qui respon d’una obra col·lectiva s’ha de dir explícitament.

## La decisió

Per a les decisions que costarà revertir n’hi ha prou amb una pàgina: la data, el problema, les opcions, la tria, el motiu i la condició que faria reobrir-la. Aquest format, conegut sovint com a registre de decisions d’arquitectura, és antic en el nostre ofici i poc practicat.[^18]

El camp més valuós és l’últim. «Fem servir fitxers JSON com a base de dades mentre les escriptures simultànies siguin rares» envelleix molt millor que «fem servir fitxers JSON». La primera frase porta incorporada la seva data de revisió.

## Captura, prova, afirmació

Les tres coses es confonen cada dia.

Una **captura** mostra el que hi havia en una pantalla en un moment. No diu quina versió era, què havia passat abans ni si les dades eren reals. El portafoli d’Axlfc en dona un bon exemple de com presentar-ne una: acompanya la imatge d’una interfície amb l’avís que és una captura de desenvolupament i no una demostració de l’estat actual.[^19]

Una **prova** és un procediment que podia fallar, executat sobre una cosa identificada, amb un resultat observat.

Una **afirmació verificable** és una frase prou concreta perquè algú altre pugui construir aquesta prova i, si cal, desmentir-la.

«L’editor gestiona bé els temps límit» no és verificable: què és «bé»? «En la revisió X, un script de tres segons amb límit d’un s’interromp abans dels dos» ho és.

## Un número amb cognoms

Un cas real i públic. En una proposta de canvi a `connect-core`, fusionada el 30 d’octubre de 2026, la descripció diu que la càrrega d’una configuració passa a ser unes 670 vegades, segons la xifra declarada més ràpida, de 601 a 0,89 mil·lisegons per mil repeticions, gràcies a guardar el resultat en memòria.[^20]

La divisió de 601 per 0,89 dona aproximadament 675; la xifra de 670 és una aproximació declarada per la font. Per a aquest llibre no s’ha reproduït la mesura, de manera que el resultat és **declarat**, no verificat de manera independent. I encara que es reprodueixi, cal llegir-la amb els cognoms: mesura la càrrega d’una configuració repetida, no la resposta de l’agent. Si el temps d’una interacció el domina un model que tarda segons, estalviar mig mil·lisegon per càrrega pot ser correcte i alhora imperceptible. Una xifra gran sobre una part petita continua sent petita.

Això no resta valor al canvi. Només en fixa l’abast.

## Un exemple fictici

*El fragment següent és inventat per a aquest llibre. No correspon a cap projecte.*

```text
AFIRMACIÓ   La còpia nocturna permet recuperar les notes.
REVISIÓ     guió de còpia, versió 7 (fictícia)
PROVA       restaurar en una màquina buida la còpia del dia 3
ESPERAT     412 fitxers, amb el mateix resum criptogràfic
OBSERVAT    410 fitxers; 2 no hi són
CONCLUSIÓ   no verificada: els noms amb accent no es copien
SEGÜENT     corregir, repetir la prova sencera
```

És una fitxa avorrida i molt útil. Conserva el fracàs. Qui vingui després sabrà que els accents van ser un problema i podrà tornar a comprovar-ho. Una fitxa que només digués «còpies: fet» hauria esborrat precisament la informació que protegeix.

## Documentació viva

Un document és viu quan alguna cosa obliga a revisar-lo: una prova que executa els seus exemples, una comprovació automàtica en cada proposta de canvi, una persona responsable i una data visible. Sense això, és una fotografia amb to de present.

Aquí la distinció es torna urgent, perquè els models generen documentació abundant, ben formada i immediata. `connect-core` conté un extens document d’auditoria interna que declara 34 troballes, 30 classificades com a corregides i 4 de pendents, i que explica que es basa en la inspecció estàtica del codi.[^21] No s’acredita aquí la resolució de les trenta. És un mapa valuós: diu on mirar. No és el territori. Cada «corregit» continua necessitant la seva prova, i una auditoria del mateix projecte no és una revisió independent.

## Una fitxa que es pot recuperar

Una altra manera de provar la idea és publicar un objecte que no sigui una tasca ni una ordre, sinó un text. La primera biblioteca de desenvolupament de La Pestaña inclou una edició de mostra amb identificador, data, versió, llicència, una citació i sis representacions: Markdown, text pla, CSV, LaTeX, PDF i EPUB. Hi ha un catàleg JSON llegible per programes i un manifest amb la mida i la suma criptogràfica de cada fitxer.[^29]

Una suma criptogràfica permet detectar que un fitxer ha canviat. No diu si el llibre és bo, si les afirmacions són certes o si la persona que l'ha publicat tenia dret a fer-ho. És una peça de l'evidència, no tota l'evidència. Per saber què llegim calen també autor, origen, edició, estat i drets.

Segons la revisió editorial de l’1 de gener de 2027, la recepta d'exportació va regenerar els sis formats amb coincidència de sumes. A la web de desenvolupament es van observar cinc descàrregues amb la mida esperada; la descàrrega de text pla no va quedar confirmada en aquella sessió. En aquella revisió no es va constatar cap venda activa ni indexació pública confirmada. La mostra no és un llibre d'Axlfc ni una publicació científica revisada per parells. És un exemple modest d'una edició que es pot tornar a trobar i comprovar.

Aquest detall fa visible com podrien funcionar uns metadats comuns. La informació mínima d'una edició, una tasca o una acció d'agent no ha de tenir exactament els mateixos camps. Però totes han de poder respondre preguntes compartides: què és, de quin projecte forma part, qui n'és responsable, de quina versió parlem, qui pot veure-ho i quina font ho acredita.

La proposta és que el sistema que custodia els objectes exigeixi aquesta informació i la validi. Una aplicació externa no ha de copiar la base de dades sencera: pot lliurar una fitxa mitjançant un adaptador. Si la procedència o el permís no es poden comprovar, la peça no s'ha d'acceptar com si fos pròpia. Pot quedar fora o rebre una revisió explícita. Un índex útil respecta aquests límits també quan la resposta és que no hi ha res a mostrar.

La diferència entre una fitxa rica i una fitxa fiable és la capacitat de demostrar com s'ha incorporat. Això lliga el catàleg amb el capítol següent: la llibertat de recuperar informació no concedeix el dret de revelar-la.

## Per endur

Guarda el perquè, la condició de revisió i també el que va sortir malament. Una memòria que només conserva èxits no recorda: fa propaganda.

\newpage

# 6. La llibertat necessita límits

## Quan l’eina actua

Un editor espera que teclegis. Un agent rep un objectiu, decideix passos, llegeix fitxers, executa ordres i proposa canvis. El salt no és que escrigui codi. És que actua amb els permisos d’algú.

Per això la primera pregunta davant d’un agent no és què sap fer, sinó què li deixem tocar. Un error seu no necessita mala intenció. Només una instrucció ambigua, un text enganyós trobat dins d’un fitxer que llegeix[^22] o una conclusió equivocada presa amb seguretat.

## Identitat i permisos

Cada actor ha de tenir identitat pròpia. Si l’agent fa servir la clau d’una persona, l’historial dirà que ha estat la persona, i revocar-li l’accés voldrà dir revocar-lo a tothom.

Els permisos s’haurien de donar per tasca: llegir aquest repositori, escriure en aquesta branca, executar aquestes proves. No hi ha cap raó perquè qui corregeix una errada d’un text pugui esborrar una base de dades. És l’antic principi del mínim privilegi, i s’aplica igual a persones, scripts i agents.[^23]

## Reversibilitat

No totes les accions pesen igual:

```text
 llegir              → revisar després n’hi pot haver prou
 canviar en una branca → es pot descartar
 fusionar            → es pot revertir, amb cost
 enviar, publicar    → difícil de desfer
 esborrar sense còpia → no es desfà
```

El control ha de créixer cap avall de la llista. Demanar confirmació per a tot és una manera de no controlar res: al cap de vint avisos, la persona aprova sense llegir.

## Revisió independent

Qui fa un canvi no l’hauria de donar per bo tot sol. Això val encara més quan qui el fa pot redactar també un resum convincent del que ha fet.

Revisar vol dir mirar la diferència real entre versions, no la descripció de la diferència. Executar les proves i llegir-ne la sortida. Comprovar que les proves no s’han afluixat perquè passin. Un segon model pot ajudar a trobar errors, però dos models poden compartir punts cecs. La responsabilitat és d’una persona amb capacitat per dir que no i temps per arribar a aquesta conclusió.

```text
 AGENT proposa ─► EVIDÈNCIA (diff, proves, registres)
                        │
                  PERSONA revisa ── no ──► torna enrere
                        │ sí
                     FUSIÓ  (amb manera de revertir)
```

## Dissenyat no és demostrat

El repositori `connect-core` conté fitxers de proves sobre aprovació humana, aïllament d’ordres, confiança de projectes i rutes protegides.[^24] És bon senyal que aquestes preocupacions tinguin proves escrites. Per a aquest llibre només s’ha executat la classificació de quatre ordres descrita al capítol tercer, no la suite.

Per tant, cal separar quatre frases que sonen semblants:

1. Hi ha un disseny d’aprovació humana. (**proposat** o **documentat**)
2. Hi ha codi que l’implementa. (**observat**)
3. Hi ha proves que passen. (**verificat**, en aquelles condicions)
4. Cap acció delicada no la pot esquivar. (molt més difícil de demostrar)

Passar de la tercera a la quarta exigeix buscar els camins que no hi passen. Un exemple de pregunta: la mateixa política inclou una memòria d’aprovacions per sessió, de manera que una ordre ja aprovada es pot tornar a permetre sense preguntar. És còmode. Però la mateixa ordre pot tenir efectes diferents si entremig ha canviat la carpeta, la branca o el contingut. Aquesta és una decisió de disseny que convé discutir i provar, no una vulnerabilitat demostrada.[^25]

Tampoc l’aïllament és absolut. Una capsa de proves redueix el que es pot tocar. Depèn del sistema, de la configuració i del que se li ha connectat per comoditat. Una capsa amb la xarxa oberta i les claus a dins és una habitació amb la porta pintada.

## Accessibilitat: el límit que falta

Un control que no es pot percebre o accionar no controla. Si l’avís de confirmació només distingeix «perillós» amb el color, si no es pot recórrer amb el teclat, si un lector de pantalla no l’anuncia o si apareix i desapareix massa de pressa, hi ha persones a qui se’ls ha tret la capacitat de decidir.

Les pautes WCAG ofereixen criteris concrets per al web, com el contrast, l’ús amb teclat i la identificació d’errors.[^26] El terminal mereix la mateixa atenció: sortides llegibles sense dependre del color, missatges d’error que diguin què fer, i una alternativa per a qui no pot o no vol memoritzar ordres. La llibertat de modificar una eina val poc si abans no pots fer-la servir.

## Per endur

Dona a cada actor només el que necessita, fes que el més greu sigui el més difícil, i no diguis que un control existeix fins que hagis intentat saltar-te’l.

\newpage

# 7. Construir per alliberar temps

## El pendís

Hi ha una trampa al final d’aquest camí. Comences automatitzant una molèstia de cinc minuts. Després cal mantenir l’automatització. Després, un servei per executar-la, un tauler per vigilar el servei i un agent per arreglar el tauler. Un dia descobreixes que treballes per a les teves eines.

Construir no és un valor en si. Comprar, fer servir una cosa ja feta o continuar fent una tasca a mà poden ser decisions excel·lents. La sobirania inclou poder decidir no construir.

## Quatre preguntes abans

1. Amb quina freqüència passa, i què costa quan surt malament?
2. Qui ho mantindrà quan jo no hi sigui o no en tingui ganes?
3. Com se n’assabenta algú si deixa de funcionar?
4. Com es torna a la manera manual?

La quarta és la més oblidada. Una automatització sense camí manual converteix una fallada en una aturada.

## Menys atenció

Moltes eines es mesuren per l’ús: com més hi tornes, millor. Una eina de treball s’hauria de mesurar al revés en molts casos. La còpia de seguretat perfecta no demana res fins que alguna cosa va malament, i llavors parla clar. El comprovador d’enllaços passa de nit i deixa una llista curta. L’agent acaba una tasca acotada i presenta l’evidència, en lloc de demanar que se’l miri treballar.

El silenci, però, ha de ser fiable. Un sistema que calla perquè va bé i un que calla perquè s’ha mort es veuen iguals. Cal un senyal de vida discret i comprovable: la data de l’última execució correcta, per exemple.

## Que l’altre pugui

L’autonomia no és només la de qui construeix. Si l’eina la fa servir una altra persona, la pregunta és si aquesta persona pot entendre què fa, endur-se les seves dades, corregir un error i deixar-la sense demanar permís.

El programari lliure n’és una base: la llibertat d’executar, estudiar, modificar i distribuir.[^27] La llicència dona el dret. No dona el temps, el coneixement ni la claredat per exercir-lo. Per això una bona documentació d’instal·lació i de sortida també és una forma de respecte.

## Tornar al principi

Dl’script del 2022 a la pila de serveis hi ha molta distància tècnica. Les preguntes, en canvi, són les mateixes. Què s’envia i a on. Què passa si la peça de fora desapareix. Aquell límit atura de debò? Aquella còpia es restaura? Qui ha aprovat aquell canvi, i què va mirar?

No cal haver-les contestat totes per treballar bé. Cal saber quines estan contestades.

## Per endur

Una eina t’allibera quan pots deixar de mirar-la, tornar-hi quan cal i marxar-ne sense perdre el que és teu.

\newpage

# Conclusió {-}

Aquest llibre ha seguit un recorregut amb versions antigues, línies fràgils i funcions que no fan tot el que el seu nom suggereix. Això no és una anomalia d’aquest recorregut. És l’aspecte normal del programari vist de prop, quan es publica i es pot llegir.

La diferència útil no separa les eines perfectes de les defectuoses. Separa les que deixen trobar el defecte de les que no. Un número màgic es pot llegir. Un temps límit que no limita es pot reproduir. Una afirmació amb revisió i condicions es pot desmentir. Tot allò que es pot desmentir es pot millorar.

La sobirania digital sol imaginar-se com un territori que es conquereix: un servidor, un model local, un domini. Potser és més semblant a un ofici que es practica. Comprendre una peça. Tenir una sortida. Provar la recuperació. Comprovar abans d’afirmar. Acceptar que continues depenent de moltes coses i saber de quines.

Comença per una de petita. Tria una ordre que repeteixes, escriu-la en un fitxer, explica en una línia de què depèn i pensa la prova que la faria fallar. Ja ets dins.

\newpage

# Registre de verificació i limitacions {-}

| Afirmació principal | Estat | Base i abast |
|:--|:--|:--|
| El 2022 es publica com conversar amb «ChatGPT» al terminal | Documentat | Article i entrada de blog |
| El codi usava `text-davinci-003` | Observat | Revisió `f2e49c7` d’UE5-python |
| No s’enviava el fil anterior | Observat | Signatura i crida de la mateixa revisió |
| RuneScript descriu execució amb temps límit | Documentat | README |
| La seqüència `sleep` i `communicate` no imposa el límit | Observat en la lògica; prova declarada | Reproducció descrita, Python 3.12.3, sense interfície gràfica; registre original no annexat |
| L’editor anuncia èxit sense mirar el codi de sortida | Observat | Revisió `d0f6c65` |
| La política classifica quatre ordres com es diu | Prova declarada | Mòdul aïllat, revisió `2fd575f`; execució no reproduïda en aquesta revisió |
| Serveis i arquitectura de `connect-core` | Documentat | README; no s’ha desplegat |
| La còpia es pot restaurar | No verificat | Només hi ha la guia |
| Millora declarada d’unes 670 vegades (quocient aproximat: 675) | Declarat | Descripció d’una proposta de canvi; mesura no reproduïda |
| 34 troballes d’auditoria, 30 classificades com a corregides | Declarat | Document intern; resolució no acreditada en les fonts annexades |
| Assistent local de La Pestaña: canvi, truc i desfer | Observació editorial declarada | DEV, relat de comprovació manual, sense accés a TC real |
| Regeneració dels sis formats de la mostra | Declarat | PR #540, contracte de sumes; cinc descàrregues DEV descrites, TXT no confirmat en aquella revisió |

**Limitacions.** La primera redacció es va fer de manera independent de la investigació de Mia. La revisió editorial posterior ha comparat ambdues fonts de treball i ha incorporat el cas descrit de La Pestaña. La lectura de documentació històrica de TC no acredita l'estat operatiu actual; aquesta documentació es manté com a suport privat. Les proves declarades per la primera redacció no s'han reproduït íntegrament en la revisió posterior. No es descriu l’estat de cap aplicació privada del mateix ecosistema ni de la comunitat en línia de Hypenosys. Les observacions sobre codi valen per a la revisió indicada. Les proves declarades són petites i no constitueixen una auditoria de seguretat. Les obres generals de la bibliografia se citen com a referència de conceptes establerts i no s’han tornat a consultar una per una per a aquesta versió.

# Notes {-}

[^1]: Data de consulta dels repositoris i pàgines: 1 de gener de 2027, llevat de còpies desades indicades pel cercador amb una data anterior.
[^2]: Axlfc, «Conversate or talk with ChatGPT in your own terminal», Medium, 3 de desembre de 2022. <https://medium.com/@axelfernandezcurros/conversate-or-talk-with-chatgpt-in-your-own-terminal-63a07c0a52a1>
[^3]: Versió de la guia datada el 2 de desembre de 2022: <https://nott-gaming.github.io/2022/12/02/Conversate-or-talk-with-ChatGPT-in-your-own-terminal.html>
[^4]: <https://github.com/Axlfc/UE5-python>, fitxer `Content/Python/chatBot/bot.py`, revisió `f2e49c7`.
[^5]: OpenAI, «Introducing APIs for GPT-3.5 Turbo and Whisper», 1 de març de 2023. <https://openai.com/blog/introducing-chatgpt-and-whisper-apis>
[^6]: <https://github.com/Axlfc/RuneScript>, revisió `d0f6c65`.
[^7]: README de RuneScript, seccions *Features* i *Planned Features*.
[^8]: RuneScript, `src/models/script_operations.py`, funcions `run_script` i `run_script_with_timeout`.
[^9]: Documentació del mòdul `subprocess`: <https://docs.python.org/3/library/subprocess.html>
[^10]: S. Chacon i B. Straub, *Pro Git*, capítol sobre el funcionament intern i les instantànies. <https://git-scm.com/book>
[^11]: <https://github.com/Axlfc/connect-core>, `very-simplified-stack/cognito-backend/app/core/exec_policy.py`.
[^12]: UE5-python, `bot.py`, versió de la branca principal (darrer commit del repositori: 1 de maig de 2023).
[^13]: README i fitxer de llicència de `connect-core`, revisió `2fd575f`.
[^14]: Docker, documentació de Compose: <https://docs.docker.com/compose/>
[^15]: Les condicions s’han de llegir model per model.
[^16]: Especificació de Matrix: <https://spec.matrix.org/>
[^17]: `connect-core`, `DISASTER_RECOVERY.md`.
[^18]: M. Nygard, «Documenting Architecture Decisions», 2011. <https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions>
[^19]: Portafoli d’Axel Fernández Curros: <https://axlfc.github.io/>
[^20]: <https://github.com/Axlfc/connect-core/pull/113>
[^21]: `connect-core`, `AUDIT_MASTER.md`.
[^22]: És el que s’anomena injecció indirecta d’instruccions. Vegeu OWASP, Top 10 per a aplicacions amb models de llenguatge: <https://genai.owasp.org/llm-top-10/>
[^23]: J. H. Saltzer i M. D. Schroeder, «The Protection of Information in Computer Systems», *Proceedings of the IEEE*, 1975.
[^24]: Carpeta `very-simplified-stack/cognito-backend/tests/`.
[^25]: Classe `SessionApprovalCache`, al mateix mòdul de la nota 11. L’observació es basa en el codi i els seus comentaris.
[^26]: W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*. <https://www.w3.org/TR/WCAG22/>
[^27]: Free Software Foundation, «What is Free Software?». <https://www.gnu.org/philosophy/free-sw.html>

[^28]: La Pestaña, demostració de desenvolupament; codi i versió: <https://github.com/hypenosys/hypenosys.github.io/pull/538>; portada <https://dev.hypenosys.com/la-pestana/>.
[^29]: La Pestaña, registre editorial de mostra LP-EX-001 v1 i contracte de formats: <https://dev.hypenosys.com/la-pestana/biblioteca/registre/lp-ex-001/v1/>; <https://github.com/hypenosys/hypenosys.github.io/pull/540>.

# Bibliografia {-}

**Fonts del recorregut**

- Axel Fernández Curros, portafoli. <https://axlfc.github.io/>
- Axlfc, repositoris. <https://github.com/Axlfc>
- Axlfc i col·laboradors, UE5-python. <https://github.com/Axlfc/UE5-python>
- Axlfc i col·laboradors, RuneScript (GPL-2.0). <https://github.com/Axlfc/RuneScript>
- Axlfc i col·laboradors, connect-core (AGPL-3.0). <https://github.com/Axlfc/connect-core>
- Axlfc, article de 2022 sobre ChatGPT al terminal (nota 2).

**Referències generals**

- Chacon, S. i Straub, B. *Pro Git*. <https://git-scm.com/book>
- Free Software Foundation, definició de programari lliure. <https://www.gnu.org/philosophy/free-sw.html>
- Kleppmann, M., Wiggins, A., van Hardenberg, P. i McGranaghan, M. «Local-first software», 2019. <https://www.inkandswitch.com/local-first/>
- Nygard, M. «Documenting Architecture Decisions», 2011.
- OWASP, Top 10 per a aplicacions amb models de llenguatge. <https://genai.owasp.org/llm-top-10/>
- Python Software Foundation, documentació de `subprocess`.
- Saltzer, J. H. i Schroeder, M. D. «The Protection of Information in Computer Systems», 1975.
- W3C, WCAG 2.2. <https://www.w3.org/TR/WCAG22/>

# Crèdits {-}

Obra sobre la trajectòria d’Axlfc, construïda a partir de projectes en què també han intervingut altres persones i eines. L’autoria del codi citat és la que consta als repositoris.

Redacció inicial amb assistència d’intel·ligència artificial (Claude, d’Anthropic); investigació forense independent amb assistència de Mia; revisió comparativa i ampliació editorial amb assistència de Paco. La responsabilitat editorial final correspon a Axlfc. La publicació d’aquesta edició ha estat autoritzada per Axlfc; l’obra no ha passat revisió per parells. La revisió de l’edició 1.1.0, del 2 de gener de 2027, distingeix resultats declarats de verificacions reproduïdes i no modifica les dates originals de consulta. La validació humana de les fonts i els rebuts originals continua pendent.

No consten ORCID, ISBN ni DOI verificats. © 2027 Axlfc. Tots els drets reservats. Descàrrega gratuïta per a lectura personal. Els drets de les obres i els materials de tercers no es modifiquen.
