// render draw(t) pages at 1920x1080. usage: node render16.js page.html outdir t0 t1 [stills:a,b,c] [query]
const { chromium } = require('/home/user/world-shorts/node_modules/playwright');
const path=require('path'), fs=require('fs');
(async()=>{const [page_,out,a,b,st,q]=process.argv.slice(2); fs.mkdirSync(out,{recursive:true});
 const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1920,height:1080}});
 await pg.goto('file://'+path.resolve(page_)+(q?('?'+q):'')); await pg.evaluate(()=>document.fonts.ready);
 await pg.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.complete?1:new Promise(r=>{i.onload=r;i.onerror=r})))});
 await pg.evaluate(()=>draw(1)); await pg.waitForTimeout(400);
 const shoot=async(t,f)=>{await pg.evaluate(t=>draw(t),t); await pg.screenshot({path:f,type:'jpeg',quality:93});};
 if(st){for(const t of st.split(',').map(Number)) await shoot(t,path.join(out,`t${t}.jpg`));}
 else for(let n=Math.round(a*30);n<Math.round(b*30);n++) await shoot(n/30,path.join(out,`f${String(n).padStart(5,'0')}.jpg`));
 await br.close();})();
