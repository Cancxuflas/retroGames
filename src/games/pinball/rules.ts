import type { SoundName } from '../../engine/types';
import type { LampId } from './table';

export const MISSIONS = [
  { name: 'Meteoros', goal: 12, seconds: 35, award: 50_000, hint: 'Golpea los bumpers' },
  { name: 'Órbita', goal: 2, seconds: 40, award: 75_000, hint: 'Tira a las órbitas' },
  { name: 'Despegue', goal: 3, seconds: 45, award: 100_000, hint: 'Sube las rampas' },
] as const;

const EXTRA_BALL_SCORE = 750_000;
const COMBO_SECONDS = 5;
const FIELD_SECONDS = 25;
export const MAX_BONUS = 6;

export type LampMode = 'off' | 'on' | 'blink' | 'fast';

export interface Message {
  title: string;
  detail?: string;
  seconds: number;
}

/** Lo que las reglas piden a la mesa. */
export interface TableActions {
  play: (sound: SoundName) => void;
  resetDrops: () => void;
  startMultiball: () => void;
  flash: (strength: number) => void;
}

/**
 * Reglamento de la mesa: puntos, multiplicadores, misiones y multibola.
 * No sabe nada de física; solo recibe lo que la bola ha tocado.
 */
export class Rules {
  score = 0;
  bonus = 0;
  /** Multiplica el bonus al perder la bola; sube al completar N-O-V-A. */
  bonusMultiplier = 1;
  /** Multiplica todo lo que se marca mientras dura. */
  fieldMultiplier = 1;
  fieldTime = 0;
  extraBalls = 0;
  kickback = true;
  message: Message | null = null;

  readonly nova = [false, false, false, false];
  readonly stands = [false, false];
  /** Carril que da el premio de puntería en el saque, o null si ya ha pasado. */
  skillLane: number | null = null;

  lockLit = false;
  locked = 0;
  multiball = false;
  readonly jackpots = [false, false];
  superJackpot = false;

  mission: number | null = null;
  missionHits = 0;
  missionTime = 0;
  readonly missionsDone = [false, false, false];
  combo = 0;
  spins = 0;

  private comboTime = 0;
  private extraGiven = false;
  private extraLit = false;
  private drops = 0;

  constructor(private readonly actions: TableActions) {}

  startBall(random: () => number) {
    this.bonus = 0;
    this.bonusMultiplier = 1;
    this.fieldMultiplier = 1;
    this.fieldTime = 0;
    this.combo = 0;
    this.nova.fill(false);
    this.stands.fill(false);
    this.kickback = true;
    this.skillLane = Math.floor(random() * 4);
  }

  add(points: number) {
    this.score += points * this.fieldMultiplier;
    this.bonus += 50;
    if (!this.extraGiven && this.score >= EXTRA_BALL_SCORE) {
      this.extraGiven = true;
      this.awardExtraBall();
    }
  }

  private awardExtraBall() {
    this.extraBalls++;
    this.say('Bola extra', undefined, 2.4);
    this.actions.play('knocker');
    this.actions.flash(1);
  }

  private say(title: string, detail?: string, seconds = 1.8) {
    this.message = { title, detail, seconds };
  }

  private format(points: number) {
    return (points * this.fieldMultiplier).toLocaleString('es-ES', { useGrouping: 'always' } as object);
  }

  update(dt: number) {
    if (this.message && (this.message.seconds -= dt) <= 0) this.message = null;
    this.comboTime = Math.max(0, this.comboTime - dt);
    if (this.comboTime === 0) this.combo = 0;
    if (this.fieldTime > 0) {
      this.fieldTime = Math.max(0, this.fieldTime - dt);
      if (this.fieldTime === 0) {
        this.fieldMultiplier = 1;
        this.stands.fill(false);
      }
    }
    if (this.mission !== null && !this.multiball) {
      this.missionTime = Math.max(0, this.missionTime - dt);
      if (this.missionTime === 0) {
        this.say('Misión fallida');
        this.mission = null;
      }
    }
  }

