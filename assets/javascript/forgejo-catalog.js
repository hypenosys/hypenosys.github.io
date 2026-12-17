(() => {
  const el = id => document.getElementById(id);
  const query = el('query'), type = el('type'), reload = el('reload');
  const root = 'https://git.hypenosys.com/Hypenosys/';
  let repos = [], notice = '';
  function add(parent, tag, text, href) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (href) node.href = href;
    parent.append(node);
    return node;
  }
  function render() {
    const term = query.value.trim().toLowerCase();
    const filtered = repos.filter(r => (type.value === 'all' || r[type.value] === true)
      && (r.name+' '+r.description).toLowerCase().includes(term));
    el('status').textContent = notice + (repos.length ? filtered.length+' de '+repos.length+' · Solo lectura' : 'Sin repositorios públicos visibles.');
    el('repos').replaceChildren();
    for (const r of filtered) {
      const url = root + r.name;
      const card = add(el('repos'),'article','');
      add(add(card,'h2',''),'a',r.name,url);
      const tags = add(card,'div','');
      tags.className = 'tags';
      if (r.branch) add(tags,'code','⑂ '+r.branch);
      if (r.mirror) add(tags,'span','Espejo');
      if (r.archived) add(tags,'span','Archivado');
      if (r.description) add(card,'p',r.description);
      const links = add(card,'div','');
      links.className = 'links';
      add(links,'a','Código ↗',url);
      if (/^[a-z0-9_-][a-z0-9_.-]*$/i.test(r.branch))
        add(links,'a','Historial ↗',url+'/commits/branch/'+r.branch);
      add(links,'a','Ramas ↗',url+'/branches');
    }
  }
  async function load() {
    reload.disabled = true;
    el('status').textContent = 'Consultando Forgejo…';
    const ctrl = new AbortController();
    const timer = setTimeout(()=>ctrl.abort(),12000);
    try {
      const res = await fetch('/api/forgejo/repos',{credentials:'omit',cache:'no-store',redirect:'error',signal:ctrl.signal});
      if (!res.ok) throw Error();
      const data = await res.json();
      if (!Array.isArray(data.repos) || !data.repos.every(r=>typeof r?.name==='string' && /^[a-z0-9_-][a-z0-9_.-]{0,99}$/i.test(r.name))) throw Error();
      repos = data.repos.sort((a,b)=>a.name.localeCompare(b.name));
      notice = data.partial ? 'Lista parcial · ' : '';
    } catch {
      repos = [{name:'the_machine',branch:'master',mirror:true,description:''}];
      notice = 'Forgejo no ha respondido. Enlace de referencia sin verificar en directo · ';
    } finally {
      clearTimeout(timer);
      reload.disabled = false;
      render();
    }
  }
  document.querySelector('form').onsubmit = e => e.preventDefault();
  query.oninput = type.onchange = render;
  reload.onclick = load;
  load();
})();
