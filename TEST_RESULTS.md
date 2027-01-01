# Test results

1 January 2027, Apple M5 with 16 GB memory, macOS, Chromium 161.

| Check | Result |
| --- | --- |
| `npm test` | 259 of 259 passed |
| `npm run build` | passed, 2.6 s |
| `npm run e2e` | 42 of 42 passed |

**Unit tests:** field speed and slip, torque, energy balance, four starting methods, converter, lost phase, heat, faults, signals, fit to the data sheets, winding, geometry, all calculators with hand-worked values, import and export, search, lessons, both languages.

**Browser tests:** all 16 views of all 7 motors, every enabled control on all 24 pages, all pages in both languages at 1440 and 390 px without sideways scrolling, start, stop, pause, reset, slow motion, search, all 31 lessons with quiz and saved progress, saving, loading and refusing files, selecting a part by click.

**By eye:** all pages on desktop, six pages on phone size, all lessons.

Found and fixed in the last round: the slip calculator had field speed and shaft speed swapped (it showed −1.35 % instead of 1.33 %). Every calculator now has a test with a hand-worked value.

## Performance

Measured in a browser without a window and without the frame limit, high graphics quality. A normal window is limited by the screen and can behave differently.

| Measurement | Result |
| --- | --- |
| First picture, local server | 0.57 s |
| 1920 × 1080 | 537 to 737 pictures per second |
| Same with double pixel density | 235 to 434 pictures per second |
| Load per picture | 160 to 203 draw calls, 195,000 to 238,000 triangles |
| Download size, compressed | 683 kB scripts and styles |
| Graphics memory after six rounds through 7 motors and 4 views | no growth in buffers, textures or programs |

## Not tested

- The Mac mini with 24 GB named in the brief
- Safari, Firefox, Windows, real phones and tablets
- The workflows on GitHub, because nothing was published
- Results against a real motor on a test bench
