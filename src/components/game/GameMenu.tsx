import { useEffect, useState } from "react";
import { BookOpen, Settings2, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import type { Settings } from "@/game/save";
import { fillNames } from "@/game/names";
import { SparkGame } from "./SparkGame";

export interface DialogueEntry { text: string; speaker: string | null }

export function GameMenu({ settings, onSettings, history, onRestart, playing }: { settings: Settings; onSettings: (value: Settings) => void; history: DialogueEntry[]; onRestart: () => void; playing: boolean }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [vibration, setVibration] = useState(false);
  useEffect(() => { setVibration(typeof navigator.vibrate === "function"); }, []);
  const toggle = (key: "sound" | "effects" | "voices" | "motion" | "haptics", label: string, detail: string, disabled = false) => <label className="setting-row" key={key}><span><span className="block text-2xl font-bold">{label}</span><span className="block text-lg text-muted-foreground">{detail}</span></span><Switch aria-label={label} checked={settings[key]} disabled={disabled} onCheckedChange={value => onSettings({ ...settings, [key]: value })} className="h-7 w-11 rounded-none [&>span]:rounded-none" /></label>;
  return <div className="flex items-center gap-2">
    {playing ? <Dialog><DialogTrigger asChild><button type="button" aria-label="История реплик" className="toolbar-btn"><BookOpen size={20} /></button></DialogTrigger><DialogContent className="game-modal"><DialogTitle className="font-pixel text-sm text-primary">История реплик</DialogTitle><DialogDescription>Последние реплики этого прохождения.</DialogDescription><div className="max-h-[55dvh] overflow-y-auto space-y-4">{history.length ? history.map((entry, i) => <div key={i} className="border-l-2 border-secondary pl-3"><p className="text-lg text-neon-cyan">{entry.speaker ? fillNames(entry.speaker, settings.names) : "История"}</p><p className="text-2xl leading-7">{fillNames(entry.text, settings.names)}</p></div>) : <p>Реплики появятся здесь по мере игры.</p>}</div></DialogContent></Dialog> : null}
    <Dialog><DialogTrigger asChild><button type="button" aria-label="Зажги ночные искры" className="toolbar-btn text-spark"><Sparkles size={20} /></button></DialogTrigger><DialogContent className="game-modal"><DialogTitle className="font-pixel text-sm text-primary">Зажги ночные искры</DialogTitle><DialogDescription>Мини-игра: успей зажечь гирлянду.</DialogDescription><SparkGame motion={settings.motion} /></DialogContent></Dialog>
    <Dialog open={open} onOpenChange={value => { setOpen(value); setConfirm(false); }}><DialogTrigger asChild><button type="button" aria-label="Настройки" className="toolbar-btn"><Settings2 size={20} /></button></DialogTrigger><DialogContent className="game-modal"><DialogTitle className="font-pixel text-sm text-primary">Настройки</DialogTitle><DialogDescription>Твоя маленькая карманная история.</DialogDescription>
      <div className="max-h-[60dvh] overflow-y-auto pr-1">
        {toggle("sound", "Музыка", "Та самая 8-битная мелодия")}
        {toggle("effects", "Ретро-звуки", "Кнопки, искры и мурчание")}
        {toggle("voices", "Голоса героев", "Каждый говорит своим 8-битным голосом")}
        {toggle("motion", "Живые эффекты", "Снег, огоньки и дыхание героев")}
        {toggle("haptics", "Виброотклик", vibration ? "Лёгкий отклик при нажатии" : "Этот браузер не поддерживает вибрацию", !vibration)}
        <div className="py-3"><p className="mb-2 text-2xl font-bold">Имена героев</p><div className="grid grid-cols-2 gap-2">{(["full", "short"] as const).map(mode => <button key={mode} aria-pressed={settings.names === mode} className="menu-choice" onClick={() => onSettings({ ...settings, names: mode })}>{mode === "full" ? "Алина и Саша" : "Аля и Шура"}</button>)}</div></div>
        <div className="py-3"><p className="mb-2 text-2xl font-bold">Скорость реплик</p><div className="grid grid-cols-3 gap-2">{(["slow", "normal", "instant"] as const).map((speed, i) => <button key={speed} aria-pressed={settings.textSpeed === speed} className="menu-choice" onClick={() => onSettings({ ...settings, textSpeed: speed })}>{["Медленно", "Обычно", "Сразу"][i]}</button>)}</div></div>
        {confirm ? <div className="border-2 border-primary p-3 space-y-2"><p className="text-xl">Начать заново? Текущий прогресс будет сброшен.</p><button className="menu-choice w-full" onClick={() => { onRestart(); setOpen(false); }}>Да, начать заново</button><button className="menu-choice w-full" onClick={() => setConfirm(false)}>Отмена</button></div> : <button className="menu-choice mt-3 w-full" onClick={() => setConfirm(true)}>Начать заново</button>}
        <p className="mt-4 text-lg text-muted-foreground">Прогресс сохраняется на этом устройстве. Системная настройка уменьшения движения также учитывается.</p>
      </div>
    </DialogContent></Dialog>
  </div>;
}