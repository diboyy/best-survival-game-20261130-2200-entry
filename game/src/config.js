// config.js — every tuning number for Thornwood Hollow in one place.
// Four pressures (health, hunger, thirst, warmth), a weather roll per phase,
// three crafting tiers and six creatures live here so balance can be read
// without touching the game logic.
export const CONFIG = {
  worldWidth: 2800,
  worldHeight: 2000,
  viewWidth: 1280,
  viewHeight: 720,

  // A full day: daylight to gather, dusk as a warning, night when the hunt
  // begins, dawn as the reward. Four nights to win; the Hollow Stag comes
  // on night 3 and again on night 4.
  dayLength: 80,
  duskLength: 12,
  nightLength: 65,
  dawnLength: 10,
  daysToWin: 4,

  playerSpeed: 215,
  playerSprintMultiplier: 1.45,
  playerRadius: 16,
  playerMaxHealth: 100,
  playerMaxHunger: 100,
  playerMaxThirst: 100,
  playerMaxWarmth: 100,
  hungerDrainPerSecond: 0.5,
  hungerDrainNightMultiplier: 1.5,
  hungerDrainSprintMultiplier: 1.8,
  thirstDrainPerSecond: 0.6,
  thirstDrainNightMultiplier: 1.2,
  warmthDrainNightPerSecond: 1.1,
  warmthDrainRainPerSecond: 1.6,
  warmthDrainStormPerSecond: 2.6,
  warmthDrainFogPerSecond: 0.4,
  warmthNearFirePerSecond: 9,
  warmthNearTorchPerSecond: 2.5,
  warmthInShelterPerSecond: 4,
  coldDamagePerSecond: 2.5,
  starveDamagePerSecond: 3,
  dehydrateDamagePerSecond: 3.5,
  sickDamagePerSecond: 1.5,
  healthRegenNearShelter: 1.0,
  healthRegenFedPerSecond: 0.8,

  // Gathering: hits per node; the axe doubles the work rate.
  gatherHitsTree: 3,
  gatherHitsRock: 3,
  gatherHitsBush: 1,
  gatherHitsFiber: 1,
  gatherHitsMushroom: 1,
  gatherHitsHerb: 1,
  gatherRange: 66,
  axeSpeedMultiplier: 2,

  // Fire: light radius, fuel seconds per wood, wolves will not cross the glow.
  // Rain doubles the burn; a storm triples it.
  fireLightRadius: 290,
  fireFuelPerWood: 25,
  fireStartFuel: 70,
  fireMaxFuel: 260,
  torchLightRadius: 195,
  torchBurnSeconds: 110,
  torchRainBurnMultiplier: 2.2,

  // Lean-to: sleeping skips the night but costs hunger and thirst.
  sleepHungerCost: 28,
  sleepThirstCost: 22,
  sleepHeal: 28,

  // Rain collector: holds rainwater; each rain phase adds a fill.
  collectorMax: 6,
  collectorRainFill: 2,

  // Creatures.
  wolfHealth: 3, wolfSpeed: 152, wolfDamage: 9, wolfAttackCooldown: 1.1,
  wolfNightSpawnInterval: 8, wolfMaxNight: 7,
  wispHealth: 1, wispSpeed: 122, wispBoltDamage: 4, wispBoltHungerDrain: 6,
  wispFogSpawnInterval: 10, wispMax: 5,
  boarHealth: 4, boarSpeed: 118, boarChargeSpeed: 300, boarDamage: 12,
  boarDaySpawnInterval: 14, boarMaxDay: 4,
  batHealth: 1, batSpeed: 210, batDamage: 5, batDuskSpawnInterval: 6, batMaxDusk: 6,
  croakerHealth: 2, croakerSpeed: 70, croakerSlimeSlow: 0.45, croakerDamage: 6,
  croakerPondSpawnInterval: 16, croakerMax: 3,
  hareHealth: 1, hareSpeed: 260, hareFleeRadius: 220,
  stagHealth: 22, stagSpeed: 128, stagChargeSpeed: 330, stagDamage: 18,
  stagSummonInterval: 12,

  // Weapons.
  spearDamage: 1, spearReach: 78, spearArc: 1.15, spearCooldown: 0.42,
  lanceDamage: 2, lanceReach: 104, lanceArc: 1.3, lanceCooldown: 0.5,
  spikeDamage: 2, snareCatchRadius: 34,
  palisadeHealth: 6,

  // Weather rolls (per phase, day 1 starts clear).
  weatherClearWeight: 5, weatherRainWeight: 3, weatherFogWeight: 2,
  weatherStormWeightDay2: 2,
};
