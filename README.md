# Darts For Amateurs

A local dashboard for amateur darts players to explore where they should aim based on their throwing accuracy.

The app draws a dartboard to scale, lets the player choose the diameter of their throwing circle in millimetres, and calculates the expected score for aiming that circle at any point on the board. Every point inside the circle is treated as equally likely to be hit.

## Run locally

From this folder:

```powershell
python -m http.server 5173
```

Then open:

```text
http://localhost:5173
```

## Current features

- Scaled canvas dartboard
- Draggable throwing circle
- Diameter slider from 4 mm to 451 mm
- Live expected value calculation
- Hit breakdown by score area
- Optimise button that moves the circle to the best sampled aim point

## Maths

Expected value is calculated by deterministic area sampling:

```text
expected value = total score from sampled points / number of sampled points
```

This keeps the app responsive while avoiding complex exact geometry for every wedge and ring intersection.
