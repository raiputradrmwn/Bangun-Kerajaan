// Membedah index.html versi satu file untuk dipecah menjadi modul. Dipakai oleh pecah.mjs.
import fs from 'node:fs';import {parseAst} from 'rolldown/parseAst';
export const baca=file=>{const h=fs.readFileSync(file,'utf8'),a=h.lastIndexOf('<script>')+8,b=h.lastIndexOf('</script>');return{h,a,b,js:h.slice(a,b)}};
const isN=v=>v&&typeof v==='object'&&typeof v.type==='string';
export const anak=n=>{const l=[];for(const k in n){if(k==='type'||k==='start'||k==='end')continue;const v=n[k];if(Array.isArray(v)){for(const c of v)if(isN(c))l.push([k,c])}else if(isN(v))l.push([k,v])}return l};
/* nama yang dideklarasikan sebuah pola */
export const pola=(p,o=[])=>{if(!p)return o;if(p.type==='Identifier')o.push(p);else if(p.type==='ObjectPattern')for(const q of p.properties)pola(q.type==='RestElement'?q.argument:q.value,o);else if(p.type==='ArrayPattern')for(const q of p.elements)pola(q,o);else if(p.type==='AssignmentPattern')pola(p.left,o);else if(p.type==='RestElement')pola(p.argument,o);return o};
const fung=n=>/^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);
/* semua pemakaian nama bebas di dalam simpul n: cb(id, {tulis, induk}) hanya untuk nama yang tidak dideklarasikan di dalam n */
export const bebas=(root,cb)=>{const kumpulBlok=(body,s)=>{for(const x of body)if(x.type==='VariableDeclaration'&&x.kind!=='var')for(const d of x.declarations)for(const i of pola(d.id))s.add(i.name);else if((x.type==='FunctionDeclaration'||x.type==='ClassDeclaration')&&x.id)s.add(x.id.name)};
 const kumpulVar=(n,s)=>{if(n.type==='VariableDeclaration'&&n.kind==='var')for(const d of n.declarations)for(const i of pola(d.id))s.add(i.name);for(const[,c]of anak(n))if(!fung(c))kumpulVar(c,s)};
 const ada=(sc,x)=>sc.some(s=>s.has(x));
 const pakai=(id,sc,o)=>{if(!ada(sc,id.name))cb(id,o)};
 /* pola di sisi kiri: nama di dalamnya ditulis kalau tulis, dan nilai bawaannya dibaca */
 const kiri=(p,sc,tulis,induk)=>{if(!p)return;if(p.type==='Identifier'){if(tulis)pakai(p,sc,{tulis:true,induk});return}if(p.type==='ObjectPattern'){for(const q of p.properties){if(q.type==='RestElement'){kiri(q.argument,sc,tulis,induk);continue}if(q.computed)go(q.key,sc,q);kiri(q.value,sc,tulis,induk)}return}if(p.type==='ArrayPattern'){for(const q of p.elements)kiri(q,sc,tulis,induk);return}if(p.type==='AssignmentPattern'){kiri(p.left,sc,tulis,induk);go(p.right,sc,p);return}if(p.type==='RestElement'){kiri(p.argument,sc,tulis,induk);return}go(p,sc,induk)};
 const go=(n,sc,induk,key)=>{if(!n)return;
  if(n.type==='Identifier'){pakai(n,sc,{tulis:false,induk,key});return}
  if(fung(n)){const s=new Set;if(n.type==='FunctionExpression'&&n.id)s.add(n.id.name);const ps=n.params.items??n.params;for(const p of ps)for(const i of pola(p))s.add(i.name);if(n.body.type==='BlockStatement'||n.body.type==='FunctionBody'){kumpulVar(n.body,s);kumpulBlok(n.body.body??n.body.statements,s)}s.add('arguments');const q=[...sc,s];for(const p of ps)kiri(p,q,false,n);if(n.body.type==='BlockStatement'||n.body.type==='FunctionBody')for(const x of n.body.body??n.body.statements)go(x,q,n.body);else go(n.body,q,n,'body');return}
  if(n.type==='BlockStatement'||n.type==='StaticBlock'){const s=new Set;kumpulBlok(n.body,s);for(const x of n.body)go(x,[...sc,s],n);return}
  if(n.type==='SwitchStatement'){go(n.discriminant,sc,n);const s=new Set;for(const c of n.cases)kumpulBlok(c.consequent,s);for(const c of n.cases){go(c.test,[...sc,s],c);for(const x of c.consequent)go(x,[...sc,s],c)}return}
  if(n.type==='ForStatement'){const s=new Set;if(n.init)kumpulBlok([n.init],s);const q=[...sc,s];go(n.init,q,n);go(n.test,q,n);go(n.update,q,n);go(n.body,q,n);return}
  if(n.type==='ForInStatement'||n.type==='ForOfStatement'){const s=new Set,dl=n.left.type==='VariableDeclaration';if(dl)kumpulBlok([n.left],s);const q=[...sc,s];if(dl)for(const d of n.left.declarations)kiri(d.id,q,false,n);else kiri(n.left,q,true,n);go(n.right,q,n);go(n.body,q,n);return}
  if(n.type==='CatchClause'){const s=new Set;for(const i of pola(n.param))s.add(i.name);kiri(n.param,[...sc,s],false,n);go(n.body,[...sc,s],n);return}
  if(n.type==='VariableDeclaration'){for(const d of n.declarations){kiri(d.id,sc,false,d);go(d.init,sc,d,'init')}return}
  if(n.type==='AssignmentExpression'){if(n.left.type==='Identifier')pakai(n.left,sc,{tulis:true,baca:n.operator!=='=',induk:n});else kiri(n.left,sc,true,n);go(n.right,sc,n,'right');return}
  if(n.type==='UpdateExpression'){if(n.argument.type==='Identifier')pakai(n.argument,sc,{tulis:true,baca:true,induk:n});else go(n.argument,sc,n);return}
  if(n.type==='MemberExpression'){go(n.object,sc,n,'object');if(n.computed)go(n.property,sc,n,'property');return}
  if(n.type==='Property'){if(n.computed)go(n.key,sc,n);go(n.value,sc,n,'value');return}
  if(n.type==='MethodDefinition'||n.type==='PropertyDefinition'){if(n.computed)go(n.key,sc,n);go(n.value,sc,n);return}
  if(n.type==='LabeledStatement'){go(n.body,sc,n);return}if(n.type==='BreakStatement'||n.type==='ContinueStatement')return;
  for(const[k,c]of anak(n))go(c,sc,n,k)};
 go(root,[],null)};
/* daftar pernyataan tingkat atas, blok if(!T){...}else{...} dibuka */
export const urai=js=>{const ast=parseAst(js,{lang:'js'}),out=[];const b=ast.body.find(s=>s.type==='BlockStatement');for(const s of b.body){if(s.type==='IfStatement'&&/^if\(!T\)/.test(js.slice(s.start,s.start+8)))out.push(...s.alternate.body);else out.push(s)}return{list:out,ifT:b.body.find(s=>s.type==='IfStatement')}};
