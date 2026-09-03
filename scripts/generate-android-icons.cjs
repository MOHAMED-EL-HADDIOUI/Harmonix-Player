/**
 * generate-android-icons.cjs
 * Resizes resources/icon.png into all required Android mipmap icon sizes
 * using jimp (pure JS, no native dependencies).
 */
const Jimp = require('jimp');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'resources', 'icon.png');
const ANDROID_RES = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');

const SIZES = [
  { dir: 'mipmap-mdpi',    size: 48  },
  { dir: 'mipmap-hdpi',    size: 72  },
  { dir: 'mipmap-xhdpi',   size: 96  },
  { dir: 'mipmap-xxhdpi',  size: 144 },
  { dir: 'mipmap-xxxhdpi', size: 192 },
];

async function main() {
  if (!fs.existsSync(SRC)) {
    console.error('Source icon not found:', SRC);
    process.exit(1);
  }

  const img = await Jimp.read(SRC);
  console.log(`Source icon loaded: ${img.getWidth()}x${img.getHeight()}`);

  for (const { dir, size } of SIZES) {
    const outDir = path.join(ANDROID_RES, dir);
    fs.mkdirSync(outDir, { recursive: true });

    // ic_launcher.png
    await img.clone()
      .resize(size, size)
      .writeAsync(path.join(outDir, 'ic_launcher.png'));

    // ic_launcher_round.png (same image, Android clips it to circle)
    await img.clone()
      .resize(size, size)
      .writeAsync(path.join(outDir, 'ic_launcher_round.png'));

    // ic_launcher_foreground.png (108dp target for adaptive icons)
    const fgSize = Math.round(size * 1.5);
    await img.clone()
      .resize(fgSize, fgSize)
      .writeAsync(path.join(outDir, 'ic_launcher_foreground.png'));

    console.log(`✓ ${dir} → ${size}px`);
  }

  console.log('\nAll Android icons generated successfully!');
}

main().catch(err => { console.error(err); process.exit(1); });
