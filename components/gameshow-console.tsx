'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronRight, CircleHelp, Keyboard, Play, RotateCcw, Settings2, Square, Trophy, Volume2 } from 'lucide-react'

type Team = { id: 1 | 2; name: string; color: 'blue' | 'red'; key: string }
type Winner = { team: Team; key: string } | null

const defaults: Team[] = [
  { id: 1, name: 'Team Blau', color: 'blue', key: 'a' },
  { id: 2, name: 'Team Rot', color: 'red', key: 'l' },
]

const SOUNDS = {
  intro: '/gameshow-intro_OCYXRQe.mp3',
  voicechair: '/the-voicechair-choice-button-sound-effect_fa4raAv.mp3',
  correct: '/correct.mp3',
  wrong: '/soundboard-1.mp3',
  win: '/win-gameshow.mp3',
} as const

export function GameshowConsole() {
  const [teams, setTeams] = useState<Team[]>(defaults)
  const [view, setView] = useState<'setup' | 'live'>('setup')
  const [armed, setArmed] = useState(false)
  const [winner, setWinner] = useState<Winner>(null)
  const [saved, setSaved] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const coolingRef = useRef<Set<string>>(new Set())
  const [coolingKeys, setCoolingKeys] = useState<string[]>([])

  const playSound = useCallback((src: string, cooldownMs = 2000) => {
    if (coolingRef.current.has(src)) return
    coolingRef.current.add(src)
    setCoolingKeys(Array.from(coolingRef.current))
    setTimeout(() => {
      coolingRef.current.delete(src)
      setCoolingKeys(Array.from(coolingRef.current))
    }, cooldownMs)
    if (audioRef.current) { audioRef.current.pause() }
    const audio = new Audio(src)
    audioRef.current = audio
    audio.play().catch(() => { /* autoplay blocked until user interaction */ })
  }, [])

  const stopSound = useCallback(() => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.currentTime = 0 }
  }, [])

  useEffect(() => {
    const stored = window.localStorage.getItem('gameshow-config')
    if (stored) {
      try { setTeams(JSON.parse(stored)) } catch { /* use defaults */ }
    }
  }, [])

  useEffect(() => {
    window.localStorage.setItem('gameshow-config', JSON.stringify(teams))
  }, [teams])

  useEffect(() => {
    if (!armed || winner) return
    const handleKey = (event: KeyboardEvent) => {
      const pressed = event.key.toLowerCase()
      const team = teams.find((item) => item.key === pressed)
      if (team) {
        event.preventDefault()
        setWinner({ team, key: pressed })
        setArmed(false)
        playSound(SOUNDS.voicechair)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [armed, winner, teams, playSound])

  const startGame = () => { setView('live'); setWinner(null); setArmed(true) }
  const nextRound = () => { setWinner(null); setArmed(true) }
  const reset = () => { setView('setup'); setWinner(null); setArmed(false) }
  const updateTeam = (id: 1 | 2, field: 'name' | 'key', value: string) => {
    setTeams((current) => current.map((team) => team.id === id ? { ...team, [field]: field === 'key' ? value.slice(-1).toLowerCase() : value } : team))
    setSaved(false)
  }
  const save = () => { window.localStorage.setItem('gameshow-config', JSON.stringify(teams)); setSaved(true); setTimeout(() => setSaved(false), 1800) }
  const keyHints = useMemo(() => teams.map((team) => team.key.toUpperCase()).join('  ·  '), [teams])

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/70 bg-card/80 px-6 py-5 backdrop-blur md:px-10">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Keyboard /></div>
            <div><p className="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-muted-foreground">Live Controller</p><h1 className="font-mono text-lg font-bold tracking-tight">BUZZ<span className="text-primary">//</span>SHOW</h1></div>
          </div>
          <div className="flex items-center gap-3"><span className="hidden font-mono text-xs text-muted-foreground sm:block">LOCAL SESSION · AUTOSAVED</span><button aria-label="Hilfe" className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"><CircleHelp /></button></div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-8 md:px-10 lg:grid-cols-[minmax(0,1fr)_330px] lg:py-12">
        <section>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="mb-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-primary">{view === 'setup' ? '01 / Setup' : '02 / Live Game'}</p><h2 className="text-balance text-4xl font-semibold tracking-tight md:text-5xl">{view === 'setup' ? 'Ready to play?' : winner ? 'Buzzer locked' : 'Eyes on the question'}</h2><p className="mt-3 max-w-xl leading-6 text-muted-foreground">{view === 'setup' ? 'Konfiguriere die beiden Teams und ihre Buzzer-Tasten. Die Einstellungen werden automatisch in diesem Browser gespeichert.' : winner ? 'Der erste Impuls wurde registriert. Alle weiteren Eingaben sind pausiert.' : 'Die Runde ist offen. Die erste registrierte Taste gewinnt.'}</p></div><div className="rounded-full border border-border px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{view === 'setup' ? 'Configuration' : armed ? 'Listening' : 'Paused'}</div></div>

          {view === 'setup' ? <div className="grid gap-4 md:grid-cols-2">{teams.map((team) => <TeamCard key={team.id} team={team} onChange={updateTeam} />)}</div> : <LiveBoard teams={teams} winner={winner} />}

          <div className="mt-12 flex flex-wrap items-center gap-3">{view === 'setup' ? <button onClick={startGame} className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 font-mono text-sm font-bold text-primary-foreground shadow-sm transition-transform hover:-translate-y-0.5"><Play data-icon="inline-start" /> Spiel starten <ChevronRight data-icon="inline-end" /></button> : <><button onClick={nextRound} disabled={!winner} className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 font-mono text-sm font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40"><RotateCcw /> Nächste Runde</button><button onClick={reset} className="rounded-xl border border-border px-5 py-3 font-mono text-sm font-bold hover:bg-muted">Setup öffnen</button></>}</div>
        </section>

        <aside className="lg:border-l lg:border-border lg:pl-8"><div className="mb-6 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground"><Settings2 className="size-4" /> Controller status</div><div className="flex flex-col gap-3"><StatusRow label="Teams verbunden" value="2 / 2" ok /><StatusRow label="Tasten registriert" value={keyHints} ok={teams.every((team) => team.key)} /><StatusRow label="Round lock" value={winner ? 'ACTIVE' : 'READY'} ok={!winner} /></div><div className="mt-8 rounded-2xl border border-border bg-card p-5"><div className="flex items-center justify-between"><p className="font-mono text-xs font-bold uppercase tracking-wider">Soundboard</p><Volume2 className="size-4 text-muted-foreground" /></div><p className="mt-2 text-sm leading-5 text-muted-foreground">Lokale Sound-Trigger</p><button type="button" onClick={stopSound} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-3 font-mono text-sm font-bold uppercase tracking-wider transition-colors hover:bg-muted"><Square className="size-4" /> Stopp</button><div className="mt-3 grid gap-3"><SoundButton label="Gameshow Intro" onPlay={() => playSound(SOUNDS.intro)} disabled={coolingKeys.includes(SOUNDS.intro)} className="bg-violet-200 hover:bg-violet-300" /><SoundButton label="Correct Answer" onPlay={() => playSound(SOUNDS.correct)} disabled={coolingKeys.includes(SOUNDS.correct)} className="bg-emerald-200 hover:bg-emerald-300" /><SoundButton label="Falsche Antwort" onPlay={() => playSound(SOUNDS.wrong)} disabled={coolingKeys.includes(SOUNDS.wrong)} className="bg-rose-200 hover:bg-rose-300" /><SoundButton label="Win Gameshow" onPlay={() => playSound(SOUNDS.win)} disabled={coolingKeys.includes(SOUNDS.win)} className="bg-amber-200 hover:bg-amber-300" /></div></div></aside>
      </div>
    </main>
  )
}

function TeamCard({ team, onChange }: { team: Team; onChange: (id: 1 | 2, field: 'name' | 'key', value: string) => void }) {
  const blue = team.color === 'blue'
  return <div className={`rounded-2xl border-2 bg-card p-6 shadow-sm ${blue ? 'border-blue-600' : 'border-red-600'}`}><div className="mb-8 flex items-center justify-between"><div className={`size-3 rounded-full ${blue ? 'bg-blue-600' : 'bg-red-600'}`} /><span className="font-mono text-xs font-bold text-muted-foreground">TEAM 0{team.id}</span></div><label className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground" htmlFor={`name-${team.id}`}>Teamname</label><input id={`name-${team.id}`} value={team.name} onChange={(e) => onChange(team.id, 'name', e.target.value)} className="mb-6 w-full border-b border-border bg-transparent pb-3 text-xl font-semibold outline-none focus:border-primary" /><label className="mb-2 block font-mono text-[10px] font-bold uppercase tracking-widest text-muted-foreground" htmlFor={`key-${team.id}`}>Buzzer-Taste</label><div className="flex items-center gap-3"><input id={`key-${team.id}`} value={team.key.toUpperCase()} maxLength={1} onChange={(e) => onChange(team.id, 'key', e.target.value)} className="size-14 rounded-xl border border-border bg-muted text-center font-mono text-xl font-bold uppercase outline-none focus:border-primary focus:ring-2 focus:ring-ring/30" /><span className="text-sm text-muted-foreground">Keyboard-Taste drücken oder eingeben</span></div></div>
}

function LiveBoard({ teams, winner }: { teams: Team[]; winner: Winner }) {
  return <div className="relative grid min-h-[480px] gap-4 md:grid-cols-2">{teams.map((team) => <div key={team.id} className={`flex flex-col items-center justify-center gap-5 rounded-2xl border-4 p-8 text-center transition-all ${team.color === 'blue' ? 'border-blue-500 bg-blue-500/25' : 'border-red-500 bg-red-500/25'}`}><span className="font-mono text-sm font-bold uppercase tracking-widest text-muted-foreground">Team 0{team.id}</span>{winner?.team.id === team.id && <Trophy className="size-12 text-foreground" />}<p className="text-5xl font-bold tracking-tight">{team.name}</p><p className="font-mono text-lg text-muted-foreground">Taste <kbd className="rounded-md border border-border bg-background/60 px-3 py-1.5 text-xl font-bold text-foreground">{team.key.toUpperCase()}</kbd></p></div>)}{winner && (() => { const blue = winner.team.color === 'blue'; return <div role="dialog" aria-modal="true" aria-labelledby="winner-title" className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-background p-6"><div className={`w-full max-w-2xl rounded-3xl border-8 p-12 text-center shadow-2xl ${blue ? 'border-blue-500 bg-blue-500/15' : 'border-red-500 bg-red-500/15'}`}><div className={`mx-auto mb-6 flex size-28 items-center justify-center rounded-full text-white shadow-lg ${blue ? 'bg-blue-500' : 'bg-red-500'}`}><Trophy className="size-14" /></div><p className={`font-mono text-base font-bold uppercase tracking-[0.25em] ${blue ? 'text-blue-500' : 'text-red-500'}`}>First trigger</p><h3 id="winner-title" className="mt-3 text-7xl font-bold tracking-tight">{winner.team.name}</h3><p className="mt-4 text-2xl text-muted-foreground">hat zuerst gedrückt</p><div className={`mt-8 inline-flex items-center gap-2 rounded-full px-5 py-2.5 font-mono text-lg font-bold text-white ${blue ? 'bg-blue-500' : 'bg-red-500'}`}><Check className="size-5" /> Taste {winner.key.toUpperCase()} registriert</div></div></div> })()}</div>
}

function SoundButton({ label, onPlay, disabled, className }: { label: string; onPlay: () => void; disabled: boolean; className: string }) { return <button type="button" onClick={onPlay} disabled={disabled} className={`flex items-center gap-3 rounded-xl px-4 py-4 text-left font-semibold text-neutral-800 shadow-sm transition-transform hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 ${className}`}><Volume2 className="size-5 shrink-0" /><span className="text-base">{label}</span></button> }

function StatusRow({ label, value, ok }: { label: string; value: string; ok: boolean }) { return <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3"><span className="text-sm text-muted-foreground">{label}</span><span className="flex items-center gap-2 font-mono text-xs font-bold"><span className={`size-2 rounded-full ${ok ? 'bg-primary' : 'bg-destructive'}`} />{value}</span></div> }

export default GameshowConsole
