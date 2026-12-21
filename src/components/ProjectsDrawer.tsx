import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Cloud,
  CloudUpload,
  Copy,
  FolderOpen,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatProjectDate,
  MAX_PROJECT_NAME_LENGTH,
  type SaveStatus,
  type StudioProject,
} from '../types/projects';
import {
  COMPOSITIONS,
  type AspectRatioId,
  type CompositionId,
} from '../types/studio';

const TEMPLATE_OPTIONS: CompositionId[] = [
  'blank',
  'sololoco3d',
  'meadow3d',
  'pueblo',
  'gyro3d',
  'monoliths3d',
  'editorial',
  'data',
];
const FORMAT_OPTIONS: AspectRatioId[] = ['16:9', '2.39:1', '1:1', '9:16'];

interface ProjectsDrawerProps {
  isOpen: boolean;
  user: User | null;
  authReady: boolean;
  projects: StudioProject[];
  activeProjectId: string | null;
  loadingProjects: boolean;
  saveStatus: SaveStatus;
  errorMessage: string | null;
  onClose: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onCreateProject: (params: {
    name: string;
    compositionId: CompositionId;
    aspectRatio: AspectRatioId;
  }) => void;
  onSaveCurrentAsProject: (name: string) => void;
  onManualSave: () => void;
  onOpenProject: (project: StudioProject) => void;
  onRenameProject: (id: string, name: string) => void;
  onDuplicateProject: (project: StudioProject) => void;
  onDeleteProject: (id: string) => void;
  onUploadLocalProject: (project: StudioProject) => void;
}

