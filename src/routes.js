export const ROUTES = [
  {
    id: '16',
    num: '16',
    name: 'Eimermacherweg – Mecklenbeck',
    shortDest: 'Mecklenbeck',
    color: '#0077b6',
    stops: [
      'Eimermacherweg',
      'Martin-Niemöller-Straße',
      'Im Moorhock',
      'Steinfurter Straße',
      'Hauptbahnhof',
      'Mecklenbeck',
      'Brüningheide',
      'Feldstiegenkamp'
    ]
  },
  {
    id: '9',
    num: '9',
    name: 'Eimermacherweg – Sprakel / Hiltrup',
    shortDest: 'Sprakel / Hiltrup',
    color: '#d97706',
    stops: [
      'Eimermacherweg',
      'Idenbrockplatz',
      'Kinderhaus Kirche',
      'Killingstraße',
      'Sprakel Bahnhof',
      'Hauptbahnhof',
      'Hiltrup'
    ]
  },
  {
    id: '15',
    num: '15',
    name: 'Brüningheide – Kinderhaus – Albachten',
    shortDest: 'Albachten',
    color: '#16a34a',
    stops: [
      'Brüningheide',
      'Kristiansandstraße',
      'Idenbrockplatz',
      'Bült',
      'Hauptbahnhof',
      'Albachten'
    ]
  },
  {
    id: '17',
    num: '17',
    name: 'Kinderhaus Schulzentrum – Krögerweg',
    shortDest: 'Schulzentrum',
    color: '#7c3aed',
    stops: [
      'Kinderhaus Schulzentrum',
      'Am Burloh',
      'Ermlandweg',
      'Heidkamp',
      'Idenbrockplatz',
      'Zentrum Nord',
      'Hauptbahnhof'
    ]
  },
  {
    id: '8',
    num: '8',
    name: 'Coerde – Hauptbahnhof – Wolbeck',
    shortDest: 'Wolbeck',
    color: '#ea580c',
    stops: [
      'Coerde',
      'Coerheide',
      'Dachsleite',
      'Ziegeleiteich',
      'Elbinger Straße',
      'Königsberger Straße',
      'Josefine-Mauser-Str.',
      'Meerwiese / Begegnungszentrum',
      'Sibeliusstraße',
      'Braseweg',
      'Rumphorstweg',
      'Hoher Heckenweg',
      'Pumpenhaus / Lublinring',
      'Kanalstraße',
      'Maximilianstraße',
      'Neubrückentor',
      'THEATER Münster',
      'Altstadt / Bült',
      'Eisenbahnstraße',
      'Hauptbahnhof',
      'Von-Steuben-Straße',
      'Hansaring',
      'Stadtwerke / Hafen',
      'MCC Halle Münsterland',
      'P+R Nieberdingstraße',
      'Loddenheide / Beresa',
      'Willy-Brandt-Weg',
      'Heumannsweg',
      'Erbdrostenweg',
      'Gremmendorfer Weg',
      'Gremmendorf Ehrenmal',
      'Pirolweg',
      'Altehof / Agathastraße',
      'Am Hohen Ufer',
      'Homannstraße / Angelmodde Kirche',
      'Haus Angelmodde / Twenhövenweg',
      'Wolbeck Schulzentrum',
      'Wolbeck Markt',
      'Von-Holte-Straße',
      'Zumbuschstraße',
      'Anton-Aulke-Straße',
      'Wolbeck Nogatstraße'
    ]
  },
  {
    id: '6',
    num: '6',
    name: 'Kinderhaus / Coerde – Hiltrup',
    shortDest: 'Coerde / Hiltrup',
    color: '#0d9488',
    stops: [
      'Kinderhaus Schulzentrum',
      'Coerde',
      'Zentrum Nord',
      'Hauptbahnhof',
      'Gremmendorf',
      'Hiltrup'
    ]
  },
  {
    id: 'N81',
    num: 'N81',
    name: 'NachtBus Eimermacherweg',
    shortDest: 'NachtBus Kinderhaus',
    color: '#312e81',
    isNightRoute: true,
    stops: [
      'Eimermacherweg',
      'Idenbrockplatz',
      'Kinderhaus Schulzentrum',
      'Brüningheide',
      'Hauptbahnhof'
    ]
  },
  {
    id: '33',
    num: '33',
    name: 'Ringlinie ↻ (Uhrzeigersinn)',
    shortDest: 'Ringlinie ↻',
    color: '#e11d48',
    isRing: true,
    stops: [
      'Hauptbahnhof',
      'Ludgeriplatz',
      'Coesfelder Kreuz',
      'Franz-Hitze-Haus',
      'Cheruskerring',
      'Hansaring'
    ]
  },
  {
    id: '34',
    num: '34',
    name: 'Ringlinie ↺ (Gegenuhrzeiger)',
    shortDest: 'Ringlinie ↺',
    color: '#be123c',
    isRing: true,
    stops: [
      'Hauptbahnhof',
      'Hansaring',
      'Cheruskerring',
      'Franz-Hitze-Haus',
      'Coesfelder Kreuz',
      'Ludgeriplatz'
    ]
  }
];

export const BUS_TYPES = {
  ebus: {
    id: 'ebus',
    label: 'E-Bus',
    isElectric: true,
    isGelenk: false,
    accentColor: '#22c55e'
  },
  gelenk: {
    id: 'gelenk',
    label: 'Gelenkbus',
    isElectric: false,
    isGelenk: true,
    accentColor: '#0ea5e9'
  },
  solo: {
    id: 'solo',
    label: 'Solo-Bus',
    isElectric: false,
    isGelenk: false,
    accentColor: '#0284c7'
  }
};
