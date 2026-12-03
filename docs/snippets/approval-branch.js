server.mjs:203-211
        if (pending.kind !== 'approval') { handled = false; break; } // e.g. a safety hold
        // Show the exact tool and arguments, then wait for the person to decide.
        const allowed = await new Promise(resolve => {
          pendingApprovals.set(pending.id, resolve);
          emit({ type: 'approval', id: pending.id, tool: shortName(pending.qualified_name ?? pending.tool), arguments: pending.arguments });
        });
        pendingApprovals.delete(pending.id);
        emit({ type: 'approval-done', id: pending.id, allowed });
        await session.respond(pending, { decision: allowed ? 'once' : 'deny' });
