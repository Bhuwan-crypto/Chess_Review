const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8'),sf='node_modules/stockfish/src/stockfish-17.1-lite-single-03e3232.',dir='node_modules/chessboard-element/chesspieces/wikipedia/',pieces={}
for(const f of fs.readdirSync(dir))pieces[f.slice(0,2)]='data:image/png;base64,'+fs.readFileSync(dir+f,'base64')
let vals={ENGINE:JSON.stringify(read(sf+'js')),WASM:fs.readFileSync(sf+'wasm','base64'),CHESSJS:read('node_modules/chess.js/dist/cjs/chess.js'),PIECES:JSON.stringify(pieces),LICENSES:['chess.js/LICENSE','chessboard-element/LICENSE.md','stockfish/Copying.txt'].map(f=>read('node_modules/'+f)).join('\n').replaceAll('<','&lt;')}
fs.writeFileSync('Chess Review.html',read('template.html').replace(/ENGINE|WASM|CHESSJS|PIECES|LICENSES/g,k=>vals[k]))

