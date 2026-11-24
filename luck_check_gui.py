"""
LuckCheck GUI: a visual front end for the parallel lotto odds simulator.

Run it with:  python luck_check_gui.py
Keep lotto_simulator.py in the same folder: this file reuses its functions.

What you can do:
  - Pick your 6 numbers (or a random ticket)
  - Draw once, with an animation, to see how many numbers you match
  - Run the full simulation and watch each worker process fill its progress bar
  - See the odds table, the times, the speedup and the efficiency
"""

import queue
import random
import threading
import time
import tkinter as tk
from tkinter import ttk, messagebox
from multiprocessing import Pool, Manager, cpu_count

from lotto_simulator import NUMBERS, PICK, MAX_NUMBER, make_tasks, combine, theoretical_odds

REPORT_EVERY = 50_000                  # each worker reports its progress after this many draws
DRAW_CHOICES = ["1,000,000", "5,000,000", "10,000,000", "20,000,000"]

# Colors (same look as the slides)
NAVY, GOLD, CREAM, PAPER, BLUE, GREY = "#14213D", "#E8B931", "#F7F5EF", "#ECE8DD", "#2456B8", "#B8B2A3"
FONT = "Segoe UI"


# ---------------- THE SIMULATION (runs inside each worker process) ----------------
def simulate_with_progress(num_draws, ticket, seed, worker_id, progress):
    """Same as simulate_draws in lotto_simulator.py, but it also reports progress to the GUI."""
    rng = random.Random(seed)                     # each worker has its own random generator
    ticket_set = set(ticket)
    match_counts = [0] * (PICK + 1)

    for i in range(1, num_draws + 1):
        draw = rng.sample(NUMBERS, PICK)
        match_counts[len(ticket_set.intersection(draw))] += 1
        if i % REPORT_EVERY == 0 or i == num_draws:
            progress.put((worker_id, i / num_draws))   # tell the GUI how far this worker is

    return match_counts


