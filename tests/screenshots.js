// The Mason's Arch v1.0.0 — capture the README/doc screenshot set
// from the local build (menu, arches I-XII, mid-build, win, lost).
import path from 'node:path';
import { launchGame, GAME_DIR } from './browser-harness.js';

const SHOTS = path.join(GAME_DIR, 'docs', 'screenshots');
const game = await launchGame({ width: 1280, height: 720 });
const { page } = game;
const press = async (k, ms = 200) => {
  await page.keyboard.press(k);
  await page.waitForTimeout(ms);
};

try {
  await game.goto('?unlock=1');
  await page.waitForTimeout(800);
  await game.shot(path.join(SHOTS, 'menu-1280x720.png'));
  await page.locator('.arch-card').first().click();
  await page.waitForTimeout(600);
  await game.shot(path.join(SHOTS, 'arch1-1280x720.png'));
  for (const k of ['5', 'a', '4', 'a', '1', 'a', '2', 'd']) await press(k);
  await game.shot(path.join(SHOTS, 'arch1-mid-1280x720.png'));
  for (const k of ['7', 'd', '6', 'd']) await press(k);
  // Motion sequence: keystone anticipation -> impact -> hold.
  await press('3', 120);
  await page.keyboard.press('a');
  await page.waitForTimeout(90);
  await game.shot(path.join(SHOTS, 'keystone-seq-1-1280x720.png'));
  await page.waitForTimeout(220);
  await game.shot(path.join(SHOTS, 'keystone-seq-2-1280x720.png'));
  await page.waitForTimeout(500);
  await game.shot(path.join(SHOTS, 'keystone-seq-3-1280x720.png'));
  await page.waitForTimeout(900);
  await game.shot(path.join(SHOTS, 'win-1280x720.png'));
  await page.locator('#next-btn').click();
  await page.waitForTimeout(600);
  await game.shot(path.join(SHOTS, 'arch2-1280x720.png'));
  await game.goto('?level=3');
  await page.waitForTimeout(600);
  await game.shot(path.join(SHOTS, 'arch3-1280x720.png'));
  await game.goto('?level=4');
  await page.waitForTimeout(600);
  await game.shot(path.join(SHOTS, 'arch4-1280x720.png'));
  await game.goto('?level=5');
  await page.waitForTimeout(600);
  await game.shot(path.join(SHOTS, 'arch5-1280x720.png'));
  await game.goto('?level=6');
  await page.waitForTimeout(600);
  await game.shot(path.join(SHOTS, 'arch6-1280x720.png'));
  for (const k of ['5', 'a', '9', 'a', '1', 'a', 'w', 'a', '8', 'a']) await press(k);
  await game.shot(path.join(SHOTS, 'arch6-mid-1280x720.png'));
  for (const k of ['7', 'd', '0', 'd', 'e', 'd', '6', 'd', '3', 'd', 'q', 'a']) await press(k);
  await page.waitForTimeout(1500);
  await game.shot(path.join(SHOTS, 'arch6-win-1280x720.png'));
  await game.goto('?level=7');
  await page.waitForTimeout(600);
  for (const k of ['2', 'a', '8', 'd', '7', 'a']) await press(k);
  await game.shot(path.join(SHOTS, 'arch7-1280x720.png'));
  await game.goto('?level=9');
  await page.waitForTimeout(600);
  await game.shot(path.join(SHOTS, 'arch9-1280x720.png'));
  await game.goto('?level=8');
  await page.waitForTimeout(600);
  await game.shot(path.join(SHOTS, 'arch8-1280x720.png'));
  await game.goto('?level=12');
  await page.waitForTimeout(600);
  await game.shot(path.join(SHOTS, 'arch12-1280x720.png'));
  for (const k of ['2', 'a', '7', 'd', '3', 'a', '6', 'd', '0', 'a', 'q', 'd']) await press(k);
  await game.shot(path.join(SHOTS, 'arch12-mid-1280x720.png'));
  for (const k of ['4', 'a', '9', 'd', '5', 'a', 'w', 'd', '8', 'a', 'e', 'd', '1', 'a']) await press(k);
  await page.waitForTimeout(1500);
  await game.shot(path.join(SHOTS, 'arch12-win-1280x720.png'));
  await game.goto('?level=1');
  for (const k of ['1', 'a', '2', 'a', '3', 'a', '4', 'd',
    '5', 'd', '6', 'd', '7', 'a']) await press(k, 160);
  await page.waitForTimeout(900);
  await game.shot(path.join(SHOTS, 'lost-1280x720.png'));
  console.log('screenshots captured to docs/screenshots/');
  if (game.errors.length) console.error('console errors:', game.errors.join(' | '));
} finally {
  await game.close();
}
