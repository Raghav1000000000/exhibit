import http from 'http';let n=0;const pays={},refunds=[];globalThis.fail=false;
http.createServer((q,r)=>{let b='';q.on('data',d=>b+=d).on('end',()=>{const j=b?JSON.parse(b):{};const send=(v,s=200)=>{r.writeHead(s,{'content-type':'application/json'});r.end(JSON.stringify(v))};
 if(q.url==='/orders')return send({id:'order_'+(++n),amount:j.amount});
 if(q.url==='/_pay'){pays[j.id]={...j,status:'authorized',currency:'INR'};return send({})}
 if(q.url==='/_refunds')return send(refunds);
 if(q.url==='/_fail'){globalThis.fail=j.on;return send({})}
 let m;if(m=q.url.match(/^\/payments\/(\w+)\/capture/)){pays[m[1]].status='captured';return send(pays[m[1]])}
 if(m=q.url.match(/^\/payments\/(\w+)\/refund/)){if(globalThis.fail)return send({},500);refunds.push([m[1],j.amount]);return send({id:'r'})}
 if(m=q.url.match(/^\/payments\/(\w+)$/))return pays[m[1]]?send(pays[m[1]]):send({},404);send({},404)})}).listen(3999);
