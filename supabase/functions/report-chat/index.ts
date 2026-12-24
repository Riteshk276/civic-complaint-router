import { RequestError, serviceClient, type ServiceClient } from '../_shared/http.ts';
import { handleReportChat } from './handler.ts';

Deno.serve(request => {
  let db: ServiceClient | undefined;
  const database = () => db ??= serviceClient();
  return handleReportChat(request, {
    geminiKey: Deno.env.get('GEMINI_API_KEY'),
    providers: Deno.env.get('AI_PROVIDERS'),
    key: Deno.env.get('OPENROUTER_API_KEY'),
    model: Deno.env.get('OPENROUTER_MODEL'),
    async verify(token) {
      const { data, error } = await database().auth.getUser(token);
      if (error || !data.user?.is_anonymous) throw new RequestError(401, 'Use a signed-in anonymous demo visitor.');
      if (Date.now() - Date.parse(data.user.created_at) >= 7 * 86_400_000) throw new RequestError(401, 'This demo visit has expired.');
      return data.user.id;
    },
    async reserve(visitor, signal) {
      const { data, error } = await database().rpc('civic_reserve_report_sort', { p_visitor: visitor }).abortSignal(signal);
      if (error) throw error;
      return String(data);
    },
  });
});
