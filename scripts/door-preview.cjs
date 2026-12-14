const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs');
(async()=>{
 const c=createCanvas(1400,560),p=c.getContext('2d');
 p.fillStyle='#122933';p.fillRect(0,0,c.width,c.height);
 for(const [i,n,label] of [[0,'shut','P2   /   Chiusa'],[1,'open','P2   /   Aperta']]){
  p.drawImage(await loadImage('work/'+n+'.png'),700*i,55);
  p.font='bold 24px sans-serif';p.fillStyle=i?'#70d5ff':'#ff9679';p.fillText(label,700*i+35,47)
 }
 fs.writeFileSync('work/Doors.png',c.toBuffer('image/png'))
})()
