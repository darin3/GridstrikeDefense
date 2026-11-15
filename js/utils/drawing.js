import { UNIT_TYPE } from '../constants.js';

// Procedural drawing helpers for each unit type
// All draw functions operate on a Phaser.GameObjects.Graphics at local origin (0,0)
// `w` is the unit size in pixels, `c` is {r,g,b}, `pulseC` is the pulsed {r,g,b}

function colorToHex(c) {
  return Phaser.Display.Color.GetColor(c.r, c.g, c.b);
}

export function drawTower(gfx, w, c, pulseC, elapsed, recoil) {
  const h = w;
  const rOff = (recoil || 0) * w * 0.15;
  const t = elapsed || 0;
  gfx.clear();

  const colorHex = colorToHex(c);
  const pulseHex = colorToHex(pulseC);
  const armorHex = Phaser.Display.Color.GetColor(225, 225, 225);
  const darkArmor = Phaser.Display.Color.GetColor(40, 40, 40);

  // Base platform shadow/glow
  gfx.fillStyle(pulseHex, 0.15); // Toned down to match guards
  gfx.fillCircle(0, 0, w * 0.63); // Radius decreased by 10%

  // Large outer hexagonal armor
  gfx.fillStyle(darkArmor, 1);
  gfx.lineStyle(2, colorHex, 0.5);
  gfx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    const x = Math.cos(angle) * w * 0.55;
    const y = Math.sin(angle) * w * 0.55;
    if (i === 0) gfx.moveTo(x, y);
    else gfx.lineTo(x, y);
  }
  gfx.closePath();
  gfx.fillPath();
  gfx.strokePath();

  // Cutout channels
  gfx.lineStyle(3, colorHex, 0.7);
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    gfx.lineBetween(Math.cos(angle) * w * 0.2, Math.sin(angle) * w * 0.2, Math.cos(angle) * w * 0.55, Math.sin(angle) * w * 0.55);
  }

  // Inner hexagonal reactor housing
  gfx.fillStyle(armorHex, 1);
  gfx.lineStyle(1.5, darkArmor, 1);
  gfx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    const x = Math.cos(angle) * w * 0.35;
    const y = Math.sin(angle) * w * 0.35;
    if (i === 0) gfx.moveTo(x, y);
    else gfx.lineTo(x, y);
  }
  gfx.closePath();
  gfx.fillPath();
  gfx.strokePath();

  // Spinning internal core
  const coreRot = t * 2;
  const coreSize = w * 0.2;
  gfx.fillStyle(pulseHex, 0.8 + Math.sin(t * 10) * 0.2);
  gfx.beginPath();
  for (let i = 0; i < 3; i++) {
    const angle = coreRot + i * Math.PI * 2 / 3;
    const x = Math.cos(angle) * coreSize;
    const y = Math.sin(angle) * coreSize;
    if (i === 0) gfx.moveTo(x, y);
    else gfx.lineTo(x, y);
  }
  gfx.closePath();
  gfx.fillPath();

  // Central eye
  gfx.fillStyle(0xffffff, 0.9);
  gfx.fillCircle(0, 0, w * 0.08);

  // Heavy Cannon - mounted on the front (right side)
  gfx.fillStyle(darkArmor, 1);
  gfx.lineStyle(2, colorHex, 0.8);
  // Base of cannon
  gfx.fillRect(w * 0.2 - rOff, -w * 0.18, w * 0.15, w * 0.36);
  gfx.strokeRect(w * 0.2 - rOff, -w * 0.18, w * 0.15, w * 0.36);

  // Outer Barrel (thicker base, now darker)
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.35 - rOff, -w * 0.13, w * 0.15, w * 0.26);
  gfx.strokeRect(w * 0.35 - rOff, -w * 0.13, w * 0.15, w * 0.26);

  // Inner Barrel (extends out)
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.5 - rOff, -w * 0.09, w * 0.2, w * 0.18);
  gfx.strokeRect(w * 0.5 - rOff, -w * 0.09, w * 0.2, w * 0.18);

  // Barrel tip detail (accent)
  gfx.fillStyle(colorHex, 1);
  gfx.fillRect(w * 0.65 - rOff, -w * 0.11, w * 0.05, w * 0.22);
}

export function drawGuard(gfx, w, c, pulseC, elapsed, recoil) {
  const rOff = (recoil || 0) * w * 0.1;
  const t = elapsed || 0;
  gfx.clear();

  const colorHex = colorToHex(c);
  const pulseHex = colorToHex(pulseC);
  const armorHex = Phaser.Display.Color.GetColor(225, 225, 225);
  const darkArmor = Phaser.Display.Color.GetColor(40, 40, 40);

  // Base shadow/pulse (toned down)
  gfx.fillStyle(pulseHex, 0.15);
  gfx.fillCircle(0, 0, w * 0.6 + Math.sin(t * 2.5) * w * 0.02);

  // Back plate / heavy base
  gfx.fillStyle(darkArmor, 1);
  gfx.fillCircle(0, 0, w * 0.45);
  gfx.lineStyle(2, colorHex, 0.5);
  gfx.strokeCircle(0, 0, w * 0.45);

  // Rotating shield segments
  const rot = t * 1.5;
  gfx.lineStyle(4, armorHex, 1);
  for (let i = 0; i < 3; i++) {
    gfx.beginPath();
    gfx.arc(0, 0, w * 0.45, rot + i * Math.PI * 2 / 3, rot + i * Math.PI * 2 / 3 + Math.PI / 3);
    gfx.strokePath();
  }

  // Inner dome
  gfx.fillStyle(armorHex, 1);
  gfx.fillCircle(0, 0, w * 0.3);
  gfx.lineStyle(2, darkArmor, 1);
  gfx.strokeCircle(0, 0, w * 0.3);

  // Core energy (drawn UNDER the housing)
  gfx.fillStyle(pulseHex, 0.7 + Math.sin(t * 8) * 0.3);
  gfx.fillCircle(0, 0, w * 0.15);

  // Heavy Mount Bracket (overlaps the right edge of the core)
  gfx.fillStyle(darkArmor, 1);
  gfx.lineStyle(2, colorHex, 0.8);
  gfx.beginPath();
  gfx.moveTo(w * 0.05, -w * 0.32);
  gfx.lineTo(w * 0.25, -w * 0.32);
  gfx.lineTo(w * 0.32, -w * 0.25);
  gfx.lineTo(w * 0.32, w * 0.25);
  gfx.lineTo(w * 0.25, w * 0.32);
  gfx.lineTo(w * 0.05, w * 0.32);
  gfx.lineTo(0, 0); // Point jutting left over the right half of the core
  gfx.closePath();
  gfx.fillPath();
  gfx.strokePath();

  // Triple Heavy Barrels
  gfx.fillStyle(darkArmor, 1);
  gfx.lineStyle(1.5, colorHex, 0.9);

  // Top barrel
  gfx.fillRect(w * 0.2 - rOff, -w * 0.25, w * 0.25, w * 0.12);
  gfx.strokeRect(w * 0.2 - rOff, -w * 0.25, w * 0.25, w * 0.12);

  // Middle barrel
  gfx.fillRect(w * 0.2 - rOff, -w * 0.06, w * 0.3, w * 0.12);
  gfx.strokeRect(w * 0.2 - rOff, -w * 0.06, w * 0.3, w * 0.12);

  // Bottom barrel
  gfx.fillRect(w * 0.2 - rOff, w * 0.14, w * 0.25, w * 0.12);
  gfx.strokeRect(w * 0.2 - rOff, w * 0.14, w * 0.25, w * 0.12);
}

export function drawType1(gfx, w, c, pulseC, elapsed, recoil) {
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(40, 40, 40);
  const armorHex = Phaser.Display.Color.GetColor(225, 225, 225);
  const t = elapsed || 0;
  const rOff = (recoil || 0) * w * 0.12;
  gfx.clear();

  // Dynamic engine flame (Multi-layered thruster)
  const flick1 = Math.sin(t * 25);
  const flick2 = Math.cos(t * 40);
  const flick3 = Math.sin(t * 55);

  // Outer exhaust glow (Soft and wide)
  gfx.fillStyle(phex, 0.1 + flick1 * 0.05);
  gfx.beginPath();
  gfx.moveTo(-w * 0.15, -w * 0.1);
  gfx.lineTo(-w * (0.65 + flick1 * 0.05), 0);
  gfx.lineTo(-w * 0.15, w * 0.1);
  gfx.closePath();
  gfx.fillPath();

  // Mid jet flame (Brighter and sharper)
  gfx.fillStyle(phex, 0.35 + flick2 * 0.15);
  gfx.beginPath();
  gfx.moveTo(-w * 0.15, -w * 0.06);
  gfx.lineTo(-w * (0.45 + flick2 * 0.08), 0);
  gfx.lineTo(-w * 0.15, w * 0.06);
  gfx.closePath();
  gfx.fillPath();

  // Inner ignition core (White-hot and intensely flickering)
  gfx.fillStyle(0xffffff, 0.6 + flick3 * 0.1);
  gfx.beginPath();
  gfx.moveTo(-w * 0.15, -w * 0.025);
  gfx.lineTo(-w * (0.28 + flick3 * 0.04), 0);
  gfx.lineTo(-w * 0.15, w * 0.025);
  gfx.closePath();
  gfx.fillPath();

  // Main wings (Team colored) - swept back
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.3, 0);           // Nose point
  gfx.lineTo(-w * 0.25, -w * 0.45); // Left wing tip
  gfx.lineTo(-w * 0.1, 0);          // Inner tail indent
  gfx.lineTo(-w * 0.25, w * 0.45);  // Right wing tip
  gfx.closePath();
  gfx.fillPath();

  // Dark armor chassis / fuselage
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.4, 0);
  gfx.lineTo(-w * 0.3, -w * 0.18);
  gfx.lineTo(-w * 0.2, 0);
  gfx.lineTo(-w * 0.3, w * 0.18);
  gfx.closePath();
  gfx.fillPath();
  gfx.lineStyle(1.5, phex, 0.8);
  gfx.strokePath();

  // White armor nose / cockpit
  gfx.fillStyle(armorHex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.15, 0);
  gfx.lineTo(0, -w * 0.12);
  gfx.lineTo(-w * 0.1, 0);
  gfx.lineTo(0, w * 0.12);
  gfx.closePath();
  gfx.fillPath();

  // Weapon barrel (recoils)
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.1 - rOff, -w * 0.04, w * 0.45, w * 0.08);
  gfx.lineStyle(1.5, hex, 0.8);
  gfx.strokeRect(w * 0.1 - rOff, -w * 0.04, w * 0.45, w * 0.08);

  // Glowing core / power source
  gfx.fillStyle(phex, 0.8 + Math.sin(t * 8) * 0.2);
  gfx.fillCircle(-w * 0.05, 0, w * 0.07);
}

export function drawType2(gfx, w, c, pulseC, elapsed, recoil) {
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(40, 40, 40);
  const armorHex = Phaser.Display.Color.GetColor(225, 225, 225);
  const t = elapsed || 0;
  const rOff = (recoil || 0) * w * 0.15;
  gfx.clear();

  // Dynamic multi-layered engine flames (Twin)
  const flick1 = Math.sin(t * 25);
  const flick2 = Math.cos(t * 40);
  const flick3 = Math.sin(t * 55);

  const drawThruster = (yBase) => {
    // Outer exhaust glow (Soft and wide)
    gfx.fillStyle(phex, 0.1 + flick1 * 0.05);
    gfx.beginPath();
    gfx.moveTo(-w * 0.35, yBase - w * 0.08);
    gfx.lineTo(-w * (0.65 + flick1 * 0.05), yBase - w * 0.08);
    gfx.lineTo(-w * (0.8 + flick1 * 0.08), yBase); // sharp tip
    gfx.lineTo(-w * (0.65 + flick1 * 0.05), yBase + w * 0.08);
    gfx.lineTo(-w * 0.35, yBase + w * 0.08);
    gfx.closePath();
    gfx.fillPath();

    // Mid jet flame (Brighter and sharper)
    gfx.fillStyle(phex, 0.35 + flick2 * 0.15);
    gfx.beginPath();
    gfx.moveTo(-w * 0.35, yBase - w * 0.05);
    gfx.lineTo(-w * (0.55 + flick2 * 0.08), yBase - w * 0.05);
    gfx.lineTo(-w * (0.65 + flick2 * 0.1), yBase); // sharp tip
    gfx.lineTo(-w * (0.55 + flick2 * 0.08), yBase + w * 0.05);
    gfx.lineTo(-w * 0.35, yBase + w * 0.05);
    gfx.closePath();
    gfx.fillPath();

    // Inner ignition core (White-hot and intensely flickering)
    gfx.fillStyle(0xffffff, 0.6 + flick3 * 0.1);
    gfx.beginPath();
    gfx.moveTo(-w * 0.35, yBase - w * 0.02);
    gfx.lineTo(-w * (0.4 + flick3 * 0.03), yBase - w * 0.02);
    gfx.lineTo(-w * (0.45 + flick3 * 0.05), yBase); // sharp tip
    gfx.lineTo(-w * (0.4 + flick3 * 0.03), yBase + w * 0.02);
    gfx.lineTo(-w * 0.35, yBase + w * 0.02);
    gfx.closePath();
    gfx.fillPath();
  };

  // Draw the top and bottom thruster flames
  drawThruster(-w * 0.2);
  drawThruster(w * 0.2);

  // Heavy central armored chassis (Dark Armor)
  // Wide and blocky to imply massive HP
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(-w * 0.4, -w * 0.35); // top back
  gfx.lineTo(w * 0.1, -w * 0.35);  // top front
  gfx.lineTo(w * 0.25, -w * 0.2);  // slope down/in
  gfx.lineTo(w * 0.25, w * 0.2);   // front face
  gfx.lineTo(w * 0.1, w * 0.35);   // slope up/in
  gfx.lineTo(-w * 0.4, w * 0.35);  // bottom back
  gfx.closePath();
  gfx.fillPath();
  gfx.lineStyle(2, hex, 0.8);
  gfx.strokePath();

  // Side reinforcement panels (Team colored)
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(-w * 0.2, -w * 0.35);
  gfx.lineTo(w * 0.05, -w * 0.35);
  gfx.lineTo(w * 0.05, -w * 0.45);
  gfx.lineTo(-w * 0.2, -w * 0.45);
  gfx.closePath();
  gfx.fillPath();

  gfx.beginPath();
  gfx.moveTo(-w * 0.2, w * 0.35);
  gfx.lineTo(w * 0.05, w * 0.35);
  gfx.lineTo(w * 0.05, w * 0.45);
  gfx.lineTo(-w * 0.2, w * 0.45);
  gfx.closePath();
  gfx.fillPath();

  // Massive white frontal bulldozer blast shields
  gfx.fillStyle(armorHex, 1);

  // Top Shield
  gfx.beginPath();
  gfx.moveTo(w * 0.15, -w * 0.38);
  gfx.lineTo(w * 0.35, -w * 0.38);
  gfx.lineTo(w * 0.45, -w * 0.15);
  gfx.lineTo(w * 0.2, -w * 0.15);
  gfx.closePath();
  gfx.fillPath();

  // Bottom Shield
  gfx.beginPath();
  gfx.moveTo(w * 0.15, w * 0.38);
  gfx.lineTo(w * 0.35, w * 0.38);
  gfx.lineTo(w * 0.45, w * 0.15);
  gfx.lineTo(w * 0.2, w * 0.15);
  gfx.closePath();
  gfx.fillPath();

  // Short, extremely thick barrel mechanism (Recoils)
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.1 - rOff, -w * 0.13, w * 0.35, w * 0.26);
  gfx.lineStyle(1.5, phex, 0.6);
  gfx.strokeRect(w * 0.1 - rOff, -w * 0.13, w * 0.35, w * 0.26);

  // Internal glowing wide barrel slit (Matches the wide bullets it shoots)
  gfx.fillStyle(phex, 0.8);
  gfx.fillRect(w * 0.2 - rOff, -w * 0.04, w * 0.25, w * 0.08);

  // Large core reactor embedded in the top center (Glowing)
  gfx.fillStyle(phex, 0.9 + Math.sin(t * 8) * 0.1);
  gfx.fillCircle(-w * 0.1, 0, w * 0.12);
  gfx.lineStyle(2, armorHex, 0.8);
  gfx.strokeCircle(-w * 0.1, 0, w * 0.12);
}

export function drawType3(gfx, w, c, pulseC, elapsed, recoil, cdRatio, recoilTop, recoilBottom) {
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(40, 40, 40);
  const armorHex = Phaser.Display.Color.GetColor(225, 225, 225);
  const t = elapsed || 0;
  const rOff = (recoil || 0) * w * 0.15;
  const rTop = (recoilTop != null ? recoilTop : (recoil || 0)) * w * 0.15;
  const rBot = (recoilBottom != null ? recoilBottom : (recoil || 0)) * w * 0.15;
  gfx.clear();

  // Main Hull
  // Base circle behind the main body
  gfx.fillStyle(darkArmor, 1);
  gfx.fillCircle(-w * 0.1, 0, w * 0.55);
  gfx.lineStyle(2, hex, 0.8);
  gfx.strokeCircle(-w * 0.1, 0, w * 0.55);

  // Outer armored shell (Team colored) - Top and bottom clamped plates
  // Maintains the squarish overall bounds of the old design
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(-w * 0.45, -w * 0.2);
  gfx.lineTo(-w * 0.35, -w * 0.45);
  gfx.lineTo(w * 0.1, -w * 0.45);
  gfx.lineTo(w * 0.2, -w * 0.2);
  gfx.closePath();
  gfx.fillPath();

  gfx.beginPath();
  gfx.moveTo(-w * 0.45, w * 0.2);
  gfx.lineTo(-w * 0.35, w * 0.45);
  gfx.lineTo(w * 0.1, w * 0.45);
  gfx.lineTo(w * 0.2, w * 0.2);
  gfx.closePath();
  gfx.fillPath();

  // Rear propulsion vents (Subtle static glow, no long flames)
  gfx.fillStyle(phex, 0.6 + Math.sin(t * 12) * 0.2);
  gfx.fillRect(-w * 0.6, -w * 0.3, w * 0.08, w * 0.15);
  gfx.fillRect(-w * 0.6, w * 0.15, w * 0.08, w * 0.15);

  // Twin Cannons (Dark armor with white accent stripes)
  // Top Cannon
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.1 - rTop, -w * 0.4, w * 0.5, w * 0.18);
  gfx.lineStyle(1.5, armorHex, 0.6);
  gfx.strokeRect(w * 0.1 - rTop, -w * 0.4, w * 0.5, w * 0.18);

  // Top Cannon glow/opening
  gfx.fillStyle(phex, 0.8);
  gfx.fillRect(w * 0.48 - rTop, -w * 0.37, w * 0.12, w * 0.12);

  // Bottom Cannon
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.1 - rBot, w * 0.22, w * 0.5, w * 0.18);
  gfx.lineStyle(1.5, armorHex, 0.6);
  gfx.strokeRect(w * 0.1 - rBot, w * 0.22, w * 0.5, w * 0.18);

  // Bottom Cannon glow/opening
  gfx.fillStyle(phex, 0.8);
  gfx.fillRect(w * 0.48 - rBot, w * 0.25, w * 0.12, w * 0.12);

  // Central Hub (White armor ring with pulsing core)
  gfx.fillStyle(darkArmor, 1);
  gfx.fillCircle(-w * 0.1, 0, w * 0.3);

  // White armor housing for the core
  gfx.lineStyle(3, armorHex, 1);
  gfx.beginPath();
  gfx.arc(-w * 0.1, 0, w * 0.25, 0, Math.PI * 2);
  gfx.strokePath();

  // Pulsing energy ring inside the hub (Keeps the original design's inner pulse motif)
  gfx.lineStyle(4, phex, 0.4 + Math.sin(t * 8) * 0.3);
  gfx.beginPath();
  gfx.arc(-w * 0.1, 0, w * 0.15, 0, Math.PI * 2);
  gfx.strokePath();

  // Solid radiant central core
  gfx.fillStyle(phex, 0.9 + Math.sin(t * 15) * 0.1);
  gfx.fillCircle(-w * 0.1, 0, w * 0.08);
}

// Type 4 — Kamikaze: Sleek, aerodynamic smart-bomb with an exposed volatile core
export function drawType4(gfx, w, c, pulseC, elapsed) {
  const isPreview = (elapsed === undefined);
  const t = elapsed || 0;
  gfx.clear();
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkMetal = Phaser.Display.Color.GetColor(40, 45, 55);

  // Constant high-frequency tremble/vibrate effect
  const jitterX = isPreview ? 0 : Math.sin(t * 30) * w * 0.02;
  const jitterY = isPreview ? 0 : Math.cos(t * 35) * w * 0.02;

  // Engine exhaust / jet flames (Realistic Afterburner) - Hide in preview
  if (!isPreview) {
    const exX = -w * 0.3 + jitterX;
    const exY = jitterY;

    // Animation modifiers for rapid flicker
    const p1 = Math.sin(t * 35);
    const p2 = Math.cos(t * 45);
    const p3 = Math.sin(t * 60 + 1);

    // Outer roaring orange plume
    gfx.fillStyle(Phaser.Display.Color.GetColor(255, 80, 0), 0.5 + p1 * 0.15);
    gfx.beginPath();
    gfx.moveTo(exX, exY - w * 0.12);
    gfx.lineTo(exX - w * 0.6 + p1 * w * 0.1, exY - w * 0.05);
    gfx.lineTo(exX - w * 0.7 + p2 * w * 0.15, exY);
    gfx.lineTo(exX - w * 0.6 + p3 * w * 0.1, exY + w * 0.05);
    gfx.lineTo(exX, exY + w * 0.12);
    gfx.closePath();
    gfx.fillPath();

    // Middle intense yellow plume
    gfx.fillStyle(Phaser.Display.Color.GetColor(255, 200, 0), 0.8 + p2 * 0.2);
    gfx.beginPath();
    gfx.moveTo(exX, exY - w * 0.08);
    gfx.lineTo(exX - w * 0.4 + p2 * w * 0.06, exY - w * 0.03);
    gfx.lineTo(exX - w * 0.5 + p3 * w * 0.08, exY);
    gfx.lineTo(exX - w * 0.4 + p1 * w * 0.06, exY + w * 0.03);
    gfx.lineTo(exX, exY + w * 0.08);
    gfx.closePath();
    gfx.fillPath();

    // Inner white-hot core
    gfx.fillStyle(0xffffff, 0.9 + p3 * 0.1);
    gfx.beginPath();
    gfx.moveTo(exX, exY - w * 0.04);
    gfx.lineTo(exX - w * 0.2 + p3 * w * 0.04, exY - w * 0.015);
    gfx.lineTo(exX - w * 0.28 + p1 * w * 0.05, exY);
    gfx.lineTo(exX - w * 0.2 + p2 * w * 0.04, exY + w * 0.015);
    gfx.lineTo(exX, exY + w * 0.04);
    gfx.closePath();
    gfx.fillPath();
  }

  // Swept-back aerodynamic missile wings
  gfx.fillStyle(darkMetal, 1);
  gfx.beginPath();
  gfx.moveTo(-w * 0.2 + jitterX, 0 + jitterY);
  gfx.lineTo(-w * 0.4 + jitterX, -w * 0.4 + jitterY); // Top wing tip
  gfx.lineTo(-w * 0.1 + jitterX, -w * 0.1 + jitterY);
  gfx.lineTo(w * 0.3 + jitterX, 0 + jitterY);         // Nose
  gfx.lineTo(-w * 0.1 + jitterX, w * 0.1 + jitterY);
  gfx.lineTo(-w * 0.4 + jitterX, w * 0.4 + jitterY);  // Bot wing tip
  gfx.closePath();
  gfx.fillPath();

  // Main bomb casing (dart shape)
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(-w * 0.3 + jitterX, -w * 0.15 + jitterY);
  gfx.lineTo(w * 0.4 + jitterX, 0 + jitterY); // Sharp nose
  gfx.lineTo(-w * 0.3 + jitterX, w * 0.15 + jitterY);
  gfx.lineTo(-w * 0.2 + jitterX, 0 + jitterY);
  gfx.closePath();
  gfx.fillPath();

  // Highlight stroke on casing
  gfx.lineStyle(1.5, darkMetal, 0.8);
  gfx.lineBetween(-w * 0.3 + jitterX, -w * 0.15 + jitterY, w * 0.4 + jitterX, 0 + jitterY);
  gfx.lineBetween(-w * 0.3 + jitterX, w * 0.15 + jitterY, w * 0.4 + jitterX, 0 + jitterY);

  // Exposed Volatile Core (pulsing rapidly)
  const coreFlash = (Math.sin(t * 20) + 1) * 0.5;
  gfx.fillStyle(phex, 0.8 + coreFlash * 0.2);
  gfx.fillCircle(-w * 0.05 + jitterX, 0 + jitterY, w * 0.12);

  // Extreme core white hot center
  gfx.fillStyle(0xffffff, 0.5 + coreFlash * 0.5);
  gfx.fillCircle(-w * 0.05 + jitterX, 0 + jitterY, w * 0.06);

  // Warning ring around the bomb
  if (coreFlash > 0.5) {
    gfx.lineStyle(1.5, 0xff3300, coreFlash * 0.8);
    gfx.strokeCircle(-w * 0.05 + jitterX, 0 + jitterY, w * 0.2 + coreFlash * w * 0.1);
  }
}

