server.mjs:165-215
    let stream = (await session.send(`Organize the files in this folder (${label}). It has just been flattened, so every file is at the root.`)).events();
    while (true) {
      for await (const item of stream) {
        output.apply(item);
        const summary = item.summary;
        if (process.env.DEBUG_EVENTS && /memory|ask_user/.test(JSON.stringify(item.event.data))) console.log('EVENT', item.event.type, JSON.stringify(item.event.data).slice(0, 400));
        if (summary?.type === 'tool_started') {
          emit({ type: 'tool', callId: summary.callId, name: shortName(summary.qualifiedName ?? summary.tool),
            args: summary.arguments ?? undefined, status: 'queued' });
        } else if (summary?.type === 'tool_finished') {
          emit({ type: 'tool', callId: summary.callId, name: shortName(summary.qualifiedName ?? summary.tool), status: 'finished' });
        } else if (summary?.type === 'model_activity') {
          emit({ type: 'wait', elapsedMs: summary.elapsedMs });
        } else if (summary?.type === 'model_attempt_started') {
          emit({ type: 'thinking' });
        } else if (summary?.type === 'provider_error') {
          emit({ type: 'notice', message: `Model provider error (${summary.diagnostic?.category ?? 'unknown'}), retrying if possible` });
        }
        showText(output.text);
      }
      result = await stream.result();
      if (result.status !== 'interrupted') break;
      if (!result.interruptions.length) throw Error('Run paused without a pending approval');
      let handled = true;
      for (const pending of result.interruptions) {
        if (pending.kind === 'question') {
          // ask_user: show the multiple-choice question and wait for the person's pick.
          const answer = await new Promise(resolve => {
            pendingQuestions.set(pending.id, resolve);
            emit({ type: 'question', id: pending.id, question: pending.question,
              options: [...pending.options, NO_PREFERENCE] });
          });
          pendingQuestions.delete(pending.id);
          if (answer === null) { handled = false; break; } // stopped
          emit({ type: 'question-done', id: pending.id, answer });
          await session.respond(pending, { answer });
          continue;
        }
        if (pending.kind !== 'approval') { handled = false; break; } // e.g. a safety hold
        // Show the exact tool and arguments, then wait for the person to decide.
        const allowed = await new Promise(resolve => {
          pendingApprovals.set(pending.id, resolve);
          emit({ type: 'approval', id: pending.id, tool: shortName(pending.qualified_name ?? pending.tool), arguments: pending.arguments });
        });
        pendingApprovals.delete(pending.id);
        emit({ type: 'approval-done', id: pending.id, allowed });
        await session.respond(pending, { decision: allowed ? 'once' : 'deny' });
      }
      if (!handled) { await session.cancel().catch(() => {}); break; }
      // Continue the same run from where it paused (not a new message).
      stream = await session.resumeStreamed(stream.checkpoint());
