import Phaser from 'phaser';
import type { CharacterId } from '../types';

export const portraitDataUrls: Record<CharacterId, string> = {
  explorer: '',
  shadow: '',
  guardian: '',
};

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function addCanvasTex(scene: Phaser.Scene, key: string, canvas: HTMLCanvasElement) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.addCanvas(key, canvas);
  if (tex) {
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}

function addSpriteSheetFromCanvas(
  scene: Phaser.Scene,
  key: string,
  canvas: HTMLCanvasElement,
  frameWidth: number,
  frameHeight: number
) {
  if (scene.textures.exists(`${key}_raw`)) return;
  const base = scene.textures.addCanvas(`${key}_raw`, canvas);
  if (base) {
    base.setFilter(Phaser.Textures.FilterMode.NEAREST);
    const cols = Math.floor(canvas.width / frameWidth);
    const rows = Math.floor(canvas.height / frameHeight);
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        base.add(idx, 0, c * frameWidth, r * frameHeight, frameWidth, frameHeight);
        idx++;
      }
    }
  }
}

function drawCharacterFrame(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  id: CharacterId,
  pose: 'idle0' | 'idle1' | 'run0' | 'run1' | 'run2' | 'run3' | 'jump' | 'fall' | 'hurt' | 'win'
) {
  const palette = {
    explorer: {
      hair: '#5c3a21',
      skin: '#f6d2b4',
      tunic: '#0284c7',
      tunicDark: '#075985',
      tunicLight: '#38bdf8',
      cape: '#d97706',
      capeDark: '#92400e',
      trim: '#fde68a',
      boot: '#451a03',
      eye: '#0f172a',
      headband: '#fbbf24',
    },
    shadow: {
      hair: '#1e1b4b',
      skin: '#d8c3df',
      tunic: '#5b21b6',
      tunicDark: '#2e1065',
      tunicLight: '#a78bfa',
      cape: '#312e81',
      capeDark: '#1e1b4b',
      trim: '#67e8f9',
      boot: '#0f172a',
      eye: '#67e8f9',
      headband: '#a78bfa',
    },
    guardian: {
      hair: '#44403c',
      skin: '#eec3a1',
      tunic: '#b45309',
      tunicDark: '#78350f',
      tunicLight: '#fbbf24',
      cape: '#991b1b',
      capeDark: '#7f1d1d',
      trim: '#fef08a',
      boot: '#292524',
      eye: '#0f172a',
      headband: '#fef08a',
    },
  }[id];

  // Work in 24x32 logical pixels scaled by 2 => 48x64
  const s = 2;
  const P = (x: number, y: number, w: number, h: number, color: string) => {
    px(ctx, ox + x * s, oy + y * s, w * s, h * s, color);
  };

  let bob = 0;
  let capeShift = 0;
  let legL = 0;
  let legR = 0;
  let armY = 0;

  if (pose === 'idle1') {
    bob = 1;
    capeShift = 1;
  } else if (pose === 'run0') {
    legL = -3;
    legR = 3;
    bob = -1;
    capeShift = 3;
    armY = -1;
  } else if (pose === 'run1') {
    legL = 0;
    legR = 0;
    bob = 0;
    capeShift = 2;
  } else if (pose === 'run2') {
    legL = 3;
    legR = -3;
    bob = -1;
    capeShift = 4;
    armY = 1;
  } else if (pose === 'run3') {
    legL = 1;
    legR = -1;
    bob = 0;
    capeShift = 2;
  } else if (pose === 'jump') {
    bob = -2;
    legL = -2;
    legR = 2;
    capeShift = 3;
    armY = -3;
  } else if (pose === 'fall') {
    bob = -1;
    legL = 2;
    legR = -1;
    capeShift = 2;
    armY = -2;
  } else if (pose === 'hurt') {
    bob = 1;
    capeShift = 1;
    armY = -2;
  } else if (pose === 'win') {
    bob = -1;
    armY = -5;
    capeShift = 1;
  }

  // Flowing scarf/cape behind character
  P(3 - Math.min(2, capeShift * 0.5), 14 + bob, 6, 9, palette.capeDark);
  P(4 - Math.min(2, capeShift * 0.4), 14 + bob, 5, 7, palette.cape);
  if (pose === 'run0' || pose === 'run2' || pose === 'jump') {
    P(1, 16 + bob, 3, 4, palette.cape);
  }

  // Legs / boots
  P(8 + legL * 0.5, 24 + (legL < 0 ? -1 : 0), 3, 5, palette.tunicDark);
  P(8 + legL * 0.5, 27 + (legL < 0 ? -1 : 0), 4, 3, palette.boot);

  P(13 + legR * 0.5, 24 + (legR < 0 ? -1 : 0), 3, 5, palette.tunicDark);
  P(13 + legR * 0.5, 27 + (legR < 0 ? -1 : 0), 4, 3, palette.boot);

  // Torso outline + armor/tunic
  P(7, 14 + bob, 10, 11, '#0f172a');
  P(8, 15 + bob, 8, 9, palette.tunic);
  P(8, 15 + bob, 3, 8, palette.tunicLight);
  P(8, 21 + bob, 8, 2, palette.trim); // belt
  P(11, 21 + bob, 2, 2, palette.headband); // buckle

  // Guardian shoulder pauldron
  if (id === 'guardian') {
    P(6, 14 + bob, 4, 4, palette.tunicLight);
    P(14, 14 + bob, 4, 4, palette.tunicLight);
    P(11, 16 + bob, 2, 4, palette.trim);
  }

  // Scarf wrap
  P(7, 13 + bob, 10, 2, palette.cape);
  P(14, 14 + bob, 2, 4, palette.cape);

  // Arms
  P(15, 16 + bob + armY, 3, 5, palette.tunic);
  P(15, 20 + bob + armY, 3, 2, palette.skin);
  if (pose === 'win') {
    P(5, 10 + bob, 3, 6, palette.tunic);
    P(5, 8 + bob, 3, 2, palette.skin);
    P(16, 10 + bob, 3, 6, palette.tunic);
    P(16, 8 + bob, 3, 2, palette.skin);
    // Victory glowing crystal above head
    P(11, 0, 2, 2, '#bae6fd');
    P(10, 2, 4, 2, '#38bdf8');
    P(11, 4, 2, 1, '#0284c7');
  }

  // Head
  P(7, 4 + bob, 10, 10, '#0f172a');
  P(8, 5 + bob, 8, 8, palette.skin);

  // Hair / Hood / Helm
  if (id === 'explorer') {
    P(7, 3 + bob, 10, 4, palette.hair);
    P(6, 5 + bob, 2, 4, palette.hair);
    P(7, 6 + bob, 10, 2, palette.headband); // explorer headband
    P(15, 6 + bob, 2, 1, palette.trim);
  } else if (id === 'shadow') {
    P(6, 2 + bob, 12, 5, palette.tunicDark);
    P(7, 3 + bob, 10, 3, palette.tunic);
    P(6, 5 + bob, 2, 6, palette.tunicDark);
    P(8, 6 + bob, 8, 2, '#1e1b4b'); // mask brow
    P(8, 10 + bob, 8, 3, palette.tunicDark); // face mask
  } else {
    // Guardian crested helm
    P(7, 2 + bob, 10, 5, palette.tunicLight);
    P(10, 0 + bob, 4, 3, palette.cape); // crest
    P(6, 5 + bob, 2, 5, palette.tunic);
    P(16, 5 + bob, 2, 5, palette.tunic);
    P(7, 5 + bob, 10, 2, palette.trim);
  }

  // Eyes (facing right)
  if (pose === 'hurt') {
    P(10, 8 + bob, 2, 1, '#ef4444');
    P(14, 8 + bob, 2, 1, '#ef4444');
  } else if (id === 'shadow') {
    P(10, 8 + bob, 2, 2, palette.eye);
    P(14, 8 + bob, 2, 2, palette.eye);
  } else {
    P(10, 8 + bob, 2, 2, palette.eye);
    P(14, 8 + bob, 2, 2, palette.eye);
    P(11, 8 + bob, 1, 1, '#ffffff');
    P(15, 8 + bob, 1, 1, '#ffffff');
  }

  // Subtle weapon/tool accent
  if (id === 'explorer' && pose !== 'win') {
    P(16, 17 + bob + armY, 2, 6, '#92400e');
    P(16, 16 + bob + armY, 2, 2, '#38bdf8');
  } else if (id === 'guardian' && pose !== 'win') {
    // Golden buckler shield on front arm
    P(17, 15 + bob + armY, 4, 7, '#0f172a');
    P(18, 16 + bob + armY, 2, 5, palette.tunicLight);
    P(18, 18 + bob + armY, 2, 1, '#ffffff');
  }
}

