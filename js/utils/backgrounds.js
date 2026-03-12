import { W, H } from '../constants.js';

export function createSpaceBackground(scene) {
    // Base gradient — dark navy center, near-black edges
    const bgGrad = scene.add.graphics().setDepth(0);
    const cx = W / 2, cy = H / 2;
    const maxR = Math.sqrt(cx * cx + cy * cy);
    for (let i = 20; i >= 0; i--) {
        const frac = i / 20;
        const r = Math.round(6 + frac * 12);
        const g = Math.round(8 + frac * 18);
        const b = Math.round(18 + frac * 30);
        bgGrad.fillStyle(Phaser.Display.Color.GetColor(r, g, b), 1);
        const rr = maxR * (i / 20);
        bgGrad.fillCircle(cx, cy, rr);
    }

    // Grid background
    const gridGfx = scene.add.graphics().setDepth(1);
    const gridSpacing = 40;
    gridGfx.lineStyle(1, 0x44ddff, 0.03);
    for (let x = 0; x <= W; x += gridSpacing) gridGfx.lineBetween(x, 0, x, H);
    for (let y = 0; y <= H; y += gridSpacing) gridGfx.lineBetween(0, y, W, y);

    // Generate simple pixel texture for particles if not exists
    if (!scene.textures.exists('particle_pixel')) {
        const g = scene.add.graphics();
        g.fillStyle(0xffffff, 1);
        g.fillCircle(4, 4, 4);
        g.generateTexture('particle_pixel', 8, 8);
        g.destroy();
    }

    // Particle system for drifting "data dust" / stars
    const dustParticles = scene.add.particles(0, 0, 'particle_pixel', {
        x: { min: 0, max: W },
        y: { min: 0, max: H },
        lifespan: { min: 4000, max: 8000 },
        speedY: { min: -5, max: 5 },
        speedX: { min: -10, max: 10 },
        scale: { start: 0.6, end: 0 },
        alpha: { start: 0, end: 0.4, yoyo: true },
        quantity: 1,
        frequency: 100,
        blendMode: 'ADD',
        tint: [0x44ddff, 0x8899bb, 0xffffff]
    }).setDepth(2);

    // Occasional glowing nodes burst
    const nodeParticles = scene.add.particles(0, 0, 'particle_pixel', {
        x: { min: 0, max: W },
        y: { min: 0, max: H },
        lifespan: { min: 3000, max: 5000 },
        speed: { min: 1, max: 4 },
        scale: 0.5,
        alpha: { start: 0, end: 0.15, yoyo: true },
        quantity: 1,
        frequency: 1200,
        blendMode: 'ADD',
        tint: 0x44ddff
    }).setDepth(3);

    return { bgGrad, gridGfx, dustParticles, nodeParticles };
}
