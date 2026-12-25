import { describe, expect, it } from 'vitest';
import { homeZone, openZone, ZONES } from '../src/zones/registry';

describe('Registro de zonas', () => {
  it('cada zona tiene un identificador único que vale como dirección', () => {
    const ids = ZONES.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('todas se presentan con nombre y descripción', () => {
    for (const { title, description } of ZONES) expect(title && description).toBeTruthy();
  });

  it('solo se abren las zonas disponibles', () => {
    for (const zone of ZONES) expect(openZone(zone.id)).toBe(zone.status === 'open' ? zone : null);
    expect(openZone('no-existe')).toBeNull();
    expect(openZone(undefined)).toBeNull();
    expect(homeZone().status).toBe('open');
  });
});
