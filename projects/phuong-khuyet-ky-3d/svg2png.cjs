const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const W=+(process.argv[4]||576),H=+(process.argv[5]||864);const b=await chromium.launch();const p=await b.newPage({viewport:{width:W,height:H}});
await p.setContent(`<body style="margin:0">${fs.readFileSync(process.argv[2],'utf8')}</body>`);
await p.screenshot({path:process.argv[3],clip:{x:0,y:0,width:W,height:H}});await b.close();})();
