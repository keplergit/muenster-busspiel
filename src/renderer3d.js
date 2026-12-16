import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { BUS_TYPES } from './routes.js';
import {
  STOP_DISTANCE_M,
  WAIT_PASSENGER_SPECS,
  getCurrentRoute,
  getNextStopName,
  getWaitingCountForKey,
  isNearStop,
  state
} from './state.js';
import { getRealTrack, sampleRealTrack } from './realTrack.js';
import { trafficVehicles } from './traffic.js';
import { createTrafficVehicle3D } from './traffic3d.js';
import {
  createBikeLaneTexture,
  createBrickTexture,
  createBusSideBrandingTexture,
  createGrassTexture,
  createLedMatrixTexture,
  createRoadTexture,
  createRoofTileTexture,
  createSidewalkTexture,
  createStopSignTexture
} from './textures3d.js';
import { createRoundedBoxGeometry } from './geo3d.js';

const UNITS_PER_METER = 0.45; // 120m = 54 3D units

export class Renderer3D {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7cc8f8);
    this.scene.fog = new THREE.Fog(0x7cc8f8, 52, 165);

    this.camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.15, 240);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.container.appendChild(this.renderer.domElement);

    // Rich Lighting
    this.hemi = new THREE.HemisphereLight(0xdbeafe, 0x3b7a57, 0.92);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff7ed, 1.35);
    this.sun.position.set(24, 38, 18);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 5;
    this.sun.shadow.camera.far = 110;
    this.sun.shadow.camera.left = -28;
    this.sun.shadow.camera.right = 28;
    this.sun.shadow.camera.top = 28;
    this.sun.shadow.camera.bottom = -28;
    this.scene.add(this.sun);

    this.chunkLen = STOP_DISTANCE_M * UNITS_PER_METER;
    this.numChunks = 5;
    this.chunks = [];
    this.streetLampBulbs = [];
    this.cyclists = [];
    this.clouds = [];
    this.stopSignMaterials = [];
    this.waitingPeople = [];
    this.chunkWaitingGroups = [];
    this.realStopWaitingGroups = [];
    this.doorActorMeshes = new Map();
    this.trafficMeshes = new Map();
    this.straightOccluders = [];
    this.realOccluders = [];
    this._occPos = new THREE.Vector3();
    this.mirrorStatusMat = null;
    this.lookRightLerp = 0;
    this.breakArea = null;
    this.driverActor = null;
    this.wcDoorPivot = null;
    this.driverCup = null;

    this.straightRoot = new THREE.Group();
    this.scene.add(this.straightRoot);
    this.world = new THREE.Group();
    this.straightRoot.add(this.world);

    this.realWorldRoot = new THREE.Group();
    this.realWorldRoot.visible = false;
    this.scene.add(this.realWorldRoot);
    this.builtRealTrackId = null;

    this.busRoot = new THREE.Group();
    this.busRoot.position.set(2.3, 0, 0);
    this.scene.add(this.busRoot);

    this.exteriorGroup = null;
    this.cockpitGroup = null;
    this.wheels = [];
    this.doorLeaves = [];
    this.blinkerMeshes = [];
    this.brakeLightMeshes = [];
    this.wipers = [];
    this.steeringWheel = null;
    this.headlightL = null;
    this.headlightR = null;
    this.ledFrontMat = null;
    this.ledSideMat = null;
    this.builtBusKey = '';
    this.lastLedKey = '';
    this.gltfLoader = new GLTFLoader();

    this.roadTex = createRoadTexture();
    this.bikeTex = createBikeLaneTexture();
    this.grassTex = createGrassTexture();
    this.sidewalkTex = createSidewalkTexture();
    this.roofTileRedTex = createRoofTileTexture('#99381f');
    this.roofTileDarkTex = createRoofTileTexture('#3b4859');
    this.brickTexRed = createBrickTexture('#9e472a', '#d8d0c8');
    this.brickTexWarm = createBrickTexture('#b5653b', '#e2dcd5');

    this._buildStaticGround();
    this._buildSkyDecor();
    this._buildChunks();
    this._buildCyclists();
    this._buildBreakArea();
    this._buildRain();
    this.rebuildBus();
  }

  _buildBreakArea() {
    // End-of-line driver break spot (WC cabin + coffee/cocoa table + animated driver!)
    const g = new THREE.Group();
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });

    // Little WC cabin on sidewalk right of bus
    const wcBox = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.3, 1.4), cabinMat);
    wcBox.position.set(7.9, 1.25, -2.6);
    wcBox.castShadow = true;
    g.add(wcBox);
    const wcRoof = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.16, 1.6), roofMat);
    wcRoof.position.set(7.9, 2.46, -2.6);
    g.add(wcRoof);

    // WC Door pivot
    const doorPivot = new THREE.Group();
    doorPivot.position.set(7.18, 1.15, -3.1);
    const wcDoor = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 2.0, 0.96),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.4 })
    );
    wcDoor.position.set(0, 0, 0.48);
    doorPivot.add(wcDoor);
    g.add(doorPivot);
    this.wcDoorPivot = doorPivot;

    // Small cocoa/coffee table next to WC
    const tblTop = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 14), woodMat);
    tblTop.position.set(7.6, 0.92, -0.3);
    const tblLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.86, 8), woodMat);
    tblLeg.position.set(7.6, 0.48, -0.3);
    g.add(tblTop, tblLeg);

    // Bus driver character (Stadtwerke blue jacket + cap)
    const drv = this._createPerson3D(0x005ca9, 0x1e3a8a);
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.045, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 })
    );
    cup.position.set(0, -0.3, 0.08);
    cup.visible = false;
    drv.armR.elbow.add(cup);
    this.driverCup = cup;
    this.driverActor = drv;
    g.add(drv.group);

    g.visible = false;
    this.scene.add(g);
    this.breakArea = g;
  }

  _buildStaticGround() {
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 500),
      new THREE.MeshStandardMaterial({ map: this.grassTex, roughness: 0.96 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -0.04;
    grass.receiveShadow = true;
    this.straightRoot.add(grass);

    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(11.2, 500),
      new THREE.MeshStandardMaterial({ map: this.roadTex, roughness: 0.85, metalness: 0.05 })
    );
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    this.straightRoot.add(road);

    const curbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
    const bikeMat = new THREE.MeshStandardMaterial({ map: this.bikeTex, roughness: 0.85 });
    const walkMat = new THREE.MeshStandardMaterial({ map: this.sidewalkTex, roughness: 0.9 });

    [-1, 1].forEach((dir) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 500), curbMat);
      curb.position.set(dir * 5.74, 0.08, 0);
      curb.receiveShadow = true;
      this.straightRoot.add(curb);

      const bikeLane = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 500), bikeMat);
      bikeLane.position.set(dir * 6.75, 0.07, 0);
      bikeLane.receiveShadow = true;
      this.straightRoot.add(bikeLane);

      const walk = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 500), walkMat);
      walk.position.set(dir * 8.68, 0.07, 0);
      walk.receiveShadow = true;
      this.straightRoot.add(walk);
    });
  }

  _buildSkyDecor() {
    this.sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    this.sunMesh.position.set(42, 48, -110);
    this.scene.add(this.sunMesh);

    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
    for (let i = 0; i < 8; i++) {
      const cg = new THREE.Group();
      const s1 = new THREE.Mesh(new THREE.SphereGeometry(2.8, 10, 10), cloudMat);
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 10), cloudMat);
      s2.position.set(2.4, -0.3, 0.4);
      const s3 = new THREE.Mesh(new THREE.SphereGeometry(2.0, 10, 10), cloudMat);
      s3.position.set(-2.2, -0.4, -0.2);
      cg.add(s1, s2, s3);
      cg.position.set(-48 + i * 15, 24 + (i % 3) * 4.5, -45 - (i % 4) * 28);
      this.scene.add(cg);
      this.clouds.push(cg);
    }
  }

  _buildChunks() {
    const brickMat1 = new THREE.MeshStandardMaterial({ map: this.brickTexRed, roughness: 0.88 });
    const brickMat2 = new THREE.MeshStandardMaterial({ map: this.brickTexWarm, roughness: 0.88 });
    const plasterMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.9 });
    const roofTileRed = new THREE.MeshStandardMaterial({ map: this.roofTileRedTex, roughness: 0.85 });
    const roofTileDark = new THREE.MeshStandardMaterial({ map: this.roofTileDarkTex, roughness: 0.82 });
    const winFrameMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const winGlassMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.12, metalness: 0.45 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
    const awningRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.8 });
    const flowerMat1 = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.8 });
    const flowerMat2 = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.8 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.95 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x228b22, roughness: 0.9 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.9 });
    const leafMat3 = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.9 });
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.92 });
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 });
    const shelterFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.35 });
    const greenRoofMat = new THREE.MeshStandardMaterial({ color: 0x3f8f3f, roughness: 0.95 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });

    // Extruded gable roof helper (real Münster saddle roof instead of pyramid!)
    const makeGableRoof = (width, height, depth, mat) => {
      const shape = new THREE.Shape();
      shape.moveTo(-width / 2 - 0.35, 0);
      shape.lineTo(0, height);
      shape.lineTo(width / 2 + 0.35, 0);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: depth + 0.6, bevelEnabled: false });
      geo.translate(0, 0, -(depth + 0.6) / 2);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      return mesh;
    };

    const route = getCurrentRoute();

    for (let i = 0; i < this.numChunks; i++) {
      const g = new THREE.Group();

      // Detailed Münster Kinderhaus homes, bakery/shop, flower boxes, fences & chimneys
      [-15.6, 16.1].forEach((hx, side) => {
        for (let hi = 0; hi < 2; hi++) {
          const zOff = hi === 0 ? -15 : 14;
          const house = new THREE.Group();
          const style = (i + hi + side) % 3;
          const wallMat = style === 0 ? brickMat1 : style === 1 ? brickMat2 : plasterMat;
          const hHeight = style === 2 ? 6.8 : 5.5;
          const hWidth = 7.2;
          const hDepth = 8.6;

          const body = new THREE.Mesh(new THREE.BoxGeometry(hWidth, hHeight, hDepth), wallMat);
          body.position.y = hHeight / 2;
          body.castShadow = true;
          body.receiveShadow = true;
          house.add(body);

          // Real saddle roof + chimney
          const roof = makeGableRoof(hWidth, 2.7, hDepth, style === 1 ? roofTileDark : roofTileRed);
          roof.position.y = hHeight;
          house.add(roof);

          const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.5, 0.7), brickMat1);
          chimney.position.set(1.4, hHeight + 2.0, -1.8);
          house.add(chimney);

          // Front door + step + windows with flower boxes
          const faceX = side === 0 ? hWidth / 2 + 0.04 : -hWidth / 2 - 0.04;
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 1.15), doorMat);
          door.position.set(faceX, 1.15, 0);
          house.add(door);

          // Cute bakery / shop awning on style === 2 houses!
          if (style === 2) {
            const awning = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 4.4), awningRed);
            awning.position.set(side === 0 ? faceX + 0.45 : faceX - 0.45, 2.65, 0);
            awning.rotation.z = side === 0 ? -0.35 : 0.35;
            house.add(awning);
          }

          for (const wy of [2.1, 4.3]) {
            for (const wz of [-2.4, 2.4]) {
              const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 1.4), winFrameMat);
              frame.position.set(faceX, wy, wz);
              house.add(frame);
              const pane = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.15, 1.15), winGlassMat);
              pane.position.set(faceX, wy, wz);
              house.add(pane);
              // Flower box under ground-floor windows
              if (wy < 3) {
                const box = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 1.3), woodMat);
                box.position.set(side === 0 ? faceX + 0.12 : faceX - 0.12, wy - 0.75, wz);
                house.add(box);
                const fl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 1.1), (hi + side) % 2 === 0 ? flowerMat1 : flowerMat2);
                fl.position.set(side === 0 ? faceX + 0.12 : faceX - 0.12, wy - 0.56, wz);
                house.add(fl);
              }
            }
          }

          // Front garden hedge OR neat white picket fence + flowers
          const gardenX = side === 0 ? 5.2 : -5.2;
          if ((i + hi) % 2 === 0) {
            const hedge = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, 7.6), hedgeMat);
            hedge.position.set(gardenX, 0.48, 0);
            hedge.castShadow = true;
            house.add(hedge);
          } else {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 7.6), fenceMat);
            rail.position.set(gardenX, 0.65, 0);
            house.add(rail);
            for (let fz = -3.6; fz <= 3.6; fz += 0.72) {
              const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.12), fenceMat);
              post.position.set(gardenX, 0.45, fz);
              house.add(post);
            }
          }

          house.position.set(hx, 0, zOff);
          g.add(house);
          if (side === 1) this.straightOccluders.push(house);
        }
      });

      // Multi-layered trees with varied greens + roadside flower bushes
      [-10.9, 11.0].forEach((tx, side) => {
        for (const tz of [-22, 2]) {
          const tree = new THREE.Group();
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 2.8, 10), trunkMat);
          trunk.position.y = 1.4;
          trunk.castShadow = true;
          tree.add(trunk);

          const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.75, 12, 12), side === 0 ? leafMat1 : leafMat2);
          c1.position.set(0, 3.5, 0);
          c1.castShadow = true;
          const c2 = new THREE.Mesh(new THREE.SphereGeometry(1.35, 10, 10), leafMat2);
          c2.position.set(0.95, 3.05, 0.5);
          const c3 = new THREE.Mesh(new THREE.SphereGeometry(1.25, 10, 10), leafMat3);
          c3.position.set(-0.85, 3.25, -0.45);
          const c4 = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 10), leafMat1);
          c4.position.set(0.15, 4.35, -0.2);
          tree.add(c1, c2, c3, c4);

          tree.position.set(tx, 0, tz + (side === 0 ? 4 : -4));
          g.add(tree);
          if (side === 1) this.straightOccluders.push(tree);
        }
      });

      // Street lamps + occasional friendly green pedestrian traffic light
      [-9.5, 9.5].forEach((lx, side) => {
        const lamp = new THREE.Group();
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.8, 8), poleMat);
        post.position.y = 2.9;
        lamp.add(post);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.1), poleMat);
        arm.position.set(side === 0 ? 0.65 : -0.65, 5.75, 0);
        lamp.add(arm);
        const bulbMat = new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xfde047,
          emissiveIntensity: 0.1
        });
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.25), bulbMat);
        bulb.position.set(side === 0 ? 1.2 : -1.2, 5.68, 0);
        lamp.add(bulb);
        this.streetLampBulbs.push(bulbMat);

        lamp.position.set(lx, 0, -10 + side * 18);
        g.add(lamp);
      });

      // Zebra crosswalk ahead of bus stop
      if (i % 2 === 0) {
        const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
        for (let zx = -4.2; zx <= 4.2; zx += 1.2) {
          const zbar = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.8), stripeMat);
          zbar.rotation.x = -Math.PI / 2;
          zbar.position.set(zx, 0.025, -10.5);
          g.add(zbar);
        }
      }

      // Modern Münster Bus Stop at z = 0
      const stop = new THREE.Group();
      const stopName = route.stops[i % route.stops.length];
      const signTex = createStopSignTexture(stopName, route.num);
      const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 });
      this.stopSignMaterials.push({ mat: signMat, idx: i });

      const stele = new THREE.Mesh(new THREE.BoxGeometry(0.85, 3.2, 0.22), shelterFrameMat);
      stele.position.set(7.85, 1.6, -3.2);
      stele.castShadow = true;
      stop.add(stele);

      const signFace = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.05), signMat);
      signFace.position.set(7.85, 2.55, -3.08);
      stop.add(signFace);
      const signFaceBack = signFace.clone();
      signFaceBack.rotation.y = Math.PI;
      signFaceBack.position.z = -3.32;
      stop.add(signFaceBack);

      const sRoof = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 5.0), shelterFrameMat);
      sRoof.position.set(8.8, 2.95, 0.4);
      sRoof.castShadow = true;
      stop.add(sRoof);

      const sPlants = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 4.7), greenRoofMat);
      sPlants.position.set(8.8, 3.12, 0.4);
      stop.add(sPlants);

      for (const pz of [-1.8, 2.6]) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.9, 0.12), shelterFrameMat);
        sp.position.set(9.65, 1.45, pz);
        stop.add(sp);
      }
      const sGlass = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 2.5, 4.3),
        new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.3 })
      );
      sGlass.position.set(9.65, 1.45, 0.4);
      stop.add(sGlass);

      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 3.0), woodMat);
      bench.position.set(9.2, 0.58, 0.4);
      stop.add(bench);

      // Little city trash bin next to shelter
      const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.78, 10), new THREE.MeshStandardMaterial({ color: 0x005ca9, roughness: 0.5 }));
      bin.position.set(8.0, 0.52, 3.1);
      stop.add(bin);

      const chunkPax = [];
      WAIT_PASSENGER_SPECS.forEach((spec, pi) => {
        const colInt = parseInt(spec.color.replace('#', ''), 16);
        const hairInt = parseInt(spec.hair.replace('#', ''), 16);
        const p = this._createPerson3D(colInt, hairInt);
        p.group.position.set(8.2, 0.14, -0.9 + pi * 1.25);
        p.group.rotation.y = -Math.PI / 2;
        stop.add(p.group);
        this.waitingPeople.push({ ...p, waveOffset: pi * 1.7 });
        chunkPax.push(p.group);
      });
      this.chunkWaitingGroups.push(chunkPax);

      g.add(stop);
      this.world.add(g);
      this.chunks.push(g);
    }
  }

  _createPerson3D(shirtColor, hairColor = 0x451a03) {
    const group = new THREE.Group();
    const pantMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.55 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.8 });
    const bagMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    const makeLeg = (xOff) => {
      const hip = new THREE.Group();
      hip.position.set(xOff, 0.76, 0);

      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.38, 10), pantMat);
      thigh.position.y = -0.19;
      thigh.castShadow = true;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.set(0, -0.38, 0);
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 0.36, 10), pantMat);
      shin.position.y = -0.18;
      shin.castShadow = true;
      knee.add(shin);

      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.22), shoeMat);
      shoe.position.set(0, -0.35, 0.05);
      knee.add(shoe);

      hip.add(knee);
      return { hip, knee };
    };

    const makeArm = (xOff) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(xOff, 1.32, 0);

      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.3, 10), shirtMat);
      upper.position.y = -0.15;
      upper.castShadow = true;
      shoulder.add(upper);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.3, 0);
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.044, 0.26, 10), shirtMat);
      lower.position.y = -0.13;
      elbow.add(lower);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
      hand.position.y = -0.28;
      elbow.add(hand);

      shoulder.add(elbow);
      return { shoulder, elbow };
    };

    const legL = makeLeg(-0.11);
    const legR = makeLeg(0.11);
    const armL = makeArm(-0.27);
    const armR = makeArm(0.27);

    // Rounded torso / jacket + backpack
    const torsoGroup = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.62, 12), shirtMat);
    torso.scale.set(1.1, 1, 0.7);
    torso.position.y = 1.07;
    torso.castShadow = true;
    torsoGroup.add(torso);

    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.14), bagMat);
    backpack.position.set(0, 1.08, -0.18);
    torsoGroup.add(backpack);

    // Neck + Head + Face + Hair
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 10), skinMat);
    neck.position.y = 1.42;
    torsoGroup.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 14), skinMat);
    head.position.y = 1.6;
    head.castShadow = true;
    torsoGroup.add(head);

    // Eyes facing +Z
    [-0.065, 0.065].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
      eye.position.set(ex, 1.63, 0.17);
      torsoGroup.add(eye);
    });

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    hair.position.set(0, 1.63, -0.01);
    torsoGroup.add(hair);

    group.add(legL.hip, legR.hip, armL.shoulder, armR.shoulder, torsoGroup);
    return { group, legL, legR, armL, armR, torsoGroup };
  }

  _buildCyclists() {
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.55, roughness: 0.3 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.2 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
    const pantMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const basketMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 });
    const riderCols = [0xf97316, 0x8b5cf6];

    [-6.75, 6.75].forEach((bx, idx) => {
      const cyc = new THREE.Group();
      const makeWheel = (zPos) => {
        const wg = new THREE.Group();
        wg.position.set(0, 0.44, zPos);
        const tire = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 18), wheelMat);
        tire.rotation.y = Math.PI / 2;
        const spoke1 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.68, 0.02), chromeMat);
        const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.68), chromeMat);
        wg.add(tire, spoke1, spoke2);
        return wg;
      };
      const w1 = makeWheel(-0.64);
      const w2 = makeWheel(0.64);

      // Complete bicycle frame: fork, head tube, top/down tubes, seat post + saddle!
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.72, 8), frameMat);
      fork.position.set(0, 0.74, -0.54);
      fork.rotation.x = -0.28;

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.24, 8), chromeMat);
      stem.position.set(0, 1.12, -0.44);
      stem.rotation.x = -0.25;

      // Wide handlebar + grips + little bell!
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.66, 10), chromeMat);
      handle.rotation.z = Math.PI / 2;
      handle.position.set(0, 1.22, -0.42);
      const gripL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8), gripMat);
      gripL.rotation.z = Math.PI / 2;
      gripL.position.set(-0.28, 1.22, -0.42);
      const gripR = gripL.clone();
      gripR.position.x = 0.28;

      const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.82, 8), frameMat);
      downTube.position.set(0, 0.74, -0.18);
      downTube.rotation.x = 1.05;

      const seatTube = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.62, 8), frameMat);
      seatTube.position.set(0, 0.76, 0.18);
      seatTube.rotation.x = -0.22;

      const rearStay = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.66, 8), frameMat);
      rearStay.position.set(0, 0.68, 0.44);
      rearStay.rotation.x = 0.85;

      const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.28), gripMat);
      saddle.position.set(0, 1.06, 0.24);

      const basket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.36), basketMat);
      basket.position.set(0, 0.94, 0.66);

      // Animated pedaling legs
      const legL = new THREE.Group();
      legL.position.set(-0.14, 1.02, 0.18);
      const legLMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.52, 8), pantMat);
      legLMesh.position.y = -0.24;
      legL.add(legLMesh);

      const legR = new THREE.Group();
      legR.position.set(0.14, 1.02, 0.18);
      const legRMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.52, 8), pantMat);
      legRMesh.position.y = -0.24;
      legR.add(legRMesh);

      const jacketMat = new THREE.MeshStandardMaterial({ color: riderCols[idx], roughness: 0.7 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.6, 10), jacketMat);
      body.scale.set(1.1, 1, 0.75);
      body.position.set(0, 1.32, 0.12);
      body.rotation.x = 0.3;

      // Rider arms reaching forward to hold the handlebar!
      [-0.22, 0.22].forEach((ax) => {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.54, 8), jacketMat);
        arm.position.set(ax, 1.36, -0.15);
        arm.rotation.x = 1.25;
        cyc.add(arm);
      });

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0xfde68a })
      );
      head.position.set(0, 1.76, -0.02);
      const helmet = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshStandardMaterial({ color: 0xef4444 })
      );
      helmet.position.set(0, 1.8, -0.02);

      cyc.add(
        w1, w2, fork, stem, handle, gripL, gripR, downTube, seatTube, rearStay, saddle, basket,
        legL, legR, body, head, helmet
      );
      cyc.position.set(bx, 0, -20 - idx * 35);
      if (idx === 0) cyc.rotation.y = Math.PI;
      this.straightRoot.add(cyc);
      this.cyclists.push({ mesh: cyc, w1, w2, legL, legR, speed: idx === 0 ? 0.14 : -0.11, phase: idx * 2 });
    });
  }

  _buildRibbonGeometry(samples, leftOff, rightOff, yLevel, uvScaleV = 0.08) {
    const count = samples.length;
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= count; i++) {
      const s = samples[i % count];
      const lx = s.x + s.rx * leftOff;
      const lz = s.z + s.rz * leftOff;
      const rx = s.x + s.rx * rightOff;
      const rz = s.z + s.rz * rightOff;
      positions.push(lx, yLevel, lz, rx, yLevel, rz);
      const v = (i === count ? samples[count - 1].dist + 6 : s.dist) * uvScaleV;
      uvs.push(0, v, 1, v);
      if (i < count) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        // Upward (+Y) counter-clockwise winding so road/bike/sidewalk ribbons are always visible from above!
        indices.push(a, b, c, b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  _createLandmark3D(type) {
    const g = new THREE.Group();
    const brickRed = new THREE.MeshStandardMaterial({ map: this.brickTexRed, roughness: 0.88 });
    const brickWarm = new THREE.MeshStandardMaterial({ map: this.brickTexWarm, roughness: 0.88 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.15, metalness: 0.45 });
    const swBlue = new THREE.MeshStandardMaterial({ color: 0x005ca9, roughness: 0.35 });
    const roofDark = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
    const roofRed = new THREE.MeshStandardMaterial({ color: 0x99381f, roughness: 0.85 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.5 });

    if (type === 'church') {
      const nave = new THREE.Mesh(new THREE.BoxGeometry(9, 7.5, 13), brickRed);
      nave.position.y = 3.75;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(4.2, 16, 4.2), brickRed);
      tower.position.set(0, 8, -5.5);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(3.1, 8.5, 4), roofDark);
      spire.rotation.y = Math.PI / 4;
      spire.position.set(0, 20.2, -5.5);
      const clock = new THREE.Mesh(new THREE.CircleGeometry(0.95, 16), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
      clock.position.set(0, 12.8, -7.65);
      clock.rotation.y = Math.PI;
      g.add(nave, tower, spire, clock);
    } else if (type === 'hbf') {
      const hall = new THREE.Mesh(new THREE.BoxGeometry(16, 8.5, 9), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }));
      hall.position.y = 4.25;
      const facade = new THREE.Mesh(new THREE.BoxGeometry(14, 6.2, 0.3), glassMat);
      facade.position.set(0, 3.8, -4.55);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.6, 4.5), swBlue);
      canopy.position.set(0, 8.6, -3.5);
      g.add(hall, facade, canopy);
    } else if (type === 'idenbrock') {
      const center = new THREE.Mesh(new THREE.BoxGeometry(14, 6.4, 10), brickWarm);
      center.position.y = 3.2;
      const plazaRoof = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.45, 3.2), swBlue);
      plazaRoof.position.set(0, 4.0, -6.2);
      const shopGlass = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.8, 0.2), glassMat);
      shopGlass.position.set(0, 1.8, -5.05);
      g.add(center, plazaRoof, shopGlass);
    } else if (type === 'school') {
      const main = new THREE.Mesh(new THREE.BoxGeometry(15, 7.2, 8.5), brickRed);
      main.position.y = 3.6;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.5, 9.2), roofDark);
      roof.position.y = 7.35;
      const wins = new THREE.Mesh(new THREE.BoxGeometry(13.2, 2.1, 0.2), glassMat);
      wins.position.set(0, 4.6, -4.3);
      const wins2 = wins.clone();
      wins2.position.y = 2.0;
      g.add(main, roof, wins, wins2);
    } else if (type === 'charger') {
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.2, 0.6), roofDark);
      p1.position.set(-3, 2.6, 0);
      const p2 = p1.clone();
      p2.position.x = 3;
      const beam = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.7, 1.2), greenMat);
      beam.position.set(0, 5.2, 0);
      g.add(p1, p2, beam);
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(7.5, 5.6, 7.8), type === 'bakery' ? new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.88 }) : brickRed);
      body.position.y = 2.8;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(5.8, 2.8, 4), roofRed);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 7.0;
      g.add(body, roof);
      if (type === 'bakery') {
        const awning = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.2, 1.2), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
        awning.position.set(0, 2.6, -4.3);
        awning.rotation.x = 0.35;
        g.add(awning);
      }
    }
    return g;
  }

  _rebuildRealWorld(route) {
    this.builtRealTrackId = route.id;
    this.realOccluders = [];
    this.realStopWaitingGroups = [];
    while (this.realWorldRoot.children.length) {
      this.realWorldRoot.remove(this.realWorldRoot.children[0]);
    }

    const track = getRealTrack(route.id);
    const samples = track.samples;

    // Helper: check minimum distance from any point to the entire road centerline
    // so NO tree, house, or landmark EVER spawns overlapping another part of the road!
    const isClearOfRoad = (px, pz, minDist) => {
      const minSq = minDist * minDist;
      for (let k = 0; k < samples.length; k += 2) {
        const dx = px - samples[k].x;
        const dz = pz - samples[k].z;
        if (dx * dx + dz * dz < minSq) return false;
      }
      return true;
    };

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(3200, 3200),
      new THREE.MeshStandardMaterial({ map: this.grassTex, roughness: 0.96 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(
      (track.bounds.minX + track.bounds.maxX) / 2,
      -0.12,
      (track.bounds.minZ + track.bounds.maxZ) / 2
    );
    ground.receiveShadow = true;
    this.realWorldRoot.add(ground);

    // Non-overlapping adjacent ribbons (asphalt -> white curbs -> Münster red bike paths -> sidewalks)
    const roadTex = createRoadTexture();
    roadTex.repeat.set(1, 1);
    const roadMesh = new THREE.Mesh(
      this._buildRibbonGeometry(samples, -5.4, 5.4, 0.03, 0.06),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.86, side: THREE.DoubleSide })
    );
    roadMesh.receiveShadow = true;
    this.realWorldRoot.add(roadMesh);

    const curbMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8, side: THREE.DoubleSide });
    const leftCurb = new THREE.Mesh(this._buildRibbonGeometry(samples, -5.75, -5.4, 0.07, 0.06), curbMat);
    const rightCurb = new THREE.Mesh(this._buildRibbonGeometry(samples, 5.4, 5.75, 0.07, 0.06), curbMat);
    this.realWorldRoot.add(leftCurb, rightCurb);

    const bikeTex = createBikeLaneTexture();
    bikeTex.repeat.set(1, 1);
    const bikeMat = new THREE.MeshStandardMaterial({ map: bikeTex, roughness: 0.85, side: THREE.DoubleSide });
    const leftBike = new THREE.Mesh(this._buildRibbonGeometry(samples, -7.45, -5.75, 0.08, 0.06), bikeMat);
    const rightBike = new THREE.Mesh(this._buildRibbonGeometry(samples, 5.75, 7.45, 0.08, 0.06), bikeMat);
    this.realWorldRoot.add(leftBike, rightBike);

    const walkMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.9, side: THREE.DoubleSide });
    const leftWalk = new THREE.Mesh(this._buildRibbonGeometry(samples, -9.4, -7.45, 0.09, 0.05), walkMat);
    const rightWalk = new THREE.Mesh(this._buildRibbonGeometry(samples, 7.45, 9.4, 0.09, 0.05), walkMat);
    this.realWorldRoot.add(leftWalk, rightWalk);

    const shelterFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.4 });
    const greenRoofMat = new THREE.MeshStandardMaterial({ color: 0x3f8f3f, roughness: 0.95 });

    track.stops.forEach((st) => {
      const pose = sampleRealTrack(track, st.dist, false);
      const stopGroup = new THREE.Group();

      const signTex = createStopSignTexture(st.name, route.num);
      const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 });
      const stele = new THREE.Mesh(new THREE.BoxGeometry(0.85, 3.2, 0.22), shelterFrameMat);
      stele.position.set(8.2, 1.6, -2.8);
      stopGroup.add(stele);

      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.05), signMat);
      face.position.set(8.2, 2.55, -2.68);
      stopGroup.add(face);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.22, 4.8), shelterFrameMat);
      roof.position.set(8.9, 2.95, 0.4);
      stopGroup.add(roof);
      const plants = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 4.5), greenRoofMat);
      plants.position.set(8.9, 3.12, 0.4);
      stopGroup.add(plants);

      const realPax = [];
      WAIT_PASSENGER_SPECS.forEach((spec, pi) => {
        const colInt = parseInt(spec.color.replace('#', ''), 16);
        const hairInt = parseInt(spec.hair.replace('#', ''), 16);
        const p = this._createPerson3D(colInt, hairInt);
        p.group.position.set(8.3, 0.08, -1.0 + pi * 1.15);
        p.group.rotation.y = -Math.PI / 2;
        stopGroup.add(p.group);
        realPax.push(p.group);
      });
      this.realStopWaitingGroups.push(realPax);

      const lm = this._createLandmark3D(st.landmark);
      lm.position.set(17.5, 0, 0);
      lm.rotation.y = Math.PI / 2;
      stopGroup.add(lm);
      this.realOccluders.push(lm);

      stopGroup.position.set(pose.x, 0, pose.z);
      stopGroup.rotation.y = pose.yaw;
      this.realWorldRoot.add(stopGroup);
    });

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.95 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x228b22, roughness: 0.9 });
    const brickMat = new THREE.MeshStandardMaterial({ map: this.brickTexRed, roughness: 0.88 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x99381f, roughness: 0.85 });

    for (let i = 0; i < samples.length; i += 6) {
      const s = samples[i];
      const side = i % 12 === 0 ? -1 : 1;
      const tx = s.x + s.rx * side * 12.6;
      const tz = s.z + s.rz * side * 12.6;

      if (isClearOfRoad(tx, tz, 11.2)) {
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 2.8, 8), trunkMat);
        trunk.position.y = 1.4;
        const crown = new THREE.Mesh(new THREE.SphereGeometry(1.9, 10, 10), leafMat);
        crown.position.y = 3.6;
        tree.add(trunk, crown);
        tree.position.set(tx, 0, tz);
        this.realWorldRoot.add(tree);
        this.realOccluders.push(tree);
      }

      if (i % 18 === 0) {
        const hx = s.x - s.rx * side * 18.0;
        const hz = s.z - s.rz * side * 18.0;
        if (isClearOfRoad(hx, hz, 14.5)) {
          const house = new THREE.Group();
          const hb = new THREE.Mesh(new THREE.BoxGeometry(7, 5.4, 7.6), brickMat);
          hb.position.y = 2.7;
          const hr = new THREE.Mesh(new THREE.ConeGeometry(5.5, 2.6, 4), roofMat);
          hr.rotation.y = Math.PI / 4;
          hr.position.y = 6.7;
          house.add(hb, hr);
          house.position.set(hx, 0, hz);
          house.rotation.y = Math.atan2(-s.tx, -s.tz);
          this.realWorldRoot.add(house);
          this.realOccluders.push(house);
        }
      }
    }
  }

  _buildRain() {
    const rainGeo = new THREE.BufferGeometry();
    const count = 480;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 38;
      pos[i * 3 + 1] = Math.random() * 18;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 48;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.15, transparent: true, opacity: 0.85 });
    this.rainPoints = new THREE.Points(rainGeo, mat);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);
  }

  _createDetailedWiper(xPos, yPos, zPos, sideSign) {
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4, metalness: 0.6 });
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.9 });

    const pivot = new THREE.Group();
    pivot.position.set(xPos, yPos, zPos);

    // Mounting hub cap
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.06, 12), metalMat);
    hub.rotation.x = Math.PI / 2;
    pivot.add(hub);

    // Lower arm segment
    const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.48, 0.024), metalMat);
    arm1.position.set(0, 0.24, -0.015);
    pivot.add(arm1);

    // Slight angled upper arm + curved rubber blade holder
    const bladeHolder = new THREE.Group();
    bladeHolder.position.set(sideSign * 0.02, 0.58, -0.01);
    bladeHolder.rotation.z = sideSign * -0.08;

    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.72, 0.022), metalMat);
    bladeHolder.add(spine);

    const rubber = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.76, 0.028), rubberMat);
    rubber.position.set(0, 0, 0.012);
    bladeHolder.add(rubber);

    // Two little bracket clips
    for (const cy of [-0.22, 0.22]) {
      const clip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.05, 0.03), metalMat);
      clip.position.set(0, cy, -0.005);
      bladeHolder.add(clip);
    }

    pivot.add(bladeHolder);
    return { pivot, sideSign };
  }

  rebuildBus() {
    const route = getCurrentRoute();
    const key = `${state.busType}_${route.num}`;
    this.builtBusKey = key;

    while (this.busRoot.children.length) {
      this.busRoot.remove(this.busRoot.children[0]);
    }
    this.wheels = [];
    this.doorLeaves = [];
    this.blinkerMeshes = [];
    this.brakeLightMeshes = [];
    this.wipers = [];
    this.steeringWheel = null;

    const info = BUS_TYPES[state.busType] || BUS_TYPES.ebus;
    const isGelenk = info.isGelenk;
    const isEbus = info.isElectric;

    // Exterior shell (hidden when in 1st-person driver cockpit so nothing blocks the glass!)
    const exterior = new THREE.Group();
    this.exteriorGroup = exterior;

    const swBlueMat = new THREE.MeshStandardMaterial({
      color: 0x005ca9,
      roughness: 0.28,
      metalness: 0.18
    });
    const swRoofWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.35,
      metalness: 0.1
    });
    const sideTex = createBusSideBrandingTexture(isEbus, route.num);
    const sideBrandMat = new THREE.MeshStandardMaterial({
      map: sideTex,
      roughness: 0.28,
      metalness: 0.15
    });
    const darkMaskMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.35,
      metalness: 0.3
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      roughness: 0.08,
      metalness: 0.65,
      transparent: true,
      opacity: 0.82
    });
    const bumperMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, metalness: 0.75, roughness: 0.25 });

    const ledTex = createLedMatrixTexture(route.num, route.shortDest);
    this.ledFrontMat = new THREE.MeshBasicMaterial({ map: ledTex });
    this.ledSideMat = new THREE.MeshBasicMaterial({ map: ledTex });
    this.lastLedKey = `${route.num}_${route.shortDest}`;

    const frontZGlobal = isGelenk ? -5.5 : -4.6;

    const addSection = (len, zCenter, hasFront, hasRear, hasRoofPack) => {
      const sec = new THREE.Group();

      const lowerMats = [
        sideBrandMat,
        sideBrandMat,
        swRoofWhiteMat,
        bumperMat,
        swBlueMat,
        swBlueMat
      ];
      const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.56, 1.22, len), lowerMats);
      lowerBody.position.set(0, 1.06, zCenter);
      lowerBody.castShadow = true;
      lowerBody.receiveShadow = true;
      sec.add(lowerBody);

      const upperFrame = new THREE.Mesh(createRoundedBoxGeometry(2.54, 1.24, len - 0.06, 0.14, 3), darkMaskMat);
      upperFrame.position.set(0, 2.26, zCenter);
      upperFrame.castShadow = true;
      sec.add(upperFrame);

      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(2.58, 1.04, len - 0.9), glassMat);
      sideGlass.position.set(0, 2.26, zCenter);
      sec.add(sideGlass);

      // Smoothly beveled eCitaro roof cap
      const roofCap = new THREE.Mesh(createRoundedBoxGeometry(2.5, 0.32, len - 0.12, 0.14, 3), swRoofWhiteMat);
      roofCap.position.set(0, 2.94, zCenter);
      roofCap.castShadow = true;
      sec.add(roofCap);

      // Rounded vertical front & rear corner pillars
      const cornerXs = [-1.22, 1.22];
      if (hasFront) {
        cornerXs.forEach((cx) => {
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.42, 12), swBlueMat);
          pillar.position.set(cx, 1.72, zCenter - len / 2 + 0.04);
          sec.add(pillar);
        });
      }
      if (hasRear) {
        cornerXs.forEach((cx) => {
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.42, 12), swBlueMat);
          pillar.position.set(cx, 1.72, zCenter + len / 2 - 0.04);
          sec.add(pillar);
        });
      }

      if (hasFront) {
        const frontZ = zCenter - len / 2;

        const sideLed = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.22), this.ledSideMat);
        sideLed.rotation.y = Math.PI / 2;
        sideLed.position.set(1.305, 2.68, frontZ + 2.65);
        sec.add(sideLed);

        const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(2.36, 1.38, 0.12), glassMat);
        frontGlass.position.set(0, 2.15, frontZ - 0.04);
        frontGlass.rotation.x = 0.08;
        sec.add(frontGlass);

        const ledPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.34), this.ledFrontMat);
        ledPanel.rotation.y = Math.PI;
        ledPanel.position.set(0, 2.74, frontZ - 0.1);
        sec.add(ledPanel);

        // Rounded aerodynamic eCitaro roof brow & chrome accent bar
        const frontBrow = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.44, 12), swRoofWhiteMat);
        frontBrow.rotation.z = Math.PI / 2;
        frontBrow.position.set(0, 2.94, frontZ + 0.02);
        sec.add(frontBrow);

        const chromeBar = new THREE.Mesh(
          new THREE.BoxGeometry(1.75, 0.055, 0.08),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.18 })
        );
        chromeBar.position.set(0, 1.18, frontZ - 0.07);
        sec.add(chromeBar);
        const emblem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.12, 0.06, 16),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.85, roughness: 0.15 })
        );
        emblem.rotation.x = Math.PI / 2;
        emblem.position.set(0, 1.18, frontZ - 0.09);
        sec.add(emblem);

        // Rounded lower bumper + license plate
        const bumper = new THREE.Mesh(createRoundedBoxGeometry(2.56, 0.36, 0.28, 0.1, 3), swBlueMat);
        bumper.position.set(0, 0.62, frontZ - 0.08);
        sec.add(bumper);

        const plate = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 0.16, 0.04),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        plate.position.set(0, 0.62, frontZ - 0.21);
        sec.add(plate);

        const drlMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        [-0.92, 0.92].forEach((lx) => {
          const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.1), drlMat);
          hl.position.set(lx, 0.88, frontZ - 0.08);
          sec.add(hl);

          // Front corner blinkers (clearly visible from front & side)
          const blMat = new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xff9800,
            emissiveIntensity: 0.05
          });
          const bl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.18), blMat);
          bl.position.set(lx * 1.28, 0.92, frontZ - 0.04);
          sec.add(bl);
          this.blinkerMeshes.push(blMat);
        });

        // Side repeater blinkers (clearly visible in 3D side view!)
        [-1.3, 1.3].forEach((sx) => {
          const sideBlMat = new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xff9800,
            emissiveIntensity: 0.05
          });
          const sbl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.34), sideBlMat);
          sbl.position.set(sx, 0.94, frontZ + 2.2);
          sec.add(sbl);
          this.blinkerMeshes.push(sideBlMat);
        });

        [-1, 1].forEach((dir) => {
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.07, 0.07), darkMaskMat);
          arm.position.set(dir * 1.44, 2.48, frontZ + 0.18);
          sec.add(arm);
          const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.16), darkMaskMat);
          mirror.position.set(dir * 1.64, 2.34, frontZ + 0.14);
          sec.add(mirror);
        });

        const doorZ = frontZ + 1.45;
        const leftLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 0.64), glassMat);
        leftLeaf.position.set(1.29, 1.56, doorZ - 0.33);
        const rightLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 0.64), glassMat);
        rightLeaf.position.set(1.29, 1.56, doorZ + 0.33);
        sec.add(leftLeaf, rightLeaf);
        this.doorLeaves.push({ left: leftLeaf, right: rightLeaf, baseZ: doorZ });
      }

      if (hasRear) {
        const rearZ = zCenter + len / 2;
        [-0.95, 0.95].forEach((lx) => {
          const tailMat = new THREE.MeshStandardMaterial({
            color: 0xdc2626,
            emissive: 0xef4444,
            emissiveIntensity: 0.45
          });
          const tail = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.08), tailMat);
          tail.position.set(lx, 0.95, rearZ + 0.02);
          sec.add(tail);
          this.brakeLightMeshes.push(tailMat);

          // Rear corner blinkers (clearly visible in chase / behind-bus view!)
          const rearBlMat = new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xff9800,
            emissiveIntensity: 0.05
          });
          const rbl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.14), rearBlMat);
          rbl.position.set(lx * 1.22, 1.18, rearZ + 0.03);
          sec.add(rbl);
          this.blinkerMeshes.push(rearBlMat);
        });

        // Rear line number LED display on back of bus
        const rearLed = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.26), this.ledFrontMat);
        rearLed.position.set(0, 2.72, rearZ + 0.02);
        sec.add(rearLed);
      }

      if (hasRoofPack) {
        const fairing = new THREE.Mesh(createRoundedBoxGeometry(2.08, 0.36, len - 1.95, 0.12, 3), swRoofWhiteMat);
        fairing.position.set(0, 3.22, zCenter + 0.3);
        fairing.castShadow = true;
        sec.add(fairing);

        const accentBar = new THREE.Mesh(
          createRoundedBoxGeometry(2.1, 0.1, len - 2.0, 0.04, 2),
          new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.4 })
        );
        accentBar.position.set(0, 3.12, zCenter + 0.3);
        sec.add(accentBar);

        const pantoBase = new THREE.Mesh(createRoundedBoxGeometry(0.92, 0.12, 0.92, 0.04, 2), darkMaskMat);
        pantoBase.position.set(0, 3.44, zCenter - len / 2 + 2.2);
        sec.add(pantoBase);
        const pantoArm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.12), rimMat);
        pantoArm.position.set(0, 3.62, zCenter - len / 2 + 2.2);
        sec.add(pantoArm);
      } else {
        const acPod = new THREE.Mesh(createRoundedBoxGeometry(1.74, 0.3, 2.45, 0.12, 3), swRoofWhiteMat);
        acPod.position.set(0, 3.18, zCenter);
        sec.add(acPod);
      }

      exterior.add(sec);
    };

    const addAxle = (zPos) => {
      [-1.26, 1.26].forEach((wx) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.34, 20), tireMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.52, zPos);
        w.castShadow = true;

        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.36, 14), rimMat);
        w.add(rim);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.39, 10), swBlueMat);
        w.add(hub);

        exterior.add(w);
        this.wheels.push(w);
      });
    };

    if (isGelenk) {
      addSection(7.6, -1.7, true, false, false);
      for (let ri = 0; ri < 5; ri++) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.32, 0.22), darkMaskMat);
        rib.position.set(0, 1.72, 2.25 + ri * 0.26);
        exterior.add(rib);
      }
      addSection(5.6, 6.25, false, true, false);
      addAxle(-3.8);
      addAxle(0.95);
      addAxle(7.2);
    } else {
      addSection(9.2, 0, true, true, isEbus);
      addAxle(-2.85);
      addAxle(2.8);
    }

    this.busRoot.add(exterior);

    // Detailed 3D Wipers attached directly to busRoot so they appear in BOTH exterior & cockpit view!
    const wLeft = this._createDetailedWiper(-0.52, 1.56, frontZGlobal - 0.14, -1);
    const wRight = this._createDetailedWiper(0.52, 1.56, frontZGlobal - 0.14, 1);
    this.busRoot.add(wLeft.pivot, wRight.pivot);
    this.wipers.push(wLeft, wRight);

    // Crystal-clear Driver Cockpit Frame (ONLY visible in 1st-person driver view – zero dark obstruction!)
    const cp = new THREE.Group();
    const dashMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 });
    const clearGlassMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.08,
      roughness: 0.05,
      metalness: 0.1
    });

    // Dashboard below windshield
    const dash = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.55, 0.65), dashMat);
    dash.position.set(0, 1.24, frontZGlobal + 0.34);
    cp.add(dash);

    // Instrument cluster screen + green cockpit blinker indicator LEDs
    const cluster = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.18, 0.06),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9 })
    );
    cluster.position.set(-0.62, 1.55, frontZGlobal + 0.24);
    cluster.rotation.x = -0.35;
    cp.add(cluster);

    [-0.18, 0.18].forEach((bx) => {
      const dashBlMat = new THREE.MeshStandardMaterial({
        color: 0x166534,
        emissive: 0x22c55e,
        emissiveIntensity: 0.05
      });
      const dashBl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.05), dashBlMat);
      dashBl.position.set(-0.62 + bx, 1.62, frontZGlobal + 0.25);
      cp.add(dashBl);
      this.blinkerMeshes.push(dashBlMat);
    });

    // Slim A-pillars on far left & right + top sun visor strip
    [-1.24, 1.24].forEach((ax) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.55, 0.12), trimMat);
      pillar.position.set(ax, 2.25, frontZGlobal + 0.04);
      cp.add(pillar);
    });
    const topVisor = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.2, 0.25), trimMat);
    topVisor.position.set(0, 2.95, frontZGlobal + 0.1);
    cp.add(topVisor);

    // Ultra-clear subtle windshield glass
    const cpGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.4), clearGlassMat);
    cpGlass.position.set(0, 2.2, frontZGlobal - 0.02);
    cp.add(cpGlass);

    // Right-side Bus Stop / Door Mirror mounted at right A-pillar (shows green when aligned with bus stop!)
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.05), trimMat);
    mirrorArm.position.set(1.36, 2.38, frontZGlobal - 0.12);
    cp.add(mirrorArm);
    const mirrorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.08), darkMaskMat);
    mirrorHousing.position.set(1.48, 2.25, frontZGlobal - 0.14);
    mirrorHousing.rotation.y = -0.35;
    cp.add(mirrorHousing);

    this.mirrorStatusMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
    const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.34), this.mirrorStatusMat);
    mirrorGlass.position.set(1.46, 2.25, frontZGlobal - 0.09);
    mirrorGlass.rotation.y = -0.35;
    cp.add(mirrorGlass);

    // 3D Steering wheel in front of driver
    const swGroup = new THREE.Group();
    swGroup.position.set(-0.62, 1.62, frontZGlobal + 0.56);
    swGroup.rotation.x = 0.62;
    const swRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 10, 24), darkMaskMat);
    const swSpoke1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.038, 0.028), trimMat);
    const swSpoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.028), trimMat);
    swSpoke2.position.y = -0.11;
    const swHub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 14), swBlueMat);
    swHub.rotation.x = Math.PI / 2;
    swGroup.add(swRing, swSpoke1, swSpoke2, swHub);
    cp.add(swGroup);

    this.steeringWheel = swGroup;
    this.cockpitGroup = cp;
    cp.visible = false;
    this.busRoot.add(cp);

    // Optional Blender .glb override
    const modelUrl = `./models/bus-${state.busType}.glb`;
    this.gltfLoader.load(
      modelUrl,
      (gltf) => {
        if (this.builtBusKey !== key) return;
        this.busRoot.remove(exterior);
        this.exteriorGroup = gltf.scene;
        this.busRoot.add(gltf.scene);
      },
      undefined,
      () => {}
    );

    // Headlight SpotLights
    this.headlightL = new THREE.SpotLight(0xfef9c3, 0, 60, Math.PI / 5, 0.55);
    this.headlightL.position.set(-0.92, 0.95, frontZGlobal - 0.2);
    this.headlightL.target.position.set(-0.92, 0, frontZGlobal - 25);
    this.busRoot.add(this.headlightL, this.headlightL.target);

    this.headlightR = new THREE.SpotLight(0xfef9c3, 0, 60, Math.PI / 5, 0.55);
    this.headlightR.position.set(0.92, 0.95, frontZGlobal - 0.2);
    this.headlightR.target.position.set(0.92, 0, frontZGlobal - 25);
    this.busRoot.add(this.headlightR, this.headlightR.target);
  }

  _updateStopSignsForRoute() {
    const route = getCurrentRoute();
    this.stopSignMaterials.forEach(({ mat, idx }) => {
      const stopName = route.stops[idx % route.stops.length];
      if (mat.map) mat.map.dispose();
      mat.map = createStopSignTexture(stopName, route.num);
      mat.needsUpdate = true;
    });
  }

  resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w > 0 && h > 0) {
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }
  }

  render() {
    const route = getCurrentRoute();
    const desiredKey = `${state.busType}_${route.num}`;
    if (this.builtBusKey !== desiredKey) {
      this.rebuildBus();
      this._updateStopSignsForRoute();
    }

    const nextStop = getNextStopName();
    const ledKey = `${route.num}_${nextStop}`;
    if (this.lastLedKey !== ledKey && this.ledFrontMat && this.ledSideMat) {
      this.lastLedKey = ledKey;
      const tex = createLedMatrixTexture(route.num, nextStop);
      if (this.ledFrontMat.map) this.ledFrontMat.map.dispose();
      this.ledFrontMat.map = tex;
      this.ledSideMat.map = tex;
      this.ledFrontMat.needsUpdate = true;
      this.ledSideMat.needsUpdate = true;
    }

    const skyCol = state.night ? 0x0b132b : state.rain ? 0x5c6b7c : 0x7cc8f8;
    this.scene.background.setHex(skyCol);
    this.scene.fog.color.setHex(skyCol);
    this.hemi.intensity = state.night ? 0.24 : state.rain ? 0.58 : 0.92;
    this.sun.intensity = state.night ? 0.14 : state.rain ? 0.35 : 1.35;
    if (this.sunMesh) this.sunMesh.visible = !state.night && !state.rain;

    const lampGlow = state.night ? 1.8 : 0.05;
    this.streetLampBulbs.forEach((m) => {
      m.emissiveIntensity = lampGlow;
    });

    const lightsOn = state.light || state.night;
    if (this.headlightL && this.headlightR) {
      this.headlightL.intensity = lightsOn ? 3.2 : 0;
      this.headlightR.intensity = lightsOn ? 3.2 : 0;
    }

    const braking = state.brake || state.doorsOpen;
    this.brakeLightMeshes.forEach((m) => {
      m.emissiveIntensity = braking ? 2.2 : 0.45;
    });

    // Blinkers (bright orange front/side/rear + green dash indicators in cockpit!)
    const blinkOn = state.blinker && Math.floor(state.tick / 16) % 2 === 0;
    this.blinkerMeshes.forEach((mat) => {
      mat.emissiveIntensity = blinkOn ? 3.2 : 0.05;
    });

    // Opposed sweeping bus wipers (resting neatly flat at bottom when dry, sweeping smoothly across glass when raining!)
    this.wipers.forEach(({ pivot, sideSign }) => {
      if (state.rain) {
        const sweep = (Math.sin(state.wiperAngle) * 0.5 + 0.5); // 0..1
        // Sweep from resting outer edge (-1.25 / +1.25 rad) up toward center (0.08 rad)
        pivot.rotation.z = sideSign * (-1.22 + sweep * 1.25);
      } else {
        // Neatly parked near bottom edge of windshield
        pivot.rotation.z = sideSign * -1.32;
      }
    });

    if (this.steeringWheel) {
      this.steeringWheel.rotation.z = -state.steerInput * 0.85 + Math.sin(state.distanceM * 0.12) * 0.04;
    }

    const isRealTrack = state.trackMode === 'real';
    this.straightRoot.visible = !isRealTrack;
    this.realWorldRoot.visible = isRealTrack;
    if (isRealTrack && this.builtRealTrackId !== route.id) {
      this._rebuildRealWorld(route);
    }

    // Apply steering lane position & yaw, OR smooth 3D turnaround U-turn loop!
    const ta = state.turnaround;
    let realPose = null;
    if (isRealTrack) {
      const track = getRealTrack(route.id);
      realPose = sampleRealTrack(track, state.distanceM, ta.reversed);
      if (this.steeringWheel) {
        this.steeringWheel.rotation.z = -state.steerInput * 0.85 - realPose.curve * 4.5;
      }
      if (ta.active && ta.phase === 'turn') {
        const p = Math.min(1, ta.timer / 3.4);
        this.busRoot.position.set(realPose.x, 0, realPose.z);
        this.busRoot.rotation.y = realPose.yaw + p * Math.PI * 2;
      } else {
        const lat = state.busLaneX;
        this.busRoot.position.set(
          realPose.x + realPose.rx * lat,
          0,
          realPose.z + realPose.rz * lat
        );
        this.busRoot.rotation.y = realPose.yaw + state.busYaw;
      }
    } else if (ta.active && ta.phase === 'turn') {
      const p = Math.min(1, ta.timer / 3.4);
      const angle = p * Math.PI * 2;
      const radius = 3.2;
      this.busRoot.position.x = 2.3 - Math.sin(p * Math.PI) * radius;
      this.busRoot.position.z = -Math.sin(p * Math.PI * 2) * 1.8;
      this.busRoot.rotation.y = angle;
    } else {
      this.busRoot.position.x = state.busLaneX;
      this.busRoot.position.z = 0;
      this.busRoot.rotation.y = state.busYaw;
    }

    // Animate End-of-line Driver Break Area (WC or Cocoa break!)
    if (this.breakArea && this.driverActor) {
      const showBreak = ta.active && ta.phase !== 'turn';
      this.breakArea.visible = showBreak;
      if (showBreak) {
        const isGelenk = state.busType === 'gelenk';
        const doorZ = (isGelenk ? -5.5 : -4.6) + 1.45;
        const drv = this.driverActor;
        const targetZ = ta.breakKind === 'pee' ? -2.6 : -0.3;
        const targetX = ta.breakKind === 'pee' ? 7.4 : 7.0;

        if (ta.phase === 'out') {
          const p = Math.min(1, ta.timer / 2.2);
          const stride = Math.sin(p * 18);
          drv.group.visible = true;
          drv.group.position.set(this.busRoot.position.x + 1.2 + (targetX - (this.busRoot.position.x + 1.2)) * p, 0.14, doorZ + (targetZ - doorZ) * p);
          drv.group.rotation.y = Math.PI / 2;
          drv.legL.hip.rotation.x = stride * 0.55;
          drv.legR.hip.rotation.x = -stride * 0.55;
          drv.legL.knee.rotation.x = Math.max(0, -stride * 0.7);
          drv.legR.knee.rotation.x = Math.max(0, stride * 0.7);
          this.driverCup.visible = false;
          if (this.wcDoorPivot) this.wcDoorPivot.rotation.y = ta.breakKind === 'pee' && p > 0.75 ? -1.3 : 0;
        } else if (ta.phase === 'break') {
          if (ta.breakKind === 'pee') {
            // Inside WC cabin with closed door!
            drv.group.visible = false;
            if (this.wcDoorPivot) this.wcDoorPivot.rotation.y = 0;
          } else {
            // Drinking cocoa/coffee happily at table!
            drv.group.visible = true;
            drv.group.position.set(targetX, 0.14, targetZ);
            drv.group.rotation.y = -Math.PI / 2;
            drv.legL.hip.rotation.x = 0;
            drv.legR.hip.rotation.x = 0;
            this.driverCup.visible = true;
            drv.armR.shoulder.rotation.x = -1.2 - Math.sin(state.tick * 0.12) * 0.25;
            drv.armR.elbow.rotation.x = -0.9;
          }
        } else if (ta.phase === 'return') {
          const p = Math.min(1, ta.timer / 2.2);
          const stride = Math.sin(p * 18);
          drv.group.visible = true;
          this.driverCup.visible = false;
          drv.armR.shoulder.rotation.x = stride * 0.4;
          drv.armR.elbow.rotation.x = -0.3;
          drv.group.position.set(targetX + (this.busRoot.position.x + 1.2 - targetX) * p, 0.14, targetZ + (doorZ - targetZ) * p);
          drv.group.rotation.y = -Math.PI / 2;
          drv.legL.hip.rotation.x = stride * 0.55;
          drv.legR.hip.rotation.x = -stride * 0.55;
          drv.legL.knee.rotation.x = Math.max(0, -stride * 0.7);
          drv.legR.knee.rotation.x = Math.max(0, stride * 0.7);
          if (this.wcDoorPivot) this.wcDoorPivot.rotation.y = ta.breakKind === 'pee' && p < 0.25 ? -1.3 : 0;
        }
      }
    }

    const totalZ = state.distanceM * UNITS_PER_METER;
    if (!isRealTrack) {
      // Scroll straight-mode ground textures at exact world speed so road, bike lane, sidewalk & grass stay anchored!
      this.roadTex.offset.y = totalZ * (24 / 500);
      this.bikeTex.offset.y = totalZ * (18 / 500);
      this.sidewalkTex.offset.y = totalZ * (32 / 500);
      this.grassTex.offset.y = totalZ * (36 / 500);
    } else {
      this.grassTex.offset.y = 0;
      this.sidewalkTex.offset.y = 0;
    }

    const modZ = ((totalZ % this.chunkLen) + this.chunkLen) % this.chunkLen;
    const baseSeg = Math.floor(state.distanceM / STOP_DISTANCE_M);
    this.chunks.forEach((c, idx) => {
      c.position.z = modZ - idx * this.chunkLen;
      // Show only remaining waiting passengers at each straight-track stop!
      const stopSeg = baseSeg + idx;
      const stopKey = `straight_${route.id}_${stopSeg}_${ta.reversed}`;
      const rem = getWaitingCountForKey(stopKey);
      const paxList = this.chunkWaitingGroups[idx];
      if (paxList) {
        paxList.forEach((grp, pi) => {
          grp.visible = pi < rem;
        });
      }
    });

    // Show only remaining waiting passengers at each real-track 3D stop!
    if (isRealTrack) {
      this.realStopWaitingGroups.forEach((paxList, stIdx) => {
        const key = `real_${route.id}_${stIdx}_${ta.lastCompletedLap}`;
        const rem = getWaitingCountForKey(key);
        paxList.forEach((grp, pi) => {
          grp.visible = pi < rem;
        });
      });
    }

    this.cyclists.forEach((c) => {
      c.mesh.position.z += state.speedMs * 0.015 + c.speed;
      c.phase += 0.22;
      c.w1.rotation.x -= 0.25;
      c.w2.rotation.x -= 0.25;
      c.legL.rotation.x = Math.sin(c.phase) * 0.65;
      c.legR.rotation.x = -Math.sin(c.phase) * 0.65;
      if (c.mesh.position.z > 28) c.mesh.position.z = -95;
      if (c.mesh.position.z < -105) c.mesh.position.z = 22;
    });

    // Waiting passengers wave gently at approaching bus
    this.waitingPeople.forEach((wp) => {
      wp.armR.shoulder.rotation.z = Math.sin(state.tick * 0.09 + wp.waveOffset) * 0.4 - 0.35;
      wp.armR.elbow.rotation.x = -0.5;
    });

    // Sync & animate 3D Boarding / Alighting passengers right at the bus door!
    const isGelenkNow = state.busType === 'gelenk';
    const doorWorldZ = (isGelenkNow ? -5.5 : -4.6) + 1.45;
    const activeIds = new Set(state.doorActors.map((a) => a.id));

    for (const [id, rec] of this.doorActorMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.busRoot.remove(rec.group);
        this.doorActorMeshes.delete(id);
      }
    }

    state.doorActors.forEach((actor) => {
      let rec = this.doorActorMeshes.get(actor.id);
      if (!rec) {
        const colInt = parseInt(actor.color.replace('#', ''), 16);
        const hairInt = parseInt(actor.hair.replace('#', ''), 16);
        rec = this._createPerson3D(colInt, hairInt);
        this.busRoot.add(rec.group);
        this.doorActorMeshes.set(actor.id, rec);
      }
      const p = actor.progress;
      const stride = Math.sin(p * 20);
      const lift = Math.abs(Math.cos(p * 20));

      // Natural articulated walking (hips, bent knees, swinging arms & slight torso twist)
      rec.legL.hip.rotation.x = stride * 0.55;
      rec.legR.hip.rotation.x = -stride * 0.55;
      rec.legL.knee.rotation.x = Math.max(0, -stride * 0.7);
      rec.legR.knee.rotation.x = Math.max(0, stride * 0.7);
      rec.armL.shoulder.rotation.x = -stride * 0.45;
      rec.armR.shoulder.rotation.x = stride * 0.45;
      rec.armL.elbow.rotation.x = -0.35;
      rec.armR.elbow.rotation.x = -0.35;
      rec.torsoGroup.rotation.y = stride * 0.08;

      if (actor.kind === 'board') {
        const px = 4.6 + (0.85 - 4.6) * p;
        const stepUp = p > 0.78 ? ((p - 0.78) / 0.22) * 0.26 : 0;
        rec.group.position.set(px, 0.14 + lift * 0.06 + stepUp, doorWorldZ + actor.offset);
        rec.group.rotation.y = -Math.PI / 2;
      } else {
        const px = 0.95 + (4.8 - 0.95) * p;
        const stepDown = p < 0.22 ? (1 - p / 0.22) * 0.26 : 0;
        rec.group.position.set(px, 0.14 + lift * 0.06 + stepDown, doorWorldZ + actor.offset);
        rec.group.rotation.y = Math.PI / 2;
      }
    });

    // Sync & animate 3D Oncoming Traffic (Cars, Trucks, Buses, Garbage Truck, Fire/Ambulance/Police!)
    const activeTrafficIds = new Set(trafficVehicles.map((v) => v.id));
    for (const [id, rec] of this.trafficMeshes.entries()) {
      if (!activeTrafficIds.has(id)) {
        this.scene.remove(rec.group);
        this.trafficMeshes.delete(id);
      }
    }

    const blinkA = Math.floor(state.tick / 6) % 2 === 0;
    const blinkB = !blinkA;

    trafficVehicles.forEach((v) => {
      let rec = this.trafficMeshes.get(v.id);
      if (!rec) {
        rec = createTrafficVehicle3D(v);
        this.scene.add(rec.group);
        this.trafficMeshes.set(v.id, rec);
      }

      if (isRealTrack) {
        const track = getRealTrack(route.id);
        const vp = sampleRealTrack(track, state.distanceM + v.relDistM, ta.reversed);
        rec.group.position.set(vp.x - vp.rx * 2.6, 0, vp.z - vp.rz * 2.6);
        rec.group.rotation.y = vp.yaw + Math.PI;
      } else {
        rec.group.position.set(-2.6, 0, -v.relDistM * UNITS_PER_METER);
        rec.group.rotation.y = Math.PI;
      }

      rec.wheels.forEach((w) => {
        w.rotation.x -= 0.35;
      });
      rec.beaconsA.forEach((m) => {
        m.emissiveIntensity = blinkA ? 4.2 : 0.15;
      });
      rec.beaconsB.forEach((m) => {
        m.emissiveIntensity = blinkB ? 4.2 : 0.15;
      });
    });

    // Update right mirror stop-alignment indicator (Green = perfectly aligned at bus stop!)
    if (this.mirrorStatusMat) {
      this.mirrorStatusMat.color.setHex(isNearStop() ? 0x22c55e : 0xbae6fd);
    }

    this.clouds.forEach((cl) => {
      cl.position.x += 0.012;
      if (cl.position.x > 65) cl.position.x = -65;
    });

    this.wheels.forEach((w) => {
      w.rotation.x = -totalZ * 1.45;
    });

    this.doorLeaves.forEach(({ left, right, baseZ }) => {
      const open = state.doorAnim * 0.56;
      left.position.z = baseZ - 0.33 - open;
      right.position.z = baseZ + 0.33 + open;
      left.position.x = 1.29 + state.doorAnim * 0.07;
      right.position.x = 1.29 + state.doorAnim * 0.07;
    });

    this.rainPoints.visible = state.rain;
    if (state.rain) {
      this.rainPoints.position.set(this.busRoot.position.x, 0, this.busRoot.position.z);
      const arr = this.rainPoints.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= 0.42;
        if (arr[i + 1] < 0) arr[i + 1] = 17;
      }
      this.rainPoints.geometry.attributes.position.needsUpdate = true;
    }

    // Cameras + clean visibility toggle between exterior shell & bright 1st-person cockpit!
    const wobble = state.speedMs > 0.4 ? Math.sin(state.tick * 0.25) * 0.028 : 0;
    const isGelenk = state.busType === 'gelenk';
    const isCockpit = state.cam3d === 'cockpit';

    if (this.exteriorGroup) this.exteriorGroup.visible = !isCockpit;
    if (this.cockpitGroup) this.cockpitGroup.visible = isCockpit;

    if (isRealTrack && realPose) {
      const bx = this.busRoot.position.x;
      const bz = this.busRoot.position.z;
      const tx = realPose.tx;
      const tz = realPose.tz;
      const rx = realPose.rx;
      const rz = realPose.rz;

      if (state.cam3d === 'chase') {
        const backDist = isGelenk ? 18.5 : 15.2;
        const desired = new THREE.Vector3(bx - tx * backDist + rx * 1.2, 7.0 + wobble, bz - tz * backDist + rz * 1.2);
        this.camera.position.lerp(desired, 0.12);
        this.camera.lookAt(bx + tx * 20, 1.4, bz + tz * 20);
      } else if (state.cam3d === 'side') {
        const desired = new THREE.Vector3(bx + rx * 16.5 - tx * 3.0, 5.6, bz + rz * 16.5 - tz * 3.0);
        this.camera.position.lerp(desired, 0.12);
        this.camera.lookAt(bx + tx * 3.0, 1.5, bz + tz * 3.0);
      } else {
        const frontOff = isGelenk ? 4.6 : 3.7;
        this.lookRightLerp += ((state.lookRight ? 1 : 0) - this.lookRightLerp) * 0.14;
        const camX = bx + tx * frontOff - rx * 0.62;
        const camZ = bz + tz * frontOff - rz * 0.62;
        this.camera.position.set(camX, 2.36 + wobble, camZ);
        const lookDist = 36 * (1 - this.lookRightLerp) + 2 * this.lookRightLerp;
        const rightDist = 14.5 * this.lookRightLerp;
        this.camera.lookAt(camX + tx * lookDist + rx * rightDist, 1.82, camZ + tz * lookDist + rz * rightDist);
      }
    } else if (state.cam3d === 'chase') {
      const bx = this.busRoot.position.x;
      this.camera.position.lerp(new THREE.Vector3(bx + 1.3, 6.8 + wobble, isGelenk ? 18.8 : 15.2), 0.14);
      this.camera.lookAt(bx, 1.4, -22);
    } else if (state.cam3d === 'side') {
      this.camera.position.lerp(new THREE.Vector3(17.6, 5.4, 3.0), 0.14);
      this.camera.lookAt(3.2, 1.5, -3.5);
    } else {
      const frontZ = isGelenk ? -5.5 : -4.6;
      const bx = this.busRoot.position.x;
      this.lookRightLerp += ((state.lookRight ? 1 : 0) - this.lookRightLerp) * 0.14;
      this.camera.position.set(bx - 0.62, 2.36 + wobble, frontZ + 0.92);
      const lookX = bx - 0.45 + this.lookRightLerp * 14.5;
      const lookZ = frontZ - 40 + this.lookRightLerp * 41.5;
      this.camera.lookAt(lookX, 1.82, lookZ);
    }

    // Auto-hide houses, landmarks & trees blocking the 3D Side Camera's view of the bus & stop!
    const occluders = isRealTrack ? this.realOccluders : this.straightOccluders;
    if (state.cam3d === 'side') {
      this.scene.updateMatrixWorld();
      const camX = this.camera.position.x;
      const camZ = this.camera.position.z;
      const busX = this.busRoot.position.x;
      const busZ = this.busRoot.position.z;
      const abX = busX - camX;
      const abZ = busZ - camZ;
      const abLenSq = abX * abX + abZ * abZ || 1;

      for (let i = 0; i < occluders.length; i++) {
        const obj = occluders[i];
        this._occPos.setFromMatrixPosition(obj.matrixWorld);
        const apX = this._occPos.x - camX;
        const apZ = this._occPos.z - camZ;
        const t = Math.max(0, Math.min(1, (apX * abX + apZ * abZ) / abLenSq));
        const cx = camX + abX * t;
        const cz = camZ + abZ * t;
        const distSq = (this._occPos.x - cx) * (this._occPos.x - cx) + (this._occPos.z - cz) * (this._occPos.z - cz);
        // Hide if object sits near the camera-to-bus sightline (radius ~14m)
        obj.visible = !(t < 0.88 && distSq < 196);
      }
    } else {
      for (let i = 0; i < occluders.length; i++) {
        occluders[i].visible = true;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}