export const ProjectsDrawer: React.FC<ProjectsDrawerProps> = ({
  isOpen,
  user,
  authReady,
  projects,
  activeProjectId,
  loadingProjects,
  saveStatus,
  errorMessage,
  onClose,
  onSignIn,
  onSignOut,
  onCreateProject,
  onSaveCurrentAsProject,
  onManualSave,
  onOpenProject,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
  onUploadLocalProject,
}) => {
  const [creatingMode, setCreatingMode] = useState<'none' | 'new' | 'saveCurrent'>('none');
  const [newName, setNewName] = useState('');
  const [newTemplate, setNewTemplate] = useState<CompositionId>('blank');
  const [newFormat, setNewFormat] = useState<AspectRatioId>('16:9');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setCreatingMode('none');
      setEditingId(null);
      setConfirmDeleteId(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && editingId === null && creatingMode === 'none') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, editingId, creatingMode, onClose]);

  if (!isOpen) return null;

  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;

    if (creatingMode === 'saveCurrent') {
      onSaveCurrentAsProject(trimmed);
    } else {
      onCreateProject({
        name: trimmed,
        compositionId: newTemplate,
        aspectRatio: newFormat,
      });
    }
    setNewName('');
    setCreatingMode('none');
  };

  const handleStartRename = (project: StudioProject, e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDeleteId(null);
    setEditingId(project.id);
    setEditingName(project.name);
  };

  const handleCommitRename = (id: string) => {
    const trimmed = editingName.trim();
    if (trimmed) {
      onRenameProject(id, trimmed);
    }
    setEditingId(null);
  };

  const statusLabel =
    saveStatus === 'saving'
      ? 'Guardando...'
      : saveStatus === 'saved'
      ? 'Guardado en la nube'
      : saveStatus === 'unsaved'
      ? 'Cambios pendientes'
      : saveStatus === 'error'
      ? 'Error al guardar'
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label="Menú de proyectos"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
        onClick={onClose}
      />

      {/* Slide-over panel */}
      <aside className="relative z-10 flex h-full w-full max-w-[380px] flex-col border-r border-[#232329] bg-[#0F0F13] shadow-2xl">
        {/* Header */}
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#232329] px-5">
          <div className="flex items-center gap-2.5">
            <FolderOpen className="h-4 w-4 text-[#F2B705]" />
            <h2
              className="text-sm font-semibold tracking-tight text-[#F4F4F5]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Proyectos
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú de proyectos"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#8C8C96] transition-colors hover:bg-[#1C1C22] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Account bar */}
        <div className="shrink-0 border-b border-[#1E1E24] bg-[#121217] px-5 py-3.5">
          {!authReady ? (
            <p className="text-xs text-[#8C8C96]">Verificando sesión...</p>
          ) : user ? (
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Usuario'}
                    className="h-8 w-8 shrink-0 rounded-full border border-white/10 object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#27272F] text-xs font-semibold text-[#F4F4F5]">
                    {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-[#F4F4F5]">
                    {user.displayName || 'Cuenta conectada'}
                  </p>
                  <p className="truncate text-[11px] text-[#8C8C96]">
                    {statusLabel || 'Sincronización activa'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onSignOut}
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#8C8C96] transition-colors hover:bg-[#1E1E26] hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-xs leading-relaxed text-[#A1A1AA]">
                Inicia sesión con Google para guardar y reutilizar tus proyectos en la nube en cualquier dispositivo.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-[#34343E] bg-[#1A1A22] px-3 py-2 text-xs font-medium text-[#F4F4F5] transition-colors hover:border-[#F2B705] hover:bg-[#22222C]"
              >
                <LogIn className="h-3.5 w-3.5 text-[#F2B705]" />
                <span>Continuar con Google</span>
              </button>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="shrink-0 space-y-2 border-b border-[#1E1E24] px-5 py-3.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setCreatingMode('new');
                setNewName('');
              }}
              className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-[#F2B705] px-3 py-2 text-xs font-semibold text-[#0A0A0D] transition-colors hover:bg-[#FFD036]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Nuevo proyecto</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCreatingMode('saveCurrent');
                setNewName('');
              }}
              className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-[#2C2C36] bg-[#17171D] px-3 py-2 text-xs font-medium text-[#E4E4E7] transition-colors hover:border-[#4B4B57] hover:text-white"
            >
              <Save className="h-3.5 w-3.5 text-[#A1A1AA]" />
              <span>Guardar copia</span>
            </button>
          </div>

          {activeProjectId && user && (
            <button
              type="button"
              onClick={onManualSave}
              disabled={saveStatus === 'saving'}
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-[#27272F] bg-[#141418] px-3 py-1.5 text-[11px] font-medium text-[#A1A1AA] transition-colors hover:border-[#3F3F46] hover:text-white disabled:opacity-50"
            >
              <Cloud className="h-3.5 w-3.5" />
              <span>
                {saveStatus === 'saving'
                  ? 'Guardando cambios...'
                  : 'Guardar cambios ahora'}
              </span>
            </button>
          )}

          {creatingMode !== 'none' && (
            <form
              onSubmit={handleSubmitCreate}
              className="mt-2 space-y-3 rounded-lg border border-[#2D2D37] bg-[#141419] p-3.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#F4F4F5]">
                  {creatingMode === 'saveCurrent'
                    ? 'Guardar escena actual como...'
                    : 'Crear proyecto nuevo'}
                </span>
                <button
                  type="button"
                  onClick={() => setCreatingMode('none')}
                  aria-label="Cancelar"
                  className="text-[#71717A] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <input
                type="text"
                autoFocus
                required
                maxLength={MAX_PROJECT_NAME_LENGTH}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ej: Intro canal, Reel café..."
                className="w-full rounded-md border border-[#2E2E38] bg-[#0F0F13] px-3 py-2 text-xs text-[#F4F4F5] placeholder-[#52525B] focus:border-[#F2B705] focus:outline-none"
              />

              {creatingMode === 'new' && (
                <>
                  <div className="space-y-1.5">
                    <span className="text-[11px] text-[#71717A]">Plantilla inicial</span>
                    <div className="grid grid-cols-2 gap-1">
                      {TEMPLATE_OPTIONS.map((id) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setNewTemplate(id)}
                          className={`truncate rounded border px-2 py-1.5 text-left text-[11px] transition-colors ${
                            newTemplate === id
                              ? 'border-[#F2B705] bg-[#1D1D24] font-medium text-[#F4F4F5]'
                              : 'border-[#232329] bg-[#0F0F13] text-[#8C8C96] hover:text-[#E4E4E7]'
                          }`}
                        >
                          {COMPOSITIONS[id].shortName}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] text-[#71717A]">Formato</span>
                    <div className="grid grid-cols-4 gap-1 rounded-md bg-[#0F0F13] p-1">
                      {FORMAT_OPTIONS.map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => setNewFormat(fmt)}
                          className={`rounded py-1 font-mono text-[11px] tabular-nums transition-colors ${
                            newFormat === fmt
                              ? 'bg-[#27272F] font-medium text-[#F4F4F5]'
                              : 'text-[#71717A] hover:text-[#D4D4D8]'
                          }`}
                        >
                          {fmt}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={!newName.trim()}
                className="w-full rounded-md bg-[#F2B705] px-3 py-2 text-xs font-semibold text-[#0A0A0D] transition-colors hover:bg-[#FFD036] disabled:opacity-40"
              >
                {creatingMode === 'saveCurrent' ? 'Guardar proyecto' : 'Crear y abrir'}
              </button>
            </form>
          )}

          {errorMessage && (
            <p className="rounded-md border border-[#E07A5F]/40 bg-[#E07A5F]/10 px-3 py-2 text-[11px] leading-snug text-[#F3B5A5]">
              {errorMessage}
            </p>
          )}
        </div>

        {/* Projects list */}
        <div className="studio-scroll flex-1 overflow-y-auto px-5 py-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-medium text-[#A1A1AA]">
              Mis proyectos ({projects.length})
            </span>
          </div>

          {loadingProjects ? (
            <p className="py-8 text-center text-xs text-[#71717A]">
              Cargando proyectos...
            </p>
          ) : projects.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#27272F] bg-[#141418] px-4 py-8 text-center">
              <p className="text-xs font-medium text-[#D4D4D8]">
                Aún no tienes proyectos guardados
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#71717A]">
                Crea un proyecto nuevo o guarda una copia de tu escena actual para reutilizarla cuando quieras.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {projects.map((project) => {
                const isActive = project.id === activeProjectId;
                const isEditing = editingId === project.id;
                const isConfirmingDelete = confirmDeleteId === project.id;
                const template = COMPOSITIONS[project.compositionId];

                return (
                  <div
                    key={project.id}
                    onClick={() => {
                      if (!isEditing && !isConfirmingDelete) {
                        onOpenProject(project);
                      }
                    }}
                    className={`group cursor-pointer rounded-lg border p-3 transition-colors ${
                      isActive
                        ? 'border-[#F2B705] bg-[#1A1A22]'
                        : 'border-[#232329] bg-[#141418] hover:border-[#3F3F46] hover:bg-[#18181E]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              handleCommitRename(project.id);
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1.5"
                          >
                            <input
                              type="text"
                              autoFocus
                              maxLength={MAX_PROJECT_NAME_LENGTH}
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') {
                                  setEditingId(null);
                                }
                              }}
                              className="w-full rounded border border-[#F2B705] bg-[#0F0F13] px-2 py-1 text-xs text-[#F4F4F5] focus:outline-none"
                            />
                            <button
                              type="submit"
                              aria-label="Confirmar nombre"
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#F2B705] text-[#0A0A0D]"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          </form>
                        ) : (
                          <p className="truncate text-xs font-semibold text-[#F4F4F5]">
                            {project.name}
                          </p>
                        )}

                        <p className="mt-1 truncate font-mono text-[10px] tabular-nums text-[#8C8C96]">
                          {`${template.shortName} · ${project.props.aspectRatio} · ${project.props.durationSec}s`}
                          {project.layers.length > 0
                            ? ` · ${project.layers.length} capas`
                            : ''}
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#63636D]">
                          {project.isLocalOnly
                            ? 'Solo en esta sesión'
                            : formatProjectDate(project.updatedAtMs)}
                        </p>
                      </div>

                      {!isEditing && !isConfirmingDelete && (
                        <div className="flex shrink-0 items-center gap-0.5">
                          {project.isLocalOnly && user && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onUploadLocalProject(project);
                              }}
                              title="Subir a la nube"
                              aria-label="Subir proyecto a la nube"
                              className="flex h-7 w-7 items-center justify-center rounded text-[#F2B705] hover:bg-[#F2B705]/15"
                            >
                              <CloudUpload className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => handleStartRename(project, e)}
                            title="Renombrar"
                            aria-label="Renombrar proyecto"
                            className="flex h-7 w-7 items-center justify-center rounded text-[#8C8C96] hover:bg-[#27272F] hover:text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDuplicateProject(project);
                            }}
                            title="Duplicar"
                            aria-label="Duplicar proyecto"
                            className="flex h-7 w-7 items-center justify-center rounded text-[#8C8C96] hover:bg-[#27272F] hover:text-white"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(project.id);
                            }}
                            title="Borrar"
                            aria-label="Borrar proyecto"
                            className="flex h-7 w-7 items-center justify-center rounded text-[#E07A5F] hover:bg-[#E07A5F]/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {isConfirmingDelete && (
                      <div
                        className="mt-2.5 flex items-center justify-between gap-2 rounded-md border border-[#E07A5F]/35 bg-[#E07A5F]/10 px-2.5 py-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="text-[11px] font-medium text-[#F3B5A5]">
                          ¿Borrar este proyecto?
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded px-2 py-1 text-[11px] text-[#D4D4D8] hover:bg-white/10"
                          >
                            No
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              onDeleteProject(project.id);
                            }}
                            className="rounded bg-[#C83E2B] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#DC4B37]"
                          >
                            Sí, borrar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
