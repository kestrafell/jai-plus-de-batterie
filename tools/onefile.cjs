// node tools/onefile.cjs <dist> <out.html>: the whole game in one HTML file, licences included.
const fs=require('fs'),path=require('path');const [,,d,out]=process.argv
const A=path.join(d,'assets'),f=e=>fs.readdirSync(A).find(n=>n.endsWith(e)),r=n=>fs.readFileSync(path.join(A,n))
const css=r(f('.css')).toString().replace(/url\((\.\/[^)]*woff2)\)/g,(_,n)=>`url(data:font/woff2;base64,${r(path.basename(n)).toString('base64')})`)
const js=r(f('.js')).toString().replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--')
const lic=fs.readFileSync(path.join(d,'licences.txt'),'utf8').replace(/^\ufeff/,'').replace(/<\/script/gi,'<\\/script')
let h=fs.readFileSync(path.join(d,'index.html'),'utf8')
h=h.replace(/\s*<link[^>]*>/g,'').replace(/\s*<script[^>]*><\/script>/,'')
h=h.replace('<head>',()=>'<head><script>if(window.top!==window)history.pushState=history.replaceState=history.go=()=>{throw 0}</script>')
h=h.replace('</head>',()=>`<style>${css}</style></head>`).replace('</body>',()=>`<script type="module">${js}</script></body>`)
// The link to the licences opens the text kept in the page.
const open=`addEventListener('click',(event)=>{const link=event.target.closest?.('a[href="licences.txt"]');if(!link)return;event.preventDefault();
const text=document.getElementById('licences').textContent;window.open(URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'})),'_blank')})`
h=h.replace('</body>',()=>`<script type="text/plain" id="licences">${lic}</script><script>${open}</script></body>`)
h=h.replace('<html',()=>'<!-- Bouge pas. Copyright (C) 2026 Les auteurs de Bouge pas. SPDX-License-Identifier: GPL-3.0-or-later -->\n<html')
fs.writeFileSync(out,h)
