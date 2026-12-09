(() => {
  const circuit = document.querySelector('#payday-demo');
  const controls = circuit.querySelector('.payday-controls');
  const run = circuit.querySelector('#run-payday');
  const repairControls = circuit.querySelector('.repair-controls');
  const repair = circuit.querySelector('#run-repair');
  const fund = circuit.querySelector('#repair-fund');
  const status = circuit.querySelector('#payday-status');
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', maximumFractionDigits: 0,
  });
  const allocations = Object.entries({ bills: 750, savings: 150, investing: 100 })
    .map(([name, amount]) => ({
      display: circuit.querySelector(`[data-payday-amount="${name}"]`), amount,
    }));
  const repairCost = 200;
  let running = false;
  let repaired = false;
  let frame;
  controls.hidden = false;

  function finishPayday() {
    cancelAnimationFrame(frame);
    allocations.forEach(({ display, amount }) => { display.textContent = dollars.format(amount); });
    circuit.dataset.demo = 'payday';
    run.setAttribute('aria-disabled', 'false');
    running = false;
    repairControls.hidden = false;
    status.textContent = 'Payday routed. Choose a starting emergency fund and test the repair.';
  }

  run.addEventListener('click', () => {
    if (running) return;
    running = true;
    repaired = false;
    delete status.dataset.result;
    status.textContent = '';
    repairControls.hidden = true;
    run.setAttribute('aria-disabled', 'true');
    allocations.forEach(({ display }) => {
      display.hidden = false;
      display.textContent = dollars.format(0);
    });

    if (!motion.matches) {
      finishPayday();
      return;
    }

    circuit.dataset.demo = 'routing';
    let start;
    function count(timestamp) {
      start ??= timestamp;
      const elapsed = timestamp - start;
      allocations.forEach(({ display, amount }, index) => {
        const arrival = 450 + index * 170;
        const progress = Math.max(0, Math.min(1, (elapsed - arrival) / 240));
        display.textContent = dollars.format(Math.round(progress * amount));
      });
      if (elapsed >= 1030) finishPayday();
      else frame = requestAnimationFrame(count);
    }
    frame = requestAnimationFrame(count);
  });

  function showRepair() {
    const balance = Number(fund.value) - repairCost;
    const covered = balance >= 0;
    circuit.dataset.demo = 'repair';
    status.dataset.result = covered ? 'covered' : 'shortfall';
    status.textContent = covered
      ? `Repair covered. ${dollars.format(balance)} left in the emergency fund.`
      : `Repair shortfall: ${dollars.format(-balance)} still needed after using the emergency fund.`;
  }

  repair.addEventListener('click', () => {
    repaired = true;
    showRepair();
  });
  fund.addEventListener('change', () => {
    if (repaired) showRepair();
  });
  motion.addEventListener('change', () => {
    if (running && !motion.matches) finishPayday();
  });
})();
