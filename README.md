# 2026-01_workshop_agented_coding

Beispielprojekt aus dem Workshop **„Agentisches Coding mit KI“** vom 18.12.2026.
Im Workshop entstanden die Projektbeschreibung (SPEC), der Code und die Commits Schritt für Schritt im Dialog mit einem KI-Agenten (Claude Code).

## Inhalt

| Datei / Ordner | Was ist das? |
|---|---|
| [`modell/`](modell/) | **Ingolstadt 3D**: virtuelles 3D-Modell der Ingolstädter Altstadt, das Hauptprojekt |
| [`index.html`](index.html) | Kleine Wetterseite für Ingolstadt mit dem aktuellen Wetter und einer 7-Tage-Vorhersage |
| [`SPEC.md`](SPEC.md) | Projektbeschreibung für Ingolstadt 3D: Zweck, Nutzer, Funktionen und Abnahmekriterien |
| [`CLAUDE.md`](CLAUDE.md) | Regeln für den KI-Agenten in diesem Projekt |

## Ingolstadt 3D

Eine Web-App für Touristen und Besucher. Sie zeigt die Altstadt mit der Donau als frei drehbares 3D-Modell, vereinfacht, aber gut erkennbar.

**Funktionen**

- **3D-Altstadt:** rund 1.500 Häuser, Straßen, Rathausplatz, Stadtmauer, die Donau mit Brücke und Bäume
- **Bedienung:**
  - mit der Maus: ziehen, um zu drehen, Mausrad zum Zoomen, rechte Maustaste zum Verschieben
  - am Handy: wischen, um zu drehen, zwei Finger zum Zoomen und Verschieben
  - ⟲ setzt die Ansicht zurück
- **Highlight 1: Wahrzeichen anklicken.**
  - Sieben Wahrzeichen sind farbig hervorgehoben: Altes Rathaus, Pfeifturm, Liebfrauenmünster, Kreuztor, Asamkirche Maria de Victoria, Herzogskasten und Neues Schloss.
  - Ein Klick öffnet ein Infofeld, und die Kamera fliegt hin.
- **Highlight 2: Live-Wetter im Modell.** Das echte Wetter in Ingolstadt bestimmt Himmel, Licht, Nebel, Regen, Schnee (mit weißen Dächern) und Blitze.
- **Wetter ausprobieren:** Ein Menü zeigt jede Wetterart auch ohne das echte Wetter, gut für Vorführungen. „Live-Wetter“ schaltet zurück.
- **Liste der Wahrzeichen** (☰) und **schwebende Namen** über den Gebäuden (🏷️, ein- und ausblendbar)
- **Fließende Donau** mit Wellen und Strömungsstreifen, dazu **fahrende Schiffe**: Ausflugsschiffe und Lastkähne in beiden Richtungen, unter der Brücke hindurch
- **Tag und Nacht:** Der Regler „Tageszeit“ stellt die Uhrzeit ein, „Jetzt“ zeigt die echte Uhrzeit. Die Sonne steht wie heute in Ingolstadt, und Häuser, Bäume, Brücke und Schiffe werfen Schatten. In der Dämmerung wird es orange, nachts leuchten Fenster, und bei klarem Himmel sind Sterne zu sehen.
- **Deutsch und Englisch** per Umschalter

**Starten**

1. Doppelklick auf `modell/index.html`. Ein Server oder eine Installation ist nicht nötig.
2. Für das Live-Wetter braucht der Rechner Internet. Ohne Internet läuft das Modell trotzdem.
3. Testwetter über die Adresse: Hänge zum Beispiel `modell/index.html?wetter=regen` an. Weitere Werte sind `klar`, `bewoelkt`, `schnee`, `nebel` und `gewitter`.
4. Feste Uhrzeit über die Adresse: zum Beispiel `modell/index.html?zeit=22` für 22 Uhr. Beides lässt sich kombinieren: `?wetter=klar&zeit=17.5`.

**Technik**

- nur HTML, CSS und JavaScript, **ohne externe Bibliotheken**
- 3D mit WebGL, alle Mathematik für Kamera, Licht und Anklicken selbst geschrieben
- Schatten mit einer Schattenkarte (Shadow Mapping): Die Stadt wird zuerst unsichtbar aus Sicht der Sonne gezeichnet. So weiß jeder Bildpunkt, ob etwas zwischen ihm und der Sonne steht.
- Sonnenstand mit einer vereinfachten Sonnenformel, berechnet aus dem Breitengrad von Ingolstadt, dem heutigen Datum und der Uhrzeit
- Wetterdaten von [Open-Meteo](https://open-meteo.com/): kostenlos, ohne Anmeldung und ohne Schlüssel

| Datei | Aufgabe |
|---|---|
| `modell/index.html` | Seitenaufbau |
| `modell/style.css` | Aussehen der Bedienelemente |
| `modell/data.js` | Inhalte: Altstadt, Donau, Schiffe, Wahrzeichen, Texte DE/EN, Wettercodes |
| `modell/app.js` | 3D-Darstellung, Bedienung, Wetter, Tag und Nacht, Schiffe, Sprache |

**Grenzen**

- Das Modell ist eine Vereinfachung und kein maßstabsgetreuer Stadtplan.
- Die Lage der Gebäude stimmt nur ungefähr.
- Die normalen Häuser sind Platzhalter.
- Tag und Nacht:
  - Der Sonnenstand ist eine gute Näherung, aber nicht minutengenau.
  - Damit das Modell im Winter nicht zu matt wirkt, fällt das Licht immer aus mindestens etwa 30° Höhe ein.
  - Die Schatten sind wegen der Mindesthöhe von 30° kürzer als in echt. Weit weg vom Bildmittelpunkt werden sie sanft ausgeblendet.
  - Die Uhrzeit kommt vom Rechner. Sie stimmt also nur, wenn dort die deutsche Zeitzone eingestellt ist.
- Der Browser muss WebGL können. Das schaffen alle aktuellen Versionen von Chrome, Edge, Firefox und Safari.
