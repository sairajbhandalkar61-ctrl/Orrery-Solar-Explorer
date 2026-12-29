const {ESLint}=require('eslint')
const globals=require('globals')
;(async()=>{
 const lint=new ESLint({overrideConfigFile:true,overrideConfig:[{
  files:['**/*.js','**/*.mjs','**/*.cjs'],
  languageOptions:{globals:{...globals.node,...globals.browser}},
  rules:{'no-undef':'error','no-unreachable':'error','no-dupe-keys':'error','no-const-assign':'error','no-redeclare':'error'}
 }]})
 const result=await lint.lintFiles(['js/features/*.js','js/core.js','js/{render,surface,app,studio,guide,descent,horizon,disk,disk-gl,disk-canvas,lab,skyLab,science,replay,craft}.js','api/*.js','tests/*.*js'])
 const formatter=await lint.loadFormatter('stylish')
 console.log(formatter.format(result)||'PASS · '+result.length+' files')
 if(result.some(f=>f.errorCount))process.exitCode=1
})().catch(e=>{console.error(e);process.exit(1)})
