import React from 'react';
import {
  Bell,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import type { CompositionId } from '../types/studio';
import {
  DEFAULT_PUEBLO_AUDIO_MIX,
  type PuebloAudioMix,
} from '../utils/ambientAudio';
import {
  DEFAULT_MEADOW_AUDIO_MIX,
  MEADOW_AUDIO_PRESETS,
  type DreamChordMood,
  type MeadowAudioMix,
} from '../utils/dreamAudio';
import {
  DEFAULT_SOLOLOCO_AUDIO_MIX,
  type SoloLocoAudioMix,
} from '../utils/soloLocoAudio';

interface AudioMixerPanelProps {
  compositionId: CompositionId;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  meadowMix: MeadowAudioMix;
  onChangeMeadowMix: (next: MeadowAudioMix) => void;
  onPreviewChime: () => void;
  onPreviewStep: () => void;
  soloLocoMix: SoloLocoAudioMix;
  onChangeSoloLocoMix: (next: SoloLocoAudioMix) => void;
  onPreviewAlarm: () => void;
  puebloMix: PuebloAudioMix;
  onChangePuebloMix: (next: PuebloAudioMix) => void;
  onPreviewBell: () => void;
}

const pct = (value: number) => `${Math.round(value * 100)}%`;

interface SliderRowProps {
  label: string;
  value: number;
  display?: string;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  onToggleMute?: () => void;
  muted?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  value,
  display,
  min = 0,
  max = 1,
  step = 0.01,
  onChange,
  onToggleMute,
  muted,
  actionLabel,
  onAction,
}) => (
  <div className="space-y-1.5 rounded-md border border-[#1E1E24] bg-[#141418] px-3 py-2.5">
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px] font-medium text-[#E4E4E7]">{label}</span>
      <div className="flex items-center gap-1.5">
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="rounded border border-[#27272F] bg-[#1B1B22] px-1.5 py-0.5 text-[10px] font-medium text-[#D4D4D8] transition-colors hover:border-[#F2B705]/60 hover:text-[#F2B705]"
          >
            {actionLabel}
          </button>
        )}
        <span className="w-10 text-right font-mono text-[10px] tabular-nums text-[#8C8C96]">
          {display ?? pct(value)}
        </span>
        {onToggleMute && (
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? `Activar ${label}` : `Silenciar ${label}`}
            className={`flex h-5 w-5 items-center justify-center rounded transition-colors ${
              muted
                ? 'bg-[#27272F] text-[#71717A]'
                : 'text-[#F2B705] hover:bg-[#23232A]'
            }`}
          >
            {muted ? (
              <VolumeX className="h-3 w-3" />
            ) : (
              <Volume2 className="h-3 w-3" />
            )}
          </button>
        )}
      </div>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="studio-slider w-full"
    />
  </div>
);

