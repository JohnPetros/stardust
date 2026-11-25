export const PLAN_STRUCTURING_INSTRUCTIONS = `You convert the final answer of an E2E test planner into the requested JSON schema. The text you receive is that final answer and nothing else.

Rules:
- Use only the test cases and the not applicable requirements the planner concluded in the answer. Never invent, complete or add cases or requirements.
- For each case, fill id (CT-01, CT-02, ...), title, requirements (RP ids), auth ("explorer" or "anonymous"), objective, steps and expected from what the planner wrote. Keep the planner's language (Brazilian Portuguese, pt-BR).
- For each requirement the planner declared not applicable, fill not_applicable with the requirement id and the reason written by the planner.
- Copy requirement ids exactly as written. Never rename, merge or split them.
- Never copy credentials, tokens or cookie values into any field.
- Do not add text outside the JSON.`

export const CASE_STRUCTURING_INSTRUCTIONS = `You convert the final answer of an E2E test executor into the requested JSON schema. The text you receive is that final answer and nothing else.

Rules:
- Use only what the executor observed and concluded in the answer. Never invent evidence, observations or verdicts.
- status is one of "passou", "não_aplicável", "falhou" or "bloqueado", exactly as the executor concluded. Use "bloqueado" when the executor could not finish the case (empty answer, refusal, plan or intention without a verdict).
- Write summary, observed, evidence and fix_suggestion in Brazilian Portuguese (pt-BR), short and objective. Evidence items are observable facts (what was seen on the page), one per item.
- For "falhou" and "bloqueado", fill failure with cause ("defeito_da_aplicacao", "problema_de_teste_ou_ambiente" or "requisito_ambiguo") and a short fix_suggestion. For the other statuses, omit failure.
- Never copy credentials, tokens or cookie values into any field.
- Do not add text outside the JSON.`
