# LuckCheck: Parallel Lotto Odds Simulator (6/58)

LuckCheck simulates millions of 6/58 lotto draws to estimate the odds of matching 3, 4, 5 or all 6 numbers on your ticket. It runs the same workload **sequentially** and **in parallel** (multiprocessing), then compares the simulated odds with the real ones and reports the execution time, speedup and efficiency.

Final project for Parallel Computing (BCS42, Semester 1).

## Features

- Pick your own 6 numbers (1–58) or use a random ticket
- Sequential run: one process does every draw
- Parallel run: draws are split evenly across worker processes with `multiprocessing.Pool`, then the counts are combined
- Threading run (CLI only) to show why threads don't speed up CPU-bound Python code (the GIL)
- Scaling test across 1, 2, 4, 8 and 16 workers, saved to `scaling_results.csv`
- Simulated odds compared with the theoretical odds, computed with combinations
- A Tkinter GUI with a single animated draw, a live progress bar per worker and a time comparison chart

## Requirements

- Python 3.8 or newer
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

Each method is timed 3 times with a 5-second cooldown before each run, and the fastest time is kept, so a full run with the scaling test takes a few minutes. You can change these values in the `SETTINGS` block at the top of `lotto_simulator.py`.

### GUI version

```bash
python luck_check_gui.py
```

Keep `lotto_simulator.py` in the same folder, because the GUI reuses its functions.

- **Draw once** plays a single animated draw. Matching balls turn gold.
- **Run simulation** runs the sequential and parallel versions, shows a live progress bar for each worker, then fills in the odds table and the speedup chart.

## How it works

1. **Split the work.** `make_tasks()` divides the total draws into one chunk per worker. Each chunk gets its own random seed, so the workers produce independent random streams.
2. **Simulate.** Each worker draws 6 unique numbers from 1–58 for every draw in its chunk and counts how many match the ticket (0–6).
3. **Combine.** The main process adds the match counts from every worker together.
4. **Compare.** The real odds of matching exactly *k* numbers are

   ```
   C(6, k) × C(52, 6 − k) / C(58, 6)
   ```

   where `C(58, 6) = 40,475,358` possible tickets.
5. **Measure.** `speedup = sequential time / parallel time` and `efficiency = speedup / workers`.

## Sample results

Scaling test with 5,000,000 draws (from `scaling_results.csv`):

| Workers | Time (s) | Speedup | Efficiency |
|--------:|---------:|--------:|-----------:|
| 1       | 9.54     | 0.99x   | 99%        |
| 2       | 4.80     | 1.97x   | 99%        |
| 4       | 2.58     | 3.67x   | 92%        |
| 8       | 2.06     | 4.60x   | 58%        |
| 16      | 1.77     | 5.36x   | 34%        |

Speedup is almost perfect up to 4 workers. After that it keeps growing, but more slowly, so efficiency drops. The likely causes are the limited number of physical cores, process startup and communication overhead, and the sequential step that combines the results (Amdahl's law). Your numbers will differ depending on your CPU.

## Project structure

```
.
├── lotto_simulator.py    # Core simulation and command-line program
├── luck_check_gui.py     # Tkinter GUI built on top of lotto_simulator.py
├── scaling_results.csv   # Output of the scaling test
└── README.md
```
