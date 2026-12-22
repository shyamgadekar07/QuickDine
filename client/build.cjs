// Bundle the four production CommonJS entries without native platform tools.
const fs=require('node:fs'),ts=require('typescript')
const files={react:'react/cjs/react.production.js',scheduler:'scheduler/cjs/scheduler.production.js','react-dom':'react-dom/cjs/react-dom.production.js','react-dom/client':'react-dom/cjs/react-dom-client.production.js'}
let output='(()=>{const modules={},cache={};function require(id){if(!cache[id]){const m=cache[id]={exports:{}};modules[id](m,m.exports,require)}return cache[id].exports}\n'
for(const [id,path] of Object.entries(files)){
    output+='modules['+JSON.stringify(id)+']=function(module,exports,require){\n'+fs.readFileSync('node_modules/'+path,'utf8')+'\n};\n'
}
const src=fs.readFileSync('src/App.tsx','utf8')
output+='modules.app=function(module,exports,require){\n'+ts.transpileModule(src,{compilerOptions:{jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText+'\n};require("app")})();'
fs.writeFileSync('public/app.js',output)
