// Fixed anonymous upstream. Never forward a browser session or expose raw repository objects.
const endpoint = 'https://git.hypenosys.com/api/v1/orgs/Hypenosys/repos';
const headers = {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const reply = (data,status=200) => new Response(JSON.stringify(data), {status,headers});

export async function onRequestGet() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  const rows = new Map();
  let stage = 'request';
  let status = null;
  try {
    for (let page=1; page<=10; page++) {
      stage = 'request';
      status = null;
      // Build a fresh request with no client headers. Never follow a redirect.
      const upstream = await fetch(endpoint+'?limit=50&page='+page, {
        headers:{Accept:'application/json','User-Agent':'Hypenosys-Public-Catalog/1.0'}, redirect:'manual', signal:controller.signal
      });
      status = upstream.status;
      stage = 'http';
      if (status !== 200) throw Error();
      stage = 'content_type';
      if (!/^application\/json(?:\s*;|$)/i.test(upstream.headers.get('content-type')||'')) throw Error();
      stage = 'json';
      const batch = await upstream.json();
      stage = 'schema';
      if (!Array.isArray(batch) || batch.length > 50) throw Error();
      for (const r of batch) {
        if (r?.private !== false || r.internal === true || typeof r.owner?.login !== 'string' || r.owner.login.toLowerCase() !== 'hypenosys') continue;
        if (typeof r.name !== 'string' || !/^[a-z0-9_-][a-z0-9_.-]{0,99}$/i.test(r.name)) continue;
        rows.set(r.name.toLowerCase(), {
          name:r.name, mirror:r.mirror===true, archived:r.archived===true,
          branch:typeof r.default_branch==='string' ? r.default_branch.slice(0,200) : '',
          description:typeof r.description==='string' ? r.description.slice(0,240) : ''
        });
      }
      if (!batch.length || !/rel="next"/i.test(upstream.headers.get('Link')||'') && batch.length<50)
        return reply({repos:[...rows.values()],partial:false});
    }
    return reply({repos:[...rows.values()],partial:true});
  } catch {
    return reply({error:'catalog_unavailable',stage:controller.signal.aborted?'timeout':stage,status},502);
  } finally { clearTimeout(timer); }
}