// Type 5 — Sniper: Advanced long-range marksman drone with active laser sights
export function drawType5(gfx, w, c, pulseC, elapsed, recoil, cdRatio) {
  const rOff = (recoil || 0) * w * 0.25; // High recoil
  const chargePct = 1 - (cdRatio || 0); // 1.0 when ready, 0.0 right after firing
  const t = elapsed || 0;
  gfx.clear();
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkMetal = Phaser.Display.Color.GetColor(30, 35, 45);
  const barrelMetal = Phaser.Display.Color.GetColor(90, 100, 110);

  // Chassis - Stealthy, highly angular slim profile
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.1, 0);          // front tip
  gfx.lineTo(-w * 0.1, -w * 0.25); // shoulders
  gfx.lineTo(-w * 0.4, -w * 0.1);  // swept back wings
  gfx.lineTo(-w * 0.5, 0);         // exhaust
  gfx.lineTo(-w * 0.4, w * 0.1);
  gfx.lineTo(-w * 0.1, w * 0.25);
  gfx.closePath();
  gfx.fillPath();

  // Dark armor plating
  gfx.fillStyle(darkMetal, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.05, 0);
  gfx.lineTo(-w * 0.1, -w * 0.15);
  gfx.lineTo(-w * 0.3, -w * 0.05);
  gfx.lineTo(-w * 0.3, w * 0.05);
  gfx.lineTo(-w * 0.1, w * 0.15);
  gfx.closePath();
  gfx.fillPath();

  // Ultra-Long Precision Barrel
  gfx.fillStyle(barrelMetal, 1);
  gfx.fillRect(w * 0.05 - rOff, -w * 0.04, w * 0.75, w * 0.08);

  // Barrel shrouds/stabilizers
  gfx.fillStyle(darkMetal, 1);
  gfx.fillRect(w * 0.2 - rOff, -w * 0.06, w * 0.2, w * 0.12);
  gfx.fillRect(w * 0.6 - rOff, -w * 0.05, w * 0.1, w * 0.1);

  // Muzzle brake
  gfx.fillStyle(hex, 1);
  gfx.fillRect(w * 0.8 - rOff, -w * 0.06, w * 0.1, w * 0.12);

  // High-Tech Optical Scope (side-mounted)
  gfx.fillStyle(darkMetal, 1);
  gfx.fillRect(w * 0.0 - rOff, -w * 0.16, w * 0.3, w * 0.06); // Scope body
  gfx.fillStyle(phex, 0.9); // Scope lens
  gfx.fillCircle(w * 0.3 - rOff, -w * 0.13, w * 0.04);

  // Central Core Indicator
  gfx.fillStyle(phex, 0.4 + chargePct * 0.4);
  gfx.fillCircle(-w * 0.1 - rOff, 0, w * 0.1);
  gfx.fillStyle(0xffffff, 0.5 + chargePct * 0.5);
  gfx.fillCircle(-w * 0.1 - rOff, 0, w * 0.05);

  // Active Laser Sight (intensifies as it prepares to fire)
  if (chargePct > 0.4) {
    const laserAlpha = (chargePct - 0.4) / 0.6; // scales from 0 to 1
    const laserGlow = (Math.sin(t * 15) + 1) * 0.5 * laserAlpha;

    // Glowing laser diode dot at the muzzle (short, bright)
    gfx.fillStyle(phex, 0.4 + laserGlow * 0.4);
    gfx.fillCircle(w * 0.85 - rOff, 0, w * 0.04);

    // If fully charged and locked-on, show brilliant dot at muzzle
    if (chargePct >= 0.98) {
      gfx.fillStyle(0xffffff, 0.8 + laserGlow * 0.2);
      gfx.fillCircle(w * 0.92 - rOff, 0, w * 0.04);
      gfx.fillStyle(phex, 0.6 + laserGlow * 0.4);
      gfx.fillCircle(w * 0.92 - rOff, 0, w * 0.08);
    }
  }
}

// Type 6 — Shield: Mobile barricade with a massive front blast-plate and energy projection
export function drawType6(gfx, w, c, pulseC, elapsed, recoil) {
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(40, 40, 40);
  const armorHex = Phaser.Display.Color.GetColor(225, 225, 225);
  const t = elapsed || 0;
  const rOff = (recoil || 0) * w * 0.1;
  gfx.clear();

  // Wide, curved front energy shield projection
  gfx.lineStyle(4, phex, 0.4 + Math.sin(t * 12) * 0.3);
  gfx.beginPath();
  gfx.arc(w * 0.1, 0, w * 0.55, -Math.PI * 0.35, Math.PI * 0.35);
  gfx.strokePath();

  // Fainter secondary outer energy shield
  gfx.lineStyle(2, phex, 0.2 + Math.cos(t * 8) * 0.2);
  gfx.beginPath();
  gfx.arc(w * 0.2, 0, w * 0.65, -Math.PI * 0.3, Math.PI * 0.3);
  gfx.strokePath();

  // Thruster glow pushing the heavy shield forward
  gfx.fillStyle(phex, 0.4 + Math.sin(t * 20) * 0.2);
  gfx.fillCircle(-w * 0.4, 0, w * 0.15);

  // Main chassis (Dark Armor)
  // Boxy and sturdy, gripping the shield plate
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(-w * 0.4, -w * 0.2);
  gfx.lineTo(w * 0.2, -w * 0.25);
  gfx.lineTo(w * 0.2, w * 0.25);
  gfx.lineTo(-w * 0.4, w * 0.2);
  gfx.closePath();
  gfx.fillPath();
  gfx.lineStyle(2, hex, 0.8);
  gfx.strokePath();

  // Team-colored heavy support struts gripping the back
  gfx.fillStyle(hex, 1);
  gfx.fillRect(-w * 0.2, -w * 0.3, w * 0.15, w * 0.6);
  gfx.fillRect(-w * 0.35, -w * 0.15, w * 0.2, w * 0.3);

  // Massive frontal blast plate (White armor)
  // Extremely thick and curved out front
  gfx.fillStyle(armorHex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.15, -w * 0.45); // top edge
  gfx.lineTo(w * 0.3, -w * 0.35);  // curve forward
  gfx.lineTo(w * 0.35, -w * 0.1);  // center top
  gfx.lineTo(w * 0.35, w * 0.1);   // center bottom
  gfx.lineTo(w * 0.3, w * 0.35);   // curve back
  gfx.lineTo(w * 0.15, w * 0.45);  // bottom edge
  gfx.lineTo(w * 0.2, w * 0.25);   // inner curve bottom
  gfx.lineTo(w * 0.25, 0);         // inner center
  gfx.lineTo(w * 0.2, -w * 0.25);  // inner curve top
  gfx.closePath();
  gfx.fillPath();

  // Center weapon slit (recoils, shoots tiny slow bullets)
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.15 - rOff, -w * 0.06, w * 0.3, w * 0.12);
  gfx.lineStyle(1.5, phex, 0.8);
  gfx.strokeRect(w * 0.15 - rOff, -w * 0.06, w * 0.3, w * 0.12);

  // Internal glowing core inside the chassis
  gfx.fillStyle(phex, 0.8 + Math.sin(t * 10) * 0.2);
  gfx.fillRect(-w * 0.1, -w * 0.1, w * 0.2, w * 0.2);
}

// Type 7 — Medic: Sleek, "Manta" style support craft with an angelic white carapace and energy emitter
export function drawType7(gfx, w, c, pulseC, elapsed, recoil) {
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(45, 50, 55);
  const armorHex = Phaser.Display.Color.GetColor(240, 245, 255); // Pristine, bright white
  const t = elapsed || 0;
  const isPreview = (elapsed === undefined);
  const rOff = (recoil || 0) * w * 0.08; // Very soft recoil for a heal beam

  gfx.clear();

  // 1. Soft Support/Healing Aura Ring (Pulsing underneath the ship)
  if (!isPreview) {
    const auraPulse = Math.sin(t * 5) * 0.1;
    gfx.lineStyle(2, phex, 0.2 + auraPulse);
    gfx.strokeCircle(-w * 0.05, 0, w * (0.55 + auraPulse));
  }

  // 2. Twin Hover Thrusters (Gentle trailing glow)
  if (!isPreview) {
    const flick = Math.sin(t * 12) * 0.1;
    gfx.fillStyle(phex, 0.4 + flick);
    gfx.fillCircle(-w * 0.35, -w * 0.15, w * 0.1);
    gfx.fillCircle(-w * 0.35, w * 0.15, w * 0.1);

    // Trail
    gfx.beginPath();
    gfx.moveTo(-w * 0.35, -w * 0.25);
    gfx.lineTo(-w * (0.55 + flick), -w * 0.15);
    gfx.lineTo(-w * 0.35, -w * 0.05);
    gfx.fillPath();

    gfx.beginPath();
    gfx.moveTo(-w * 0.35, w * 0.05);
    gfx.lineTo(-w * (0.55 + flick), w * 0.15);
    gfx.lineTo(-w * 0.35, w * 0.25);
    gfx.fillPath();
  }

  // 3. Main White Armor Carapace (Swept-forward Manta/Angelic shape)
  gfx.fillStyle(armorHex, 1);
  gfx.beginPath();
  gfx.moveTo(-w * 0.35, 0);             // Rear tail
  gfx.lineTo(-w * 0.15, -w * 0.35);     // Rear wing sweep
  gfx.lineTo(w * 0.15, -w * 0.35);      // Forward shoulder
  gfx.lineTo(w * 0.35, -w * 0.15);      // Top Emitter Prong
  gfx.lineTo(w * 0.15, -w * 0.1);       // Inner notch
  gfx.lineTo(w * 0.05, 0);              // Center bridge
  gfx.lineTo(w * 0.15, w * 0.1);        // Inner notch bot
  gfx.lineTo(w * 0.35, w * 0.15);       // Bot Emitter Prong
  gfx.lineTo(w * 0.15, w * 0.35);       // Forward shoulder bot
  gfx.lineTo(-w * 0.15, w * 0.35);      // Rear wing sweep bot
  gfx.closePath();
  gfx.fillPath();

  // Sleek panel lines on the white armor
  gfx.lineStyle(1.5, darkArmor, 0.3);
  gfx.lineBetween(w * 0.05, 0, -w * 0.35, 0); // Spine
  gfx.lineBetween(-w * 0.15, -w * 0.35, w * 0.05, 0); // Wing seams
  gfx.lineBetween(-w * 0.15, w * 0.35, w * 0.05, 0);

  // 4. Team-Colored Accents (Sleek aerodynamic stripes on the wings)
  gfx.fillStyle(hex, 1);
  gfx.beginPath(); // Top wing stripe
  gfx.moveTo(-w * 0.1, -w * 0.35);
  gfx.lineTo(w * 0.1, -w * 0.35);
  gfx.lineTo(0, -w * 0.2);
  gfx.closePath();
  gfx.fillPath();

  gfx.beginPath(); // Bottom wing stripe
  gfx.moveTo(-w * 0.1, w * 0.35);
  gfx.lineTo(w * 0.1, w * 0.35);
  gfx.lineTo(0, w * 0.2);
  gfx.closePath();
  gfx.fillPath();

  // 5. Central Hub (Dark circular housing to make the cross pop)
  const cx = -w * 0.05;
  const cy = 0;
  gfx.fillStyle(darkArmor, 1);
  gfx.fillCircle(cx, cy, w * 0.22);
  gfx.lineStyle(3, armorHex, 1);
  gfx.strokeCircle(cx, cy, w * 0.22);

  // 6. The Iconic Glowing Medical Cross
  const crossPulse = isPreview ? 0.8 : 0.6 + Math.sin(t * 8) * 0.4;
  gfx.fillStyle(phex, crossPulse);

  // Outer glowing cross
  gfx.fillRect(cx - w * 0.05, cy - w * 0.15, w * 0.1, w * 0.3); // Vertical
  gfx.fillRect(cx - w * 0.15, cy - w * 0.05, w * 0.3, w * 0.1); // Horizontal

  // Super-bright inner white core of the cross
  gfx.fillStyle(0xffffff, 0.9);
  gfx.fillRect(cx - w * 0.02, cy - w * 0.1, w * 0.04, w * 0.2);
  gfx.fillRect(cx - w * 0.1, cy - w * 0.02, w * 0.2, w * 0.04);

  // 7. Forward Emitter Orb (Replaces the traditional "Gun")
  // Suspended between the two front prongs of the white armor
  const orbX = w * 0.35 - rOff; // Recoils slightly backward when a heal is fired
  const orbPulse = isPreview ? 0 : Math.sin(t * 15) * 0.2;

  // Outer energy field
  gfx.fillStyle(phex, 0.4 + orbPulse);
  gfx.fillCircle(orbX, 0, w * 0.12);

  // Inner concentrated heal orb
  gfx.fillStyle(phex, 0.8 + orbPulse);
  gfx.fillCircle(orbX, 0, w * 0.08);
  gfx.fillStyle(0xffffff, 0.9);
  gfx.fillCircle(orbX, 0, w * 0.04);

  // Projection beams extending slightly forward
  if (!isPreview) {
    gfx.lineStyle(2, phex, 0.5 + orbPulse);
    gfx.beginPath();
    gfx.moveTo(orbX, 0);
    gfx.lineTo(orbX + w * 0.15, -w * 0.08);
    gfx.moveTo(orbX, 0);
    gfx.lineTo(orbX + w * 0.15, w * 0.08);
    gfx.strokePath();
  }
}

// Type 7 — Medic: Sleek medical support hover-unit with an integrated energy cross
// export function drawType7(gfx, w, c, pulseC, elapsed, recoil) {
//   const hex = colorToHex(c);
//   const phex = colorToHex(pulseC);
//   const darkArmor = Phaser.Display.Color.GetColor(40, 40, 40);
//   const armorHex = Phaser.Display.Color.GetColor(225, 225, 225);
//   const t = elapsed || 0;
//   const rOff = (recoil || 0) * w * 0.1;
//   gfx.clear();

//   // Hovering stabilizer fins / landing skids (Team Colored)
//   gfx.lineStyle(4, hex, 0.8);
//   gfx.beginPath();
//   gfx.moveTo(-w * 0.2, -w * 0.4);
//   gfx.lineTo(-w * 0.1, -w * 0.45);
//   gfx.lineTo(w * 0.3, -w * 0.45);
//   gfx.lineTo(w * 0.4, -w * 0.35);
//   gfx.strokePath();

//   gfx.beginPath();
//   gfx.moveTo(-w * 0.2, w * 0.4);
//   gfx.lineTo(-w * 0.1, w * 0.45);
//   gfx.lineTo(w * 0.3, w * 0.45);
//   gfx.lineTo(w * 0.4, w * 0.35);
//   gfx.strokePath();

//   // Dark armor central hull
//   gfx.fillStyle(darkArmor, 1);
//   gfx.fillCircle(w * 0.05, 0, w * 0.4);

//   // Back thruster housing
//   gfx.fillRect(-w * 0.45, -w * 0.15, w * 0.2, w * 0.3);

//   // Thruster glow
//   gfx.fillStyle(phex, 0.4 + Math.sin(t * 15) * 0.2);
//   gfx.fillCircle(-w * 0.45, 0, w * 0.15);

//   // Sleek white armor carapace overlay (rounded)
//   gfx.fillStyle(armorHex, 1);
//   gfx.beginPath();
//   gfx.arc(w * 0.05, 0, w * 0.35, -Math.PI * 0.3, Math.PI * 0.3, true);
//   gfx.lineTo(w * 0.3, -w * 0.2);
//   gfx.lineTo(w * 0.45, 0); // nose point
//   gfx.lineTo(w * 0.3, w * 0.2);
//   gfx.closePath();
//   gfx.fillPath();

//   // Healing Projector Barrel (front)
//   gfx.fillStyle(darkArmor, 1);
//   gfx.fillRect(w * 0.25 - rOff, -w * 0.06, w * 0.3, w * 0.12);
//   gfx.lineStyle(1.5, phex, 0.8);
//   gfx.strokeRect(w * 0.25 - rOff, -w * 0.06, w * 0.3, w * 0.12);

//   // The iconic "Medical Cross" cut completely through the chassis, glowing intensely
//   const crossPulse = 0.6 + Math.sin(t * 8) * 0.4; // Very pronounced, slow pulse
//   gfx.fillStyle(phex, crossPulse);

//   // Center cut out
//   const cx = -w * 0.05;
//   const cy = 0;

//   // Vertical bar
//   gfx.fillRect(cx - w * 0.06, cy - w * 0.2, w * 0.12, w * 0.4);
//   // Horizontal bar
//   gfx.fillRect(cx - w * 0.2, cy - w * 0.06, w * 0.4, w * 0.12);

//   // Inner super-bright core
//   gfx.fillStyle(0xffffff, 0.9);
//   gfx.fillRect(cx - w * 0.03, cy - w * 0.1, w * 0.06, w * 0.2);
//   gfx.fillRect(cx - w * 0.1, cy - w * 0.03, w * 0.2, w * 0.06);

//   // Outer cross glow ring
//   gfx.lineStyle(2, phex, crossPulse * 0.5);
//   gfx.strokeCircle(cx, cy, w * 0.22);
// }

// Type 8 — Spawner: Hexagonal honeycomb hive/carrier ship
export function drawType8(gfx, w, c, pulseC, elapsed, recoil) {
  const t = elapsed || 0;
  gfx.clear();
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);

  // Hive base body (large outer hexagon)
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    const r = w * 0.45;
    if (i === 0) gfx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
    else gfx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  gfx.closePath();
  gfx.fillPath();

  // Dark inner hull
  gfx.fillStyle(Phaser.Display.Color.GetColor(20, 25, 30), 1);
  gfx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    const r = w * 0.35;
    if (i === 0) gfx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
    else gfx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  gfx.closePath();
  gfx.fillPath();

  // Honeycomb launch bays (7 smaller hexes)
  const hexR = w * 0.1;
  const drawBay = (bx, by, delayOffset) => {
    // Pulse animation based on time for 'spawning' effect
    const pulse = Math.max(0, Math.sin(t * 3 + delayOffset));

    // Glowing back-lit bay
    gfx.fillStyle(phex, 0.2 + 0.6 * pulse);
    gfx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + Math.PI / 6; // rotate by 30 deg
      const r = hexR;
      if (i === 0) gfx.moveTo(bx + Math.cos(angle) * r, by + Math.sin(angle) * r);
      else gfx.lineTo(bx + Math.cos(angle) * r, by + Math.sin(angle) * r);
    }
    gfx.closePath();
    gfx.fillPath();

    // Solid frame around bay
    gfx.lineStyle(1.5, hex, 0.8);
    gfx.strokePath();

    // Occasional bright mini-drone dot in bay
    if (pulse > 0.8) {
      gfx.fillStyle(0xffffff, pulse);
      gfx.fillCircle(bx, by, w * 0.03);
    }
  };

  // Center bay
  drawBay(0, 0, 0);
  // Surrounding 6 bays
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    // slightly shrink the pattern
    const dist = w * 0.18;
    drawBay(Math.cos(angle) * dist, Math.sin(angle) * dist, i);
  }

  // Front launching prongs/mandibles instead of a traditional barrel
  gfx.fillStyle(hex, 1);
  const rOff = (recoil || 0) * w * 0.08; // subtle recoil

  // Left prong
  gfx.beginPath();
  gfx.moveTo(w * 0.15 - rOff, -w * 0.25);
  gfx.lineTo(w * 0.5 - rOff, -w * 0.15);
  gfx.lineTo(w * 0.15, -w * 0.1);
  gfx.closePath();
  gfx.fillPath();

  // Right prong
  gfx.beginPath();
  gfx.moveTo(w * 0.15 - rOff, w * 0.25);
  gfx.lineTo(w * 0.5 - rOff, w * 0.15);
  gfx.lineTo(w * 0.15, w * 0.1);
  gfx.closePath();
  gfx.fillPath();

  // Energy field between prongs
  gfx.lineStyle(2, phex, 0.3 + 0.6 * Math.sin(t * 8));
  gfx.beginPath();
  gfx.moveTo(w * 0.42 - rOff, -w * 0.12);
  gfx.lineTo(w * 0.42 - rOff, w * 0.12);
  gfx.strokePath();
}