export function generateAllTextures(scene: Phaser.Scene): void {
  // 1. Characters (10 frames each, 48x64)
  const poses: Array<'idle0' | 'idle1' | 'run0' | 'run1' | 'run2' | 'run3' | 'jump' | 'fall' | 'hurt' | 'win'> = [
    'idle0',
    'idle1',
    'run0',
    'run1',
    'run2',
    'run3',
    'jump',
    'fall',
    'hurt',
    'win',
  ];

  (['explorer', 'shadow', 'guardian'] as CharacterId[]).forEach((id) => {
    const [canvas, ctx] = makeCanvas(48 * poses.length, 64);
    poses.forEach((pose, idx) => {
      drawCharacterFrame(ctx, idx * 48, 0, id, pose);
    });
    addSpriteSheetFromCanvas(scene, `hero_${id}`, canvas, 48, 64);

    // Portrait data URL for crisp UI match
    const [pc, pctx] = makeCanvas(48, 64);
    drawCharacterFrame(pctx, 0, 0, id, 'idle0');
    portraitDataUrls[id] = pc.toDataURL();

    // Create animations
    const sheetKey = `hero_${id}_raw`;
    if (!scene.anims.exists(`${id}_idle`)) {
      scene.anims.create({
        key: `${id}_idle`,
        frames: [
          { key: sheetKey, frame: 0 },
          { key: sheetKey, frame: 1 },
        ],
        frameRate: 3,
        repeat: -1,
      });
      scene.anims.create({
        key: `${id}_run`,
        frames: [
          { key: sheetKey, frame: 2 },
          { key: sheetKey, frame: 3 },
          { key: sheetKey, frame: 4 },
          { key: sheetKey, frame: 5 },
        ],
        frameRate: 10,
        repeat: -1,
      });
      scene.anims.create({
        key: `${id}_jump`,
        frames: [{ key: sheetKey, frame: 6 }],
        frameRate: 4,
      });
      scene.anims.create({
        key: `${id}_fall`,
        frames: [{ key: sheetKey, frame: 7 }],
        frameRate: 4,
      });
      scene.anims.create({
        key: `${id}_hurt`,
        frames: [{ key: sheetKey, frame: 8 }],
        frameRate: 4,
      });
      scene.anims.create({
        key: `${id}_win`,
        frames: [{ key: sheetKey, frame: 9 }],
        frameRate: 4,
      });
    }
  });

  // 2. Enemies
  generateSlime(scene);
  generateBat(scene);
  generateIceCreature(scene);
  generateAncientGuardian(scene);
  generateBoss(scene);

  // 3. Collectibles
  generateCollectibles(scene);

  // 4. World Tiles & Props
  generateWorldTiles(scene);
  generatePropsAndParticles(scene);
}

