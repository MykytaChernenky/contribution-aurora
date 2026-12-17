# contribution-aurora

[![test](https://github.com/MykytaChernenky/contribution-aurora/actions/workflows/test.yml/badge.svg)](https://github.com/MykytaChernenky/contribution-aurora/actions/workflows/test.yml)

Your year on GitHub, drawn as northern lights. Each day is one ray. The more you did that day, the taller and brighter it burns.

![Northern lights over a snowy horizon, with a taller, brighter ray for each busy day](example.svg)

<sub>Made-up data. [See a real one](https://github.com/MykytaChernenky), redrawn every day.</sub>

## Put it on your profile

1. In your profile repository (the one named after you), add `.github/workflows/aurora.yml`:

   ```yaml
   name: aurora
   on:
     schedule:
       - cron: "17 9 * * *"
     workflow_dispatch:
     push:
       branches: [main]
   permissions:
     contents: write
   jobs:
     draw:
       runs-on: ubuntu-latest
       steps:
         - uses: MykytaChernenky/contribution-aurora@v1
           with:
             output: dist/aurora.svg
         - name: Publish to the output branch
           working-directory: dist
           run: |
             git init -q -b output
             git config user.name "github-actions[bot]"
             git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
             git add aurora.svg
             git commit -q -m "Redraw the aurora"
             git push -q --force "https://x-access-token:${{ github.token }}@github.com/${{ github.repository }}.git" output
   ```

2. Add the picture to your README, with your own name in the address:

   ```md
   ![My year on GitHub as northern lights](https://raw.githubusercontent.com/YOUR-NAME/YOUR-NAME/output/aurora.svg)
   ```

The picture lives on its own `output` branch with a single commit that gets replaced each day, so it doesn't fill your history or add to your contributions.

## Options

| Input | Default | |
| --- | --- | --- |
| `user` | the repository's owner | Whose contributions to draw |
| `output` | `dist/aurora.svg` | Where to write the file |
| `token` | the workflow's own token | Only used to read the calendar |

Private work is counted only if you turned on "Private contributions" on your profile. Then it adds to the numbers, with nothing about what it was.

## How the drawing works

- A ray's strength is the square root of that day's count against your busiest day, so one huge day doesn't turn the rest of the year dark.
- Busy days spill some light onto the days beside them, the way a real curtain of light does.
- The rays are split into seven groups that brighten and fade at different speeds. That makes the whole sky shimmer with one small CSS animation, and it stays still for anyone who asks their device for less motion.
- The randomness is seeded. The same year always gives the same sky.

No dependencies. `npm test` runs the tests, and `node index.js` draws a file on your own machine if you set `GITHUB_TOKEN` and `AURORA_USER`.

## Licence

MIT. Made in Regina, Saskatchewan, where you can see the real ones.