// Type 9 — Artillery: heavy tank with animated treads, massive hull, and thick cannon
export function drawType9(gfx, w, c, pulseC, elapsed, recoil) {
  const rOff = (recoil || 0) * w * 0.2;
  const t = elapsed || 0;
  gfx.clear();
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);

  // Tank treads (mostly hidden by the massive wider hull)
  const treadColor = Phaser.Display.Color.GetColor(30, 35, 45);
  gfx.fillStyle(treadColor, 1);
  gfx.fillRoundedRect(-w * 0.45, -w * 0.48, w * 0.8, w * 0.18, w * 0.04);
  gfx.fillRoundedRect(-w * 0.45, w * 0.3, w * 0.8, w * 0.18, w * 0.04);

  // Animated tread ridges
  gfx.lineStyle(2, 0x111116, 0.9);
  const treadOffset = (t * 25) % (w * 0.12);
  for (let xp = -w * 0.4 + treadOffset; xp <= w * 0.35; xp += w * 0.12) {
    if (xp > -w * 0.4 && xp < w * 0.3) {
      gfx.lineBetween(xp, -w * 0.48, xp, -w * 0.3);
      gfx.lineBetween(xp, w * 0.3, xp, w * 0.48);
    }
  }

  // Massive Hull — much bigger and boxier, hiding most of the treads
  gfx.fillStyle(hex, 1);
  gfx.fillRoundedRect(-w * 0.42, -w * 0.42, w * 0.76, w * 0.84, w * 0.08);

  // Hull armor plating details (layered inset plates)
  const darkPlate = Phaser.Display.Color.GetColor(50, 55, 65);
  gfx.lineStyle(2, darkPlate, 0.6);
  gfx.strokeRoundedRect(-w * 0.38, -w * 0.38, w * 0.68, w * 0.76, w * 0.06);
  gfx.strokeRoundedRect(-w * 0.25, -w * 0.25, w * 0.42, w * 0.5, w * 0.05);

  // Additional cool tank details: front sloped armor lines & hatches
  gfx.lineStyle(2, darkPlate, 0.8);
  gfx.lineBetween(w * 0.15, -w * 0.38, w * 0.28, -w * 0.2);
  gfx.lineBetween(w * 0.15, w * 0.38, w * 0.28, w * 0.2);
  gfx.strokeCircle(-w * 0.25, -w * 0.25, w * 0.05); // access hatch top
  gfx.strokeCircle(-w * 0.25, w * 0.25, w * 0.05);  // access hatch bottom

  // Side reactive armor blocks
  gfx.fillStyle(darkPlate, 0.7);
  for (let yp = -w * 0.25; yp <= w * 0.25; yp += w * 0.15) {
    gfx.fillRect(-w * 0.35, yp - w * 0.05, w * 0.08, w * 0.1);
  }

  // Engine block / power core on back
  gfx.fillStyle(Phaser.Display.Color.GetColor(35, 40, 45), 1);
  gfx.fillRoundedRect(-w * 0.42, -w * 0.18, w * 0.18, w * 0.36, w * 0.04);

  // Glowing rear exhaust/engine vents
  gfx.fillStyle(Phaser.Display.Color.GetColor(20, 25, 30), 1);
  gfx.fillRect(-w * 0.38, -w * 0.12, w * 0.1, w * 0.24);
  gfx.lineStyle(1.5, phex, 0.8);
  for (let yp = -w * 0.08; yp <= w * 0.08; yp += w * 0.08) {
    gfx.lineBetween(-w * 0.36, yp, -w * 0.3, yp);
  }

  // Turret base (large, boxy octagon)
  gfx.fillStyle(hex, 0.95);
  gfx.beginPath();
  gfx.moveTo(-w * 0.15, -w * 0.22);
  gfx.lineTo(w * 0.12, -w * 0.22);
  gfx.lineTo(w * 0.22, -w * 0.12);
  gfx.lineTo(w * 0.22, w * 0.12);
  gfx.lineTo(w * 0.12, w * 0.22);
  gfx.lineTo(-w * 0.15, w * 0.22);
  gfx.closePath();
  gfx.fillPath();
  gfx.lineStyle(1.5, phex, 0.3);
  gfx.strokePath();

  // Cannon barrel — Thick at base, stepping down like a real tank cannon

  // Base sleeve (thickest)
  gfx.fillStyle(hex, 1);
  gfx.fillRect(w * 0.15 - rOff, -w * 0.18, w * 0.15, w * 0.36);

  // Main barrel
  gfx.fillStyle(darkPlate, 1);
  gfx.fillRect(w * 0.3 - rOff, -w * 0.12, w * 0.2, w * 0.24);

  // Bore evacuator (bulge in middle of barrel)
  gfx.fillStyle(hex, 1);
  gfx.fillRect(w * 0.35 - rOff, -w * 0.15, w * 0.08, w * 0.3);

  // Muzzle brake (slotted tip, correctly proportioned)
  gfx.fillStyle(phex, 0.6);
  gfx.fillRect(w * 0.5 - rOff, -w * 0.16, w * 0.14, w * 0.32);
  gfx.fillStyle(Phaser.Display.Color.GetColor(20, 25, 30), 1);
  gfx.fillRect(w * 0.53 - rOff, -w * 0.17, w * 0.02, w * 0.34); // slot 1
  gfx.fillRect(w * 0.59 - rOff, -w * 0.17, w * 0.02, w * 0.34); // slot 2

  // Glowing hatch/core (pulsing slowly) with hinge detail
  gfx.fillStyle(phex, 0.8 + Math.sin(t * 5) * 0.2);
  gfx.fillCircle(-w * 0.02, 0, w * 0.14);
  gfx.fillStyle(0xffffff, 0.3);
  gfx.fillCircle(-w * 0.02, 0, w * 0.06);
  // Hatch hinge
  gfx.fillStyle(darkPlate, 1);
  gfx.fillRect(-w * 0.18, -w * 0.04, w * 0.06, w * 0.08);
}

// Type 10 — Flanker: Super sleek, highly agile twin-engine chevron fighter
export function drawType10(gfx, w, c, pulseC, elapsed, recoil) {
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(40, 40, 40);
  const armorHex = Phaser.Display.Color.GetColor(225, 225, 225);
  const t = elapsed || 0;
  const isPreview = (elapsed === undefined);
  const rOff = (recoil || 0) * w * 0.1;
  gfx.clear();

  // Twin micro-thrusters on the sweeping wing rear
  if (!isPreview) {
    const flick = Math.sin(t * 30) * 0.2;
    // Top thruster
    gfx.fillStyle(phex, 0.6 + flick);
    gfx.beginPath();
    gfx.moveTo(-w * 0.15, -w * 0.35);
    gfx.lineTo(-w * (0.45 + flick), -w * 0.35);
    gfx.lineTo(-w * 0.15, -w * 0.25);
    gfx.fillPath();

    // Bottom thruster
    gfx.beginPath();
    gfx.moveTo(-w * 0.15, w * 0.35);
    gfx.lineTo(-w * (0.45 + flick), w * 0.35);
    gfx.lineTo(-w * 0.15, w * 0.25);
    gfx.fillPath();
  }

  // Back sweeping main wing (Team colored) - extremely aggressive chevron
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.1, 0);          // Inner nose
  gfx.lineTo(-w * 0.15, -w * 0.45); // Left extreme tip
  gfx.lineTo(-w * 0.3, -w * 0.45);  // Flat left back tip
  gfx.lineTo(-w * 0.05, 0);         // Inner core indent
  gfx.lineTo(-w * 0.3, w * 0.45);   // Flat right back tip
  gfx.lineTo(-w * 0.15, w * 0.45);  // Right extreme tip
  gfx.closePath();
  gfx.fillPath();
  gfx.lineStyle(2, darkArmor, 0.4);
  gfx.strokePath();

  // Dark armor fuselage (Very narrow arrow)
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.4, 0);
  gfx.lineTo(-w * 0.15, -w * 0.2);
  gfx.lineTo(-w * 0.2, 0);
  gfx.lineTo(-w * 0.15, w * 0.2);
  gfx.closePath();
  gfx.fillPath();

  // White armor nose cap for aerodynamic shielding
  gfx.fillStyle(armorHex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.35, 0);
  gfx.lineTo(w * 0.1, -w * 0.1);
  gfx.lineTo(0, 0);
  gfx.lineTo(w * 0.1, w * 0.1);
  gfx.closePath();
  gfx.fillPath();

  // Twin rapid-fire barrels (recoiling) tucked into the wings
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.15 - rOff, -w * 0.25, w * 0.3, w * 0.06);
  gfx.lineStyle(1, phex, 0.8);
  gfx.strokeRect(w * 0.15 - rOff, -w * 0.25, w * 0.3, w * 0.06);

  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.15 - rOff, w * 0.19, w * 0.3, w * 0.06);
  gfx.lineStyle(1, phex, 0.8);
  gfx.strokeRect(w * 0.15 - rOff, w * 0.19, w * 0.3, w * 0.06);

  // Small internal power core
  gfx.fillStyle(phex, 0.9 + (isPreview ? 0 : Math.sin(t * 12) * 0.1));
  gfx.fillCircle(-w * 0.05, 0, w * 0.08);
}

// Type 11 — Mini-drone: sleek hexagonal swarmer (matches Spawner honeycomb)
export function drawType11(gfx, w, c, pulseC, elapsed) {
  gfx.clear();
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);

  // Outer hex frame
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    const r = w * 0.45;
    if (i === 0) gfx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
    else gfx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  gfx.closePath();
  gfx.fillPath();

  // Dark inner hex core
  gfx.fillStyle(Phaser.Display.Color.GetColor(20, 25, 30), 1);
  gfx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    const r = w * 0.3;
    if (i === 0) gfx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
    else gfx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  gfx.closePath();
  gfx.fillPath();

  // Glowing center light
  const pulse = Math.sin((elapsed || 0) * 12) * 0.2 + 0.8;
  gfx.fillStyle(phex, pulse);
  gfx.fillCircle(0, 0, w * 0.18);
  gfx.fillStyle(0xffffff, pulse);
  gfx.fillCircle(0, 0, w * 0.08);

  // Engine trail wings / stabilization fins
  gfx.fillStyle(hex, 1);
  // Top left fin
  gfx.beginPath();
  gfx.moveTo(-w * 0.2, -w * 0.35);
  gfx.lineTo(-w * 0.45, -w * 0.35);
  gfx.lineTo(-w * 0.35, -w * 0.1);
  gfx.closePath();
  gfx.fillPath();
  // Bottom left fin
  gfx.beginPath();
  gfx.moveTo(-w * 0.2, w * 0.35);
  gfx.lineTo(-w * 0.45, w * 0.35);
  gfx.lineTo(-w * 0.35, w * 0.1);
  gfx.closePath();
  gfx.fillPath();
}

// Type 12 — Cryo: Heavy cryo-drone with integrated cooling core and frost-shard barrels
export function drawType12(gfx, w, c, pulseC, elapsed, recoil) {
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(35, 40, 45);
  const frostArmor = Phaser.Display.Color.GetColor(230, 240, 255); // Pristine icy white

  const t = elapsed || 0;
  const isPreview = (elapsed === undefined);
  const rOff = (recoil || 0) * w * 0.12;

  gfx.clear();

  // 1. Cryo-Vapor Engine Exhaust (Cold mist rolling off the back)
  if (!isPreview) {
    const mist1 = Math.sin(t * 10) * 0.1;
    const mist2 = Math.cos(t * 15) * 0.15;

    // Outer soft mist
    gfx.fillStyle(phex, 0.3 + mist1);
    gfx.fillCircle(-w * 0.35, -w * 0.15, w * 0.15);
    gfx.fillCircle(-w * 0.35, w * 0.15, w * 0.15);

    // Inner dense cold core
    gfx.fillStyle(phex, 0.2 + mist2);
    gfx.fillCircle(-w * 0.5, 0, w * 0.2);
    gfx.fillCircle(-w * 0.45, -w * 0.2, w * 0.12);
    gfx.fillCircle(-w * 0.45, w * 0.2, w * 0.12);
  }

  // 2. Base Chassis: Dark Armor Hexagonal Frame
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.25, 0);           // Nose
  gfx.lineTo(w * 0.1, -w * 0.45);    // Shoulders
  gfx.lineTo(-w * 0.35, -w * 0.4);   // Back corners
  gfx.lineTo(-w * 0.45, 0);          // Tail
  gfx.lineTo(-w * 0.35, w * 0.4);    // Back corners
  gfx.lineTo(w * 0.1, w * 0.45);     // Shoulders
  gfx.closePath();
  gfx.fillPath();

  // 3. Team-Colored Armor Plating (Outer cooling fins)
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.1, 0);
  gfx.lineTo(-w * 0.05, -w * 0.35);
  gfx.lineTo(-w * 0.25, -w * 0.35);
  gfx.lineTo(-w * 0.15, -w * 0.15);
  gfx.lineTo(-w * 0.25, 0);
  gfx.lineTo(-w * 0.15, w * 0.15);
  gfx.lineTo(-w * 0.25, w * 0.35);
  gfx.lineTo(-w * 0.05, w * 0.35);
  gfx.closePath();
  gfx.fillPath();
  gfx.lineStyle(2, darkArmor, 0.8);
  gfx.strokePath();

  // 4. Frost Armor Paneling (White icy highlights flanking the core)
  gfx.fillStyle(frostArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.15, 0);
  gfx.lineTo(-w * 0.05, -w * 0.2);
  gfx.lineTo(-w * 0.15, -w * 0.2);
  gfx.lineTo(-w * 0.1, 0);
  gfx.lineTo(-w * 0.15, w * 0.2);
  gfx.lineTo(-w * 0.05, w * 0.2);
  gfx.closePath();
  gfx.fillPath();

  // 5. Central Snowflake Core (The iconic 12-point star)
  const coreX = -w * 0.1;

  // Dark containment housing for the core
  gfx.fillStyle(darkArmor, 1);
  gfx.fillCircle(coreX, 0, w * 0.22);
  gfx.lineStyle(2, frostArmor, 0.8);
  gfx.strokeCircle(coreX, 0, w * 0.22);

  // Pulsing Ice Star
  const pulse = isPreview ? 0.85 : Math.sin(t * 8) * 0.15 + 0.85;
  gfx.fillStyle(phex, 0.9);
  gfx.beginPath();
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    // Alternate between long and short points, scaling with the pulse
    const r = i % 2 === 0 ? w * 0.18 * pulse : w * 0.08;
    const px = coreX + Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) gfx.moveTo(px, py);
    else gfx.lineTo(px, py);
  }
  gfx.closePath();
  gfx.fillPath();

  // Bright inner core eye
  gfx.fillStyle(0xffffff, 0.9);
  gfx.fillCircle(coreX, 0, w * 0.05 * pulse);

  // 6. Twin Frost Shard Barrels
  // Dark heavy mechanical housing
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.05 - rOff, -w * 0.32, w * 0.35, w * 0.12);
  gfx.fillRect(w * 0.05 - rOff, w * 0.2, w * 0.35, w * 0.12);

  // Ice crystal barrel tips (Sharp, jagged shapes instead of rectangles)
  gfx.fillStyle(phex, 0.8 + (isPreview ? 0 : Math.sin(t * 12) * 0.2));
  gfx.lineStyle(1.5, 0xffffff, 0.6); // White frosted edge

  const drawShard = (baseX, baseY, width, height) => {
    gfx.beginPath();
    gfx.moveTo(baseX, baseY - height / 2); // Top base
    gfx.lineTo(baseX + width * 0.6, baseY - height / 2 + w * 0.02); // Taper inward
    gfx.lineTo(baseX + width, baseY); // Sharp piercing tip
    gfx.lineTo(baseX + width * 0.6, baseY + height / 2 - w * 0.02); // Taper outward
    gfx.lineTo(baseX, baseY + height / 2); // Bottom base
    gfx.closePath();
    gfx.fillPath();
    gfx.strokePath();
  };

  drawShard(w * 0.4 - rOff, -w * 0.26, w * 0.25, w * 0.08); // Top shard
  drawShard(w * 0.4 - rOff, w * 0.26, w * 0.25, w * 0.08);  // Bottom shard
}

// Type 12 — Cryo: sharp frost crystal / ice drone
// export function drawType12(gfx, w, c, pulseC, elapsed, recoil) {
//   const rOff = (recoil || 0) * w * 0.12;
//   gfx.clear();

//   // Base hexagon body
//   gfx.fillStyle(colorToHex(c), 1);
//   gfx.beginPath();
//   for (let i = 0; i < 6; i++) {
//     const angle = i * Math.PI / 3;
//     const r = w * 0.4;
//     if (i === 0) gfx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
//     else gfx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
//   }
//   gfx.closePath();
//   gfx.fillPath();

//   // Inner pulsing ice star (12-point)
//   const pulse = Math.sin((elapsed || 0) * 8) * 0.15 + 0.85;
//   gfx.fillStyle(colorToHex(pulseC), 0.9);
//   gfx.beginPath();
//   for (let i = 0; i < 12; i++) {
//     const angle = i * Math.PI / 6;
//     const r = i % 2 === 0 ? w * 0.5 * pulse : w * 0.18;
//     if (i === 0) gfx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
//     else gfx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
//   }
//   gfx.closePath();
//   gfx.fillPath();

//   // Bright core eye
//   gfx.fillStyle(0xffffff, 0.8);
//   gfx.fillCircle(0, 0, w * 0.12);

//   // Twin frost shard barrels
//   gfx.fillStyle(colorToHex(c), 1);
//   gfx.fillRect(w * 0.1 - rOff, -w * 0.28, w * 0.45, w * 0.16);
//   gfx.fillRect(w * 0.1 - rOff, w * 0.12, w * 0.45, w * 0.16);

//   // Glowing barrel tips (icicles)
//   gfx.fillStyle(colorToHex(pulseC), 1);
//   gfx.fillRect(w * 0.45 - rOff, -w * 0.25, w * 0.15, w * 0.1);
//   gfx.fillRect(w * 0.45 - rOff, w * 0.15, w * 0.15, w * 0.1);
// }

// Type 13 — Berserker: Aggressive wedge chassis with forward-swept energy mantis-blades and a pulsing rage core
export function drawType13(gfx, w, c, pulseC, elapsed) {
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(30, 30, 35);
  const t = elapsed || 0;
  const isPreview = (elapsed === undefined);

  gfx.clear();

  // Frantic, erratic engine exhaust
  const flutter = isPreview ? 0 : Math.sin(t * 50) * Math.cos(t * 30);
  gfx.fillStyle(phex, 0.6 + flutter * 0.3);
  gfx.beginPath();
  gfx.moveTo(-w * 0.3, -w * 0.15);
  gfx.lineTo(-w * (0.6 + flutter * 0.2), 0);
  gfx.lineTo(-w * 0.3, w * 0.15);
  gfx.closePath();
  gfx.fillPath();

  // Primary Chassis (Wedge shaped, front-heavy block)
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.3, 0);          // Sharp nose
  gfx.lineTo(-w * 0.1, -w * 0.35); // Wide shoulders
  gfx.lineTo(-w * 0.35, -w * 0.15); // Back slope
  gfx.lineTo(-w * 0.35, w * 0.15);
  gfx.lineTo(-w * 0.1, w * 0.35);
  gfx.closePath();
  gfx.fillPath();
  gfx.lineStyle(2, hex, 0.8);
  gfx.strokePath();

  // Team-colored heavy plating inset
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.2, 0);
  gfx.lineTo(-w * 0.1, -w * 0.25);
  gfx.lineTo(-w * 0.25, -w * 0.1);
  gfx.lineTo(-w * 0.25, w * 0.1);
  gfx.lineTo(-w * 0.1, w * 0.25);
  gfx.closePath();
  gfx.fillPath();

  // Center "Rage Core" - beats erratically
  const corePulse = isPreview ? 0 : Math.sin(t * 24);
  gfx.fillStyle(phex, 0.7 + corePulse * 0.3);
  gfx.fillCircle(-w * 0.05, 0, w * 0.12 + corePulse * w * 0.02);
  gfx.fillStyle(0xffffff, 0.8);
  gfx.fillCircle(-w * 0.05, 0, w * 0.05);

  // Twin Forward-Swept Energy Blades (Mantis style claws)
  // Glowing intensely to indicate melee lethality
  gfx.fillStyle(phex, 0.8 + flutter * 0.2);
  gfx.lineStyle(2, 0xffffff, 0.9);

  // Left Arm/Blade
  gfx.beginPath();
  gfx.moveTo(-w * 0.05, -w * 0.25);  // Shoulder joint
  gfx.lineTo(w * 0.2, -w * 0.45);    // Outer elbow
  gfx.lineTo(w * 0.55, -w * 0.15);   // Slicing tip (reaches far forward)
  gfx.lineTo(w * 0.25, -w * 0.2);    // Inner crook
  gfx.closePath();
  gfx.fillPath();
  gfx.strokePath();

  // Right Arm/Blade
  gfx.beginPath();
  gfx.moveTo(-w * 0.05, w * 0.25);
  gfx.lineTo(w * 0.2, w * 0.45);
  gfx.lineTo(w * 0.55, w * 0.15);
  gfx.lineTo(w * 0.25, w * 0.2);
  gfx.closePath();
  gfx.fillPath();
  gfx.strokePath();

  // Dark armor shoulder brackets holding the energy blades
  gfx.fillStyle(darkArmor, 1);
  gfx.fillCircle(-w * 0.05, -w * 0.25, w * 0.08);
  gfx.fillCircle(-w * 0.05, w * 0.25, w * 0.08);
  gfx.lineStyle(2, hex, 0.9);
  gfx.strokeCircle(-w * 0.05, -w * 0.25, w * 0.08);
  gfx.strokeCircle(-w * 0.05, w * 0.25, w * 0.08);
}

// Type 14 — Tesla: Aggressive "Tuning Fork" chassis with smooth but jagged plasma arcs
export function drawType14(gfx, w, c, pulseC, elapsed, recoil, cdRatio) {
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(30, 35, 40);
  const silverArmor = Phaser.Display.Color.GetColor(180, 190, 200);
  const darkMetal = Phaser.Display.Color.GetColor(50, 55, 60);

  const t = elapsed || 0;
  const isPreview = (elapsed === undefined);
  const rOff = (recoil || 0) * w * 0.1;
  const chargeProgress = 1 - Math.max(0, cdRatio || 0);

  gfx.clear();

  // Engine exhaust trail (Plasma venting from the rear)
  if (!isPreview) {
    const flick = Math.sin(t * 15) * 0.15; // Slowed down slightly for smoothness
    gfx.fillStyle(phex, 0.4 + flick);
    gfx.fillCircle(-w * 0.4 - rOff, 0, w * 0.15);
    gfx.fillStyle(phex, 0.2 + flick);
    gfx.beginPath();
    gfx.moveTo(-w * 0.4 - rOff, -w * 0.1);
    gfx.lineTo(-w * (0.65 + flick) - rOff, 0);
    gfx.lineTo(-w * 0.4 - rOff, w * 0.1);
    gfx.fillPath();
  }

  // 1. Base Dark Armor Chassis (Sleek Tuning Fork shape)
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(-w * 0.4 - rOff, -w * 0.2);
  gfx.lineTo(w * 0.4 - rOff, -w * 0.25);
  gfx.lineTo(w * 0.4 - rOff, -w * 0.1);
  gfx.lineTo(-w * 0.1 - rOff, -w * 0.1);
  gfx.lineTo(-w * 0.1 - rOff, w * 0.1);
  gfx.lineTo(w * 0.4 - rOff, w * 0.1);
  gfx.lineTo(w * 0.4 - rOff, w * 0.25);
  gfx.lineTo(-w * 0.4 - rOff, w * 0.2);
  gfx.lineTo(-w * 0.5 - rOff, 0);
  gfx.closePath();
  gfx.fillPath();

  // 2. Team-Colored Armor Plating (Swept back over the prongs)
  gfx.fillStyle(hex, 1);
  gfx.beginPath(); // Top wing plate
  gfx.moveTo(w * 0.2 - rOff, -w * 0.23);
  gfx.lineTo(-w * 0.2 - rOff, -w * 0.2);
  gfx.lineTo(-w * 0.3 - rOff, -w * 0.1);
  gfx.lineTo(w * 0.0 - rOff, -w * 0.12);
  gfx.closePath();
  gfx.fillPath();

  gfx.beginPath(); // Bottom wing plate
  gfx.moveTo(w * 0.2 - rOff, w * 0.23);
  gfx.lineTo(-w * 0.2 - rOff, w * 0.2);
  gfx.lineTo(-w * 0.3 - rOff, w * 0.1);
  gfx.lineTo(w * 0.0 - rOff, w * 0.12);
  gfx.closePath();
  gfx.fillPath();

  // 3. Conductive Rails (Neutral metals with a glowing energy channel)
  gfx.fillStyle(darkMetal, 1);
  gfx.fillRect(w * 0.0 - rOff, -w * 0.14, w * 0.45, w * 0.06); // Top inner rail base
  gfx.fillRect(w * 0.0 - rOff, w * 0.08, w * 0.45, w * 0.06);  // Bot inner rail base

  // Recessed glowing energy channel inside the rails
  const railGlow = isPreview ? 0.5 : 0.4 + (chargeProgress * 0.6);
  gfx.fillStyle(phex, railGlow);
  gfx.fillRect(w * 0.05 - rOff, -w * 0.12, w * 0.4, w * 0.02);
  gfx.fillRect(w * 0.05 - rOff, w * 0.10, w * 0.4, w * 0.02);

  // Silver rail capacitors/clamps
  gfx.fillStyle(silverArmor, 1);
  gfx.fillRect(w * 0.2 - rOff, -w * 0.16, w * 0.08, w * 0.1);
  gfx.fillRect(w * 0.2 - rOff, w * 0.06, w * 0.08, w * 0.1);
  gfx.fillRect(w * 0.4 - rOff, -w * 0.16, w * 0.08, w * 0.1);
  gfx.fillRect(w * 0.4 - rOff, w * 0.06, w * 0.08, w * 0.1);

  // 4. Central Reactor Core (Tucked into the U-shape pocket)
  const chargeGlow = isPreview ? 0 : Math.pow(chargeProgress, 2);
  const coreX = -w * 0.15 - rOff;

  // Core containment ring
  gfx.lineStyle(3, silverArmor, 1);
  gfx.strokeCircle(coreX, 0, w * 0.15);

  // Pulsing energy orb
  gfx.fillStyle(phex, 0.6 + chargeGlow * 0.4 + (isPreview ? 0 : Math.sin(t * 8) * 0.2));
  gfx.fillCircle(coreX, 0, w * (0.12 + chargeGlow * 0.02));
  gfx.fillStyle(0xffffff, 0.7 + chargeGlow * 0.3);
  gfx.fillCircle(coreX, 0, w * 0.06);

  // 5. Smooth but Jagged Plasma Lightning Arcs
  if (!isPreview) {
    const arcIntensity = 0.2 + chargeGlow * 1.5;

    // Function to draw a sharp, chaotic, but smoothly animating lightning bolt
    const drawJaggedArc = (startX, startY, endX, endY, thickness, color, alpha, volatility) => {
      gfx.lineStyle(thickness, color, alpha);
      gfx.beginPath();
      gfx.moveTo(startX, startY);

      const segments = 6;
      const dx = endX - startX;
      const dy = endY - startY;

      // Calculate perpendicular vector for offsets
      const dist = Math.sqrt(dx * dx + dy * dy);
      const nx = -dy / dist;
      const ny = dx / dist;

      for (let i = 1; i < segments; i++) {
        const ratio = i / segments;
        const baseX = startX + dx * ratio;
        const baseY = startY + dy * ratio;

        // Lowered time multipliers (15 and 20 instead of 45 and 30) for smooth, non-glitchy motion
        // Subtracting 'i' creates a traveling wave effect down the length of the bolt
        const snap = Math.sin(t * 15 - i * 2) * Math.cos(t * 20 + i * 3);
        const offset = snap * w * volatility * arcIntensity;

        gfx.lineTo(baseX + nx * offset, baseY + ny * offset);
      }
      gfx.lineTo(endX, endY);
      gfx.strokePath();
    };

    const prongTipX = w * 0.45 - rOff;
    const topTipY = -w * 0.11;
    const botTipY = w * 0.11;

    // Draw arcs between the front prongs as it charges up
    if (chargeProgress > 0.1) {
      // Layered strokes to create a realistic glowing core effect
      drawJaggedArc(prongTipX, topTipY, prongTipX, botTipY, 6, phex, 0.3 + chargeGlow * 0.3, 0.15); // Wide outer glow
      drawJaggedArc(prongTipX, topTipY, prongTipX, botTipY, 3, phex, 0.6 + chargeGlow * 0.4, 0.15); // Tight inner glow
      drawJaggedArc(prongTipX, topTipY, prongTipX, botTipY, 1.5, 0xffffff, 0.8 + chargeGlow * 0.2, 0.15); // White-hot core

      // Smoothly fading branching sparks
      if (chargeProgress > 0.6) {
        // Use Math.max(0, sin) to smoothly fade alpha in and out instead of abrupt blink
        const spark1Alpha = Math.max(0, Math.sin(t * 12)) * 0.6;
        if (spark1Alpha > 0.1) {
          drawJaggedArc(prongTipX, topTipY, prongTipX - w * 0.1, 0, 2, phex, spark1Alpha, 0.1);
        }

        const spark2Alpha = Math.max(0, Math.cos(t * 14)) * 0.6;
        if (spark2Alpha > 0.1) {
          drawJaggedArc(prongTipX, botTipY, prongTipX - w * 0.1, 0, 2, phex, spark2Alpha, 0.1);
        }
      }
    }

    // Energy leaking from core to the rails
    const leakGlow = 0.3 + chargeGlow * 0.5;
    drawJaggedArc(coreX, -w * 0.1, w * 0.1 - rOff, -w * 0.11, 2, phex, leakGlow, 0.08);
    drawJaggedArc(coreX, w * 0.1, w * 0.1 - rOff, w * 0.11, 2, phex, leakGlow, 0.08);
  }
}

