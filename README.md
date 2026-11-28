# LuckCheck: Parallel Lotto Odds Simulator (6/58)

![LuckCheck Web landing page: "Get a chance to win ₱75,000,000"](docs/banner.png)

LuckCheck simulates millions of 6/58 lotto draws to show how unlikely it is to win. It comes in two parts:

- **LuckCheck Web** (`web/`): a fake lotto site that baits you into betting, then shows you, with a live parallel simulation, that you will almost never win. It runs entirely in the browser and uses Web Workers for the parallel demo. Its goal is to discourage gambling.
- **Python app** (`python-app/`): the original command-line simulator and Tkinter GUI. It runs the same workload **sequentially** and **in parallel** (multiprocessing), compares the simulated odds with the real ones, and reports execution time, speedup and efficiency. These are the official benchmark numbers.

**Course:** S-CSPE003: CS Professional Elective (Parallel and Distributed Computing), BCS42, 1st Semester 2026<br>
**Topic:** Parallel Mathematical Computation<br>
**Members:** Francine Ysabel B. Dalida, Jan Lorenz B. Escander, Marti Kier V. Trance<br>
**Professor:** Sir Allen Joseph Ong

**Live site:** [luckcheck.vercel.app](https://luckcheck.vercel.app/)<br>
**Powerpoint Presentation:** [\[Dalida, Escander, Trance\] LuckCheck – Parallel Lotto Odds Simulator](https://docs.google.com/presentation/d/1VScCa20yzj3L8YkToqJSsw05OgpNsOKsOLdyNduPdUI/edit?usp=sharing)

> LuckCheck is a school project with a fictional brand. It is not a real lottery, takes no payments and collects no data of its own (it only loads fonts from Google Fonts).

## How to check this project

Please try both parts:

1. **Python app (the parallel computation).** It is just two files in `python-app/`, with no extra packages to install.

   ```bash
   cd python-app
   python lotto_simulator.py     # check the terminal output
   python luck_check_gui.py      # visual demo
   ```

   `lotto_simulator.py` prints everything to the **terminal**: the sequential, parallel and threading times, the speedup and efficiency, the simulated vs. real odds, and the scaling test across 1–16 workers. A full run takes about 4–5 minutes (see [How to run it](#how-to-run-it-1) for a quicker demo setting). `luck_check_gui.py` shows the same simulation with a progress bar per worker and a speedup chart.

2. **Web version (the integration).** Open [luckcheck.vercel.app](https://luckcheck.vercel.app/), or run it locally (see [How to run it](#how-to-run-it)). Play a round, then open **How it works** to see the parallel simulation run live in the browser with Web Workers, next to the official Python benchmark.

## LuckCheck Web

### What it does

1. **Intro and landing:** "Lotto tayo?" → "LuckCheck!", then a ₱75,000,000 jackpot banner and a START NOW button.
2. **Pick 6 numbers** from 1 to 58 (or Lucky Pick), then **bet ₱25**.
3. **The draw:** six balls are revealed one by one. Game draws use the browser's `crypto.getRandomValues`.
4. **You lose** (almost always): the page turns into a "reality check" with roast lines, your tries, money spent, best match and the cold facts. Try again, try 1,000 times at once, or pick new numbers. A real 6/6 shows the win screen.
5. **How it works:** the parallel pipeline, a **live run** in your browser (sequential in 1 Web Worker vs. parallel across N workers, with a progress bar per worker, real timings, speedup and efficiency), and the official Python benchmark.

It works on phones and laptops, supports keyboard use, and turns off animations when your device asks for reduced motion.

### How to run it

Requirements: Node.js 22.12 or newer.

```bash
cd web
npm install
npm run dev            # http://localhost:5173
```

Other scripts:

| Command                 | What it does                                                                                     |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| `npm run build`         | Production build into `web/dist`                                                                 |
| `npm run preview`       | Serve the production build locally                                                               |
| `npm run lint`          | Lint with oxlint                                                                                 |
| `npm run check:numbers` | Check every number in `src/lib/lotto.js` and `src/data/benchmark.json` against the sources below |

> On Windows with Smart App Control turned on, unsigned native build tools are blocked. That's why `web/package.json` uses Vite 7 with `esbuild-wasm` and `@rollup/wasm-node` (via npm `overrides`). They behave the same, just a little slower.

### How the live parallel demo works

The browser version mirrors `python-app/lotto_simulator.py`:

1. **Split:** `makeTasks()` gives each worker an equal chunk of draws and its own seed. The last worker takes the leftover.
2. **Simulate:** each Web Worker uses a seeded generator (mulberry32), draws 6 unique numbers per draw, counts matches 0–6, and reports progress every 50,000 draws.
3. **Combine:** the main thread adds up the counts from every worker.
4. **Measure:** `performance.now()` around each run, after an untimed warm-up. Speedup = sequential ÷ parallel, efficiency = speedup ÷ workers.

You can choose 5,000,000 or 10,000,000 draws and 1, 2, 4, 8 or 16 workers (capped at your device's core count, which is the default). The sequential run also happens inside a worker, so the page never freezes and the comparison is fair. Browser results vary by device; the Python numbers below are the official measurement.

## Python app

### Features

- Pick your own 6 numbers (1–58) or use a random ticket
- Sequential run: one process does every draw
- Parallel run: draws are split evenly across worker processes with `multiprocessing.Pool` and `pool.map()`, then the counts are combined
- Threading run (CLI only) to show why threads don't speed up CPU-bound Python code (the Global Interpreter Lock)
- Scaling test across 1, 2, 4, 8 and 16 workers, saved to `scaling_results.csv`
- Simulated odds compared with the theoretical odds, computed with combinations
- A Tkinter GUI with a single animated draw, a live progress bar per worker and a time comparison chart

### Requirements

- Python 3.8 or newer (tested on Python 3.14.3)
- No extra packages. Everything comes from the standard library (`multiprocessing`, `concurrent.futures`, `tkinter`, `csv`, `math`).

> On some Linux distributions Tkinter is a separate package, for example `sudo apt install python3-tk`.

### How to run it

Run both programs from inside `python-app/`:

```bash
cd python-app
python lotto_simulator.py     # command-line version
python luck_check_gui.py      # GUI version
```

**Command-line version.** You'll be asked for:

1. Your ticket: 6 numbers separated by spaces or commas, or press Enter for a random one
2. How many draws to simulate (default 5,000,000)
3. How many worker processes to use (default 8)

Each method is timed 3 times with a 5-second cooldown before each run, and the fastest time is kept, so a full run with the scaling test takes about 4–5 minutes. You can change these values in the `SETTINGS` block at the top of `lotto_simulator.py`. For a quick demo, set `REPEATS = 1` and `RUN_SCALING_TEST = False`.

**GUI version.** Keep `lotto_simulator.py` in the same folder (`python-app/`), because the GUI reuses its functions.

![LuckCheck Tkinter GUI after a single draw and a 5,000,000-draw run with 8 workers](docs/gui.png)

- **Draw once** plays a single animated draw. Matching balls turn gold.
- **Run simulation** runs the sequential and parallel versions, shows a live progress bar for each worker, then fills in the odds table and the speedup chart.

The GUI is for demonstration. Its timings include progress reporting and use a single run, so use the command-line version for official measurements. It is also the offline backup for presentations.

### How it works

1. **Split the work.** `make_tasks()` divides the total draws into one chunk per worker. Each chunk gets its own random seed, so the workers produce independent random streams. If the draws don't divide evenly, the last worker takes the leftover draws.
2. **Simulate.** Each worker draws 6 unique numbers from 1–58 for every draw in its chunk and counts how many match the ticket (0–6).
3. **Combine.** The main process adds the match counts from every worker together.
4. **Compare.** The real odds of matching exactly _k_ numbers are

   ```
   C(6, k) × C(52, 6 − k) / C(58, 6)
   ```

   where `C(58, 6) = 40,475,358` possible tickets.

5. **Measure.** `speedup = sequential time / parallel time` and `efficiency = speedup / workers`.

## Results (official benchmark)

Tested on an Intel Core i5-13450HX laptop (6 performance cores + 4 efficiency cores, 16 threads), Python 3.14.3, plugged in and set to Best Performance mode.

### Execution time (5,000,000 draws, fastest of 3 runs)

| Method                     | Workers | Time (s) | Speedup | Efficiency |
| -------------------------- | ------: | -------: | ------: | ---------: |
| Sequential                 |       1 |     9.47 |   1.00x |       100% |
| Parallel (multiprocessing) |       8 |     2.08 |   4.56x |        57% |
| Threading                  |       8 |     9.55 |   0.99x |        12% |

### Scaling test (from `python-app/scaling_results.csv`)

| Workers | Time (s) | Speedup | Efficiency |
| ------: | -------: | ------: | ---------: |
|       1 |     9.54 |   0.99x |        99% |
|       2 |     4.80 |   1.97x |        99% |
|       4 |     2.58 |   3.67x |        92% |
|       8 |     2.06 |   4.60x |        58% |
|      16 |     1.77 |   5.36x |        34% |

Speedup is almost perfect up to 4 workers. After that it keeps growing, but more slowly, so efficiency drops. The main causes:

- **Only 6 fast cores.** Beyond about 6 workers, some workers run on the slower efficiency cores or share a performance core through hyperthreading.
- **Lower clock speed under full load.** The laptop slows its cores when many are busy, to stay within heat and power limits.
- **Process overhead.** Starting the workers and combining results is a fixed cost in a run of about 2 seconds.

The Karp–Flatt metric supports this: the estimated non-parallel share rose from about 1–3% at 2–4 workers to about 11% at 8, which points to hardware limits and overhead rather than sequential code. Your numbers will differ depending on your CPU.

### Odds accuracy (20,000,000 draws)

To reproduce: run `python lotto_simulator.py` from `python-app/`, enter ticket `7 14 21 28 35 42`, 20,000,000 draws and 8 workers. The seeds are fixed, so the parallel counts are the same every time.

| Matches | Times hit | Expected | Difference |
| ------: | --------: | -------: | ---------: |
|       3 |   218,702 |  218,404 |      +0.1% |
|       4 |     9,919 |    9,828 |      +0.9% |
|       5 |       162 |      154 |      +5.1% |
|       6 |         1 |     0.49 |       luck |

## Key numbers and sources

Every number on the website comes from `web/src/lib/lotto.js` (or `web/src/data/benchmark.json` for the Python results), and `npm run check:numbers` checks them against this table.

| Number                           | Value                           | How it is derived                              | Source                                                                                                      |
| -------------------------------- | ------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Ticket price                     | ₱25 per play                    | PCSO price since Feb 1, 2026 (was ₱20)         | [Philstar](https://www.philstar.com/nation/2026/01/30/2504396/lotto-ticket-prices-now-p25)                  |
| Minimum 6/58 jackpot             | ₱75,000,000                     | PCSO minimum since Feb 1, 2026                 | [Philstar](https://www.philstar.com/nation/2026/02/01/2504865/higher-minimum-pcso-lotto-prizes-start-today) |
| Jackpot odds                     | 1 in 40,475,358                 | C(58,6)                                        | [Inquirer](https://newsinfo.inquirer.net/1041213/7-things-you-should-know-about-the-lotto)                  |
| Expected spend for one jackpot   | ₱1,011,883,950                  | 40,475,358 × ₱25                               | Calculated                                                                                                  |
| Expected wait, 1 ticket per draw | ≈ 259,000 years                 | 40,475,358 ÷ 156 draws a year (Tue, Fri, Sun)  | Schedule from [Rappler](https://www.rappler.com/?p=213802), 2018 (to be confirmed for 2026)                 |
| Expected wait, 1 ticket a day    | ≈ 110,900 years                 | 40,475,358 ÷ 365                               | Calculated (used in the Python app)                                                                         |
| Odds of 3 or more matches        | ≈ 1 in 88                       | (442,000 + 19,890 + 312 + 1) ÷ 40,475,358      | Calculated                                                                                                  |
| Python benchmark                 | 4.56× at 8 workers, 5.36× at 16 | Fastest of 3 runs, 5,000,000 draws, i5-13450HX | Results above                                                                                               |

## Project structure

```
.
├── python-app/                 # official benchmark and offline backup
│   ├── lotto_simulator.py      # core simulation and command-line program
│   ├── luck_check_gui.py       # Tkinter GUI built on top of lotto_simulator.py
│   └── scaling_results.csv     # output of the scaling test
├── docs/banner.png             # README banner (landing page screenshot)
├── web/                        # LuckCheck Web (React + Vite)
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── scripts/check-numbers.mjs
│   └── src/
│       ├── main.jsx, App.jsx
│       ├── components/         # Intro, Landing, Header, Play, Picker, Drawing, Lose, Win, HowItWorks
│       ├── lib/                # lotto.js (numbers, odds, draws), sim.js, runSim.js, useGame.js, motion.js
│       ├── workers/simWorker.js
│       ├── data/benchmark.json # Python results from this README and scaling_results.csv
│       └── styles/             # tokens.css, animations.css, layout.css, how.css
├── .gitignore
└── README.md
```
