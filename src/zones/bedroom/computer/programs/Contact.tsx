import { CONTACTS } from '../../../../config/contact';

export default function Contact() {
  return (
    <div className="page">
      <h3>¿Hablamos?</h3>
      <p>Si te ha gustado lo que has visto o quieres preguntarme algo, me encuentras aquí.</p>
      <ul className="contacts">
        {CONTACTS.map(({ label, text, url }) => (
          <li key={url}>
            <a href={url} {...(url.startsWith('http') && { target: '_blank', rel: 'noreferrer' })}>
              <strong>{label}</strong>
              <span>{text}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
