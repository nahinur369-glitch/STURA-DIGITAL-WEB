// api/atlassian.ts — Vercel Serverless Proxy for Atlassian Jira REST API v3
// Required Vercel Environment Variables:
//   ATLASSIAN_DOMAIN=your-site.atlassian.net
//   ATLASSIAN_EMAIL=you@domain.com
//   ATLASSIAN_API_TOKEN=your-rotated-token
//   JIRA_DEFAULT_PROJECT_KEY=STR

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).json({ ok: true });
  }

  try {
    const domain = (process.env.ATLASSIAN_DOMAIN || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
    const email = process.env.ATLASSIAN_EMAIL || '';
    const token = process.env.ATLASSIAN_API_TOKEN || '';
    const projectKey = process.env.JIRA_DEFAULT_PROJECT_KEY || 'STR';

    if (!domain || !email || !token) {
      return res.status(500).json({
        ok: false,
        error: 'Missing ATLASSIAN_DOMAIN, ATLASSIAN_EMAIL, or ATLASSIAN_API_TOKEN in Vercel Environment Variables.',
      });
    }

    const auth = 'Basic ' + Buffer.from(`${email}:${token}`).toString('base64');
    const base = `https://${domain}/rest/api/3`;

    // 1. GET — Fetch latest Jira issues
    if (req.method === 'GET') {
      const targetProject = (req.query?.projectKey as string) || projectKey;
      const r = await fetch(`${base}/search/jql`, {
        method: 'POST',
        headers: {
          Authorization: auth,
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jql: `project = "${targetProject}" ORDER BY created DESC`,
          maxResults: 25,
          fields: ['summary', 'status', 'priority', 'issuetype', 'created'],
        }),
      });
      const d = await r.json();
      return res.status(r.ok ? 200 : r.status).json({
        ok: r.ok,
        projectKey: targetProject,
        issues: d.issues || [],
        error: r.ok ? undefined : d,
      });
    }

    // 2. POST — Create a new Jira Task/Alert (ADF v1 description)
    if (req.method === 'POST') {
      const {
        summary,
        description = 'SUTRA Digital Commerce Event',
        priority = 'Medium',
        labels = ['sutra-commerce'],
        projectKey: customProject,
      } = req.body || {};

      if (!summary) {
        return res.status(400).json({ ok: false, error: 'Field "summary" is required.' });
      }

      const r = await fetch(`${base}/issue`, {
        method: 'POST',
        headers: {
          Authorization: auth,
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fields: {
            project: { key: customProject || projectKey },
            summary,
            issuetype: { name: 'Task' },
            priority: { name: priority },
            labels,
            description: {
              type: 'doc',
              version: 1,
              content: [{ type: 'paragraph', content: [{ type: 'text', text: String(description) }] }],
            },
          },
        }),
      });
      const d = await r.json();
      return res.status(r.ok ? 201 : r.status).json({
        ok: r.ok,
        issue: d,
        error: r.ok ? undefined : d,
      });
    }

    // 3. PATCH — Transition an issue to targetStatus
    if (req.method === 'PATCH') {
      const { issueKey, targetStatus } = req.body || {};
      if (!issueKey) {
        return res.status(400).json({ ok: false, error: 'Field "issueKey" is required.' });
      }

      const tr = await fetch(`${base}/issue/${encodeURIComponent(issueKey)}/transitions`, {
        headers: { Authorization: auth, Accept: 'application/json' },
      });
      const td = await tr.json();
      const transitions = td.transitions || [];
      const match =
        transitions.find((t: any) => (t.to?.name || t.name || '').toLowerCase() === String(targetStatus || '').toLowerCase()) ||
        transitions[0];

      if (!match) {
        return res.status(404).json({ ok: false, error: 'No matching Jira workflow transition found.' });
      }

      const pr = await fetch(`${base}/issue/${encodeURIComponent(issueKey)}/transitions`, {
        method: 'POST',
        headers: { Authorization: auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ transition: { id: match.id } }),
      });

      return res.status(pr.ok ? 200 : pr.status).json({ ok: pr.ok, issueKey, transition: match.name });
    }

    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err?.message || 'Internal Server Error' });
  }
}
