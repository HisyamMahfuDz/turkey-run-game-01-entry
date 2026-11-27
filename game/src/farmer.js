// Gobble Dash — the farmer: chase, search and corner AI.
// One job: the pursuer's brain and drawing. He never teleports: his gap
// in metres is the run's real pressure gauge.
import { FARMER, VIEW } from './config.js';

export class FarmerAI {
  constructor() {
    this.reset();
  }

  reset() {
    this.gap = FARMER.startGap; // metres behind the turkey
    this.state = 'chase'; // chase | search | corner
    this.searchTimer = 0;
    this.stateTimer = 0;
    this.runPhase = 0;
    this.shoutTimer = 0;
  }

  // dt seconds; turkeyHidden = bird inside a haystack; turkeySpeed = px/s.
  update(dt, { turkeyHidden, turkeySpeed, turkeyDucking }) {
    this.stateTimer += dt;
    this.runPhase += dt * 11;
    if (this.shoutTimer > 0) this.shoutTimer -= dt;

    if (turkeyHidden) {
      // He loses the trail and searches the haystack.
      if (this.state !== 'search') {
        this.state = 'search';
        this.searchTimer = 1.6;
        this.stateTimer = 0;
      }
      this.searchTimer -= dt;
      this.gap = Math.min(this.gap + dt * 2.2, FARMER.maxGap);
      if (this.searchTimer <= 0) {
        this.state = 'chase';
        this.stateTimer = 0;
      }
      return;
    }

    if (this.state === 'search') {
      this.state = 'chase';
      this.stateTimer = 0;
    }

    // Chase: the gap closes when the turkey dawdles, opens on a clean sprint.
    const sprinting = turkeySpeed > 300;
    const dawdling = turkeySpeed < 200 || turkeyDucking;
    if (dawdling) this.gap -= FARMER.closePerSecond * 1.9 * dt;
    else if (sprinting) this.gap += FARMER.farPerSecond * dt;
    else this.gap -= FARMER.closePerSecond * 0.35 * dt;

    // Corner: when he gets very close he lunges in bursts.
    if (this.gap < 4 && this.state !== 'corner') {
      this.state = 'corner';
      this.stateTimer = 0;
      this.shoutTimer = 0.9;
    } else if (this.gap > 7 && this.state === 'corner') {
      this.state = 'chase';
      this.stateTimer = 0;
    }
    if (this.state === 'corner') {
      this.gap -= 1.6 * dt; // lunge
    }

    this.gap = Math.max(0, Math.min(FARMER.maxGap, this.gap));
  }

  stumbleHit() {
    this.gap = Math.max(0, this.gap - FARMER.closePerHit);
  }

  get caught() {
    return this.gap <= FARMER.catchGap;
  }

  get spotted() {
    return this.gap <= FARMER.spotRange;
  }

  // Screen x from the gap: each metre ~ 9px of chase distance.
  screenX(turkeyX) {
    return turkeyX - 70 - this.gap * 9;
  }

  draw(ctx, turkeyX, t) {
    const x = this.screenX(turkeyX);
    if (x < -90) return; // off-screen left, still chasing
    const y = VIEW.groundY;
    const bob = Math.sin(this.runPhase * 2) * 2;
    const lunge = this.state === 'corner' ? Math.sin(this.stateTimer * 18) * 6 : 0;

    ctx.save();
    ctx.translate(x + lunge, y + bob);

    // Legs.
    const s = Math.sin(this.runPhase * 2) * 8;
    ctx.strokeStyle = '#3a3a3a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, -26);
    ctx.lineTo(-8 + s, 0);
    ctx.moveTo(8, -26);
    ctx.lineTo(8 - s, 0);
    ctx.stroke();

    // Overalls.
    ctx.fillStyle = '#2f5d8a';
    ctx.fillRect(-14, -52, 28, 28);
    // Shirt.
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-14, -72, 28, 22);
    // Arms reaching forward (grabbing!).
    const reach = this.state === 'corner' ? 14 : 6;
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(10, -66);
    ctx.lineTo(26 + reach, -58);
    ctx.moveTo(10, -60);
    ctx.lineTo(24 + reach, -48);
    ctx.stroke();

    // Head + straw hat.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(0, -80, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8a04a';
    ctx.beginPath();
    ctx.ellipse(0, -88, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-9, -102, 18, 14);
    // Angry eyes + moustache.
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(2, -83, 3, 2);
    ctx.fillRect(8, -83, 3, 2);
    ctx.fillStyle = '#6e4522';
    ctx.fillRect(1, -76, 12, 3);
    // Pitchfork slung on his back.
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, -70);
    ctx.lineTo(-26, -104);
    ctx.moveTo(-26, -104);
    ctx.lineTo(-30, -112);
    ctx.moveTo(-26, -104);
    ctx.lineTo(-22, -112);
    ctx.stroke();

    // Shout bubble when he corners.
    if (this.state === 'corner' && this.shoutTimer > 0) {
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(6, -138, 92, 26, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c0392b';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('COME BACK!', 12, -121);
    }

    ctx.restore();
  }
}
