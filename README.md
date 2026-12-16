# Münster Kinderhaus Busspiel (2D & 3D)

Ein kinderfreundliches Busspiel für 4-Jährige im Stil der **Stadtwerke Münster** – rund um den **Eimermacherweg**, **Kinderhaus** (Linien 16, 9, 15, 17, 6, N81) sowie die **Ringlinien 33 & 34**.

## Starten (PC & Tablet im selben WLAN)

```bash
npm install
npm start
```

Der Server zeigt eine lokale Adresse (`http://localhost:5173`) sowie die **Tablet (WLAN)-Adresse** (z. B. `http://192.168.x.x:5173`) an.
Diese Network-Adresse einfach auf dem **Tablet (iPad / Android)** im Browser öffnen – über „Zum Home-Bildschirm hinzufügen“ lässt es sich wie eine echte Vollbild-App starten!

## Funktionen
- **Nahtlose Live-Umschaltung:** Oben jederzeit zwischen **🏠 Depot**, **🖼️ 2D-Fahrt** und **🧊 3D-Fahrt** wechseln – Bus, Linie, Position und Fahrgäste bleiben erhalten.
- **3D-Kameras:** In der 3D-Ansicht umschaltbar zwischen *Hinten*, *Seite* und *Fahrer-Blick*.
- **Bus-Depot:** Auswahl zwischen **E-Bus**, **Gelenkbus** und **Solo-Bus**, plus **Waschstraße** & **E-Ladestation**.
- **Touch-Cockpit:** Große Knöpfe für **Gas**, **Bremse**, **Türen** (mit Zisch-Sound), **Hupe**, **Blinker**, **Licht**, **Abendfahrt**, **Regen & Scheibenwischer**, **STOP-Signal** und **deutsche Haltestellen-Ansagen**.

## Eigene 3D-Busse aus Blender einbinden
Im Ordner `blender/build_muenster_bus.py` liegt ein fertiges Blender-Skript:
1. In Blender im Tab **Scripting** öffnen und ausführen (oder per CLI: `blender --background --python blender/build_muenster_bus.py`).
2. Das Skript exportiert `public/models/bus-ebus.glb`.
3. Optional kannst du auch `bus-gelenk.glb` und `bus-solo.glb` in `public/models/` ablegen – die 3D-Ansicht lädt sie automatisch!