// Type 15 — Ghost: Ethereal high-tech stealth craft with translucent cloaking panels
export function drawType15(gfx, w, c, pulseC, elapsed, recoil) {
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(25, 25, 30); // Very dark stealth coating
  const armorHex = Phaser.Display.Color.GetColor(200, 200, 215);
  const t = elapsed || 0;
  const isPreview = (elapsed === undefined);
  const rOff = (recoil || 0) * w * 0.1;
  gfx.clear();

  // Ethereal trailing plasma / ghost tail
  if (!isPreview) {
    const flick1 = Math.sin(t * 12) * 0.2;
    const flick2 = Math.cos(t * 18) * 0.2;
    gfx.fillStyle(phex, 0.2 + Math.sin(t * 6) * 0.1);

    // Smooth wavy trailing ethereal emissions from the wingtips
    gfx.beginPath();
    gfx.moveTo(-w * 0.2, -w * 0.4);
    gfx.lineTo(-w * (0.6 + flick1), -w * 0.45);
    gfx.lineTo(-w * (0.8 + flick2), -w * 0.2);
    gfx.lineTo(-w * 0.4, -w * 0.1);
    gfx.closePath();
    gfx.fillPath();

    gfx.beginPath();
    gfx.moveTo(-w * 0.2, w * 0.4);
    gfx.lineTo(-w * (0.6 + flick1), w * 0.45);
    gfx.lineTo(-w * (0.8 + flick2), w * 0.2);
    gfx.lineTo(-w * 0.4, w * 0.1);
    gfx.closePath();
    gfx.fillPath();
  }

  // Cloaking field edge (A thin pulsing outline slightly outside the hull)
  const cloakPulse = isPreview ? 0 : Math.sin(t * 8) * 0.2;
  gfx.lineStyle(1.5, phex, 0.3 + cloakPulse);
  gfx.beginPath();
  gfx.moveTo(w * 0.3, 0);
  gfx.lineTo(-w * 0.1, -w * 0.5);
  gfx.lineTo(-w * 0.35, -w * 0.3);
  gfx.lineTo(-w * 0.2, 0);
  gfx.lineTo(-w * 0.35, w * 0.3);
  gfx.lineTo(-w * 0.1, w * 0.5);
  gfx.closePath();
  gfx.strokePath();

  // Stealth Swept Main Hull
  gfx.fillStyle(darkArmor, 0.9); // slight translucency
  gfx.beginPath();
  gfx.moveTo(w * 0.25, 0);          // Nose
  gfx.lineTo(-w * 0.05, -w * 0.45); // Left wing
  gfx.lineTo(-w * 0.3, -w * 0.25);  // Left trailing edge
  gfx.lineTo(-w * 0.15, 0);         // Inner tail notch
  gfx.lineTo(-w * 0.3, w * 0.25);   // Right trailing edge
  gfx.lineTo(-w * 0.05, w * 0.45);  // Right wing
  gfx.closePath();
  gfx.fillPath();

  // Stealth panel lines
  gfx.lineStyle(2, hex, 0.6);
  gfx.strokePath();

  // Internal glowing "Eyes" / sensor nodes
  gfx.fillStyle(phex, 0.8 + (isPreview ? 0 : Math.sin(t * 15) * 0.2));
  gfx.fillCircle(-w * 0.05, -w * 0.15, w * 0.04);
  gfx.fillCircle(-w * 0.05, w * 0.15, w * 0.04);

  // White armor aerodynamic canopy
  gfx.fillStyle(armorHex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.15, 0);
  gfx.lineTo(0, -w * 0.08);
  gfx.lineTo(-w * 0.05, 0);
  gfx.lineTo(0, w * 0.08);
  gfx.closePath();
  gfx.fillPath();

  // Twin recessed mini barrels (Stealthy, tucked into the wings)
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.05 - rOff, -w * 0.25, w * 0.2, w * 0.06);
  gfx.lineStyle(1, phex, 0.6);
  gfx.strokeRect(w * 0.05 - rOff, -w * 0.25, w * 0.2, w * 0.06);

  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.05 - rOff, w * 0.19, w * 0.2, w * 0.06);
  gfx.lineStyle(1, phex, 0.6);
  gfx.strokeRect(w * 0.05 - rOff, w * 0.19, w * 0.2, w * 0.06);
}

// Type 16 — Commander: A massive, imposing Dreadnought battleship radiating command authority
// export function drawType16(gfx, w, c, pulseC, elapsed) {
//   const t = elapsed || 0;
//   const isPreview = (elapsed === undefined);
//   gfx.clear();
//   const hex = colorToHex(c);
//   const phex = colorToHex(pulseC);
//   const darkArmor = Phaser.Display.Color.GetColor(30, 35, 40);
//   const silverArmor = Phaser.Display.Color.GetColor(160, 170, 180);

//   // Scale factor to make the commander appear massive and domineering
//   const sc = 1.4;

//   // Blazing Heavy Thruster Plume (Aggressive jet exhaust)
//   if (!isPreview) {
//     const exhaust1 = Math.sin(t * 20) * 0.15;
//     const exhaust2 = Math.cos(t * 15) * 0.15;

//     // Outer plasma plume
//     gfx.fillStyle(phex, 0.7 + exhaust1);
//     gfx.beginPath();
//     gfx.moveTo(-w * 0.35 * sc, -w * 0.15 * sc);
//     gfx.lineTo(-w * (0.7 + exhaust1) * sc, 0);
//     gfx.lineTo(-w * 0.35 * sc, w * 0.15 * sc);
//     gfx.closePath();
//     gfx.fillPath();

//     // Inner white-hot ignition core
//     gfx.fillStyle(0xffffff, 0.8 + exhaust2);
//     gfx.beginPath();
//     gfx.moveTo(-w * 0.35 * sc, -w * 0.06 * sc);
//     gfx.lineTo(-w * (0.55 + exhaust2) * sc, 0);
//     gfx.lineTo(-w * 0.35 * sc, w * 0.06 * sc);
//     gfx.closePath();
//     gfx.fillPath();
//   }

//   // Main Dreadnought Hull Base (Sharp, intimidating arrowhead/battleship structure)
//   gfx.fillStyle(darkArmor, 1);
//   gfx.beginPath();
//   gfx.moveTo(w * 0.5 * sc, 0);                 // Sharp Ram Bow
//   gfx.lineTo(w * 0.1 * sc, -w * 0.35 * sc);    // Front wing joint
//   gfx.lineTo(-w * 0.3 * sc, -w * 0.45 * sc);   // Rear heavy wingtip
//   gfx.lineTo(-w * 0.45 * sc, -w * 0.25 * sc);  // Wing rear edge
//   gfx.lineTo(-w * 0.35 * sc, 0);               // Tail block
//   gfx.lineTo(-w * 0.45 * sc, w * 0.25 * sc);   // Wing rear edge
//   gfx.lineTo(-w * 0.3 * sc, w * 0.45 * sc);    // Rear heavy wingtip
//   gfx.lineTo(w * 0.1 * sc, w * 0.35 * sc);     // Front wing joint
//   gfx.closePath();
//   gfx.fillPath();

//   // Heavy Team-Colored Armor Plating
//   gfx.fillStyle(hex, 1);
//   gfx.beginPath();
//   gfx.moveTo(w * 0.35 * sc, 0);
//   gfx.lineTo(w * 0.05 * sc, -w * 0.25 * sc);
//   gfx.lineTo(-w * 0.2 * sc, -w * 0.35 * sc);
//   gfx.lineTo(-w * 0.3 * sc, -w * 0.15 * sc);
//   gfx.lineTo(-w * 0.2 * sc, 0);
//   gfx.lineTo(-w * 0.3 * sc, w * 0.15 * sc);
//   gfx.lineTo(-w * 0.2 * sc, w * 0.35 * sc);
//   gfx.lineTo(w * 0.05 * sc, w * 0.25 * sc);
//   gfx.closePath();
//   gfx.fillPath();

//   // Raised Command Bridge Ridge (Silver metal spanning the spine)
//   gfx.fillStyle(silverArmor, 1);
//   gfx.beginPath();
//   gfx.moveTo(w * 0.25 * sc, 0);
//   gfx.lineTo(-w * 0.05 * sc, -w * 0.1 * sc);
//   gfx.lineTo(-w * 0.25 * sc, 0);
//   gfx.lineTo(-w * 0.05 * sc, w * 0.1 * sc);
//   gfx.closePath();
//   gfx.fillPath();
//   gfx.lineStyle(2, darkArmor, 0.8);
//   gfx.strokePath();

//   // Simple, subtle glowing Command Star Core
//   const corePulse = isPreview ? 0 : Math.sin(t * 3) * 0.1; // Slower, subtler pulse
//   const cx = -w * 0.05 * sc; // Center of the crest

//   // Ambient protective glow around the star (very subtle)
//   gfx.fillStyle(phex, 0.15 + corePulse);
//   gfx.fillCircle(cx, 0, w * 0.22 * sc);

//   // Solid, gentle glowing energy star
//   gfx.fillStyle(phex, 0.7 + corePulse);
//   gfx.beginPath();
//   for (let i = 0; i < 10; i++) {
//     const angle = i * Math.PI / 5; // Pointing forward (right)
//     const r = i % 2 === 0 ? w * 0.22 * sc : w * 0.1 * sc;
//     const px = cx + Math.cos(angle) * r;
//     const py = Math.sin(angle) * r;
//     if (i === 0) gfx.moveTo(px, py);
//     else gfx.lineTo(px, py);
//   }
//   gfx.closePath();
//   gfx.fillPath();

//   // Bright white inner ignition star (softened slightly)
//   gfx.fillStyle(0xffffff, 0.8 + corePulse);
//   gfx.beginPath();
//   for (let i = 0; i < 10; i++) {
//     const angle = i * Math.PI / 5; // Pointing forward
//     const r = i % 2 === 0 ? w * 0.1 * sc : w * 0.04 * sc;
//     const px = cx + Math.cos(angle) * r;
//     const py = Math.sin(angle) * r;
//     if (i === 0) gfx.moveTo(px, py);
//     else gfx.lineTo(px, py);
//   }
//   gfx.closePath();
//   gfx.fillPath();
// }

// Type 16 — Commander: Massive twin-hull Carrier projecting a holographic tactical aura
export function drawType16(gfx, w, c, pulseC, elapsed, recoil) {
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(30, 35, 40);
  const silverArmor = Phaser.Display.Color.GetColor(160, 170, 180);
  const deckArmor = Phaser.Display.Color.GetColor(45, 50, 55);

  const t = elapsed || 0;
  const isPreview = (elapsed === undefined);
  const rOff = (recoil || 0) * w * 0.05; // Minor recoil, it's a massive ship

  gfx.clear();

  // 1. Command Aura (Slowly expanding holographic rings projected beneath the ship)
  if (!isPreview) {
    const aura1 = (t * 0.5) % 1; // Loops 0 to 1
    gfx.lineStyle(3, phex, (1 - aura1) * 0.5);
    gfx.strokeCircle(0, 0, w * 0.4 + aura1 * w * 1.5);

    const aura2 = (t * 0.5 + 0.5) % 1; // Offset by half a phase
    gfx.lineStyle(3, phex, (1 - aura2) * 0.5);
    gfx.strokeCircle(0, 0, w * 0.4 + aura2 * w * 1.5);
  }

  // 2. Heavy Engine Array (4 Stabilized Thrusters)
  if (!isPreview) {
    const flick = Math.sin(t * 15) * 0.1;
    gfx.fillStyle(phex, 0.5 + flick);

    // Outer engines
    gfx.fillCircle(-w * 0.45, -w * 0.3, w * 0.08);
    gfx.fillCircle(-w * 0.45, w * 0.3, w * 0.08);
    // Inner engines
    gfx.fillCircle(-w * 0.4, -w * 0.15, w * 0.06);
    gfx.fillCircle(-w * 0.4, w * 0.15, w * 0.06);

    // Engine plumes
    gfx.beginPath();
    gfx.moveTo(-w * 0.45, -w * 0.35); gfx.lineTo(-w * (0.65 + flick), -w * 0.3); gfx.lineTo(-w * 0.45, -w * 0.25);
    gfx.moveTo(-w * 0.45, w * 0.25); gfx.lineTo(-w * (0.65 + flick), w * 0.3); gfx.lineTo(-w * 0.45, w * 0.35);
    gfx.fillPath();
  }

  // 3. Twin Hulls (Port and Starboard dreadnought pontoons)
  gfx.fillStyle(darkArmor, 1);
  const drawHull = (fy) => {
    gfx.beginPath();
    gfx.moveTo(w * 0.5 - rOff, w * 0.15 * fy);          // Inner bow
    gfx.lineTo(w * 0.4 - rOff, w * 0.38 * fy);          // Outer bow
    gfx.lineTo(-w * 0.45, w * 0.42 * fy);               // Outer stern
    gfx.lineTo(-w * 0.5, w * 0.15 * fy);                // Inner stern
    gfx.closePath();
    gfx.fillPath();
  };
  drawHull(1);  // Starboard (Bottom)
  drawHull(-1); // Port (Top)

  // Hull highlights/panel lines
  gfx.lineStyle(2, silverArmor, 0.4);
  gfx.lineBetween(w * 0.3 - rOff, -w * 0.3, -w * 0.4, -w * 0.32);
  gfx.lineBetween(w * 0.3 - rOff, w * 0.3, -w * 0.4, w * 0.32);

  // 4. Central Flight Deck / Connecting Bridge
  // Lower deck structural base
  gfx.fillStyle(deckArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.2 - rOff, 0);
  gfx.lineTo(-w * 0.05 - rOff, -w * 0.22);
  gfx.lineTo(-w * 0.35, -w * 0.22);
  gfx.lineTo(-w * 0.25, 0);
  gfx.lineTo(-w * 0.35, w * 0.22);
  gfx.lineTo(-w * 0.05 - rOff, w * 0.22);
  gfx.closePath();
  gfx.fillPath();

  // Raised Team-Colored Command Plating
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.1 - rOff, 0);
  gfx.lineTo(-w * 0.1 - rOff, -w * 0.25);
  gfx.lineTo(-w * 0.25, -w * 0.25);
  gfx.lineTo(-w * 0.15, 0);
  gfx.lineTo(-w * 0.25, w * 0.25);
  gfx.lineTo(-w * 0.1 - rOff, w * 0.25);
  gfx.closePath();
  gfx.fillPath();
  gfx.lineStyle(2, darkArmor, 0.8);
  gfx.strokePath();

  // 5. Holographic Command Sphere (The Bridge)
  const cx = -w * 0.05 - rOff;

  // Base projector ring
  gfx.fillStyle(silverArmor, 1);
  gfx.fillCircle(cx, 0, w * 0.12);
  gfx.fillStyle(darkArmor, 1);
  gfx.fillCircle(cx, 0, w * 0.08);

  // Holographic core
  const holoPulse = isPreview ? 0 : Math.sin(t * 8) * 0.2;
  gfx.fillStyle(phex, 0.5 + holoPulse);
  gfx.fillCircle(cx, 0, w * 0.06);

  // Spinning orbital radar nodes (Safe cross-platform 3D simulation)
  if (!isPreview) {
    const orbit1X = cx + Math.cos(t * 3) * w * 0.12;
    const orbit1Y = Math.sin(t * 3) * w * 0.04;
    const orbit2X = cx + Math.cos(t * 3 + Math.PI) * w * 0.12;
    const orbit2Y = Math.sin(t * 3 + Math.PI) * w * 0.04;

    gfx.fillStyle(0xffffff, 0.9);
    gfx.fillCircle(orbit1X, orbit1Y, w * 0.02);
    gfx.fillCircle(orbit2X, orbit2Y, w * 0.02);

    gfx.lineStyle(1.5, phex, 0.8);
    gfx.lineBetween(orbit1X, orbit1Y, orbit2X, orbit2Y);
  }

  // 6. Forward Heavy Cannons (Integrated into the twin hulls)
  gfx.fillStyle(silverArmor, 1);
  gfx.fillRect(w * 0.45 - rOff, -w * 0.3, w * 0.15, w * 0.06);
  gfx.fillRect(w * 0.45 - rOff, w * 0.24, w * 0.15, w * 0.06);

  // Cannon glows
  gfx.fillStyle(phex, 0.8);
  gfx.fillRect(w * 0.55 - rOff, -w * 0.29, w * 0.05, w * 0.04);
  gfx.fillRect(w * 0.55 - rOff, w * 0.25, w * 0.05, w * 0.04);
}

// Type 17 — Bomber: Heavy swept-wing bomber with a large, pulsing ordnance payload bay
export function drawType17(gfx, w, c, pulseC, elapsed, recoil) {
  const rOff = (recoil || 0) * w * 0.15;
  const t = elapsed || 0;
  const isPreview = (elapsed === undefined);
  gfx.clear();
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(35, 40, 42);
  const silverArmor = Phaser.Display.Color.GetColor(170, 180, 190);

  // Twin heavy thrust engines (Rear-mounted)
  if (!isPreview) {
    const flick = Math.sin(t * 20) * 0.15;
    gfx.fillStyle(phex, 0.6 + flick);
    gfx.beginPath();
    gfx.moveTo(-w * 0.3, -w * 0.2);
    gfx.lineTo(-w * (0.55 + flick), -w * 0.2);
    gfx.lineTo(-w * 0.35, -w * 0.1);
    gfx.closePath();
    gfx.fillPath();

    gfx.beginPath();
    gfx.moveTo(-w * 0.3, w * 0.2);
    gfx.lineTo(-w * (0.55 + flick), w * 0.2);
    gfx.lineTo(-w * 0.35, w * 0.1);
    gfx.closePath();
    gfx.fillPath();
  }

  // Broad, swept heavy-lift wings (Dark Armor)
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.2, 0);            // Nose joint
  gfx.lineTo(-w * 0.15, -w * 0.5);   // Left wing tip
  gfx.lineTo(-w * 0.35, -w * 0.5);   // Left wing trailing tip
  gfx.lineTo(-w * 0.2, -w * 0.15);   // Left engine base
  gfx.lineTo(-w * 0.35, 0);          // Tail center
  gfx.lineTo(-w * 0.2, w * 0.15);    // Right engine base
  gfx.lineTo(-w * 0.35, w * 0.5);    // Right wing trailing tip
  gfx.lineTo(-w * 0.15, w * 0.5);    // Right wing tip
  gfx.closePath();
  gfx.fillPath();

  // Team-colored heavy plating reinforcing the wings
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.1, 0);
  gfx.lineTo(-w * 0.15, -w * 0.4);
  gfx.lineTo(-w * 0.25, -w * 0.4);
  gfx.lineTo(-w * 0.1, -w * 0.15);
  gfx.lineTo(-w * 0.2, 0);
  gfx.lineTo(-w * 0.1, w * 0.15);
  gfx.lineTo(-w * 0.25, w * 0.4);
  gfx.lineTo(-w * 0.15, w * 0.4);
  gfx.closePath();
  gfx.fillPath();

  // Warning stripes on the wingtips (Yellow/Black)
  const warningYellow = Phaser.Display.Color.GetColor(255, 200, 0);
  gfx.fillStyle(warningYellow, 0.8);
  gfx.fillTriangle(-w * 0.2, -w * 0.4, -w * 0.3, -w * 0.4, -w * 0.25, -w * 0.45);
  gfx.fillTriangle(-w * 0.2, w * 0.4, -w * 0.3, w * 0.4, -w * 0.25, w * 0.45);

  // Central Payload / Bomb Bay (Large circular silver enclosure)
  gfx.fillStyle(silverArmor, 1);
  gfx.fillCircle(-w * 0.05, 0, w * 0.25);
  gfx.lineStyle(2, darkArmor, 1);
  gfx.strokeCircle(-w * 0.05, 0, w * 0.25);

  // Pulsing "volatile payload" warning indicator inside the bay doors
  const bayPulse = isPreview ? 0 : Math.sin(t * 6) * 0.5 + 0.5;
  const volatileOrange = Phaser.Display.Color.GetColor(255, 100, 30);
  gfx.fillStyle(volatileOrange, 0.4 + bayPulse * 0.5);
  gfx.fillCircle(-w * 0.05, 0, w * 0.15);

  // Bay door split seam and rivets
  gfx.lineBetween(-w * 0.05, -w * 0.25, -w * 0.05, w * 0.25); // Vertical split
  gfx.fillStyle(darkArmor, 1);
  gfx.fillCircle(-w * 0.15, 0, w * 0.03); // Left rivet/lock
  gfx.fillCircle(w * 0.05, 0, w * 0.03);  // Right rivet/lock

  // Nose cockpit
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.3, 0);
  gfx.lineTo(w * 0.05, -w * 0.15);
  gfx.lineTo(0, 0);
  gfx.lineTo(w * 0.05, w * 0.15);
  gfx.closePath();
  gfx.fillPath();

  // Thick, long bombardment cannon
  gfx.fillStyle(silverArmor, 1);
  gfx.fillRect(w * 0.2 - rOff, -w * 0.07, w * 0.45, w * 0.14);
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.45 - rOff, -w * 0.09, w * 0.15, w * 0.18); // Barrel stabilizer clamp
  gfx.lineStyle(1.5, phex, 0.8);
  gfx.strokeRect(w * 0.2 - rOff, -w * 0.07, w * 0.45, w * 0.14);
}

