# Two workspaces, one atlas

Open docs/index.html locally or serve docs through GitHub Pages. The top switch is available in every view. A fresh page opens in **Esplora**. State is held for this session and resets on reload.

## Esplora

* Choose **Modello 3D** to rotate the model, select a floor or inspect a detail. **Ingresso** opens the separate entrance study.
* Choose **Mappa** and select a screen number to open the corresponding **Stanze** view.
* Select a zone in **Ambienti** and choose **Percorso dall’ingresso**. The model calculates the shortest static path to any admissible cell in the zone. If the route is impossible, check the selected doors and the access limitations in ROUTES.md.
* Use **Porte** to change individual leaves. The same mask is shared by the maps and model. P1 lies outside the surveyed grid. Two fixed leaves stay open.
* **Trova un percorso** offers three sample destinations and custom endpoints. **Cancella** restores the pre-route camera and display settings.

## Laboratorio

* Open **82 blocchi** for the calibrated prototype, measurements and original graphic footprint. Returning to Esplora from this specialized view takes you to the current screen.
* Open **Stanze** to inspect floor agreement, the CPC camera, tile grid and projection checks. Switching to Esplora exits an isolated prototype or locked camera.
* In **Modello 3D**, use **Geometria e controlli** and **Scarica modello**. Route export is available inside the route panel.
* In **Ambienti**, expand **Esporta dati geografici** for zones, nodes or links. Each file contains all levels. Coordinates use the local Atlas CPC grid. See SPACES.md for QGIS instructions.

Switching workspaces within a shared view keeps the active route, selected doors and current viewpoint. The host updates the embedded map without reloading it. The standalone Spaces.html page exposes the full map tools. Opening the 3D model and starting routes from that map require the complete viewer.
