export class Climb {
  constructor(below) { this.below = below; this.foot = below.foot; this.body = null; this.foot.more.push(this); }
  key(k) { return this.body?.key(k) || false; }
  hint() { return this.body?.hint() || ''; }
  update(dt) {
    if (this.body) return this.body.update(dt); if (!this.foot.on || this.asked) return;
    this.asked = true; import('./body.js').then(m => { this.body = new m.Climber(this.below); }).catch(e => { console.error('climbing', e); setTimeout(() => this.asked = false, 9000); });
  }
}