// Type 18 — Vanguard: Heavy piercing strike-fighter with a recoiling energy lance
export function drawType18(gfx, w, c, pulseC, elapsed, recoil) {
  const rOff = (recoil || 0) * w * 0.15; // The entire central lance kicks back
  const t = elapsed || 0;
  const isPreview = (elapsed === undefined);
  gfx.clear();

  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(30, 35, 40);
  const silverArmor = Phaser.Display.Color.GetColor(180, 190, 200);

  // 1. Engine Thrust Plume (Piercing, fast jet)
  if (!isPreview) {
    const flick = Math.sin(t * 25) * 0.1;
    gfx.fillStyle(phex, 0.6 + flick);
    gfx.beginPath();
    gfx.moveTo(-w * 0.35, -w * 0.08);
    gfx.lineTo(-w * (0.65 + flick), 0); // Sharp, long exhaust
    gfx.lineTo(-w * 0.35, w * 0.08);
    gfx.closePath();
    gfx.fillPath();
  }

  // 2. Base Dark Armor Chassis (The wide arrowhead silhouette)
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.45, 0);          // Nose base
  gfx.lineTo(w * 0.05, -w * 0.3);   // Shoulder
  gfx.lineTo(-w * 0.45, -w * 0.15); // Outer Wing tip
  gfx.lineTo(-w * 0.35, 0);         // Inner tail notch
  gfx.lineTo(-w * 0.45, w * 0.15);  // Outer Wing tip
  gfx.lineTo(w * 0.05, w * 0.3);    // Shoulder
  gfx.closePath();
  gfx.fillPath();

  // 3. Team-Colored Armor Plating (Layered swept wings)
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.2, 0);           // Inner nose cut
  gfx.lineTo(0, -w * 0.2);          // Inner shoulder
  gfx.lineTo(-w * 0.38, -w * 0.1);  // Mid Wing
  gfx.lineTo(-w * 0.25, 0);         // Mid tail notch
  gfx.lineTo(-w * 0.38, w * 0.1);   // Mid Wing
  gfx.lineTo(0, w * 0.2);           // Inner shoulder
  gfx.closePath();
  gfx.fillPath();

  // Subtle panel outline for the team armor
  gfx.lineStyle(2, darkArmor, 0.5);
  gfx.strokePath();

  // 4. The Vanguard "Lance" (Central recoiling weapon housing)
  // Dark metal heavy track for the lance
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(-w * 0.2, -w * 0.08, w * 0.5, w * 0.16);

  // Silver Lance base (Recoils)
  gfx.fillStyle(silverArmor, 1);
  gfx.fillRect(-w * 0.15 - rOff, -w * 0.06, w * 0.55, w * 0.12);

  // Sharp Silver Lance tip
  gfx.beginPath();
  gfx.moveTo(w * 0.4 - rOff, -w * 0.06);
  gfx.lineTo(w * 0.65 - rOff, 0);
  gfx.lineTo(w * 0.4 - rOff, w * 0.06);
  gfx.closePath();
  gfx.fillPath();

  // 5. Inner Pulse Stripe / Energy Core (The original identity feature)
  const pulse = isPreview ? 0 : Math.sin(t * 15) * 0.2;
  gfx.fillStyle(phex, 0.8 + pulse);
  gfx.fillRect(-w * 0.1 - rOff, -w * 0.03, w * 0.6, w * 0.06);

  // Blindingly bright plasma tip on the lance
  gfx.fillStyle(0xffffff, 0.9);
  gfx.beginPath();
  gfx.moveTo(w * 0.55 - rOff, -w * 0.02);
  gfx.lineTo(w * 0.75 - rOff, 0); // Pierces way past the chassis
  gfx.lineTo(w * 0.55 - rOff, w * 0.02);
  gfx.closePath();
  gfx.fillPath();
}

// Type 19 — Sentinel: Heavy reactive-armor tank with deflection shields and counter-slug cannon
export function drawType19(gfx, w, c, pulseC, elapsed, recoil) {
  const rOff = (recoil || 0) * w * 0.08;
  const t = elapsed || 0;
  const isPreview = (elapsed === undefined);
  gfx.clear();
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(40, 45, 50);
  const silverArmor = Phaser.Display.Color.GetColor(170, 180, 190);

  // Ethereal/energy reflective shielding aura
  const shieldPulse = isPreview ? 0 : (Math.sin(t * 8) + 1) * 0.5;
  gfx.lineStyle(2, phex, 0.2 + shieldPulse * 0.3);
  gfx.beginPath();
  gfx.moveTo(w * 0.5, 0);
  gfx.lineTo(w * 0.4, -w * 0.6);
  gfx.lineTo(-w * 0.2, -w * 0.6);
  gfx.lineTo(-w * 0.4, -w * 0.4);
  gfx.lineTo(-w * 0.4, w * 0.4);
  gfx.lineTo(-w * 0.2, w * 0.6);
  gfx.lineTo(w * 0.4, w * 0.6);
  gfx.closePath();
  gfx.strokePath();

  // Outer reactive armor plates (Dark base)
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.35, 0);
  gfx.lineTo(w * 0.25, -w * 0.45);
  gfx.lineTo(-w * 0.2, -w * 0.45);
  gfx.lineTo(-w * 0.3, -w * 0.25);
  gfx.lineTo(-w * 0.3, w * 0.25);
  gfx.lineTo(-w * 0.2, w * 0.45);
  gfx.lineTo(w * 0.25, w * 0.45);
  gfx.closePath();
  gfx.fillPath();

  // Heavy Team-Colored central reinforcing block
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.15, 0);
  gfx.lineTo(w * 0.05, -w * 0.35);
  gfx.lineTo(-w * 0.1, -w * 0.35);
  gfx.lineTo(-w * 0.2, -w * 0.15);
  gfx.lineTo(-w * 0.2, w * 0.15);
  gfx.lineTo(-w * 0.1, w * 0.35);
  gfx.lineTo(w * 0.05, w * 0.35);
  gfx.closePath();
  gfx.fillPath();

  // Twin reactive energy cores (where damage is deflected from)
  const coreGlow = isPreview ? 0 : Math.sin(t * 12) * 0.2;
  gfx.fillStyle(phex, 0.7 + coreGlow);
  gfx.fillCircle(-w * 0.05, -w * 0.15, w * 0.08);
  gfx.fillCircle(-w * 0.05, w * 0.15, w * 0.08);

  gfx.fillStyle(0xffffff, 0.9);
  gfx.fillCircle(-w * 0.05, -w * 0.15, w * 0.04);
  gfx.fillCircle(-w * 0.05, w * 0.15, w * 0.04);

  // Reflect V mark (Glowing chevron indicating deflection capability)
  gfx.lineStyle(w * 0.08, silverArmor, 1);
  gfx.beginPath();
  gfx.moveTo(-w * 0.1, -w * 0.3);
  gfx.lineTo(w * 0.1, 0);
  gfx.lineTo(-w * 0.1, w * 0.3);
  gfx.strokePath();

  // Heavy forward armor plating over the barrel mount
  gfx.fillStyle(silverArmor, 1);
  gfx.fillRect(w * 0.15, -w * 0.15, w * 0.15, w * 0.3);
  gfx.lineStyle(2, darkArmor, 0.8);
  gfx.strokeRect(w * 0.15, -w * 0.15, w * 0.15, w * 0.3);

  // Short, thick counter-slug cannon
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.3 - rOff, -w * 0.1, w * 0.25, w * 0.2);

  // Cannon glowing rim
  gfx.fillStyle(phex, 1);
  gfx.fillRect(w * 0.5 - rOff, -w * 0.12, w * 0.05, w * 0.24);
}

// Type 20 — Overcharger: Asymmetrical heavy weapons platform with a massive glowing plasma cannon
export function drawType20(gfx, w, c, pulseC, elapsed, recoil) {
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(40, 45, 50);
  const gunMetal = Phaser.Display.Color.GetColor(90, 95, 105);
  const t = elapsed || 0;
  const isPreview = (elapsed === undefined);
  const kick = isPreview ? 0 : (recoil || 0) * w * 0.15; // standard kick
  const heavyKick = Math.max(0, kick - w * 0.05); // secondary barrel only kicks hard on charged shots

  gfx.clear();

  // Thruster plume
  const plume = isPreview ? 0 : Math.sin(t * 15) * 0.2;
  gfx.fillStyle(phex, 0.6 + plume * 0.2);
  gfx.beginPath();
  gfx.moveTo(-w * 0.35, -w * 0.1);
  gfx.lineTo(-w * (0.6 + plume * 0.2), w * 0.05);
  gfx.lineTo(-w * 0.35, w * 0.2);
  gfx.closePath();
  gfx.fillPath();

  // Asymmetrical Chassis
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.1, -w * 0.25);   // Left nose
  gfx.lineTo(-w * 0.2, -w * 0.35);  // Left wing
  gfx.lineTo(-w * 0.35, -w * 0.2);  // Rear
  gfx.lineTo(-w * 0.35, w * 0.3);   // Rear right
  gfx.lineTo(-w * 0.1, w * 0.4);    // Right wing (bulky side)
  gfx.lineTo(w * 0.2, w * 0.2);     // Right nose
  gfx.closePath();
  gfx.fillPath();
  gfx.lineStyle(2, hex, 0.8);
  gfx.strokePath();

  // Main targeting optics/core
  gfx.fillStyle(phex, 0.8);
  gfx.fillCircle(-w * 0.1, 0, w * 0.1);
  gfx.fillStyle(0xffffff, 0.9);
  gfx.fillCircle(-w * 0.1, 0, w * 0.05);

  // --- Left Side: Standard autocannon ---
  gfx.fillStyle(gunMetal, 1);
  gfx.fillRect(w * 0.05 - kick, -w * 0.22, w * 0.3, w * 0.12);
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.3 - kick, -w * 0.25, w * 0.08, w * 0.18); // Compensator

  // --- Right Side: Massive Plasma Overcharger Cannon ---
  const overchargeGlow = isPreview ? 0 : Math.sin(t * 10) * 0.2;
  const glowHex = Phaser.Display.Color.GetColor(255, 200, 50); // Warning/Plasma orange-gold

  // Cannon housing
  gfx.fillStyle(hex, 1);
  gfx.fillRect(-w * 0.05, w * 0.05, w * 0.35, w * 0.28);

  // Extruding massive barrel
  gfx.fillStyle(gunMetal, 1);
  gfx.fillRect(w * 0.3 - heavyKick, w * 0.08, w * 0.35, w * 0.22);

  // Glowing capacitor coils along the barrel
  gfx.fillStyle(glowHex, 0.7 + overchargeGlow);
  gfx.fillRect(w * 0.35 - heavyKick, w * 0.1, w * 0.05, w * 0.18);
  gfx.fillRect(w * 0.45 - heavyKick, w * 0.1, w * 0.05, w * 0.18);
  gfx.fillRect(w * 0.55 - heavyKick, w * 0.1, w * 0.05, w * 0.18);

  // Muzzle focusing ring
  gfx.lineStyle(3, hex, 1);
  gfx.strokeRect(w * 0.6 - heavyKick, w * 0.05, w * 0.1, w * 0.28);
}

// Type 21 — Vampire: sleek stealth wing with glowing blood reservoir
export function drawType21(gfx, w, c, pulseC, elapsed) {
  gfx.clear();

  // Sleek swept 'V' stealth body
  gfx.fillStyle(colorToHex(c), 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.4, 0);                 // nose
  gfx.lineTo(-w * 0.2, -w * 0.45);        // top wingtip
  gfx.lineTo(-w * 0.4, -w * 0.35);        // top rear
  gfx.lineTo(-w * 0.1, 0);                // inner center
  gfx.lineTo(-w * 0.4, w * 0.35);         // bottom rear
  gfx.lineTo(-w * 0.2, w * 0.45);         // bottom wingtip
  gfx.closePath();
  gfx.fillPath();

  // Forward mandibles (syringes)
  gfx.fillStyle(colorToHex(c), 1);
  gfx.beginPath();
  gfx.moveTo(-w * 0.05, -w * 0.15);
  gfx.lineTo(w * 0.5, -w * 0.05);
  gfx.lineTo(0, -w * 0.05);
  gfx.closePath();
  gfx.fillPath();

  gfx.beginPath();
  gfx.moveTo(-w * 0.05, w * 0.15);
  gfx.lineTo(w * 0.5, w * 0.05);
  gfx.lineTo(0, w * 0.05);
  gfx.closePath();
  gfx.fillPath();

  // Central Blood Reservoir / Core (pulsing heartbeat effect)
  const t = elapsed || 0;
  // Double-beat heartbeat math:
  const beat = (Math.sin(t * 12) + Math.sin(t * 12 + Math.PI / 2) > 0.5) ? 1.3 : 1;
  const phex = colorToHex(pulseC);

  // Outer ambient glow of the blood orb
  gfx.fillStyle(phex, 0.3 * beat);
  gfx.fillCircle(-w * 0.1, 0, w * 0.25 * beat);

  // Inner vivid blood orb
  gfx.fillStyle(phex, 0.9);
  gfx.fillCircle(-w * 0.1, 0, w * 0.15 * beat);

  // White highlight on orb
  gfx.fillStyle(0xffffff, 0.8);
  gfx.fillCircle(-w * 0.1 + w * 0.04, -w * 0.04, w * 0.05 * beat);

  // Energy veins traveling down the mandibles
  gfx.lineStyle(1.5, phex, 0.6 * beat);
  gfx.beginPath();
  gfx.moveTo(-w * 0.1, 0);
  gfx.lineTo(w * 0.45, -w * 0.05);
  gfx.strokePath();

  gfx.beginPath();
  gfx.moveTo(-w * 0.1, 0);
  gfx.lineTo(w * 0.45, w * 0.05);
  gfx.strokePath();
}

// Type 22 — Ninja: Sleek, high-tech stealth assassin with energy kunai blades
export function drawType22(gfx, w, c, pulseC, elapsed) {
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(25, 25, 30);
  const lightMetal = Phaser.Display.Color.GetColor(150, 160, 170);
  const t = elapsed || 0;

  gfx.clear();

  // Dark stealth chassis (split arrowhead/kunai shape)
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.5, 0);          // Sharp piercing tip
  gfx.lineTo(-w * 0.1, -w * 0.35); // Swept back wings
  gfx.lineTo(-w * 0.25, -w * 0.15);
  gfx.lineTo(-w * 0.45, -w * 0.3); // Tail fins
  gfx.lineTo(-w * 0.35, 0);        // Inner core
  gfx.lineTo(-w * 0.45, w * 0.3);
  gfx.lineTo(-w * 0.25, w * 0.15);
  gfx.lineTo(-w * 0.1, w * 0.35);
  gfx.closePath();
  gfx.fillPath();

  // Silver/light metal frame accents
  gfx.lineStyle(2, lightMetal, 0.5);
  gfx.strokePath();

  // Glowing energy edges (plasma blades) along the leading edge
  gfx.lineStyle(3, phex, 0.8 + Math.sin(t * 15) * 0.2);
  gfx.beginPath();
  gfx.moveTo(w * 0.5, 0);
  gfx.lineTo(-w * 0.1, -w * 0.35);
  gfx.strokePath();

  gfx.beginPath();
  gfx.moveTo(w * 0.5, 0);
  gfx.lineTo(-w * 0.1, w * 0.35);
  gfx.strokePath();

  // Team-colored stealth plating inset
  gfx.fillStyle(hex, 0.85);
  gfx.beginPath();
  gfx.moveTo(w * 0.15, 0);
  gfx.lineTo(-w * 0.1, -w * 0.15);
  gfx.lineTo(-w * 0.25, 0);
  gfx.lineTo(-w * 0.1, w * 0.15);
  gfx.closePath();
  gfx.fillPath();

  // Bright dash core (pulses quickly for a nimble feel)
  const corePulse = Math.sin(t * 20);
  gfx.fillStyle(phex, 0.8 + corePulse * 0.2);
  gfx.fillCircle(-w * 0.15, 0, w * 0.08 + corePulse * w * 0.02);
  gfx.fillStyle(0xffffff, 0.9);
  gfx.fillCircle(-w * 0.15, 0, w * 0.04);
}

// Type 23 — Reaver: Heavy industrial buzzsaw drone with independent rotating outer ring
// export function drawType23(gfx, w, c, pulseC, elapsed) {
//   const hex = colorToHex(c);
//   const phex = colorToHex(pulseC);
//   const darkArmor = Phaser.Display.Color.GetColor(30, 35, 40);
//   const silverArmor = Phaser.Display.Color.GetColor(190, 200, 210);
//   const darkMetal = Phaser.Display.Color.GetColor(60, 65, 75);

//   const t = elapsed || 0;
//   const isPreview = (elapsed === undefined);
//   const rotAngle = isPreview ? 0 : elapsed; // This drives the saw rotation!

//   gfx.clear();

//   // 1. Engine Thrust Plume (Stationary, pushing the saw forward)
//   if (!isPreview) {
//     const flick = Math.sin(t * 25) * 0.1;
//     gfx.fillStyle(phex, 0.6 + flick);
//     gfx.beginPath();
//     gfx.moveTo(-w * 0.2, -w * 0.15);
//     gfx.lineTo(-w * (0.6 + flick), 0);
//     gfx.lineTo(-w * 0.2, w * 0.15);
//     gfx.closePath();
//     gfx.fillPath();
//   }

//   // 2. The Spinning Saw Ring (Uses rotAngle)
//   const spikeCount = 8;
//   const innerRingR = w * 0.32;
//   const outerRingR = w * 0.38;

//   // The dark metal gear ring housing the blades
//   gfx.fillStyle(darkMetal, 1);
//   gfx.fillCircle(0, 0, outerRingR);
//   gfx.lineStyle(2, darkArmor, 1);
//   gfx.strokeCircle(0, 0, outerRingR);

//   // The brutal, asymmetrical silver saw teeth
//   gfx.fillStyle(silverArmor, 1);
//   for (let i = 0; i < spikeCount; i++) {
//     const angle = rotAngle + (i * Math.PI * 2) / spikeCount;

//     // Calculate points for an aggressive, directional saw tooth
//     const tipX = Math.cos(angle + 0.1) * w * 0.55;
//     const tipY = Math.sin(angle + 0.1) * w * 0.55;

//     // The "leading" cutting edge (steep)
//     const leftAngle = angle - 0.05;
//     // The "trailing" back edge (sloped)
//     const rightAngle = angle + 0.3;

//     gfx.beginPath();
//     gfx.moveTo(tipX, tipY);
//     gfx.lineTo(Math.cos(leftAngle) * innerRingR, Math.sin(leftAngle) * innerRingR);
//     gfx.lineTo(Math.cos(rightAngle) * innerRingR, Math.sin(rightAngle) * innerRingR);
//     gfx.closePath();
//     gfx.fillPath();

//     // Add a sharp white highlight to the leading cutting edge of each blade
//     gfx.lineStyle(2, 0xffffff, 0.7);
//     gfx.lineBetween(tipX, tipY, Math.cos(leftAngle) * innerRingR, Math.sin(leftAngle) * innerRingR);
//   }

//   // 3. The Stationary Central Hub (Dark Armor base)
//   // Drawn as an octagon to contrast with the circular spinning blade
//   gfx.fillStyle(darkArmor, 1);
//   gfx.beginPath();
//   for (let i = 0; i < 8; i++) {
//     const angle = (i * Math.PI) / 4 + Math.PI / 8; // Offset to stand straight
//     const r = w * 0.3;
//     if (i === 0) gfx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
//     else gfx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
//   }
//   gfx.closePath();
//   gfx.fillPath();

//   // 4. Team-Colored Armored Plating (Cross/X brace holding the hub)
//   gfx.fillStyle(hex, 1);
//   const braceW = w * 0.12;
//   gfx.fillRect(-w * 0.25, -braceW / 2, w * 0.5, braceW); // Horizontal brace
//   gfx.fillRect(-braceW / 2, -w * 0.25, braceW, w * 0.5); // Vertical brace

//   // Bolted rivets on the brace ends
//   gfx.fillStyle(darkArmor, 1);
//   gfx.fillCircle(-w * 0.2, 0, w * 0.03);
//   gfx.fillCircle(w * 0.2, 0, w * 0.03);
//   gfx.fillCircle(0, -w * 0.2, w * 0.03);
//   gfx.fillCircle(0, w * 0.2, w * 0.03);

//   // 5. Central Glowing Volatile Core
//   const corePulse = isPreview ? 0 : Math.sin(t * 15) * 0.2;
//   gfx.fillStyle(phex, 0.7 + corePulse);
//   gfx.fillCircle(0, 0, w * 0.15);
//   gfx.fillStyle(0xffffff, 0.8 + corePulse);
//   gfx.fillCircle(0, 0, w * 0.07);

//   // Inner protective ring around the core
//   gfx.lineStyle(2, silverArmor, 1);
//   gfx.strokeCircle(0, 0, w * 0.15);
// }