function generateSlime(scene: Phaser.Scene) {
  const [c, ctx] = makeCanvas(40 * 2, 32);
  for (let f = 0; f < 2; f++) {
    const ox = f * 40;
    const squish = f === 1 ? 3 : 0;
    px(ctx, ox + 6, 10 + squish, 28, 20 - squish, '#064e3b');
    px(ctx, ox + 8, 8 + squish, 24, 20 - squish, '#059669');
    px(ctx, ox + 10, 6 + squish, 20, 14 - squish * 0.5, '#10b981');
    px(ctx, ox + 12, 8 + squish, 8, 5, '#6ee7b7');
    px(ctx, ox + 10, 26, 20, 4, '#047857');
    // Eyes
    px(ctx, ox + 12, 16 + squish * 0.5, 4, 5, '#0f172a');
    px(ctx, ox + 24, 16 + squish * 0.5, 4, 5, '#0f172a');
    px(ctx, ox + 13, 17 + squish * 0.5, 2, 2, '#ecfdf5');
    px(ctx, ox + 25, 17 + squish * 0.5, 2, 2, '#ecfdf5');
  }
  addSpriteSheetFromCanvas(scene, 'enemy_slime', c, 40, 32);
  if (!scene.anims.exists('slime_move')) {
    scene.anims.create({
      key: 'slime_move',
      frames: [
        { key: 'enemy_slime_raw', frame: 0 },
        { key: 'enemy_slime_raw', frame: 1 },
      ],
      frameRate: 4,
      repeat: -1,
    });
  }
}

