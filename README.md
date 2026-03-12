# Gridstrike Defense

A tower defense game built with Phaser 3 where you deploy drone squads to destroy the enemy base while defending your own.

## Gameplay

- **Card-based deployment** — Build a deck of drone cards, spend elixir to deploy units during battle
- **35+ unit types** across 8 roles: Frontline, Ranged, Assault, Stealth, Support, Control, Specialists, and Elite
- **Campaign progression** — Advance through stages to unlock new units and upgrades
- **Sandbox mode** — Experiment with any unit freely

## Unit Roles

| Role | Examples | Playstyle |
|------|----------|-----------|
| Frontline | Striker, Heavy, Shield, Sentinel | Standard fighters and taunt tanks |
| Ranged | Sniper, Artillery, Railgun, Tesla | Backline damage dealers |
| Assault | Berserker, Reaver, Vanguard | Aggressive close-range brawlers |
| Stealth | Ninja, Ghost, Phase Shifter | Evasion and repositioning |
| Support | Medic, Commander, Warden, Anchor | Healing, buffs, and protection |
| Control | Cryo, Disruptor, Poison, Spike | Debuffs and area denial |
| Specialists | Vampire, Spawner, Revenant | Unique self-contained mechanics |
| Elite | Colossus | Premium powerhouse |

## Running

Serve the project folder with any static HTTP server and open `index.html`.

```bash
# Python
python -m http.server 8000

# Node
npx serve .
```

## Tech

- **Phaser 3** — game framework (physics, scenes, tweens)
- **Vanilla JS** — ES modules, no build step
- **Canvas rendering** — all units and effects drawn procedurally via Phaser Graphics
