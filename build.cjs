const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8'),sf='node_modules/stockfish/src/stockfish-17.1-lite-single-03e3232.',dir='node_modules/chessboard-element/chesspieces/wikipedia/',pieces={}
for(const f of fs.readdirSync(dir))pieces[f.slice(0,2)]='data:image/png;base64,'+fs.readFileSync(dir+f,'base64')
let vals={ENGINE:JSON.stringify(read(sf+'js')),WASM:fs.readFileSync(sf+'wasm','base64'),CHESSJS:read('node_modules/chess.js/dist/cjs/chess.js'),PIECES:JSON.stringify(pieces),LICENSES:['chess.js/LICENSE','chessboard-element/LICENSE.md','stockfish/Copying.txt'].map(f=>read('node_modules/'+f)).join('\n').replaceAll('<','&lt;')}
fs.writeFileSync('Chess Review.html',read('template.html').replace(/ENGINE|WASM|CHESSJS|PIECES|LICENSES/g,k=>vals[k]))

// Give every changed offline bundle its own cache, even when only the HTML changed.
const hash=require('node:crypto').createHash('sha256')
for(const file of ['Chess Review.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png']){
  hash.update(fs.readFileSync(file))
}
const revision=hash.digest('hex').slice(0,20)
fs.writeFileSync('sw.js',read('sw.js').replace(/const revision='[^']+'/, "const revision='"+revision+"'"))