function generateBat(scene: Phaser.Scene) {
  const [c, ctx] = makeCanvas(48 * 2, 32);
  for (let f = 0; f < 2; f++) {
    const ox = f * 48;
    const wy = f === 0 ? -4 : 6;
    // Wings
    px(ctx, ox + 2, 12 + wy, 14, 10, '#312e81');
    px(ctx, ox + 4, 14 + wy, 10, 6, '#4338ca');
    px(ctx, ox + 32, 12 + wy, 14, 10, '#312e81');
    px(ctx, ox + 34, 14 + wy, 10, 6, '#4338ca');
    // Body
    px(ctx, ox + 16, 10, 16, 14, '#1e1b4b');
    px(ctx, ox + 18, 12, 12, 10, '#3730a3');
    // Ears
    px(ctx, ox + 17, 6, 4, 5, '#1e1b4b');
    px(ctx, ox + 27, 6, 4, 5, '#1e1b4b');
    // Glowing eyes
    px(ctx, ox + 19, 15, 3, 3, '#f43f5e');
    px(ctx, ox + 26, 15, 3, 3, '#f43f5e');
    // Fangs
    px(ctx, ox + 20, 21, 2, 2, '#f8fafc');
    px(ctx, ox + 26, 21, 2, 2, '#f8fafc');
  }
  addSpriteSheetFromCanvas(scene, 'enemy_bat', c, 48, 32);
  if (!scene.anims.exists('bat_fly')) {
    scene.anims.create({
      key: 'bat_fly',
      frames: [
        { key: 'enemy_bat_raw', frame: 0 },
        { key: 'enemy_bat_raw', frame: 1 },
      ],
      frameRate: 8,
      repeat: -1,
    });
  }
}

function generateIceCreature(scene: Phaser.Scene) {
  const [c, ctx] = makeCanvas(44 * 2, 40);
  for (let f = 0; f < 2; f++) {
    const ox = f * 44;
    const step = f === 0 ? -2 : 2;
    // Spikes
    px(ctx, ox + 10, 2, 6, 10, '#7dd3fc');
    px(ctx, ox + 20, 0, 6, 12, '#bae6fd');
    px(ctx, ox + 28, 4, 6, 8, '#38bdf8');
    // Core body
    px(ctx, ox + 8, 10, 28, 22, '#0c4a6e');
    px(ctx, ox + 10, 12, 24, 18, '#0284c7');
    px(ctx, ox + 12, 14, 14, 10, '#7dd3fc');
    // Eyes
    px(ctx, ox + 14, 18, 5, 4, '#fef08a');
    px(ctx, ox + 26, 18, 5, 4, '#fef08a');
    // Legs
    px(ctx, ox + 12 + step, 32, 6, 6, '#0c4a6e');
    px(ctx, ox + 26 - step, 32, 6, 6, '#0c4a6e');
  }
  addSpriteSheetFromCanvas(scene, 'enemy_ice', c, 44, 40);
  if (!scene.anims.exists('ice_move')) {
    scene.anims.create({
      key: 'ice_move',
      frames: [
        { key: 'enemy_ice_raw', frame: 0 },
        { key: 'enemy_ice_raw', frame: 1 },
      ],
      frameRate: 6,
      repeat: -1,
    });
  }
}

function generateAncientGuardian(scene: Phaser.Scene) {
  const [c, ctx] = makeCanvas(52 * 2, 56);
  for (let f = 0; f < 2; f++) {
    const ox = f * 52;
    const bob = f === 1 ? 2 : 0;
    // Heavy stone silhouette
    px(ctx, ox + 10, 6 + bob, 32, 42, '#1c1917');
    px(ctx, ox + 12, 8 + bob, 28, 38, '#57534e');
    px(ctx, ox + 14, 10 + bob, 16, 16, '#78716c');
    // Golden rune chest
    px(ctx, ox + 20, 22 + bob, 12, 12, '#292524');
    px(ctx, ox + 22, 24 + bob, 8, 8, '#f59e0b');
    px(ctx, ox + 24, 26 + bob, 4, 4, '#fef3c7');
    // Crown horns
    px(ctx, ox + 10, 2 + bob, 6, 8, '#d97706');
    px(ctx, ox + 36, 2 + bob, 6, 8, '#d97706');
    // Visor eyes
    px(ctx, ox + 16, 14 + bob, 6, 3, '#ef4444');
    px(ctx, ox + 30, 14 + bob, 6, 3, '#ef4444');
    // Heavy fists
    px(ctx, ox + 2, 20 + (f === 0 ? 0 : 4), 10, 18, '#44403c');
    px(ctx, ox + 40, 20 + (f === 0 ? 4 : 0), 10, 18, '#44403c');
    // Legs
    px(ctx, ox + 14, 46, 9, 8, '#292524');
    px(ctx, ox + 29, 46, 9, 8, '#292524');
  }
  addSpriteSheetFromCanvas(scene, 'enemy_guardian', c, 52, 56);
  if (!scene.anims.exists('guardian_walk')) {
    scene.anims.create({
      key: 'guardian_walk',
      frames: [
        { key: 'enemy_guardian_raw', frame: 0 },
        { key: 'enemy_guardian_raw', frame: 1 },
      ],
      frameRate: 4,
      repeat: -1,
    });
  }
}

