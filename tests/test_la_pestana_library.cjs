'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),lib='la-pestana/biblioteca/',version=lib+'registre/lp-ex-001/v1/';
const b=file=>fs.readFileSync(path.join(root,file)),read=file=>b(file).toString('utf8');
const {approvedPayment,paymentConfig}=require('../'+lib+'payment.js');
const catalog=JSON.parse(read(lib+'catalog.json')),record=JSON.parse(read(version+'metadata.json'));
assert.equal(catalog.orcid,null);
assert.equal(catalog.publicationStatus,'dev-preview-noindex');
assert.equal(catalog.records[0].id,'LP-EX-001');
assert.equal(catalog.records[0].version,'1.0.0');
assert.equal(catalog.records[0].reviewStatus,'not-peer-reviewed');
assert.equal(record['@type'],'CreativeWork');
assert.equal(record.identifier,'LP-EX-001');
assert.equal(record.isAccessibleForFree,true);
assert.equal(catalog.records[0].canonical,record['@id']);
assert.equal(record.encoding.length,6);assert.equal(catalog.records[0].files.length,6);
assert.deepEqual(new Set(catalog.records[0].files.map(x=>x.name)),new Set(['text.md','text.txt','text.csv','text.tex','text.pdf','text.epub']));
for(const file of catalog.records[0].files){const bytes=b(version+file.name);assert.equal(bytes.length,file.bytes);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),file.sha256);assert.match(read(version+'SHA256SUMS.txt'),new RegExp(file.sha256+'  '+file.name.replace('.','\\.')));assert.ok(record.encoding.some(x=>x.sha256===file.sha256&&x.contentUrl.endsWith('/'+file.name)));}
assert.match(read(lib+'.gitattributes'),/^\*\.pdf binary$/m);assert.match(read(lib+'.gitattributes'),/^\*\.epub binary$/m);
assert.equal(b(version+'text.pdf').subarray(0,5).toString(),'%PDF-');
assert.equal(b(version+'text.epub').subarray(0,4).toString('hex'),'504b0304');
assert.match(read(version+'text.tex'),/\\begin\{document\}/);
assert.equal(read(version+'text.csv').split('\n').filter(Boolean).length,5);
for(const file of ['index.html','cursos/index.html','publicar/index.html','registre/lp-ex-001/v1/index.html']){
 const html=read(lib+file);assert.match(html,/<html lang="ca">/);assert.match(html,/sitemap: false/);assert.match(html,/<meta name="robots" content="noindex">/);assert.match(html,/<link rel="canonical" href="https:\/\/hypenosys\.com\/la-pestana\/biblioteca\//);assert.match(html,/<main id="contenido" tabindex="-1">/);assert.doesNotMatch(html,/<(?:iframe|form)\b|<script[^>]+src="https?:/);const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);for(const [,anchor] of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(anchor),file+': '+anchor);
}
assert.match(read('la-pestana/axlfc/index.html'),/https:\/\/github\.com\/Axlfc\/connect-core/);assert.match(read('la-pestana/axlfc/index.html'),/https:\/\/axlfc\.github\.io\//);assert.match(read('la-pestana/axlfc/index.html'),/https:\/\/dev\.to\/axlfc/);assert.match(read('la-pestana/axlfc/index.html'),/href="\.\.\/biblioteca\/"/);assert.match(read('la-pestana/index.html'),/href="\.\/biblioteca\/"/);
assert.match(read(lib+'registre/lp-ex-001/v1/index.html'),/application\/ld\+json/);
assert.match(read(lib+'index.html'),/id="payment-link" class="primary" hidden/);
assert.equal(approvedPayment(paymentConfig,'hypenosys.com'),null);
const sample={enabled:true,releaseApproved:true,productId:'LP-BOOK-001',label:'Exemple test',currency:'EUR',amountMinor:1000,url:'https://buy.stripe.com/abc123'};
assert.ok(approvedPayment(sample,'hypenosys.com'));assert.equal(approvedPayment(sample,'dev.hypenosys.com'),null);
for(const url of ['http://buy.stripe.com/abc123','https://buy.stripe.com.evil.example/q','https://evil.example/?x=buy.stripe.com','https://buy.stripe.com:444/abc','https://buy.stripe.com/test_abc','https://buy.stripe.com/abc?x=y','https://user@buy.stripe.com/abc','https://buy.stripe.com/abc#x'])assert.equal(approvedPayment({...sample,url},'hypenosys.com'),null,url);
for(const partial of [{releaseApproved:false},{enabled:false},{amountMinor:0},{amountMinor:1.5},{currency:'USD'},{label:''},{productId:null}])assert.equal(approvedPayment({...sample,...partial},'hypenosys.com'),null);
assert.doesNotMatch(read(lib+'payment.js'),/\b(?:fetch|XMLHttpRequest|document\.cookie|localStorage|sk_live_|sk_test_)\b/);
console.log('PASS library: 6 exact format hashes, index metadata, public entry points, DEV noindex, Stripe fail-closed');

// Preserve the historical example and verify all six accepted book records.
assert.equal(catalog.records.length,16);
const books=catalog.records.filter(x=>x.type==='book');
const previous=books.filter(x=>x.version==='1.0.0'&&Number(x.id.slice(-3))<=6);
const latest=books.filter(x=>x.version==='1.1.0'||Number(x.id.slice(-3))>=7);
assert.equal(books.length,15);assert.equal(latest.length,9);assert.equal(new Set(books.map(x=>x.id+':'+x.version)).size,15);
assert.deepEqual(previous.map(x=>x.id),['LP-AX-001','LP-AX-002','LP-AX-003','LP-AX-004','LP-AX-005','LP-AX-006']);
assert.deepEqual(previous.map(x=>x.pagesA5),[45,44,66,51,57,62]);
for(const book of books){
 const bookdir=new URL(book.canonical).pathname.slice(1);
 const metadata=JSON.parse(read(bookdir+'metadata.json')),html=read(bookdir+'index.html');
 assert.equal(metadata['@type'],'Book');assert.equal(metadata.identifier,book.id);assert.equal(metadata.author.name,'Axlfc');assert.equal(metadata['@id'],book.canonical);assert.equal(metadata.isAccessibleForFree,true);assert.equal(book.license,'all-rights-reserved');assert.equal(metadata.license,book.licenseUrl);assert.equal(metadata.numberOfPages,book.pagesA5);assert.match(metadata.copyrightNotice,/Tots els drets reservats/);assert.match(metadata.creativeWorkStatus,/no revisada per parells/);
 assert.equal(book.files.length,6);assert.deepEqual(new Set(book.files.map(x=>x.name)),new Set(['text.md','text.txt','text.csv','text.tex','text.pdf','text.epub']));assert.equal(metadata.encoding.length,6);
 for(const file of book.files){const bytes=b(bookdir+file.name);assert.equal(bytes.length,file.bytes);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),file.sha256);assert.ok(read(bookdir+'SHA256SUMS.txt').includes(file.sha256+'  '+file.name));assert.ok(metadata.encoding.some(x=>x.sha256===file.sha256&&x.contentUrl===book.canonical+file.name));assert.ok(html.includes('href="./'+file.name+'" download'));}
 assert.equal(b(bookdir+'text.pdf').subarray(0,5).toString(),'%PDF-'); assert.equal(b(bookdir+'text.epub').subarray(0,4).toString('hex'),'504b0304'); assert.equal(b(bookdir+'cover.png').subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.ok(read(bookdir+'SHA256SUMS.txt').includes(crypto.createHash('sha256').update(b(bookdir+'cover.png')).digest('hex')+'  cover.png'));
 assert.match(read(bookdir+'text.tex'),/\\begin\{document\}/);assert.match(read(bookdir+'text.csv'),/record_id,version,section_number,section_title,markdown/);assert.match(read(bookdir+'text.csv'),/Tots els drets reservats/);assert.match(read(bookdir+'text.md'),/Tots els drets reservats/);assert.match(read(bookdir+'text.txt'),/Tots els drets reservats/);assert.doesNotMatch(read(bookdir+'text.md'),/Manuscrit candidat|pendent de decisió editorial/);
 assert.ok(read(bookdir+'citation.bib').includes(book.canonical));assert.match(html,/sitemap: false/);assert.match(html,/<meta name="robots" content="noindex">/);assert.match(html,/<main id="contenido" tabindex="-1">/);assert.match(html,/<html lang="ca">/);assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1);assert.doesNotMatch(html,/<(?:iframe|form)\b|<script[^>]+src="https?:/);assert.deepEqual(JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1]),metadata);
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);for(const [,anchor] of html.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(anchor),book.id+': '+anchor);
 if(latest.includes(book)){const rel=bookdir.slice(lib.length);assert.ok(read(lib+'index.html').includes('./'+rel));assert.ok(read('la-pestana/axlfc/index.html').includes('../biblioteca/'+rel));if(book.previousVersion)assert.ok(html.includes(new URL(book.previousVersion).pathname));}
}
assert.match(read(lib+'registre/lp-ax-002/v1/text.md'),/obra d’equip presentada per Axlfc/);
console.log('PASS books: 15 immutable release records (nine latest), 90 exact hashes, covers, rights, team credits, citations, accessible links and DEV noindex');

assert.match(read(lib+'registre/lp-ax-003/v1/text.md'),/OBSERVACIÓ HISTÒRICA DECLARADA/);
assert.match(read(lib+'registre/lp-ax-003/v1/text.md'),/Mia va escriure l'assaig/);
assert.doesNotMatch(read(lib+'registre/lp-ax-003/v1/text.md'),/0270a771|rabbit-agent|\/home\/|\/root\/|haopengwang123/i);

for(const suffix of ['004','005','006']){assert.doesNotMatch(read(lib+'registre/lp-ax-'+suffix+'/v1/text.md'),/0270a771|rabbit-agent|\/home\/(?:axel|agent)\/|\/root\/|git\.hypenosys\.com|haopengwang123/i);}
