import './taxi.css';

export const clock = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
export const key = (n, text, on) => `<button data-key="${n}"${on == null ? '' : ` aria-pressed="${on}"`}><kbd>${n}</kbd>${text}</button>`;

/** The light above the car button and the panel of offers. o: { name, title, kind: a class for its colours, sign: what the light shows } */
export class JobPanel {
  constructor(job, { name, title, kind = '', sign }) {
    this.job = job;
    const root = job.drive.ui.root, button = this.button = document.createElement('button');
    button.className = `taxi-light ${kind}`;
    button.title = `${title} (I)`;
    button.hidden = true;
    button.setAttribute('aria-label', title);
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML = `<svg viewBox="0 0 34 34" aria-hidden="true" fill="currentColor">${sign}</svg>`;
    button.onclick = () => { job.toggle(); button.blur(); };
    root.querySelector('.swap').append(button);
    const panel = this.panel = document.createElement('section'), end = `End ${title.toLowerCase()}`;
    panel.className = `taxi-app ${kind}`;
    panel.setAttribute('aria-label', name);
    panel.innerHTML = `<header><b>${name}</b><span></span><button aria-label="${end}" title="${end} (X)">×</button></header><div></div>`;
    panel.onpointerdown = e => e.stopPropagation();
    panel.querySelector('button').onclick = () => job.close();
    this.title = panel.querySelector('header span');
    this.body = panel.lastElementChild;
    this.body.onclick = e => {
      const button = e.target.closest('button');
      if (button) { button.blur(); job.press(Number(button.dataset.key)); }
    };
    root.append(panel);
    this.show(false);
  }

  show(on) {
    this.panel.hidden = !on;
    this.button.setAttribute('aria-pressed', on);
    this.job.drive.ui.root.classList.toggle('taxi', on);
  }

  /** The light shows only where the job can be taken. */
  offer(on) {
    if (this.button.hidden === on) this.button.hidden = !on;
  }

  /** Whole seconds left, written only when they change. */
  count(left, text, late) {
    const seconds = Math.ceil(Math.max(0, left));
    if (seconds === this.seconds) return;
    this.seconds = seconds;
    this.time.textContent = seconds ? `${text} ${clock(seconds)}` : late;
    this.time.classList.toggle('urgent', seconds <= 20);
  }
}