function generateBoss(scene: Phaser.Scene) {
  const [c, ctx] = makeCanvas(128 * 3, 128);
  for (let f = 0; f < 3; f++) {
    const ox = f * 128;
    const bob = f === 1 ? -4 : f === 2 ? 4 : 0;
    const enraged = f === 2;
    const coreMain = enraged ? '#f43f5e' : '#38bdf8';
    const coreBright = enraged ? '#fecdd3' : '#e0f2fe';

    // Outer floating crystal wings
    px(ctx, ox + 4, 24 + bob, 22, 46, '#1e1b4b');
    px(ctx, ox + 8, 28 + bob, 14, 38, enraged ? '#be123c' : '#6d28d9');
    px(ctx, ox + 10, 32 + bob, 6, 26, enraged ? '#fb7185' : '#a78bfa');

    px(ctx, ox + 102, 24 + bob, 22, 46, '#1e1b4b');
    px(ctx, ox + 106, 28 + bob, 14, 38, enraged ? '#be123c' : '#6d28d9');
    px(ctx, ox + 112, 32 + bob, 6, 26, enraged ? '#fb7185' : '#a78bfa');

    // Crown spires
    px(ctx, ox + 36, 4 + bob, 14, 28, '#312e81');
    px(ctx, ox + 56, 0 + bob, 16, 32, enraged ? '#e11d48' : '#7c3aed');
    px(ctx, ox + 78, 4 + bob, 14, 28, '#312e81');
    px(ctx, ox + 60, 4 + bob, 8, 20, coreMain);

    // Massive crystalline torso
    px(ctx, ox + 26, 28 + bob, 76, 76, '#0f172a');
    px(ctx, ox + 30, 32 + bob, 68, 68, '#1e293b');
    px(ctx, ox + 34, 36 + bob, 60, 26, '#334155');
    // Armored gold trim
    px(ctx, ox + 26, 62 + bob, 76, 6, '#d97706');
    px(ctx, ox + 30, 64 + bob, 68, 2, '#fde68a');

    // Glowing exposed Crystal Core
    px(ctx, ox + 46, 54 + bob, 36, 36, '#0f172a');
    px(ctx, ox + 50, 58 + bob, 28, 28, coreMain);
    px(ctx, ox + 56, 64 + bob, 16, 16, coreBright);

    // Fierce eyes
    px(ctx, ox + 38, 42 + bob, 16, 7, '#0f172a');
    px(ctx, ox + 74, 42 + bob, 16, 7, '#0f172a');
    px(ctx, ox + 40, 44 + bob, 12, 3, f === 1 ? '#fde047' : '#f43f5e');
    px(ctx, ox + 76, 44 + bob, 12, 3, f === 1 ? '#fde047' : '#f43f5e');

    // Lower floating base spikes
    px(ctx, ox + 34, 102 + bob, 16, 18, '#312e81');
    px(ctx, ox + 56, 104 + bob, 16, 22, coreMain);
    px(ctx, ox + 78, 102 + bob, 16, 18, '#312e81');
  }
  addSpriteSheetFromCanvas(scene, 'boss_destroyer', c, 128, 128);
  if (!scene.anims.exists('boss_idle')) {
    scene.anims.create({
      key: 'boss_idle',
      frames: [
        { key: 'boss_destroyer_raw', frame: 0 },
        { key: 'boss_destroyer_raw', frame: 1 },
      ],
      frameRate: 3.5,
      repeat: -1,
    });
  }
}

