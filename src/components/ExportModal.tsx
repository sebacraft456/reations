import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import type { CustomLayer } from '../types/layers';
import type { CompositionId, StudioProps } from '../types/studio';
import { COMPOSITIONS } from '../types/studio';
import { generateRemotionCode, generateRenderCommand } from '../utils/codeExporter';

interface ExportModalProps {
  isOpen: boolean;
  compositionId: CompositionId;
  props: StudioProps;
  layers?: CustomLayer[];
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  compositionId,
  props,
  layers = [],
  onClose,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const code = generateRemotionCode(compositionId, props, layers);
  const renderCmd = generateRenderCommand(compositionId);
  const composition = COMPOSITIONS[compositionId];
  const fileName = `${compositionId}-scene.tsx`;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  const handleCopyCmd = async () => {
    try {
      await navigator.clipboard.writeText(renderCmd);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      setCopiedCmd(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/typescript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#27272F] bg-[#111116] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#1E1E24] px-6 py-4">
          <div>
            <h2 id="export-modal-title" className="text-base font-semibold text-[#F4F4F5]">
              Exportar componente de Remotion
            </h2>
            <p className="mt-1 text-xs text-[#A1A1AA]">
              {composition.name} · {props.fps} fps · {props.durationSec}s · {props.aspectRatio}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#A1A1AA] transition-colors hover:bg-[#1E1E26] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="studio-scroll flex-1 overflow-auto p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <span className="font-mono text-xs text-[#A1A1AA]">{fileName}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className="flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-[#2A2A34] bg-[#18181F] px-3 py-1.5 text-xs font-medium text-[#F4F4F5] transition-colors hover:bg-[#23232C]"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#F2B705]" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copiar TSX
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md bg-[#F2B705] px-3 py-1.5 text-xs font-semibold text-[#0A0A0D] transition-colors hover:bg-[#FFD036]"
              >
                <Download className="h-3.5 w-3.5" />
                Descargar .tsx
              </button>
            </div>
          </div>

          <pre className="studio-scroll overflow-x-auto rounded-lg border border-[#23232A] bg-[#0A0A0D] p-4 font-mono text-[12px] leading-relaxed text-[#E4E4E7]">
            <code>{code}</code>
          </pre>

          <div className="mt-5 border-t border-[#1E1E24] pt-4">
            <div className="mb-2 text-xs text-[#A1A1AA]">
              Para renderizar este video a MP4 en tu equipo con Remotion CLI:
            </div>
            <div className="flex items-center justify-between gap-2 rounded-md border border-[#23232A] bg-[#0A0A0D] px-3.5 py-2.5">
              <code className="truncate font-mono text-xs text-[#F2B705]">{renderCmd}</code>
              <button
                type="button"
                onClick={handleCopyCmd}
                aria-label="Copiar comando"
                className="shrink-0 text-[#A1A1AA] transition-colors hover:text-white"
              >
                {copiedCmd ? (
                  <Check className="h-3.5 w-3.5 text-[#F2B705]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
