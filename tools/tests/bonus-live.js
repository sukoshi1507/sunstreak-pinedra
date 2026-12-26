// Short hardware pass through both flights, the two road challenges and Rival.
// Start the second flight at its boss warning, without fast-forwarding thousands of ticks.
function enterBonus(mode) {
  nat.print('stage', mode + 1, arcadeNames[mode]);
  startBonus(mode);
  if (mode === 1) G.flight.frame = 1389;
  if (mode >= 2) {
    setState('race'); G.auto = 1; Pl.v = 63;
  }
  setTimeout(() => {
    nat.print('BONUS',mode,G.state,G.flight?.score??G.challenge?.score??G.sprint.frames);
    if (mode < 4) enterBonus(mode + 1);
    else nat.print('END_BENCH');
  }, 6000);
}
enterBonus(0);
