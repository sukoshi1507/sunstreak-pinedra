// SUNSTREAK's synthesiser (08_synth.js) in C: FM voices, drums, effects, speech, engine. 32000 Hz, stereo.
int synLoad(const char *file);
void synRender(float *lr, int n);
void synSong(const char *id); void synFade(double v); void synSfx(const char *name, double arg); void synSay(const char *name, double wait); void synVol(double music, double effects);
void synEngine(double on, double rpm, double v, double gas, double skid, double off, double tun);
