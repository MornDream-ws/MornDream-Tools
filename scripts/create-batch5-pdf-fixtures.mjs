// Only synthetic, self-signed test material. No real credentials or user documents.
import {PDFDocument,PDFName,PDFHexString,PDFString} from 'pdf-lib';
import forge from '../vendor/cyberchef/node_modules/node-forge/lib/index.js';
import {writeFile,mkdir} from 'node:fs/promises';
export async function createPdfFixtures(){
 const doc=await PDFDocument.create();doc.addPage([300,200]);doc.setSubject('MDTools TEST ORIGINAL');doc.catalog.set(PDFName.of('TestMarker'),PDFString.of('MDTools TEST ORIGINAL'));doc.setTitle('Synthetic PDF signature test');
 const unsigned=await doc.save({useObjectStreams:false});
 const sig=doc.context.obj({Type:'Sig',Filter:'Adobe.PPKLite',SubFilter:'adbe.pkcs7.detached',ByteRange:[0,999999999,999999999,999999999],Contents:PDFHexString.of('0'.repeat(16384))});
 const sigRef=doc.context.register(sig);const widget=doc.context.obj({FT:'Sig',T:PDFHexString.fromText('Synthetic signature'),V:sigRef,Type:'Annot',Subtype:'Widget',Rect:[0,0,0,0],P:doc.getPages()[0].ref});
 const widgetRef=doc.context.register(widget);doc.catalog.set(PDFName.of('AcroForm'),doc.context.obj({Fields:[widgetRef],SigFlags:3}));doc.getPages()[0].node.set(PDFName.of('Annots'),doc.context.obj([widgetRef]));
 let bytes=Buffer.from(await doc.save({useObjectStreams:false})),source=bytes.toString('latin1');
 const marker='/Contents <',holeStart=source.indexOf(marker)+marker.length-1,holeEnd=source.indexOf('>',holeStart)+1;
 const original=source.match(/\/ByteRange \[ 0 999999999 999999999 999999999 \]/)[0],replacement=`/ByteRange [ 0 ${holeStart} ${holeEnd} ${bytes.length-holeEnd} ]`.padEnd(original.length,' ');source=source.replace(original,replacement);bytes=Buffer.from(source,'latin1');
 const keys=forge.pki.rsa.generateKeyPair(2048),cert=forge.pki.createCertificate();cert.publicKey=keys.publicKey;cert.serialNumber='01';cert.validity.notBefore=new Date('2025-01-01T00:00:00Z');cert.validity.notAfter=new Date('2035-01-01T00:00:00Z');cert.setSubject([{name:'commonName',value:'MDTools TEST ONLY'},{name:'organizationName',value:'Synthetic fixtures'}]);cert.setIssuer(cert.subject.attributes);cert.sign(keys.privateKey,forge.md.sha256.create());
 const cms=forge.pkcs7.createSignedData();cms.content=forge.util.createBuffer(Buffer.concat([bytes.subarray(0,holeStart),bytes.subarray(holeEnd)]).toString('binary'));cms.addCertificate(cert);cms.addSigner({key:keys.privateKey,certificate:cert,digestAlgorithm:forge.pki.oids.sha256,authenticatedAttributes:[{type:forge.pki.oids.contentType,value:forge.pki.oids.data},{type:forge.pki.oids.messageDigest},{type:forge.pki.oids.signingTime,value:new Date('2026-12-11T00:00:00Z')}]});cms.sign({detached:true});const der=Buffer.from(forge.asn1.toDer(cms.toAsn1()).getBytes(),'binary');
 bytes.write(der.toString('hex').padEnd(holeEnd-holeStart-2,'0'),holeStart+1,'latin1');
 const altered=Buffer.from(bytes),subject='MDTools TEST ORIGINAL';const pos=altered.toString('latin1').indexOf(subject);if(pos<0)throw Error('test marker missing');altered.write('MDTools TEST MODIFIED',pos,'latin1');
 return {unsigned,signed:bytes,tampered:altered,appended:Buffer.concat([bytes,Buffer.from('\n% appended unsigned revision\n')])};
}
if(process.argv[1]===new URL(import.meta.url).pathname){await mkdir('tests/fixtures/batch5',{recursive:true});for(const [name,bytes]of Object.entries(await createPdfFixtures()))await writeFile(`tests/fixtures/batch5/${name}.pdf`,bytes);console.log('Synthetic PDF fixtures written.');}
