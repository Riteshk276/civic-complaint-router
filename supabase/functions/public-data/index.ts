import { handlePublicData } from './handler.ts';

Deno.serve(request => handlePublicData(request));