  bumper() {
    this.add(500);
    this.actions.play('bumper');
    this.advanceMission(0);
  }

  sling() {
    this.add(110);
    this.actions.play('sling');
  }

  spin() {
    this.spins++;
    this.add(100);
    this.actions.play('spinner');
  }

  drop() {
    this.drops++;
    this.add(1000);
    this.actions.play('drop');
    if (this.drops < 3) return;
    this.drops = 0;
    this.add(10_000);
    this.actions.resetDrops();
    if (!this.multiball) {
      this.lockLit = true;
      this.say('Bloqueo listo', 'Tira al agujero');
    }
  }

  /** Las dos dianas moradas encienden x2; repetirlas con x2 activo da x3. */
  stand(index: number) {
    this.add(750);
    this.actions.play('drop');
    this.stands[index] = true;
    if (!this.stands.every(Boolean)) return;
    this.fieldMultiplier = Math.min(3, this.fieldMultiplier + 1);
    this.fieldTime = FIELD_SECONDS;
    this.stands.fill(false);
    this.say(`Todo x${this.fieldMultiplier}`, `Durante ${FIELD_SECONDS} segundos`, 2.2);
    this.actions.play('power');
    this.actions.flash(0.7);
  }

  novaLane(index: number) {
    this.actions.play('rollover');
    if (this.skillLane !== null) {
      if (index === this.skillLane) {
        this.say('Puntería', this.format(15_000));
        this.add(15_000);
        this.actions.play('power');
      }
      this.skillLane = null;
    }
    this.add(300);
    this.nova[index] = true;
    if (!this.nova.every(Boolean)) return;
    this.nova.fill(false);
    this.add(5000);
    if (this.bonusMultiplier < MAX_BONUS) {
      this.bonusMultiplier++;
      this.say('N·O·V·A', `Bonus x${this.bonusMultiplier}`, 2);
      if (this.bonusMultiplier === 4) this.extraLit = true;
    } else {
      this.say('N·O·V·A', this.format(25_000), 2);
      this.add(25_000);
    }
    this.actions.play('levelUp');
    this.actions.flash(0.6);
  }

  /** Pulsar una pala mueve las letras encendidas, como en las mesas clásicas. */
  rotateNova(direction: 1 | -1) {
    if (direction === 1) this.nova.unshift(this.nova.pop()!);
    else this.nova.push(this.nova.shift()!);
  }

  inlane() {
    this.add(500);
    this.actions.play('rollover');
  }

  /** Devuelve true si la mesa salva la bola por el lateral izquierdo. */
  outlane(index: number): boolean {
    this.add(2000);
    this.actions.play('rollover');
    if (index === 1 && this.extraLit) {
      this.extraLit = false;
      this.awardExtraBall();
    }
    if (index !== 0 || !this.kickback) return false;
    this.kickback = false;
    this.say('Salvada');
    this.actions.play('sling');
    return true;
  }

  orbit() {
    this.chain('Órbita', 3000);
    this.advanceMission(1);
  }

  ramp(index: number) {
    this.actions.play('ramp');
    if (this.multiball && this.jackpots[index]) {
      this.jackpots[index] = false;
      this.say('Jackpot', this.format(50_000), 2.2);
      this.add(50_000);
      this.actions.play('knocker');
      this.actions.flash(1);
      if (!this.jackpots.some(Boolean)) this.superJackpot = true;
      return;
    }
    this.chain('Rampa', 5000);
    this.advanceMission(2);
  }

  private chain(name: string, base: number) {
    this.combo = Math.min(5, this.combo + 1);
    this.comboTime = COMBO_SECONDS;
    const points = base * this.combo;
    if (this.combo > 1) this.say(`Combo x${this.combo}`, this.format(points));
    else this.say(name, this.format(points), 1.2);
    this.add(points);
  }

