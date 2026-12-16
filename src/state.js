import { ROUTES } from './routes.js';
import { getRealTrack, getRealTrackStopStatus } from './realTrack.js';

export const STOP_DISTANCE_M = 120; // Virtual meters between stops (straight mode)

export const state = {
  mode: 'depot', // 'depot' | '2d' | '3d'
  trackMode: 'straight', // 'straight' | 'real'
  cam3d: 'chase', // 'chase' | 'side' | 'cockpit'
  busType: 'ebus', // 'ebus' | 'gelenk' | 'solo'
  routeIdx: 0,

  // Depot fun states
  washing: false,
  charging: false,
  batteryPct: 92,

  // Shared driving physics (in virtual meters & m/s)
  distanceM: 0,
  speedMs: 0,
  maxSpeedMs: 14, // ~50 km/h city bus speed

  // Inputs
  gas: false,
  brake: false,
  steerInput: 0, // -1 (left) .. 0 .. +1 (right)
  busLaneX: 2.3, // 3D lateral position on road (-3.2 .. +3.6)
  busYaw: 0,

  // Bus systems
  doorsOpen: false,
  doorAnim: 0,
  blinker: false,
  light: false,
  night: false,
  rain: false,
  stopRequested: false,
  passengers: 3,

  // End-of-line turnaround & driver break sequence
  // phase: 'none' | 'out' | 'break' | 'return' | 'turn'
  turnaround: {
    active: false,
    phase: 'none',
    timer: 0,
    breakKind: 'pee', // 'pee' | 'drink'
    reversed: false,
    lastCompletedLap: 0
  },

  // Visual helpers
  honkFlash: 0,
  wiperAngle: 0,
  tick: 0,
  lastStopSegment: -1,
  lastAutoAnnouncedKey: '',

  // 3D driver look-right toggle (check bus stop & door alignment!)
  lookRight: false,

  // Animated boarding / alighting passengers (shared for 2D & 3D!)
  // Each actor: { id, kind: 'board'|'alight', progress: 0..1, color, hair, offset }
  doorActors: [],

  // Tracks how many waiting passengers are still left at each stop (3 -> 0 as they board!)
  stopWaitingMap: {}
};

export const WAIT_PASSENGER_SPECS = [
  { color: '#e11d48', hair: '#451a03' },
  { color: '#2563eb', hair: '#f59e0b' },
  { color: '#f59e0b', hair: '#1e293b' }
];

let nextActorId = 1;
const SHIRT_COLORS = ['#e11d48', '#2563eb', '#f59e0b', '#16a34a', '#9333ea', '#0891b2'];
const HAIR_COLORS = ['#451a03', '#78350f', '#f59e0b', '#1e293b', '#94a3b8'];

export function spawnDoorActor(kind, customAppearance = null) {
  state.doorActors.push({
    id: nextActorId++,
    kind, // 'board' (walk from stop into door) | 'alight' (walk from door onto sidewalk)
    progress: 0,
    color: customAppearance ? customAppearance.color : SHIRT_COLORS[nextActorId % SHIRT_COLORS.length],
    hair: customAppearance ? customAppearance.hair : HAIR_COLORS[(nextActorId * 3) % HAIR_COLORS.length],
    offset: (Math.random() - 0.5) * 0.4
  });
}

export function getActiveStopKey() {
  const route = getCurrentRoute();
  if (state.trackMode === 'real') {
    const track = getRealTrack(route.id);
    const st = getRealTrackStopStatus(track, state.distanceM, state.turnaround.reversed);
    return `real_${route.id}_${st.nearestStopIdx}_${state.turnaround.lastCompletedLap}`;
  }
  const seg = Math.round(state.distanceM / STOP_DISTANCE_M);
  return `straight_${route.id}_${seg}_${state.turnaround.reversed}`;
}

export function getWaitingCountForKey(key) {
  return key in state.stopWaitingMap ? state.stopWaitingMap[key] : WAIT_PASSENGER_SPECS.length;
}

export function takeWaitingPassengerForKey(key) {
  const count = getWaitingCountForKey(key);
  if (count <= 0) return null;
  const nextCount = count - 1;
  state.stopWaitingMap[key] = nextCount;
  return WAIT_PASSENGER_SPECS[nextCount];
}

export function resetStopWaiting() {
  state.stopWaitingMap = {};
}

export function getCurrentRoute() {
  return ROUTES[state.routeIdx] || ROUTES[0];
}

export function getNextStopIndex() {
  const route = getCurrentRoute();
  const seg = Math.floor((state.distanceM + STOP_DISTANCE_M * 0.35) / STOP_DISTANCE_M);
  const idx = ((seg % route.stops.length) + route.stops.length) % route.stops.length;
  return state.turnaround.reversed ? route.stops.length - 1 - idx : idx;
}

export function getNextStopName() {
  const route = getCurrentRoute();
  if (state.trackMode === 'real') {
    const track = getRealTrack(route.id);
    return getRealTrackStopStatus(track, state.distanceM, state.turnaround.reversed).nextStopName;
  }
  return route.stops[getNextStopIndex()];
}

export function isNearStop() {
  if (state.trackMode === 'real') {
    const route = getCurrentRoute();
    const track = getRealTrack(route.id);
    return getRealTrackStopStatus(track, state.distanceM, state.turnaround.reversed).nearStop;
  }
  const mod = ((state.distanceM % STOP_DISTANCE_M) + STOP_DISTANCE_M) % STOP_DISTANCE_M;
  return mod < 16 || mod > STOP_DISTANCE_M - 16;
}
