import { create } from 'zustand';
import { unlock } from '../../../achievements/store';
import { readSaved, writeSaved } from '../../../core/storage';

export const NOTES_KEY = 'centro-notas';

export interface Note {
  id: number;
  text: string;
}

export function loadNotes(): Note[] {
  const { notes } = readSaved(NOTES_KEY);
  if (!Array.isArray(notes)) return [];
  return notes.filter(
    (note): note is Note => typeof note?.id === 'number' && typeof note?.text === 'string',
  );
}

/** El título es la primera línea con algo escrito. */
export const titleOf = ({ text }: Note) => text.split('\n').find((line) => line.trim())?.trim() ?? 'Nota vacía';

interface NotesState {
  notes: readonly Note[];
  selected: number | null;
  /** Última nota borrada y su sitio, por si se quiere recuperar. */
  removed: { note: Note; index: number } | null;
  add: () => void;
  write: (text: string) => void;
  select: (id: number) => void;
  remove: () => void;
  restore: () => void;
}

export const useNotes = create<NotesState>()((set, get) => {
  const save = (notes: readonly Note[], rest: Partial<NotesState> = {}) => {
    set({ notes, ...rest });
    writeSaved(NOTES_KEY, { version: 1, notes });
  };
  const notes = loadNotes();
  return {
    notes,
    selected: notes[0]?.id ?? null,
    removed: null,
    add: () => {
      const id = Math.max(0, ...get().notes.map((note) => note.id), get().removed?.note.id ?? 0) + 1;
      save([{ id, text: '' }, ...get().notes], { selected: id });
    },
    write: (text) => {
      save(get().notes.map((note) => (note.id === get().selected ? { ...note, text } : note)));
      if (/\bderek\b/i.test(text)) unlock('dedicatoria');
    },
    select: (selected) => set({ selected }),
    remove: () => {
      const { notes, selected } = get();
      const index = notes.findIndex(({ id }) => id === selected);
      if (index < 0) return;
      const rest = notes.filter(({ id }) => id !== selected);
      save(rest, { removed: { note: notes[index]!, index }, selected: (rest[index] ?? rest.at(-1))?.id ?? null });
    },
    restore: () => {
      const { notes, removed } = get();
      if (removed) save(notes.toSpliced(removed.index, 0, removed.note), { selected: removed.note.id, removed: null });
    },
  };
});
