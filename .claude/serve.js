// Tiny static server for previewing the site locally
const http=require("http"),fs=require("fs"),path=require("path");
const root=path.resolve(__dirname,".."),types={".html":"text/html",".css":"text/css",".js":"text/javascript",".svg":"image/svg+xml"};
http.createServer((q,r)=>{let p=path.join(root,decodeURIComponent(q.url.split("?")[0]));if(p.endsWith(path.sep))p+="index.html";
if(!p.startsWith(root)){r.writeHead(403);return r.end()}
fs.readFile(p,(e,b)=>{r.writeHead(e?404:200,{"Content-Type":(types[path.extname(p)]||"text/plain")+"; charset=utf-8","Cache-Control":"no-store"});r.end(e?"Not found":b)})}).listen(4173,"127.0.0.1");
