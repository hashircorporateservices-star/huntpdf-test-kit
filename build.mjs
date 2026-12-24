// Only for the update test: puts the test's throwaway key into a ready-made copy of the main program file.
import fs from 'node:fs';
const s = fs.readFileSync('test/main-update.js', 'utf8'); if (!s.includes('@@KEY@@')) throw new Error('no place for the key');
fs.writeFileSync('build/main.js', s.replaceAll('@@KEY@@', () => process.env.HUNTPDF_BUILD_KEY)); console.log('built');