  saucer() {
    this.actions.play('drop');
    if (this.superJackpot) {
      this.superJackpot = false;
      this.jackpots.fill(true);
      this.say('Súper jackpot', this.format(150_000), 2.6);
      this.add(150_000);
      this.actions.play('levelUp');
      this.actions.flash(1);
    } else if (this.lockLit) {
      this.lockLit = false;
      this.locked++;
      this.add(5000);
      this.actions.play('power');
      if (this.locked < 2) this.say('Bola bloqueada', 'Una más para multibola', 2.4);
      else this.beginMultiball();
    } else if (this.mission === null && !this.multiball) {
      this.beginMission();
    } else {
      this.say('Agujero', this.format(5000), 1.3);
      this.add(5000);
    }
  }

  private beginMultiball() {
    this.locked = 0;
    this.multiball = true;
    this.jackpots.fill(true);
    this.superJackpot = false;
    this.say('Multibola', 'Rampas a jackpot', 3);
    this.actions.play('levelUp');
    this.actions.flash(1);
    this.actions.startMultiball();
  }

  endMultiball() {
    this.multiball = false;
    this.jackpots.fill(false);
    this.superJackpot = false;
  }

  private beginMission() {
    const next = this.missionsDone.indexOf(false);
    this.mission = next;
    this.missionHits = 0;
    this.missionTime = MISSIONS[next]!.seconds;
    this.say(MISSIONS[next]!.name, MISSIONS[next]!.hint, 2.6);
    this.actions.play('special');
  }

  private advanceMission(index: number) {
    if (this.mission !== index) return;
    const mission = MISSIONS[index]!;
    this.missionHits++;
    if (this.missionHits < mission.goal) return;
    this.mission = null;
    this.missionsDone[index] = true;
    this.say('Misión cumplida', this.format(mission.award), 2.6);
    this.add(mission.award);
    this.actions.play('levelUp');
    this.actions.flash(1);
    if (this.missionsDone.every(Boolean)) {
      this.missionsDone.fill(false);
      this.say('¡Supernova!', this.format(250_000), 3.4);
      this.add(250_000);
      this.awardExtraBall();
    }
  }

  /** Bonus del final de bola, ya multiplicado. */
  collectBonus(): number {
    const total = this.bonus * this.bonusMultiplier;
    this.score += total;
    this.mission = null;
    this.combo = 0;
    return total;
  }

  lamp(id: LampId, saving: boolean): LampMode {
    const index = Number(id.at(-1));
    const kind = id.replace(/\d$/, '');
    switch (kind) {
      case 'nova':
        if (this.skillLane === index) return 'fast';
        return this.nova[index] ? 'on' : 'off';
      case 'bonus':
        return this.bonusMultiplier >= index ? 'on' : 'off';
      case 'mission':
        if (this.mission === index) return 'blink';
        return this.missionsDone[index] ? 'on' : 'off';
      case 'drop':
        return this.lockLit ? 'off' : 'blink';
      case 'stand':
        return this.stands[index] ? 'on' : 'blink';
      case 'ramp':
        return this.mission === 2 || this.combo > 0 ? 'fast' : 'on';
      case 'orbit':
        return this.mission === 1 || this.combo > 0 ? 'fast' : 'on';
      case 'jackpot':
        return this.jackpots[index] ? 'fast' : 'off';
      case 'x':
        if (this.fieldMultiplier < index) return 'off';
        return this.fieldTime < 5 ? 'fast' : 'on';
    }
    switch (id) {
      case 'lock':
        return this.superJackpot ? 'fast' : this.lockLit ? 'blink' : 'off';
      case 'start':
        return this.mission === null && !this.multiball && !this.lockLit ? 'blink' : 'off';
      case 'save':
        return saving ? 'fast' : this.extraBalls > 0 ? 'on' : 'off';
      case 'kickback':
        return this.kickback ? 'on' : 'off';
      case 'extra':
        return this.extraLit ? 'blink' : 'off';
      default:
        return 'off';
    }
  }
}
