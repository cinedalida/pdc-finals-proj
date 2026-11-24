"""
LuckCheck: A Parallel Lotto Odds Simulator (6/58)

Simulates millions of lotto draws two ways and compares the results:
  1. Sequential - one process does all the draws
  2. Parallel   - the draws are split across several worker processes

It shows the match counts, simulated vs. theoretical odds,
execution times, speedup, and efficiency.
"""

import csv
import random
import time
from concurrent.futures import ThreadPoolExecutor
from math import comb
from multiprocessing import Pool, cpu_count

# ---------------- SETTINGS ----------------
DEFAULT_DRAWS = 5_000_000            # used if the user just presses Enter
DEFAULT_WORKERS = 8                  # used if the user just presses Enter
REPEATS = 3                          # time each run this many times, keep the fastest
COOLDOWN = 5                         # seconds to rest the CPU before each timed run
RUN_THREADING_TEST = True            # also compare with threading (extra)
RUN_SCALING_TEST = True              # also test different numbers of workers
WORKER_COUNTS = [1, 2, 4, 8, 16]     # worker counts for the scaling test

MAX_NUMBER = 58                      # numbers go from 1 to 58
PICK = 6                             # 6 numbers per draw
NUMBERS = range(1, MAX_NUMBER + 1)


# ---------------- 1. SET THE TICKET AND WORKLOAD ----------------
def ask_ticket():
    """Let the user enter 6 numbers, or pick a random ticket."""
    text = input("Enter 6 numbers from 1-58 (or press Enter for a random ticket): ").strip()
    if not text:
        return sorted(random.sample(NUMBERS, PICK))

    try:
        numbers = [int(n) for n in text.replace(",", " ").split()]
    except ValueError:
        numbers = []

    # Valid ticket = exactly 6 different numbers, all from 1 to 58
    if len(numbers) == PICK and len(set(numbers)) == PICK and all(1 <= n <= MAX_NUMBER for n in numbers):
        return sorted(numbers)

    print("Invalid ticket. Please enter 6 different numbers from 1 to 58.")
    return ask_ticket()


def ask_number(prompt, default):
    """Ask for a positive whole number. Pressing Enter uses the default."""
    text = input(f"{prompt} (press Enter for {default:,}): ").strip().replace(",", "")
    if not text:
        return default
    if text.isdigit() and int(text) > 0:
        return int(text)

    print("Please enter a positive whole number.")
    return ask_number(prompt, default)


# ---------------- 2. THE SIMULATION ----------------
def simulate_draws(task):
    """Simulate lotto draws and count how many times we match 0-6 numbers.
    task = (number of draws, ticket, random seed)"""
    num_draws, ticket, seed = task
    rng = random.Random(seed)        # each worker gets its own random generator
    ticket_set = set(ticket)
    match_counts = [0] * (PICK + 1)  # index = number of matches (0 to 6)

    for _ in range(num_draws):
        draw = rng.sample(NUMBERS, PICK)              # draw 6 unique numbers
        matches = len(ticket_set.intersection(draw))  # count matching numbers
        match_counts[matches] += 1

    return match_counts


def make_tasks(total_draws, ticket, num_workers):
    """Split the draws evenly into one task per worker, each with its own seed."""
    chunk = total_draws // num_workers
    chunks = [chunk] * num_workers
    chunks[-1] += total_draws % num_workers   # last worker takes any leftover
    return [(chunks[i], ticket, i + 1) for i in range(num_workers)]


def combine(results):
    """Add up the match counts returned by all workers."""
    return [sum(counts) for counts in zip(*results)]


def run_sequential(total_draws, ticket):
    """Sequential version: one process does all the draws."""
    return simulate_draws((total_draws, ticket, 0))


def run_parallel(total_draws, ticket, num_workers):
    """Parallel version: a process pool runs one chunk of draws per worker."""
    tasks = make_tasks(total_draws, ticket, num_workers)
    with Pool(num_workers) as pool:
        results = pool.map(simulate_draws, tasks)   # send one chunk to each worker
    return combine(results)                          # main process combines the counts


def run_threading(total_draws, ticket, num_workers):
    """Comparison only: the same chunks, but run in threads inside one process."""
    tasks = make_tasks(total_draws, ticket, num_workers)
    with ThreadPoolExecutor(max_workers=num_workers) as executor:
        results = list(executor.map(simulate_draws, tasks))
    return combine(results)


# ---------------- 3. MEASURE PERFORMANCE ----------------
def timed(func, *args):
    """Run a function REPEATS times. Return (its result, the fastest time in seconds).
    Slower runs are caused by other programs or heat, not by our code,
    so the fastest run is the most accurate measurement."""
    times = []
    for _ in range(REPEATS):
        time.sleep(COOLDOWN)                 # let the CPU cool down first
        start = time.perf_counter()
        result = func(*args)
        times.append(time.perf_counter() - start)
    return result, min(times)


def warm_up(ticket, num_workers):
    """Start the worker processes once before timing, so first-time startup isn't counted."""
    run_parallel(10_000, ticket, num_workers)


