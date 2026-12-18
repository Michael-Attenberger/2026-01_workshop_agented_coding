# SPEC: Virtuelles Modell von Ingolstadt

Stand: 18.12.2026

## 1. Zweck

Eine Web-App zeigt die Ingolstädter Altstadt mit der Donau als 3D-Modell. Man kann es frei drehen.
Besucher sollen sich schnell einen Überblick verschaffen: Wo liegt was, und welche Sehenswürdigkeiten lohnen sich?
Das Modell zeigt außerdem das echte, aktuelle Wetter in Ingolstadt.

Die App muss **in einer Runde baubar** sein. Deshalb ist das Modell bewusst vereinfacht.

## 2. Nutzer

- **Touristen und Besucher** von Ingolstadt, auch aus dem Ausland
- Sie nutzen die App vor oder während des Besuchs, am **PC oder am Handy**.
- Sie haben keine technischen Vorkenntnisse. Die Bedienung muss ohne Anleitung klar sein.

## 3. Funktionen

### Muss

1. **3D-Modell der Altstadt**
   - Der Grundriss der Altstadt ist ungefähr richtig: grob ovaler Altstadtkern, Hauptstraßen als Kreuz, die Donau im Süden.
   - Normale Häuser sind einfache Blöcke mit unterschiedlicher Höhe.
   - Wahrzeichen haben eine eigene, erkennbare Form, zum Beispiel Türme oder Dächer.
2. **Frei drehbar**
   - Mit der Maus: Ziehen dreht, Mausrad zoomt.
   - Am Handy: Wischen mit einem Finger dreht, zwei Finger zoomen.
   - Es gibt eine Taste „Ansicht zurücksetzen“.
3. **Highlight 1: Anklickbare Wahrzeichen**
   - Mindestens 6 Wahrzeichen sind farbig hervorgehoben und heben sich klar von den grauen Häusern ab.
   - Der Mauszeiger über einem Wahrzeichen zeigt dessen Namen.
   - Ein Klick oder Tippen öffnet ein Infofeld mit Name, einer kurzen Beschreibung (2–3 Sätze, ohne Foto) und einer Zeile „Gut zu wissen“.
   - Die Kamera fliegt sanft zum gewählten Wahrzeichen.
   - Vorgesehene Wahrzeichen:
     - Neues Schloss (Bayerisches Armeemuseum)
     - Liebfrauenmünster
     - Kreuztor
     - Altes Rathaus
     - Asamkirche Maria de Victoria
     - Herzogskasten
     - Pfeifturm (Moritzkirche)
4. **Highlight 2: Live-Wetter im Modell**
   - Beim Start holt die App das aktuelle Wetter für Ingolstadt.
   - Das Wetter ist im Modell sichtbar:
     - klar: blauer Himmel, helles Licht
     - bewölkt: grauer Himmel, gedämpftes Licht
     - Regen: fallende Regentropfen
     - Schnee: fallende Flocken
     - Nebel: Dunst, entfernte Häuser verblassen
     - Gewitter: dunkler Himmel, gelegentliche Blitze
   - Eine kleine Anzeige nennt die Temperatur, das Wetter in Worten und die Uhrzeit der Abfrage.
   - Das Wetter wird alle 15 Minuten neu geladen.
5. **Zweisprachig**
   - Ein Umschalter wechselt zwischen **Deutsch** und **Englisch**.
   - Alle Texte wechseln: Bedienelemente, Wetteranzeige und Infos zu den Wahrzeichen.
6. **Fehler werden freundlich gezeigt**
   - Ohne Internet läuft das Modell weiter. Statt des Wetters steht dann „Wetter gerade nicht verfügbar“.
   - Wenn der Browser kein 3D (WebGL) kann, erscheint ein verständlicher Hinweis statt einer leeren Seite.

### Soll

- **Wetter zum Ausprobieren:** Ein kleines Menü zeigt jedes Wetter auch ohne das echte Wetter, z. B. für eine Vorführung. Ein Knopf „Live“ schaltet zurück.
- **Liste der Wahrzeichen:** Eine Seitenleiste oder ein Menü listet alle Wahrzeichen. Ein Klick fliegt hin.
- **Donau leicht animiert:** Das Wasser schimmert oder bewegt sich langsam.
- **Beschriftung:** Die Namen der Wahrzeichen schweben als Schild über dem Gebäude und lassen sich ein- und ausblenden.
- **Tag und Nacht** (später ergänzt): Ein Regler stellt die Tageszeit ein, „Jetzt“ zeigt die echte Uhrzeit. Der Sonnenstand passt zu Ingolstadt und zum heutigen Datum. Himmel und Licht wechseln, in der Dämmerung wird es orange, nachts leuchten Fenster, und bei klarem Himmel sind Sterne zu sehen.

### Bewusst nicht

- keine maßstabsgetreuen Gebäude und keine echten Kartendaten (z. B. OpenStreetMap)
- keine Gebäude außerhalb der Altstadt, außer der Donau und dem Ufer
- kein Innenleben von Gebäuden, keine Fotos, keine Videos
- keine Wegbeschreibung und keine Navigation
- keine Anmeldung, kein Speichern von Nutzerdaten
- keine weiteren Sprachen außer Deutsch und Englisch

## 4. Daten

