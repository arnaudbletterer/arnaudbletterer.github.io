// Shared shell of the three demos: theme toggle, step text, step tabs and math tooltips.
const Demo = (() => {
  const MATH = {
    delimiters: [
      { left: '$$', right: '$$', display: true },
      { left: '$', right: '$', display: false }
    ],
    trust: true,
    strict: false
  };

  function renderMath(el) {
    if (typeof renderMathInElement !== 'undefined') renderMathInElement(el, MATH);
  }

  // Markdown with $...$ math: the formulas are set aside so marked leaves them alone.
  function markdown(source) {
    if (!source) return '';
    const formulas = [];
    const text = source.replace(/\$\$[\s\S]*?\$\$|\$[\s\S]*?\$/g, (m) => `MATH${formulas.push(m) - 1}MATH`);
    const html = marked.parse ? marked.parse(text) : marked(text);
    return html.replace(/MATH(\d+)MATH/g, (m, i) => formulas[+i].replace(/&/g, '&amp;').replace(/</g, '&lt;'));
  }

  let wantsMaths = localStorage.getItem('didactic_mode') === 'technical';

  function renderStep(step, current, total) {
    document.getElementById('stage-caption').textContent = step.caption;

    document.querySelectorAll('.step-tabs button').forEach((button, i) => {
      if (i + 1 === current) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });

    const title = (step.intuitive_title || step.title).replace(/^\d+\.\s*/, '');
    const container = document.getElementById('step-container');
    container.innerHTML = `
      <h2>${title}</h2>
      <div class="step-idea">${markdown(step.intuitive_takeaway || step.takeaway)}</div>
      <div class="step-try">${markdown(step.intuitive_instruction || step.instruction)}</div>
      <details class="step-more"${wantsMaths ? ' open' : ''}>
        <summary>Why it works, and the maths</summary>
        ${markdown(step.intuitive_description)}
        <h3>${step.title.replace(/^\d+\.\s*/, '')}</h3>
        ${markdown(step.description)}
        ${markdown(step.takeaway)}
      </details>`;
    renderMath(container);
    container.querySelector('details').addEventListener('toggle', (event) => {
      wantsMaths = event.target.open;
      localStorage.setItem('didactic_mode', wantsMaths ? 'technical' : 'intuitive');
    });

    document.getElementById('prev-btn').disabled = current === 1;
    document.getElementById('next-btn').textContent = current === total ? 'Start over' : 'Next step';
  }

  function initTooltips(terms) {
    const scope = document.getElementById('step-container');
    const layer = document.createElement('div');
    layer.setAttribute('data-theme', 'dark');
    const tip = document.createElement('div');
    tip.className = 'math-tooltip';
    tip.setAttribute('role', 'tooltip');
    layer.appendChild(tip);
    document.body.appendChild(layer);
    let hovered = null;

    function hide() {
      hovered = null;
      tip.classList.remove('visible');
    }

    function show(x, y) {
      // Hit test on the bounding boxes: subscripts and denominators overflow the KaTeX spans.
      const found = Array.from(scope.querySelectorAll('[class*="math-term-"]')).find((el) => {
        const r = el.getBoundingClientRect();
        return r.width && x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 4 && y <= r.bottom + 4;
      }) || null;
      if (found === hovered) return;
      if (!found) return hide();
      hovered = found;

      const classes = Array.from(found.classList);
      const term = terms && terms[classes.find((c) => c.startsWith('math-term-'))];
      if (!term) return hide();
      tip.dataset.colorClass = classes.find((c) => c.startsWith('math-color-')) || '';
      tip.innerHTML = `<div class="math-tooltip-title"><span>${term.title}</span><span class="math-tooltip-term"></span></div>
        <div class="math-tooltip-desc">${term.desc}</div>`;
      katex.render(term.term, tip.querySelector('.math-tooltip-term'), { throwOnError: false, trust: true, strict: false });
      renderMath(tip.querySelector('.math-tooltip-desc'));

      const rect = found.getBoundingClientRect();
      const margin = 10;
      const width = tip.offsetWidth;
      const height = tip.offsetHeight;
      const left = Math.max(margin, Math.min(window.innerWidth - width - margin, rect.left + rect.width / 2 - width / 2));
      let top = rect.top - height - 12;
      if (top < margin) top = rect.bottom + 8;
      tip.style.left = `${left + window.scrollX}px`;
      tip.style.top = `${top + window.scrollY}px`;
      tip.classList.add('visible');
    }

    document.addEventListener('mousemove', (e) => show(e.clientX, e.clientY));
    document.addEventListener('touchstart', (e) => show(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
    document.addEventListener('scroll', hide, { passive: true });
  }

  function init(terms) {
    const toggle = document.getElementById('theme-toggle-btn');
    toggle.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('theme', next);
      if (typeof onThemeChange === 'function') onThemeChange(next);
    });
    initTooltips(terms);
  }

  return { init, renderStep };
})();
