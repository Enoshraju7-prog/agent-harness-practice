server.mjs:190-202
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
