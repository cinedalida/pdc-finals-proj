# LuckCheck: Parallel Lotto Odds Simulator (6/58)

LuckCheck simulates millions of 6/58 lotto draws to estimate the odds of matching 3, 4, 5 or all 6 numbers on your ticket. It runs the same workload **sequentially** and **in parallel** (multiprocessing), then compares the simulated odds with the real ones and reports the execution time, speedup and efficiency.

**Course:** S-CSPE003: CS Professional Elective (Parallel and Distributed Computing), BCS42, 1st Semester 2026
**Topic:** Parallel Mathematical Computation
**Members:** Francine Ysabel B. Dalida, Jan Lorenz B. Escander, Marti Kier V. Trance
**Professor:** Sir Allen Joseph Ong

## Features

- Pick your own 6 numbers (1–58) or use a random ticket
- Sequential run: one process does every draw
- Parallel run: draws are split evenly across worker processes with `multiprocessing.Pool` and `pool.map()`, then the counts are combined
- Threading run (CLI only) to show why threads don't speed up CPU-bound Python code (the Global Interpreter Lock)
- Scaling test across 1, 2, 4, 8 and 16 workers, saved to `scaling_results.csv`
- Simulated odds compared with the theoretical odds, computed with combinations
- A Tkinter GUI with a single animated draw, a live progress bar per worker and a time comparison chart

## Requirements

- Python 3.8 or newer (tested on Python 3.14.3)
- No extra packages. Everything comes from the standard library (`multiprocessing`, `concurrent.futures`, `tkinter`, `csv`, `math`).

> On some Linux distributions Tkinter is a separate package, for example `sudo apt install python3-tk`.

## How to run

### Command-line version

```bash
python lotto_simulator.py
```

You'll be asked for:
1. Your ticket: 6 numbers separated by spaces or commas, or press Enter for a random one
2. How many draws to simulate (default 5,000,000)
3. How many worker processes to use (default 8)

Each method is timed 3 times with a 5-second cooldown before each run, and the fastest time is kept, so a full run with the scaling test takes about 4–5 minutes. You can change these values in the `SETTINGS` block at the top of `lotto_simulator.py`. For a quick demo, set `REPEATS = 1` and `RUN_SCALING_TEST = False`.

### GUI version

```bash
python luck_check_gui.py
```

Keep `lotto_simulator.py` in the same folder, because the GUI reuses its functions.

- **Draw once** plays a single animated draw. Matching balls turn gold.
- **Run simulation** runs the sequential and parallel versions, shows a live progress bar for each worker, then fills in the odds table and the speedup chart.

The GUI is for demonstration. Its timings include progress reporting and use a single run, so use the command-line version for official measurements.

## How it works

1. **Split the work.** `make_tasks()` divides the total draws into one chunk per worker. Each chunk gets its own random seed, so the workers produce independent random streams. If the draws don't divide evenly, the last worker takes the leftover draws.
2. **Simulate.** Each worker draws 6 unique numbers from 1–58 for every draw in its chunk and counts how many match the ticket (0–6).
3. **Combine.** The main process adds the match counts from every worker together.
4. **Compare.** The real odds of matching exactly *k* numbers are

   ```
   C(6, k) × C(52, 6 − k) / C(58, 6)
   ```

   where `C(58, 6) = 40,475,358` possible tickets.
5. **Measure.** `speedup = sequential time / parallel time` and `efficiency = speedup / workers`.

## Results

Tested on an Intel Core i5-13450HX laptop (6 performance cores + 4 efficiency cores, 16 threads), Python 3.14.3, plugged in and set to Best Performance mode.

### Execution time (5,000,000 draws, fastest of 3 runs)

| Method | Workers | Time (s) | Speedup | Efficiency |
|---|--:|--:|--:|--:|
| Sequential | 1 | 9.47 | 1.00x | 100% |
| Parallel (multiprocessing) | 8 | 2.08 | 4.56x | 57% |
| Threading | 8 | 9.55 | 0.99x | 12% |

### Scaling test (from `scaling_results.csv`)

| Workers | Time (s) | Speedup | Efficiency |
|--------:|---------:|--------:|-----------:|
| 1       | 9.54     | 0.99x   | 99%        |
| 2       | 4.80     | 1.97x   | 99%        |
| 4       | 2.58     | 3.67x   | 92%        |
| 8       | 2.06     | 4.60x   | 58%        |
| 16      | 1.77     | 5.36x   | 34%        |

Speedup is almost perfect up to 4 workers. After that it keeps growing, but more slowly, so efficiency drops. The main causes:

- **Only 6 fast cores.** Beyond about 6 workers, some workers run on the slower efficiency cores or share a performance core through hyperthreading.
- **Lower clock speed under full load.** The laptop slows its cores when many are busy, to stay within heat and power limits.
- **Process overhead.** Starting the workers and combining results is a fixed cost in a run of about 2 seconds.

The Karp–Flatt metric supports this: the estimated non-parallel share rose from about 1–3% at 2–4 workers to about 11% at 8, which points to hardware limits and overhead rather than sequential code. Your numbers will differ depending on your CPU.

### Odds accuracy (20,000,000 draws)

To reproduce: run `python lotto_simulator.py`, enter ticket `7 14 21 28 35 42`, 20,000,000 draws and 8 workers. The seeds are fixed, so the parallel counts are the same every time.

| Matches | Times hit | Expected | Difference |
|--:|--:|--:|--:|
| 3 | 218,702 | 218,404 | +0.1% |
| 4 | 9,919 | 9,828 | +0.9% |
| 5 | 162 | 154 | +5.1% |
| 6 | 1 | 0.49 | luck |

## Project structure

```
.
├── lotto_simulator.py    # Core simulation and command-line program
├── luck_check_gui.py     # Tkinter GUI built on top of lotto_simulator.py
├── scaling_results.csv   # Output of the scaling test
└── README.md
```
