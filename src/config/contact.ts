import { GITHUB_USER } from './projects';

export interface Contact {
  label: string;
  /** Lo que se lee: el usuario o la dirección. */
  text: string;
  /** Una web o, para el correo, `mailto:`. */
  url: string;
}

/** Datos de contacto públicos: aquí solo va lo que cualquiera puede ver. */
export const CONTACTS: readonly Contact[] = [
  { label: 'LinkedIn', text: 'carlos-jimenez-lucas', url: 'https://www.linkedin.com/in/carlos-jimenez-lucas/' },
  { label: 'Correo', text: 'carlos824jl@gmail.com', url: 'mailto:carlos824jl@gmail.com' },
  { label: 'GitHub', text: `@${GITHUB_USER}`, url: `https://github.com/${GITHUB_USER}` },
];