# ---------------- THE WINDOW ----------------
class LuckCheckApp:
    def __init__(self, root):
        self.root = root
        root.title("LuckCheck: Parallel Lotto Odds Simulator")
        root.configure(bg=CREAM)
        self.messages = queue.Queue()     # results sent from the background thread to the window
        self.progress = None              # progress queue shared with the worker processes
        self.bars = {}                    # worker id -> (bar rectangle, percent label)

        self.build_header()
        left = tk.Frame(root, bg=CREAM)
        left.grid(row=1, column=0, sticky="n", padx=(24, 12), pady=12)
        right = tk.Frame(root, bg=CREAM)
        right.grid(row=1, column=1, sticky="n", padx=(12, 24), pady=12)
        self.build_ticket(left)
        self.build_settings(left)
        self.build_progress(left)
        self.build_results(right)
        self.build_performance(right)

        self.random_ticket()
        self.poll()                       # start checking for messages from the simulation

    # ----- layout -----
    def build_header(self):
        header = tk.Frame(self.root, bg=NAVY)
        header.grid(row=0, column=0, columnspan=2, sticky="ew")
        tk.Label(header, text="LuckCheck", font=(FONT, 26, "bold"), fg=CREAM, bg=NAVY).pack(side="left", padx=24, pady=12)
        tk.Label(header, text="Parallel Lotto Odds Simulator (6/58)", font=(FONT, 13), fg=GOLD, bg=NAVY).pack(side="left", pady=12)

    def section(self, parent, title):
        frame = tk.Frame(parent, bg=PAPER, padx=16, pady=12)
        frame.pack(fill="x", pady=8)
        tk.Label(frame, text=title, font=(FONT, 11, "bold"), fg=BLUE, bg=PAPER).pack(anchor="w")
        return frame

    def build_ticket(self, parent):
        box = self.section(parent, "YOUR TICKET")
        row = tk.Frame(box, bg=PAPER)
        row.pack(anchor="w", pady=6)
        self.ticket_vars = [tk.IntVar() for _ in range(PICK)]
        for var in self.ticket_vars:
            tk.Spinbox(row, from_=1, to=MAX_NUMBER, width=4, textvariable=var, font=(FONT, 14),
                       justify="center").pack(side="left", padx=3)
        tk.Button(row, text="Random ticket", command=self.random_ticket).pack(side="left", padx=10)

        # Lotto balls: the drawn numbers appear here when you press "Draw once"
        self.balls = tk.Canvas(box, width=520, height=80, bg=PAPER, highlightthickness=0)
        self.balls.pack(anchor="w")
        self.draw_message = tk.Label(box, text="Press \"Draw once\" to play a single draw.",
                                     font=(FONT, 11), fg=NAVY, bg=PAPER)
        self.draw_message.pack(anchor="w")

    def build_settings(self, parent):
        box = self.section(parent, "WORKLOAD")
        row = tk.Frame(box, bg=PAPER)
        row.pack(anchor="w", pady=6)
        tk.Label(row, text="Draws:", font=(FONT, 11), bg=PAPER).pack(side="left")
        self.draws_choice = ttk.Combobox(row, values=DRAW_CHOICES, width=11, state="readonly")
        self.draws_choice.set("5,000,000")
        self.draws_choice.pack(side="left", padx=(4, 16))
        tk.Label(row, text=f"Workers (this PC has {cpu_count()}):", font=(FONT, 11), bg=PAPER).pack(side="left")
        self.workers_var = tk.IntVar(value=min(8, cpu_count()))
        tk.Spinbox(row, from_=1, to=16, width=4, textvariable=self.workers_var, font=(FONT, 11)).pack(side="left", padx=4)

        buttons = tk.Frame(box, bg=PAPER)
        buttons.pack(anchor="w", pady=(6, 0))
        self.draw_button = tk.Button(buttons, text="Draw once", command=self.draw_once)
        self.draw_button.pack(side="left")
        self.run_button = tk.Button(buttons, text="Run simulation", command=self.start_simulation,
                                    bg=GOLD, font=(FONT, 11, "bold"))
        self.run_button.pack(side="left", padx=10)

    def build_progress(self, parent):
        box = self.section(parent, "PROGRESS")
        self.status = tk.Label(box, text="Ready.", font=(FONT, 11), fg=NAVY, bg=PAPER)
        self.status.pack(anchor="w")
        self.progress_canvas = tk.Canvas(box, width=520, height=40, bg=PAPER, highlightthickness=0)
        self.progress_canvas.pack(anchor="w", pady=(6, 0))

    def build_results(self, parent):
        box = self.section(parent, "ODDS RESULTS")
        columns = ("matches", "sequential", "parallel", "simulated", "real")
        self.table = ttk.Treeview(box, columns=columns, show="headings", height=4)
        for col, title, width in zip(columns, ["Matches", "Sequential", "Parallel", "Simulated odds", "Real odds"],
                                     [70, 100, 100, 130, 130]):
            self.table.heading(col, text=title)
            self.table.column(col, width=width, anchor="e")
        self.table.pack(pady=6)
        years = theoretical_odds(6) / 365
        tk.Label(box, text=f"Buying 1 ticket a day, you'd expect a jackpot in about {years:,.0f} years.",
                 font=(FONT, 10, "italic"), fg=NAVY, bg=PAPER).pack(anchor="w")

    def build_performance(self, parent):
        box = self.section(parent, "PERFORMANCE")
        self.perf_text = tk.Label(box, text="Run the simulation to see the speedup.", justify="left",
                                  font=(FONT, 11), fg=NAVY, bg=PAPER)
        self.perf_text.pack(anchor="w", pady=6)
        self.chart = tk.Canvas(box, width=540, height=120, bg=PAPER, highlightthickness=0)
        self.chart.pack(anchor="w")

    # ----- ticket and single draw -----
    def random_ticket(self):
        for var, number in zip(self.ticket_vars, sorted(random.sample(NUMBERS, PICK))):
            var.set(number)
        self.show_balls([])

    def read_ticket(self):
        """Return the ticket as a sorted list, or None if it is not 6 different numbers from 1 to 58."""
        try:
            ticket = [var.get() for var in self.ticket_vars]
        except tk.TclError:
            return None
        if len(set(ticket)) == PICK and all(1 <= n <= MAX_NUMBER for n in ticket):
            return sorted(ticket)
        return None

    def show_balls(self, drawn, ticket=()):
        """Draw the lotto balls. Matching numbers are gold, the others grey."""
        self.balls.delete("all")
        for i, number in enumerate(drawn):
            x = 10 + i * 80
            color = GOLD if number in ticket else GREY
            self.balls.create_oval(x, 8, x + 64, 72, fill=color, outline="")
            self.balls.create_text(x + 32, 40, text=str(number), font=(FONT, 18, "bold"), fill=NAVY)

    def draw_once(self):
        ticket = self.read_ticket()
        if ticket is None:
            messagebox.showwarning("Invalid ticket", "Please choose 6 different numbers from 1 to 58.")
            return
        drawn = sorted(random.sample(NUMBERS, PICK))
        self.draw_button.config(state="disabled")
        self.draw_message.config(text="Drawing...")
        self.reveal(drawn, ticket, 1)

    def reveal(self, drawn, ticket, count):
        """Show the drawn balls one at a time, like a real lotto draw."""
        self.show_balls(drawn[:count], ticket)
        if count < PICK:
            self.root.after(450, self.reveal, drawn, ticket, count + 1)
        else:
            matches = len(set(drawn) & set(ticket))
            self.draw_message.config(text=f"You matched {matches} number(s). "
                                          f"Real odds of exactly {matches}: 1 in {theoretical_odds(matches):,.0f}")
            self.draw_button.config(state="normal")

    # ----- progress bars -----
    def make_bars(self, num_workers):
        """One bar for the sequential run, then one bar per worker process."""
        canvas = self.progress_canvas
        canvas.delete("all")
        self.bars = {}
        labels = ["Sequential"] + [f"Worker {i}" for i in range(1, num_workers + 1)]
        canvas.config(height=len(labels) * 24 + 8)
        for row, label in enumerate(labels):
            y = 4 + row * 24
            canvas.create_text(0, y + 9, text=label, anchor="w", font=(FONT, 9), fill=NAVY)
            canvas.create_rectangle(90, y + 2, 460, y + 16, fill="#DDD7C8", outline="")
            bar = canvas.create_rectangle(90, y + 2, 90, y + 16, fill=NAVY if row == 0 else BLUE, outline="")
            percent = canvas.create_text(470, y + 9, text="0%", anchor="w", font=(FONT, 9), fill=NAVY)
            self.bars[row] = (bar, percent, y)

    def update_bar(self, worker_id, fraction):
        bar, percent, y = self.bars[worker_id]
        self.progress_canvas.coords(bar, 90, y + 2, 90 + 370 * fraction, y + 16)
        self.progress_canvas.itemconfig(percent, text=f"{fraction:.0%}")

    # ----- running the simulation -----
    def start_simulation(self):
        ticket = self.read_ticket()
        if ticket is None:
            messagebox.showwarning("Invalid ticket", "Please choose 6 different numbers from 1 to 58.")
            return
        total_draws = int(self.draws_choice.get().replace(",", ""))
        num_workers = max(1, min(16, self.workers_var.get()))

        self.run_button.config(state="disabled")
        self.draw_button.config(state="disabled")
        self.table.delete(*self.table.get_children())
        self.chart.delete("all")
        self.perf_text.config(text="Running...")
        self.make_bars(num_workers)

        # The simulation runs in a background thread so the window stays responsive.
        threading.Thread(target=self.run_simulations, args=(ticket, total_draws, num_workers), daemon=True).start()

    def run_simulations(self, ticket, total_draws, num_workers):
        """Background thread: run the sequential version, then the parallel version."""
        with Manager() as manager:
            self.progress = manager.Queue()       # workers put their progress here

            # 1. Sequential: one process does every draw
            self.messages.put(("status", f"Sequential: 1 process, {total_draws:,} draws..."))
            start = time.perf_counter()
            seq_counts = simulate_with_progress(total_draws, ticket, 0, 0, self.progress)
            seq_time = time.perf_counter() - start

            # 2. Parallel: split the draws into one chunk per worker (same split as lotto_simulator.py)
            self.messages.put(("status", f"Parallel: {num_workers} worker processes..."))
            tasks = make_tasks(total_draws, ticket, num_workers)
            args = [(draws, tkt, seed, i + 1, self.progress) for i, (draws, tkt, seed) in enumerate(tasks)]
            start = time.perf_counter()
            with Pool(num_workers) as pool:
                results = pool.starmap(simulate_with_progress, args)
            par_time = time.perf_counter() - start

            time.sleep(0.3)                        # let the last progress updates reach the window
            self.messages.put(("done", ticket, total_draws, num_workers, seq_counts, combine(results), seq_time, par_time))

    def poll(self):
        """Runs every 100 ms in the window: applies progress updates and results."""
        if self.progress is not None:
            try:
                while True:
                    worker_id, fraction = self.progress.get_nowait()
                    self.update_bar(worker_id, fraction)
            except (queue.Empty, EOFError, OSError, BrokenPipeError):
                pass
        try:
            while True:
                message = self.messages.get_nowait()
                if message[0] == "status":
                    self.status.config(text=message[1])
                elif message[0] == "done":
                    self.progress = None
                    self.show_results(*message[1:])
        except queue.Empty:
            pass
        self.root.after(100, self.poll)

    # ----- results -----
    def show_results(self, ticket, total_draws, num_workers, seq_counts, par_counts, seq_time, par_time):
        for k in range(3, PICK + 1):
            hits = par_counts[k]
            simulated = f"1 in {total_draws / hits:,.0f}" if hits else "never hit"
            self.table.insert("", "end", values=(k, f"{seq_counts[k]:,}", f"{hits:,}", simulated,
                                                 f"1 in {theoretical_odds(k):,.0f}"))

        speedup = seq_time / par_time
        efficiency = speedup / num_workers
        self.perf_text.config(text=f"Sequential: {seq_time:.2f} s     Parallel ({num_workers} workers): {par_time:.2f} s\n"
                                   f"Speedup: {speedup:.2f}x     Efficiency: {efficiency:.0%}")
        self.draw_time_chart(seq_time, par_time, num_workers)
        self.status.config(text=f"Done. Ticket {ticket}, {total_draws:,} draws.")
        self.run_button.config(state="normal")
        self.draw_button.config(state="normal")

    def draw_time_chart(self, seq_time, par_time, num_workers):
        """Two horizontal bars: shorter is faster."""
        self.chart.delete("all")
        rows = [("Sequential", seq_time, NAVY), (f"Parallel ({num_workers})", par_time, BLUE)]
        for i, (label, seconds, color) in enumerate(rows):
            y = 14 + i * 50
            width = 340 * seconds / seq_time
            self.chart.create_text(0, y + 14, text=label, anchor="w", font=(FONT, 10), fill=NAVY)
            self.chart.create_rectangle(110, y, 110 + width, y + 28, fill=color, outline="")
            self.chart.create_text(118 + width, y + 14, text=f"{seconds:.2f} s", anchor="w",
                                   font=(FONT, 10, "bold"), fill=NAVY)


# Required for multiprocessing (especially on Windows)
if __name__ == "__main__":
    root = tk.Tk()
    LuckCheckApp(root)
    root.mainloop()