| Daten | Quelle | Wie |
|---|---|---|
| Grundriss, Häuser, Donau | selbst angelegt | als Liste in einer eigenen JavaScript-Datei: Position, Größe, Höhe, Form |
| Wahrzeichen | selbst angelegt | Liste mit ID, Position, Form, Farbe und Texten auf Deutsch und Englisch |
| Live-Wetter | [Open-Meteo](https://open-meteo.com/), kostenlos, **ohne Schlüssel** | Abfrage für Ingolstadt (Breite 48,7665, Länge 11,4258): Wettercode, Temperatur, Wind, Bewölkung |

- Die Koordinaten im Modell sind ein eigenes, einfaches Raster in Metern. Die Mitte ist ungefähr der Rathausplatz.
- Die Texte zu den Wahrzeichen sind kurz und sachlich. Vor der Abnahme werden sie gegen eine verlässliche Quelle geprüft.
- Es werden keine Passwörter, Schlüssel oder Zertifikate gespeichert.

## 5. Oberfläche

```
┌──────────────────────────────────────────────────────┐
│ Ingolstadt 3D                       [DE | EN]   [⟲]  │  ← Titel, Sprache, Ansicht zurücksetzen
├──────────────────────────────────────────────────────┤
│ ┌───────────────┐                                    │
│ │ 🌧️ 4 °C Regen │                                    │  ← Wetteranzeige oben links
│ │ Stand 11:15   │                                    │
│ └───────────────┘          3D-Modell                 │
│                       (füllt den ganzen Bildschirm)  │
│                                     ┌──────────────┐ │
│                                     │ Kreuztor     │ │  ← Infofeld nach Klick
│                                     │ Text …       │ │
│                                     │ Gut zu wissen│ │
│                                     │          [×] │ │
│                                     └──────────────┘ │
│ Ziehen = drehen · Rad = zoomen · Klick = Info        │  ← kurzer Bedienhinweis
└──────────────────────────────────────────────────────┘
```

- Das 3D-Modell füllt das ganze Fenster. Die Bedienelemente schweben halbdurchsichtig darüber.
- Am Handy erscheint das Infofeld als Karte am unteren Rand.
- Die Schrift ist gut lesbar und die Knöpfe sind groß genug für Finger, mindestens 44 × 44 Pixel.
- Die Wahrzeichen haben kräftige, gut unterscheidbare Farben. Die normalen Häuser sind hell und neutral.

## 6. Technik und Grenzen

- **Nur HTML, CSS und JavaScript. Keine externen Bibliotheken.** Das ist eine Vorgabe aus CLAUDE.md.
- 3D-Darstellung mit **WebGL**, das jeder moderne Browser eingebaut hat. Die nötige Mathematik für Kamera, Drehen und Licht wird selbst geschrieben.
- Anklicken von Wahrzeichen: Ein Strahl von der Mausposition wird mit den Gebäude-Quadern geschnitten. Das Wahrzeichen, das am nächsten zur Kamera liegt, ist getroffen.
- Wettereffekte wie Regen und Schnee sind Partikel. Nebel entsteht durch Farbverlauf nach Entfernung.
- **Ablage:** eigener Ordner `modell/`. Die vorhandene Wetterseite `index.html` bleibt unverändert.
  - `modell/index.html` für den Seitenaufbau
  - `modell/style.css` für das Aussehen der Bedienelemente
  - `modell/data.js` für Häuser, Wahrzeichen und Texte
  - `modell/app.js` für 3D, Bedienung, Wetter und Sprache
- Die App startet per **Doppelklick auf `modell/index.html`**, ohne Server. Deshalb kommen nur normale Skripte zum Einsatz und keine JavaScript-Module.
- **Grenzen:**
  - Das Modell ist eine Vereinfachung und kein exakter Stadtplan.
  - Das Live-Wetter braucht Internet. Ohne Internet bleibt das Wetter neutral.
  - Sehr alte Browser oder Geräte ohne WebGL werden nicht unterstützt.
  - Auf schwachen Handys wird die Zahl der Regen- und Schneepartikel verringert.

## 7. Abnahmekriterien

Die App gilt als fertig, wenn alle Punkte erfüllt sind:

1. Ein Doppelklick auf `modell/index.html` öffnet die App in Chrome, Edge und Firefox ohne Fehlermeldung in der Konsole.
2. Die Altstadt ist als 3D-Modell zu sehen. Die Donau liegt im Süden und ist klar als Fluss erkennbar.
3. Mit der Maus kann man das Modell rundherum drehen und zoomen. Es kippt nie unter den Boden.
4. Am Handy oder in der Handy-Ansicht des Browsers funktionieren Wischen und Zwei-Finger-Zoom.
5. „Ansicht zurücksetzen“ bringt die Startansicht zurück.
6. Mindestens 6 Wahrzeichen sind farbig und auf den ersten Blick von normalen Häusern zu unterscheiden.
7. Ein Klick auf jedes Wahrzeichen öffnet das richtige Infofeld, und die Kamera fliegt hin. Ein Klick daneben oder auf × schließt es.
8. Beim Start erscheint innerhalb von 5 Sekunden das echte Wetter. Temperatur und Beschreibung stimmen mit Open-Meteo überein.
9. Jede Wetterart (klar, bewölkt, Regen, Schnee, Nebel, Gewitter) ist im Modell sichtbar unterschiedlich. Zum Prüfen dient das Menü „Wetter zum Ausprobieren“, falls es gebaut wurde, sonst ein Test mit festem Wettercode.
10. Ohne Internet startet die App trotzdem und zeigt „Wetter gerade nicht verfügbar“.
11. Der Umschalter DE/EN ändert alle sichtbaren Texte, auch ein gerade offenes Infofeld.
12. Das Drehen läuft flüssig: am PC ohne sichtbares Ruckeln, am Handy brauchbar.
13. Im Code sind keine externen Bibliotheken eingebunden und keine Schlüssel oder Passwörter enthalten.
14. Die Wetterseite `index.html` im Hauptordner funktioniert weiterhin unverändert.
