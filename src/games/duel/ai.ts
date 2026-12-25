import { type AttackButton, type Command, type Fighter, MAX_METER, NO_COMMAND } from './fighter';

export interface Threat {
  x: number;
  /** Se acerca hacia este luchador. */
  incoming: boolean;
}

/**
 * Rival de la máquina. No lee los mandos del jugador: solo mira lo que se ve en
 * pantalla y reacciona con una probabilidad que depende de `skill` (de 0 a 1).
 */
export class Brain {
  private plan: Command = NO_COMMAND;
  private planTime = 0;
  private seenMove = -1;
  private seenJump = false;
  private seenShot = false;
  private guardTime = 0;
  private guardLow = false;
  private followed = -1;

  constructor(
    private readonly skill: number,
    private readonly random: () => number,
  ) {}

  private chance(p: number) {
    return this.random() < p;
  }

  think(self: Fighter, foe: Fighter, threat: Threat | null): Command {
    const toward = foe.x >= self.x ? 1 : -1;
    const away = toward === 1 ? -1 : 1;
    const distance = Math.abs(foe.x - self.x);
    const press = (tap: AttackButton, x: Command['x'] = 0, down = false): Command => ({
      x,
      up: false,
      down,
      tap,
    });

    // Encadena un especial si acaba de acertar con un golpe normal.
    if (self.connected && self.move && !self.move.special && this.followed !== self.serial) {
      this.followed = self.serial;
      if (this.chance(this.skill * 0.75)) {
        if (self.meter >= MAX_METER) return press('special');
        return this.chance(0.5) ? press('special', toward) : press('special', 0, true);
      }
    }

    if (foe.state === 'attack' && foe.serial !== this.seenMove && distance < 150) {
      this.seenMove = foe.serial;
      if (this.chance(0.18 + this.skill * 0.62)) {
        this.guardTime = 24;
        // A veces se equivoca de altura: por ahí se le puede ganar.
        const shouldCrouch = foe.moveId === 'sweep' || foe.moveId === 'crouchPunch';
        this.guardLow = this.chance(0.35 + this.skill * 0.5) ? shouldCrouch : !shouldCrouch;
      }
    }

    const jumpingIn = !foe.grounded && foe.state !== 'fall' && distance < 135 && foe.vy < 2;
    if (jumpingIn && !this.seenJump) {
      this.seenJump = true;
      if (this.chance(this.skill * 0.55)) return press('special', 0, true);
      if (this.chance(0.3 + this.skill * 0.4)) {
        this.guardTime = 20;
        this.guardLow = false;
      }
    }
    if (foe.grounded) this.seenJump = false;

    const shotNear = threat?.incoming && Math.abs(threat.x - self.x) < 120;
    if (shotNear && !this.seenShot) {
      this.seenShot = true;
      if (this.chance(this.skill * 0.6)) {
        this.setPlan({ x: toward, up: true, down: false, tap: null }, 4);
      } else if (this.chance(0.3 + this.skill * 0.5)) {
        this.guardTime = 26;
        this.guardLow = false;
      }
    }
    if (!threat) this.seenShot = false;

    if (this.guardTime > 0) {
      this.guardTime--;
      return { x: away, up: false, down: this.guardLow, tap: null };
    }

    if (this.planTime > 0) {
      this.planTime--;
      return { ...this.plan, tap: null };
    }
    if (self.state !== 'free' && self.state !== 'air') return NO_COMMAND;
    if (self.state === 'air') {
      return distance < 95 && self.vy < 3 ? press(this.chance(0.7) ? 'kick' : 'punch') : NO_COMMAND;
    }
    return this.decide(distance, toward, away, foe, self);
  }

  private setPlan(command: Command, frames: number): Command {
    this.plan = command;
    this.planTime = frames;
    return command;
  }

  private decide(
    distance: number,
    toward: 1 | -1,
    away: 1 | -1,
    foe: Fighter,
    self: Fighter,
  ): Command {
    const roll = this.random();
    const walk = (x: Command['x'], frames: number) =>
      this.setPlan({ x, up: false, down: false, tap: null }, frames);
    const attack = (tap: AttackButton, x: Command['x'] = 0, down = false) => {
      // Tras atacar se detiene un poco; cuanto más hábil, menos.
      const command: Command = { x, up: false, down, tap };
      this.setPlan(NO_COMMAND, Math.round(6 + (1 - this.skill) * 30 * this.random()));
      return command;
    };

    if (foe.state === 'down') return walk(roll < 0.6 ? toward : 0, 12);
    if (self.meter >= MAX_METER && distance < 110 && roll < 0.25 + this.skill * 0.3) {
      return attack('special');
    }

    if (distance > 270) {
      if (roll < 0.2 + this.skill * 0.12) return attack('special');
      if (roll < 0.85) return walk(toward, 22);
      return walk(0, 14);
    }
    if (distance > 105) {
      if (roll < 0.46) return walk(toward, 12);
      if (roll < 0.58) return this.setPlan({ x: toward, up: true, down: false, tap: null }, 2);
      if (roll < 0.68) return attack('special', toward);
      if (roll < 0.76) return attack('special');
      if (roll < 0.88) return walk(away, 14);
      return walk(0, Math.round(10 + (1 - this.skill) * 22));
    }
    if (roll < 0.24) return attack('punch');
    if (roll < 0.42) return attack('kick');
    if (roll < 0.55) return attack('kick', 0, true);
    if (roll < 0.66) return attack('punch', toward);
    if (roll < 0.74) return attack('punch', 0, true);
    if (roll < 0.86) return walk(away, 16);
    return walk(0, Math.round(6 + (1 - this.skill) * 26));
  }
}
