import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {bip39,phone,iban,asciiArt,executeBatch5,ibanRemainder} from '../packages/core/src/batch5.js';
import {checkPdfSignatures} from '../packages/core/src/pdf-signature.js';
import {batch5Tools} from '../packages/core/src/batch5-catalog.js';
import {tools} from '../packages/core/src/index.ts';
const fixture=name=>readFile(new URL(`./fixtures/batch5/${name}`,import.meta.url));
test('68 BIP39: all 24 public English vectors, entropy, checksum and PBKDF2 seed',async()=>{
 const vectors=JSON.parse(await fixture('bip39-vectors.json')).english;
 for(const [entropy,mnemonic,seed]of vectors){const options={mode:'entropy',language:'english',passphrase:'TREZOR'},actual=await bip39(entropy,options);assert.equal(actual.助记词,mnemonic);assert.equal(actual.种子Hex,seed);assert.equal((await bip39(mnemonic,{...options,mode:'decode'})).熵Hex,entropy);}
 await assert.rejects(bip39('abandon '.repeat(12),{mode:'decode',language:'english'}),/校验和/);await assert.rejects(bip39('00',{mode:'entropy',language:'english'}),/熵须/);
});
test('68 Chinese wordlists, NFKD passphrase and random strengths',async()=>{
 for(const language of ['simplified','traditional'])for(const strength of [128,160,192,224,256]){const o={mode:'generate',language,strength,passphrase:'é'},r=await bip39('',o);assert.equal(r.熵位数,strength);assert.equal((await bip39(r.助记词,{...o,mode:'decode',passphrase:'e\u0301'})).种子Hex,r.种子Hex);}
});
test('69 synthetic PDF: unsigned, CMS valid, changed signed bytes, appended unsigned data and certificate separation',async()=>{
 const unsigned=await checkPdfSignatures(new Uint8Array(await fixture('unsigned.pdf')));assert.equal(unsigned.状态,'未签名');
 const signed=(await checkPdfSignatures(new Uint8Array(await fixture('signed.pdf')))).签名[0];assert.equal(signed.签名完整性,'通过');assert.equal(signed.覆盖当前文件,true);assert.equal(signed.证书展示.certificates[0].subject[0].value,'MDTools TEST ONLY');assert.match(signed.证书信任,/未评估/);
 const tampered=(await checkPdfSignatures(new Uint8Array(await fixture('tampered.pdf')))).签名[0];assert.match(tampered.签名完整性,/失败/);
 const appended=(await checkPdfSignatures(new Uint8Array(await fixture('appended.pdf')))).签名[0];assert.equal(appended.签名完整性,'通过');assert.equal(appended.覆盖当前文件,false);assert.equal(appended.签名后追加字节,30);
 await assert.rejects(checkPdfSignatures(new TextEncoder().encode('not a pdf')));
});
test('69 malformed ByteRange never verifies',async()=>{
 const bytes=await fixture('signed.pdf');const bad=Buffer.from(bytes.toString('latin1').replace('/ByteRange [ 0 ','/ByteRange [ 1 '),'latin1');const result=await checkPdfSignatures(new Uint8Array(bad));assert.equal(result.签名[0].签名完整性,'无法验证');assert.match(result.签名[0].原因,/ByteRange/);
});
test('72 Unicode 17 / CLDR Chinese lookup preserves ZWJ, flags and skin tones',async()=>{
 const all=JSON.parse(await executeBatch5('emoji',''));assert.equal(all.length,3944);assert.ok(JSON.parse(await executeBatch5('emoji','笑')).some(r=>r.emoji==='😀'));for(const value of ['👨‍👩‍👧‍👦','👍🏽','🇨🇳'])assert.ok(all.some(r=>r.emoji===value));assert.deepEqual(JSON.parse(await executeBatch5('emoji','no-match-xyz')),[]);
});
test('73 FIGlet independent fonts, exact whitespace and unsupported characters',async()=>{
 const a=await asciiArt('ABC','Standard'),b=await asciiArt('ABC','Small'),c=await asciiArt('ABC','Slant');assert.notEqual(a,b);assert.notEqual(b,c);assert.match(a,/\n/);assert.ok(a.split('\n').some(s=>s.startsWith(' ')));await assert.rejects(asciiArt('中文','Standard'),/ASCII/);await assert.rejects(asciiArt('ABC','unknown'),/字体/);
});
test('74 full phone metadata: CN, US, GB, DE, IN, nongeographic and extension',async()=>{
 for(const [input,country,e164]of [['13800138000','CN','+8613800138000'],['(213) 373-4253','US','+12133734253'],['020 7946 0018','GB','+442079460018'],['030 901820','DE','+4930901820'],['+91 98765 43210','CN','+919876543210'],['+800 12345678','US','+80012345678']]){const r=await phone(input,country);assert.equal(r['E.164'],e164);assert.ok(r.国际格式);assert.ok(r.本地格式);assert.equal(r.有效,true);}
 assert.equal((await phone('+1 213 373 4253 ext. 123','US')).分机,'123');for(const s of ['123','+86 10000000000','call +1 213 373 4253'])await assert.rejects(phone(s,'CN'));await assert.rejects(phone('123','ZZ'),/地区/);
});
test('75 country length, MOD97, BBAN layout and extracted account fields',async()=>{
 for(const number of ['DE89370400440532013000','GB82WEST12345698765432','FR1420041010050500013M02606','NL91ABNA0417164300','SA0380000000608010167519']){const r=await iban(number);assert.equal(r.有效,true,number);assert.equal(ibanRemainder(number),1);const changed=number.slice(0,-1)+(number.endsWith('0')?'1':'0');assert.equal((await iban(changed)).有效,false);assert.equal((await iban(number+'0')).有效,false);}
 const de=await iban('de89 3704 0044 0532 0130 00');assert.equal(de.银行标识,'37040044');assert.equal(de.账户号码,'0532013000');await assert.rejects(iban('ZZ0012345678'),/国家/);await assert.rejects(iban('bad'),/IBAN/);
});
test('batch5 canonical SDK catalog and invalid schema / browser / file inputs',async()=>{
 for(const t of batch5Tools){assert.equal(tools.describe(t.sdk).legacyId,t.id);assert.ok(tools.search({query:t.name}).some(x=>x.id===t.sdk));}
 for(const [toolId,params]of [['crypto.bip39',{language:'invalid'}],['text.ascii-art',{font:'invalid'}]])assert.equal((await tools.run({toolId,input:{type:'text',value:'ABC'},params})).ok,false);
 assert.equal((await tools.run({toolId:'file.pdf-signature',input:{type:'text',value:'abc'}})).ok,false);
 for(const toolId of ['browser.camera-recorder','browser.html-editor'])assert.equal((await tools.run({toolId,input:{type:'text',value:''}})).error.code,'BROWSER_REQUIRED');
});
