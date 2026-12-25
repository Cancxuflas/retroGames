import { SITE } from '../../../../config/site';

export default function About() {
  return (
    <div className="page">
      <h3>{SITE.name}</h3>
      <p>{SITE.description}</p>
      <p>
        Los modelos, las texturas y los sonidos se generan por código, sin imágenes ni archivos de audio. Está hecho con
        TypeScript, React y Three.js.
      </p>
      <h3>Manejar las ventanas con el teclado</h3>
      <dl>
        <dt>Mover</dt>
        <dd>Flechas, con el foco en el título de la ventana</dd>
        <dt>Cambiar el tamaño</dt>
        <dd>Mayúsculas y flechas</dd>
        <dt>Maximizar o restaurar</dt>
        <dd>Intro</dd>
      </dl>
      <h3>Derek</h3>
      <p>El gato negro de la habitación existe de verdad. Si lo acaricias demasiado, también se marcha.</p>
    </div>
  );
}