function generateCollectibles(scene: Phaser.Scene) {
  // Energy Crystal (28x36)
  {
    const [c, ctx] = makeCanvas(28, 36);
    px(ctx, 11, 2, 6, 4, '#0369a1');
    px(ctx, 7, 6, 14, 10, '#0ea5e9');
    px(ctx, 4, 12, 20, 12, '#0284c7');
    px(ctx, 7, 22, 14, 8, '#0369a1');
    px(ctx, 11, 30, 6, 4, '#0c4a6e');
    // Highlights
    px(ctx, 10, 6, 6, 10, '#7dd3fc');
    px(ctx, 8, 12, 6, 10, '#bae6fd');
    px(ctx, 11, 10, 3, 6, '#ffffff');
    addCanvasTex(scene, 'col_crystal', c);
  }
  // Golden Coin (24x24)
  {
    const [c, ctx] = makeCanvas(24, 24);
    px(ctx, 6, 2, 12, 20, '#92400e');
    px(ctx, 2, 6, 20, 12, '#92400e');
    px(ctx, 6, 4, 12, 16, '#f59e0b');
    px(ctx, 4, 6, 16, 12, '#f59e0b');
    px(ctx, 8, 6, 8, 12, '#fde047');
    px(ctx, 10, 8, 4, 8, '#fef9c3');
    addCanvasTex(scene, 'col_coin', c);
  }
  // Health Orb (28x28)
  {
    const [c, ctx] = makeCanvas(28, 28);
    px(ctx, 6, 4, 16, 20, '#881337');
    px(ctx, 4, 6, 20, 16, '#881337');
    px(ctx, 8, 6, 12, 16, '#f43f5e');
    px(ctx, 6, 8, 16, 12, '#f43f5e');
    px(ctx, 12, 8, 4, 12, '#fff1f2');
    px(ctx, 8, 12, 12, 4, '#fff1f2');
    addCanvasTex(scene, 'col_health', c);
  }
  // Power-up: Speed (28x28)
  {
    const [c, ctx] = makeCanvas(28, 28);
    px(ctx, 4, 4, 20, 20, '#0f172a');
    px(ctx, 6, 6, 16, 16, '#0284c7');
    // Lightning bolt
    px(ctx, 14, 6, 4, 6, '#fef08a');
    px(ctx, 10, 12, 8, 4, '#fef08a');
    px(ctx, 10, 16, 4, 6, '#fde047');
    addCanvasTex(scene, 'col_speed', c);
  }
  // Power-up: Shield (28x28)
  {
    const [c, ctx] = makeCanvas(28, 28);
    px(ctx, 4, 4, 20, 16, '#0f172a');
    px(ctx, 6, 18, 16, 4, '#0f172a');
    px(ctx, 10, 22, 8, 4, '#0f172a');
    px(ctx, 6, 6, 16, 12, '#fbbf24');
    px(ctx, 8, 18, 12, 3, '#d97706');
    px(ctx, 12, 21, 4, 3, '#d97706');
    px(ctx, 12, 8, 4, 10, '#fef9c3');
    px(ctx, 8, 10, 12, 4, '#fef9c3');
    addCanvasTex(scene, 'col_shield', c);
  }
  // Power-up: Magnet (28x28)
  {
    const [c, ctx] = makeCanvas(28, 28);
    px(ctx, 4, 4, 20, 20, '#0f172a');
    px(ctx, 6, 6, 16, 16, '#581c87');
    px(ctx, 8, 8, 4, 12, '#f43f5e');
    px(ctx, 16, 8, 4, 12, '#38bdf8');
    px(ctx, 8, 16, 12, 4, '#c084fc');
    px(ctx, 8, 8, 4, 3, '#e2e8f0');
    px(ctx, 16, 8, 4, 3, '#e2e8f0');
    addCanvasTex(scene, 'col_magnet', c);
  }
}