# ---------------- 4. DISPLAY OUTPUT ----------------
def theoretical_odds(matches):
    """Real odds of matching exactly k numbers (returns the '1 in X' value)."""
    total_combos = comb(MAX_NUMBER, PICK)                        # 40,475,358
    ways = comb(PICK, matches) * comb(MAX_NUMBER - PICK, PICK - matches)
    return total_combos / ways


def show_odds_table(seq_counts, par_counts, total_draws):
    """Print sequential and parallel match counts next to the real odds."""
    print(f"\n{'Matches':<9}{'Sequential':>12}{'Parallel':>12}{'Simulated Odds':>18}{'Real Odds':>18}")
    print("-" * 69)
    for k in range(3, PICK + 1):
        hits = par_counts[k]
        simulated = f"1 in {total_draws / hits:,.0f}" if hits else "never hit"
        real = f"1 in {theoretical_odds(k):,.0f}"
        print(f"{k:<9}{seq_counts[k]:>12,}{hits:>12,}{simulated:>18}{real:>18}")
    print("(Each run uses different random seeds, so counts differ slightly but follow the same odds.)")


def show_performance_row(label, seconds, seq_time, workers):
    """Print one row of the performance table."""
    speedup = seq_time / seconds
    efficiency = speedup / workers
    print(f"{label:<18}{workers:>8}{seconds:>11.2f}{speedup:>10.2f}x{efficiency:>12.0%}")


def run_scaling_test(total_draws, ticket, seq_time):
    """Test different numbers of workers and save the results to a CSV file."""
    print("\n=== SCALING TEST ===")
    print(f"{'Workers':<10}{'Time (s)':>10}{'Speedup':>11}{'Efficiency':>12}")
    print("-" * 43)

    rows = []
    for workers in WORKER_COUNTS:
        warm_up(ticket, workers)
        _, t = timed(run_parallel, total_draws, ticket, workers)
        speedup = seq_time / t
        efficiency = speedup / workers
        rows.append([workers, round(t, 2), round(speedup, 2), round(efficiency * 100)])
        print(f"{workers:<10}{t:>10.2f}{speedup:>10.2f}x{efficiency:>12.0%}")

    with open("scaling_results.csv", "w", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["Workers", "Time (s)", "Speedup", "Efficiency (%)"])
        writer.writerows(rows)
    print("\nSaved to scaling_results.csv (use it to make charts).")


# ---------------- MAIN PROGRAM ----------------
def main():
    print("=" * 69)
    print("        LUCKCHECK: PARALLEL LOTTO ODDS SIMULATOR (6/58)")
    print("=" * 69)

    # 1. Set the ticket and the workload
    ticket = ask_ticket()
    total_draws = ask_number("Number of draws to simulate", DEFAULT_DRAWS)
    num_workers = ask_number(f"Number of worker processes (this PC has {cpu_count()})", DEFAULT_WORKERS)

    print(f"\nYour ticket : {ticket}")
    print(f"Draws       : {total_draws:,}")
    print(f"Workers     : {num_workers}")
    print(f"Timing      : fastest of {REPEATS} runs")
    print("Tip: keep this window in front and don't use the PC while it runs.")

    # 2. Sequential run
    print("\nRunning sequential simulation...")
    seq_counts, seq_time = timed(run_sequential, total_draws, ticket)

    # 3. Parallel run (warm up first so process startup isn't timed)
    print("Running parallel simulation...")
    warm_up(ticket, num_workers)
    par_counts, par_time = timed(run_parallel, total_draws, ticket, num_workers)

    # 4. Threading run (extra comparison)
    if RUN_THREADING_TEST:
        print("Running threading simulation (for comparison)...")
        _, th_time = timed(run_threading, total_draws, ticket, num_workers)

    # 5. Display the odds
    print("\n=== ODDS RESULTS ===")
    show_odds_table(seq_counts, par_counts, total_draws)
    print(f"Check: sequential counted {sum(seq_counts):,} draws, parallel counted {sum(par_counts):,}.")

    # 6. Display the performance
    print(f"\n=== PERFORMANCE (fastest of {REPEATS} runs) ===")
    print(f"{'Method':<18}{'Workers':>8}{'Time (s)':>11}{'Speedup':>11}{'Efficiency':>12}")
    print("-" * 60)
    show_performance_row("Sequential", seq_time, seq_time, 1)
    show_performance_row("Parallel", par_time, seq_time, num_workers)
    if RUN_THREADING_TEST:
        show_performance_row("Threading", th_time, seq_time, num_workers)

    # 7. Fun fact: how long to expect a jackpot buying 1 ticket a day
    years = theoretical_odds(6) / 365
    print(f"\nBuying 1 ticket a day, you'd expect a jackpot in about {years:,.0f} years.")

    if RUN_SCALING_TEST:
        run_scaling_test(total_draws, ticket, seq_time)


# Required for multiprocessing (especially on Windows)
if __name__ == "__main__":
    main()