/**
 * Shared oncoming traffic & emergency vehicle manager for BOTH 2D and 3D!
 * Vehicles travel in the opposite lane (relative distance `relDistM` ahead of bus -> behind bus):
 *  - Normal traffic: cars (various colors), trucks, other Stadtwerke Münster buses, AWM garbage trucks (orange beacon)
 *  - Emergency vehicles (~once per minute): Fire engine, Ambulance (RTW), NRW Police car with blue lights & Martinshorn siren!
 */

const CAR_COLORS = ['#ef4444', '#2563eb', '#94a3b8', '#16a34a', '#facc15', '#f8fafc', '#7c3aed'];
const EMERGENCY_CYCLE = ['fire', 'ambulance', 'police'];
const NORMAL_POOL = ['car', 'car', 'car', 'truck', 'bus', 'garbage', 'car', 'truck'];

let nextTrafficId = 1;
let normalSpawnTimer = 2.8;
let emergencyTimer = 22; // First emergency vehicle appears after ~22s, then every ~60s!
let emergencyIndex = 0;

export const trafficVehicles = [];

export function resetTraffic() {
  trafficVehicles.length = 0;
  normalSpawnTimer = 2.5;
  emergencyTimer = 22;
}

function spawnVehicle(type) {
  const isEmergency = type === 'fire' || type === 'ambulance' || type === 'police';
  const color =
    type === 'car'
      ? CAR_COLORS[nextTrafficId % CAR_COLORS.length]
      : type === 'truck'
        ? (nextTrafficId % 2 === 0 ? '#0284c7' : '#e2e8f0')
        : '#ffffff';

  trafficVehicles.push({
    id: nextTrafficId++,
    type, // 'car' | 'truck' | 'bus' | 'garbage' | 'fire' | 'ambulance' | 'police'
    color,
    isEmergency,
    relDistM: 125, // Starts 125m ahead of the player's bus, driving toward the bus!
    speedMs: isEmergency ? 17.5 : type === 'truck' || type === 'garbage' ? 9.5 : 12.0,
    sirenPlayed: false,
    announced: false,
    lineNum: ['9', '15', '16', '17', '33', '8'][nextTrafficId % 6]
  });
}

export function updateTraffic(dt, playerSpeedMs, active, onEmergencyApproach) {
  if (!active) return;

  normalSpawnTimer -= dt;
  emergencyTimer -= dt;

  // Spawn emergency vehicle roughly once per minute!
  if (emergencyTimer <= 0) {
    const kind = EMERGENCY_CYCLE[emergencyIndex % EMERGENCY_CYCLE.length];
    emergencyIndex++;
    spawnVehicle(kind);
    emergencyTimer = 58 + Math.random() * 8; // ~once per minute (58-66s)
  } else if (normalSpawnTimer <= 0 && trafficVehicles.length < 4) {
    const kind = NORMAL_POOL[nextTrafficId % NORMAL_POOL.length];
    spawnVehicle(kind);
    normalSpawnTimer = 5.5 + Math.random() * 5.0;
  }

  for (let i = trafficVehicles.length - 1; i >= 0; i--) {
    const v = trafficVehicles[i];
    // Oncoming vehicle closes distance at (playerSpeed + vehicleSpeed)
    v.relDistM -= (playerSpeedMs + v.speedMs) * dt;

    // Trigger siren & fun voice notice as emergency vehicle comes into clear view!
    if (v.isEmergency && !v.sirenPlayed && v.relDistM < 88 && v.relDistM > 15) {
      v.sirenPlayed = true;
      if (onEmergencyApproach) onEmergencyApproach(v);
    }

    // Remove once well behind the bus
    if (v.relDistM < -55) {
      trafficVehicles.splice(i, 1);
    }
  }
}
