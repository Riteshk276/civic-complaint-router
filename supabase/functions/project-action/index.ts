import { handleProjectAction } from './handler.ts';

Deno.serve(request => handleProjectAction(request));
