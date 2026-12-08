import { esc } from '../util.js';
import { RULES } from '../data/rules.js';

export async function render(root) {
  root.innerHTML = `
    <div class="wrap">
      <h2>القوانين الرسمية <span class="en">RULES</span></h2>
      <p><small>القوانين الرسمية لبطولة EFOOTBALL ELITE GRAND LEAGUE</small></p>
      <div class="rules">
        ${RULES.map(r => `
          <div class="rl">
            <h4><i>${esc(r.n)}</i>${esc(r.title)}</h4>
            <ul>${r.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
          </div>`).join('')}
      </div>
    </div>`;
}
