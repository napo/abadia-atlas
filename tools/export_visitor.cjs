// Writes the two visitor figures as GLB files that Blender opens (Y-up glTF, vertex colours, smooth normals).
// Usage: node tools/export_visitor.cjs   ->   models/Guglielmo.glb, models/Adso.glb (realistic proportions)
const fs=require('fs');
eval(fs.readFileSync('src/visitor.js','utf8')+`
for(const [kind,file] of [['william','Guglielmo'],['adso','Adso']]){
 const glb=visitorGLB(kind,0);fs.writeFileSync('models/'+file+'.glb',glb);console.log('models/'+file+'.glb',glb.length,'bytes')
}`);
