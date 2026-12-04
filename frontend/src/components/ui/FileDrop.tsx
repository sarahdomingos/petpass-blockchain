'use client';

import { FileCheck2, ImagePlus, Upload } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { IconTile } from './IconTile';

type Props = {
  file: File | null;
  onChange: (file: File | null) => void;
  accept?: string;
  kind?: 'image' | 'document';
  title: string;
  hint: string;
  tone?: 'pink' | 'cyan' | 'yellow' | 'lime';
};

/** Área de upload (clique ou arraste). Mostra a prévia quando é imagem. */
export function FileDrop({ file, onChange, accept, kind = 'document', title, hint, tone = 'pink' }: Props) {
  const id = useId();
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!file || !file.type.startsWith('image/')) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <label
      htmlFor={id}
      className={`file-drop tone-${tone}-soft ${dragging ? 'dragging' : ''} ${file ? 'has-file' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const f = e.dataTransfer.files?.[0];
        if (f) onChange(f);
      }}
    >
      <input
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
      />
      {preview ? (
        <img src={preview} alt="Prévia" className="file-preview" />
      ) : (
        <IconTile icon={file ? FileCheck2 : kind === 'image' ? ImagePlus : Upload} size={60} />
      )}
      <strong>{file ? file.name : title}</strong>
      <span className="muted small">{file ? 'Clique para trocar o arquivo' : hint}</span>
    </label>
  );
}