function generateWorldTiles(scene: Phaser.Scene) {
  const tileSize = 48;

  // World 1: Mystic Forest
  {
    const [c, ctx] = makeCanvas(tileSize, tileSize);
    px(ctx, 0, 0, tileSize, tileSize, '#3f2e21');
    px(ctx, 0, 0, tileSize, 12, '#15803d');
    px(ctx, 0, 0, tileSize, 6, '#22c55e');
    px(ctx, 4, 0, 12, 3, '#4ade80');
    px(ctx, 28, 0, 14, 3, '#4ade80');
    // Grass drip edges
    px(ctx, 6, 10, 6, 5, '#15803d');
    px(ctx, 22, 10, 8, 6, '#15803d');
    px(ctx, 38, 10, 6, 4, '#15803d');
    // Earth pebbles
    px(ctx, 8, 22, 10, 6, '#573f2d');
    px(ctx, 30, 26, 8, 8, '#573f2d');
    px(ctx, 18, 36, 10, 6, '#2e2117');
    addCanvasTex(scene, 'tile_w1', c);

    const [m, mctx] = makeCanvas(tileSize * 2, 22);
    px(mctx, 0, 0, tileSize * 2, 22, '#271c15');
    px(mctx, 2, 2, tileSize * 2 - 4, 10, '#16a34a');
    px(mctx, 6, 2, tileSize * 2 - 12, 4, '#4ade80');
    px(mctx, 2, 12, tileSize * 2 - 4, 8, '#78350f');
    px(mctx, 16, 12, 4, 8, '#451a03');
    px(mctx, 48, 12, 4, 8, '#451a03');
    px(mctx, 76, 12, 4, 8, '#451a03');
    addCanvasTex(scene, 'plat_w1', m);
  }

  // World 2: Frozen Kingdom
  {
    const [c, ctx] = makeCanvas(tileSize, tileSize);
    px(ctx, 0, 0, tileSize, tileSize, '#1e3a5f');
    px(ctx, 0, 0, tileSize, 12, '#bae6fd');
    px(ctx, 0, 0, tileSize, 6, '#f0f9ff');
    px(ctx, 4, 10, 8, 6, '#7dd3fc');
    px(ctx, 26, 10, 10, 7, '#7dd3fc');
    px(ctx, 8, 22, 12, 8, '#0369a1');
    px(ctx, 28, 30, 10, 8, '#0c4a6e');
    px(ctx, 14, 34, 8, 4, '#38bdf8');
    addCanvasTex(scene, 'tile_w2', c);

    // Slippery ice platform
    const [m, mctx] = makeCanvas(tileSize * 2, 22);
    px(mctx, 0, 0, tileSize * 2, 22, '#0c4a6e');
    px(mctx, 2, 2, tileSize * 2 - 4, 8, '#e0f2fe');
    px(mctx, 4, 10, tileSize * 2 - 8, 8, '#38bdf8');
    px(mctx, 14, 4, 16, 3, '#ffffff');
    px(mctx, 56, 4, 18, 3, '#ffffff');
    addCanvasTex(scene, 'plat_w2', m);
  }

  // World 3: Ancient Ruins
  {
    const [c, ctx] = makeCanvas(tileSize, tileSize);
    px(ctx, 0, 0, tileSize, tileSize, '#292524');
    px(ctx, 2, 2, 20, 20, '#57534e');
    px(ctx, 26, 2, 20, 20, '#44403c');
    px(ctx, 2, 26, 28, 20, '#44403c');
    px(ctx, 34, 26, 12, 20, '#57534e');
    px(ctx, 0, 0, tileSize, 5, '#d97706');
    px(ctx, 6, 0, 10, 3, '#fde68a');
    px(ctx, 28, 0, 10, 3, '#fde68a');
    // Subtle carved rune line
    px(ctx, 10, 12, 4, 4, '#f59e0b');
    px(ctx, 12, 34, 8, 2, '#f59e0b');
    addCanvasTex(scene, 'tile_w3', c);

    const [m, mctx] = makeCanvas(tileSize * 2, 22);
    px(mctx, 0, 0, tileSize * 2, 22, '#1c1917');
    px(mctx, 2, 2, tileSize * 2 - 4, 6, '#f59e0b');
    px(mctx, 4, 8, tileSize * 2 - 8, 12, '#57534e');
    px(mctx, 12, 12, 10, 4, '#292524');
    px(mctx, 44, 12, 8, 4, '#fbbf24');
    px(mctx, 74, 12, 10, 4, '#292524');
    addCanvasTex(scene, 'plat_w3', m);
  }
}

