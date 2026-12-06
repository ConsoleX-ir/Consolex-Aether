import type { WidgetKind } from "@/contracts/types";
import { ClockWidget } from "@/features/clock/ClockWidget";
import { FocusPanel } from "@/features/focus/FocusPanel";
import { TasksPanel } from "@/features/tasks/TasksPanel";
import { NotesPanel } from "@/features/notes/NotesPanel";
import { SoundscapePanel } from "@/features/audio/SoundscapePanel";
import { MusicPlayer } from "@/features/audio/MusicPlayer";
import { StatsPanel } from "@/features/stats/StatsPanel";
import { CalendarWidget, GoalsWidget, QuoteWidget, WeatherWidget } from "@/features/widgets/misc";
export const WIDGET_LABELS:Record<WidgetKind,string>={clock:"Clock",focus:"Focus timer",tasks:"Tasks",notes:"Notes",calendar:"Calendar",goals:"Daily goals",weather:"Weather",quote:"Quote of the day",music:"Music player",stats:"Focus statistics",soundscape:"Soundscape"};
export function WidgetBody({kind}:{kind:WidgetKind}){switch(kind){case "clock":return <ClockWidget/>;case "focus":return <FocusPanel compact/>;case "tasks":return <TasksPanel compact/>;case "notes":return <NotesPanel compact/>;case "soundscape":return <SoundscapePanel compact/>;case "music":return <MusicPlayer compact/>;case "stats":return <StatsPanel compact/>;case "calendar":return <CalendarWidget/>;case "goals":return <GoalsWidget/>;case "quote":return <QuoteWidget/>;case "weather":return <WeatherWidget/>}}