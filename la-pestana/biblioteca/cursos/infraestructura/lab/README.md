# Laboratori LP-C-AX-001 — infraestructura digital

Aquests fitxers són sintètics i didàctics, no són TC ni infraestructura de producció. Desa tots els fitxers amb aquests noms en una carpeta nova dins una VM Linux descartable. El laboratori Python funciona sense paquets externs: python3 -m unittest -v test_lab.py; python3 lab.py --port 8088. El servidor local és una demostració, no un servei preparat per Internet. Per aturar-lo, Ctrl+C. La política és una funció pura amb actors de prova, no autenticació real. La marca de dades és un fitxer didàctic, no una base de dades activa; GET /marker retorna només el marcador fix (fins a 256 bytes) o un error.

Compose és una extensió: instal·la Docker i Compose de fonts oficials, crea data/marker.txt i revisa la configuració abans d’arrencar. Cap socket Docker, mode privilegiat ni ports públics. No usis root per fer les altres pràctiques. No executis operacions en servidors compartits. La imatge amb etiqueta és mòbil; anota el digest abans de reproduir-la.

La còpia i restauració del mòdul 6 es fan només sobre el marcador sintètic i en directoris nous. Els fitxers originals d'usuari, secrets i credencials no formen part del curs.

Versió 0.1.0, previsualització DEV. No hi ha certificació, preu ni suport comercial promès. Responsabilitat editorial i llicència de publicació definitiva pendents; l'alumne pot copiar els fitxers per realitzar aquestes pràctiques locals.
