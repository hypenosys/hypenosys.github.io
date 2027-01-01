'use strict';
(function(){
  const q=id=>document.getElementById(id);
  const app=q('author-app'), form=q('author-form'), html=q('author-html'), css=q('author-css'), js=q('author-js'), frame=q('author-preview'), status=q('author-status'), stop=q('author-stop'), exp=q('author-export'), reset=q('author-reset'), imp=q('author-import');
  if(![app,form,html,css,js,frame,status,stop,exp,reset,imp].every(Boolean))return;
  const example={
    html:'<header><p>CUADERNO PERSONAL</p><h1>Inés Margen</h1><p>Crónica de las cosas pequeñas.</p></header>\n<main><article><h2>Una nota en el margen</h2><p>Hoy dejé una página abierta para recordar qué había olvidado.</p></article><button type="button" id="nota">Abrir nota</button><p id="resultado" role="status"></p></main>',
    css:'body { font: 1.05rem/1.6 Georgia, serif; color: #242d23; background: #f2ede1; margin: 2rem; }\nh1 { font-size: 2.5rem; }\nheader { border-bottom: 2px solid #623e2b; }\nbutton { padding: .6rem; font: inherit; background: #18362e; color: white; }\nbutton:focus-visible { outline: 3px solid #b52e19; outline-offset: 3px; }',
    js:'document.getElementById("nota").addEventListener("click", () => {\n  document.getElementById("resultado").textContent = "La nota estaba aquí desde el principio.";\n});'
  };
  // Only an opaque-origin sandbox receives user-controlled HTML/CSS/JS.
  // CSP is before all user markup; it constrains resources and connections.
  const sandboxDocument=(source)=>'<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data:; font-src \'none\'; connect-src \'none\'; base-uri \'none\'; form-action \'none\'; object-src \'none\'; frame-src \'none\'; media-src \'none\'"><title>Vista previa local</title><style>'+source.css.replace(/<\/style/gi,'<\\/style')+'</style></head><body>'+source.html+'<script>'+source.js.replace(/<\/script/gi,'<\\/script')+'</script></body></html>';
  const content=()=>({html:html.value,css:css.value,js:js.value});
  function render(){frame.srcdoc=sandboxDocument(content());status.textContent='Vista previa actualizada en el entorno aislado. No publicada.'}
  function restore(){html.value=example.html;css.value=example.css;js.value=example.js;render()}
  form.addEventListener('submit',e=>{e.preventDefault();render()});
  stop.addEventListener('click',()=>{frame.srcdoc='<!doctype html><html lang="es"><title>Vista detenida</title><p>Vista previa detenida.</p>';status.textContent='Vista previa detenida; el código sigue disponible.'});
  reset.addEventListener('click',()=>{if(window.confirm('¿Restablecer el código del ejemplo?'))restore()});
  exp.addEventListener('click',()=>{
    const object={format:'la-pestana-autor-v1',published:false,...content()};
    const url=URL.createObjectURL(new Blob([JSON.stringify(object,null,2)+'\n'],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='la-pestana-mi-pagina.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Código exportado como fichero JSON para revisión, sin publicarlo.';
  });
  imp.addEventListener('change',async()=>{
    const file=imp.files?.[0];imp.value='';if(!file)return;
    try{
      if(file.size>128*1024)throw Error();
      const saved=JSON.parse(await file.text());
      if(saved?.format!=='la-pestana-autor-v1'||saved.published!==false||!['html','css','js'].every(key=>typeof saved[key]==='string'&&saved[key].length<=20000))throw Error();
      if(!window.confirm('¿Reemplazar el código del taller por el fichero local?'))return;
      html.value=saved.html;css.value=saved.css;js.value=saved.js;
      status.textContent='Código importado. Pulsa Actualizar vista previa para ejecutarlo en el entorno aislado.';
    }catch{status.textContent='El fichero no es un JSON válido del taller (máximo 128 KB).'}
  });
  app.hidden=false;restore();
}());
