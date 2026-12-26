// The Mason's Arch v0.5.0 — headless render check: stone-tablet
// menu over the live gorge, keyboard playthroughs of Arch I, VI
// and XII at par,
// named denials, pause/settings wiring, deep links, lost state,
// size sweep (1280x720 / 2560x1080 / 1080x2340) with screenshots
// for the eye.
import path from 'node:path';
import fs from 'node:fs';
import { launchGame, makeChecker, GAME_DIR } from './browser-harness.js';

const { check, summary } = makeChecker('render-check');
const SHOTS = path.join(GAME_DIR, 'docs', 'screenshots');

async function shotCheck(game, file) {
  const ok = await game.shot(file);
  const size = ok && fs.existsSync(file) ? fs.statSync(file).size : 0;
  check(`screenshot ${path.basename(file)} captured (${size} bytes)`, ok && size > 20000);
}

const game = await launchGame({ width: 1280, height: 720 });
const { page } = game;
const state = () => page.evaluate(() => window.__masons.state());
const press = async (k, ms = 210) => {
  await page.keyboard.press(k);
  await page.waitForTimeout(ms);
};

try {
  await game.goto('?unlock=1');
  let s = await state();
  check('hook reports version 0.5.0', s.version === '0.5.0', s.version);
  check('menu first', s.screen === 'menu', s.screen);
  check('menu title visible', await page.locator('.title').isVisible());
  check('twelve arch cards', await page.locator('.arch-card').count() === 12);
  check('menu chips name the unsealed rules',
    await page.locator('#menu-chips .chip').count() === 4 &&
    await page.locator('#menu-chips .chip.sealed').count() === 0);
  await page.waitForTimeout(700);
  await shotCheck(game, path.join(SHOTS, 'menu-1280x720.png'));

  // Start Arch I from its card; placing with no stone is denied free.
  await page.locator('.arch-card').first().click();
  await page.waitForTimeout(500);
  s = await state();
  check('arch I starts in play', s.screen === 'play' && s.level === 1, JSON.stringify(s));
  check('sealed chips in HUD', s.sealedChips === 3, String(s.sealedChips));
  check('two ghost slots marked (west + east)', s.ghostCount === 2, String(s.ghostCount));
  check('tray shows 7 stones', s.trayCards === 7, String(s.trayCards));
  await press('d');
  s = await state();
  check('no-stone denial named, nothing set',
    s.placements === 0 && /Choose a stone/.test(s.readout), s.readout);
  // Keystone-early denial through the hook.
  await page.evaluate(() => window.__masons.place(4, 3));
  s = await state();
  check('keystone-early denial named, free',
    s.placements === 0 && /keystone slot opens only/.test(s.readout), s.readout);
  await shotCheck(game, path.join(SHOTS, 'arch1-1280x720.png'));

  // Solver line at par 7: 5A 4A 1A 2D 7D 6D 3A(keystone).
  for (const k of ['5', 'a', '4', 'a', '1', 'a', '2', 'd']) await press(k);
  s = await state();
  check('four stones set mid-line', s.placements === 4, JSON.stringify(s));
  await shotCheck(game, path.join(SHOTS, 'arch1-mid-1280x720.png'));
  for (const k of ['7', 'd', '6', 'd', '3', 'a']) await press(k);
  s = await state();
  check('arch I holds at par 7', s.status === 'holds' && s.placements === 7,
    JSON.stringify(s));
  await page.waitForTimeout(1400);
  s = await state();
  check('win overlay with mason-mark stamp S',
    s.screen === 'win' && (await page.locator('#win-stamp').textContent()) === 'S',
    s.screen);
  check('rank S recorded', s.rank === 'S', String(s.rank));
  await shotCheck(game, path.join(SHOTS, 'win-1280x720.png'));

  // Next arch, pause/resume.
  await page.locator('#next-btn').click();
  await page.waitForTimeout(500);
  s = await state();
  check('next arch is II in play', s.screen === 'play' && s.level === 2, JSON.stringify(s));
  check('arch II tray shows 9 stones', s.trayCards === 9, String(s.trayCards));
  await shotCheck(game, path.join(SHOTS, 'arch2-1280x720.png'));
  await press('p', 320);
  s = await state();
  check('pause overlay', s.screen === 'pause' && await page.locator('#pause').isVisible());
  await page.locator('#resume-btn').click();
  await page.waitForTimeout(320);
  s = await state();
  check('resume returns to play', s.screen === 'play', s.screen);

  // Settings wiring from the menu.
  await press('Escape', 400);
  s = await state();
  check('escape returns to menu', s.screen === 'menu', s.screen);
  await page.locator('#settings-btn').click();
  await page.waitForTimeout(320);
  check('settings overlay visible', await page.locator('#settings').isVisible());
  await page.locator('#set-shake').check();
  check('reduce-shake toggle wired', await page.locator('#set-shake').isChecked());
  await page.locator('#settings .close-btn').click();
  await page.waitForTimeout(250);

  // Deep link to Arch III: ten stones in the yard, nine slots.
  await game.goto('?level=3');
  s = await state();
  check('deep link starts arch III', s.screen === 'play' && s.level === 3,
    JSON.stringify(s));
  check('arch III tray shows 10 stones', s.trayCards === 10, String(s.trayCards));
  await shotCheck(game, path.join(SHOTS, 'arch3-1280x720.png'));

  // Deep link to Arch VI: thirteen stones, solver line at par 11
  // (keys run 1-0 then Q/W/E for the fuller yard).
  await game.goto('?level=6');
  s = await state();
  check('deep link starts arch VI', s.screen === 'play' && s.level === 6,
    JSON.stringify(s));
  check('arch VI tray shows 13 stones', s.trayCards === 13, String(s.trayCards));
  await shotCheck(game, path.join(SHOTS, 'arch6-1280x720.png'));
  for (const k of ['5', 'a', '9', 'a', '1', 'a', 'w', 'a', '8', 'a']) await press(k);
  s = await state();
  check('arch VI west side set', s.placements === 5, JSON.stringify(s));
  await shotCheck(game, path.join(SHOTS, 'arch6-mid-1280x720.png'));
  for (const k of ['7', 'd', '0', 'd', 'e', 'd', '6', 'd', '3', 'd', 'q', 'a']) await press(k);
  s = await state();
  check('arch VI holds at par 11, rank S',
    s.status === 'holds' && s.placements === 11 && s.rank === 'S',
    JSON.stringify(s));
  await page.waitForTimeout(1400);
  await shotCheck(game, path.join(SHOTS, 'arch6-win-1280x720.png'));

  // Deep link to Arch VIII (middle arch): thirteen-stone tray.
  await game.goto('?level=8');
  s = await state();
  check('deep link starts arch VIII', s.screen === 'play' && s.level === 8,
    JSON.stringify(s));
  check('arch VIII tray shows 13 stones', s.trayCards === 13, String(s.trayCards));
  await shotCheck(game, path.join(SHOTS, 'arch8-1280x720.png'));


  // M4 unsealed systems in the browser.
  // VII mortar: heavy stone on a fresh joint cracks it.
  await game.goto('?level=7');
  s = await state();
  check('arch VII mortar chip live, others sealed',
    s.liveChips === 1 && s.sealedChips === 2, JSON.stringify(s));
  // Context-aware heavy warning: safe before any joint is fresh,
  // named risk once the west joint is curing.
  await press('7');
  s = await state();
  check('arch VII heavy stone reads safe with no fresh joint',
    /cured\. Safe to set/.test(s.readout), s.readout);
  await press('7');
  for (const k of ['2', 'a', '7']) await press(k);
  s = await state();
  check('arch VII heavy stone warns against the fresh joint',
    /fresh joint waits/.test(s.readout), s.readout);
  await press('a');
  s = await state();
  check('arch VII heavy-on-fresh cracks in browser',
    s.cracks === 1 && s.crackStress === 4, JSON.stringify(s));
  check('arch VII rule status names curing/cracks',
    /cracked joint/.test(s.ruleStatus), s.ruleStatus);
  await shotCheck(game, path.join(SHOTS, 'arch7-1280x720.png'));

  // VIII wind: tall west side gust-cracks on turn 3; then a
  // propped rebuild rides the same gust clean.
  await game.goto('?level=8');
  s = await state();
  check('arch VIII wind chip live + prop buttons shown',
    s.liveChips === 1 &&
    await page.locator('#prop-west-btn').isVisible() &&
    !(await page.locator('#strike-west-btn').isVisible()),
    JSON.stringify(s));
  check('arch VIII rule status counts to gust',
    /next gust on turn 3/.test(s.ruleStatus), s.ruleStatus);
  for (const k of ['2', 'a', '5', 'a', '9', 'a']) await press(k);
  s = await state();
  check('arch VIII tall side gust-cracks in browser',
    s.gustHits === 1 && s.cracks === 1, JSON.stringify(s));
  await shotCheck(game, path.join(SHOTS, 'arch8-gust-1280x720.png'));
  await game.goto('?level=8');
  for (const k of ['f', '2', 'a', '5', 'a']) await press(k);
  s = await state();
  check('arch VIII prop braces through the gust',
    s.propped.left && s.propsLeft === 1 && s.gustHits === 1 && s.cracks === 0,
    JSON.stringify(s));

  // IX striking: Z strikes the west stone back out.
  await game.goto('?level=9');
  s = await state();
  check('arch IX striking chip live + strike buttons shown',
    s.liveChips === 1 &&
    await page.locator('#strike-east-btn').isVisible() &&
    !(await page.locator('#prop-west-btn').isVisible()),
    JSON.stringify(s));
  for (const k of ['2', 'a', '8', 'd', 'z']) await press(k);
  s = await state();
  check('arch IX strike west returns stone in browser',
    s.removals === 1 && s.placements === 2, JSON.stringify(s));
  await shotCheck(game, path.join(SHOTS, 'arch9-1280x720.png'));

  // Deep link to Arch XII: thirteen slots, thirteen stones, no
  // spares. Alternating solver line at par 13 holds rank S.
  await game.goto('?level=12');
  s = await state();
  check('deep link starts arch XII', s.screen === 'play' && s.level === 12,
    JSON.stringify(s));
  check('arch XII tray shows 13 stones', s.trayCards === 13, String(s.trayCards));
  check('arch XII all three chips live', s.liveChips === 3 && s.sealedChips === 0,
    JSON.stringify(s));
  await shotCheck(game, path.join(SHOTS, 'arch12-1280x720.png'));
  for (const k of ['2', 'a', '7', 'd', '3', 'a', '6', 'd', '0', 'a', 'q', 'd']) await press(k);
  s = await state();
  check('arch XII six stones set mid-line', s.placements === 6, JSON.stringify(s));
  await shotCheck(game, path.join(SHOTS, 'arch12-mid-1280x720.png'));
  for (const k of ['4', 'a', '9', 'd', '5', 'a', 'w', 'd', '8', 'a', 'e', 'd', '1', 'a']) await press(k);
  s = await state();
  check('arch XII holds at par 13, rank S',
    s.status === 'holds' && s.placements === 13 && s.rank === 'S',
    JSON.stringify(s));
  await page.waitForTimeout(1400);
  await shotCheck(game, path.join(SHOTS, 'arch12-win-1280x720.png'));

  // Lost state: tray-order line kinks Arch I and the ring falls.
  await game.goto('?level=1');
  for (const k of ['1', 'a', '2', 'a', '3', 'a', '4', 'd',
    '5', 'd', '6', 'd', '7', 'a']) await press(k, 170);
  s = await state();
  check('kinked arch falls', s.status === 'fallen', JSON.stringify(s));
  await page.waitForTimeout(1700);
  s = await state();
  check('lost overlay shows', s.screen === 'lost' &&
    await page.locator('#lost').isVisible(), s.screen);
  await shotCheck(game, path.join(SHOTS, 'lost-1280x720.png'));

  // Size sweep.
  await page.setViewportSize({ width: 2560, height: 1080 });
  await game.goto('?unlock=1');
  await page.waitForTimeout(600);
  await shotCheck(game, path.join(SHOTS, 'menu-2560x1080.png'));
  await page.locator('.arch-card').first().click();
  await page.waitForTimeout(600);
  await shotCheck(game, path.join(SHOTS, 'arch1-2560x1080.png'));
  await page.setViewportSize({ width: 1080, height: 2340 });
  await game.goto('?unlock=1');
  await page.waitForTimeout(600);
  await shotCheck(game, path.join(SHOTS, 'menu-1080x2340.png'));
  await page.locator('.arch-card').first().click();
  await page.waitForTimeout(600);
  s = await state();
  check('arch I playable in portrait', s.screen === 'play' && s.level === 1);
  await shotCheck(game, path.join(SHOTS, 'arch1-1080x2340.png'));

  check('no console errors', game.errors.length === 0, game.errors.join(' | '));
} finally {
  await game.close();
}
process.exit(summary() ? 1 : 0);
