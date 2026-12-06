import { useEffect, useRef, useState } from 'react'
import { BULK_TRIES, PICK, REVEAL_MS, SMALL_WIN_MIN, countMatches, drawSix } from './lotto.js'
import { sfx } from './sound.js'

const START = { ticket: [], drawn: [], revealed: 0, tries: 0, best: 0, small: 0, bulkRun: 0 }

// Game state and actions, ported from the logic block of .docs/design/Play.dc.html.
// It lives in App, so the session counters (tries, spent, best, 3+ hits) survive
// visits to How it works and reset only on reload.
export function useGame(screen, go) {
  const [state, setState] = useState(START)
  const timer = useRef(null)
  const screenRef = useRef(screen)

  useEffect(() => {
    screenRef.current = screen
  })
  useEffect(() => () => clearInterval(timer.current), [])

  const full = state.ticket.length === PICK

  const togglePick = (n) => {
    const has = state.ticket.includes(n)
    if (has) sfx.unpick()
    else if (state.ticket.length < PICK) sfx.pick()
    setState((s) => {
      const has = s.ticket.includes(n)
      if (!has && s.ticket.length >= PICK) return s
      const ticket = has ? s.ticket.filter((x) => x !== n) : [...s.ticket, n]
      return { ...s, ticket: ticket.sort((a, b) => a - b) }
    })
  }

  const luckyPick = () => {
    const ticket = drawSix()
    sfx.lucky()
    setState((s) => ({ ...s, ticket }))
  }
  const clear = () => {
    if (state.ticket.length) sfx.clear()
    setState((s) => ({ ...s, ticket: [] }))
  }

  // One paid try: draw now, reveal one ball every REVEAL_MS, then show the result.
  const play = () => {
    if (state.ticket.length !== PICK) return
    const drawn = drawSix()
    const matches = countMatches(drawn, state.ticket)
    clearInterval(timer.current)
    sfx.bet()
    sfx.rattle()
    // The whole result is counted now (the counters are only shown after the reveal),
    // so a draw abandoned mid-reveal still lands in best and 3+ hits.
    setState((s) => ({
      ...s,
      drawn,
      revealed: 0,
      tries: s.tries + 1,
      best: Math.max(s.best, matches),
      small: s.small + (matches >= SMALL_WIN_MIN ? 1 : 0),
    }))
    go('drawing')

    let revealed = 0
    timer.current = setInterval(() => {
      revealed++
      if (revealed <= PICK) {
        // Sounds only while the visitor is still watching the draw.
        if (screenRef.current === 'drawing') {
          sfx.reveal(state.ticket.includes(drawn[revealed - 1]))
          if (revealed < PICK) setTimeout(() => screenRef.current === 'drawing' && sfx.rattle(), 120)
        }
        setState((s) => ({ ...s, revealed }))
        return
      }
      clearInterval(timer.current)
      // If the visitor left mid-draw (e.g. to How it works), don't pull them back.
      if (screenRef.current === 'drawing') {
        if (matches === PICK) sfx.win()
        else sfx.lose()
        go(matches === PICK ? 'win' : 'lose')
      }
    }, REVEAL_MS)
  }

  // "Lose faster": BULK_TRIES draws at once, stopping early only on a jackpot.
  const bulk = () => {
    const s = state
    let best = s.best
    let small = s.small
    let last = s.drawn
    let played = 0
    let hit6 = false
    for (let i = 0; i < BULK_TRIES; i++) {
      last = drawSix()
      played++
      const m = countMatches(last, s.ticket)
      if (m > best) best = m
      if (m >= SMALL_WIN_MIN) small++
      if (m === PICK) {
        hit6 = true
        break
      }
    }
    setState({ ...s, drawn: last, revealed: PICK, tries: s.tries + played, best, small, bulkRun: s.bulkRun + 1 })
    // Staying on the lose screen: no navigation (and no scroll jump), as in the mockup.
    if (hit6) {
      sfx.win()
      go('win')
    } else sfx.bulk()
  }

  const newNumbers = () => {
    clearInterval(timer.current)
    sfx.click()
    setState((s) => ({ ...s, ticket: [], drawn: [], revealed: 0 }))
    go('picker')
  }

  return { ...state, full, togglePick, luckyPick, clear, play, bulk, newNumbers }
}
