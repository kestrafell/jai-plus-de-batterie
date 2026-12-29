// node tools/onefile.cjs <dist> <out.html>: the whole game in one HTML file, licences included.
const fs=require('fs'),path=require('path');const [,,d,out]=process.argv
const A=path.join(d,'assets'),f=e=>fs.readdirSync(A).find(n=>n.endsWith(e)),r=n=>fs.readFileSync(path.join(A,n))
const css=r(f('.css')).toString().replace(/url\((\.\/[^)]*woff2)\)/g,(_,n)=>`url(data:font/woff2;base64,${r(path.basename(n)).toString('base64')})`)
const js=r(f('.js')).toString().replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--')
const lic=fs.readFileSync(path.join(d,'licences.txt'),'utf8').replace(/^\ufeff/,'')
let h=fs.readFileSync(path.join(d,'index.html'),'utf8')
h=h.replace(/\s*<link[^>]*>/g,'').replace(/\s*<script[^>]*><\/script>/,'')
h=h.replace('<head>',()=>'<head><script>if(window.top!==window)history.pushState=history.replaceState=history.go=()=>{throw 0}</script>')
h=h.replace('</head>',()=>`<style>${css}</style></head>`).replace('</body>',()=>`<script type="module">${js}</script></body>`)
// The link to the licences shows them over the page: a new tab may be refused, in an app or a frame. A form would be refused too.
const open=`addEventListener('click',(event)=>{if(!event.target.closest?.('a[href="licences.txt"]'))return;event.preventDefault();document.getElementById('licences').showModal()})`
const box='box-sizing:border-box;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;padding:1rem;overflow:auto;background:#fff;color:#111'
const close='position:sticky;top:0;min-height:48px;padding:0 1.25rem;font:inherit;font-size:1.1rem;background:#ffd94a;color:#111;border:3px solid #111;border-radius:12px'
const plain=lic.replace(/&/g,'&amp;').replace(/</g,'&lt;')
h=h.replace('</body>',()=>`<dialog id="licences" aria-label="Licences" style="${box}"><button type="button" style="${close}" onclick="this.parentNode.close()">Fermer</button><pre style="white-space:pre-wrap;overflow-wrap:anywhere;font:0.9rem/1.4 sans-serif">${plain}</pre></dialog><script>${open}</script></body>`)
h=h.replace('<html',()=>'<!-- Bouge pas. Copyright (C) 2026 Les auteurs de Bouge pas. SPDX-License-Identifier: GPL-3.0-or-later -->\n<html')
fs.writeFileSync(out,h)
