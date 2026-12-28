const fs = require('node:fs');
const path = require('node:path');
const read = (name, encoding='utf8') => fs.readFileSync(path.join(__dirname, 'dist', name), encoding);
function build() {
  const embed = name => 'data:image/' + (name.endsWith('.svg') ? 'svg+xml' : name.split('.').pop()) + ';base64,' + read(name, 'base64');
  return read('index.html')
    .replace(/<link rel="stylesheet" href="([\w.-]+)">/g, (_, name) => '<style>' + read(name).replace(/url\(([\w.-]+\.(?:webp|png|svg))\)/g, (_,img) => 'url(' + embed(img) + ')') + '</style>')
    .replace(/<script src="([\w.-]+)"><\/script>/g, (_, name) => '<script>\n' + read(name).replace(/<\/script/gi,'<\\/script') + '\n</script>')
    .replace(/src="([\w.-]+\.(?:webp|png|svg))"/g, (_,img) => 'src="' + embed(img) + '"');
}
if (require.main === module) fs.writeFileSync(path.join(__dirname, 'index.html'), build());
module.exports = build;