// Type 23 — Reaver: Heavy Plasma Grinder with a magnetic spinning hardlight-blade ring
export function drawType23(gfx, w, c, pulseC, elapsed) {
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(25, 30, 35);
  const heavyMetal = Phaser.Display.Color.GetColor(50, 55, 65);

  const t = elapsed || 0;
  const isPreview = (elapsed === undefined);
  // Sped up the base rotation slightly to emphasize the "grinder" feel
  const rotAngle = isPreview ? 0 : elapsed * 1.5;

  gfx.clear();

  // 1. Engine Thrust Plume (Stationary, aggressive forward push)
  if (!isPreview) {
    const flick = Math.sin(t * 30) * 0.15;
    gfx.fillStyle(phex, 0.6 + flick);
    gfx.beginPath();
    gfx.moveTo(-w * 0.25, -w * 0.12);
    gfx.lineTo(-w * (0.65 + flick), 0);
    gfx.lineTo(-w * 0.25, w * 0.12);
    gfx.closePath();
    gfx.fillPath();
  }

  // 2. Asymmetrical Heavy Grinder Chassis (Stationary)
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.1, 0);          // Front center joint holding the ring
  gfx.lineTo(-w * 0.1, -w * 0.35); // Left heavy shoulder
  gfx.lineTo(-w * 0.35, -w * 0.2); // Left rear
  gfx.lineTo(-w * 0.35, w * 0.2);  // Right rear
  gfx.lineTo(-w * 0.1, w * 0.35);  // Right heavy shoulder
  gfx.closePath();
  gfx.fillPath();

  // Team-colored protective shroud/casing over the back half
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(0, 0);
  gfx.lineTo(-w * 0.1, -w * 0.28);
  gfx.lineTo(-w * 0.25, -w * 0.28);
  gfx.lineTo(-w * 0.35, -w * 0.15);
  gfx.lineTo(-w * 0.35, w * 0.15);
  gfx.lineTo(-w * 0.25, w * 0.28);
  gfx.lineTo(-w * 0.1, w * 0.28);
  gfx.closePath();
  gfx.fillPath();
  gfx.lineStyle(2, darkArmor, 0.8);
  gfx.strokePath();

  // 3. The Spinning Magnetic Track
  const ringRadius = w * 0.32;

  gfx.lineStyle(w * 0.08, heavyMetal, 1);
  gfx.beginPath();
  gfx.arc(0, 0, ringRadius, 0, Math.PI * 2);
  gfx.strokePath();

  // 4. Sweeping Plasma Blades (Fixed for Phaser 3 Graphics)
  const bladeCount = 6;
  gfx.fillStyle(phex, 0.85 + (isPreview ? 0 : Math.sin(t * 20) * 0.15));

  for (let i = 0; i < bladeCount; i++) {
    const angle = rotAngle + (i * Math.PI * 2) / bladeCount;

    // Base of the blade on the ring
    const startX = Math.cos(angle - 0.15) * ringRadius;
    const startY = Math.sin(angle - 0.15) * ringRadius;
    const endX = Math.cos(angle + 0.15) * ringRadius;
    const endY = Math.sin(angle + 0.15) * ringRadius;

    // Mid-point elbow to create an angular scythe shape
    const midX = Math.cos(angle) * (ringRadius + w * 0.15);
    const midY = Math.sin(angle) * (ringRadius + w * 0.15);

    // Sweeping tip of the plasma blade
    const tipX = Math.cos(angle + 0.25) * (ringRadius + w * 0.25);
    const tipY = Math.sin(angle + 0.25) * (ringRadius + w * 0.25);

    gfx.beginPath();
    gfx.moveTo(startX, startY);
    gfx.lineTo(midX, midY); // Sweep outward to the elbow
    gfx.lineTo(tipX, tipY); // Slice forward to the tip
    gfx.lineTo(endX, endY); // Return to the trailing edge
    gfx.closePath();
    gfx.fillPath();

    // Intense white-hot leading edge for each plasma blade
    gfx.lineStyle(2, 0xffffff, 0.9);
    gfx.beginPath();
    gfx.moveTo(startX, startY);
    gfx.lineTo(midX, midY);
    gfx.lineTo(tipX, tipY);
    gfx.strokePath();
  }

  // 5. Central Hub / Reactor (Stationary, anchors the magnetic ring)
  gfx.fillStyle(darkArmor, 1);
  gfx.fillCircle(0, 0, w * 0.2);
  gfx.lineStyle(2, hex, 1);
  gfx.strokeCircle(0, 0, w * 0.2);

  // Searing inner core
  const corePulse = isPreview ? 0 : Math.sin(t * 15) * 0.2;
  gfx.fillStyle(phex, 0.7 + corePulse);
  gfx.fillCircle(0, 0, w * 0.12);
  gfx.fillStyle(0xffffff, 0.8 + corePulse);
  gfx.fillCircle(0, 0, w * 0.05);
}

// Type 24 — Warden: Mobile Forcefield Generator (Projects a massive hardlight barrier)
export function drawType24(gfx, w, c, pulseC, elapsed) {
  const t = elapsed || 0;
  const isPreview = (elapsed === undefined);
  gfx.clear();
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(35, 40, 45);
  const silverArmor = Phaser.Display.Color.GetColor(170, 180, 190);

  // General area buff aura (very faint, pulsing)
  const auraPulse = isPreview ? 0 : Math.sin(t * 3) * 0.15;
  gfx.lineStyle(1.5 + auraPulse * 2, phex, 0.15 + auraPulse * 0.5);
  gfx.strokeCircle(0, 0, w * 0.6);

  // Projected front-facing energy barricade
  if (!isPreview) {
    const shieldFlicker = Math.sin(t * 12) * 0.15;

    // Outer hardlight barrier
    gfx.lineStyle(4, phex, 0.7 + shieldFlicker);
    gfx.beginPath();
    gfx.arc(0, 0, w * 0.48, -0.7, 0.7, false);
    gfx.strokePath();

    // Inner secondary hardlight barrier
    gfx.lineStyle(2, phex, 0.4 + shieldFlicker);
    gfx.beginPath();
    gfx.arc(0, 0, w * 0.56, -0.85, 0.85, false);
    gfx.strokePath();

    // Glowing connections from projectors to the barrier
    gfx.lineStyle(1.5, phex, 0.5);
    gfx.lineBetween(w * 0.35, -w * 0.2, w * 0.45, -w * 0.35);
    gfx.lineBetween(w * 0.35, w * 0.2, w * 0.45, w * 0.35);
  }

  // Central heavy reactor block (Dark metal circle)
  gfx.fillStyle(darkArmor, 1);
  gfx.fillCircle(-w * 0.05, 0, w * 0.35);

  // Team Colored Hexagon core
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    const x = -w * 0.05 + Math.cos(angle) * w * 0.28;
    const y = Math.sin(angle) * w * 0.28;
    if (i === 0) gfx.moveTo(x, y);
    else gfx.lineTo(x, y);
  }
  gfx.closePath();
  gfx.fillPath();

  // Silver shielding plates on the top/bottom flanks
  gfx.fillStyle(silverArmor, 1);
  gfx.fillRect(-w * 0.2, -w * 0.35, w * 0.3, w * 0.12); // top plate
  gfx.fillRect(-w * 0.2, w * 0.23, w * 0.3, w * 0.12); // bottom plate

  // Heavy metal rivets on the silver plates
  gfx.fillStyle(darkArmor, 1);
  gfx.fillCircle(-w * 0.1, -w * 0.29, w * 0.03);
  gfx.fillCircle(w * 0.0, -w * 0.29, w * 0.03);
  gfx.fillCircle(-w * 0.1, w * 0.29, w * 0.03);
  gfx.fillCircle(w * 0.0, w * 0.29, w * 0.03);

  // Forward Projector Arms (Silver)
  gfx.fillStyle(silverArmor, 1);
  gfx.fillRect(w * 0.15, -w * 0.25, w * 0.2, w * 0.1); // Top arm
  gfx.fillRect(w * 0.15, w * 0.15, w * 0.2, w * 0.1);  // Bottom arm

  // Projector tips (Glowing)
  const corePulse = isPreview ? 0 : Math.sin(t * 6) * 0.15;
  gfx.fillStyle(phex, 0.9 + corePulse);
  gfx.fillCircle(w * 0.35, -w * 0.2, w * 0.06);
  gfx.fillCircle(w * 0.35, w * 0.2, w * 0.06);

  // Glowing cross / plus sign (Healing/Support motif in center)
  gfx.fillStyle(phex, 0.85 + corePulse);
  gfx.fillRect(-w * 0.2, -w * 0.06, w * 0.3, w * 0.12);
  gfx.fillRect(-w * 0.11, -w * 0.15, w * 0.12, w * 0.3);

  // Inner bright white cross
  gfx.fillStyle(0xffffff, 0.9);
  gfx.fillRect(-w * 0.16, -w * 0.03, w * 0.22, w * 0.06);
  gfx.fillRect(-w * 0.08, -w * 0.11, w * 0.06, w * 0.22);
}

// Type 25 — Storm: Geometric Thunder-Bomber with forward-swept wings and a perfect lightning insignia
export function drawType25(gfx, w, c, pulseC, elapsed) {
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(25, 30, 35);
  const t = elapsed || 0;

  gfx.clear();

  // Smooth pulsing multiplier
  const pulse = Math.sin(t * 8) * 0.15 + 0.85;

  // 1. Sleek Engine Plume
  gfx.fillStyle(phex, 0.5 + pulse * 0.2);
  gfx.beginPath();
  gfx.moveTo(-w * 0.1, -w * 0.1);
  gfx.lineTo(-w * 0.45, 0);
  gfx.lineTo(-w * 0.1, w * 0.1);
  gfx.closePath();
  gfx.fillPath();

  // 2. Base Chassis: Swept-forward Thunder bomber (faces +X to match rotation conventions)
  // Perfectly sharp, defined, symmetrical lines
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.4, 0);          // Sharp targeting nose
  gfx.lineTo(w * 0.05, -w * 0.15); // Inner wings cut
  gfx.lineTo(w * 0.25, -w * 0.35); // Forward-swept wingtip upper
  gfx.lineTo(-w * 0.25, -w * 0.15);// Rear wing slope
  gfx.lineTo(-w * 0.1, 0);         // Engine core exhaust gap
  gfx.lineTo(-w * 0.25, w * 0.15); // Rear wing slope lower
  gfx.lineTo(w * 0.25, w * 0.35);  // Forward-swept wingtip lower
  gfx.lineTo(w * 0.05, w * 0.15);  // Inner wings cut lower
  gfx.closePath();
  gfx.fillPath();
  gfx.lineStyle(2, hex, 0.9);
  gfx.strokePath();

  // 3. Team-Colored Armored Plating layered on top
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.2, 0);          // Inner nose
  gfx.lineTo(0, -w * 0.12);        // Slope up
  gfx.lineTo(w * 0.1, -w * 0.25);  // Plating along the swept wings
  gfx.lineTo(-w * 0.15, -w * 0.1); // Back slope
  gfx.lineTo(0, 0);                // Central joint
  gfx.lineTo(-w * 0.15, w * 0.1);  // Lower back slope
  gfx.lineTo(w * 0.1, w * 0.25);   // Lower plating along swept wings
  gfx.lineTo(0, w * 0.12);         // Slope down
  gfx.closePath();
  gfx.fillPath();

  // 4. Central Crisp Lightning Bolt Insignia (Mathematically aligned to point forward +X)
  gfx.fillStyle(phex, 0.8 + pulse * 0.2);
  gfx.lineStyle(2, 0xffffff, 1); // Brilliant white border

  gfx.beginPath();
  gfx.moveTo(-w * 0.15, w * 0.06);  // Back bottom
  gfx.lineTo(-w * 0.15, -w * 0.06); // Back top
  gfx.lineTo(0, 0);                 // Mid Inner Top (slopes down)
  gfx.lineTo(0, -w * 0.07);         // Mid Outer Top (steps UP)
  gfx.lineTo(w * 0.22, 0);          // Forward Strike Tip
  gfx.lineTo(w * 0.05, w * 0.02);   // Mid Inner Bottom (slopes down back)
  gfx.lineTo(w * 0.05, w * 0.09);   // Mid Outer Bottom (steps DOWN)
  gfx.closePath();

  gfx.fillPath();
  gfx.strokePath();
}

// Type 26 — Quad: Heavy weapons gunship with 4 rapid-fire rattling autocannons
export function drawType26(gfx, w, c, pulseC, elapsed, recoil) {
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(35, 35, 40);
  const gunMetal = Phaser.Display.Color.GetColor(80, 85, 95);
  const t = elapsed || 0;

  // Random jitter for the crazy bullet-hose recoil effect
  const isFiring = (recoil || 0) > 0.1;
  const kick = isFiring ? (Math.random() - 0.5) * w * 0.1 : 0;
  const kickY = isFiring ? (Math.random() - 0.5) * w * 0.04 : 0;

  gfx.clear();

  // Engine exhaust flame
  const flame = Math.sin(t * 30);
  gfx.fillStyle(phex, 0.5 + flame * 0.2);
  gfx.beginPath();
  gfx.moveTo(-w * 0.25, -w * 0.15);
  gfx.lineTo(-w * (0.5 + flame * 0.1), 0);
  gfx.lineTo(-w * 0.25, w * 0.15);
  gfx.closePath();
  gfx.fillPath();

  // Primary Heavy Hull (Boxy, heavily armored gunship shape)
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.15, 0);          // Stubby nose
  gfx.lineTo(0, -w * 0.25);         // Inner wings
  gfx.lineTo(-w * 0.1, -w * 0.4);   // Outer wings
  gfx.lineTo(-w * 0.35, -w * 0.4);  // Wing backs
  gfx.lineTo(-w * 0.25, -w * 0.15); // Core tail
  gfx.lineTo(-w * 0.25, w * 0.15);
  gfx.lineTo(-w * 0.35, w * 0.4);
  gfx.lineTo(-w * 0.1, w * 0.4);
  gfx.lineTo(0, w * 0.25);
  gfx.closePath();
  gfx.fillPath();

  // Twin Heavy Ammo Drums on the wings
  gfx.fillStyle(hex, 1);
  gfx.fillRoundedRect(-w * 0.2, -w * 0.38, w * 0.22, w * 0.18, w * 0.05);
  gfx.fillRoundedRect(-w * 0.2, w * 0.2, w * 0.22, w * 0.18, w * 0.05);

  // Central command bridge + core indicator
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.05, 0);
  gfx.lineTo(-w * 0.1, -w * 0.15);
  gfx.lineTo(-w * 0.2, 0);
  gfx.lineTo(-w * 0.1, w * 0.15);
  gfx.closePath();
  gfx.fillPath();

  gfx.fillStyle(phex, 0.8 + (isFiring ? 0.2 : 0));
  gfx.fillCircle(-w * 0.05, 0, w * 0.08);

  // 4 Heavy Autocannon Barrels (2 on each wing)
  // They vibrate wildly when the ship is firing due to high fire rate
  gfx.fillStyle(gunMetal, 1);

  // Outer left
  gfx.fillRect(-w * 0.1 - kick, -w * 0.32 + kickY, w * 0.55, w * 0.06);
  // Inner left
  gfx.fillRect(0 - kick, -w * 0.22 - kickY, w * 0.45, w * 0.06);

  // Inner right
  gfx.fillRect(0 - kick, w * 0.16 + kickY, w * 0.45, w * 0.06);
  // Outer right
  gfx.fillRect(-w * 0.1 - kick, w * 0.26 - kickY, w * 0.55, w * 0.06);

  // Muzzle flashes popping randomly when firing
  if (isFiring) {
    gfx.fillStyle(0xffffaa, 0.7 + Math.random() * 0.3);
    const flashSize = w * 0.08;
    if (Math.random() > 0.4) gfx.fillCircle(w * 0.45 - kick, -w * 0.29 + kickY, flashSize);
    if (Math.random() > 0.4) gfx.fillCircle(w * 0.45 - kick, -w * 0.19 - kickY, flashSize);
    if (Math.random() > 0.4) gfx.fillCircle(w * 0.45 - kick, w * 0.19 + kickY, flashSize);
    if (Math.random() > 0.4) gfx.fillCircle(w * 0.45 - kick, w * 0.29 - kickY, flashSize);
  }
}

// Type 27 — Disruptor: octagonal body with EMP rings and V-shaped antenna
export function drawType27(gfx, w, c, pulseC, elapsed, recoil) {
  const rOff = (recoil || 0) * w * 0.12;
  const t = elapsed || 0;
  const isPreview = (elapsed === undefined);
  gfx.clear();

  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(30, 35, 40);
  const silverArmor = Phaser.Display.Color.GetColor(170, 180, 190);

  // 1. Engine exhaust / hover glow
  if (!isPreview) {
    const flick = Math.sin(t * 15) * 0.15;
    gfx.fillStyle(phex, 0.4 + flick);
    gfx.fillCircle(-w * 0.35, 0, w * 0.15);
    gfx.fillStyle(phex, 0.2 + flick);
    gfx.fillCircle(-w * 0.45, 0, w * 0.2);
  }

  // 2. Base Chassis: Dark Armor Octagonal rear housing
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(-w * 0.4, -w * 0.15);
  gfx.lineTo(-w * 0.25, -w * 0.3);
  gfx.lineTo(w * 0.05, -w * 0.3);
  gfx.lineTo(w * 0.15, -w * 0.15);
  gfx.lineTo(w * 0.15, w * 0.15);
  gfx.lineTo(w * 0.05, w * 0.3);
  gfx.lineTo(-w * 0.25, w * 0.3);
  gfx.lineTo(-w * 0.4, w * 0.15);
  gfx.closePath();
  gfx.fillPath();

  // 3. Team-Colored Armor Plating (Layered on top)
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(-w * 0.25, -w * 0.2);
  gfx.lineTo(0, -w * 0.25);
  gfx.lineTo(w * 0.05, -w * 0.1);
  gfx.lineTo(-w * 0.1, 0);       // Cut inwards to reveal core
  gfx.lineTo(w * 0.05, w * 0.1);
  gfx.lineTo(0, w * 0.25);
  gfx.lineTo(-w * 0.25, w * 0.2);
  gfx.lineTo(-w * 0.35, 0);      // Cut inwards at the back
  gfx.closePath();
  gfx.fillPath();
  gfx.lineStyle(2, darkArmor, 0.6);
  gfx.strokePath();

  // 4. V-Shaped Antenna Prongs (Structural Silver Base)
  gfx.fillStyle(silverArmor, 1);
  // Upper prong
  gfx.beginPath();
  gfx.moveTo(-w * 0.05 - rOff, -w * 0.1);
  gfx.lineTo(w * 0.5 - rOff, -w * 0.35);
  gfx.lineTo(w * 0.55 - rOff, -w * 0.25);
  gfx.lineTo(w * 0.1 - rOff, -w * 0.05);
  gfx.closePath();
  gfx.fillPath();
  // Lower prong
  gfx.beginPath();
  gfx.moveTo(-w * 0.05 - rOff, w * 0.1);
  gfx.lineTo(w * 0.5 - rOff, w * 0.35);
  gfx.lineTo(w * 0.55 - rOff, w * 0.25);
  gfx.lineTo(w * 0.1 - rOff, w * 0.05);
  gfx.closePath();
  gfx.fillPath();

  // Conductive Dark Rails inside the prongs
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath(); // Upper rail
  gfx.moveTo(w * 0.1 - rOff, -w * 0.08);
  gfx.lineTo(w * 0.5 - rOff, -w * 0.28);
  gfx.lineTo(w * 0.5 - rOff, -w * 0.25);
  gfx.lineTo(w * 0.15 - rOff, -w * 0.05);
  gfx.closePath();
  gfx.fillPath();

  gfx.beginPath(); // Lower rail
  gfx.moveTo(w * 0.1 - rOff, w * 0.08);
  gfx.lineTo(w * 0.5 - rOff, w * 0.28);
  gfx.lineTo(w * 0.5 - rOff, w * 0.25);
  gfx.lineTo(w * 0.15 - rOff, w * 0.05);
  gfx.closePath();
  gfx.fillPath();

  // 5. Core Energy Orb (Pulsing EMP source)
  const corePulse = isPreview ? 0 : Math.sin(t * 8) * 0.2;
  gfx.fillStyle(phex, 0.7 + corePulse);
  gfx.fillCircle(-w * 0.1, 0, w * 0.14);
  gfx.fillStyle(0xffffff, 0.8 + corePulse);
  gfx.fillCircle(-w * 0.1, 0, w * 0.06);

  // 6. Expanding EMP Wave & Static Arcs
  if (!isPreview) {
    // Expanding ring
    const wave = (t * 2) % 1; // Loops from 0 to 1
    gfx.lineStyle(2, phex, (1 - wave) * 0.8);
    gfx.strokeCircle(-w * 0.1, 0, w * 0.14 + wave * w * 0.4);

    // Erratic static arcs between the prongs
    if (Math.sin(t * 15) > -0.2) {
      gfx.lineStyle(2, phex, 0.6 + Math.random() * 0.4);
      gfx.beginPath();

      const startX = w * 0.5 - rOff;
      const startY = -w * 0.28;
      const endX = w * 0.5 - rOff;
      const endY = w * 0.28;

      gfx.moveTo(startX, startY);

      // Jittered midpoints
      const midX1 = w * 0.35 - rOff + Math.random() * w * 0.15;
      const midY1 = -w * 0.1;
      const midX2 = w * 0.4 - rOff + Math.random() * w * 0.15;
      const midY2 = w * 0.1;

      gfx.lineTo(midX1, midY1);
      gfx.lineTo(midX2, midY2);
      gfx.lineTo(endX, endY);
      gfx.strokePath();
    }
  }
}

// Type 28: Turret — hexagonal base with prominent barrel and heavy tripod
export function drawType28(gfx, w, c, pulseC, elapsed, recoil) {
  const rOff = (recoil || 0) * w * 0.15;
  const t = elapsed || 0;
  gfx.clear();

  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(35, 40, 45);
  const silverMetal = Phaser.Display.Color.GetColor(150, 160, 170);

  // 1. Heavy Tripod Legs (Drawn first so they sit underneath the turret)
  gfx.lineStyle(w * 0.08, darkArmor, 1);
  for (let i = 0; i < 3; i++) {
    // Rotated so one leg is straight back (PI) and two straddle the front barrel
    const angle = Math.PI / 3 + (i * Math.PI * 2) / 3;
    const startX = Math.cos(angle) * w * 0.2;
    const startY = Math.sin(angle) * w * 0.2;
    const endX = Math.cos(angle) * w * 0.55;
    const endY = Math.sin(angle) * w * 0.55;

    gfx.beginPath();
    gfx.moveTo(startX, startY);
    gfx.lineTo(endX, endY);
    gfx.strokePath();

    // Silver bolted feet pads
    gfx.fillStyle(silverMetal, 1);
    gfx.fillCircle(endX, endY, w * 0.08);
    gfx.fillStyle(darkArmor, 1);
    gfx.fillCircle(endX, endY, w * 0.04);
  }

  // 2. Main Barrel (Drawn under the main chassis hub)
  // Thick base housing
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.1 - rOff, -w * 0.14, w * 0.4, w * 0.28);
  gfx.lineStyle(2, hex, 0.8);
  gfx.strokeRect(w * 0.1 - rOff, -w * 0.14, w * 0.4, w * 0.28);

  // Silver muzzle brake / tip
  gfx.fillStyle(silverMetal, 1);
  gfx.fillRect(w * 0.5 - rOff, -w * 0.1, w * 0.15, w * 0.2);

  // Glowing inner barrel vent
  gfx.fillStyle(phex, 0.8 + Math.sin(t * 10) * 0.2);
  gfx.fillRect(w * 0.2 - rOff, -w * 0.04, w * 0.25, w * 0.08);

  // 3. Hexagonal Base Chassis
  // Dark armor outer rim
  const rOuter = w * 0.45;
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI / 6 + (i * Math.PI) / 3;
    const px = Math.cos(angle) * rOuter;
    const py = Math.sin(angle) * rOuter;
    if (i === 0) gfx.moveTo(px, py);
    else gfx.lineTo(px, py);
  }
  gfx.closePath();
  gfx.fillPath();

  // Team-colored inner armor plate
  const rInner = w * 0.35;
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI / 6 + (i * Math.PI) / 3;
    const px = Math.cos(angle) * rInner;
    const py = Math.sin(angle) * rInner;
    if (i === 0) gfx.moveTo(px, py);
    else gfx.lineTo(px, py);
  }
  gfx.closePath();
  gfx.fillPath();

  // 4. Central Glowing Core
  const rCore = w * 0.22;
  const corePulse = (Math.sin(t * 8) + 1) * 0.5;
  gfx.fillStyle(phex, 0.6 + corePulse * 0.4);
  gfx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI / 6 + (i * Math.PI) / 3;
    const px = Math.cos(angle) * rCore;
    const py = Math.sin(angle) * rCore;
    if (i === 0) gfx.moveTo(px, py);
    else gfx.lineTo(px, py);
  }
  gfx.closePath();
  gfx.fillPath();

  // Bright center lens
  gfx.fillStyle(0xffffff, 0.8);
  gfx.fillCircle(0, 0, w * 0.1);
  gfx.lineStyle(2, darkArmor, 0.8);
  gfx.strokeCircle(0, 0, w * 0.1);
}

