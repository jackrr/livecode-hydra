// ctrl+enter: line · ctrl+shift+enter: all · alt+enter: block
// ctrl+s: save as · ctrl+o: open · ctrl+shift+h: hide editor · ctrl+shift+f: fullscreen
// audio: () => a.fft[0] · midi: () => cc[1], () => note[60]

osc(10, 0.1, () => 1 + a.fft[0] * 2)
  .rotate(() => cc[1] * Math.PI)
  .kaleid(4)
  .out()
