import { titleOf, useNotes } from '../notes';

export default function Notes() {
  const { notes, selected, removed, add, write, select, remove, restore } = useNotes();
  const note = notes.find(({ id }) => id === selected);
  return (
    <div className="notes">
      <div className="notes-bar">
        <button type="button" onClick={add}>
          Nueva
        </button>
        <button type="button" onClick={remove} disabled={!note}>
          Borrar
        </button>
        {removed && (
          <button type="button" onClick={restore}>
            Recuperar la borrada
          </button>
        )}
      </div>
      <ul aria-label="Tus notas">
        {notes.map((item) => (
          <li key={item.id}>
            <button type="button" aria-current={item.id === selected} onClick={() => select(item.id)}>
              {titleOf(item)}
            </button>
          </li>
        ))}
      </ul>
      {note ? (
        <textarea
          key={note.id}
          aria-label="Texto de la nota"
          placeholder="Escribe aquí…"
          value={note.text}
          onChange={(event) => write(event.target.value)}
        />
      ) : (
        <p className="empty">Aún no hay notas. Pulsa «Nueva» y se guardará sola en este navegador.</p>
      )}
    </div>
  );
}
