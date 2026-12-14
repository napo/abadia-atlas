const fs=require('fs'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const html=fs.readFileSync('docs/index.html','utf8'),m=JSON.parse(html.split('const mazeData=')[1].split(';')[0]);
const route=m.paths[114].path,last=route.at(-1);
const layer=fs.readFileSync('src/maze.svg','utf8').replace('style="display:none"','').replace('id="mazeGate"','display="none"').replace('id="mazeCross"','d="'+m.marks+'"').replace('id="mazeDot"','cx="'+last[0]+'" cy="'+last[1]+'"').replace('id="mazeLine"','points="'+route.join(' ')+'"');
const svg=fs.readFileSync('docs/Library.svg','utf8').replace('id="libEco"','display="none"').replace('<g id="libGrid"',layer+'<g id="libGrid"').replace('<svg ','<svg width="1000" height="1000" ');
const c=createCanvas(1000,1000);loadImage(Buffer.from(svg)).then(i=>{c.getContext('2d').drawImage(i,0,0);fs.writeFileSync('work/Maze.png',c.toBuffer('image/png'))})