// Type 29: Colossus — massive armored bruiser with layered shoulder plates and heavy slugger
export function drawType29(gfx, w, c, pulseC, elapsed, recoil) {
  const rOff = (recoil || 0) * w * 0.15; // High recoil for a heavy weapon
  const t = elapsed || 0;
  const isPreview = (elapsed === undefined);
  gfx.clear();

  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(35, 40, 45);
  const silverArmor = Phaser.Display.Color.GetColor(160, 170, 180);

  // Realistic, contained heavy thruster exhaust
  if (!isPreview) {
    const flick1 = Math.sin(t * 20) * 0.05;
    const flick2 = Math.cos(t * 30) * 0.05;

    // Outer wide thrust (Soft glow)
    gfx.fillStyle(phex, 0.3 + flick1);
    gfx.beginPath();
    gfx.moveTo(-w * 0.4, -w * 0.15);
    gfx.lineTo(-w * (0.55 + flick1), -w * 0.08);
    gfx.lineTo(-w * (0.6 + flick2), 0); // Tip
    gfx.lineTo(-w * (0.55 + flick1), w * 0.08);
    gfx.lineTo(-w * 0.4, w * 0.15);
    gfx.closePath();
    gfx.fillPath();

    // Inner bright thrust (Sharper)
    gfx.fillStyle(phex, 0.6 + flick2);
    gfx.beginPath();
    gfx.moveTo(-w * 0.4, -w * 0.08);
    gfx.lineTo(-w * (0.48 + flick2), -w * 0.04);
    gfx.lineTo(-w * (0.52 + flick1), 0);
    gfx.lineTo(-w * (0.48 + flick2), w * 0.04);
    gfx.lineTo(-w * 0.4, w * 0.08);
    gfx.closePath();
    gfx.fillPath();

    // White-hot ignition core
    gfx.fillStyle(0xffffff, 0.8 + flick1);
    gfx.beginPath();
    gfx.moveTo(-w * 0.4, -w * 0.04);
    gfx.lineTo(-w * (0.44 + flick2), 0);
    gfx.lineTo(-w * 0.4, w * 0.04);
    gfx.closePath();
    gfx.fillPath();
  }

  // Base Chassis: Massive dark armor block (Octagonal)
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.2, -w * 0.25);
  gfx.lineTo(0, -w * 0.4);
  gfx.lineTo(-w * 0.35, -w * 0.4);
  gfx.lineTo(-w * 0.45, -w * 0.15);
  gfx.lineTo(-w * 0.45, w * 0.15);
  gfx.lineTo(-w * 0.35, w * 0.4);
  gfx.lineTo(0, w * 0.4);
  gfx.lineTo(w * 0.2, w * 0.25);
  gfx.closePath();
  gfx.fillPath();

  // Team-colored heavy Shoulder Pauldrons
  gfx.fillStyle(hex, 1);

  // Top Pauldron
  gfx.beginPath();
  gfx.moveTo(w * 0.15, -w * 0.2);
  gfx.lineTo(-w * 0.1, -w * 0.48);
  gfx.lineTo(-w * 0.35, -w * 0.4);
  gfx.lineTo(-w * 0.2, -w * 0.15);
  gfx.closePath();
  gfx.fillPath();
  gfx.lineStyle(2, darkArmor, 0.6);
  gfx.strokePath();

  // Bottom Pauldron
  gfx.beginPath();
  gfx.moveTo(w * 0.15, w * 0.2);
  gfx.lineTo(-w * 0.1, w * 0.48);
  gfx.lineTo(-w * 0.35, w * 0.4);
  gfx.lineTo(-w * 0.2, w * 0.15);
  gfx.closePath();
  gfx.fillPath();
  gfx.strokePath();

  // Silver heavy reinforcing clamps over the shoulders
  gfx.fillStyle(silverArmor, 1);
  gfx.fillRect(-w * 0.15, -w * 0.45, w * 0.1, w * 0.15);
  gfx.fillRect(-w * 0.15, w * 0.3, w * 0.1, w * 0.15);

  // Central Core (Pulsing reactor)
  gfx.fillStyle(phex, 0.8 + Math.sin(t * 8) * 0.2);
  gfx.fillCircle(-w * 0.1, 0, w * 0.18);
  gfx.fillStyle(0xffffff, 0.6);
  gfx.fillCircle(-w * 0.1, 0, w * 0.08);

  // Short, extremely thick slugger barrel (recoils inward)
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.1 - rOff, -w * 0.18, w * 0.35, w * 0.36); // Thick housing
  gfx.lineStyle(2, hex, 0.8);
  gfx.strokeRect(w * 0.1 - rOff, -w * 0.18, w * 0.35, w * 0.36);

  // Silver Muzzle piece
  gfx.fillStyle(silverArmor, 1);
  gfx.fillRect(w * 0.45 - rOff, -w * 0.14, w * 0.1, w * 0.28);

  // Glowing energy vent cut into the side of the barrel
  gfx.fillStyle(phex, 0.8);
  gfx.fillRect(w * 0.2 - rOff, -w * 0.05, w * 0.2, w * 0.1);
}

// Type 30: Railgun — High-tech split-prong magnetic accelerator with charge indicator
function drawType30(gfx, w, c, pulseC, elapsed, recoil, cdRatio) {
  const rOff = (recoil || 0) * w * 0.25;
  const t = elapsed || 0;
  // cdRatio goes from 1 (just fired) to 0 (ready). Unpassed arguments evaluate to 0, implying ready.
  const chargePct = 1 - (cdRatio || 0);
  gfx.clear();
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkMetal = Phaser.Display.Color.GetColor(25, 30, 40);
  const lightMetal = Phaser.Display.Color.GetColor(120, 130, 145);

  // Engine exhaust / rear detailing
  gfx.fillStyle(darkMetal, 1);
  gfx.fillRoundedRect(-w * 0.6, -w * 0.15, w * 0.3, w * 0.3, w * 0.05);

  // Main chassis - swept back high-tech body
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.2, 0);
  gfx.lineTo(0, -w * 0.35);
  gfx.lineTo(-w * 0.4, -w * 0.15);
  gfx.lineTo(-w * 0.5, 0);
  gfx.lineTo(-w * 0.4, w * 0.15);
  gfx.lineTo(0, w * 0.35);
  gfx.closePath();
  gfx.fillPath();

  // Chassis panel lines
  gfx.lineStyle(1.5, darkMetal, 0.6);
  gfx.lineBetween(-w * 0.4, 0, w * 0.2, 0);
  gfx.lineBetween(0, -w * 0.35, -w * 0.2, 0);
  gfx.lineBetween(0, w * 0.35, -w * 0.2, 0);

  // Magnetic Accelerator Rails (The "Railgun" prongs)
  // They extend far forward and recoil back upon firing
  gfx.fillStyle(lightMetal, 1);

  // Top prong
  gfx.beginPath();
  gfx.moveTo(w * 0.1 - rOff, -w * 0.15);
  gfx.lineTo(w * 0.8 - rOff, -w * 0.1);
  gfx.lineTo(w * 0.8 - rOff, -w * 0.04);
  gfx.lineTo(w * 0.1 - rOff, -w * 0.05);
  gfx.closePath();
  gfx.fillPath();

  // Bottom prong
  gfx.beginPath();
  gfx.moveTo(w * 0.1 - rOff, w * 0.15);
  gfx.lineTo(w * 0.8 - rOff, w * 0.1);
  gfx.lineTo(w * 0.8 - rOff, w * 0.04);
  gfx.lineTo(w * 0.1 - rOff, w * 0.05);
  gfx.closePath();
  gfx.fillPath();

  // Draw magnetic coils / vents along the prongs
  gfx.lineStyle(2, darkMetal, 0.8);
  for (let i = 0.2; i <= 0.7; i += 0.1) {
    gfx.lineBetween(w * i - rOff, -w * 0.14, w * i - rOff, -w * 0.04);
    gfx.lineBetween(w * i - rOff, w * 0.14, w * i - rOff, w * 0.04);
  }

  // Internal Energy Reservoir on the main body
  gfx.lineStyle(2, darkMetal, 1);
  gfx.strokeRect(-w * 0.3, -w * 0.05, w * 0.3, w * 0.1);
  gfx.fillStyle(phex, 0.3 + chargePct * 0.5);
  gfx.fillRect(-w * 0.3 + 2, -w * 0.05 + 2, (w * 0.3 - 4) * chargePct, w * 0.1 - 4);

  // Dynamic Charge Indicator Core (Between the rails)
  if (chargePct > 0.1) {
    const chargePulse = (Math.sin(t * 15 * chargePct) + 1) * 0.5;

    // Core grows with charge and moves down the barrel
    const coreRadius = w * 0.05 * chargePct + (chargePct >= 0.98 ? chargePulse * w * 0.03 : 0);
    const coreX = w * 0.15 + (w * 0.6 * chargePct) - rOff;

    // Outer glow
    gfx.fillStyle(phex, 0.3 + chargePct * 0.4);
    gfx.fillCircle(coreX, 0, coreRadius * 2);

    // Inner bright core
    gfx.fillStyle(0xffffff, 0.6 + chargePct * 0.4);
    gfx.fillCircle(coreX, 0, coreRadius);

    // Energy arcs connecting rails to core as it gets close to full
    if (chargePct > 0.5) {
      gfx.lineStyle(1.5, phex, chargePct * 0.8);
      gfx.beginPath();
      gfx.moveTo(coreX, 0);
      gfx.lineTo(coreX - w * 0.05, -w * 0.08); // Arcs to top rail
      gfx.moveTo(coreX, 0);
      gfx.lineTo(coreX - w * 0.05, w * 0.08);  // Arcs to bot rail
      gfx.strokePath();
    }

    // Fully charged: show targeting lasers/sparks at the tip
    if (chargePct >= 0.98) {
      gfx.lineStyle(2, phex, 0.6 + chargePulse * 0.4);
      gfx.lineBetween(w * 0.8 - rOff, -w * 0.07, w * 0.95 - rOff, 0);
      gfx.lineBetween(w * 0.8 - rOff, w * 0.07, w * 0.95 - rOff, 0);
    }
  }
}

// Type 31 — Poison: High-tech biohazard chemical sprayer with an exposed toxic tank
export function drawType31(gfx, w, c, pulseC, elapsed, recoil) {
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(40, 40, 40);
  const armorHex = Phaser.Display.Color.GetColor(225, 225, 225);
  const t = elapsed || 0;
  const isPreview = (elapsed === undefined);
  const rOff = (recoil || 0) * w * 0.1;
  gfx.clear();

  // Engine exhaust / propulsion (toxic gas trail)
  if (!isPreview) {
    const flick = Math.sin(t * 10) * 0.2;
    // Toxic gas propulsion puff
    gfx.fillStyle(phex, 0.4 + flick);
    gfx.fillCircle(-w * 0.4, 0, w * 0.15);
    gfx.fillStyle(phex, 0.2 + flick);
    gfx.fillCircle(-w * 0.5, 0 + Math.sin(t * 20) * w * 0.05, w * 0.2);
  }

  // Heavy armored chassis / vial cage (Dark Armor)
  // Two heavy bracing arms holding the fluid tank
  gfx.fillStyle(darkArmor, 1);
  // Top arm
  gfx.beginPath();
  gfx.moveTo(-w * 0.35, -w * 0.1);
  gfx.lineTo(-w * 0.25, -w * 0.3);
  gfx.lineTo(w * 0.1, -w * 0.3);
  gfx.lineTo(w * 0.2, -w * 0.1);
  gfx.closePath();
  gfx.fillPath();
  // Bottom arm
  gfx.beginPath();
  gfx.moveTo(-w * 0.35, w * 0.1);
  gfx.lineTo(-w * 0.25, w * 0.3);
  gfx.lineTo(w * 0.1, w * 0.3);
  gfx.lineTo(w * 0.2, w * 0.1);
  gfx.closePath();
  gfx.fillPath();

  // Rear end cap
  gfx.fillRect(-w * 0.4, -w * 0.2, w * 0.15, w * 0.4);

  // Toxic fluid tank (Center exposed "Glass" cylinder)
  gfx.fillStyle(Phaser.Display.Color.GetColor(20, 30, 25), 0.8); // dark tinted glass back
  gfx.fillRect(-w * 0.3, -w * 0.2, w * 0.5, w * 0.4);

  // The fluid itself (Pulsing, bubbling)
  const fluidLevel = 0.8 + Math.sin(t * 8) * 0.1;
  gfx.fillStyle(phex, 0.7 + Math.sin(t * 12) * 0.2);
  gfx.fillRect(-w * 0.25, -w * 0.15, w * 0.4 * fluidLevel, w * 0.3);

  // Bubbles inside the tank
  if (!isPreview) {
    gfx.fillStyle(0xffffff, 0.6);
    const b1x = -w * 0.15 + (Math.sin(t * 22) * w * 0.1);
    const b1y = -w * 0.05 + (Math.cos(t * 14) * w * 0.05);
    gfx.fillCircle(b1x, b1y, w * 0.03);

    const b2x = -w * 0.05 + (Math.cos(t * 18) * w * 0.1);
    const b2y = w * 0.05 + (Math.sin(t * 26) * w * 0.05);
    gfx.fillCircle(b2x, b2y, w * 0.02);
  }

  // Tank glass reflections
  gfx.lineStyle(2, 0xffffff, 0.2);
  gfx.lineBetween(-w * 0.25, -w * 0.1, w * 0.15, -w * 0.1);

  // Side reinforcing armor plates (Team Colored)
  gfx.fillStyle(hex, 1);
  // Top plate
  gfx.beginPath();
  gfx.moveTo(-w * 0.1, -w * 0.35);
  gfx.lineTo(0, -w * 0.45);
  gfx.lineTo(w * 0.1, -w * 0.35);
  gfx.closePath();
  gfx.fillPath();
  // Bottom plate
  gfx.beginPath();
  gfx.moveTo(-w * 0.1, w * 0.35);
  gfx.lineTo(0, w * 0.45);
  gfx.lineTo(w * 0.1, w * 0.35);
  gfx.closePath();
  gfx.fillPath();

  // Low profile white armor front nozzle housing
  gfx.fillStyle(armorHex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.15, -w * 0.25);
  gfx.lineTo(w * 0.35, -w * 0.1);
  gfx.lineTo(w * 0.35, w * 0.1);
  gfx.lineTo(w * 0.15, w * 0.25);
  gfx.closePath();
  gfx.fillPath();

  // Needle/injector barrel (Recoils significantly)
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.25 - rOff, -w * 0.04, w * 0.35, w * 0.08);
  gfx.lineStyle(1.5, phex, 0.8);
  gfx.strokeRect(w * 0.25 - rOff, -w * 0.04, w * 0.35, w * 0.08);

  // Toxic needle tip
  gfx.fillStyle(phex, 0.9);
  gfx.beginPath();
  gfx.moveTo(w * 0.6 - rOff, -w * 0.04);
  gfx.lineTo(w * 0.7 - rOff, 0);
  gfx.lineTo(w * 0.6 - rOff, w * 0.04);
  gfx.closePath();
  gfx.fillPath();

  // Toxic biohazard insignia (Small, overlaid on rear cap)
  gfx.fillStyle(phex, 0.8);
  gfx.fillCircle(-w * 0.32, -w * 0.08, w * 0.04);
  gfx.fillCircle(-w * 0.32, w * 0.08, w * 0.04);
  gfx.fillCircle(-w * 0.24, 0, w * 0.04);

  // Dripping fluid from needle (animated)
  if (!isPreview) {
    const drip = (t * 2) % 1;
    gfx.fillStyle(phex, 0.8 - drip * 0.5);
    gfx.fillCircle(w * 0.65 - rOff, w * 0.02 + drip * w * 0.2, w * 0.04);
  }
}

// Type 32 — Spike: Heavy armored spike-layer / minelayer hover tank
function drawType32(gfx, w, c, pulseC, elapsed, recoil) {
  const rOff = (recoil || 0) * w * 0.08;
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(35, 40, 45);
  const gunMetal = Phaser.Display.Color.GetColor(70, 75, 85);
  const t = elapsed || 0;

  gfx.clear();

  // Engine hovering glow (affects X position now)
  const hover = Math.sin(t * 10) * w * 0.05;

  // Track / Hover pontoons (Top and Bottom now)
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(-w * 0.35 + hover * 0.5, -w * 0.3, w * 0.7, w * 0.15); // Top pontoon
  gfx.fillRect(-w * 0.35 + hover * 0.5, w * 0.15, w * 0.7, w * 0.15); // Bottom pontoon

  // Pontoons armor detailing
  gfx.lineStyle(2, hex, 0.8);
  gfx.strokeRect(-w * 0.35 + hover * 0.5, -w * 0.3, w * 0.7, w * 0.15);
  gfx.strokeRect(-w * 0.35 + hover * 0.5, w * 0.15, w * 0.7, w * 0.15);

  // Central chassis block
  gfx.fillStyle(gunMetal, 1);
  gfx.beginPath();
  gfx.moveTo(-w * 0.25, w * 0.2);
  gfx.lineTo(-w * 0.25, -w * 0.2);
  gfx.lineTo(0, -w * 0.25);
  gfx.lineTo(w * 0.3, -w * 0.15);
  gfx.lineTo(w * 0.3, w * 0.15);
  gfx.lineTo(0, w * 0.25);
  gfx.closePath();
  gfx.fillPath();
  gfx.strokePath();

  // Payload bay (Exposed drop chute at the rear)
  gfx.fillStyle(0x111111, 1);
  gfx.fillRect(-w * 0.2, -w * 0.12, w * 0.2, w * 0.24);

  // Glowing spikes loaded in the chute
  const pulse = Math.sin(t * 8) * 0.2;
  gfx.fillStyle(phex, 0.8 + pulse);
  gfx.fillCircle(-w * 0.1, 0, w * 0.06);
  gfx.fillCircle(-w * 0.04, w * 0.06, w * 0.04);
  gfx.fillCircle(-w * 0.04, -w * 0.06, w * 0.04);

  // Front defensive shield/bumper
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.2, w * 0.25);
  gfx.lineTo(w * 0.2, -w * 0.25);
  gfx.lineTo(w * 0.35, -w * 0.15);
  gfx.lineTo(w * 0.35, w * 0.15);
  gfx.closePath();
  gfx.fillPath();

  // Short, heavy defense blaster barrel
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.25 - rOff, -w * 0.06, w * 0.2, w * 0.12);
  gfx.lineStyle(2, phex, 1);
  gfx.strokeRect(w * 0.25 - rOff, -w * 0.06, w * 0.2, w * 0.12);
}

// Type 33 — Revenant: Floating ceramic monolith/obelisk with telekinetic phantom blades
function drawType33(gfx, w, c, pulseC, elapsed, recoil) {
  const rOff = (recoil || 0) * w * 0.15;
  const t = elapsed || 0;
  gfx.clear();
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const armorHex = Phaser.Display.Color.GetColor(230, 235, 245); // Sleek white/grey ceramic
  const darkArmor = Phaser.Display.Color.GetColor(100, 110, 125);

  // Ethereal phantom aura pulsing around the chassis (centered to match bone armor ring)
  const auraHex = Phaser.Display.Color.GetColor(40, 0, 70);
  const pulseScale = Math.sin(t * 5) * 0.15;
  gfx.fillStyle(auraHex, 0.4);
  gfx.fillCircle(0, 0, w * (0.6 + pulseScale));
  gfx.fillStyle(auraHex, 0.3);
  gfx.fillCircle(-w * 0.15, 0, w * (0.3 - pulseScale));

  // Main Chassis: Floating Ceramic Monolith / Tombstone (sleek and abstract)
  gfx.fillStyle(armorHex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.25, 0);          // Front point
  gfx.lineTo(w * 0.05, -w * 0.35);  // Top shoulder
  gfx.lineTo(-w * 0.35, -w * 0.25); // Top back
  gfx.lineTo(-w * 0.45, 0);         // Back point
  gfx.lineTo(-w * 0.35, w * 0.25);  // Bottom back
  gfx.lineTo(w * 0.05, w * 0.35);   // Bottom shoulder
  gfx.closePath();
  gfx.fillPath();

  // Chassis Detailing (Panel gaps and tech lines)
  gfx.lineStyle(2, darkArmor, 0.5);
  gfx.lineBetween(w * 0.25, 0, -w * 0.45, 0); // Centerline seam
  gfx.lineBetween(w * 0.05, -w * 0.35, -w * 0.15, 0); // Diagonal bevel
  gfx.lineBetween(w * 0.05, w * 0.35, -w * 0.15, 0);

  // Dark matter core exposed in the center (where the phantom lives)
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.05, 0);
  gfx.lineTo(-w * 0.1, -w * 0.15);
  gfx.lineTo(-w * 0.3, 0);
  gfx.lineTo(-w * 0.1, w * 0.15);
  gfx.closePath();
  gfx.fillPath();

  // The glowing "Eye" inside the core
  gfx.fillStyle(phex, 0.8 + Math.sin(t * 8) * 0.2);
  gfx.fillCircle(-w * 0.1, 0, w * 0.08);

  // Floating Telekinetic Energy Blades (Replaces attached arms)
  // They orbit/hover and thrust forward during recoil

  // Upper floating blade
  gfx.fillStyle(phex, 0.7);
  gfx.beginPath();
  gfx.moveTo(w * 0.1 - rOff, -w * 0.25); // Base of blade
  gfx.lineTo(w * 0.6 - rOff, -w * 0.15); // Stabbing tip
  gfx.lineTo(w * 0.25 - rOff, -w * 0.1); // Inner barb
  gfx.closePath();
  gfx.fillPath();
  gfx.lineStyle(1.5, 0xffffff, 0.9);
  gfx.lineBetween(w * 0.1 - rOff, -w * 0.25, w * 0.6 - rOff, -w * 0.15);

  // Lower floating blade
  gfx.fillStyle(phex, 0.7);
  gfx.beginPath();
  gfx.moveTo(w * 0.1 - rOff, w * 0.25);
  gfx.lineTo(w * 0.6 - rOff, w * 0.15);
  gfx.lineTo(w * 0.25 - rOff, w * 0.1);
  gfx.closePath();
  gfx.fillPath();
  gfx.lineStyle(1.5, 0xffffff, 0.9);
  gfx.lineBetween(w * 0.1 - rOff, w * 0.25, w * 0.6 - rOff, w * 0.15);
}

