(() => {
  const translated = [...document.querySelectorAll('[data-exhibit-language] [data-es]')]
    .map(element => ({ element, en: element.textContent, es: element.dataset.es }));
  const languageButtons = [...document.querySelectorAll('.language-toggle')];
  const panels = document.querySelectorAll('[data-exhibit-language]');
  let language = 'en';

  function changeLanguage() {
    language = language === 'en' ? 'es' : 'en';
    panels.forEach(panel => { panel.lang = language; });
    translated.forEach(({ element, en, es }) => { element.textContent = language === 'es' ? es : en; });
    languageButtons.forEach(button => {
      button.lang = language === 'es' ? 'en' : 'es';
      button.textContent = language === 'es' ? 'English' : 'Español';
    });
    document.dispatchEvent(new Event('exhibit-language'));
  }

  languageButtons.forEach(button => {
    button.hidden = false;
    button.addEventListener('click', changeLanguage);
  });

  const tanda = document.querySelector('#la-tanda');
  const seatButtons = [...tanda.querySelectorAll('[data-seat]')];
  const spokes = [...tanda.querySelectorAll('[data-seat-line]')];
  const missing = tanda.querySelector('#tanda-missed');
  const next = tanda.querySelector('#tanda-next');
  const reset = tanda.querySelector('#tanda-reset');
  const potDisplay = tanda.querySelector('#tanda-pot');
  const roundDisplay = tanda.querySelector('#tanda-round');
  const outcome = tanda.querySelector('#tanda-outcome');
  const paid = tanda.querySelector('#tanda-paid');
  const received = tanda.querySelector('#tanda-received');
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const roundCount = seatButtons.length;
  const contribution = 100;
  const missedRound = 3;
  const missedSeat = 2;
  let round = 0;
  let selectedSeat = 1;
  let pulses = [];

  function render(animate = false) {
    const spanish = language === 'es';
    const isMissedRound = missing.checked && round === missedRound;
    const fullPot = contribution * roundCount;
    const payout = round === 0 ? 0 : fullPot - (isMissedRound ? contribution : 0);
    const skipped = missing.checked && selectedSeat === missedSeat && round >= missedRound;
    const beforePayout = round < selectedSeat;
    const receivedTotal = beforePayout ? 0 : fullPot - (missing.checked && selectedSeat === missedRound ? contribution : 0);
    potDisplay.textContent = usd.format(payout);
    paid.textContent = usd.format(contribution * (round - Number(skipped)));
    received.textContent = usd.format(receivedTotal);
    roundDisplay.textContent = spanish
      ? `Ronda ${round} de ${roundCount} · Tu turno: ${selectedSeat}`
      : `Round ${round} of ${roundCount} · Your turn: ${selectedSeat}`;
    if (!round) {
      outcome.textContent = spanish ? 'Elige un turno y empieza la primera ronda.' : 'Pick a seat, then start the first round.';
    } else {
      const result = spanish ? `El turno ${round} recibe ${usd.format(payout)}.` : `Seat ${round} receives ${usd.format(payout)}.`;
      const short = spanish ? ' Faltaron $100 porque la persona del turno 2 no aportó.' : ' The pot is $100 short because seat 2 missed its payment.';
      outcome.textContent = result + (isMissedRound ? short : '');
    }

    missing.disabled = round > 0;
    next.setAttribute('aria-disabled', String(round === roundCount));
    seatButtons.forEach(button => {
      const seat = Number(button.dataset.seat);
      button.setAttribute('aria-pressed', String(seat === selectedSeat));
      button.setAttribute('aria-label', spanish ? `Elegir turno ${seat}` : `Choose seat ${seat}`);
      button.classList.toggle('is-recipient', seat === round);
    });
    pulses.forEach(pulse => pulse.cancel());
    pulses = [];
    spokes.forEach(spoke => {
      const missed = isMissedRound && Number(spoke.dataset.seatLine) === missedSeat;
      spoke.classList.toggle('is-paid', round > 0 && !missed);
      spoke.classList.toggle('is-missed', missed);
      if (animate && motion.matches && !missed) {
        const recipient = Number(spoke.dataset.seatLine) === round;
        const incoming = [
          { strokeDasharray: '10 100', strokeDashoffset: '-100' },
          { strokeDasharray: '10 100', strokeDashoffset: '10' },
        ];
        const frames = recipient
          ? [incoming[0], { ...incoming[1], offset: 0.6 }, incoming[0]]
          : incoming;
        pulses.push(spoke.animate(frames, { duration: recipient ? 850 : 520 }));
      }
    });
  }

  seatButtons.forEach(button => button.addEventListener('click', () => {
    selectedSeat = Number(button.dataset.seat);
    render();
  }));
  next.addEventListener('click', () => {
    if (round === roundCount) return;
    round += 1;
    render(true);
  });
  reset.addEventListener('click', () => {
    round = 0;
    render();
  });
  document.addEventListener('exhibit-language', () => render());
  motion.addEventListener('change', () => render());
  render();
})();
