if (![0,1,2,3].every(i => arcadeBest(i)>0)) throw Error('bonus scores');
if (!readGhost(0,sprintBest(0))) throw Error('ghost reload');
if (medalRank(2,arcadeBest(2))!==3) throw Error("convoy gold");
arcadeMenu();G.arcade=2;natStep(1);
nat.print('Reload OK',W,H);
