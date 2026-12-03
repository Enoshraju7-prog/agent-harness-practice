server.mjs:276-290
    if (req.method === 'POST' && url.pathname === '/api/approve') {
      const { id, allow } = await readBody(req);
      const resolve = pendingApprovals.get(id);
      if (!resolve) return json(res, 404, { error: 'No such pending approval' });
      resolve(allow === true);
      return json(res, 200, { ok: true });
    }
    if (req.method === 'POST' && url.pathname === '/api/answer') {
      const { id, answer } = await readBody(req);
      const resolve = pendingQuestions.get(id);
      if (!resolve || typeof answer !== 'string' || !answer.trim() || answer.length > 500)
        return json(res, 400, { error: 'No such pending question, or empty answer' });
      resolve(answer.trim());
      return json(res, 200, { ok: true });
    }