function generatePropsAndParticles(scene: Phaser.Scene) {
  // Spikes (36x24)
  {
    const [c, ctx] = makeCanvas(36, 24);
    for (let i = 0; i < 3; i++) {
      const ox = i * 12;
      px(ctx, ox + 4, 2, 4, 6, '#e2e8f0');
      px(ctx, ox + 2, 8, 8, 8, '#94a3b8');
      px(ctx, ox, 16, 12, 8, '#475569');
      px(ctx, ox + 4, 4, 2, 10, '#f8fafc');
    }
    addCanvasTex(scene, 'hazard_spike', c);
  }

  // Checkpoint Lantern Unlit & Lit (32x56)
  {
    const [u, uctx] = makeCanvas(32, 56);
    px(uctx, 13, 14, 6, 40, '#44403c');
    px(uctx, 8, 48, 16, 8, '#292524');
    px(uctx, 8, 6, 16, 16, '#1e293b');
    px(uctx, 10, 8, 12, 12, '#475569');
    px(uctx, 6, 2, 20, 4, '#334155');
    addCanvasTex(scene, 'checkpoint_off', u);

    const [l, lctx] = makeCanvas(32, 56);
    px(lctx, 13, 14, 6, 40, '#57534e');
    px(lctx, 8, 48, 16, 8, '#292524');
    px(lctx, 8, 6, 16, 16, '#0f172a');
    px(lctx, 10, 8, 12, 12, '#38bdf8');
    px(lctx, 12, 10, 8, 8, '#e0f2fe');
    px(lctx, 6, 2, 20, 4, '#fbbf24');
    addCanvasTex(scene, 'checkpoint_on', l);
  }

  // Exit Portal (84x116)
  {
    const [c, ctx] = makeCanvas(84, 116);
    // Stone arch
    px(ctx, 8, 12, 68, 104, '#1e293b');
    px(ctx, 14, 18, 56, 98, '#0f172a');
    px(ctx, 4, 4, 76, 14, '#475569');
    px(ctx, 6, 108, 72, 8, '#64748b');
    // Glowing runes on frame
    px(ctx, 10, 32, 4, 10, '#38bdf8');
    px(ctx, 10, 62, 4, 10, '#38bdf8');
    px(ctx, 70, 32, 4, 10, '#38bdf8');
    px(ctx, 70, 62, 4, 10, '#38bdf8');
    // Portal swirl inside
    px(ctx, 18, 22, 48, 86, '#0369a1');
    px(ctx, 24, 30, 36, 70, '#0ea5e9');
    px(ctx, 30, 40, 24, 50, '#7dd3fc');
    px(ctx, 36, 52, 12, 26, '#f0f9ff');
    addCanvasTex(scene, 'exit_portal', c);
  }

  // Boss Projectile (20x20)
  {
    const [c, ctx] = makeCanvas(20, 20);
    px(ctx, 4, 4, 12, 12, '#be123c');
    px(ctx, 6, 2, 8, 16, '#f43f5e');
    px(ctx, 2, 6, 16, 8, '#f43f5e');
    px(ctx, 6, 6, 8, 8, '#ffe4e6');
    addCanvasTex(scene, 'boss_orb', c);
  }

  // Shockwave (44x28)
  {
    const [c, ctx] = makeCanvas(44, 28);
    px(ctx, 4, 14, 36, 14, '#9f1239');
    px(ctx, 10, 6, 24, 20, '#f43f5e');
    px(ctx, 16, 2, 12, 22, '#fda4af');
    px(ctx, 18, 8, 8, 14, '#fff1f2');
    addCanvasTex(scene, 'boss_wave', c);
  }

  // Particles
  {
    const [p, pctx] = makeCanvas(8, 8);
    px(pctx, 1, 1, 6, 6, '#ffffff');
    addCanvasTex(scene, 'pt_spark', p);

    const [f, fctx] = makeCanvas(12, 12);
    px(fctx, 4, 0, 4, 12, '#ffffff');
    px(fctx, 0, 4, 12, 4, '#ffffff');
    addCanvasTex(scene, 'pt_star', f);

    const [d, dctx] = makeCanvas(10, 10);
    px(dctx, 2, 2, 6, 6, '#e2e8f0');
    addCanvasTex(scene, 'pt_dust', d);
  }

  // Background silhouette trees / ruins
  {
    const [t, tctx] = makeCanvas(96, 160);
    px(tctx, 38, 70, 20, 90, '#1e2920');
    px(tctx, 14, 34, 68, 52, '#0f2d21');
    px(tctx, 24, 12, 48, 36, '#143c2c');
    px(tctx, 34, 0, 28, 20, '#1d533c');
    addCanvasTex(scene, 'bg_tree', t);

    const [sn, snctx] = makeCanvas(84, 148);
    px(snctx, 36, 94, 12, 54, '#243344');
    px(snctx, 10, 74, 64, 24, '#1e3a5f');
    px(snctx, 18, 46, 48, 30, '#2a4f7c');
    px(snctx, 26, 20, 32, 28, '#3d6ea3');
    px(snctx, 22, 44, 40, 8, '#cbd5e1');
    px(snctx, 30, 18, 24, 8, '#e2e8f0');
    addCanvasTex(scene, 'bg_pine', sn);

    const [cl, clctx] = makeCanvas(56, 180);
    px(clctx, 8, 0, 40, 16, '#44403c');
    px(clctx, 14, 16, 28, 148, '#292524');
    px(clctx, 18, 22, 6, 136, '#44403c');
    px(clctx, 8, 164, 40, 16, '#44403c');
    px(clctx, 24, 68, 8, 20, '#f59e0b');
    addCanvasTex(scene, 'bg_pillar', cl);
  }
}
