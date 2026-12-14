# Spatial units and connectivity

Open docs/index.html and choose **Ambienti**, or open docs/Spaces.html directly. Select an area on the map or by ID. The panel lists adjacent zones and their grid distances along the displayed routes. Selecting a stair neighbor switches floors. Only the embedded plan can open a representative 3D screen. A zone may cover several screens. Use **Solo rete connessa** to hide isolated areas.

## GIS

Drag docs/Atlas.gpkg into QGIS and add Spaces, Links and Nodes. Use the local engineering CRS embedded in the file. Filter Spaces and Nodes by level_id (0, 1 or 2), then style by form or hypothesis. Filter by isolated = 0 for the main component. To show links touching level 1 use the expression left("src",1) = '1' OR left("dst",1) = '1'. Link geometry spans both levels at stairs.

The three corresponding GeoJSON files use the same local game coordinates. They are intended for local processing. They are outside the geographic coordinate convention of RFC 7946. Ignore any automatically assigned WGS84 and prefer the GeoPackage. X increases right and Y is the negated engine row. Units are grid cells. Nodes and links carry Z equal to 0.6 times the sum of local height and floor offset. Spaces have 2D footprints with z_min and z_max attributes. Adjacent floors may overlap in plan.

## Construction

tools/spaces.py includes each level separately, including shared landings and the screen 23 correction. Zero heights can include missing data. Cardinal neighbors connect across height differences of at most one tick. Door and arch hypotheses from Walls temporarily interrupt the segmentation graph on one edge of the opening. Windows never add passages.

Two erosion rounds expose wide cores of at least four cells. These grow outward twice in deterministic order. Remaining connected patches are separate units unless smaller than 12 cells and adjacent to an existing unit. Boundaries are heuristic. Large exterior areas may remain merged and furniture can form isolated islands. GDAL dissolves unit strips into polygons. IDs depend on the segmentation and may change across releases.

Each unit has a representative cell nearest its mean position. Each undirected pair has one link. Explicit openings take priority over other contacts, then shorter representative routes win. Each polyline follows breadth-first paths within the two zones. Steps count grid moves, contacts count alternative boundary samples and crossing is the zero-based vertex before the transition. A link does not certify game traversal, door state or player clearance.

The 133 links comprise 100 ordinary contacts, 14 door and 14 arch hypotheses, plus 5 interlevel links. Four stair runs produce five links because one landing meets multiple areas. The 106 linked zones form one component. The remaining 80 are kept for inspection. The 186 zones cover 20,756 cells. Counts apply to this segmentation only.

## Interpretation

Five areas over 700 cells remain broad sectors. Areas under 12 cells are residual. Elongated or sparse footprints indicate corridors. Other areas reach hall size at 130 cells. Functions are exploratory. Upper floors inherit their level name except for residuals. On the ground floor the largest shared border with a bed island suggests a possible cell. Candle graphics in the dominant screen suggest a possible chapel in a compact area of 60 to 400 cells. Large halls of at least 240 cells are courtyard candidates. Two arch origins within four grid cells of the footprint on each axis suggest a cloister. These are competing spatial hypotheses, not a count of historical rooms.

## Reproduction

Follow INSTRUCTION.md. The reference build uses GDAL 3.10.3. tools/gis.py writes the GeoPackage with a fixed metadata date. Geometry ordering and binary file hashes can vary across GDAL or SQLite releases. Run python3 tests/spaces.py and node tests/plan.cjs from the project root. The latter uses a minimal DOM stub. No network service is required to view the result.
