import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');

async function generateFavicons() {
  const logoPath = path.join(publicDir, 'chrome tab logo.png');

  // Generate favicon-32x32.png
  await sharp(logoPath)
    .resize(32, 32)
    .png()
    .toFile(path.join(publicDir, 'favicon-32x32.png'));
  console.log('Created favicon-32x32.png');

  // Generate favicon-16x16.png
  await sharp(logoPath)
    .resize(16, 16)
    .png()
    .toFile(path.join(publicDir, 'favicon-16x16.png'));
  console.log('Created favicon-16x16.png');

  // Generate apple-touch-icon.png (180x180)
  await sharp(logoPath)
    .resize(180, 180)
    .png()
    .toFile(path.join(publicDir, 'apple-touch-icon.png'));
  console.log('Created apple-touch-icon.png');

  // Generate favicon.ico (multi-size ICO) - use 32x32 PNG as base
  // For simplicity, we'll just copy the 32x32 as favicon.ico
  // (browsers accept PNG disguised as .ico)
  await sharp(logoPath)
    .resize(32, 32)
    .png()
    .toFile(path.join(publicDir, 'favicon.ico'));
  console.log('Created favicon.ico');
}

// og-image.jpg is a 1200x630 capture of the home page hero, not generated here.
async function main() {
  try {
    console.log('Generating SEO assets...\n');
    await generateFavicons();
    console.log('\nAll SEO assets generated successfully!');
  } catch (error) {
    console.error('Error generating assets:', error);
    process.exit(1);
  }
}

main();