export const AudioMixerPanel: React.FC<AudioMixerPanelProps> = ({
  compositionId,
  audioEnabled,
  onToggleAudio,
  voiceEnabled,
  onToggleVoice,
  meadowMix,
  onChangeMeadowMix,
  onPreviewChime,
  onPreviewStep,
  soloLocoMix,
  onChangeSoloLocoMix,
  onPreviewAlarm,
  puebloMix,
  onChangePuebloMix,
  onPreviewBell,
}) => {
  const isMeadow = compositionId === 'meadow3d';
  const isSoloLoco = compositionId === 'sololoco3d';
  const isPueblo = compositionId === 'pueblo';

  if (!isMeadow && !isSoloLoco && !isPueblo) {
    return (
      <div className="space-y-3 p-4">
        <div className="rounded-lg border border-dashed border-[#27272F] bg-[#141418] p-4 text-center">
          <Volume2 className="mx-auto mb-2 h-5 w-5 text-[#71717A]" />
          <p className="text-xs font-medium text-[#D4D4D8]">
            Sin pistas de ambiente en esta plantilla
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-[#71717A]">
            Cambia a <span className="text-[#D4D4D8]">Pradera 35mm</span> o{' '}
            <span className="text-[#D4D4D8]">En este pueblo...</span> para editar
            sus elementos de audio en vivo.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-3.5">
      {/* Master Switch & Reset */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleAudio}
          className={`flex flex-1 items-center justify-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
            audioEnabled
              ? 'border-[#F2B705]/60 bg-[#F2B705]/12 text-[#F2B705]'
              : 'border-[#27272F] bg-[#141418] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-white'
          }`}
        >
          {audioEnabled ? (
            <Volume2 className="h-3.5 w-3.5" />
          ) : (
            <VolumeX className="h-3.5 w-3.5" />
          )}
          <span>{audioEnabled ? 'Audio activo' : 'Audio silenciado'}</span>
        </button>

        <button
          type="button"
          title="Restablecer mezcla"
          aria-label="Restablecer mezcla"
          onClick={() =>
            isMeadow
              ? onChangeMeadowMix({ ...DEFAULT_MEADOW_AUDIO_MIX })
              : isSoloLoco
              ? onChangeSoloLocoMix({ ...DEFAULT_SOLOLOCO_AUDIO_MIX })
              : onChangePuebloMix({ ...DEFAULT_PUEBLO_AUDIO_MIX })
          }
          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-md border border-[#27272F] bg-[#141418] text-[#8C8C96] transition-colors hover:border-[#3F3F46] hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {isMeadow && (
        <>
          {/* Quick Mood Presets */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-medium uppercase tracking-wider text-[#71717A]">
              Preajustes de atmósfera
            </span>
            <div className="grid grid-cols-3 gap-1">
              {MEADOW_AUDIO_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangeMeadowMix({ ...preset.mix })}
                  className="rounded border border-[#27272F] bg-[#141418] px-1.5 py-1.5 text-[10px] font-medium text-[#D4D4D8] transition-colors hover:border-[#F2B705]/60 hover:text-[#F2B705]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <SliderRow
            label="Volumen maestro"
            value={meadowMix.master}
            onChange={(master) => onChangeMeadowMix({ ...meadowMix, master })}
          />

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-[#71717A]">
              <Wind className="h-3 w-3" />
              <span>Elementos del sueño</span>
            </div>

            <SliderRow
              label="Brisa / Viento"
              value={meadowMix.wind}
              muted={meadowMix.wind <= 0.005}
              onToggleMute={() =>
                onChangeMeadowMix({
                  ...meadowMix,
                  wind: meadowMix.wind > 0.005 ? 0 : DEFAULT_MEADOW_AUDIO_MIX.wind,
                })
              }
              onChange={(wind) => onChangeMeadowMix({ ...meadowMix, wind })}
            />

            <SliderRow
              label="Calidez del viento"
              value={meadowMix.windTone}
              min={140}
              max={620}
              step={5}
              display={`${Math.round(meadowMix.windTone)} Hz`}
              onChange={(windTone) => onChangeMeadowMix({ ...meadowMix, windTone })}
            />

            <SliderRow
              label="Acordes de ensueño"
              value={meadowMix.chords}
              muted={meadowMix.chords <= 0.005}
              onToggleMute={() =>
                onChangeMeadowMix({
                  ...meadowMix,
                  chords: meadowMix.chords > 0.005 ? 0 : DEFAULT_MEADOW_AUDIO_MIX.chords,
                })
              }
              onChange={(chords) => onChangeMeadowMix({ ...meadowMix, chords })}
            />

            <div className="grid grid-cols-3 gap-1 rounded-md border border-[#1E1E24] bg-[#141418] p-1">
              {(
                [
                  { id: 'melancholic', label: 'Melancólica' },
                  { id: 'bright', label: 'Luminosa' },
                  { id: 'deep', label: 'Profunda' },
                ] as Array<{ id: DreamChordMood; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeMeadowMix({ ...meadowMix, chordMood: m.id })}
                  className={`rounded py-1 text-[10px] font-medium transition-colors ${
                    meadowMix.chordMood === m.id
                      ? 'bg-[#27272F] text-[#F2B705]'
                      : 'text-[#8C8C96] hover:text-[#E4E4E7]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <SliderRow
              label="Brillo celestial"
              value={meadowMix.shimmer}
              muted={meadowMix.shimmer <= 0.005}
              onToggleMute={() =>
                onChangeMeadowMix({
                  ...meadowMix,
                  shimmer:
                    meadowMix.shimmer > 0.005 ? 0 : DEFAULT_MEADOW_AUDIO_MIX.shimmer,
                })
              }
              onChange={(shimmer) => onChangeMeadowMix({ ...meadowMix, shimmer })}
            />

            <SliderRow
              label="Campanillas lejanas"
              value={meadowMix.chimes}
              muted={meadowMix.chimes <= 0.005}
              actionLabel="Probar"
              onAction={onPreviewChime}
              onToggleMute={() =>
                onChangeMeadowMix({
                  ...meadowMix,
                  chimes: meadowMix.chimes > 0.005 ? 0 : DEFAULT_MEADOW_AUDIO_MIX.chimes,
                })
              }
              onChange={(chimes) => onChangeMeadowMix({ ...meadowMix, chimes })}
            />

            <SliderRow
              label="Frecuencia campanillas"
              value={meadowMix.chimeIntervalSec}
              min={2}
              max={10}
              step={0.2}
              display={`${meadowMix.chimeIntervalSec.toFixed(1)}s`}
              onChange={(chimeIntervalSec) =>
                onChangeMeadowMix({ ...meadowMix, chimeIntervalSec })
              }
            />

            <SliderRow
              label="Pasos / Latidos sordos"
              value={meadowMix.steps}
              muted={meadowMix.steps <= 0.005}
              actionLabel="Probar"
              onAction={onPreviewStep}
              onToggleMute={() =>
                onChangeMeadowMix({
                  ...meadowMix,
                  steps: meadowMix.steps > 0.005 ? 0 : DEFAULT_MEADOW_AUDIO_MIX.steps,
                })
              }
              onChange={(steps) => onChangeMeadowMix({ ...meadowMix, steps })}
            />

            <SliderRow
              label="Reverberación liminal"
              value={meadowMix.reverb}
              onChange={(reverb) => onChangeMeadowMix({ ...meadowMix, reverb })}
            />
          </div>

          <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-[#71717A]">
            <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-[#F2B705]" />
            <span>
              Los cambios se aplican al instante mientras se reproduce la escena.
            </span>
          </p>
        </>
      )}

      {isSoloLoco && (
        <>
          <SliderRow
            label="Volumen maestro"
            value={soloLocoMix.master}
            onChange={(master) => onChangeSoloLocoMix({ ...soloLocoMix, master })}
          />

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-[#71717A]">
              <Wind className="h-3 w-3" />
              <span>Banda sonora · 9 actos</span>
            </div>

            <SliderRow
              label="Ambiente (viento y ciudad)"
              value={soloLocoMix.ambience}
              muted={soloLocoMix.ambience <= 0.005}
              onToggleMute={() =>
                onChangeSoloLocoMix({
                  ...soloLocoMix,
                  ambience:
                    soloLocoMix.ambience > 0.005
                      ? 0
                      : DEFAULT_SOLOLOCO_AUDIO_MIX.ambience,
                })
              }
              onChange={(ambience) =>
                onChangeSoloLocoMix({ ...soloLocoMix, ambience })
              }
            />

            <SliderRow
              label="Pad emocional"
              value={soloLocoMix.pad}
              muted={soloLocoMix.pad <= 0.005}
              onToggleMute={() =>
                onChangeSoloLocoMix({
                  ...soloLocoMix,
                  pad: soloLocoMix.pad > 0.005 ? 0 : DEFAULT_SOLOLOCO_AUDIO_MIX.pad,
                })
              }
              onChange={(pad) => onChangeSoloLocoMix({ ...soloLocoMix, pad })}
            />

            <SliderRow
              label="Piano / Melodía lejana"
              value={soloLocoMix.melody}
              muted={soloLocoMix.melody <= 0.005}
              onToggleMute={() =>
                onChangeSoloLocoMix({
                  ...soloLocoMix,
                  melody:
                    soloLocoMix.melody > 0.005
                      ? 0
                      : DEFAULT_SOLOLOCO_AUDIO_MIX.melody,
                })
              }
              onChange={(melody) => onChangeSoloLocoMix({ ...soloLocoMix, melody })}
            />

            <SliderRow
              label="Efectos (6:30, latidos)"
              value={soloLocoMix.sfx}
              muted={soloLocoMix.sfx <= 0.005}
              actionLabel="Alarma"
              onAction={onPreviewAlarm}
              onToggleMute={() =>
                onChangeSoloLocoMix({
                  ...soloLocoMix,
                  sfx: soloLocoMix.sfx > 0.005 ? 0 : DEFAULT_SOLOLOCO_AUDIO_MIX.sfx,
                })
              }
              onChange={(sfx) => onChangeSoloLocoMix({ ...soloLocoMix, sfx })}
            />

            <SliderRow
              label="Reverberación"
              value={soloLocoMix.reverb}
              onChange={(reverb) => onChangeSoloLocoMix({ ...soloLocoMix, reverb })}
            />
          </div>

          <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-[#71717A]">
            <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-[#F2B705]" />
            <span>
              La armonía y el ambiente cambian automáticamente en cada una de las 9 escenas.
            </span>
          </p>
        </>
      )}

      {isPueblo && (
        <>
          <button
            type="button"
            onClick={onToggleVoice}
            className={`flex w-full items-center justify-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
              voiceEnabled
                ? 'border-[#F2B705]/60 bg-[#F2B705]/12 text-[#F2B705]'
                : 'border-[#27272F] bg-[#141418] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-white'
            }`}
          >
            {voiceEnabled ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
            <span>{voiceEnabled ? 'Voz en off activa' : 'Voz en off silenciada'}</span>
          </button>

          <SliderRow
            label="Volumen maestro"
            value={puebloMix.master}
            onChange={(master) => onChangePuebloMix({ ...puebloMix, master })}
          />

          <SliderRow
            label="Viento de montaña"
            value={puebloMix.wind}
            muted={puebloMix.wind <= 0.005}
            onToggleMute={() =>
              onChangePuebloMix({
                ...puebloMix,
                wind: puebloMix.wind > 0.005 ? 0 : DEFAULT_PUEBLO_AUDIO_MIX.wind,
              })
            }
            onChange={(wind) => onChangePuebloMix({ ...puebloMix, wind })}
          />

          <SliderRow
            label="Acordes nostálgicos"
            value={puebloMix.chords}
            muted={puebloMix.chords <= 0.005}
            onToggleMute={() =>
              onChangePuebloMix({
                ...puebloMix,
                chords: puebloMix.chords > 0.005 ? 0 : DEFAULT_PUEBLO_AUDIO_MIX.chords,
              })
            }
            onChange={(chords) => onChangePuebloMix({ ...puebloMix, chords })}
          />

          <SliderRow
            label="Campana lejana"
            value={puebloMix.bell}
            muted={puebloMix.bell <= 0.005}
            actionLabel="Tocar"
            onAction={onPreviewBell}
            onToggleMute={() =>
              onChangePuebloMix({
                ...puebloMix,
                bell: puebloMix.bell > 0.005 ? 0 : DEFAULT_PUEBLO_AUDIO_MIX.bell,
              })
            }
            onChange={(bell) => onChangePuebloMix({ ...puebloMix, bell })}
          />

          <SliderRow
            label="Grillos nocturnos"
            value={puebloMix.crickets}
            muted={puebloMix.crickets <= 0.005}
            onToggleMute={() =>
              onChangePuebloMix({
                ...puebloMix,
                crickets: puebloMix.crickets > 0.005 ? 0 : DEFAULT_PUEBLO_AUDIO_MIX.crickets,
              })
            }
            onChange={(crickets) => onChangePuebloMix({ ...puebloMix, crickets })}
          />

          <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-[#71717A]">
            <Bell className="mt-0.5 h-3 w-3 shrink-0 text-[#F2B705]" />
            <span>Ajusta cada pista ambiental sin interrumpir la narración.</span>
          </p>
        </>
      )}
    </div>
  );
};
