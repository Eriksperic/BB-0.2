// ?fps in the link: how well a phone keeps up, in the corner, so that the numbers can be read out or photographed.
// Pictures a second, the slowest one, the time the game itself takes for each, what is drawn, and how many lines the screen gets.

export function showSpeed(game) {
  const out = document.createElement('pre'), { ps1 } = game, { info } = ps1.renderer;
  Object.assign(out.style, { position: 'fixed', left: '50%', top: '4px', transform: 'translateX(-50%)', margin: 0, zIndex: 9, padding: '2px 6px', background: 'rgb(0 0 0 / .6)', color: '#fff', font: '12px monospace', pointerEvents: 'none' });
  document.body.append(out);
  let frames = 0, slowest = 0, work = 0, since = performance.now(), last = since;
  info.autoReset = false; // one picture is drawn in several passes: count them all
  for (const name of ['update', 'render']) { const real = game[name].bind(game); game[name] = (dt) => { const t = performance.now(); real(dt); work += performance.now() - t; }; }
  const tick = (now) => {
    requestAnimationFrame(tick);
    frames++; slowest = Math.max(slowest, now - last); last = now;
    if (now - since >= 1000) {
      out.textContent = `${Math.round((frames * 1000) / (now - since))} fps  slowest ${Math.round(slowest)} ms  game ${(work / frames).toFixed(1)} ms\n${game.spaceId}  ${Math.round(info.render.triangles / 1000)}k triangles  ${info.render.calls} draws  ${game.space.rig.uniforms.uLightCount.value} lights  ${ps1.renderer.domElement.height} lines`;
      frames = slowest = work = 0; since = now;
    }
    info.reset();
  };
  requestAnimationFrame(tick);
}
