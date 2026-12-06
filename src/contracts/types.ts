export type QualityTier="low"|"balanced"|"high";export type GlassMaterial="clear"|"frosted"|"smoked"|"crystal"|"obsidian";export type FontChoice="sans"|"display"|"serif"|"mono";
export interface AppearanceSettings{themeId:string;accent:string;material:GlassMaterial;glass:number;blur:number;refraction:number;jelly:number;motion:number;speed:number;font:FontChoice;quality:QualityTier;reducedMotion:"system"|"on"|"off"}
export type EffectId="rain"|"fog"|"snow"|"particles"|"stars"|"dust"|"clouds"|"rays"|"condensation"|"reflections";export interface EffectSetting{enabled:boolean;intensity:number}
export type BackgroundKind="gradient"|"image"|"video"|"procedural";export type ProceduralScene="aurora"|"ember"|"tide"|"nebula";
export interface BackgroundSettings{kind:BackgroundKind;source:string;scene:ProceduralScene;brightness:number;saturation:number;contrast:number;blur:number;overlay:number;motion:number;speed:number;volume:number;transitionMs:number;effects:Record<EffectId,EffectSetting>}
export interface ClockSettings{style:"digital"|"analog";hour12:boolean;seconds:boolean;dateStyle:"full"|"long"|"medium"|"none";weekday:boolean;timezone:string;scale:number;font:FontChoice;weight:number;tracking:number;glow:boolean}
export type FocusMode="pomodoro"|"deep"|"short"|"long"|"stopwatch"|"custom";export type FocusPhase="focus"|"shortBreak"|"longBreak";export type FocusStatus="idle"|"running"|"paused"|"done";
export interface FocusConfig{pomodoroMin:number;shortBreakMin:number;longBreakMin:number;cyclesBeforeLong:number;autoStartBreaks:boolean;autoStartFocus:boolean;deepMin:number;shortMin:number;longMin:number;customMin:number;dailyGoalMin:number}
export interface SessionRecord{id:string;mode:FocusMode;phase:FocusPhase;plannedMs:number;actualMs:number;startedAt:number;endedAt:number;completed:boolean;taskId:string|null}
export interface FocusState{mode:FocusMode;phase:FocusPhase;status:FocusStatus;endsAt:number|null;remainingMs:number;startedAt:number|null;elapsedBaseMs:number;cycleIndex:number;plannedMs:number;activeTaskId:string|null;sessionId:string|null}
export type Priority="low"|"medium"|"high"|"urgent";export interface Task{id:string;title:string;notes:string;priority:Priority;dueDate:string|null;category:string;tags:string[];completed:boolean;completedAt:number|null;createdAt:number;order:number;sessionIds:string[]}
export interface Note{id:string;title:string;body:string;pinned:boolean;kind:"note"|"journal";date:string|null;createdAt:number;updatedAt:number}
export type SoundId="rain"|"thunder"|"forest"|"birds"|"ocean"|"wind"|"fireplace"|"coffee"|"library"|"night"|"white"|"pink"|"brown";export interface LayerState{volume:number;active:boolean;muted:boolean}
export interface SoundPreset{id:string;name:string;layers:Partial<Record<SoundId,{volume:number;active:boolean}>>}
export interface MediaItem{id:string;name:string;kind:"image"|"video"|"audio";path:string;origin:"bundled"|"imported";addedAt:number}
export type RepeatMode="off"|"all"|"one";export interface MusicPrefs{queue:string[];volume:number;repeat:RepeatMode;shuffle:boolean}
export interface AudioSettings{master:number;muted:boolean;fadeMs:number;layers:Record<SoundId,LayerState>;presets:SoundPreset[];music:MusicPrefs}
export type WidgetKind="clock"|"focus"|"tasks"|"notes"|"calendar"|"goals"|"weather"|"quote"|"music"|"stats"|"soundscape";
export interface WidgetInstance{id:string;kind:WidgetKind;x:number;y:number;w:number;h:number;visible:boolean;z:number;settings:Record<string,string|number|boolean>}
export interface WorkspaceLayout{id:string;name:string;widgets:WidgetInstance[];builtin?:boolean}export interface WidgetSettings{layouts:WorkspaceLayout[];activeLayoutId:string;snap:boolean}
export interface NotificationSettings{enabled:boolean;sessions:boolean;breaks:boolean;sound:boolean;volume:number}
export interface WindowPrefs{minimizeToTray:boolean;alwaysOnTop:boolean;launchAtStartup:boolean;startMinimized:boolean}
export interface WeatherSettings{enabled:boolean;label:string;lat:number|null;lon:number|null;unit:"c"|"f"}export interface WeatherCache{tempC:number;code:number;wind:number;fetchedAt:number;label:string}
export interface CustomTheme{id:string;name:string;appearance:Partial<AppearanceSettings>;background:Partial<Pick<BackgroundSettings,"kind"|"source"|"scene"|"overlay">>;createdAt:number}
export interface Settings{version:1;appearance:AppearanceSettings;background:BackgroundSettings;clock:ClockSettings;focus:FocusConfig;notifications:NotificationSettings;window:WindowPrefs;weather:WeatherSettings;audio:AudioSettings;widgets:WidgetSettings;themes:CustomTheme[];media:MediaItem[]}
export interface ExportEnvelope{app:"aether";kind:"settings";version:1;exportedAt:number;settings:Settings}
export type Route="sanctuary"|"focus"|"tasks"|"notes"|"soundscape"|"stats"|"studio";export interface Toast{id:string;title:string;body?:string;tone:"info"|"success"|"error"}