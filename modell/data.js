// Inhalte für das 3D-Modell von Ingolstadt.
// Nur Daten, keine Logik. Koordinaten in Metern:
// Mitte (0,0) ≈ Rathausplatz, x = Osten, z = Süden, y = Höhe.

window.APP_DATA = {
  // Ort für das Live-Wetter
  location: { lat: 48.7665, lon: 11.4258 },

  // Umriss der Altstadt (abgerundetes Rechteck / „Superellipse“)
  oldTown: { cx: 0, cz: -10, rx: 680, rz: 380, power: 3 },

  // Straßen: Lücken zwischen den Häusern. axis "x" = verläuft von West nach Ost.
  streets: [
    { axis: "x", at: 0, width: 14 },    // Ludwigstraße / Theresienstraße
    { axis: "z", at: -5, width: 14 },   // Harderstraße / Donaustraße
    { axis: "x", at: -190, width: 10 }, // Kreuzstraße (zum Kreuztor)
    { axis: "x", at: 180, width: 10 },
    { axis: "z", at: -280, width: 10 },
    { axis: "z", at: 260, width: 10 },
  ],

  // Freie Plätze ohne Häuser
  squares: [
    { x0: -30, z0: 8, x1: 24, z1: 80 }, // Rathausplatz
  ],

  // Donau: Mittellinie von West nach Ost (fließt nach Osten) und Breite in Metern
  river: {
    width: 110,
    path: [[-3500, 560], [-1600, 480], [-700, 440], [0, 432], [700, 430], [1600, 480], [3500, 580]],
  },
  bridge: { x: -5, width: 18 },

  // Schiffe auf der Donau. kind: "ausflug" (Ausflugsschiff) oder "kahn" (Lastkahn mit Containern).
  // speed in m/s: + = flussabwärts nach Osten, − = flussaufwärts nach Westen (bewusst schneller als echt).
  // start: Startposition als Anteil der Flusslänge (0 = Westende, 1 = Ostende).
  ships: [
    { kind: "ausflug", speed: 14, start: 0.47 },
    { kind: "kahn", speed: -9, start: 0.56 },
    { kind: "kahn", speed: 11, start: 0.3 },
    { kind: "ausflug", speed: -12, start: 0.75 },
  ],

  // Wahrzeichen. Bauteile:
  //   box:     Quader       (x, z = Mitte; w = Breite in x, d = Tiefe in z; h = Höhe; y = Unterkante; rot = Drehung in Grad)
  //   gable:   Satteldach   (wie box, Firstrichtung entlang der längeren Seite)
  //   pyramid: Turmspitze   (wie box, läuft oben spitz zu)
  landmarks: [
    {
      id: "rathaus",
      color: "#e2a42b",
      parts: [
        { type: "box", x: 50, z: 35, w: 44, d: 20, h: 17 },
        { type: "gable", x: 50, z: 35, w: 44, d: 20, y: 17, h: 9 },
        { type: "box", x: 50, z: 35, w: 5, d: 5, y: 24, h: 6 },
        { type: "pyramid", x: 50, z: 35, w: 6, d: 6, y: 30, h: 7 },
      ],
      text: {
        de: {
          name: "Altes Rathaus",
          desc: "Das Alte Rathaus steht am Rathausplatz, mitten in der Altstadt. Es entstand aus mehreren älteren Häusern und bekam Ende des 19. Jahrhunderts seine heutige Fassade.",
          tip: "Gleich nebenan steht die Moritzkirche mit dem Pfeifturm.",
        },
        en: {
          name: "Old Town Hall",
          desc: "The Old Town Hall stands on Rathausplatz in the heart of the old town. It was created from several older houses and received its present façade in the late 19th century.",
          tip: "St. Moritz Church with the Pfeifturm tower is right next door.",
        },
      },
    },
    {
      id: "pfeifturm",
      color: "#d64545",
      parts: [
        { type: "box", x: -60, z: 52, w: 56, d: 22, h: 16 },
        { type: "gable", x: -60, z: 52, w: 56, d: 22, y: 16, h: 10 },
        { type: "box", x: -26, z: 34, w: 11, d: 11, h: 46 },
        { type: "pyramid", x: -26, z: 34, w: 12, d: 12, y: 46, h: 14 },
      ],
      text: {
        de: {
          name: "Pfeifturm (Moritzkirche)",
          desc: "Der Pfeifturm gehört zur Moritzkirche, der ältesten Kirche Ingolstadts. Von oben hielt früher ein Türmer Wache über die Stadt.",
          tip: "Der Turm ist mit gut 60 Metern einer der höchsten Punkte der Altstadt.",
        },
        en: {
          name: "Pfeifturm (St. Moritz)",
          desc: "The Pfeifturm belongs to St. Moritz, the oldest church in Ingolstadt. In earlier times a tower warden kept watch over the town from the top.",
          tip: "At over 60 metres, the tower is one of the highest points of the old town.",
        },
      },
    },
    {
      id: "muenster",
      color: "#8b5cd6",
      parts: [
        { type: "box", x: -400, z: -60, w: 104, d: 40, h: 26 },
        { type: "gable", x: -400, z: -60, w: 104, d: 40, y: 26, h: 16 },
        { type: "box", x: -462, z: -76, w: 15, d: 15, h: 64, rot: 45 },
        { type: "box", x: -462, z: -44, w: 15, d: 15, h: 64, rot: 45 },
      ],
      text: {
        de: {
          name: "Liebfrauenmünster",
          desc: "Das Liebfrauenmünster ist eine große gotische Hallenkirche. Der Bau begann 1425 unter Herzog Ludwig dem Gebarteten.",
          tip: "Die beiden Türme stehen schräg zur Kirche und wurden nie ganz fertig gebaut.",
        },
        en: {
          name: "Liebfrauenmünster (Church of Our Lady)",
          desc: "The Liebfrauenmünster is a large Gothic hall church. Construction began in 1425 under Duke Ludwig the Bearded.",
          tip: "Its two towers are set at an angle to the church and were never fully completed.",
        },
      },
    },
    {
      id: "kreuztor",
      color: "#d9622b",
      parts: [
        { type: "box", x: -650, z: -190, w: 14, d: 13, h: 26 },
        { type: "pyramid", x: -650, z: -190, w: 15, d: 14, y: 26, h: 15 },
        { type: "box", x: -658, z: -198, w: 4, d: 4, h: 31 },
        { type: "pyramid", x: -658, z: -198, w: 5, d: 5, y: 31, h: 7 },
        { type: "box", x: -642, z: -198, w: 4, d: 4, h: 31 },
        { type: "pyramid", x: -642, z: -198, w: 5, d: 5, y: 31, h: 7 },
        { type: "box", x: -658, z: -182, w: 4, d: 4, h: 31 },
        { type: "pyramid", x: -658, z: -182, w: 5, d: 5, y: 31, h: 7 },
        { type: "box", x: -642, z: -182, w: 4, d: 4, h: 31 },
        { type: "pyramid", x: -642, z: -182, w: 5, d: 5, y: 31, h: 7 },
      ],
      text: {
        de: {
          name: "Kreuztor",
          desc: "Das Kreuztor wurde 1385 als Teil der Stadtbefestigung gebaut. Mit seinen spitzen Türmchen aus Backstein gilt es als Wahrzeichen von Ingolstadt.",
          tip: "Es ist eines der wenigen erhaltenen Tore der mittelalterlichen Stadtmauer.",
        },
        en: {
          name: "Kreuztor (Cross Gate)",
          desc: "The Kreuztor was built in 1385 as part of the town fortifications. With its pointed brick turrets it is the symbol of Ingolstadt.",
          tip: "It is one of the few surviving gates of the medieval town wall.",
        },
      },
    },
    {
      id: "mariavictoria",
      color: "#e5649f",
      parts: [
        { type: "box", x: -210, z: -150, w: 42, d: 22, h: 20 },
        { type: "gable", x: -210, z: -150, w: 42, d: 22, y: 20, h: 9 },
      ],
      text: {
        de: {
          name: "Asamkirche Maria de Victoria",
          desc: "Die Asamkirche Maria de Victoria ist ein Meisterwerk des Barock. Sie wurde in den 1730er-Jahren gebaut, das riesige Deckenbild malte Cosmas Damian Asam.",
          tip: "Je nachdem, wo man steht, scheinen sich Figuren im Deckenbild zu bewegen – ein berühmter optischer Trick.",
        },
        en: {
          name: "Asam Church Maria de Victoria",
          desc: "The Asam Church Maria de Victoria is a Baroque masterpiece. It was built in the 1730s; its huge ceiling fresco was painted by Cosmas Damian Asam.",
          tip: "Depending on where you stand, figures in the ceiling painting seem to move – a famous optical illusion.",
        },
      },
    },
    {
      id: "herzogskasten",
      color: "#2fa39a",
      parts: [
        { type: "box", x: 40, z: 290, w: 34, d: 20, h: 18 },
        { type: "gable", x: 40, z: 290, w: 34, d: 20, y: 18, h: 17 },
      ],
      text: {
        de: {
          name: "Herzogskasten",
          desc: "Der Herzogskasten stammt aus dem 13. Jahrhundert und gilt als ältestes weltliches Gebäude der Stadt. Er war der erste Sitz der Wittelsbacher Herzöge in Ingolstadt.",
          tip: "Heute ist hier die Stadtbücherei untergebracht.",
        },
        en: {
          name: "Herzogskasten (Old Castle)",
          desc: "The Herzogskasten dates from the 13th century and is considered the oldest secular building in town. It was the first seat of the Wittelsbach dukes in Ingolstadt.",
          tip: "Today it houses the city library.",
        },
      },
    },
    {
      id: "schloss",
      color: "#3b7bd8",
      parts: [
        { type: "box", x: 420, z: 250, w: 92, d: 16, h: 20 },
        { type: "gable", x: 420, z: 250, w: 92, d: 16, y: 20, h: 8 },
        { type: "box", x: 420, z: 314, w: 92, d: 16, h: 20 },
        { type: "gable", x: 420, z: 314, w: 92, d: 16, y: 20, h: 8 },
        { type: "box", x: 382, z: 282, w: 16, d: 48, h: 20 },
        { type: "gable", x: 382, z: 282, w: 16, d: 48, y: 20, h: 8 },
        { type: "box", x: 458, z: 282, w: 16, d: 48, h: 20 },
        { type: "gable", x: 458, z: 282, w: 16, d: 48, y: 20, h: 8 },
        { type: "box", x: 372, z: 244, w: 17, d: 17, h: 38 },
        { type: "pyramid", x: 372, z: 244, w: 18, d: 18, y: 38, h: 12 },
      ],
      text: {
        de: {
          name: "Neues Schloss",
          desc: "Das Neue Schloss wurde ab dem frühen 15. Jahrhundert für Herzog Ludwig den Gebarteten gebaut. Heute ist darin das Bayerische Armeemuseum.",
          tip: "„Neu“ heißt es im Vergleich zum älteren Herzogskasten.",
        },
        en: {
          name: "New Castle",
          desc: "The New Castle was built from the early 15th century for Duke Ludwig the Bearded. Today it houses the Bavarian Army Museum.",
          tip: "It is called “new” in contrast to the older Herzogskasten.",
        },
      },
    },
  ],

  // Wettercodes (WMO) → Art des Wetters im Modell, Stärke, Symbol, Text
  weatherCodes: {
    0:  { kind: "klar",     amount: 0,   icon: "☀️", de: "Klar",                        en: "Clear sky" },
    1:  { kind: "klar",     amount: 0,   icon: "🌤️", de: "Überwiegend klar",            en: "Mainly clear" },
    2:  { kind: "bewoelkt", amount: 0,   icon: "⛅", de: "Teilweise bewölkt",           en: "Partly cloudy" },
    3:  { kind: "bewoelkt", amount: 0,   icon: "☁️", de: "Bedeckt",                     en: "Overcast" },
    45: { kind: "nebel",    amount: 0,   icon: "🌫️", de: "Nebel",                       en: "Fog" },
    48: { kind: "nebel",    amount: 0,   icon: "🌫️", de: "Reifnebel",                   en: "Rime fog" },
    51: { kind: "regen",    amount: 0.3, icon: "🌦️", de: "Leichter Nieselregen",        en: "Light drizzle" },
    53: { kind: "regen",    amount: 0.4, icon: "🌦️", de: "Nieselregen",                 en: "Drizzle" },
    55: { kind: "regen",    amount: 0.5, icon: "🌧️", de: "Starker Nieselregen",         en: "Dense drizzle" },
    56: { kind: "regen",    amount: 0.4, icon: "🌧️", de: "Gefrierender Nieselregen",    en: "Freezing drizzle" },
    57: { kind: "regen",    amount: 0.6, icon: "🌧️", de: "Starker gefrierender Nieselregen", en: "Dense freezing drizzle" },
    61: { kind: "regen",    amount: 0.5, icon: "🌦️", de: "Leichter Regen",              en: "Light rain" },
    63: { kind: "regen",    amount: 0.8, icon: "🌧️", de: "Regen",                       en: "Rain" },
    65: { kind: "regen",    amount: 1,   icon: "🌧️", de: "Starker Regen",               en: "Heavy rain" },
    66: { kind: "regen",    amount: 0.6, icon: "🌧️", de: "Gefrierender Regen",          en: "Freezing rain" },
    67: { kind: "regen",    amount: 1,   icon: "🌧️", de: "Starker gefrierender Regen",  en: "Heavy freezing rain" },
    71: { kind: "schnee",   amount: 0.4, icon: "🌨️", de: "Leichter Schneefall",         en: "Light snowfall" },
    73: { kind: "schnee",   amount: 0.7, icon: "🌨️", de: "Schneefall",                  en: "Snowfall" },
    75: { kind: "schnee",   amount: 1,   icon: "❄️", de: "Starker Schneefall",          en: "Heavy snowfall" },
    77: { kind: "schnee",   amount: 0.4, icon: "🌨️", de: "Schneegriesel",               en: "Snow grains" },
    80: { kind: "regen",    amount: 0.5, icon: "🌦️", de: "Leichte Regenschauer",        en: "Light rain showers" },
    81: { kind: "regen",    amount: 0.8, icon: "🌧️", de: "Regenschauer",                en: "Rain showers" },
    82: { kind: "regen",    amount: 1,   icon: "⛈️", de: "Heftige Regenschauer",        en: "Violent rain showers" },
    85: { kind: "schnee",   amount: 0.5, icon: "🌨️", de: "Leichte Schneeschauer",       en: "Light snow showers" },
    86: { kind: "schnee",   amount: 1,   icon: "❄️", de: "Starke Schneeschauer",        en: "Heavy snow showers" },
    95: { kind: "gewitter", amount: 1,   icon: "⛈️", de: "Gewitter",                    en: "Thunderstorm" },
    96: { kind: "gewitter", amount: 1,   icon: "⛈️", de: "Gewitter mit Hagel",          en: "Thunderstorm with hail" },
    99: { kind: "gewitter", amount: 1,   icon: "⛈️", de: "Schweres Gewitter mit Hagel", en: "Severe thunderstorm with hail" },
  },

  // Wetter zum Ausprobieren (Menü im Wetter-Kästchen oder Adresse, z. B. index.html?wetter=regen)
  testWeather: {
    klar: 0, bewoelkt: 3, regen: 63, schnee: 73, nebel: 45, gewitter: 95,
  },

  // Texte der Oberfläche
  ui: {
    de: {
      title: "Ingolstadt 3D",
      reset: "Ansicht zurücksetzen",
      language: "Sprache",
      hintMouse: "Ziehen = drehen · Rad = zoomen · Rechte Maustaste = verschieben · Klick auf Farbiges = Info",
      hintTouch: "Wischen = drehen · Zwei Finger = zoomen und verschieben · Tippen auf Farbiges = Info",
      close: "Schließen",
      tip: "Gut zu wissen",
      weatherLoading: "Wetter wird geladen …",
      weatherUnavailable: "Wetter gerade nicht verfügbar",
      asOf: "Stand",
      testWeather: "Testwetter",
      tryWeather: "Wetter ausprobieren",
      live: "Live-Wetter",
      kinds: { klar: "Klar", bewoelkt: "Bewölkt", regen: "Regen", schnee: "Schnee", nebel: "Nebel", gewitter: "Gewitter" },
      landmarks: "Wahrzeichen",
      labels: "Namen",
      labelsToggle: "Namen über den Wahrzeichen ein- oder ausblenden",
      timeOfDay: "Tageszeit",
      now: "Jetzt",
      timeLive: "aktuelle Uhrzeit",
      noWebgl: "Dein Browser kann leider kein 3D (WebGL) anzeigen. Bitte nutze einen aktuellen Browser wie Chrome, Edge oder Firefox.",
    },
    en: {
      title: "Ingolstadt 3D",
      reset: "Reset view",
      language: "Language",
      hintMouse: "Drag = rotate · Wheel = zoom · Right mouse button = move · Click coloured buildings = info",
      hintTouch: "Swipe = rotate · Two fingers = zoom and move · Tap coloured buildings = info",
      close: "Close",
      tip: "Good to know",
      weatherLoading: "Loading weather …",
      weatherUnavailable: "Weather currently unavailable",
      asOf: "As of",
      testWeather: "Test weather",
      tryWeather: "Try other weather",
      live: "Live weather",
      kinds: { klar: "Clear", bewoelkt: "Cloudy", regen: "Rain", schnee: "Snow", nebel: "Fog", gewitter: "Thunderstorm" },
      landmarks: "Landmarks",
      labels: "Names",
      labelsToggle: "Show or hide names above the landmarks",
      timeOfDay: "Time of day",
      now: "Now",
      timeLive: "current time",
      noWebgl: "Sorry, your browser cannot display 3D (WebGL). Please use a current browser such as Chrome, Edge or Firefox.",
    },
  },
};
