# 🏎️ Turbo Rush

> A feature-packed, browser-based car racing game built with pure HTML5 Canvas, CSS, and JavaScript. No frameworks, no dependencies, no build tools — just open and play.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Language](https://img.shields.io/badge/language-HTML%2FCSS%2FJS-orange.svg)
![Platform](https://img.shields.io/badge/platform-Web-brightgreen.svg)
![Difficulty](https://img.shields.io/badge/difficulty-Easy%20%7C%20Medium%20%7C%20Hard-red.svg)

---

## 🎮 About

**Turbo Rush** is a lane-based endless car racing game where you dodge traffic, collect coins, grab power-ups, and survive as long as you can while the speed keeps climbing. The game features a dynamic day/night cycle, changing weather conditions, road curves, and a per-difficulty leaderboard — all rendered in real-time on an HTML5 Canvas.

It's a **single HTML file** (under 40 KB) with zero external dependencies. No npm install, no build step, no internet required. Just download and double-click.

---

## ✨ Features

### 🏁 Core Gameplay
| Feature | Description |
|---|---|
| **3 Difficulty Levels** | Easy (slow, 5 lives), Medium (balanced, 3 lives), Hard (fast, 2 lives) |
| **Lane-Based Racing** | 4-lane highway with smart traffic spawning that avoids blocking all lanes |
| **Progressive Speed** | Speed ramps up gradually the longer you survive |
| **Multiple Lives** | Crash and respawn with brief invincibility — not instant game over |
| **Level Progression** | Every 500 points triggers a Level Up with celebration effects |
| **Distance Tracking** | Real-time distance counter in meters |

### 💰 Collectibles & Power-Ups
| Item | Effect |
|---|---|
| 💰 **Coins** | Gold coins on the road — collect for +25 points each |
| 🛡 **Shield** | Absorbs one crash, destroying the traffic car instead of you |
| ⚡ **Nitro Boost** | Speed surge for a few seconds with glowing exhaust |
| ⏱ **Slow-Motion** | Time slows to 50% — dodge through tight gaps with ease |

### 🚗 Traffic Variety
- **Cars** — standard size, various colors, normal speed
- **Trucks** — wider and longer, slower, harder to dodge
- **Buses** — medium-large size, different speed profile

### 🌍 Dynamic Environment
- **Day/Night Cycle** — sky gradually darkens and lightens; headlights project light cones at night
- **Weather System** — rain (slippery steering + rain streaks) and fog (reduced visibility) roll in and out dynamically
- **Road Curves** — the highway bends left and right, pushing your car toward the edges
- **Scenery** — trees, rocks, and road signs scroll past on the roadside

### 🎨 Visual Effects
- Speed lines that whoosh past at high velocity
- Crash debris — car parts fly off and tumble away on collision
- Exhaust particle trail (orange, with gold sparks when boosting)
- Explosion particles on crash (red, yellow, white + traffic car color)
- Screen shake + orange flash on impact
- Car body gradients, windshield reflections, wheel rims, door handles
- Vignette darkening at road edges
- Rumble strips on road shoulders (red & white)

### 🔊 Audio (Web Audio API)
All sounds are synthesized at runtime — no audio files needed:
- Engine drone that rises with speed
- Coin pickup chime (two-tone ascending)
- Power-up fanfare (three-tone ascending)
- Level-up jingle (C-E-G-C arpeggio)
- Crash sound (filtered noise burst)
- Countdown beeps (3-2-1-GO)
- Mute toggle

### 📊 Leaderboard
- Top 5 scores saved per difficulty (via `localStorage`)
- Shows rank, score, level reached, and distance traveled
- "New Best!" celebration when you beat your record

### 🎛 UI/UX
- **Car Color Picker** — choose from 6 colors before starting
- **Settings Panel** — toggle Sound, Particles, Screen Shake, FPS counter, Touch Controls individually
- **Live HUD** — score, speed bar with km/h, level badge, lives (hearts), active power-up indicators
- **3-2-1-GO Countdown** before each race
- **Pause/Resume** with `P` key or button
- **FPS Counter** (toggleable)
- **Responsive Canvas** — auto-fits to viewport while keeping aspect ratio

### 📱 Mobile Support
- On-screen touch controls (◀ ▶ steering + ⚡ boost button)
- Tap left/right side of screen to steer (when touch controls disabled)
- Responsive scaling for any screen size

---

## 🎯 How to Play

1. **Download** `index.html` from this repo
2. **Double-click** to open in any modern browser (Chrome, Firefox, Safari, Edge)
3. **Pick** your difficulty and car color
4. **Hit START** and race!

### ⌨️ Controls

| Key | Action |
|---|---|
| `←` `→` or `A` `D` | Steer left / right |
| `↑` or `W` | Boost (accelerate) |
| `↓` or `S` | Brake |
| `P` | Pause / Resume |

**Touch:** Tap left/right side of screen to steer, or use on-screen buttons.

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Rendering | HTML5 Canvas API (2D context) |
| Styling | CSS3 (backdrop-filter, gradients, animations) |
| Logic | Vanilla JavaScript (ES5-compatible, IIFE pattern) |
| Audio | Web Audio API (oscillators, buffers, filters) |
| Storage | localStorage (best scores, leaderboard) |
| Fonts | System fonts (Segoe UI / Arial) |

**Zero dependencies. Zero frameworks. Zero build tools.**

---

## 📁 Project Structure

```
turbo-rush/
├── index.html          # The entire game (HTML + CSS + JS in one file)
├── README.md           # You are here
├── LICENSE             # MIT License
└── .gitignore          # Node.js gitignore template
```

---

## 🧠 Architecture

The game is structured as a single IIFE (Immediately Invoked Function Expression) with these core systems:

```
┌─────────────────────────────────────────┐
│            Game Loop (rAF)              │
│  ┌─────────┐    ┌──────────────────┐   │
│  │ Update  │───▶│ Collision Detect │   │
│  │ (logic) │    │                  │   │
│  └────┬────┘    └────────┬─────────┘   │
│       │                   │             │
│       ▼                   ▼             │
│  ┌─────────┐    ┌──────────────────┐   │
│  │  Draw   │◀──│   State Mutate    │   │
│  │ (render)│    │ (particles, etc) │   │
│  └─────────┘    └──────────────────┘   │
└─────────────────────────────────────────┘
```

### Key Subsystems

- **Traffic Spawner** — interval-based spawning with lane-deconfliction (avoids blocking all 4 lanes)
- **Particle Engine** — pooled particles for exhaust, explosions, debris, and speed lines
- **Weather Engine** — timed weather state machine (clear → rain/fog → clear)
- **Day/Night Cycle** — sinusoidal darkness curve with headlight cone rendering
- **Power-Up Manager** — timed effect system with UI indicators
- **Audio Synthesizer** — Web Audio API oscillators + noise buffers for all SFX
- **Leaderboard Store** — localStorage-backed top-5 per difficulty

### Game Loop

The game runs on `requestAnimationFrame` at ~60 FPS. Each frame:
1. **Update** — move player, traffic, coins, power-ups, particles; check collisions; manage weather/time/level
2. **Draw** — render background, road, collectibles, traffic, player, effects, UI

---

## 🚀 Getting Started

### Play Now
```bash
# Clone the repo
git clone https://github.com/Mohitgujjar07/turbo-rush.git

# Navigate to the folder
cd turbo-rush

# Open the game in your browser
open index.html      # macOS
xdg-open index.html  # Linux
start index.html     # Windows
```

Or just download `index.html` and double-click it. That's it.

### Development

No build step required. Just edit `index.html` and refresh your browser.

For the best dev experience, use a local server:

```bash
# Python 3
python -m http.server 8000

# Node.js (if you have http-server installed)
npx http-server

# Then open http://localhost:8000
```

---

## ⚙️ Configuration

Difficulty parameters are defined in the `DIF` object inside the `<script>` section:

```javascript
var DIF = {
  easy:   { sp: 2.5, maxSp: 4.5, ramp: .0008, interval: 380, minInt: 300, tfac: .85, lives: 5 },
  medium: { sp: 4,   maxSp: 8,   ramp: .002,  interval: 220, minInt: 150, tfac: .6,  lives: 3 },
  hard:   { sp: 5.5, maxSp: 11,  ramp: .0035, interval: 150, minInt: 85,  tfac: .45, lives: 2 }
};
```

| Parameter | Meaning |
|---|---|
| `sp` | Starting speed |
| `maxSp` | Maximum speed cap |
| `ramp` | Speed increase per frame |
| `interval` | Traffic spawn interval (frames) |
| `minInt` | Minimum spawn interval (as speed increases) |
| `tfac` | Traffic speed factor (how fast traffic moves relative to player) |
| `lives` | Number of lives per game |

---

## 🎨 Customization

### Add a Car Color
```javascript
var CAR_COLORS = [
  { n: "Red", c: "#ff512f" },
  { n: "Blue", c: "#3b82f6" },
  // Add your own:
  { n: "Pink", c: "#ec4899" }
];
```

### Add a Power-Up
The power-up system is extensible. Add new types to the `spawnPup()` function and handle their effects in the `update()` collision check.

### Tweak Visuals
All visual constants (car size, road width, lane count, particle counts, colors) are defined at the top of the script and easy to adjust.

---

## 🐛 Known Limitations

- Audio requires a user interaction to start (browser autoplay policy) — clicking START handles this
- `localStorage` data is per-browser (not synced across devices)
- Performance may vary on very old mobile devices due to particle count

---

## 🤝 Contributing

Contributions are welcome! Here are some ideas:

- [ ] Add more car types (motorcycle, sports car with different physics)
- [ ] Add a boss/obstacle mode (barriers, oil slicks)
- [ ] Add multiplayer (local split-screen)
- [ ] Add achievements system
- [ ] Add soundtracks/background music
- [ ] Add road types (bridge, tunnel, city)

### How to Contribute
1. Fork this repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details. Free to use, modify, and distribute.

---

## 👤 Author

**Mohit J Gujjar**  
🌱 Learning AI & Cybersecurity  
🛡️ Building skills to defend the digital world  

- GitHub: [@Mohitgujjar07](https://github.com/Mohitgujjar07)
- Location: Bangalore, India

---

## ⭐ Show Your Support

If you enjoyed this game, give the repo a ⭐ star! It helps others discover it.

---

<p align="center">Built with ❤️ and pure vanilla JavaScript</p>
