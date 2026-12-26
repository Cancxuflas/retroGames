/** Zonas que han cambiado de nombre: los enlaces y las visitas guardadas con el antiguo siguen valiendo. */
const RENAMED: ReadonlyMap<string, string> = new Map([['sala-neon', 'extra-life']]);

export const currentZoneId = (id: string) => RENAMED.get(id) ?? id;
