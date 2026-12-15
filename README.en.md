[繁體中文](README.md) · **English** · [日本語](README.ja.md) · [简体中文](README.zh-CN.md)

# Mazinger Z · Photon City Defense

**Two relay towers. One 50-hit combo. Can you bring home an S rank?**

[**▶ Launch Mazinger Z**](https://mazinger-photon-city.vercel.app/) · [Download for offline play (790 KB)](https://github.com/smallma/mazinger-photon-city/raw/refs/heads/main/%E9%81%8A%E6%88%B2/index.html)

[![Mazinger Z stands on the main street with Garada K7 in the distance](docs/title.jpg)](https://mazinger-photon-city.vercel.app/)

Garada K7 is closing in on the Photon Power Laboratory. That office block in front of you could absorb a hit. Or you could wait until K7 steps beside it, bring it down and buy yourself two seconds while the beast is stunned. When do you throw the punch?

## Make K7 do the demolition

Select **出擊** to launch. Put a building behind you and watch for K7 to crouch as a red strip lights up the street. Move sideways and tap **Shift**. When K7 hits the building, close in and hammer **J**. If the beast pulls away, press **K** and watch your right fist chase it down and fly back to your arm.

![A red warning crosses the street as Rocket Punch flies toward K7](docs/battle.jpg)

## Keep the combo alive

Defeat K7 and protect the lab to win. For **S rank**, save both relay towers and reach **×50** in one combo. Seven seconds without scoring breaks the chain. If K7 slips out of reach, bring down a building to keep it going.

| Control | What it does |
| --- | --- |
| W, A, S, D + Shift | Move and boost out of the red zone |
| Drag the view or click a building | Orbit the camera or target a building |
| J · Smash | Chain close-range punches or clear a path |
| K · Rocket Punch | Chase a distant target or intercept an incoming missile |
| L · Breast Fire | Sweep the street ahead when the heat gauge is full |
| M · Photonic Beam | Finish K7 from within 55 m when its health drops below 20%. Regular hits can also finish the fight |

**On mobile**, slide your left thumb across the movement keys and attack with your right. The interface is in Traditional Chinese. Choose **檢視機體** on the title screen to inspect the models, **看 K7** to switch to the boss or **頭部特寫** for a close-up.

**[Go for S rank, then challenge a friend to beat your time](https://mazinger-photon-city.vercel.app/)**

<details>
<summary>Play offline or rebuild the city</summary>

Open [遊戲/index.html](遊戲/index.html) in a desktop browser with WebGL. The file includes Three.js. Code generates the armor, streets and shop signs.

Explore the machines in [models.js](製作/原始碼/models.js), storefronts in [streets.js](製作/原始碼/streets.js) and enemy behavior and camera controls in [battle.js](製作/原始碼/battle.js). Run `python3 製作/封裝.py` from the repository root to rebuild the game.

</details>

An unofficial fan game. Mazinger Z and the other characters belong to their respective rights holders.