// Type 34 — Mini-Revenant: Airborne interceptor drone with ceramic styling and a short cannon
// Type 34 — Mini-Revenant: Stealth Triangle / UAV drone shape
function drawType34(gfx, w, c, pulseC, elapsed, recoil) {
  const rOff = (recoil || 0) * w * 0.1;
  const t = elapsed || 0;
  gfx.clear();
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const armorHex = Phaser.Display.Color.GetColor(230, 235, 245);
  const darkArmor = Phaser.Display.Color.GetColor(50, 60, 75);

  // Ethereal trail underneath (pulsing hover exhaust)
  const auraHex = Phaser.Display.Color.GetColor(40, 0, 70);
  const pulseScale = Math.sin(t * 8) * 0.1;
  gfx.fillStyle(auraHex, 0.4);
  gfx.fillCircle(-w * 0.1, 0, w * (0.35 + pulseScale));

  // Dark Underbelly (provides the dark gaps and outer borders)
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.37, 0);          // Nose tip
  gfx.lineTo(w * 0.15, -w * 0.16);  // Cut outward to wing
  gfx.lineTo(-w * 0.27, -w * 0.47); // Left wing tip
  gfx.lineTo(-w * 0.27, -w * 0.13); // Inner wing bottom
  gfx.lineTo(-w * 0.37, -w * 0.13); // Tail left
  gfx.lineTo(-w * 0.37, w * 0.13);  // Tail right
  gfx.lineTo(-w * 0.27, w * 0.13);  // Inner wing bottom
  gfx.lineTo(-w * 0.27, w * 0.47);  // Right wing tip
  gfx.lineTo(w * 0.15, w * 0.16);   // Cut inward from wing
  gfx.closePath();
  gfx.fillPath();

  // Left Wing (Ceramic)
  gfx.fillStyle(armorHex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.13, -w * 0.15);  // Inner front
  gfx.lineTo(-w * 0.24, -w * 0.43); // Outer tip
  gfx.lineTo(-w * 0.24, -w * 0.15); // Inner back
  gfx.closePath();
  gfx.fillPath();

  // Right Wing (Ceramic)
  gfx.beginPath();
  gfx.moveTo(w * 0.13, w * 0.15);
  gfx.lineTo(-w * 0.24, w * 0.43);
  gfx.lineTo(-w * 0.24, w * 0.15);
  gfx.closePath();
  gfx.fillPath();

  // Central Fuselage (Ceramic)
  gfx.beginPath();
  gfx.moveTo(w * 0.33, 0);          // Nose tip
  gfx.lineTo(w * 0.13, -w * 0.11);  // Shoulder left
  gfx.lineTo(-w * 0.34, -w * 0.11); // Tail left
  gfx.lineTo(-w * 0.34, w * 0.11);  // Tail right
  gfx.lineTo(w * 0.13, w * 0.11);   // Shoulder right
  gfx.closePath();
  gfx.fillPath();

  // Dark matter core cavity (central strip)
  gfx.fillStyle(hex, 1);
  gfx.fillRect(-w * 0.25, -w * 0.05, w * 0.45, w * 0.1);

  // Glowing eye inside the core
  gfx.fillStyle(phex, 0.8 + Math.sin(t * 12) * 0.2);
  gfx.fillCircle(-w * 0.05, 0, w * 0.04);

  // Short, sturdy cannon (recoils inward)
  gfx.fillStyle(hex, 1);
  gfx.fillRect(w * 0.25 - rOff, -w * 0.04, w * 0.2, w * 0.08);
  gfx.lineStyle(1.5, darkArmor, 0.8);
  gfx.strokeRect(w * 0.25 - rOff, -w * 0.04, w * 0.2, w * 0.08);

  // Energy highlight within the barrel
  gfx.lineStyle(2, phex, 0.6 + Math.sin(t * 10) * 0.4);
  gfx.lineBetween(w * 0.3 - rOff, 0, w * 0.45 - rOff, 0);
}

export function drawEscort(gfx, w, c, pulseC, elapsed, recoil) {
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(40, 40, 40);
  const armorHex = Phaser.Display.Color.GetColor(225, 225, 225);
  const t = elapsed || 0;
  const rOff = (recoil || 0) * w * 0.15;
  gfx.clear();

  // Escort shape: a sharp delta wing configuration
  // Built to look more military/aggressive than the mini-drone

  // Outer wings (Dark armor)
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.6, 0);          // Sharp nose
  gfx.lineTo(-w * 0.4, -w * 0.7);  // Wide left wing
  gfx.lineTo(-w * 0.2, 0);         // Inner cut
  gfx.lineTo(-w * 0.4, w * 0.7);   // Wide right wing
  gfx.closePath();
  gfx.fillPath();
  gfx.lineStyle(2, hex, 0.8);
  gfx.strokePath();

  // Inner spine / plating (White armor)
  gfx.fillStyle(armorHex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.3, 0);
  gfx.lineTo(-w * 0.3, -w * 0.3);
  gfx.lineTo(-w * 0.1, 0);
  gfx.lineTo(-w * 0.3, w * 0.3);
  gfx.closePath();
  gfx.fillPath();

  // Commander-stripe (silver)
  gfx.lineStyle(2, armorHex, 0.7);
  gfx.beginPath();
  gfx.moveTo(w * 0.1, 0);
  gfx.lineTo(-w * 0.2, -w * 0.15);
  gfx.moveTo(w * 0.1, 0);
  gfx.lineTo(-w * 0.2, w * 0.15);
  gfx.strokePath();

  // Central glowing core
  gfx.fillStyle(phex, 0.8 + Math.sin(t * 15) * 0.2);
  gfx.fillCircle(w * 0.05, 0, w * 0.15);

  // Long sleek barrel in the center
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.15 - rOff, -w * 0.05, w * 0.45, w * 0.1);
  gfx.lineStyle(1.5, phex, 0.6);
  gfx.strokeRect(w * 0.15 - rOff, -w * 0.05, w * 0.45, w * 0.1);
}

// Type 36 — Anchor: Heavy industrial tow-ship with grappling clamps and thick armor
export function drawAnchor(gfx, w, c, pulseC, elapsed, recoil) {
  const rOff = (recoil || 0) * w * 0.08;
  const t = elapsed || 0;
  const isPreview = (elapsed === undefined);
  gfx.clear();
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(35, 40, 45);
  const silverArmor = Phaser.Display.Color.GetColor(160, 170, 180);

  // Engine exhaust (small industrial vents on the back)
  if (!isPreview) {
    const flick = Math.sin(t * 15) * 0.2;
    gfx.fillStyle(phex, 0.4 + flick);
    gfx.fillCircle(-w * 0.35, -w * 0.15, w * 0.08);
    gfx.fillCircle(-w * 0.35, w * 0.15, w * 0.08);
  }

  // Grappling clamp arms (Rear-facing to imply towing/anchoring)
  gfx.fillStyle(darkArmor, 1);
  // Top clamp arm
  gfx.beginPath();
  gfx.moveTo(-w * 0.1, -w * 0.2);
  gfx.lineTo(-w * 0.3, -w * 0.35);
  gfx.lineTo(-w * 0.45, -w * 0.3);
  gfx.lineTo(-w * 0.45, -w * 0.2);
  gfx.lineTo(-w * 0.25, -w * 0.15);
  gfx.closePath();
  gfx.fillPath();
  // Bottom clamp arm
  gfx.beginPath();
  gfx.moveTo(-w * 0.1, w * 0.2);
  gfx.lineTo(-w * 0.3, w * 0.35);
  gfx.lineTo(-w * 0.45, w * 0.3);
  gfx.lineTo(-w * 0.45, w * 0.2);
  gfx.lineTo(-w * 0.25, w * 0.15);
  gfx.closePath();
  gfx.fillPath();

  // Glowing clamp "magnets" on the ends
  gfx.fillStyle(phex, 0.9 + (isPreview ? 0 : Math.sin(t * 6) * 0.1));
  gfx.fillCircle(-w * 0.45, -w * 0.25, w * 0.05);
  gfx.fillCircle(-w * 0.45, w * 0.25, w * 0.05);

  // Main blocky industrial hull (Dark metal base)
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.2, -w * 0.25);
  gfx.lineTo(-w * 0.3, -w * 0.25);
  gfx.lineTo(-w * 0.4, 0);
  gfx.lineTo(-w * 0.3, w * 0.25);
  gfx.lineTo(w * 0.2, w * 0.25);
  gfx.lineTo(w * 0.35, 0);
  gfx.closePath();
  gfx.fillPath();

  // Heavy Team-Colored Armor Plates
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.1, -w * 0.3); // Top Plate
  gfx.lineTo(-w * 0.2, -w * 0.3);
  gfx.lineTo(-w * 0.25, -w * 0.1);
  gfx.lineTo(w * 0.05, -w * 0.1);
  gfx.closePath();
  gfx.fillPath();

  gfx.beginPath();
  gfx.moveTo(w * 0.1, w * 0.3); // Bottom Plate
  gfx.lineTo(-w * 0.2, w * 0.3);
  gfx.lineTo(-w * 0.25, w * 0.1);
  gfx.lineTo(w * 0.05, w * 0.1);
  gfx.closePath();
  gfx.fillPath();

  // Central heat sink / energy channel (where it disperses absorbed damage)
  gfx.fillStyle(silverArmor, 1);
  gfx.fillRect(-w * 0.15, -w * 0.15, w * 0.25, w * 0.3);

  // Vents on the heat sink
  gfx.lineStyle(2, darkArmor, 0.8);
  gfx.lineBetween(-w * 0.1, -w * 0.1, -w * 0.1, w * 0.1);
  gfx.lineBetween(0, -w * 0.1, 0, w * 0.1);

  // Glowing core receiver in the middle
  const corePulse = isPreview ? 0 : Math.sin(t * 8) * 0.15;
  gfx.fillStyle(phex, 0.8 + corePulse);
  gfx.fillCircle(-w * 0.05, 0, w * 0.12);
  gfx.fillStyle(0xffffff, 0.5);
  gfx.fillCircle(-w * 0.05, 0, w * 0.06);

  // Sturdy front weapon barrel
  gfx.fillStyle(silverArmor, 1);
  gfx.fillRect(w * 0.2 - rOff, -w * 0.08, w * 0.3, w * 0.16);
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.3 - rOff, -w * 0.1, w * 0.15, w * 0.2); // Barrel bracing

}

// Type 37 — Engineer: High-tech mobile forge/factory with mechanical manipulator arms
export function drawEngineer(gfx, w, c, pulseC, elapsed) {
  const t = elapsed || 0;
  gfx.clear();
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(35, 40, 45);
  const silverMetal = Phaser.Display.Color.GetColor(160, 170, 180);

  // Hexagonal heavily-armored factory base
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 + Math.PI / 6;
    const r = w * 0.45;
    if (i === 0) gfx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
    else gfx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  gfx.closePath();
  gfx.fillPath();
  gfx.lineStyle(2, hex, 0.8);
  gfx.strokePath();

  // Internal rotating molten forge / reactor
  const forgeRot = t * 2;
  const teeth = 6;
  gfx.fillStyle(phex, 0.6 + Math.sin(t * 5) * 0.2);
  gfx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const angle = forgeRot + (i * Math.PI) / teeth;
    const r = i % 2 === 0 ? w * 0.28 : w * 0.22;
    if (i === 0) gfx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
    else gfx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  gfx.closePath();
  gfx.fillPath();

  // Team-colored outer armor plating clamped onto the hull
  gfx.fillStyle(hex, 1);
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3 + Math.PI / 6;
    gfx.beginPath();
    gfx.arc(0, 0, w * 0.45, angle - 0.3, angle + 0.3);
    gfx.lineTo(0, 0);
    gfx.closePath();
    gfx.fillPath();
  }

  // Static mechanical manipulator arms extending outwards
  gfx.lineStyle(3, silverMetal, 1);
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3 - Math.PI / 6;
    const elbowX = Math.cos(angle) * w * 0.25;
    const elbowY = Math.sin(angle) * w * 0.25;
    const wristX = Math.cos(angle) * w * 0.45;
    const wristY = Math.sin(angle) * w * 0.45;

    gfx.beginPath();
    gfx.moveTo(elbowX, elbowY);
    gfx.lineTo(wristX, wristY);
    gfx.strokePath();
  }

  // Central glowing energy core
  gfx.fillStyle(0xffffff, 0.9);
  gfx.fillCircle(0, 0, w * 0.12);
  gfx.lineStyle(2, phex, 1);
  gfx.strokeCircle(0, 0, w * 0.12);

  // Defense aura ring (kept simple but clean)
  const pulse = (Math.sin(t * 2.5) + 1) * 0.5;
  const tealHex = Phaser.Display.Color.GetColor(60, 200, 180);
  gfx.lineStyle(2, tealHex, 0.15 + pulse * 0.2);
  gfx.strokeCircle(0, 0, w * 0.52);
}

// Type 38 — Mini-Turret: Deployed micro-sentry with a heavy stabilizing tripod
export function drawMiniTurret(gfx, w, c, pulseC, elapsed, recoil) {
  const rOff = (recoil || 0) * w * 0.15; // Kicks hard
  gfx.clear();
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(30, 35, 40);
  const metal = Phaser.Display.Color.GetColor(120, 125, 130);

  // 3 Heavy deployed tripod legs bolted into the ground
  gfx.lineStyle(3, darkArmor, 1);
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2 + Math.PI;
    const endX = Math.cos(angle) * w * 0.45;
    const endY = Math.sin(angle) * w * 0.45;
    gfx.beginPath();
    gfx.moveTo(0, 0);
    gfx.lineTo(endX, endY);
    gfx.strokePath();
    // Feet
    gfx.fillStyle(metal, 1);
    gfx.fillCircle(endX, endY, w * 0.06);
  }

  // Main sentry mount housing (rotates with the barrel)
  // Drawn as an angular block
  gfx.fillStyle(hex, 1);
  gfx.beginPath();
  gfx.moveTo(-w * 0.2, -w * 0.2);
  gfx.lineTo(w * 0.1, -w * 0.15);
  gfx.lineTo(w * 0.1, w * 0.15);
  gfx.lineTo(-w * 0.2, w * 0.2);
  gfx.closePath();
  gfx.fillPath();

  gfx.fillStyle(darkArmor, 1);
  gfx.fillCircle(0, 0, w * 0.15);

  // Heavy micro-barrel (Recoils inward)
  gfx.fillStyle(metal, 1);
  gfx.fillRect(w * 0.05 - rOff, -w * 0.08, w * 0.35, w * 0.16);
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.35 - rOff, -w * 0.09, w * 0.08, w * 0.18); // Muzzle brake

  // Glowing ammo hopper / energy feed line on top of the barrel
  gfx.fillStyle(phex, 0.8);
  gfx.fillRect(w * 0.1 - rOff, -w * 0.02, w * 0.2, w * 0.04);
}

// Type 39 — Phase Shifter: Sleek, high-tech, angular dimensional-warp assassin
export function drawPhaseShifter(gfx, w, c, pulseC, elapsed, recoil) {
  const rOff = (recoil || 0) * w * 0.1;
  const t = elapsed || 0;
  const isPreview = (elapsed === undefined);
  gfx.clear();
  const hex = colorToHex(c);
  const phex = colorToHex(pulseC);
  const darkArmor = Phaser.Display.Color.GetColor(30, 30, 40); // Deep dark purple/metal
  const silverArmor = Phaser.Display.Color.GetColor(210, 215, 230); // Metallic silver accents

  // Ethereal phase shadow/afterimage underneath
  if (!isPreview) {
    const warp1 = Math.sin(t * 8) * w * 0.05;
    const warp2 = Math.cos(t * 12) * w * 0.05;
    gfx.fillStyle(phex, 0.3);
    gfx.beginPath();
    gfx.moveTo(w * 0.45 + warp1, warp2);
    gfx.lineTo(warp2, -w * 0.4 + warp1);
    gfx.lineTo(-w * 0.35 + warp1, warp2);
    gfx.lineTo(warp2, w * 0.4 + warp1);
    gfx.closePath();
    gfx.fillPath();
  }

  // Phase shift indicator — ring that pulses and distorts slightly
  const phasePulse = isPreview ? 0 : (Math.sin(t * 5) + 1) * 0.5;
  gfx.lineStyle(2, phex, 0.2 + phasePulse * 0.4);
  gfx.beginPath();
  const ringDistort = isPreview ? 0 : Math.sin(t * 20) * w * 0.03;
  gfx.strokeCircle(0, 0, w * 0.5 + ringDistort);

  // Angular dimensional crystal body (Layer 1: Dark metallic base)
  gfx.fillStyle(darkArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.3, 0);          // Nose
  gfx.lineTo(0, -w * 0.4);         // Top point
  gfx.lineTo(-w * 0.25, -w * 0.15); // Top inner indent
  gfx.lineTo(-w * 0.4, 0);         // Rear point
  gfx.lineTo(-w * 0.25, w * 0.15);  // Bottom inner indent
  gfx.lineTo(0, w * 0.4);          // Bottom point
  gfx.closePath();
  gfx.fillPath();

  // Layer 2: Silver sleek armor bracing
  gfx.fillStyle(silverArmor, 1);
  gfx.beginPath();
  gfx.moveTo(w * 0.1, 0);
  gfx.lineTo(0, -w * 0.2);
  gfx.lineTo(-w * 0.15, 0);
  gfx.lineTo(0, w * 0.2);
  gfx.closePath();
  gfx.fillPath();

  // Layer 3: Central glowing crystalline warp core
  const corePulse = isPreview ? 0 : Math.sin(t * 15) * 0.2;
  gfx.fillStyle(phex, 0.7 + corePulse);
  gfx.beginPath();
  gfx.moveTo(w * 0.2, 0);
  gfx.lineTo(0, -w * 0.1);
  gfx.lineTo(-w * 0.2, 0);
  gfx.lineTo(0, w * 0.1);
  gfx.closePath();
  gfx.fillPath();

  // Highlight center of the core
  gfx.fillStyle(0xffffff, 0.8 + corePulse);
  gfx.beginPath();
  gfx.moveTo(w * 0.1, 0);
  gfx.lineTo(0, -w * 0.05);
  gfx.lineTo(-w * 0.1, 0);
  gfx.lineTo(0, w * 0.05);
  gfx.closePath();
  gfx.fillPath();

  // Team colored wing accents
  gfx.fillStyle(hex, 1);
  // Top winglet
  gfx.beginPath();
  gfx.moveTo(-w * 0.05, -w * 0.35);
  gfx.lineTo(-w * 0.15, -w * 0.5);
  gfx.lineTo(-w * 0.2, -w * 0.3);
  gfx.closePath();
  gfx.fillPath();
  // Bottom winglet
  gfx.beginPath();
  gfx.moveTo(-w * 0.05, w * 0.35);
  gfx.lineTo(-w * 0.15, w * 0.5);
  gfx.lineTo(-w * 0.2, w * 0.3);
  gfx.closePath();
  gfx.fillPath();

  // Recoiling stealth barrel
  gfx.fillStyle(darkArmor, 1);
  gfx.fillRect(w * 0.2 - rOff, -w * 0.05, w * 0.25, w * 0.1);
  gfx.lineStyle(1.5, phex, 0.8);
  gfx.strokeRect(w * 0.2 - rOff, -w * 0.05, w * 0.25, w * 0.1);

  // Glowing prong on barrel
  gfx.fillStyle(phex, 1);
  gfx.fillRect(w * 0.35 - rOff, -w * 0.02, w * 0.1, w * 0.04);
}

// Centralized draw function map — import this instead of individual functions
export const DRAW_FN = {
  [UNIT_TYPE.TOWER]: drawTower,
  [UNIT_TYPE.GUARD]: drawGuard,
  [UNIT_TYPE.STRIKER]: drawType1,
  [UNIT_TYPE.HEAVY]: drawType2,
  [UNIT_TYPE.TWIN_CANNON]: drawType3,
  [UNIT_TYPE.KAMIKAZE]: drawType4,
  [UNIT_TYPE.SNIPER]: drawType5,
  [UNIT_TYPE.SHIELD]: drawType6,
  [UNIT_TYPE.MEDIC]: drawType7,
  [UNIT_TYPE.SPAWNER]: drawType8,
  [UNIT_TYPE.ARTILLERY]: drawType9,
  [UNIT_TYPE.FLANKER]: drawType10,
  [UNIT_TYPE.MINI_DRONE]: drawType11,
  [UNIT_TYPE.ESCORT]: drawEscort,
  [UNIT_TYPE.CRYO]: drawType12,
  [UNIT_TYPE.BERSERKER]: drawType13,
  [UNIT_TYPE.TESLA]: drawType14,
  [UNIT_TYPE.GHOST]: drawType15,
  [UNIT_TYPE.COMMANDER]: drawType16,
  [UNIT_TYPE.BOMBER]: drawType17,
  [UNIT_TYPE.VANGUARD]: drawType18,
  [UNIT_TYPE.SENTINEL]: drawType19,
  [UNIT_TYPE.OVERCHARGER]: drawType20,
  [UNIT_TYPE.VAMPIRE]: drawType21,
  [UNIT_TYPE.NINJA]: drawType22,
  [UNIT_TYPE.REAVER]: drawType23,
  [UNIT_TYPE.WARDEN]: drawType24,
  [UNIT_TYPE.STORM]: drawType25,
  [UNIT_TYPE.QUAD]: drawType26,
  [UNIT_TYPE.DISRUPTOR]: drawType27,
  [UNIT_TYPE.TURRET]: drawType28,
  [UNIT_TYPE.COLOSSUS]: drawType29,
  [UNIT_TYPE.RAILGUN]: drawType30,
  [UNIT_TYPE.POISON]: drawType31,
  [UNIT_TYPE.SPIKE]: drawType32,
  [UNIT_TYPE.REVENANT]: drawType33,
  [UNIT_TYPE.MINI_REVENANT]: drawType34,
  [UNIT_TYPE.ANCHOR]: drawAnchor,
  [UNIT_TYPE.ENGINEER]: drawEngineer,
  [UNIT_TYPE.MINI_TURRET]: drawMiniTurret,
  [UNIT_TYPE.PHASE_SHIFTER]: drawPhaseShifter,
};

// Bullet drawing
export function drawBulletCircle(gfx, radius, c) {
  gfx.clear();
  gfx.fillStyle(colorToHex(c), 1);
  gfx.fillCircle(0, 0, radius);
}

export function drawBulletOrb(gfx, radius, c) {
  gfx.clear();
  // Outer glow
  gfx.fillStyle(colorToHex(c), 0.25);
  gfx.fillCircle(0, 0, radius * 1.8);
  // Core glow
  gfx.fillStyle(colorToHex(c), 0.7);
  gfx.fillCircle(0, 0, radius);
  // Bright center
  gfx.fillStyle(0xffffff, 0.9);
  gfx.fillCircle(0, 0, radius * 0.35);
}

export function drawBulletRect(gfx, bw, bh, c) {
  gfx.clear();
  gfx.fillStyle(colorToHex(c), 1);
  gfx.fillRect(-bw / 2, -bh / 2, bw, bh);
}

export function drawBulletExplosion(gfx, radius, c) {
  gfx.clear();
  gfx.fillStyle(colorToHex(c), 0.16);
  gfx.fillCircle(0, 0, radius);
}

export function drawBulletArc(gfx, size, c) {
  gfx.clear();
  const hex = colorToHex(c);
  // Crescent/arc wave shape
  gfx.lineStyle(size * 0.5, hex, 0.8);
  gfx.beginPath();
  gfx.arc(0, 0, size * 0.8, -Math.PI * 0.45, Math.PI * 0.45, false);
  gfx.strokePath();
  // Bright core at center of arc
  gfx.fillStyle(hex, 0.6);
  gfx.fillCircle(size * 0.5, 0, size * 0.3);
}

export function drawBulletSlug(gfx, bw, bh, c) {
  gfx.clear();
  const hex = colorToHex(c);
  // Outer glow trail
  gfx.fillStyle(hex, 0.2);
  gfx.fillEllipse(0, 0, bw * 2, bh * 1.6);
  // Core slug body
  gfx.fillStyle(hex, 0.9);
  gfx.fillEllipse(bw * 0.15, 0, bw * 1.1, bh);
  // White-hot front tip
  gfx.fillStyle(0xffffff, 0.8);
  gfx.fillEllipse(bw * 0.4, 0, bw * 0.4, bh * 0.6);
}

export function drawBulletLaser(gfx, bw, bh, c) {
  gfx.clear();
  const hex = colorToHex(c);
  const h = Math.max(bh, 2); // minimum visible thickness

  // Widest soft bloom glow
  gfx.fillStyle(hex, 0.08);
  gfx.fillRect(-bw * 0.5, -h * 4, bw, h * 8);

  // Medium colored glow
  gfx.fillStyle(hex, 0.2);
  gfx.fillRect(-bw * 0.5, -h * 2, bw, h * 4);

  // Bright colored beam
  gfx.fillStyle(hex, 0.6);
  gfx.fillRect(-bw * 0.5, -h, bw, h * 2);

  // White-hot core
  gfx.fillStyle(0xffffff, 0.95);
  gfx.fillRect(-bw * 0.5, -h * 0.4, bw, h * 0.8);

}

export function drawBulletShadow(gfx, radius, c) {
  gfx.clear();
  // Outer dark haze
  gfx.fillStyle(colorToHex({ r: c.r * 0.4, g: c.g * 0.4, b: c.b * 0.4 }), 0.4);
  gfx.fillCircle(0, 0, radius * 1.6);
  // Core
  gfx.fillStyle(colorToHex(c), 0.9);
  gfx.fillCircle(0, 0, radius);
  // Bright center
  gfx.fillStyle(0xffffff, 0.3);
  gfx.fillCircle(0, 0, radius * 0.4);
}
