const c=require('@napi-rs/canvas').createCanvas(1600,1040),g=c.getContext('2d');
g.scale(2,2);g.fillStyle='#132832';g.fillRect(0,0,800,520);
const quad=(color,...p)=>{g.fillStyle='#'+color;g.beginPath();for(const [x,v,z] of p)g.lineTo(x*116,(2.43-z)*116);g.closePath();g.fill()};
eval(require('fs').readFileSync('src/symbols.js','utf8')+`
rubrics.forEach((r,i)=>{g.save();g.translate(200+(i%2)*400,33+65*Math.floor(i/2));writeRubric(r[5],i===15?1.87:i===14?3.05:2.38,rubricColors[i%4]);g.restore()})`)
require('fs').writeFileSync('screenshots/iscrizioni.png',c.toBuffer('image/png'))
